"""Tests for 6-step produce listings, private photo uploads, admin-only photo access, rejection reasons, and CSV export."""

import httpx
from pymongo.asynchronous.database import AsyncDatabase

from app.core.security import hash_password
from app.modules.produce_listings.models import STOCK_STATUS_OPTIONS, SUPPLIER_TYPES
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
        name="Produce Admin",
        email="prodadmin@example.com",
        phone="9876500003",
        password_hash=await hash_password("AdminPass123!"),
        role=UserRole.ADMIN,
    )
    login = await client.post(
        f"{API}/auth/login",
        json={"identifier": "prodadmin@example.com", "password": "AdminPass123!"},
    )
    return {"Authorization": f"Bearer {login.json()['data']['access_token']}"}


async def _make_customer_headers(client: httpx.AsyncClient) -> dict[str, str]:
    reg = await client.post(
        f"{API}/auth/register",
        json={"name": "Farmer Guest", "email": "farmer@example.com", "password": "BuyerPass123!"},
    )
    return {"Authorization": f"Bearer {reg.json()['data']['access_token']}"}


async def _upload_sample_photo(client: httpx.AsyncClient) -> str:
    res = await client.post(
        f"{API}/produce-listings/upload-photo",
        files={"file": ("sample.png", VALID_PNG, "image/png")},
    )
    assert res.status_code == 201
    return res.json()["data"]["file_id"]


def _valid_produce(photo_1_id: str, photo_2_id: str, **overrides):
    payload = {
        "supplier_type": SUPPLIER_TYPES[0],
        "supplier_name": "Venkateswara Farm",
        "contact_person": "Venkatesh",
        "phone": "9988776655",
        "state": "Telangana",
        "district": "Nalgonda",
        "mandal": "Miryalaguda",
        "village": "Thadkamalla",
        "crop": "Paddy / Rice",
        "variety": "Sona Masoori BPT 5204",
        "stock_status": STOCK_STATUS_OPTIONS[0],
        "quantity": "12 Metric Tons",
        "bag_size": "50 kg PP Bag",
        "moq": "1 Metric Ton",
        "moisture": "12.5%",
        "broken_or_kernel": "Under 3%",
        "processing_details": "Sortex Cleaned",
        "photo_1_id": photo_1_id,
        "photo_2_id": photo_2_id,
    }
    payload.update(overrides)
    return payload


async def test_produce_listing_private_photos_verification_and_csv(
    client: httpx.AsyncClient,
    test_db: AsyncDatabase,
):
    admin_h = await _make_admin_headers(client, test_db)
    cust_h = await _make_customer_headers(client)

    # Reject non-image upload
    bad_upload = await client.post(
        f"{API}/produce-listings/upload-photo",
        files={"file": ("evil.txt", b"not an image", "text/plain")},
    )
    assert bad_upload.status_code in (400, 415, 422)

    p1 = await _upload_sample_photo(client)
    p2 = await _upload_sample_photo(client)

    # Reject duplicate photo_1_id == photo_2_id
    dup = await client.post(f"{API}/produce-listings", json=_valid_produce(p1, p1))
    assert dup.status_code == 400

    # Reject invalid phone
    bad_phone = await client.post(f"{API}/produce-listings", json=_valid_produce(p1, p2, phone="1234567890"))
    assert bad_phone.status_code == 422

    # Valid submission with idempotency key
    sub = await client.post(
        f"{API}/produce-listings",
        json=_valid_produce(p1, p2),
        headers={"Idempotency-Key": "prod-idem-1"},
    )
    assert sub.status_code == 201
    ref = sub.json()["data"]["reference_number"]
    assert ref.startswith("DR-SUP-")

    sub_dup = await client.post(
        f"{API}/produce-listings",
        json=_valid_produce(p1, p2),
        headers={"Idempotency-Key": "prod-idem-1"},
    )
    assert sub_dup.status_code == 201
    assert sub_dup.json()["data"]["reference_number"] == ref

    # Admin retrieves listing + private photo is admin-only
    items = (await client.get(f"{API}/admin/produce-listings", headers=admin_h)).json()["data"]
    assert len(items) == 1
    listing_id = items[0]["id"]
    photo_url = items[0]["photos"][0]["url"]

    assert (await client.get(photo_url)).status_code == 401
    assert (await client.get(photo_url, headers=cust_h)).status_code == 403
    admin_photo = await client.get(photo_url, headers=admin_h)
    assert admin_photo.status_code == 200
    assert admin_photo.headers["content-type"].startswith("image/")

    # Move to UNDER_VERIFICATION
    uv = await client.patch(
        f"{API}/admin/produce-listings/{listing_id}",
        json={"status": "UNDER_VERIFICATION"},
        headers=admin_h,
    )
    assert uv.status_code == 200
    assert uv.json()["data"]["status"] == "UNDER_VERIFICATION"

    # Reject without reason must fail
    no_reason = await client.patch(
        f"{API}/admin/produce-listings/{listing_id}",
        json={"status": "REJECTED"},
        headers=admin_h,
    )
    assert no_reason.status_code == 400
    assert no_reason.json()["error"]["code"] == "REJECTION_REASON_REQUIRED"

    # Reject with reason succeeds
    rej = await client.patch(
        f"{API}/admin/produce-listings/{listing_id}",
        json={"status": "REJECTED", "rejection_reason": "Photos are blurry; moisture exceeds 14%."},
        headers=admin_h,
    )
    assert rej.status_code == 200
    assert rej.json()["data"]["status"] == "REJECTED"
    assert rej.json()["data"]["rejection_reason"] == "Photos are blurry; moisture exceeds 14%."

    # Terminal transition (REJECTED -> APPROVED) rejected
    assert (
        await client.patch(
            f"{API}/admin/produce-listings/{listing_id}",
            json={"status": "APPROVED"},
            headers=admin_h,
        )
    ).status_code == 400

    # CSV export works and requires admin
    assert (await client.get(f"{API}/admin/produce-listings/export")).status_code == 401
    assert (await client.get(f"{API}/admin/produce-listings/export", headers=cust_h)).status_code == 403
    csv_res = await client.get(f"{API}/admin/produce-listings/export", headers=admin_h)
    assert csv_res.status_code == 200
    assert csv_res.content.startswith(b"\xef\xbb\xbf")
    assert ref in csv_res.content.decode("utf-8-sig")
