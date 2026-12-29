"""Tests for internal product shipping weights, dimensions, presets, volumetric billing, privacy & overrides."""

import json

import httpx
import pytest
from pymongo.asynchronous.database import AsyncDatabase

from app.core.config import get_settings
from app.core.security import hash_password
from app.modules.shipping.shiprocket_client import ShiprocketClient, clear_shiprocket_token_cache
from app.modules.users.models import UserRole
from app.modules.users.service import UsersService
from app.shared.shipping_calculator import (
    DEFAULT_PACKAGE_PRESETS,
    calculate_order_shipping_package,
    calculate_volumetric_weight_kg,
    round_up_courier_slab_kg,
)

API = "/api/v1"
FORBIDDEN_CUSTOMER_KEYS = {
    "net_weight_grams",
    "packaging_weight_grams",
    "final_packed_weight_grams",
    "weight_grams",
    "length_cm",
    "breadth_cm",
    "height_cm",
    "packaging_type",
    "shipping_category",
    "fragile_or_liquid",
    "shipping_snapshot",
    "shipping_override_history",
    "weight_kg",
    "volumetric_weight_kg",
}


def test_volumetric_and_slab_billing_math():
    # Lightweight bulky carton: 40x30x20 / 5000 = 4.8 kg volumetric > 1.2 kg actual
    assert calculate_volumetric_weight_kg(40, 30, 20, divisor=5000) == 4.8
    assert round_up_courier_slab_kg(4.8, 0.5) == 5.0
    assert round_up_courier_slab_kg(0.32, 0.5) == 0.5

    pkg = calculate_order_shipping_package(
        items_with_shipping=[
            {
                "sku": "JAR-1",
                "product_name": "Forest Honey",
                "quantity": 2,
                "net_weight_grams": 500,
                "packaging_weight_grams": 220,
                "final_packed_weight_grams": 720,
                "length_cm": 10,
                "breadth_cm": 10,
                "height_cm": 14,
                "packaging_type": "GLASS_JAR",
                "shipping_category": "FRAGILE",
                "fragile_or_liquid": True,
            },
            {
                "sku": "PCH-1",
                "product_name": "Turmeric Pouch",
                "quantity": 1,
                "net_weight_grams": 250,
                "packaging_weight_grams": 20,
                "final_packed_weight_grams": 270,
                "length_cm": 16,
                "breadth_cm": 10,
                "height_cm": 6,
                "packaging_type": "POUCH",
                "shipping_category": "DRY_GOODS",
                "fragile_or_liquid": False,
            },
        ],
        package_presets=DEFAULT_PACKAGE_PRESETS,
        volumetric_divisor=5000.0,
        fragile_cushioning_grams=150,
        use_slab_rounding=True,
        slab_step_kg=0.5,
    )
    assert pkg["is_complete"] is True
    # Total items packed = 2*720 + 270 = 1710g (> SMALL_BOX max 1500g) -> MEDIUM_BOX (26x20x16, tare 250g)
    assert pkg["package_preset_code"] == "MEDIUM_BOX"
    assert pkg["total_net_weight_grams"] == 1250
    assert pkg["total_item_packaging_weight_grams"] == 460
    assert pkg["outer_box_tare_grams"] == 250
    assert pkg["fragile_cushioning_grams"] == 150
    assert pkg["final_packed_weight_grams"] == 2110  # 1710 + 250 + 150
    # Volumetric of 26x20x16 = 8320 / 5000 = 1.664 kg < actual 2.110 kg -> ACTUAL billing, slab 2.5 kg
    assert pkg["actual_packed_weight_kg"] == 2.11
    assert pkg["volumetric_weight_kg"] == 1.664
    assert pkg["weight_basis"] == "ACTUAL"
    assert pkg["courier_slab_kg"] == 2.5
    assert pkg["chargeable_weight_kg"] == 2.5
    assert pkg["fragile_or_liquid"] is True


