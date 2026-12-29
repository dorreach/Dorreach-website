"""Tests for categories, products, admin CRUD, SKU uniqueness, category sync, and image uploads."""

import httpx
from pymongo.asynchronous.database import AsyncDatabase

from app.core.security import hash_password
from app.modules.users.models import UserRole
from app.modules.users.service import UsersService

API = "/api/v1"

# Minimal valid 1x1 PNG bytes
VALID_PNG = (
    b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01"
    b"\x08\x06\x00\x00\x00\x1f\x15c4\x00\x00\x00\x0bIDATx\x9cc`\x00\x00"
    b"\x00\x02\x00\x01H\xaf\xa4q\x00\x00\x00\x00IEND\xaeB`\x82"
)


async def _make_admin_headers(client: httpx.AsyncClient, db: AsyncDatabase) -> dict[str, str]:
    users = UsersService(db)
    await users.create_user(
        name="Catalog Admin",
        email="catalogadmin@example.com",
        phone="9888877777",
        password_hash=await hash_password("AdminPass123!"),
        role=UserRole.ADMIN,
    )
    login = await client.post(
        f"{API}/auth/login",
        json={"identifier": "catalogadmin@example.com", "password": "AdminPass123!"},
    )
    token = login.json()["data"]["access_token"]
    return {"Authorization": f"Bearer {token}"}


async def _make_customer_headers(client: httpx.AsyncClient) -> dict[str, str]:
    reg = await client.post(
        f"{API}/auth/register",
        json={"name": "Buyer", "email": "buyer@example.com", "password": "BuyerPass123!"},
    )
    token = reg.json()["data"]["access_token"]
    return {"Authorization": f"Bearer {token}"}


