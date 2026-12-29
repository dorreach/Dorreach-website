"""Tests for server totals, idempotency, atomic stock reserve/rollback, ownership, and customer cancel."""

import httpx
from pymongo.asynchronous.database import AsyncDatabase

from app.core.security import hash_password
from app.modules.inventory.schemas import ReservationItem
from app.modules.inventory.service import InventoryService
from app.modules.users.models import UserRole
from app.modules.users.service import UsersService
from app.core.exceptions import ConflictError

API = "/api/v1"


async def _setup_order_fixture(client: httpx.AsyncClient, db: AsyncDatabase):
    users = UsersService(db)
    await users.create_user(
        name="Order Admin",
        email="orderadmin@example.com",
        phone="9876111111",
        password_hash=await hash_password("AdminPass123!"),
        role=UserRole.ADMIN,
    )
    admin_login = await client.post(
        f"{API}/auth/login",
        json={"identifier": "orderadmin@example.com", "password": "AdminPass123!"},
    )
    admin_h = {"Authorization": f"Bearer {admin_login.json()['data']['access_token']}"}

    cat = await client.post(f"{API}/admin/categories", json={"name": "Pantry"}, headers=admin_h)
    cat_id = cat.json()["data"]["id"]

    p1 = await client.post(
        f"{API}/admin/products",
        json={
            "name": "Raw Honey",
            "category_id": cat_id,
            "variants": [{"sku": "ORD-HNY", "pack_size": "500 g", "label": "500 g", "price": 430, "stock": 5}],
        },
        headers=admin_h,
    )
    p2 = await client.post(
        f"{API}/admin/products",
        json={
            "name": "Cow Ghee",
            "category_id": cat_id,
            "variants": [{"sku": "ORD-GHE", "pack_size": "500 ml", "label": "500 ml", "price": 940, "stock": 2}],
        },
        headers=admin_h,
    )

    u1_reg = await client.post(
        f"{API}/auth/register",
        json={"name": "Alice", "email": "alice@example.com", "password": "Password123!"},
    )
    u2_reg = await client.post(
        f"{API}/auth/register",
        json={"name": "Bob", "email": "bob@example.com", "password": "Password123!"},
    )
    alice_h = {"Authorization": f"Bearer {u1_reg.json()['data']['access_token']}"}
    bob_h = {"Authorization": f"Bearer {u2_reg.json()['data']['access_token']}"}

    addr = await client.post(
        f"{API}/users/me/addresses",
        json={
            "label": "Home",
            "recipient_name": "Alice",
            "phone": "9876543210",
            "line1": "Plot 42, Madhapur",
            "city": "Hyderabad",
            "state": "Telangana",
            "pincode": "500081",
        },
        headers=alice_h,
    )
    assert addr.status_code == 201
    addr_id = addr.json()["data"]["id"]

    return p1.json()["data"]["id"], p2.json()["data"]["id"], addr_id, alice_h, bob_h, admin_h


async def test_inventory_atomic_rollback_on_failure(client: httpx.AsyncClient, test_db: AsyncDatabase):
    p1_id, p2_id, _, _, _, admin_h = await _setup_order_fixture(client, test_db)
    inv = InventoryService(test_db)

    # First item succeeds (5 -> 3), second asks for 10 (only 2 available) -> must roll back p1 back to 5!
    failed = False
    try:
        await inv.reserve_items(
            [
                ReservationItem(product_id=p1_id, sku="ORD-HNY", quantity=2, product_name="Raw Honey"),
                ReservationItem(product_id=p2_id, sku="ORD-GHE", quantity=10, product_name="Cow Ghee"),
            ]
        )
    except ConflictError as exc:
        failed = True
        assert exc.code == "INSUFFICIENT_STOCK"

    assert failed is True

    p1_after = await client.get(f"{API}/admin/products/{p1_id}", headers=admin_h)
    p2_after = await client.get(f"{API}/admin/products/{p2_id}", headers=admin_h)
    assert p1_after.json()["data"]["variants"][0]["stock"] == 5
    assert p2_after.json()["data"]["variants"][0]["stock"] == 2


