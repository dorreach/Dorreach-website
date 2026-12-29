"""Shiprocket serviceability, token cache/401 refresh, idempotent shipment, retry, tracking & webhook tests."""

import json

import httpx
import pytest
from pymongo.asynchronous.database import AsyncDatabase

from app.core.config import get_settings
from app.core.security import hash_password
from app.modules.shipping.shiprocket_client import ShiprocketClient, clear_shiprocket_token_cache
from app.modules.users.models import UserRole
from app.modules.users.service import UsersService

API = "/api/v1"
TEST_SR_EMAIL = "ops@dorreachfarms.com"
TEST_SR_PASSWORD = "sr-test-password"
TEST_SR_WEBHOOK_SECRET = "sr-wh-secret-999"


async def _setup_ship_env(client: httpx.AsyncClient, db: AsyncDatabase):
    users = UsersService(db)
    await users.create_user(
        name="Ship Admin",
        email="shipadmin@example.com",
        phone="9876333333",
        password_hash=await hash_password("AdminPass123!"),
        role=UserRole.ADMIN,
    )
    admin_login = await client.post(
        f"{API}/auth/login",
        json={"identifier": "shipadmin@example.com", "password": "AdminPass123!"},
    )
    admin_h = {"Authorization": f"Bearer {admin_login.json()['data']['access_token']}"}

    cat = await client.post(f"{API}/admin/categories", json={"name": "Spices"}, headers=admin_h)
    prod = await client.post(
        f"{API}/admin/products",
        json={
            "name": "Guntur Chilli Powder",
            "category_id": cat.json()["data"]["id"],
            "weight_grams": 500,
            "length_cm": 14,
            "breadth_cm": 10,
            "height_cm": 8,
            "variants": [{"sku": "SR-CHL", "pack_size": "500 g", "label": "500 g", "price": 320, "stock": 15}],
        },
        headers=admin_h,
    )
    prod_id = prod.json()["data"]["id"]

    alice = await client.post(
        f"{API}/auth/register",
        json={"name": "Alice", "email": "alice.sr@example.com", "password": "Password123!"},
    )
    bob = await client.post(
        f"{API}/auth/register",
        json={"name": "Bob", "email": "bob.sr@example.com", "password": "Password123!"},
    )
    alice_h = {"Authorization": f"Bearer {alice.json()['data']['access_token']}"}
    bob_h = {"Authorization": f"Bearer {bob.json()['data']['access_token']}"}
    addr_id = (
        await client.post(
            f"{API}/users/me/addresses",
            json={
                "label": "Home",
                "recipient_name": "Alice",
                "phone": "9876543210",
                "line1": "10 Jubilee Hills",
                "city": "Hyderabad",
                "state": "Telangana",
                "pincode": "500033",
            },
            headers=alice_h,
        )
    ).json()["data"]["id"]
    await client.post(f"{API}/cart/items", json={"product_id": prod_id, "sku": "SR-CHL", "quantity": 2}, headers=alice_h)
    return prod_id, addr_id, alice_h, bob_h, admin_h


