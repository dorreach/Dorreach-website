"""Razorpay checkout, signature verification, webhooks, dedupe, gateway fees & refunds tests."""

import hashlib
import hmac
import json

import httpx
import pytest
from pymongo.asynchronous.database import AsyncDatabase

from app.core.config import get_settings
from app.core.security import hash_password
from app.modules.payments.razorpay_client import RazorpayClient
from app.modules.users.models import UserRole
from app.modules.users.service import UsersService

API = "/api/v1"
TEST_KEY_ID = "rzp_test_dorreach123"
TEST_KEY_SECRET = "test_secret_xyz987"
TEST_WEBHOOK_SECRET = "whsec_dorreach_test_456"


def _sign_payment(order_id: str, payment_id: str, secret: str = TEST_KEY_SECRET) -> str:
    msg = f"{order_id}|{payment_id}".encode("utf-8")
    return hmac.new(secret.encode("utf-8"), msg, hashlib.sha256).hexdigest()


def _sign_webhook(raw_body: bytes, secret: str = TEST_WEBHOOK_SECRET) -> str:
    return hmac.new(secret.encode("utf-8"), raw_body, hashlib.sha256).hexdigest()


async def _setup_rzp_env(client: httpx.AsyncClient, db: AsyncDatabase):
    users = UsersService(db)
    await users.create_user(
        name="Pay Admin",
        email="payadmin@example.com",
        phone="9876222222",
        password_hash=await hash_password("AdminPass123!"),
        role=UserRole.ADMIN,
    )
    admin_login = await client.post(
        f"{API}/auth/login",
        json={"identifier": "payadmin@example.com", "password": "AdminPass123!"},
    )
    admin_h = {"Authorization": f"Bearer {admin_login.json()['data']['access_token']}"}

    cat = await client.post(f"{API}/admin/categories", json={"name": "Oils"}, headers=admin_h)
    prod = await client.post(
        f"{API}/admin/products",
        json={
            "name": "Cold-Pressed Sesame Oil",
            "category_id": cat.json()["data"]["id"],
            "hsn_code": "1515",
            "gst_rate": 5,
            "gst_inclusive": True,
            "variants": [{"sku": "RZP-OIL", "pack_size": "1 L", "label": "1 L", "price": 500, "stock": 10}],
        },
        headers=admin_h,
    )
    prod_id = prod.json()["data"]["id"]

    reg = await client.post(
        f"{API}/auth/register",
        json={"name": "Buyer One", "email": "buyer1@example.com", "password": "Password123!"},
    )
    user_h = {"Authorization": f"Bearer {reg.json()['data']['access_token']}"}
    addr_id = (
        await client.post(
            f"{API}/users/me/addresses",
            json={
                "label": "Home",
                "recipient_name": "Buyer One",
                "phone": "9876543210",
                "line1": "12 Green Park",
                "city": "Hyderabad",
                "state": "Telangana",
                "pincode": "500081",
            },
            headers=user_h,
        )
    ).json()["data"]["id"]

    await client.post(f"{API}/cart/items", json={"product_id": prod_id, "sku": "RZP-OIL", "quantity": 2}, headers=user_h)
    return prod_id, addr_id, user_h, admin_h


def _configure_razorpay(monkeypatch: pytest.MonkeyPatch, state: dict):
    settings = get_settings()
    monkeypatch.setattr(settings, "razorpay_key_id", TEST_KEY_ID)
    monkeypatch.setattr(settings, "razorpay_key_secret", TEST_KEY_SECRET)
    monkeypatch.setattr(settings, "razorpay_webhook_secret", TEST_WEBHOOK_SECRET)

    def handler(request: httpx.Request) -> httpx.Response:
        path = request.url.path
        if request.method == "POST" and path.endswith("/orders"):
            body = json.loads(request.content.decode("utf-8"))
            state["order_calls"].append(body)
            idx = len(state["order_calls"])
            return httpx.Response(200, json={"id": f"order_Mock{idx}", "amount": body["amount"], "currency": "INR"})
        if request.method == "GET" and "/payments/" in path:
            pid = path.rsplit("/", 1)[-1]
            return httpx.Response(
                200,
                json={
                    "id": pid,
                    "status": state.get("payment_status", "captured"),
                    "amount": state.get("payment_amount", 100000),
                    "method": "upi",
                    "fee": 2360,  # ₹23.60 actual gateway fee
                    "tax": 360,   # ₹3.60 tax component
                },
            )
        if request.method == "POST" and path.endswith("/refund"):
            body = json.loads(request.content.decode("utf-8"))
            state["refund_calls"].append(body)
            return httpx.Response(200, json={"id": f"rfnd_Mock{len(state['refund_calls'])}", "status": "processed", "amount": body["amount"]})
        return httpx.Response(404, json={"error": {"description": "not found"}})

    transport = httpx.MockTransport(handler)
    orig_init = RazorpayClient.__init__

    def patched_init(self, transport_arg=None):
        orig_init(self, transport=transport)

    monkeypatch.setattr(RazorpayClient, "__init__", patched_init)