async def test_category_and_product_crud_and_role_access(
    client: httpx.AsyncClient,
    test_db: AsyncDatabase,
):
    admin_h = await _make_admin_headers(client, test_db)
    cust_h = await _make_customer_headers(client)

    # Customer & anonymous cannot access admin routes
    assert (await client.post(f"{API}/admin/categories", json={"name": "Honey"})).status_code == 401
    assert (
        await client.post(f"{API}/admin/categories", json={"name": "Honey"}, headers=cust_h)
    ).status_code == 403

    # Create category
    cat_res = await client.post(
        f"{API}/admin/categories",
        json={"name": "Honey", "description": "Raw honey", "sort_order": 1},
        headers=admin_h,
    )
    assert cat_res.status_code == 201
    cat_id = cat_res.json()["data"]["id"]
    assert cat_res.json()["data"]["slug"] == "honey"

    # Duplicate slug rejected
    dup_cat = await client.post(
        f"{API}/admin/categories",
        json={"name": "Honey"},
        headers=admin_h,
    )
    assert dup_cat.status_code == 409

    # Create product
    prod_res = await client.post(
        f"{API}/admin/products",
        json={
            "name": "Forest Honey",
            "slug": "forest-honey",
            "category_id": cat_id,
            "short_description": "Pure forest harvest",
            "description": "Unheated multi-flora honey",
            "featured": True,
            "variants": [
                {"sku": "DR-FH-500", "pack_size": "500 g", "label": "500 g Jar", "price": 450, "mrp": 500, "stock": 15},
                {"sku": "DR-FH-1KG", "pack_size": "1 kg", "label": "1 kg Jar", "price": 850, "stock": 5},
            ],
        },
        headers=admin_h,
    )
    assert prod_res.status_code == 201
    prod_id = prod_res.json()["data"]["id"]
    assert prod_res.json()["data"]["min_price"] == 450.0
    assert prod_res.json()["data"]["total_stock"] == 20

    # Duplicate SKU across another product rejected
    dup_sku = await client.post(
        f"{API}/admin/products",
        json={
            "name": "Other Honey",
            "category_id": cat_id,
            "variants": [
                {"sku": "DR-FH-500", "pack_size": "500 g", "label": "500 g", "price": 400, "stock": 5},
            ],
        },
        headers=admin_h,
    )
    assert dup_sku.status_code == 409
    assert dup_sku.json()["error"]["code"] == "SKU_EXISTS"

    # Public listing, search, category filter, featured, detail
    pub_list = await client.get(f"{API}/products", params={"search": "forest", "category": "honey", "featured": True})
    assert pub_list.status_code == 200
    assert pub_list.json()["meta"]["total"] == 1
    assert pub_list.json()["data"][0]["slug"] == "forest-honey"

    detail = await client.get(f"{API}/products/forest-honey")
    assert detail.status_code == 200
    assert len(detail.json()["data"]["variants"]) == 2

    # Category rename syncs denormalized fields on products
    rename = await client.patch(
        f"{API}/admin/categories/{cat_id}",
        json={"name": "Pure Honey", "slug": "pure-honey"},
        headers=admin_h,
    )
    assert rename.status_code == 200
    assert rename.json()["data"]["product_count"] == 1

    detail_after = await client.get(f"{API}/products/forest-honey")
    assert detail_after.json()["data"]["category_name"] == "Pure Honey"
    assert detail_after.json()["data"]["category_slug"] == "pure-honey"

    # Cannot delete category while product is linked
    del_blocked = await client.delete(f"{API}/admin/categories/{cat_id}", headers=admin_h)
    assert del_blocked.status_code == 409
    assert del_blocked.json()["error"]["code"] == "CATEGORY_IN_USE"

    # Stock adjustment (absolute & delta)
    adj_res = await client.patch(
        f"{API}/admin/products/{prod_id}/variants/DR-FH-1KG/stock",
        json={"delta": -3},
        headers=admin_h,
    )
    assert adj_res.status_code == 200
    var_1kg = [v for v in adj_res.json()["data"]["variants"] if v["sku"] == "DR-FH-1KG"][0]
    assert var_1kg["stock"] == 2

    # Negative stock rejected
    neg_res = await client.patch(
        f"{API}/admin/products/{prod_id}/variants/DR-FH-1KG/stock",
        json={"delta": -10},
        headers=admin_h,
    )
    assert neg_res.status_code == 409

    # Low stock view includes DR-FH-1KG (stock 2 <= 10)
    stock_low = await client.get(
        f"{API}/admin/products/stock",
        params={"filter_mode": "low", "threshold": 10},
        headers=admin_h,
    )
    assert stock_low.status_code == 200
    assert any(r["sku"] == "DR-FH-1KG" for r in stock_low.json()["data"])

    # Deactivating hides product from public listing
    hide_res = await client.patch(
        f"{API}/admin/products/{prod_id}/status",
        json={"active": False},
        headers=admin_h,
    )
    assert hide_res.status_code == 200
    assert (await client.get(f"{API}/products/forest-honey")).status_code == 404


async def test_image_upload_validation(client: httpx.AsyncClient, test_db: AsyncDatabase):
    admin_h = await _make_admin_headers(client, test_db)

    # Valid PNG
    ok_upload = await client.post(
        f"{API}/admin/products/upload-image",
        files={"file": ("sample.png", VALID_PNG, "image/png")},
        headers=admin_h,
    )
    assert ok_upload.status_code == 200
    url = ok_upload.json()["data"]["url"]
    assert url.startswith("/uploads/products/") and url.endswith(".png")

    # Spoofed content (text claiming to be PNG) rejected
    fake_upload = await client.post(
        f"{API}/admin/products/upload-image",
        files={"file": ("evil.png", b"not a real png file", "image/png")},
        headers=admin_h,
    )
    assert fake_upload.status_code == 400
    assert fake_upload.json()["error"]["code"] == "INVALID_IMAGE_CONTENT"

    # Disallowed MIME type rejected
    bad_mime = await client.post(
        f"{API}/admin/products/upload-image",
        files={"file": ("doc.svg", b"<svg></svg>", "image/svg+xml")},
        headers=admin_h,
    )
    assert bad_mime.status_code == 400
    assert bad_mime.json()["error"]["code"] == "INVALID_IMAGE_TYPE"