def test_volumetric_dominates_for_bulky_light_box():
    pkg = calculate_order_shipping_package(
        items_with_shipping=[
            {
                "sku": "BULK-1",
                "product_name": "Light Gift Box",
                "quantity": 1,
                "net_weight_grams": 200,
                "packaging_weight_grams": 100,
                "final_packed_weight_grams": 300,
                "length_cm": 34,
                "breadth_cm": 26,
                "height_cm": 22,
                "packaging_type": "CORRUGATED_BOX",
                "shipping_category": "STANDARD",
                "fragile_or_liquid": False,
            }
        ],
        package_presets=DEFAULT_PACKAGE_PRESETS,
        volumetric_divisor=5000.0,
        fragile_cushioning_grams=150,
        use_slab_rounding=True,
        slab_step_kg=0.5,
    )
    assert pkg["package_preset_code"] == "LARGE_CARTON"
    # Actual = 300 + 450 tare = 0.75 kg; Volumetric = 36*28*24/5000 = 4.838 kg
    assert pkg["weight_basis"] == "VOLUMETRIC"
    assert pkg["chargeable_weight_kg"] == 5.0


def _assert_no_internal_shipping_keys(obj, path="root"):
    if isinstance(obj, dict):
        for k, v in obj.items():
            assert k not in FORBIDDEN_CUSTOMER_KEYS, f"Leaked internal shipping key '{k}' at {path}"
            _assert_no_internal_shipping_keys(v, f"{path}.{k}")
    elif isinstance(obj, list):
        for i, item in enumerate(obj):
            _assert_no_internal_shipping_keys(item, f"{path}[{i}]")


def _configure_sr_spy(monkeypatch: pytest.MonkeyPatch, spy: dict):
    clear_shiprocket_token_cache()
    settings = get_settings()
    monkeypatch.setattr(settings, "shiprocket_email", "ops@dorreachfarms.com")
    monkeypatch.setattr(settings, "shiprocket_password", "sr-secret")

    def handler(request: httpx.Request) -> httpx.Response:
        path = request.url.path
        if path.endswith("/auth/login"):
            return httpx.Response(200, json={"token": "sr_jwt_shipping"})
        if path.endswith("/courier/serviceability/"):
            spy["serviceability_params"].append(dict(request.url.params))
            return httpx.Response(
                200,
                json={
                    "data": {
                        "available_courier_companies": [
                            {"courier_company_id": 11, "courier_name": "Delhivery", "rate": 89, "estimated_delivery_days": 3}
                        ]
                    }
                },
            )
        if path.endswith("/orders/create/adhoc"):
            body = json.loads(request.content.decode("utf-8"))
            spy["adhoc_payloads"].append(body)
            idx = len(spy["adhoc_payloads"])
            return httpx.Response(200, json={"order_id": 7000 + idx, "shipment_id": 6000 + idx})
        if path.endswith("/courier/assign/awb"):
            idx = len(spy["adhoc_payloads"])
            return httpx.Response(
                200,
                json={"response": {"data": {"awb_code": f"AWBSHIP00{idx}", "courier_name": "Delhivery", "courier_company_id": 11}}},
            )
        if path.endswith("/courier/generate/label"):
            return httpx.Response(200, json={"label_url": "https://cdn.shiprocket.test/l.pdf"})
        if path.endswith("/manifests/generate"):
            return httpx.Response(200, json={"manifest_url": "https://cdn.shiprocket.test/m.pdf"})
        return httpx.Response(404, json={"message": "unknown"})

    transport = httpx.MockTransport(handler)
    orig_init = ShiprocketClient.__init__

    def patched_init(self, transport_arg=None):
        orig_init(self, transport=transport)

    monkeypatch.setattr(ShiprocketClient, "__init__", patched_init)


