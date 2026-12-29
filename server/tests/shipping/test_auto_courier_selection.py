"""Tests for automatic Shiprocket courier selection, exclusions, timeout recovery, billing & performance."""

import json

import httpx
import pytest
from pymongo.asynchronous.database import AsyncDatabase

from app.core.config import get_settings
from app.core.security import hash_password
from app.modules.shipping.shiprocket_client import ShiprocketClient, clear_shiprocket_token_cache
from app.modules.users.models import UserRole
from app.modules.users.service import UsersService
from app.shared.courier_selector import select_best_courier, strip_internal_courier_fields

API = "/api/v1"

SAMPLE_COURIERS = [
    {
        "courier_company_id": 101,
        "courier_name": "BudgetPrepaidOnly",
        "rate": 45,
        "cod_charges": 0,
        "cod": 0,  # NOT COD eligible
        "estimated_delivery_days": 5,
        "etd": "Jan 05, 2027",
        "rating": 4.0,
        "pickup_performance": 4.0,
        "delivery_performance": 4.0,
        "rto_performance": 4.0,
    },
    {
        "courier_company_id": 102,
        "courier_name": "CheapSlow Express",
        "rate": 65,
        "cod_charges": 25,  # total COD = 90
        "cod": 1,
        "estimated_delivery_days": 6,
        "etd": "Jan 06, 2027",
        "rating": 3.4,
        "pickup_performance": 3.0,
        "delivery_performance": 3.1,
        "rto_performance": 2.9,
    },
    {
        "courier_company_id": 103,
        "courier_name": "Delhivery Surface",
        "rate": 80,
        "cod_charges": 15,  # total COD = 95
        "cod": 1,
        "estimated_delivery_days": 3,
        "etd": "Jan 03, 2027",
        "rating": 4.6,
        "pickup_performance": 4.7,
        "delivery_performance": 4.6,
        "rto_performance": 4.5,
    },
    {
        "courier_company_id": 104,
        "courier_name": "BlueDart Air",
        "rate": 145,
        "cod_charges": 20,  # total COD = 165
        "cod": 1,
        "estimated_delivery_days": 1,
        "etd": "Jan 01, 2027",
        "rating": 4.9,
        "pickup_performance": 4.8,
        "delivery_performance": 4.9,
        "rto_performance": 4.8,
    },
]


def test_courier_selection_strategies_and_exclusions():
    # Default CHEAPEST on COD excludes prepaid-only courier (101) and picks 102 (total 90 < 95 < 165)
    res_cheap = select_best_courier(SAMPLE_COURIERS, cod=True, strategy="CHEAPEST")
    assert res_cheap["selected_courier"]["courier_company_id"] == 102
    assert res_cheap["excluded_count"] == 1
    excl = next(c for c in res_cheap["quotations"] if c["courier_company_id"] == 101)
    assert excl["eligible"] is False
    assert "COD" in excl["excluded_reason"]

    # FASTEST picks BlueDart Air (1 day)
    res_fast = select_best_courier(SAMPLE_COURIERS, cod=True, strategy="FASTEST")
    assert res_fast["selected_courier"]["courier_company_id"] == 104

    # BALANCED picks Delhivery Surface (103) — strong price + 3d + high perf
    res_bal = select_best_courier(SAMPLE_COURIERS, cod=True, strategy="BALANCED")
    assert res_bal["selected_courier"]["courier_company_id"] == 103
    assert res_bal["selected_courier"]["selection_score"] is not None

    # SHIPROCKET_RECOMMENDED honors recommended_courier_id=104
    res_sr = select_best_courier(
        SAMPLE_COURIERS, cod=True, strategy="SHIPROCKET_RECOMMENDED", recommended_courier_id=104
    )
    assert res_sr["selected_courier"]["courier_company_id"] == 104
    assert res_sr["fallback_used"] is False

    # SHIPROCKET_RECOMMENDED falls back cleanly to BALANCED when recommended ID is blocked
    res_fb = select_best_courier(
        SAMPLE_COURIERS,
        cod=True,
        strategy="SHIPROCKET_RECOMMENDED",
        recommended_courier_id=104,
        blocked_courier_ids=[104],
    )
    assert res_fb["fallback_used"] is True
    assert res_fb["strategy_used"] == "BALANCED"
    assert res_fb["selected_courier"]["courier_company_id"] == 103

    # Exclusion rules: blocked name + min rating
    res_excl = select_best_courier(
        SAMPLE_COURIERS,
        cod=True,
        strategy="CHEAPEST",
        blocked_courier_names=["delhivery"],
        min_courier_rating=3.8,
    )
    assert res_excl["selected_courier"]["courier_company_id"] == 104

    # Customer stripping removes internal selection scores/performance/exclusion reasons
    pub = strip_internal_courier_fields(res_bal["selected_courier"])
    for forbidden in ("selection_score", "excluded_reason", "pickup_performance", "delivery_performance", "rto_performance"):
        assert forbidden not in pub


