"""Tests for multilingual translation configuration, caching, masking, fallback, and admin controls."""

import httpx
from pymongo.asynchronous.database import AsyncDatabase

from app.core.security import hash_password
from app.modules.users.models import UserRole
from app.modules.users.service import UsersService
from app.services.translation_service import (
    TranslationService,
    _mask_entities,
    _unmask_entities,
)

API = "/api/v1"


async def _admin_headers(client: httpx.AsyncClient, db: AsyncDatabase) -> dict[str, str]:
    users = UsersService(db)
    await users.create_user(
        name="Lang Admin",
        email="langadmin@example.com",
        phone="9777766666",
        password_hash=await hash_password("AdminPass123!"),
        role=UserRole.ADMIN,
    )
    login = await client.post(
        f"{API}/auth/login",
        json={"identifier": "langadmin@example.com", "password": "AdminPass123!"},
    )
    token = login.json()["data"]["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_entity_masking_preserves_brand_price_sku_and_contact():
    raw = "Pure honey from DorReach costs ₹430 (DR-HNY-500G). Email care@dorreachfarms.com or +91 9876543210."
    masked, mapping = _mask_entities(raw)
    assert "DorReach" not in masked
    assert "₹430" not in masked
    assert "DR-HNY-500G" not in masked
    assert "care@dorreachfarms.com" not in masked
    restored = _unmask_entities(masked, mapping)
    assert restored == raw


async def test_languages_endpoint_and_admin_controls(
    client: httpx.AsyncClient,
    test_db: AsyncDatabase,
):
    res = await client.get(f"{API}/translation/languages")
    assert res.status_code == 200
    data = res.json()["data"]
    codes = [lang["code"] for lang in data["languages"]]
    assert codes == ["en", "hi", "te", "ml", "ta", "kn"]
    assert data["default_language"] == "en"

    # Anonymous access to admin translation endpoints must be blocked
    assert (await client.get(f"{API}/admin/translation/status")).status_code == 401

    admin_h = await _admin_headers(client, test_db)
    status_res = await client.get(f"{API}/admin/translation/status", headers=admin_h)
    assert status_res.status_code == 200
    st = status_res.json()["data"]
    assert st["argos_evaluated"] is True
    assert st["engine"] == "nllb-200-distilled-600M-ct2-int8"

    # Disable Tamil, set default to Telugu, ensure default stays enabled
    patch_res = await client.patch(
        f"{API}/admin/translation/settings",
        json={"default_language": "te", "enabled_languages": ["en", "hi", "te"]},
        headers=admin_h,
    )
    assert patch_res.status_code == 200
    updated = patch_res.json()["data"]
    assert updated["default_language"] == "te"
    assert set(updated["enabled_languages"]) == {"en", "hi", "te"}

    # Disabled language falls back gracefully to original text
    disabled_tr = await client.post(
        f"{API}/translation/translate",
        json={"text": "Raw honey jar", "target_lang": "ta", "source_lang": "en"},
    )
    assert disabled_tr.status_code == 200
    assert disabled_tr.json()["data"]["translated_text"] == "Raw honey jar"
    assert disabled_tr.json()["data"]["fallback"] is True

    # Reset back to all enabled + English default
    reset_res = await client.patch(
        f"{API}/admin/translation/settings",
        json={"default_language": "en", "enabled_languages": ["en", "hi", "te", "ml", "ta", "kn"]},
        headers=admin_h,
    )
    assert reset_res.status_code == 200


async def test_translation_cache_persistence_and_clear(
    client: httpx.AsyncClient,
    test_db: AsyncDatabase,
    monkeypatch,
):
    admin_h = await _admin_headers(client, test_db)
    calls = {"n": 0}

    def fake_translate_many(texts: list[str], source_lang: str, target_lang: str) -> list[str]:
        calls["n"] += 1
        return [f"[{target_lang}] {t}" for t in texts]

    from app.services import translation_service

    engine = translation_service.get_translation_engine()
    monkeypatch.setattr(engine, "translate_many", fake_translate_many)

    # Clear first to ensure deterministic cache behavior
    await TranslationService(test_db).clear_cache()

    first = await client.post(
        f"{API}/translation/batch",
        json={"texts": ["Honey from DorReach", "Pure Ghee ₹650"], "target_lang": "hi", "source_lang": "en"},
    )
    assert first.status_code == 200
    items = first.json()["data"]["translations"]
    assert calls["n"] == 1
    assert "DorReach" in items[0]["translated_text"]
    assert "₹650" in items[1]["translated_text"]
    assert items[0]["cached"] is False

    # Second identical call hits cache without invoking engine again
    second = await client.post(
        f"{API}/translation/batch",
        json={"texts": ["Honey from DorReach", "Pure Ghee ₹650"], "target_lang": "hi", "source_lang": "en"},
    )
    assert second.status_code == 200
    assert calls["n"] == 1
    assert second.json()["data"]["cache_hits"] == 2
    assert second.json()["data"]["translations"][0]["cached"] is True

    # Admin cache clear removes DB & memory cache entries
    clear_res = await client.post(
        f"{API}/admin/translation/cache/clear",
        json={"target_lang": "hi"},
        headers=admin_h,
    )
    assert clear_res.status_code == 200
    assert clear_res.json()["data"]["db_deleted"] == 2


async def test_user_preferred_language_persists(
    client: httpx.AsyncClient,
    test_db: AsyncDatabase,
):
    reg = await client.post(
        f"{API}/auth/register",
        json={"name": "Telugu User", "email": "teuser@example.com", "password": "UserPass123!"},
    )
    token = reg.json()["data"]["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    upd = await client.patch(
        f"{API}/users/me",
        json={"preferred_language": "te"},
        headers=headers,
    )
    assert upd.status_code == 200
    assert upd.json()["data"]["preferred_language"] == "te"

    me = await client.get(f"{API}/users/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["data"]["preferred_language"] == "te"


async def test_translation_failure_fallback_logged(
    client: httpx.AsyncClient,
    test_db: AsyncDatabase,
    monkeypatch,
):
    admin_h = await _admin_headers(client, test_db)
    from app.services import translation_service

    engine = translation_service.get_translation_engine()

    def boom(texts: list[str], source_lang: str, target_lang: str) -> list[str]:
        raise RuntimeError("Simulated offline engine failure")

    await TranslationService(test_db).clear_cache()
    monkeypatch.setattr(engine, "translate_many", boom)

    res = await client.post(
        f"{API}/translation/translate",
        json={"text": "Fallback test phrase", "target_lang": "kn", "source_lang": "en"},
    )
    assert res.status_code == 200
    payload = res.json()["data"]
    assert payload["translated_text"] == "Fallback test phrase"
    assert payload["fallback"] is True

    failures_res = await client.get(f"{API}/admin/translation/failures", headers=admin_h)
    assert failures_res.status_code == 200
    assert any("Simulated offline engine failure" in f["reason"] for f in failures_res.json()["data"])
