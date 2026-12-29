"""Tests for buyer & catalog enquiries, validation, honeypot, rate limits, idempotency, roles, status jumps, and CSV export."""

import httpx
from pymongo.asynchronous.database import AsyncDatabase

from app.core.security import hash_password
from app.modules.enquiries.models import BUYER_TYPES, DELIVERY_TIMELINES
from app.modules.enquiries.service import get_enquiry_rate_limiter
from app.modules.users.models import UserRole
from app.modules.users.service import UsersService

API = "/api/v1"


async def _make_admin_headers(client: httpx.AsyncClient, db: AsyncDatabase) -> dict[str, str]:
    users = UsersService(db)
    await users.create_user(
        name="Enquiry Admin",
        email="enqadmin@example.com",
        phone="9876500001",
        password_hash=await hash_password("AdminPass123!"),
        role=UserRole.ADMIN,
    )
    login = await client.post(
        f"{API}/auth/login",
        json={"identifier": "enqadmin@example.com", "password": "AdminPass123!"},
    )
    return {"Authorization": f"Bearer {login.json()['data']['access_token']}"}


async def _make_customer_headers(client: httpx.AsyncClient) -> dict[str, str]:
    reg = await client.post(
        f"{API}/auth/register",
        json={"name": "Signed Buyer", "email": "signedbuyer@example.com", "password": "BuyerPass123!"},
    )
    return {"Authorization": f"Bearer {reg.json()['data']['access_token']}"}


def _valid_enquiry(**overrides):
    payload = {
        "buyer_name": "Ramesh Kumar",
        "business_name": "Annapurna Foods",
        "buyer_type": BUYER_TYPES[0],
        "phone": "9876543210",
        "delivery_city": "Hyderabad",
        "pin_code": "500081",
        "required_products": "Sona Masoori Rice",
        "required_quantity": "2 Metric Tons",
        "delivery_timeline": DELIVERY_TIMELINES[1],
        "additional_requirements": "Moisture below 13%",
    }
    payload.update(overrides)
    return payload


async def test_enquiry_validation_honeypot_idempotency_and_user_linking(
    client: httpx.AsyncClient,
    test_db: AsyncDatabase,
):
    admin_h = await _make_admin_headers(client, test_db)
    cust_h = await _make_customer_headers(client)

    # Validation: invalid Indian mobile & invalid PIN rejected
    bad_phone = await client.post(f"{API}/enquiries", json=_valid_enquiry(phone="1234567890"))
    assert bad_phone.status_code == 422

    bad_pin = await client.post(f"{API}/enquiries", json=_valid_enquiry(pin_code="012345"))
    assert bad_pin.status_code == 422

    # Honeypot: returns 201 silently without saving to DB
    spam = await client.post(f"{API}/enquiries", json=_valid_enquiry(website="https://spam.example"))
    assert spam.status_code == 201
    assert spam.json()["data"]["reference_number"].endswith("-0000")
    assert await test_db.enquiries.count_documents({}) == 0

    # Anonymous catalog enquiry with idempotency key
    cat_payload = _valid_enquiry(listing_code="DR-LC-101", source="catalog")
    r1 = await client.post(
        f"{API}/enquiries",
        json=cat_payload,
        headers={"Idempotency-Key": "idem-enq-1"},
    )
    r2 = await client.post(
        f"{API}/enquiries",
        json=cat_payload,
        headers={"Idempotency-Key": "idem-enq-1"},
    )
    assert r1.status_code == 201
    assert r2.status_code == 201
    assert r1.json()["data"]["reference_number"] == r2.json()["data"]["reference_number"]
    assert r1.json()["data"]["source"] == "catalog"
    assert r1.json()["data"]["reference_number"].startswith("DR-BUY-")

    # Signed-in direct enquiry links to user + test formula injection cell in CSV
    direct_payload = _valid_enquiry(
        business_name="=SUM(1,1) Spice House",
        buyer_name="Signed Buyer",
    )
    r3 = await client.post(f"{API}/enquiries", json=direct_payload, headers=cust_h)
    assert r3.status_code == 201
    assert r3.json()["data"]["source"] == "direct"

    # Admin sees 2 separate sources & user linking
    cat_list = await client.get(f"{API}/admin/enquiries?source=catalog", headers=admin_h)
    assert cat_list.status_code == 200
    assert len(cat_list.json()["data"]) == 1
    assert cat_list.json()["data"][0]["listing_code"] == "DR-LC-101"
    assert cat_list.json()["data"][0]["user_id"] is None

    dir_list = await client.get(f"{API}/admin/enquiries?source=direct", headers=admin_h)
    assert dir_list.status_code == 200
    assert len(dir_list.json()["data"]) == 1
    assert dir_list.json()["data"][0]["user_name"] == "Signed Buyer"

    # CSV export includes UTF-8 BOM and neutralizes formula injection
    csv_res = await client.get(f"{API}/admin/enquiries/export?source=direct", headers=admin_h)
    assert csv_res.status_code == 200
    assert csv_res.content.startswith(b"\xef\xbb\xbf")
    csv_text = csv_res.content.decode("utf-8-sig")
    assert "'=SUM(1,1) Spice House" in csv_text


