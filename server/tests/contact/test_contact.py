"""Tests for contact form submissions, categories, validation, honeypot, rate limits, roles, status, and CSV export."""

import httpx
from pymongo.asynchronous.database import AsyncDatabase

from app.core.security import hash_password
from app.modules.contact.models import CONTACT_CATEGORIES
from app.modules.contact.service import get_contact_rate_limiter
from app.modules.users.models import UserRole
from app.modules.users.service import UsersService

API = "/api/v1"


async def _make_admin_headers(client: httpx.AsyncClient, db: AsyncDatabase) -> dict[str, str]:
    users = UsersService(db)
    await users.create_user(
        name="Contact Admin",
        email="cntadmin@example.com",
        phone="9876500002",
        password_hash=await hash_password("AdminPass123!"),
        role=UserRole.ADMIN,
    )
    login = await client.post(
        f"{API}/auth/login",
        json={"identifier": "cntadmin@example.com", "password": "AdminPass123!"},
    )
    return {"Authorization": f"Bearer {login.json()['data']['access_token']}"}


async def _make_customer_headers(client: httpx.AsyncClient) -> dict[str, str]:
    reg = await client.post(
        f"{API}/auth/register",
        json={"name": "Caller", "email": "caller@example.com", "password": "BuyerPass123!"},
    )
    return {"Authorization": f"Bearer {reg.json()['data']['access_token']}"}


def _valid_contact(**overrides):
    payload = {
        "category": CONTACT_CATEGORIES[1],  # Farmer Support
        "name": "Lakshmi Narayana",
        "phone": "9848012345",
        "email": "lakshmi@example.com",
        "city": "Guntur",
        "message": "Need help listing 10 metric tons of paddy.",
    }
    payload.update(overrides)
    return payload


async def test_contact_flow_validation_honeypot_csv_and_status(
    client: httpx.AsyncClient,
    test_db: AsyncDatabase,
):
    admin_h = await _make_admin_headers(client, test_db)
    cust_h = await _make_customer_headers(client)

    # Validation
    assert (await client.post(f"{API}/contact", json=_valid_contact(phone="5551234567"))).status_code == 422
    assert (await client.post(f"{API}/contact", json=_valid_contact(category="Invalid"))).status_code == 422

    # Honeypot silently accepted without saving
    spam = await client.post(f"{API}/contact", json=_valid_contact(website="http://bot.example"))
    assert spam.status_code == 201
    assert spam.json()["data"]["reference_number"].endswith("-0000")
    assert await test_db.contact_messages.count_documents({}) == 0

    # Idempotent public submission
    r1 = await client.post(
        f"{API}/contact",
        json=_valid_contact(),
        headers={"Idempotency-Key": "cnt-idem-1"},
    )
    r2 = await client.post(
        f"{API}/contact",
        json=_valid_contact(),
        headers={"Idempotency-Key": "cnt-idem-1"},
    )
    assert r1.status_code == 201
    assert r1.json()["data"]["reference_number"] == r2.json()["data"]["reference_number"]
    assert r1.json()["data"]["reference_number"].startswith("DR-CNT-")

    # Role guards
    assert (await client.get(f"{API}/admin/contact")).status_code == 401
    assert (await client.get(f"{API}/admin/contact", headers=cust_h)).status_code == 403
    assert (await client.get(f"{API}/admin/contact/export", headers=cust_h)).status_code == 403

    # Category filter works
    msg_res = await client.get(
        f"{API}/admin/contact",
        params={"category": CONTACT_CATEGORIES[1]},
        headers=admin_h,
    )
    assert msg_res.status_code == 200
    assert len(msg_res.json()["data"]) == 1
    msg_id = msg_res.json()["data"][0]["id"]

    # Valid progression then terminal state blocks further transitions
    ok_upd = await client.patch(
        f"{API}/admin/contact/{msg_id}",
        json={"status": "CLOSED"},
        headers=admin_h,
    )
    assert ok_upd.status_code == 200
    bad = await client.patch(
        f"{API}/admin/contact/{msg_id}",
        json={"status": "CONTACTED"},
        headers=admin_h,
    )
    assert bad.status_code == 400
    assert bad.json()["error"]["code"] == "INVALID_STATUS_TRANSITION"

    # Valid transition + Indic script CSV check
    await client.post(
        f"{API}/contact",
        json=_valid_contact(
            category=CONTACT_CATEGORIES[0],
            name="తెలుగు రైతు",
            message="+HYPERLINK(\"http://evil\") help",
        ),
        headers=cust_h,
    )
    csv_res = await client.get(f"{API}/admin/contact/export", headers=admin_h)
    assert csv_res.status_code == 200
    assert csv_res.content.startswith(b"\xef\xbb\xbf")
    text = csv_res.content.decode("utf-8-sig")
    assert "తెలుగు రైతు" in text
    assert "'+HYPERLINK" in text


async def test_contact_rate_limit(client: httpx.AsyncClient, test_db: AsyncDatabase):
    limiter = get_contact_rate_limiter()
    for _ in range(limiter.max_attempts):
        res = await client.post(f"{API}/contact", json=_valid_contact())
        assert res.status_code == 201
    blocked = await client.post(f"{API}/contact", json=_valid_contact())
    assert blocked.status_code == 429
