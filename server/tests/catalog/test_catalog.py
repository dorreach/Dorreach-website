"""Tests for Live Catalog CRUD, hidden listings, public filters, privacy (no farmer phone), and copying approved produce."""

import httpx
from pymongo.asynchronous.database import AsyncDatabase

from app.core.security import hash_password
from app.modules.catalog.models import (
    AVAILABILITY_OPTIONS,
    CROP_CATEGORIES,
    QUALITY_PROCESSING_OPTIONS,
    READINESS_OPTIONS,
    SUPPLIER_TYPES,
)
from app.modules.users.models import UserRole
from app.modules.users.service import UsersService

API = "/api/v1"

VALID_PNG = (
    b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01"
    b"\x08\x06\x00\x00\x00\x1f\x15c4\x00\x00\x00\x0bIDATx\x9cc`\x00\x00"
    b"\x00\x02\x00\x01H\xaf\xa4q\x00\x00\x00\x00IEND\xaeB`\x82"
)


async def _make_admin_headers(client: httpx.AsyncClient, db: AsyncDatabase) -> dict[str, str]:
    users = UsersService(db)
    await users.create_user(
        name="Catalog CMS Admin",
        email="catcmsadmin@example.com",
        phone="9876500004",
        password_hash=await hash_password("AdminPass123!"),
        role=UserRole.ADMIN,
    )
    login = await client.post(
        f"{API}/auth/login",
        json={"identifier": "catcmsadmin@example.com", "password": "AdminPass123!"},
    )
    return {"Authorization": f"Bearer {login.json()['data']['access_token']}"}


async def _make_customer_headers(client: httpx.AsyncClient) -> dict[str, str]:
    reg = await client.post(
        f"{API}/auth/register",
        json={"name": "Catalog Buyer", "email": "catbuyer@example.com", "password": "BuyerPass123!"},
    )
    return {"Authorization": f"Bearer {reg.json()['data']['access_token']}"}


def _catalog_payload(**overrides):
    payload = {
        "active": True,
        "availability": AVAILABILITY_OPTIONS[0],
        "readiness_status": READINESS_OPTIONS[0],
        "supplier_type": SUPPLIER_TYPES[0],
        "crop_category": CROP_CATEGORIES[0],
        "crop_name": "Sona Masoori Steam Rice",
        "variety": "BPT 5204",
        "business_use": "Hotels, Catering & Retail Supply",
        "quality_processing": QUALITY_PROCESSING_OPTIONS[0],
        "moisture_percent": "12.4%",
        "broken_or_kernel_count": "Under 3% Broken",
        "bag_size": "50 kg PP Bag",
        "total_quantity": "15 Metric Tons",
        "moq": "1 Metric Ton",
        "village": "Thadkamalla",
        "mandal": "Miryalaguda",
        "district": "Nalgonda",
        "state": "Telangana",
        "harvest_window": "Ready now",
        "photos": [
            {"url": "https://example.com/rice-1.jpg", "caption": "Sample 1", "verification_note": "Verified"}
        ],
        "translations": {
            "en": {
                "title": "Sona Masoori Steam Rice",
                "variety_label": "BPT 5204",
                "summary": "Clean sortex milled rice.",
                "quality_note": "12.4% moisture",
                "processing_note": "Sortex cleaned",
            }
        },
    }
    payload.update(overrides)
    return payload


async def test_catalog_public_privacy_hidden_toggle_and_copy_from_approved_produce(
    client: httpx.AsyncClient,
    test_db: AsyncDatabase,
):
    admin_h = await _make_admin_headers(client, test_db)
    cust_h = await _make_customer_headers(client)

    # Admin routes guarded
    assert (await client.post(f"{API}/admin/catalog", json=_catalog_payload())).status_code == 401
    assert (await client.post(f"{API}/admin/catalog", json=_catalog_payload(), headers=cust_h)).status_code == 403

    # Upload 2 private farmer photos & submit a produce listing
    p1 = (
        await client.post(
            f"{API}/produce-listings/upload-photo",
            files={"file": ("a.png", VALID_PNG, "image/png")},
        )
    ).json()["data"]["file_id"]
    p2 = (
        await client.post(
            f"{API}/produce-listings/upload-photo",
            files={"file": ("b.png", VALID_PNG, "image/png")},
        )
    ).json()["data"]["file_id"]

    farmer_phone = "9123456789"
    sub = await client.post(
        f"{API}/produce-listings",
        json={
            "supplier_type": SUPPLIER_TYPES[0],
            "supplier_name": "Secret Farmer",
            "phone": farmer_phone,
            "state": "Telangana",
            "district": "Nalgonda",
            "crop": "Rice",
            "variety": "BPT 5204",
            "stock_status": "Fresh / Ready Stock",
            "quantity": "15 Metric Tons",
            "moq": "1 Metric Ton",
            "moisture": "12.4%",
            "photo_1_id": p1,
            "photo_2_id": p2,
        },
    )
    assert sub.status_code == 201
    listing_id = (await client.get(f"{API}/admin/produce-listings", headers=admin_h)).json()["data"][0]["id"]

    # Copying from unapproved produce listing is blocked
    unapproved = await client.post(
        f"{API}/admin/catalog",
        json=_catalog_payload(source_produce_listing_id=listing_id, copy_source_photos=True, active=False),
        headers=admin_h,
    )
    assert unapproved.status_code == 400

    # Approve the produce listing
    await client.patch(
        f"{API}/admin/produce-listings/{listing_id}",
        json={"status": "UNDER_VERIFICATION"},
        headers=admin_h,
    )
    await client.patch(
        f"{API}/admin/produce-listings/{listing_id}",
        json={"status": "APPROVED"},
        headers=admin_h,
    )

    # Copy into Live Catalog as hidden (active=False) — never auto-publishes
    created = await client.post(
        f"{API}/admin/catalog",
        json=_catalog_payload(source_produce_listing_id=listing_id, copy_source_photos=True, active=False),
        headers=admin_h,
    )
    assert created.status_code == 201
    cat_item = created.json()["data"]
    cat_id = cat_item["id"]
    cat_code = cat_item["listing_code"]
    assert cat_item["active"] is False

    # Hidden item must NOT appear publicly
    pub_hidden = await client.get(f"{API}/catalog")
    assert pub_hidden.status_code == 200
    assert pub_hidden.json()["data"] == []

    # Admin enables visibility
    upd = await client.patch(f"{API}/admin/catalog/{cat_id}", json={"active": True}, headers=admin_h)
    assert upd.status_code == 200

    # Public API now returns it, strictly WITHOUT farmer phone or private supplier fields
    pub_res = await client.get(f"{API}/catalog", params={"crop_category": "Rice", "state": "Telangana"})
    assert pub_res.status_code == 200
    rows = pub_res.json()["data"]
    assert len(rows) == 1
    assert rows[0]["listing_code"] == cat_code
    assert farmer_phone not in str(rows[0])
    assert "phone" not in rows[0]
    assert "supplier_name" not in rows[0]

    # Public filters endpoint reflects Telangana + Nalgonda
    filters = (await client.get(f"{API}/catalog/filters", params={"state": "Telangana"})).json()["data"]
    assert "Telangana" in filters["states"]
    assert "Nalgonda" in filters["districts"]

    # Delete removes from public catalog
    del_res = await client.delete(f"{API}/admin/catalog/{cat_id}", headers=admin_h)
    assert del_res.status_code == 200
    assert (await client.get(f"{API}/catalog/{cat_code}")).status_code == 404