async def test_enquiry_roles_status_transitions_and_dashboard_counts(
    client: httpx.AsyncClient,
    test_db: AsyncDatabase,
):
    admin_h = await _make_admin_headers(client, test_db)
    cust_h = await _make_customer_headers(client)

    created = await client.post(f"{API}/enquiries", json=_valid_enquiry())
    assert created.status_code == 201

    # Anonymous and customer blocked on all admin endpoints including CSV export
    for path in (
        f"{API}/admin/enquiries",
        f"{API}/admin/enquiries/export",
        f"{API}/admin/dashboard/counts",
    ):
        assert (await client.get(path)).status_code == 401
        assert (await client.get(path, headers=cust_h)).status_code == 403

    rows = (await client.get(f"{API}/admin/enquiries", headers=admin_h)).json()["data"]
    enq_id = rows[0]["id"]

    # Dashboard counts reflect NEW direct enquiry
    counts = (await client.get(f"{API}/admin/dashboard/counts", headers=admin_h)).json()["data"]
    assert counts["buyer_enquiries_new"] == 1
    assert counts["catalog_enquiries_new"] == 0

    # Valid transition + note + follow-up date
    ok_upd = await client.patch(
        f"{API}/admin/enquiries/{enq_id}",
        json={
            "status": "CONTACTED",
            "follow_up_date": "2026-12-31",
            "internal_note": "Sent landed quote via WhatsApp.",
            "status_note": "Spoke with buyer.",
        },
        headers=admin_h,
    )
    assert ok_upd.status_code == 200
    data = ok_upd.json()["data"]
    assert data["status"] == "CONTACTED"
    assert data["follow_up_date"] == "2026-12-31"
    assert len(data["internal_notes"]) == 1
    assert len(data["status_history"]) == 2

    # Backward/invalid transition (CONTACTED -> NEW) rejected
    bad_jump = await client.patch(
        f"{API}/admin/enquiries/{enq_id}",
        json={"status": "NEW"},
        headers=admin_h,
    )
    assert bad_jump.status_code == 400
    assert bad_jump.json()["error"]["code"] == "INVALID_STATUS_TRANSITION"

    # Dashboard NEW count drops to 0
    counts2 = (await client.get(f"{API}/admin/dashboard/counts", headers=admin_h)).json()["data"]
    assert counts2["buyer_enquiries_new"] == 0


async def test_enquiry_rate_limit(client: httpx.AsyncClient, test_db: AsyncDatabase):
    limiter = get_enquiry_rate_limiter()
    # Exhaust limit for test IP
    for _ in range(limiter.max_attempts):
        res = await client.post(f"{API}/enquiries", json=_valid_enquiry())
        assert res.status_code == 201
    blocked = await client.post(f"{API}/enquiries", json=_valid_enquiry())
    assert blocked.status_code == 429