def _configure_auto_sr(monkeypatch: pytest.MonkeyPatch, spy: dict):
    clear_shiprocket_token_cache()
    settings = get_settings()
    monkeypatch.setattr(settings, "shiprocket_email", "ops@dorreachfarms.com")
    monkeypatch.setattr(settings, "shiprocket_password", "sr-secret")

    def handler(request: httpx.Request) -> httpx.Response:
        path = request.url.path
        if path.endswith("/auth/login"):
            return httpx.Response(200, json={"token": "sr_jwt_auto"})
        if path.endswith("/courier/serviceability/"):
            couriers = [] if spy.get("empty_couriers") else SAMPLE_COURIERS
            if spy.get("prepaid_only"):
                couriers = [SAMPLE_COURIERS[0]]
            return httpx.Response(
                200,
                json={"data": {"available_courier_companies": couriers, "recommended_courier_company_id": 103}},
            )
        if request.method == "GET" and path.endswith("/orders"):
            search = request.url.params.get("search", "")
            found = spy["remote_orders"].get(search)
            return httpx.Response(200, json={"data": [found] if found else []})
        if path.endswith("/orders/create/adhoc"):
            body = json.loads(request.content.decode("utf-8"))
            spy["adhoc_calls"].append(body)
            idx = len(spy["adhoc_calls"])
            return httpx.Response(200, json={"order_id": 8800 + idx, "shipment_id": 7700 + idx})
        if path.endswith("/courier/assign/awb"):
            body = json.loads(request.content.decode("utf-8"))
            spy["assign_calls"].append(body)
            cid = body.get("courier_id")
            matched = next((c for c in SAMPLE_COURIERS if c["courier_company_id"] == cid), SAMPLE_COURIERS[2])
            return httpx.Response(
                200,
                json={
                    "response": {
                        "data": {
                            "awb_code": f"AWBAUTO{len(spy['assign_calls']):03d}",
                            "courier_name": matched["courier_name"],
                            "courier_company_id": matched["courier_company_id"],
                        }
                    }
                },
            )
        if path.endswith("/courier/generate/label"):
            return httpx.Response(200, json={"label_url": "https://cdn.shiprocket.test/auto-label.pdf"})
        if path.endswith("/manifests/generate"):
            return httpx.Response(200, json={"manifest_url": "https://cdn.shiprocket.test/auto-man.pdf"})
        return httpx.Response(404, json={"message": "unknown"})

    transport = httpx.MockTransport(handler)
    orig_init = ShiprocketClient.__init__

    def patched_init(self, transport_arg=None):
        orig_init(self, transport=transport)

    monkeypatch.setattr(ShiprocketClient, "__init__", patched_init)