async def test_video_upload_validation(client: httpx.AsyncClient, test_db: AsyncDatabase):
    admin_h = await _make_admin_headers(client, test_db)
    valid_mp4 = b"\x00\x00\x00\x18ftypisom\x00\x00\x02\x00isomiso2mp41"

    ok_vid = await client.post(
        f"{API}/admin/products/upload-video",
        files={"file": ("demo.mp4", valid_mp4, "video/mp4")},
        headers=admin_h,
    )
    assert ok_vid.status_code == 200
    vid_data = ok_vid.json()["data"]
    assert vid_data["url"].startswith("/uploads/videos/") and vid_data["url"].endswith(".mp4")
    assert vid_data["compressed"] is False
    assert vid_data["final_size_bytes"] == vid_data["original_size_bytes"] == len(valid_mp4)

    bad_vid = await client.post(
        f"{API}/admin/products/upload-video",
        files={"file": ("fake.mp4", b"not a real video bytes", "video/mp4")},
        headers=admin_h,
    )
    assert bad_vid.status_code == 400
    assert bad_vid.json()["error"]["code"] == "INVALID_VIDEO_CONTENT"

    bad_mime = await client.post(
        f"{API}/admin/products/upload-video",
        files={"file": ("clip.avi", b"RIFF0000AVI ", "video/x-msvideo")},
        headers=admin_h,
    )
    assert bad_mime.status_code == 400
    assert bad_mime.json()["error"]["code"] == "INVALID_VIDEO_TYPE"


async def test_video_auto_compression_above_limit(tmp_path):
    import io
    import subprocess
    from fastapi import UploadFile
    from starlette.datastructures import Headers
    from app.shared.storage import LocalStorageBackend
    from app.shared.video_compress import resolve_ffmpeg_exe

    ffmpeg_exe = resolve_ffmpeg_exe()
    assert ffmpeg_exe is not None

    # Generate a real high-bitrate synthetic MP4 (~1-2 MB) to exercise compression.
    src_mp4 = tmp_path / "source_big.mp4"
    proc = subprocess.run(
        [
            ffmpeg_exe,
            "-hide_banner",
            "-nostdin",
            "-y",
            "-f",
            "lavfi",
            "-i",
            "testsrc2=size=1280x720:rate=30:duration=3",
            "-f",
            "lavfi",
            "-i",
            "sine=frequency=440:duration=3",
            "-c:v",
            "libx264",
            "-preset",
            "ultrafast",
            "-b:v",
            "4000k",
            "-c:a",
            "aac",
            "-pix_fmt",
            "yuv420p",
            str(src_mp4),
        ],
        capture_output=True,
        check=True,
    )
    assert proc.returncode == 0
    raw_bytes = src_mp4.read_bytes()
    assert len(raw_bytes) > 500_000

    target_limit = 300_000
    storage = LocalStorageBackend(
        base_dir=tmp_path / "uploads",
        max_video_bytes=target_limit,
        max_raw_video_bytes=20 * 1024 * 1024,
    )
    upload = UploadFile(
        file=io.BytesIO(raw_bytes),
        filename="large_demo.mp4",
        headers=Headers({"content-type": "video/mp4"}),
    )
    result = await storage.save_video(upload, subdir="videos")

    assert result.compressed is True
    assert result.original_size_bytes == len(raw_bytes)
    assert result.final_size_bytes <= target_limit
    assert result.url.startswith("/uploads/videos/") and result.url.endswith(".mp4")

    saved_file = tmp_path / "uploads" / "videos" / result.url.split("/")[-1]
    assert saved_file.is_file()
    saved_bytes = saved_file.read_bytes()
    assert len(saved_bytes) == result.final_size_bytes
    assert saved_bytes[4:8] == b"ftyp"