def _configure_shiprocket(monkeypatch: pytest.MonkeyPatch, state: dict):
    clear_shiprocket_token_cache()
    settings = get_settings()
    monkeypatch.setattr(settings, "shiprocket_email", TEST_SR_EMAIL)
    monkeypatch.setattr(settings, "shiprocket_password", TEST_SR_PASSWORD)
    monkeypatch.setattr(settings, "shiprocket_webhook_secret", TEST_SR_WEBHOOK_SECRET)

    def handler(request: httpx.Request) -> httpx.Response:
        path = request.url.path
        if path.endswith("/auth/login"):
            state["login_calls"] += 1
            return httpx.Response(200, json={"token": f"sr_jwt_{state['login_calls']}"})
        if state.get("expire_once"):
            state["expire_once"] = False
            return httpx.Response(401, json={"message": "Token expired"})
        if path.endswith("/courier/serviceability/"):
            pin = request.url.params.get("delivery_postcode")
            if pin == "999999":
                return httpx.Response(200, json={"data": {"available_courier_companies": []}})
            return httpx.Response(
                200,
                json={
                    "data": {
                        "available_courier_companies": [
                            {"courier_company_id": 22, "courier_name": "BlueDart", "rate": 110, "estimated_delivery_days": 2},
                            {"courier_company_id": 11, "courier_name": "Delhivery", "rate": 75, "estimated_delivery_days": 4},
                        ]
                    }
                },
            )
        if path.endswith("/orders/create/adhoc"):
            if state.get("fail_create"):
                return httpx.Response(500, json={"message": "Upstream outage"})
            state["adhoc_calls"] += 1
            return httpx.Response(200, json={"order_id": 9001, "shipment_id": 8001})
        if path.endswith("/courier/assign/awb"):
            return httpx.Response(
                200,
                json={"response": {"data": {"awb_code": "AWB123456789", "courier_name": "Delhivery", "courier_company_id": 11}}},
            )
        if path.endswith("/courier/generate/label"):
            return httpx.Response(200, json={"label_url": "https://cdn.shiprocket.test/label-8001.pdf"})
        if path.endswith("/manifests/generate"):
            return httpx.Response(200, json={"manifest_url": "https://cdn.shiprocket.test/manifest-8001.pdf"})
        if "/courier/track/awb/" in path:
            return httpx.Response(
                200,
                json={
                    "tracking_data": {
                        "shipment_status": 6,
                        "track_url": "https://shiprocket.co/tracking/AWB123456789",
                        "shipment_track_activities": [
                            {
                                "date": "2026-12-29 14:30:00",
                                "sr-status-label": "IN TRANSIT",
                                "sr-status": 18,
                                "activity": "Arrived at Hyderabad Hub",
                                "location": "Hyderabad",
                            }
                        ],
                    }
                },
            )
        return httpx.Response(404, json={"message": "unhandled"})

    transport = httpx.MockTransport(handler)
    orig_init = ShiprocketClient.__init__

    def patched_init(self, transport_arg=None):
        orig_init(self, transport=transport)

    monkeypatch.setattr(ShiprocketClient, "__init__", patched_init)


async def test_shiprocket_unconfigured_serviceability_fallback(client: httpx.AsyncClient, test_db: AsyncDatabase, monkeypatch: pytest.MonkeyPatch):
    clear_shiprocket_token_cache()
    settings = get_settings()
    monkeypatch.setattr(settings, "shiprocket_email", "")
    monkeypatch.setattr(settings, "shiprocket_password", "")

    res = await client.post(
        f"{API}/shipping/serviceability",
        json={"delivery_pincode": "500081", "weight_kg": 0.5, "cod": False, "order_value": 500},
    )
    assert res.status_code == 200
    data = res.json()["data"]
    assert data["provider_configured"] is False
    assert data["serviceable"] is True


