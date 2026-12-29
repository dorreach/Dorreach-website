"""Central language configuration for DorReach multilingual support.

Argos Translate evaluation note:
- Argos Translate officially ships English <-> Hindi (hi) only.
- Official pre-built .argosmodel packages for Telugu (te), Malayalam (ml),
  Tamil (ta), and Kannada (kn) are NOT available in argospm-index.
- Therefore, DorReach uses Meta's open-source NLLB-200-distilled-600M model
  quantized to INT8 for CTranslate2 (+ SentencePiece), which runs fully offline,
  free, with zero API keys and supports all 6 languages in all directions.
"""

from dataclasses import dataclass


@dataclass(frozen=True)
class LanguageMeta:
    code: str
    name: str
    native_name: str
    nllb_code: str
    direction: str = "ltr"


SUPPORTED_LANGUAGES: tuple[LanguageMeta, ...] = (
    LanguageMeta(code="en", name="English", native_name="English", nllb_code="eng_Latn"),
    LanguageMeta(code="hi", name="Hindi", native_name="हिंदी", nllb_code="hin_Deva"),
    LanguageMeta(code="te", name="Telugu", native_name="తెలుగు", nllb_code="tel_Telu"),
    LanguageMeta(code="ml", name="Malayalam", native_name="മലയാളം", nllb_code="mal_Mlym"),
    LanguageMeta(code="ta", name="Tamil", native_name="தமிழ்", nllb_code="tam_Taml"),
    LanguageMeta(code="kn", name="Kannada", native_name="ಕನ್ನಡ", nllb_code="kan_Knda"),
)

LANGUAGE_BY_CODE: dict[str, LanguageMeta] = {lang.code: lang for lang in SUPPORTED_LANGUAGES}
SUPPORTED_LANGUAGE_CODES: tuple[str, ...] = tuple(lang.code for lang in SUPPORTED_LANGUAGES)
DEFAULT_LANGUAGE_CODE: str = "en"
LANGUAGE_SETTINGS_DOC_ID: str = "language_settings"

# Exact terms preserved verbatim during neural translation.
PROTECTED_BRAND_TERMS: tuple[str, ...] = (
    "DorReach",
    "dorreachfarms.com",
    "FSSAI",
    "UPI",
    "COD",
    "MOQ",
    "FPO",
    "SHG",
    "B2B",
    "SKU",
    "API",
    "PIN",
)


def is_supported_language(code: str | None) -> bool:
    return bool(code and code.strip().lower() in LANGUAGE_BY_CODE)


def normalize_language_code(code: str | None, fallback: str = DEFAULT_LANGUAGE_CODE) -> str:
    if not code:
        return fallback
    cleaned = code.strip().lower().split("-")[0]
    return cleaned if cleaned in LANGUAGE_BY_CODE else fallback