async def test_auto_selection_timeout_recovery_billing_reconciliation_and_performance(
    client: httpx.AsyncClient,
    test_db: AsyncDatabase,
    monkeypatch: pytest.MonkeyPatch,
):
    spy = {"adhoc_calls": [], "assign_calls": [], "remote_orders": {}}
    _configure_auto_sr(monkeypatch, spy)

    users = UsersService(test_db)
    await users.create_user(
        name="Auto Admin",
        email="autoadmin@example.com",
        phone="9876555555",
        password_hash=await hash_password("AdminPass123!"),
        role=UserRole.ADMIN,
    )
    admin_login = await client.post(
        f"{API}/auth/login",
        json={"identifier": "autoadmin@example.com", "password": "AdminPass123!"},
    )
    admin_h = {"Authorization": f"Bearer {admin_login.json()['data']['access_token']}"}

    cat = await client.post(f"{API}/admin/categories", json={"name": "Pantry"}, headers=admin_h)
    prod = await client.post(
        f"{API}/admin/products",
        json={
            "name": "Desi Cow Ghee",
            "category_id": cat.json()["data"]["id"],
            "net_weight_grams": 500,
            "packaging_weight_grams": 180,
            "length_cm": 11,
            "breadth_cm": 11,
            "height_cm": 13,
            "packaging_type": "GLASS_JAR",
            "shipping_category": "FRAGILE",
            "fragile_or_liquid": True,
            "variants": [{"sku": "AUTO-GHE", "pack_size": "500 ml", "label": "500 ml Jar", "price": 940, "stock": 20}],
        },
        headers=admin_h,
    )
    prod_id = prod.json()["data"]["id"]

    reg = await client.post(
        f"{API}/auth/register",
        json={"name": "Buyer", "email": "buyer.auto@example.com", "password": "Password123!"},
    )
    user_h = {"Authorization": f"Bearer {reg.json()['data']['access_token']}"}
    addr_id = (
        await client.post(
            f"{API}/users/me/addresses",
            json={
                "label": "Home",
                "recipient_name": "Buyer",
                "phone": "9876543210",
                "line1": "Plot 9",
                "city": "Hyderabad",
                "state": "Telangana",
                "pincode": "500081",
            },
            headers=user_h,
        )
    ).json()["data"]["id"]

    # Public serviceability MUST hide internal scores/performance/strategy/exclusions
    pub_svc = await client.post(
        f"{API}/shipping/serviceability",
        json={"delivery_pincode": "500081", "product_id": prod_id, "sku": "AUTO-GHE", "cod": True},
    )
    assert pub_svc.status_code == 200
    pub_data = pub_svc.json()["data"]
    assert "strategy_used" not in pub_data
    assert "quotations" not in pub_data
    for c in pub_data["couriers"]:
        assert "selection_score" not in c
        assert "rto_performance" not in c
        assert "excluded_reason" not in c

    # Configure store strategy = CHEAPEST (default) and verify COD order auto-selects 102 (NOT non-COD 101!)
    await client.post(f"{API}/cart/items", json={"product_id": prod_id, "sku": "AUTO-GHE", "quantity": 1}, headers=user_h)
    o1 = (
        await client.post(
            f"{API}/orders",
            json={"address_id": addr_id, "payment_method": "COD"},
            headers={**user_h, "Idempotency-Key": "auto-sel-order-0001"},
        )
    ).json()["data"]
    o1_id = o1["id"]

    # Admin RBAC check on new endpoints
    assert (await client.get(f"{API}/admin/orders/{o1_id}/courier-quotes", headers=user_h)).status_code == 403
    assert (await client.get(f"{API}/admin/orders/courier-performance", headers=user_h)).status_code == 403

    # Admin can view full courier quotations comparison
    quotes_res = await client.get(f"{API}/admin/orders/{o1_id}/courier-quotes", headers=admin_h)
    assert quotes_res.status_code == 200
    q_data = quotes_res.json()["data"]
    assert q_data["strategy_used"] == "CHEAPEST"
    assert q_data["selected_courier"]["courier_company_id"] == 102
    assert q_data["excluded_count"] == 1

    # Create shipment WITHOUT manually passing courier_company_id -> auto-selects 102!
    ship1 = await client.post(
        f"{API}/admin/orders/{o1_id}/create-shipment",
        json={},
        headers=admin_h,
    )
    assert ship1.status_code == 200
    s1_data = ship1.json()["data"]["shipment"]
    assert s1_data["auto_selected"] is True
    assert s1_data["selection_strategy"] == "CHEAPEST"
    assert s1_data["courier_company_id"] == 102
    assert s1_data["quoted_total"] == 90.0
    assert spy["assign_calls"][-1]["courier_id"] == 102

    # Record billing variance (actual freight + extra weight dispute charge + COD fee)
    bill_res = await client.patch(
        f"{API}/admin/orders/{o1_id}/shipping-billing",
        json={
            "billed_freight_charge": 65,
            "additional_weight_charge": 40,
            "cod_fee_actual": 25,
            "reconciliation_note": "Weight discrepancy applied by courier",
        },
        headers=admin_h,
    )
    assert bill_res.status_code == 200
    recon = bill_res.json()["data"]["billing_reconciliation"]
    assert recon["final_billed_amount"] == 130.0
    assert recon["billing_variance"] == 40.0

    # Timeout-safe duplicate prevention: simulate previous failed attempt where Shiprocket DID create the order!
    await client.post(f"{API}/cart/items", json={"product_id": prod_id, "sku": "AUTO-GHE", "quantity": 1}, headers=user_h)
    o2 = (
        await client.post(
            f"{API}/orders",
            json={"address_id": addr_id, "payment_method": "COD"},
            headers={**user_h, "Idempotency-Key": "auto-sel-order-0002"},
        )
    ).json()["data"]
    o2_id = o2["id"]
    o2_num = o2["order_number"]

    # Insert prior local FAILED shipment record + pretend Shiprocket already has the order
    await test_db.shipments.insert_one(
        {"order_id": (await test_db.orders.find_one({"order_number": o2_num}))["_id"], "order_number": o2_num, "status": "FAILED", "last_error": "timeout"}
    )
    spy["remote_orders"][o2_num] = {
        "id": 9999,
        "channel_order_id": o2_num,
        "shipments": [{"id": 5555, "awb": "AWBRECOVERED9", "courier": "Delhivery Surface"}],
    }
    adhoc_before = len(spy["adhoc_calls"])
    retry_res = await client.post(
        f"{API}/admin/orders/{o2_id}/create-shipment",
        json={},
        headers=admin_h,
    )
    assert retry_res.status_code == 200
    # create_adhoc_order MUST NOT have been called again!
    assert len(spy["adhoc_calls"]) == adhoc_before
    assert retry_res.json()["data"]["shipment"]["awb_number"] == "AWBRECOVERED9"

    # COD unavailable across all couriers fails cleanly with NO_ELIGIBLE_COURIER
    await client.post(f"{API}/cart/items", json={"product_id": prod_id, "sku": "AUTO-GHE", "quantity": 1}, headers=user_h)
    spy["prepaid_only"] = True
    o3_res = await client.post(
        f"{API}/orders",
        json={"address_id": addr_id, "payment_method": "COD"},
        headers={**user_h, "Idempotency-Key": "auto-sel-order-0003"},
    )
    # Either rejected at checkout serviceability OR at shipment creation
    if o3_res.status_code == 201:
        no_cod = await client.post(
            f"{API}/admin/orders/{o3_res.json()['data']['id']}/create-shipment",
            json={},
            headers=admin_h,
        )
        assert no_cod.status_code == 400
        assert no_cod.json()["error"]["code"] == "NO_ELIGIBLE_COURIER"
    else:
        assert o3_res.status_code == 400

    # Courier performance dashboard reflects real shipments & billing variance
    perf_res = await client.get(f"{API}/admin/orders/courier-performance", headers=admin_h)
    assert perf_res.status_code == 200
    perf = perf_res.json()["data"]
    assert len(perf) >= 1
    row_102 = next(r for r in perf if r["courier_company_id"] == 102)
    assert row_102["total_shipments"] == 1
    assert row_102["total_billing_variance"] == 40.0