async def test_shipping_config_privacy_missing_guard_override_and_shiprocket_payload(
    client: httpx.AsyncClient,
    test_db: AsyncDatabase,
    monkeypatch: pytest.MonkeyPatch,
):
    spy = {"serviceability_params": [], "adhoc_payloads": []}
    _configure_sr_spy(monkeypatch, spy)

    users = UsersService(test_db)
    await users.create_user(
        name="Ops Admin",
        email="opsadmin@example.com",
        phone="9876444444",
        password_hash=await hash_password("AdminPass123!"),
        role=UserRole.ADMIN,
    )
    admin_login = await client.post(
        f"{API}/auth/login",
        json={"identifier": "opsadmin@example.com", "password": "AdminPass123!"},
    )
    admin_h = {"Authorization": f"Bearer {admin_login.json()['data']['access_token']}"}

    cat = await client.post(f"{API}/admin/categories", json={"name": "Pantry"}, headers=admin_h)
    cat_id = cat.json()["data"]["id"]

    # Reject impossible final_packed_weight < net_weight
    bad_prod = await client.post(
        f"{API}/admin/products",
        json={
            "name": "Bad Weight",
            "category_id": cat_id,
            "net_weight_grams": 500,
            "final_packed_weight_grams": 300,
            "variants": [{"sku": "BAD-W", "pack_size": "500 g", "label": "500 g", "price": 100, "stock": 5}],
        },
        headers=admin_h,
    )
    assert bad_prod.status_code in (400, 422)

    # Product 1: COMPLETE internal shipping config (auto final = 500 + 220 = 720g)
    p_complete = await client.post(
        f"{API}/admin/products",
        json={
            "name": "Raw Honey Jar",
            "category_id": cat_id,
            "net_weight_grams": 500,
            "packaging_weight_grams": 220,
            "length_cm": 10,
            "breadth_cm": 10,
            "height_cm": 14,
            "packaging_type": "GLASS_JAR",
            "shipping_category": "FRAGILE",
            "fragile_or_liquid": True,
            "variants": [{"sku": "SHIP-HNY", "pack_size": "500 g", "label": "500 g Jar", "price": 450, "stock": 10}],
        },
        headers=admin_h,
    )
    assert p_complete.status_code == 201
    p_c = p_complete.json()["data"]
    assert p_c["final_packed_weight_grams"] == 720
    assert p_c["shipping_complete"] is True
    assert p_c["fragile_or_liquid"] is True

    # Product 2: INCOMPLETE internal shipping config (no weight / dimensions)
    p_missing = await client.post(
        f"{API}/admin/products",
        json={
            "name": "Unmeasured Spice",
            "category_id": cat_id,
            "variants": [{"sku": "SHIP-MISS", "pack_size": "100 g", "label": "100 g", "price": 120, "stock": 10}],
        },
        headers=admin_h,
    )
    assert p_missing.status_code == 201
    p_m = p_missing.json()["data"]
    assert p_m["shipping_complete"] is False
    assert "final_packed_weight_grams" in p_m["shipping_missing_fields"]

    # Public product listing & detail MUST NOT expose ANY internal shipping keys!
    pub_list = await client.get(f"{API}/products")
    assert pub_list.status_code == 200
    _assert_no_internal_shipping_keys(pub_list.json()["data"])
    pub_detail = await client.get(f"{API}/products/{p_c['slug']}")
    assert pub_detail.status_code == 200
    _assert_no_internal_shipping_keys(pub_detail.json()["data"])

    # Customer checkout
    reg = await client.post(
        f"{API}/auth/register",
        json={"name": "Cust", "email": "cust.ship@example.com", "password": "Password123!"},
    )
    cust_h = {"Authorization": f"Bearer {reg.json()['data']['access_token']}"}
    addr_id = (
        await client.post(
            f"{API}/users/me/addresses",
            json={
                "label": "Home",
                "recipient_name": "Cust",
                "phone": "9876543210",
                "line1": "Plot 1",
                "city": "Hyderabad",
                "state": "Telangana",
                "pincode": "500081",
            },
            headers=cust_h,
        )
    ).json()["data"]["id"]

    # Tampered client weight_kg on public serviceability is IGNORED; backend uses product config
    await client.post(
        f"{API}/shipping/serviceability",
        json={
            "delivery_pincode": "500081",
            "product_id": p_c["id"],
            "sku": "SHIP-HNY",
            "quantity": 2,
            "weight_kg": 0.01,  # tampered!
        },
    )
    # 2x720 = 1440g + SMALL_BOX tare 120g + fragile cushion 150g = 1710g -> MEDIUM_BOX or SMALL_BOX? Wait: 1440g <= 1500g -> SMALL_BOX (18x14x12), 1.71 kg -> slab 2.0 kg!
    sent_w = float(spy["serviceability_params"][-1]["weight"])
    assert sent_w == 2.0

    # Add complete product (2 jars) to cart -> validate checkout hides internal shipping keys
    await client.post(f"{API}/cart/items", json={"product_id": p_c["id"], "sku": "SHIP-HNY", "quantity": 2}, headers=cust_h)
    quote_res = await client.post(
        f"{API}/checkout/validate",
        json={"address_id": addr_id, "payment_method": "COD"},
        headers=cust_h,
    )
    assert quote_res.status_code == 200
    _assert_no_internal_shipping_keys(quote_res.json()["data"])

    o1_res = await client.post(
        f"{API}/orders",
        json={"address_id": addr_id, "payment_method": "COD"},
        headers={**cust_h, "Idempotency-Key": "ship-snap-order-0001"},
    )
    assert o1_res.status_code == 201
    _assert_no_internal_shipping_keys(o1_res.json()["data"])
    o1_id = o1_res.json()["data"]["id"]

    # Admin detail HAS complete shipping snapshot
    o1_admin = (await client.get(f"{API}/admin/orders/{o1_id}/detail", headers=admin_h)).json()["data"]["order"]
    assert o1_admin["shipping_snapshot"]["is_complete"] is True
    assert o1_admin["shipping_snapshot"]["fragile_or_liquid"] is True
    assert o1_admin["shipping_snapshot"]["chargeable_weight_kg"] == 2.0

    # Create shipment sends authoritative backend chargeable weight & fragile handling comment
    ship_res = await client.post(
        f"{API}/admin/orders/{o1_id}/create-shipment",
        json={},
        headers=admin_h,
    )
    assert ship_res.status_code == 200
    # 2x(10x10x14)=2800 cm3 > SMALL_BOX usable volume (2570 cm3) -> auto-upgrades to MEDIUM_BOX (26x20x16, tare 250g)
    # 1440g + 250g tare + 150g cushion = 1840g (1.84 kg) -> volumetric 1.664 kg -> slab 2.0 kg
    sr_sent = spy["adhoc_payloads"][-1]
    assert sr_sent["weight"] == 2.0
    assert sr_sent["length"] == 26.0
    assert sr_sent["breadth"] == 20.0
    assert sr_sent["height"] == 16.0
    assert "FRAGILE" in sr_sent.get("comment", "")

    # Order containing INCOMPLETE product MUST block shipment creation until overridden
    await client.post(f"{API}/cart/items", json={"product_id": p_m["id"], "sku": "SHIP-MISS", "quantity": 1}, headers=cust_h)
    o2_res = await client.post(
        f"{API}/orders",
        json={"address_id": addr_id, "payment_method": "COD"},
        headers={**cust_h, "Idempotency-Key": "ship-miss-order-0002"},
    )
    o2_id = o2_res.json()["data"]["id"]

    blocked = await client.post(
        f"{API}/admin/orders/{o2_id}/create-shipment",
        json={},
        headers=admin_h,
    )
    assert blocked.status_code == 400
    assert blocked.json()["error"]["code"] == "SHIPPING_INFO_INCOMPLETE"

    # Manual override WITHOUT reason is rejected
    no_reason = await client.patch(
        f"{API}/admin/orders/{o2_id}/shipping-override",
        json={"weight_kg": 0.6, "length_cm": 15, "breadth_cm": 12, "height_cm": 8},
        headers=admin_h,
    )
    assert no_reason.status_code in (400, 422)

    # Manual override WITH reason succeeds and writes audit log
    ov_ok = await client.patch(
        f"{API}/admin/orders/{o2_id}/shipping-override",
        json={
            "package_preset_code": "SMALL_BOX",
            "weight_kg": 0.45,
            "override_reason": "Weighed packed box on dispatch scale",
        },
        headers=admin_h,
    )
    assert ov_ok.status_code == 200
    ov_data = ov_ok.json()["data"]
    assert ov_data["shipping_snapshot"]["is_complete"] is True
    assert ov_data["shipping_snapshot"]["overridden"] is True
    assert len(ov_data["shipping_override_history"]) == 1
    assert ov_data["shipping_override_history"][0]["reason"] == "Weighed packed box on dispatch scale"

    # Now shipment creation succeeds using overridden box & volumetric weight (18x14x12/5000 = 0.605 kg > 0.45 kg -> VOLUMETRIC, slab 1.0 kg!)
    ship2 = await client.post(
        f"{API}/admin/orders/{o2_id}/create-shipment",
        json={},
        headers=admin_h,
    )
    assert ship2.status_code == 200
    sr_sent_2 = spy["adhoc_payloads"][-1]
    assert sr_sent_2["weight"] == 1.0
    assert ship2.json()["data"]["shipment"]["weight_basis"] == "VOLUMETRIC"