async def test_razorpay_unconfigured_returns_503(client: httpx.AsyncClient, test_db: AsyncDatabase, monkeypatch: pytest.MonkeyPatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "razorpay_key_id", "")
    monkeypatch.setattr(settings, "razorpay_key_secret", "")
    _, addr_id, user_h, _ = await _setup_rzp_env(client, test_db)

    res = await client.post(
        f"{API}/payments/razorpay/create-order",
        json={"address_id": addr_id},
        headers={**user_h, "Idempotency-Key": "rzp-unconf-0001"},
    )
    assert res.status_code == 503
    assert res.json()["error"]["code"] == "PAYMENT_GATEWAY_NOT_CONFIGURED"


async def test_razorpay_verify_fail_retry_and_refund_flow(
    client: httpx.AsyncClient,
    test_db: AsyncDatabase,
    monkeypatch: pytest.MonkeyPatch,
):
    state = {"order_calls": [], "refund_calls": [], "payment_amount": 100000}
    _configure_razorpay(monkeypatch, state)
    _, addr_id, user_h, admin_h = await _setup_rzp_env(client, test_db)

    # Server calculates 2 x 500 = 1000 INR = 100000 paise
    create_res = await client.post(
        f"{API}/payments/razorpay/create-order",
        json={"address_id": addr_id},
        headers={**user_h, "Idempotency-Key": "rzp-happy-0001"},
    )
    assert create_res.status_code == 201
    init_data = create_res.json()["data"]
    assert init_data["amount_paise"] == 100000
    assert init_data["key_id"] == TEST_KEY_ID
    order_id = init_data["order_id"]
    rzp_order_1 = init_data["razorpay_order_id"]
    # Secrets never leak
    assert TEST_KEY_SECRET not in json.dumps(init_data)

    # Order stays PAYMENT_PENDING and invoice download blocked (409)
    inv_early = await client.get(f"{API}/orders/{order_id}/invoice", headers=user_h)
    assert inv_early.status_code in (400, 409)

    # Bad signature rejected
    bad_verify = await client.post(
        f"{API}/payments/razorpay/verify",
        json={
            "order_id": order_id,
            "razorpay_order_id": rzp_order_1,
            "razorpay_payment_id": "pay_Bad001",
            "razorpay_signature": "00" * 32,
        },
        headers=user_h,
    )
    assert bad_verify.status_code == 400
    assert bad_verify.json()["error"]["code"] == "INVALID_PAYMENT_SIGNATURE"

    # Mark failed payment attempt & verify admin sees it in failed payments
    fail_res = await client.post(
        f"{API}/payments/razorpay/mark-failed",
        json={
            "order_id": order_id,
            "razorpay_order_id": rzp_order_1,
            "error_code": "BAD_REQUEST_ERROR",
            "error_description": "Customer cancelled checkout",
        },
        headers=user_h,
    )
    assert fail_res.status_code == 200
    failed_list = await client.get(f"{API}/admin/orders/payments/failed", headers=admin_h)
    assert failed_list.status_code == 200
    assert len(failed_list.json()["data"]) >= 1

    # Retry payment on same pending order -> issues new Razorpay order ID
    retry_res = await client.post(
        f"{API}/payments/razorpay/create-order",
        json={"order_id": order_id},
        headers=user_h,
    )
    assert retry_res.status_code == 201
    rzp_order_2 = retry_res.json()["data"]["razorpay_order_id"]
    assert rzp_order_2 != rzp_order_1

    # Valid signature confirms order, sets actual gateway fee separately from customer charge (0)
    pay_id = "pay_Good001"
    good_verify = await client.post(
        f"{API}/payments/razorpay/verify",
        json={
            "order_id": order_id,
            "razorpay_order_id": rzp_order_2,
            "razorpay_payment_id": pay_id,
            "razorpay_signature": _sign_payment(rzp_order_2, pay_id),
        },
        headers=user_h,
    )
    assert good_verify.status_code == 200
    paid_order = good_verify.json()["data"]
    assert paid_order["payment_status"] == "PAID"
    assert paid_order["status"] == "CONFIRMED"
    assert paid_order["payment_charge"] == 0.0  # customer charge OFF by default
    assert paid_order["gateway_fee_actual"] == 23.6
    assert paid_order["gateway_tax_actual"] == 3.6
    assert paid_order["invoice_number"] is not None
    assert (await client.get(f"{API}/cart", headers=user_h)).json()["data"]["items"] == []

    # Partial refund ₹400 via Razorpay API
    r1 = await client.post(
        f"{API}/admin/orders/{order_id}/refund",
        json={"amount": 400, "reason": "Damaged jar partial refund"},
        headers=admin_h,
    )
    assert r1.status_code == 200
    assert r1.json()["data"]["order"]["payment_status"] == "PARTIALLY_REFUNDED"
    assert state["refund_calls"][0]["amount"] == 40000

    # Over-refund blocked (remaining is ₹600)
    over = await client.post(
        f"{API}/admin/orders/{order_id}/refund",
        json={"amount": 700, "reason": "Too much"},
        headers=admin_h,
    )
    assert over.status_code in (400, 409)

    # Full remaining refund ₹600 transitions to REFUNDED
    r2 = await client.post(
        f"{API}/admin/orders/{order_id}/refund",
        json={"reason": "Remainder refunded"},
        headers=admin_h,
    )
    assert r2.status_code == 200
    assert r2.json()["data"]["order"]["payment_status"] == "REFUNDED"
    assert state["refund_calls"][1]["amount"] == 60000

    # 7-tab admin detail endpoint contains payments, refunds, invoice
    full = await client.get(f"{API}/admin/orders/{order_id}/detail", headers=admin_h)
    assert full.status_code == 200
    detail = full.json()["data"]
    assert len(detail["refunds"]) == 2
    assert detail["invoice"] is not None


