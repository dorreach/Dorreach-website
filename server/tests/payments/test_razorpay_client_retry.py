"""Unit tests for RazorpayClient 429 retry/backoff and error mapping (no network or DB)."""

import httpx
import pytest

from app.core.config import get_settings
from app.core.exceptions import AppError
from app.modules.payments.razorpay_client import RazorpayClient


async def test_razorpay_retries_429_and_succeeds(monkeypatch: pytest.MonkeyPatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "razorpay_key_id", "rzp_test_mock")
    monkeypatch.setattr(settings, "razorpay_key_secret", "mock_secret")

    calls = 0

    def handler(request: httpx.Request) -> httpx.Response:
        nonlocal calls
        calls += 1
        if calls == 1:
            return httpx.Response(
                429,
                headers={"Retry-After": "0.01"},
                json={"error": {"description": "Too many requests"}},
            )
        return httpx.Response(200, json={"id": "order_RetryOk", "amount": 50000})

    client = RazorpayClient(transport=httpx.MockTransport(handler))
    res = await client.create_order(amount_paise=50000, receipt="DR-TEST-01")
    assert res["id"] == "order_RetryOk"
    assert calls == 2


async def test_razorpay_exhausted_429_returns_429_not_502(monkeypatch: pytest.MonkeyPatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "razorpay_key_id", "rzp_test_mock")
    monkeypatch.setattr(settings, "razorpay_key_secret", "mock_secret")

    calls = 0

    def handler(request: httpx.Request) -> httpx.Response:
        nonlocal calls
        calls += 1
        return httpx.Response(
            429,
            headers={"Retry-After": "0.01"},
            json={"error": {"description": "Too many requests"}},
        )

    client = RazorpayClient(transport=httpx.MockTransport(handler))
    with pytest.raises(AppError) as exc_info:
        await client.create_order(amount_paise=50000, receipt="DR-TEST-02")
    assert exc_info.value.status_code == 429
    assert exc_info.value.code == "PAYMENT_GATEWAY_RATE_LIMITED"
    assert "Retry-After" in exc_info.value.headers
    assert calls == 3


async def test_razorpay_400_does_not_retry(monkeypatch: pytest.MonkeyPatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "razorpay_key_id", "rzp_test_mock")
    monkeypatch.setattr(settings, "razorpay_key_secret", "mock_secret")

    calls = 0

    def handler(request: httpx.Request) -> httpx.Response:
        nonlocal calls
        calls += 1
        return httpx.Response(400, json={"error": {"description": "Amount exceeds limit"}})

    client = RazorpayClient(transport=httpx.MockTransport(handler))
    with pytest.raises(AppError) as exc_info:
        await client.create_order(amount_paise=50000, receipt="DR-TEST-03")
    assert exc_info.value.status_code == 502
    assert calls == 1
