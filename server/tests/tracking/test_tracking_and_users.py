"""Tests for admin order status state machine, tracking, payments, profile, password change, and customers."""

import httpx
from pymongo.asynchronous.database import AsyncDatabase

from app.core.config import get_settings
from app.core.security import hash_password
from app.modules.users.models import UserRole
from app.modules.users.service import UsersService

API = "/api/v1"


async def _bootstrap_order_env(client: httpx.AsyncClient, db: AsyncDatabase):
    users = UsersService(db)
    await users.create_user(
        name="Ops Admin",
        email="ops@example.com",
        phone="9876222222",
        password_hash=await hash_password("AdminPass123!"),
        role=UserRole.ADMIN,
    )
    admin_login = await client.post(
        f"{API}/auth/login",
        json={"identifier": "ops@example.com", "password": "AdminPass123!"},
    )
    admin_h = {"Authorization": f"Bearer {admin_login.json()['data']['access_token']}"}

    cat = await client.post(f"{API}/admin/categories", json={"name": "Ghee"}, headers=admin_h)
    prod = await client.post(
        f"{API}/admin/products",
        json={
            "name": "Bilona Ghee",
            "category_id": cat.json()["data"]["id"],
            "variants": [{"sku": "TRK-GHE-1", "pack_size": "500 ml", "label": "500 ml", "price": 940, "stock": 10}],
        },
        headers=admin_h,
    )
    prod_id = prod.json()["data"]["id"]

    reg = await client.post(
        f"{API}/auth/register",
        json={"name": "Kiran", "email": "kiran@example.com", "phone": "9876333333", "password": "Password123!"},
    )
    cust_h = {"Authorization": f"Bearer {reg.json()['data']['access_token']}"}
    cust_id = reg.json()["data"]["user"]["id"]
    cust_refresh = reg.cookies.get(get_settings().refresh_cookie_name)

    addr = await client.post(
        f"{API}/users/me/addresses",
        json={
            "label": "Home",
            "recipient_name": "Kiran",
            "phone": "9876333333",
            "line1": "12 Green Park",
            "city": "Hyderabad",
            "state": "Telangana",
            "pincode": "500081",
        },
        headers=cust_h,
    )
    addr_id = addr.json()["data"]["id"]
    return prod_id, addr_id, cust_id, cust_h, cust_refresh, admin_h


async def test_full_order_lifecycle_and_invalid_jumps(client: httpx.AsyncClient, test_db: AsyncDatabase):
    prod_id, addr_id, _, cust_h, _, admin_h = await _bootstrap_order_env(client, test_db)

    await client.post(
        f"{API}/cart/items",
        json={"product_id": prod_id, "sku": "TRK-GHE-1", "quantity": 2},
        headers=cust_h,
    )
    order_res = await client.post(
        f"{API}/orders",
        json={"address_id": addr_id, "payment_method": "MANUAL"},
        headers={**cust_h, "Idempotency-Key": "lifecycle-order-key-1"},
    )
    order = order_res.json()["data"]
    oid = order["id"]

    # Invalid jump PLACED -> SHIPPED rejected
    bad_jump = await client.post(
        f"{API}/admin/orders/{oid}/status",
        json={"status": "SHIPPED"},
        headers=admin_h,
    )
    assert bad_jump.status_code == 409
    assert bad_jump.json()["error"]["code"] == "INVALID_STATUS_TRANSITION"

    # Confirming without delivery charge rejected
    no_dc = await client.post(
        f"{API}/admin/orders/{oid}/status",
        json={"status": "CONFIRMED"},
        headers=admin_h,
    )
    assert no_dc.status_code == 400
    assert no_dc.json()["error"]["code"] == "DELIVERY_CHARGE_REQUIRED"

    # Confirm with delivery charge 80 -> total = 1880 + 80 = 1960
    conf = await client.post(
        f"{API}/admin/orders/{oid}/status",
        json={"status": "CONFIRMED", "delivery_charge": 80, "note": "Verified stock"},
        headers=admin_h,
    )
    assert conf.status_code == 200
    assert conf.json()["data"]["delivery_charge"] == 80.0
    assert conf.json()["data"]["total"] == 1960.0

    # Mark PACKED -> customer can no longer cancel
    packed = await client.post(
        f"{API}/admin/orders/{oid}/status",
        json={"status": "PACKED"},
        headers=admin_h,
    )
    assert packed.status_code == 200
    cust_cancel_blocked = await client.post(f"{API}/orders/{oid}/cancel", json={}, headers=cust_h)
    assert cust_cancel_blocked.status_code == 409

    # Mark SHIPPED with courier & tracking
    shipped = await client.post(
        f"{API}/admin/orders/{oid}/status",
        json={
            "status": "SHIPPED",
            "courier_name": "DTDC",
            "tracking_id": "D99887766",
            "tracking_url": "https://track.example.com/D99887766",
        },
        headers=admin_h,
    )
    assert shipped.status_code == 200
    assert shipped.json()["data"]["courier"]["tracking_id"] == "D99887766"

    # Cancel after SHIPPED rejected
    assert (
        await client.post(f"{API}/admin/orders/{oid}/status", json={"status": "CANCELLED"}, headers=admin_h)
    ).status_code == 409

    # Mark PAID + DELIVERED
    paid = await client.patch(
        f"{API}/admin/orders/{oid}/payment",
        json={"payment_status": "PAID", "payment_reference": "UPI-12345"},
        headers=admin_h,
    )
    assert paid.status_code == 200
    assert paid.json()["data"]["payment_status"] == "PAID"
    assert len(paid.json()["data"]["payment_history"]) == 2

    deliv = await client.post(
        f"{API}/admin/orders/{oid}/status",
        json={"status": "DELIVERED", "note": "Handed to customer"},
        headers=admin_h,
    )
    assert deliv.status_code == 200
    assert deliv.json()["data"]["status"] == "DELIVERED"
    assert len(deliv.json()["data"]["status_history"]) == 5