async def test_razorpay_webhook_confirms_without_frontend_callback_and_deduplicates(
    client: httpx.AsyncClient,
    test_db: AsyncDatabase,
    monkeypatch: pytest.MonkeyPatch,
):
    state = {"order_calls": [], "refund_calls": []}
    _configure_razorpay(monkeypatch, state)
    _, addr_id, user_h, admin_h = await _setup_rzp_env(client, test_db)

    create_res = await client.post(
        f"{API}/payments/razorpay/create-order",
        json={"address_id": addr_id},
        headers={**user_h, "Idempotency-Key": "rzp-webhook-0001"},
    )
    init_data = create_res.json()["data"]
    rzp_order_id = init_data["razorpay_order_id"]
    order_id = init_data["order_id"]

    webhook_payload = {
        "event": "payment.captured",
        "payload": {
            "payment": {
                "entity": {
                    "id": "pay_Hook001",
                    "order_id": rzp_order_id,
                    "amount": 100000,
                    "currency": "INR",
                    "method": "upi",
                    "fee": 2000,
                    "tax": 300,
                }
            }
        },
    }
    raw = json.dumps(webhook_payload).encode("utf-8")

    # Bad signature rejected
    bad = await client.post(
        f"{API}/webhooks/razorpay",
        content=raw,
        headers={"Content-Type": "application/json", "X-Razorpay-Signature": "deadbeef"},
    )
    assert bad.status_code in (400, 401)

    # First valid webhook confirms order even though user never called /verify
    sig = _sign_webhook(raw)
    ok_res = await client.post(
        f"{API}/webhooks/razorpay",
        content=raw,
        headers={"Content-Type": "application/json", "X-Razorpay-Signature": sig},
    )
    assert ok_res.status_code == 200
    assert ok_res.json()["data"]["status"] == "processed"

    order_after = (await client.get(f"{API}/admin/orders/{order_id}", headers=admin_h)).json()["data"]
    assert order_after["payment_status"] == "PAID"
    assert order_after["status"] == "CONFIRMED"
    assert order_after["gateway_fee_actual"] == 20.0
    assert order_after["invoice_number"] is not None

    # Duplicate webhook is idempotently ignored
    dup = await client.post(
        f"{API}/webhooks/razorpay",
        content=raw,
        headers={"Content-Type": "application/json", "X-Razorpay-Signature": sig},
    )
    assert dup.status_code == 200
    assert dup.json()["data"]["status"] == "duplicate"
