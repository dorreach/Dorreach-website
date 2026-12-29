"""Tests for store settings and admin dashboard KPI aggregations."""

import httpx
from pymongo.asynchronous.database import AsyncDatabase

from app.core.security import hash_password
from app.modules.users.models import UserRole
from app.modules.users.service import UsersService

API = "/api/v1"


async def test_settings_and_dashboard_summary(client: httpx.AsyncClient, test_db: AsyncDatabase):
    users = UsersService(db=test_db)
    await users.create_user(
        name="Dash Admin",
        email="dashadmin@example.com",
        phone="9876444444",
        password_hash=await hash_password("AdminPass123!"),
        role=UserRole.ADMIN,
    )
    admin_token = (
        await client.post(
            f"{API}/auth/login",
            json={"identifier": "dashadmin@example.com", "password": "AdminPass123!"},
        )
    ).json()["data"]["access_token"]
    admin_h = {"Authorization": f"Bearer {admin_token}"}

    # Public settings work unauthenticated (defaults before first save)
    pub_default = await client.get(f"{API}/settings/public")
    assert pub_default.status_code == 200
    assert "low_stock_threshold" not in pub_default.json()["data"]

    # Admin updates settings (low stock limit -> 8, WhatsApp normalized with 91 prefix)
    upd = await client.patch(
        f"{API}/admin/settings",
        json={
            "whatsapp_number": "9988776655",
            "contact_phone": "+91 99887 76655",
            "low_stock_threshold": 8,
            "manual_payment_instructions": "UPI: dorreach@upi",
        },
        headers=admin_h,
    )
    assert upd.status_code == 200
    assert upd.json()["data"]["whatsapp_number"] == "919988776655"
    assert upd.json()["data"]["low_stock_threshold"] == 8

    pub_after = await client.get(f"{API}/settings/public")
    assert pub_after.json()["data"]["whatsapp_number"] == "919988776655"
    assert pub_after.json()["data"]["manual_payment_instructions"] == "UPI: dorreach@upi"

    # Seed product with stock 7 (<= 8 threshold) and place 2 orders (1 PAID, 1 PENDING)
    cat_id = (await client.post(f"{API}/admin/categories", json={"name": "Honey"}, headers=admin_h)).json()["data"]["id"]
    prod_id = (
        await client.post(
            f"{API}/admin/products",
            json={
                "name": "Raw Honey",
                "category_id": cat_id,
                "variants": [{"sku": "DSH-1", "pack_size": "500 g", "label": "500 g", "price": 500, "stock": 7}],
            },
            headers=admin_h,
        )
    ).json()["data"]["id"]

    cust_token = (
        await client.post(
            f"{API}/auth/register",
            json={"name": "Buyer", "email": "dashbuyer@example.com", "password": "Password123!"},
        )
    ).json()["data"]["access_token"]
    cust_h = {"Authorization": f"Bearer {cust_token}"}
    addr_id = (
        await client.post(
            f"{API}/users/me/addresses",
            json={
                "label": "Home",
                "recipient_name": "Buyer",
                "phone": "9876543210",
                "line1": "10 Main Road",
                "city": "Hyderabad",
                "state": "Telangana",
                "pincode": "500081",
            },
            headers=cust_h,
        )
    ).json()["data"]["id"]

    # Order 1: 1 x 500 = 500, confirmed +50 = 550, PAID
    await client.post(f"{API}/cart/items", json={"product_id": prod_id, "sku": "DSH-1", "quantity": 1}, headers=cust_h)
    o1 = (
        await client.post(
            f"{API}/orders",
            json={"address_id": addr_id, "payment_method": "MANUAL"},
            headers={**cust_h, "Idempotency-Key": "dash-order-key-0001"},
        )
    ).json()["data"]
    await client.post(f"{API}/admin/orders/{o1['id']}/status", json={"status": "CONFIRMED", "delivery_charge": 50}, headers=admin_h)
    await client.patch(f"{API}/admin/orders/{o1['id']}/payment", json={"payment_status": "PAID"}, headers=admin_h)

    # Order 2: 2 x 500 = 1000, PLACED, PENDING
    await client.post(f"{API}/cart/items", json={"product_id": prod_id, "sku": "DSH-1", "quantity": 2}, headers=cust_h)
    await client.post(
        f"{API}/orders",
        json={"address_id": addr_id, "payment_method": "COD"},
        headers={**cust_h, "Idempotency-Key": "dash-order-key-0002"},
    )

    # Customer blocked from admin dashboard
    assert (await client.get(f"{API}/admin/dashboard/summary", headers=cust_h)).status_code == 403

    dash = await client.get(f"{API}/admin/dashboard/summary", headers=admin_h)
    assert dash.status_code == 200
    summary = dash.json()["data"]
    assert summary["orders_today"] == 2
    assert summary["pending_orders"] == 2
    assert summary["revenue_paid"] == 550.0
    assert summary["pending_payment_value"] == 1000.0
    assert summary["low_stock_threshold"] == 8
    assert summary["low_stock_count"] == 1
    assert summary["low_stock_variants"][0]["sku"] == "DSH-1"
    assert len(summary["recent_orders"]) == 2
