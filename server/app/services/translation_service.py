"""Offline multilingual translation service powered by CTranslate2 + NLLB-200 INT8.

Features:
- 100% free, open-source, offline neural translation for en, hi, te, ml, ta, kn.
- Zero external API keys or paid cloud services.
- Entity masking to preserve DorReach brand name, emails, URLs, phones, currency,
  SKUs, order numbers, and technical abbreviations.
- Two-level caching: bounded in-memory LRU + persistent MongoDB `translation_cache`.
- Never overwrites original English documents in MongoDB.
- Records translation errors in `translation_failures` for admin diagnostics.
- Graceful fallback to original/English text if model files are absent or fail.
"""

from __future__ import annotations

import asyncio
import hashlib
import logging
import re
import threading
from collections import OrderedDict
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from pymongo import ASCENDING, DESCENDING
from pymongo.asynchronous.database import AsyncDatabase

from app.core.config import SERVER_ROOT, get_settings
from app.core.language_config import (
    DEFAULT_LANGUAGE_CODE,
    LANGUAGE_BY_CODE,
    LANGUAGE_SETTINGS_DOC_ID,
    PROTECTED_BRAND_TERMS,
    SUPPORTED_LANGUAGE_CODES,
    SUPPORTED_LANGUAGES,
)

logger = logging.getLogger(__name__)

# Patterns masked before neural translation so IDs, contacts, prices, and brands stay exact.
_PROTECTED_PATTERN = re.compile(
    r"("
    r"https?://[^\s<>\"']+"  # URLs
    r"|[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}"  # emails
    r"|DR-[A-Z0-9-]{3,}"  # DorReach order numbers & SKUs & listing codes
    r"|\+?\d[\d\s()-]{8,}\d"  # phone numbers
    r"|₹\s?[\d,]+(?:\.\d{1,2})?"  # INR prices
    r"|\b(?:" + "|".join(re.escape(t) for t in PROTECTED_BRAND_TERMS) + r")\b"
    r")",
    re.IGNORECASE,
)

_TOKEN_RE_TEMPLATE = r"__DRMASK_{idx}__"
_REQUIRED_MODEL_FILES = ("config.json", "model.bin", "sentencepiece.bpe.model")
_LRU_MAX_SIZE = 4096