async def test_shiprocket_serviceability_token_retry_shipment_and_webhook(
    client: httpx.AsyncClient,
    test_db: AsyncDatabase,
    monkeypatch: pytest.MonkeyPatch,
):
    state = {"login_calls": 0, "adhoc_calls": 0, "fail_create": False, "expire_once": False}
    _configure_shiprocket(monkeypatch, state)
    _, addr_id, alice_h, bob_h, admin_h = await _setup_ship_env(client, test_db)

    # Enable Shiprocket in settings
    await client.patch(
        f"{API}/admin/settings/shipping",
        json={"shiprocket_enabled": True, "pickup_location": "Primary", "pickup_pincode": "500081"},
        headers=admin_h,
    )

    # Live serviceability returns couriers sorted cheapest-first
    svc = await client.post(
        f"{API}/shipping/serviceability",
        json={"delivery_pincode": "500033", "weight_kg": 1.0, "cod": False, "order_value": 640},
    )
    assert svc.status_code == 200
    couriers = svc.json()["data"]["couriers"]
    assert couriers[0]["courier_name"] == "Delhivery"
    assert couriers[0]["rate"] == 75.0
    assert state["login_calls"] == 1

    # Unserviceable PIN returns serviceable=False and cached token reused
    unsvc = await client.post(
        f"{API}/shipping/serviceability",
        json={"delivery_pincode": "999999", "weight_kg": 1.0, "cod": False},
    )
    assert unsvc.json()["data"]["serviceable"] is False
    assert state["login_calls"] == 1

    # Token expiry triggers automatic 401 refresh retry
    state["expire_once"] = True
    svc_after_401 = await client.post(
        f"{API}/shipping/serviceability",
        json={"delivery_pincode": "500033", "weight_kg": 1.0, "cod": False},
    )
    assert svc_after_401.status_code == 200
    assert state["login_calls"] == 2

    # Place COD order
    order_res = await client.post(
        f"{API}/orders",
        json={"address_id": addr_id, "payment_method": "COD"},
        headers={**alice_h, "Idempotency-Key": "sr-ship-order-0001"},
    )
    assert order_res.status_code == 201
    order = order_res.json()["data"]
    order_id = order["id"]

    # Confirm failure preserves order for retry
    state["fail_create"] = True
    fail_ship = await client.post(
        f"{API}/admin/orders/{order_id}/create-shipment",
        json={"generate_manifest": True},
        headers=admin_h,
    )
    assert fail_ship.status_code == 502
    assert (await client.get(f"{API}/admin/orders/{order_id}", headers=admin_h)).json()["data"]["status"] == "PLACED"

    # Retry succeeds, assigns AWB + label + manifest
    state["fail_create"] = False
    ok_ship = await client.post(
        f"{API}/admin/orders/{order_id}/create-shipment",
        json={"courier_company_id": 11, "generate_manifest": True},
        headers=admin_h,
    )
    assert ok_ship.status_code == 200
    ship_data = ok_ship.json()["data"]["shipment"]
    assert ship_data["awb_number"] == "AWB123456789"
    assert ship_data["label_url"].endswith("label-8001.pdf")
    assert ship_data["manifest_url"].endswith("manifest-8001.pdf")

    # Duplicate shipment blocked
    dup_ship = await client.post(
        f"{API}/admin/orders/{order_id}/create-shipment",
        json={},
        headers=admin_h,
    )
    assert dup_ship.status_code == 409
    assert dup_ship.json()["error"]["code"] == "SHIPMENT_ALREADY_EXISTS"

    # Sync tracking pulls courier scans
    sync = await client.post(f"{API}/admin/orders/{order_id}/sync-tracking", headers=admin_h)
    assert sync.status_code == 200
    assert sync.json()["data"]["latest_mapped_status"] == "IN_TRANSIT"

    # Ownership guard on tracking AWB endpoint
    assert (await client.get(f"{API}/shipping/track/AWB123456789", headers=bob_h)).status_code == 403
    alice_track = await client.get(f"{API}/shipping/track/AWB123456789", headers=alice_h)
    assert alice_track.status_code == 200
    assert len(alice_track.json()["data"]["events"]) == 1

    # Shiprocket webhook secret validation
    wh_body = {
        "awb": "AWB123456789",
        "current_status": "Out for Delivery",
        "current_status_id": 17,
        "activity": "Out for delivery with agent",
        "location": "Jubilee Hills",
        "current_timestamp": "2026-12-29 17:00:00",
    }
    bad_wh = await client.post(
        f"{API}/webhooks/shiprocket",
        json=wh_body,
        headers={"x-api-key": "wrong-secret"},
    )
    assert bad_wh.status_code in (400, 401)

    good_wh = await client.post(
        f"{API}/webhooks/shiprocket",
        json=wh_body,
        headers={"x-api-key": TEST_SR_WEBHOOK_SECRET},
    )
    assert good_wh.status_code == 200
    updated_order = (await client.get(f"{API}/orders/{order_id}/tracking", headers=alice_h)).json()["data"]["order"]
    assert updated_order["status"] == "OUT_FOR_DELIVERY"

    # Duplicate webhook deduped
    dup_wh = await client.post(
        f"{API}/webhooks/shiprocket",
        json=wh_body,
        headers={"x-api-key": TEST_SR_WEBHOOK_SECRET},
    )
    assert dup_wh.status_code == 200
    assert dup_wh.json()["data"]["status"] == "duplicate"

    # Delivered via webhook
    delivered_wh = await client.post(
        f"{API}/webhooks/shiprocket",
        json={
            "awb": "AWB123456789",
            "current_status": "Delivered",
            "current_status_id": 7,
            "activity": "Delivered to recipient",
            "location": "Hyderabad",
            "current_timestamp": "2026-12-29 18:45:00",
        },
        headers={"x-api-key": TEST_SR_WEBHOOK_SECRET},
    )
    assert delivered_wh.status_code == 200
    assert (await client.get(f"{API}/orders/{order_id}/tracking", headers=alice_h)).json()["data"]["order"]["status"] == "DELIVERED"
