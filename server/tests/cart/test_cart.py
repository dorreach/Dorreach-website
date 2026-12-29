"""Tests for server cart persistence and guest cart merge (internal stock hidden from shoppers)."""

import httpx
from pymongo.asynchronous.database import AsyncDatabase

from app.core.security import hash_password
from app.modules.users.models import UserRole
from app.modules.users.service import UsersService

API = "/api/v1"


async def _seed_catalog_and_customer(client: httpx.AsyncClient, db: AsyncDatabase):
    users = UsersService(db)
    await users.create_user(
        name="Admin",
        email="cartadmin@example.com",
        phone="9876000001",
        password_hash=await hash_password("AdminPass123!"),
        role=UserRole.ADMIN,
    )
    admin_login = await client.post(
        f"{API}/auth/login",
        json={"identifier": "cartadmin@example.com", "password": "AdminPass123!"},
    )
    admin_h = {"Authorization": f"Bearer {admin_login.json()['data']['access_token']}"}

    cat = await client.post(f"{API}/admin/categories", json={"name": "Honey"}, headers=admin_h)
    cat_id = cat.json()["data"]["id"]

    prod = await client.post(
        f"{API}/admin/products",
        json={
            "name": "Wild Honey",
            "category_id": cat_id,
            "variants": [
                {"sku": "WH-500G", "pack_size": "500 g", "label": "500 g Jar", "price": 430, "stock": 3},
                {"sku": "WH-1KG", "pack_size": "1 kg", "label": "1 kg Jar", "price": 800, "stock": 0},
            ],
        },
        headers=admin_h,
    )
    prod_id = prod.json()["data"]["id"]

    cust_reg = await client.post(
        f"{API}/auth/register",
        json={"name": "Guest Buyer", "email": "guestbuyer@example.com", "password": "BuyerPass123!"},
    )
    cust_h = {"Authorization": f"Bearer {cust_reg.json()['data']['access_token']}"}
    return prod_id, cust_h, admin_h


async def test_cart_crud_guest_merge_and_hidden_stock(client: httpx.AsyncClient, test_db: AsyncDatabase):
    prod_id, cust_h, _ = await _seed_catalog_and_customer(client, test_db)

    # Public product listing hides internal stock and MRP
    pub = await client.get(f"{API}/products")
    assert pub.status_code == 200
    pub_prod = pub.json()["data"][0]
    assert "total_stock" not in pub_prod
    assert "in_stock" not in pub_prod
    assert "stock" not in pub_prod["variants"][0]
    assert "mrp" not in pub_prod["variants"][0]

    # Add 2 of WH-500G (stock is internal only, not exposed in cart response)
    add_res = await client.post(
        f"{API}/cart/items",
        json={"product_id": prod_id, "sku": "WH-500G", "quantity": 2},
        headers=cust_h,
    )
    assert add_res.status_code == 200
    assert add_res.json()["data"]["subtotal"] == 860.0
    assert add_res.json()["data"]["total_items"] == 2
    assert "max_stock" not in add_res.json()["data"]["items"][0]

    # Merge guest cart: sums WH-500G (2+5=7) and adds WH-1KG (1) without leaking stock
    merge_res = await client.post(
        f"{API}/cart/merge",
        json={
            "items": [
                {"product_id": prod_id, "sku": "WH-500G", "quantity": 5},
                {"product_id": prod_id, "sku": "WH-1KG", "quantity": 1},
            ]
        },
        headers=cust_h,
    )
    assert merge_res.status_code == 200
    body = merge_res.json()["data"]
    assert body["cart"]["total_items"] == 8
    assert body["cart"]["subtotal"] == 3810.0

    # Update quantity to 1, then remove via 0
    upd_res = await client.patch(f"{API}/cart/items/WH-500G", json={"quantity": 1}, headers=cust_h)
    assert upd_res.status_code == 200
    rem_res = await client.patch(f"{API}/cart/items/WH-500G", json={"quantity": 0}, headers=cust_h)
    assert rem_res.status_code == 200
    assert len(rem_res.json()["data"]["items"]) == 1