def _hash_source(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def _mask_entities(text: str) -> tuple[str, dict[str, str]]:
    """Replace protected substrings with stable placeholders before translation."""
    mapping: dict[str, str] = {}

    def _replace(match: re.Match[str]) -> str:
        raw = match.group(0)
        idx = len(mapping)
        token = f"DRX{idx}Z"
        mapping[token] = raw
        return token

    return _PROTECTED_PATTERN.sub(_replace, text), mapping


def _unmask_entities(text: str, mapping: dict[str, str]) -> str:
    """Restore protected substrings; tolerant of case/spacing tweaks from NMT."""
    restored = text
    for token, original in mapping.items():
        pattern = re.compile(re.escape(token), re.IGNORECASE)
        if pattern.search(restored):
            restored = pattern.sub(lambda _m, val=original: val, restored)
    return restored


def _should_skip_translation(text: str) -> bool:
    """Skip empty strings or strings containing only numbers, currency, or punctuation."""
    stripped = text.strip()
    if not stripped:
        return True
    if not any(ch.isalpha() for ch in stripped):
        return True
    return False


class _NllbEngine:
    """Lazy thread-safe wrapper around CTranslate2 + SentencePiece."""

    def __init__(self, model_dir: Path, beam_size: int = 1) -> None:
        self.model_dir = model_dir
        self.beam_size = beam_size
        self._lock = threading.Lock()
        self._translator: Any = None
        self._sp: Any = None
        self._load_error: str | None = None
        self._loaded = False

    @property
    def is_model_present(self) -> bool:
        return self.model_dir.is_dir() and all(
            (self.model_dir / name).is_file() for name in _REQUIRED_MODEL_FILES
        )

    @property
    def is_loaded(self) -> bool:
        return self._loaded

    @property
    def load_error(self) -> str | None:
        return self._load_error

    def _ensure_loaded(self) -> bool:
        if self._loaded:
            return True
        if not self.is_model_present:
            self._load_error = (
                f"Offline model files missing in '{self.model_dir}'. "
                "Run server/scripts/download_translation_model.py or download the CT2 model."
            )
            return False

        with self._lock:
            if self._loaded:
                return True
            try:
                import ctranslate2  # type: ignore[import-untyped]
                import sentencepiece as spm  # type: ignore[import-untyped]

                sp = spm.SentencePieceProcessor()
                sp.load(str(self.model_dir / "sentencepiece.bpe.model"))

                translator = ctranslate2.Translator(
                    str(self.model_dir),
                    device="cpu",
                    compute_type="int8",
                    inter_threads=1,
                    intra_threads=4,
                )
                self._sp = sp
                self._translator = translator
                self._loaded = True
                self._load_error = None
                logger.info("Loaded offline NLLB-200 CT2 INT8 model from %s", self.model_dir)
                return True
            except Exception as exc:
                self._load_error = str(exc)
                logger.exception("Failed to load offline NLLB-200 model: %s", exc)
                return False

    def translate_many(
        self,
        texts: list[str],
        source_lang: str,
        target_lang: str,
    ) -> list[str]:
        if not self._ensure_loaded():
            raise RuntimeError(self._load_error or "Translation engine unavailable.")

        src_meta = LANGUAGE_BY_CODE.get(source_lang)
        tgt_meta = LANGUAGE_BY_CODE.get(target_lang)
        if not src_meta or not tgt_meta:
            raise ValueError(f"Unsupported language pair: {source_lang} -> {target_lang}")

        src_nllb = src_meta.nllb_code
        tgt_nllb = tgt_meta.nllb_code

        # Keep sentencepiece + ctranslate2 call thread-safe.
        with self._lock:
            tokenized = [
                [src_nllb] + self._sp.encode_as_pieces(item) + ["</s>"]
                for item in texts
            ]
            target_prefixes = [[tgt_nllb] for _ in texts]
            results = self._translator.translate_batch(
                tokenized,
                target_prefix=target_prefixes,
                beam_size=self.beam_size,
                max_decoding_length=512,
                repetition_penalty=1.1,
            )

            outputs: list[str] = []
            for res in results:
                hyp = res.hypotheses[0] if res.hypotheses else []
                if hyp and hyp[0] == tgt_nllb:
                    hyp = hyp[1:]
                # Strip any stray special tokens
                cleaned = [tok for tok in hyp if tok != "</s>" and tok != "<s>"]
                decoded = self._sp.decode(cleaned).strip()
                outputs.append(decoded)
            return outputs


_engine_instance: _NllbEngine | None = None
_engine_init_lock = threading.Lock()
_lru_cache: OrderedDict[tuple[str, str, str], str] = OrderedDict()
_lru_lock = threading.Lock()


def get_translation_engine() -> _NllbEngine:
    global _engine_instance
    if _engine_instance is None:
        with _engine_init_lock:
            if _engine_instance is None:
                settings = get_settings()
                raw_dir = Path(settings.translation_model_dir)
                model_dir = raw_dir if raw_dir.is_absolute() else (SERVER_ROOT / raw_dir).resolve()
                _engine_instance = _NllbEngine(
                    model_dir=model_dir,
                    beam_size=settings.translation_beam_size,
                )
    return _engine_instance


def _lru_get(key: tuple[str, str, str]) -> str | None:
    with _lru_lock:
        val = _lru_cache.get(key)
        if val is not None:
            _lru_cache.move_to_end(key)
        return val


def _lru_set(key: tuple[str, str, str], value: str) -> None:
    with _lru_lock:
        _lru_cache[key] = value
        _lru_cache.move_to_end(key)
        while len(_lru_cache) > _LRU_MAX_SIZE:
            _lru_cache.popitem(last=False)


def _lru_clear(target_lang: str | None = None) -> int:
    with _lru_lock:
        if not target_lang:
            count = len(_lru_cache)
            _lru_cache.clear()
            return count
        keys = [k for k in _lru_cache if k[2] == target_lang]
        for k in keys:
            del _lru_cache[k]
        return len(keys)


def default_language_settings() -> dict[str, Any]:
    return {
        "_id": LANGUAGE_SETTINGS_DOC_ID,
        "default_language": DEFAULT_LANGUAGE_CODE,
        "enabled_languages": list(SUPPORTED_LANGUAGE_CODES),
        "updated_at": None,
        "updated_by": None,
    }


class TranslationService:
    """Orchestrates language settings, caching, entity masking, neural inference, and failure logs."""

    def __init__(self, db: AsyncDatabase) -> None:
        self.db = db
        self.settings = get_settings()

    async def ensure_indexes(self) -> None:
        await self.db.translation_cache.create_index(
            [("source_hash", ASCENDING), ("source_lang", ASCENDING), ("target_lang", ASCENDING)],
            name="uniq_translation_cache_key",
            unique=True,
        )
        await self.db.translation_cache.create_index(
            [("target_lang", ASCENDING)],
            name="idx_translation_cache_target",
        )
        await self.db.translation_failures.create_index(
            [("created_at", DESCENDING)],
            name="idx_translation_failures_created",
        )

    async def get_language_settings(self) -> dict[str, Any]:
        doc = await self.db.settings.find_one({"_id": LANGUAGE_SETTINGS_DOC_ID})
        if not doc:
            return default_language_settings()
        enabled = [c for c in doc.get("enabled_languages", []) if c in LANGUAGE_BY_CODE]
        if not enabled:
            enabled = list(SUPPORTED_LANGUAGE_CODES)
        default_lang = doc.get("default_language", DEFAULT_LANGUAGE_CODE)
        if default_lang not in enabled:
            default_lang = enabled[0]
        return {
            "_id": LANGUAGE_SETTINGS_DOC_ID,
            "default_language": default_lang,
            "enabled_languages": enabled,
            "updated_at": doc.get("updated_at"),
            "updated_by": doc.get("updated_by"),
        }

    async def update_language_settings(
        self,
        *,
        default_language: str | None = None,
        enabled_languages: list[str] | None = None,
        updated_by: str,
    ) -> dict[str, Any]:
        current = await self.get_language_settings()
        next_enabled = (
            [c for c in dict.fromkeys(enabled_languages) if c in LANGUAGE_BY_CODE]
            if enabled_languages is not None
            else current["enabled_languages"]
        )
        if not next_enabled:
            raise ValueError("At least one language must remain enabled.")

        next_default = default_language if default_language is not None else current["default_language"]
        if next_default not in LANGUAGE_BY_CODE:
            raise ValueError(f"Unsupported default language '{next_default}'.")
        if next_default not in next_enabled:
            next_enabled.append(next_default)

        now = datetime.now(timezone.utc)
        await self.db.settings.update_one(
            {"_id": LANGUAGE_SETTINGS_DOC_ID},
            {
                "$set": {
                    "default_language": next_default,
                    "enabled_languages": next_enabled,
                    "updated_at": now,
                    "updated_by": updated_by,
                }
            },
            upsert=True,
        )
        return await self.get_language_settings()

    async def list_languages_public(self) -> dict[str, Any]:
        cfg = await self.get_language_settings()
        enabled_set = set(cfg["enabled_languages"])
        engine = get_translation_engine()
        languages = [
            {
                "code": lang.code,
                "name": lang.name,
                "native_name": lang.native_name,
                "direction": lang.direction,
                "enabled": lang.code in enabled_set,
                "is_default": lang.code == cfg["default_language"],
            }
            for lang in SUPPORTED_LANGUAGES
        ]
        return {
            "languages": languages,
            "default_language": cfg["default_language"],
            "enabled_languages": cfg["enabled_languages"],
            "engine": "nllb-200-distilled-600M-ct2-int8",
            "service_available": bool(self.settings.translation_enabled and engine.is_model_present),
        }

    async def _log_failure(
        self,
        *,
        source_lang: str,
        target_lang: str,
        sample_text: str,
        reason: str,
    ) -> None:
        try:
            await self.db.translation_failures.insert_one(
                {
                    "source_lang": source_lang,
                    "target_lang": target_lang,
                    "sample_text": sample_text[:200],
                    "reason": reason[:400],
                    "created_at": datetime.now(timezone.utc),
                }
            )
        except Exception:
            logger.debug("Unable to persist translation failure record")

    async def translate_batch(
        self,
        texts: list[str],
        *,
        target_lang: str,
        source_lang: str = DEFAULT_LANGUAGE_CODE,
    ) -> dict[str, Any]:
        src = source_lang.strip().lower()
        tgt = target_lang.strip().lower()
        engine_name = "nllb-200-distilled-600M-ct2-int8"

        if not texts:
            return {
                "translations": [],
                "source_lang": src,
                "target_lang": tgt,
                "engine": engine_name,
                "cache_hits": 0,
            }

        # Fast-path: identical language or unsupported target falls back cleanly.
        if src == tgt or tgt not in LANGUAGE_BY_CODE or src not in LANGUAGE_BY_CODE:
            return {
                "translations": [
                    {
                        "original_text": t,
                        "translated_text": t,
                        "cached": True if src == tgt else False,
                        "fallback": src != tgt,
                    }
                    for t in texts
                ],
                "source_lang": src,
                "target_lang": tgt,
                "engine": engine_name,
                "cache_hits": len(texts) if src == tgt else 0,
            }

        # Check language enabled status; fall back to original if disabled.
        lang_cfg = await self.get_language_settings()
        if tgt not in lang_cfg["enabled_languages"]:
            return {
                "translations": [
                    {
                        "original_text": t,
                        "translated_text": t,
                        "cached": False,
                        "fallback": True,
                    }
                    for t in texts
                ],
                "source_lang": src,
                "target_lang": tgt,
                "engine": engine_name,
                "cache_hits": 0,
            }

        results: list[dict[str, Any] | None] = [None] * len(texts)
        missing_hashes: dict[str, str] = {}
        missing_positions: dict[str, list[int]] = {}
        cache_hits = 0

        for idx, raw_text in enumerate(texts):
            if _should_skip_translation(raw_text):
                results[idx] = {
                    "original_text": raw_text,
                    "translated_text": raw_text,
                    "cached": True,
                    "fallback": False,
                }
                cache_hits += 1
                continue

            h = _hash_source(raw_text)
            lru_hit = _lru_get((h, src, tgt))
            if lru_hit is not None:
                results[idx] = {
                    "original_text": raw_text,
                    "translated_text": lru_hit,
                    "cached": True,
                    "fallback": False,
                }
                cache_hits += 1
                continue

            missing_hashes[h] = raw_text
            missing_positions.setdefault(h, []).append(idx)

        # Look up missing items in MongoDB translation_cache.
        if missing_hashes:
            cursor = self.db.translation_cache.find(
                {
                    "source_hash": {"$in": list(missing_hashes.keys())},
                    "source_lang": src,
                    "target_lang": tgt,
                },
                {"source_hash": 1, "translated_text": 1},
            )
            found_docs = await cursor.to_list(length=len(missing_hashes))
            for doc in found_docs:
                h = doc["source_hash"]
                translated = doc["translated_text"]
                _lru_set((h, src, tgt), translated)
                for pos in missing_positions.pop(h, []):
                    results[pos] = {
                        "original_text": texts[pos],
                        "translated_text": translated,
                        "cached": True,
                        "fallback": False,
                    }
                    cache_hits += 1
                missing_hashes.pop(h, None)

        # Translate remaining uncached unique strings with offline NLLB-200 CT2.
        if missing_hashes:
            items_to_translate = list(missing_hashes.items())  # [(hash, raw_text), ...]
            if not self.settings.translation_enabled:
                for h, raw_text in items_to_translate:
                    for pos in missing_positions.get(h, []):
                        results[pos] = {
                            "original_text": raw_text,
                            "translated_text": raw_text,
                            "cached": False,
                            "fallback": True,
                        }
            else:
                masked_pairs = [_mask_entities(raw_text) for _, raw_text in items_to_translate]
                masked_texts = [p[0] for p in masked_pairs]
                engine = get_translation_engine()
                try:
                    raw_outputs = await asyncio.to_thread(
                        engine.translate_many,
                        masked_texts,
                        src,
                        tgt,
                    )
                    now = datetime.now(timezone.utc)
                    for (h, raw_text), (_, mapping), raw_out in zip(
                        items_to_translate, masked_pairs, raw_outputs
                    ):
                        final_text = _unmask_entities(raw_out, mapping) if raw_out else raw_text
                        fallback_used = not bool(raw_out)
                        if not fallback_used:
                            _lru_set((h, src, tgt), final_text)
                            await self.db.translation_cache.update_one(
                                {
                                    "source_hash": h,
                                    "source_lang": src,
                                    "target_lang": tgt,
                                },
                                {
                                    "$set": {
                                        "source_text": raw_text,
                                        "translated_text": final_text,
                                        "engine": engine_name,
                                        "updated_at": now,
                                    },
                                    "$setOnInsert": {"created_at": now},
                                },
                                upsert=True,
                            )
                        for pos in missing_positions.get(h, []):
                            results[pos] = {
                                "original_text": raw_text,
                                "translated_text": final_text,
                                "cached": False,
                                "fallback": fallback_used,
                            }
                except Exception as exc:
                    logger.warning(
                        "Translation fallback (%s -> %s): %s", src, tgt, exc
                    )
                    await self._log_failure(
                        source_lang=src,
                        target_lang=tgt,
                        sample_text=items_to_translate[0][1],
                        reason=str(exc),
                    )
                    for h, raw_text in items_to_translate:
                        for pos in missing_positions.get(h, []):
                            results[pos] = {
                                "original_text": raw_text,
                                "translated_text": raw_text,
                                "cached": False,
                                "fallback": True,
                            }

        finalized = [
            item
            if item is not None
            else {
                "original_text": texts[i],
                "translated_text": texts[i],
                "cached": False,
                "fallback": True,
            }
            for i, item in enumerate(results)
        ]

        return {
            "translations": finalized,
            "source_lang": src,
            "target_lang": tgt,
            "engine": engine_name,
            "cache_hits": cache_hits,
        }

    async def translate_text(
        self,
        text: str,
        *,
        target_lang: str,
        source_lang: str = DEFAULT_LANGUAGE_CODE,
    ) -> dict[str, Any]:
        batch = await self.translate_batch(
            [text],
            target_lang=target_lang,
            source_lang=source_lang,
        )
        first = batch["translations"][0]
        return {
            "original_text": first["original_text"],
            "translated_text": first["translated_text"],
            "source_lang": batch["source_lang"],
            "target_lang": batch["target_lang"],
            "cached": first["cached"],
            "fallback": first["fallback"],
            "engine": batch["engine"],
        }

    async def get_admin_status(self) -> dict[str, Any]:
        cfg = await self.get_language_settings()
        engine = get_translation_engine()
        cache_count = await self.db.translation_cache.count_documents({})
        failure_count = await self.db.translation_failures.count_documents({})
        by_lang_pipeline = [
            {"$group": {"_id": "$target_lang", "count": {"$sum": 1}}},
        ]
        by_lang_rows = await (await self.db.translation_cache.aggregate(by_lang_pipeline)).to_list(length=20)
        cache_by_lang = {row["_id"]: row["count"] for row in by_lang_rows}
        updated_at = cfg.get("updated_at")
        return {
            "engine": "nllb-200-distilled-600M-ct2-int8",
            "argos_evaluated": True,
            "argos_limitation": "Argos Translate supports en<->hi only; te, ml, ta, kn models are unavailable in argospm-index.",
            "translation_enabled": self.settings.translation_enabled,
            "model_dir": str(engine.model_dir),
            "model_present": engine.is_model_present,
            "model_loaded": engine.is_loaded,
            "load_error": engine.load_error,
            "default_language": cfg["default_language"],
            "enabled_languages": cfg["enabled_languages"],
            "languages": [
                {
                    "code": lang.code,
                    "name": lang.name,
                    "native_name": lang.native_name,
                    "enabled": lang.code in cfg["enabled_languages"],
                    "is_default": lang.code == cfg["default_language"],
                    "cached_entries": cache_by_lang.get(lang.code, 0),
                }
                for lang in SUPPORTED_LANGUAGES
            ],
            "cache_entries": cache_count,
            "memory_cache_entries": len(_lru_cache),
            "failure_count": failure_count,
            "updated_at": updated_at.isoformat() if isinstance(updated_at, datetime) else updated_at,
            "updated_by": cfg.get("updated_by"),
        }

    async def list_failures(self, limit: int = 50) -> list[dict[str, Any]]:
        cursor = self.db.translation_failures.find({}).sort("created_at", DESCENDING).limit(limit)
        docs = await cursor.to_list(length=limit)
        items: list[dict[str, Any]] = []
        for doc in docs:
            created = doc.get("created_at")
            items.append(
                {
                    "id": str(doc["_id"]),
                    "source_lang": doc.get("source_lang"),
                    "target_lang": doc.get("target_lang"),
                    "sample_text": doc.get("sample_text", ""),
                    "reason": doc.get("reason", ""),
                    "created_at": created.isoformat() if isinstance(created, datetime) else created,
                }
            )
        return items

    async def clear_cache(self, target_lang: str | None = None) -> dict[str, int]:
        query = {"target_lang": target_lang} if target_lang else {}
        res = await self.db.translation_cache.delete_many(query)
        mem_cleared = _lru_clear(target_lang)
        return {"db_deleted": res.deleted_count, "memory_deleted": mem_cleared}