async def test_admin_cancel_from_packed_restores_stock_and_keeps_paid(
    client: httpx.AsyncClient,
    test_db: AsyncDatabase,
):
    prod_id, addr_id, _, cust_h, _, admin_h = await _bootstrap_order_env(client, test_db)
    await client.post(
        f"{API}/cart/items",
        json={"product_id": prod_id, "sku": "TRK-GHE-1", "quantity": 3},
        headers=cust_h,
    )
    order = (
        await client.post(
            f"{API}/orders",
            json={"address_id": addr_id, "payment_method": "MANUAL"},
            headers={**cust_h, "Idempotency-Key": "packed-cancel-key-1"},
        )
    ).json()["data"]
    oid = order["id"]

    await client.post(f"{API}/admin/orders/{oid}/status", json={"status": "CONFIRMED", "delivery_charge": 0}, headers=admin_h)
    await client.patch(f"{API}/admin/orders/{oid}/payment", json={"payment_status": "PAID"}, headers=admin_h)
    await client.post(f"{API}/admin/orders/{oid}/status", json={"status": "PACKED"}, headers=admin_h)

    cancelled = await client.post(
        f"{API}/admin/orders/{oid}/status",
        json={"status": "CANCELLED", "note": "Customer requested cancellation"},
        headers=admin_h,
    )
    assert cancelled.status_code == 200
    assert cancelled.json()["data"]["status"] == "CANCELLED"
    # Payment remains PAID until admin manually marks REFUNDED
    assert cancelled.json()["data"]["payment_status"] == "PAID"

    # Stock restored 10 - 3 + 3 = 10
    p = await client.get(f"{API}/admin/products/{prod_id}", headers=admin_h)
    assert p.json()["data"]["variants"][0]["stock"] == 10


async def test_profile_password_change_and_admin_customers(client: httpx.AsyncClient, test_db: AsyncDatabase):
    _, _, cust_id, cust_h, _, admin_h = await _bootstrap_order_env(client, test_db)

    # Update profile
    upd = await client.patch(f"{API}/users/me", json={"name": "Kiran Rao"}, headers=cust_h)
    assert upd.status_code == 200
    assert upd.json()["data"]["name"] == "Kiran Rao"

    # Change password
    pw = await client.post(
        f"{API}/users/me/change-password",
        json={"current_password": "Password123!", "new_password": "NewStrongPassword99!"},
        headers=cust_h,
    )
    assert pw.status_code == 200

    # Admin customer list & detail
    clist = await client.get(f"{API}/admin/customers", headers=admin_h)
    assert clist.status_code == 200
    assert any(c["id"] == cust_id for c in clist.json()["data"])

    cdetail = await client.get(f"{API}/admin/customers/{cust_id}", headers=admin_h)
    assert cdetail.status_code == 200
    assert len(cdetail.json()["data"]["addresses"]) == 1

    # Admin blocks customer -> login & API immediately rejected
    blk = await client.patch(
        f"{API}/admin/customers/{cust_id}/block",
        json={"is_blocked": True},
        headers=admin_h,
    )
    assert blk.status_code == 200
    assert blk.json()["data"]["is_blocked"] is True

    assert (await client.get(f"{API}/users/me", headers=cust_h)).status_code == 403
    assert (
        await client.post(
            f"{API}/auth/login",
            json={"identifier": "kiran@example.com", "password": "NewStrongPassword99!"},
        )
    ).status_code == 403