async def test_place_order_idempotency_ownership_and_cancel_restore(
    client: httpx.AsyncClient,
    test_db: AsyncDatabase,
):
    p1_id, p2_id, addr_id, alice_h, bob_h, admin_h = await _setup_order_fixture(client, test_db)

    # Alice adds items to cart: 2x430 + 1x940 = 1800
    await client.post(
        f"{API}/cart/items",
        json={"product_id": p1_id, "sku": "ORD-HNY", "quantity": 2},
        headers=alice_h,
    )
    await client.post(
        f"{API}/cart/items",
        json={"product_id": p2_id, "sku": "ORD-GHE", "quantity": 1},
        headers=alice_h,
    )

    # Missing idempotency key rejected
    no_key = await client.post(
        f"{API}/orders",
        json={"address_id": addr_id, "payment_method": "COD"},
        headers=alice_h,
    )
    assert no_key.status_code == 400

    # Place order
    idem_key = "checkout-idem-key-0001"
    order_res = await client.post(
        f"{API}/orders",
        json={"address_id": addr_id, "payment_method": "COD", "customer_note": "Call before delivery"},
        headers={**alice_h, "Idempotency-Key": idem_key},
    )
    assert order_res.status_code == 201
    order = order_res.json()["data"]
    assert order["order_number"].startswith("DR-")
    assert order["subtotal"] == 1800.0
    assert order["delivery_charge"] is None
    assert order["total"] == 1800.0
    assert order["status"] == "PLACED"
    assert order["payment_status"] == "PENDING"
    assert len(order["items"]) == 2
    assert len(order["status_history"]) == 1

    # Stock decremented (5->3, 2->1) and cart cleared
    assert (await client.get(f"{API}/admin/products/{p1_id}", headers=admin_h)).json()["data"]["variants"][0]["stock"] == 3
    assert (await client.get(f"{API}/admin/products/{p2_id}", headers=admin_h)).json()["data"]["variants"][0]["stock"] == 1
    assert (await client.get(f"{API}/cart", headers=alice_h)).json()["data"]["items"] == []

    # Duplicate click with same idempotency key returns SAME order (200), stock untouched
    dup_res = await client.post(
        f"{API}/orders",
        json={"address_id": addr_id, "payment_method": "COD"},
        headers={**alice_h, "Idempotency-Key": idem_key},
    )
    assert dup_res.status_code == 200
    assert dup_res.json()["data"]["order_number"] == order["order_number"]
    assert (await client.get(f"{API}/admin/products/{p1_id}", headers=admin_h)).json()["data"]["variants"][0]["stock"] == 3

    # Bob cannot read or cancel Alice's order or use Alice's address
    assert (await client.get(f"{API}/orders/{order['id']}", headers=bob_h)).status_code == 404
    assert (await client.post(f"{API}/orders/{order['id']}/cancel", json={}, headers=bob_h)).status_code == 404
    assert (
        await client.post(
            f"{API}/orders",
            json={"address_id": addr_id, "payment_method": "COD"},
            headers={**bob_h, "Idempotency-Key": "bob-stolen-address-key"},
        )
    ).status_code == 404

    # Alice cancels PLACED order -> restores stock once
    cancel_res = await client.post(
        f"{API}/orders/{order['id']}/cancel",
        json={"reason": "Ordered wrong pack size"},
        headers=alice_h,
    )
    assert cancel_res.status_code == 200
    assert cancel_res.json()["data"]["status"] == "CANCELLED"
    assert (await client.get(f"{API}/admin/products/{p1_id}", headers=admin_h)).json()["data"]["variants"][0]["stock"] == 5
    assert (await client.get(f"{API}/admin/products/{p2_id}", headers=admin_h)).json()["data"]["variants"][0]["stock"] == 2

    # Second cancel rejected, stock NOT double-restored
    cancel_again = await client.post(
        f"{API}/orders/{order['id']}/cancel",
        json={},
        headers=alice_h,
    )
    assert cancel_again.status_code == 409
    assert (await client.get(f"{API}/admin/products/{p1_id}", headers=admin_h)).json()["data"]["variants"][0]["stock"] == 5
