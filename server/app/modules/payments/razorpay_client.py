import asyncio
import hashlib
import hmac
import logging
import random
from typing import Any

import httpx

from app.core.config import get_settings
from app.core.exceptions import AppError

logger = logging.getLogger(__name__)

_MAX_ATTEMPTS = 3
_MAX_RETRY_AFTER_SECONDS = 4.0


def verify_razorpay_payment_signature(
    *,
    razorpay_order_id: str,
    razorpay_payment_id: str,
    razorpay_signature: str,
    secret: str,
) -> bool:
    if not (razorpay_order_id and razorpay_payment_id and razorpay_signature and secret):
        return False
    message = f"{razorpay_order_id}|{razorpay_payment_id}".encode("utf-8")
    expected = hmac.new(secret.encode("utf-8"), message, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, razorpay_signature.strip())


def verify_razorpay_webhook_signature(
    *,
    raw_body: bytes,
    signature_header: str,
    webhook_secret: str,
) -> bool:
    if not (raw_body and signature_header and webhook_secret):
        return False
    expected = hmac.new(webhook_secret.encode("utf-8"), raw_body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, signature_header.strip())


def _parse_retry_delay(response: httpx.Response, attempt: int) -> float:
    header = (response.headers.get("retry-after") or "").strip()
    if header:
        try:
            val = float(header)
            if val > 0:
                return min(_MAX_RETRY_AFTER_SECONDS, val)
        except ValueError:
            pass
    base = 0.6 * (2 ** (attempt - 1))
    return min(_MAX_RETRY_AFTER_SECONDS, base + random.uniform(0.05, 0.25))


class RazorpayClient:
    """Async Razorpay REST API client using server-side credentials only."""

    def __init__(self, transport: httpx.AsyncBaseTransport | None = None) -> None:
        self.settings = get_settings()
        self.transport = transport

    def _require_credentials(self) -> tuple[str, str]:
        if not self.settings.is_razorpay_configured:
            raise AppError(
                "Razorpay payment gateway is not configured on the server. "
                "Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in server/.env.",
                status_code=503,
                code="PAYMENT_GATEWAY_NOT_CONFIGURED",
            )
        return self.settings.razorpay_key_id.strip(), self.settings.razorpay_key_secret.strip()

    async def _request(
        self,
        method: str,
        path: str,
        *,
        json_body: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        key_id, key_secret = self._require_credentials()
        base = self.settings.razorpay_api_base_url.rstrip("/")
        url = f"{base}/{path.lstrip('/')}"
        is_idempotent_get = method.upper() == "GET"

        async with httpx.AsyncClient(
            timeout=self.settings.external_api_timeout_seconds,
            transport=self.transport,
        ) as client:
            for attempt in range(1, _MAX_ATTEMPTS + 1):
                try:
                    res = await client.request(
                        method,
                        url,
                        auth=(key_id, key_secret),
                        json=json_body,
                    )
                except httpx.TimeoutException as exc:
                    if is_idempotent_get and attempt < _MAX_ATTEMPTS:
                        await asyncio.sleep(0.5 * attempt)
                        continue
                    logger.error("Razorpay timeout on %s %s", method, path)
                    raise AppError(
                        "Razorpay request timed out. Please retry in a moment.",
                        status_code=504,
                        code="PAYMENT_GATEWAY_TIMEOUT",
                    ) from exc
                except httpx.RequestError as exc:
                    if is_idempotent_get and attempt < _MAX_ATTEMPTS:
                        await asyncio.sleep(0.5 * attempt)
                        continue
                    logger.error("Razorpay network error on %s %s: %s", method, path, exc)
                    raise AppError(
                        "Could not reach Razorpay API.",
                        status_code=502,
                        code="PAYMENT_GATEWAY_ERROR",
                    ) from exc

                # 429 explicitly indicates Razorpay throttled the call before processing,
                # so retrying with backoff is safe across all endpoints.
                if res.status_code == 429 and attempt < _MAX_ATTEMPTS:
                    delay = _parse_retry_delay(res, attempt)
                    logger.warning(
                        "Razorpay %s %s returned 429 (attempt %d/%d); retrying in %.2fs",
                        method,
                        path,
                        attempt,
                        _MAX_ATTEMPTS,
                        delay,
                    )
                    await asyncio.sleep(delay)
                    continue

                if res.status_code in (502, 503, 504) and is_idempotent_get and attempt < _MAX_ATTEMPTS:
                    delay = _parse_retry_delay(res, attempt)
                    await asyncio.sleep(delay)
                    continue

                if res.status_code == 429:
                    retry_after = str(int(round(_parse_retry_delay(res, attempt))))
                    logger.warning(
                        "Razorpay %s %s remained rate-limited after %d attempts",
                        method,
                        path,
                        _MAX_ATTEMPTS,
                    )
                    raise AppError(
                        "Razorpay is temporarily busy due to rate limiting. Please wait a few seconds and try again.",
                        status_code=429,
                        code="PAYMENT_GATEWAY_RATE_LIMITED",
                        headers={"Retry-After": retry_after},
                    )

                if res.status_code >= 400:
                    detail = ""
                    try:
                        err_obj = res.json().get("error", {})
                        detail = err_obj.get("description") or err_obj.get("code") or ""
                    except Exception:
                        detail = res.text[:200]
                    logger.warning(
                        "Razorpay %s %s returned %s: %s",
                        method,
                        path,
                        res.status_code,
                        detail,
                    )
                    raise AppError(
                        f"Razorpay rejected the request: {detail or res.status_code}",
                        status_code=502,
                        code="PAYMENT_GATEWAY_REJECTED",
                    )

                return res.json()

        raise AppError(
            "Razorpay request failed after retries.",
            status_code=502,
            code="PAYMENT_GATEWAY_ERROR",
        )

    async def create_order(
        self,
        *,
        amount_paise: int,
        receipt: str,
        notes: dict[str, str] | None = None,
    ) -> dict[str, Any]:
        payload: dict[str, Any] = {
            "amount": int(amount_paise),
            "currency": "INR",
            "receipt": receipt[:40],
        }
        if notes:
            payload["notes"] = notes
        return await self._request("POST", "/orders", json_body=payload)

    async def fetch_payment(self, razorpay_payment_id: str) -> dict[str, Any]:
        return await self._request("GET", f"/payments/{razorpay_payment_id}")

    async def create_refund(
        self,
        *,
        razorpay_payment_id: str,
        amount_paise: int,
        notes: dict[str, str] | None = None,
    ) -> dict[str, Any]:
        payload: dict[str, Any] = {"amount": int(amount_paise)}
        if notes:
            payload["notes"] = notes
        return await self._request(
            "POST", f"/payments/{razorpay_payment_id}/refund", json_body=payload
        )
