import logging
import time
from typing import Any

import httpx

from app.core.config import get_settings
from app.core.exceptions import AppError

logger = logging.getLogger(__name__)

# Process-wide token cache (Shiprocket JWT tokens typically live 10 days; renew every 8 days)
_TOKEN_CACHE: dict[str, Any] = {"token": None, "expires_at": 0.0}


def clear_shiprocket_token_cache() -> None:
    _TOKEN_CACHE["token"] = None
    _TOKEN_CACHE["expires_at"] = 0.0


class ShiprocketClient:
    """Async Shiprocket REST API client with automatic JWT login, caching, and renewal."""

    def __init__(self, transport: httpx.AsyncBaseTransport | None = None) -> None:
        self.settings = get_settings()
        self.transport = transport

    def _require_credentials(self) -> tuple[str, str]:
        if not self.settings.is_shiprocket_configured:
            raise AppError(
                "Shiprocket shipping integration is not configured on the server. "
                "Set SHIPROCKET_EMAIL and SHIPROCKET_PASSWORD in server/.env.",
                status_code=503,
                code="SHIPPING_PROVIDER_NOT_CONFIGURED",
            )
        return self.settings.shiprocket_email.strip(), self.settings.shiprocket_password.strip()

    async def _get_token(self, *, force_refresh: bool = False) -> str:
        now = time.monotonic()
        if not force_refresh and _TOKEN_CACHE["token"] and _TOKEN_CACHE["expires_at"] > now:
            return str(_TOKEN_CACHE["token"])

        email, password = self._require_credentials()
        base = self.settings.shiprocket_api_base_url.rstrip("/")
        try:
            async with httpx.AsyncClient(
                timeout=self.settings.external_api_timeout_seconds,
                transport=self.transport,
            ) as client:
                res = await client.post(
                    f"{base}/auth/login",
                    json={"email": email, "password": password},
                )
        except httpx.TimeoutException as exc:
            raise AppError(
                "Shiprocket authentication timed out.",
                status_code=504,
                code="SHIPPING_AUTH_TIMEOUT",
            ) from exc
        except httpx.RequestError as exc:
            raise AppError(
                "Could not connect to Shiprocket authentication service.",
                status_code=502,
                code="SHIPPING_AUTH_ERROR",
            ) from exc

        if res.status_code >= 400:
            raise AppError(
                "Shiprocket authentication failed. Verify SHIPROCKET_EMAIL and SHIPROCKET_PASSWORD.",
                status_code=502,
                code="SHIPPING_AUTH_FAILED",
            )
        token = res.json().get("token")
        if not token:
            raise AppError("Shiprocket returned an empty auth token.", status_code=502, code="SHIPPING_AUTH_FAILED")
        _TOKEN_CACHE["token"] = token
        _TOKEN_CACHE["expires_at"] = now + (8 * 24 * 3600)
        return str(token)

    async def _request(
        self,
        method: str,
        path: str,
        *,
        params: dict[str, Any] | None = None,
        json_body: dict[str, Any] | None = None,
        _retried: bool = False,
    ) -> dict[str, Any]:
        token = await self._get_token(force_refresh=_retried)
        base = self.settings.shiprocket_api_base_url.rstrip("/")
        url = f"{base}/{path.lstrip('/')}"
        try:
            async with httpx.AsyncClient(
                timeout=self.settings.external_api_timeout_seconds,
                transport=self.transport,
            ) as client:
                res = await client.request(
                    method,
                    url,
                    headers={"Authorization": f"Bearer {token}"},
                    params=params,
                    json=json_body,
                )
        except httpx.TimeoutException as exc:
            raise AppError(
                "Shiprocket request timed out. Please retry.",
                status_code=504,
                code="SHIPPING_TIMEOUT",
            ) from exc
        except httpx.RequestError as exc:
            raise AppError(
                "Could not reach Shiprocket API.",
                status_code=502,
                code="SHIPPING_NETWORK_ERROR",
            ) from exc

        if res.status_code == 401 and not _retried:
            return await self._request(method, path, params=params, json_body=json_body, _retried=True)

        if res.status_code >= 400:
            detail = ""
            try:
                body = res.json()
                detail = body.get("message") or str(body.get("errors") or "")
            except Exception:
                detail = res.text[:250]
            logger.warning("Shiprocket %s %s returned %s: %s", method, path, res.status_code, detail)
            raise AppError(
                f"Shiprocket error: {detail or res.status_code}",
                status_code=502,
                code="SHIPPING_API_ERROR",
            )
        return res.json()

    async def check_serviceability(
        self,
        *,
        pickup_pincode: str,
        delivery_pincode: str,
        weight_kg: float,
        cod: bool,
        length_cm: float | None = None,
        breadth_cm: float | None = None,
        height_cm: float | None = None,
    ) -> dict[str, Any]:
        params: dict[str, Any] = {
            "pickup_postcode": pickup_pincode,
            "delivery_postcode": delivery_pincode,
            "weight": round(max(0.05, float(weight_kg)), 2),
            "cod": 1 if cod else 0,
        }
        if length_cm and breadth_cm and height_cm:
            params["length"] = round(float(length_cm), 2)
            params["breadth"] = round(float(breadth_cm), 2)
            params["height"] = round(float(height_cm), 2)
        return await self._request("GET", "/courier/serviceability/", params=params)

    async def create_adhoc_order(self, payload: dict[str, Any]) -> dict[str, Any]:
        return await self._request("POST", "/orders/create/adhoc", json_body=payload)

    async def search_order_by_number(self, channel_order_id: str) -> dict[str, Any] | None:
        """Look up an existing Shiprocket order by channel order number to prevent duplicates on retry."""
        try:
            resp = await self._request("GET", "/orders", params={"search": channel_order_id})
        except AppError as exc:
            logger.warning("Shiprocket order lookup failed for %s: %s", channel_order_id, exc.message)
            return None
        items = resp.get("data") or []
        if not isinstance(items, list):
            return None
        target = channel_order_id.strip().upper()
        for row in items:
            row_cid = str(row.get("channel_order_id") or "").strip().upper()
            if row_cid == target:
                return row
        return None

    async def assign_awb(self, shipment_id: int | str, courier_id: int | None = None) -> dict[str, Any]:
        body: dict[str, Any] = {"shipment_id": shipment_id}
        if courier_id:
            body["courier_id"] = int(courier_id)
        return await self._request("POST", "/courier/assign/awb", json_body=body)

    async def generate_label(self, shipment_id: int | str) -> dict[str, Any]:
        return await self._request("POST", "/courier/generate/label", json_body={"shipment_id": [int(shipment_id)]})

    async def generate_manifest(self, shipment_id: int | str) -> dict[str, Any]:
        return await self._request("POST", "/manifests/generate", json_body={"shipment_id": [int(shipment_id)]})

    async def request_pickup(self, shipment_id: int | str) -> dict[str, Any]:
        return await self._request("POST", "/courier/generate/pickup", json_body={"shipment_id": [int(shipment_id)]})

    async def track_by_awb(self, awb_number: str) -> dict[str, Any]:
        return await self._request("GET", f"/courier/track/awb/{awb_number}")

    async def cancel_shiprocket_order(self, shiprocket_order_ids: list[int | str]) -> dict[str, Any]:
        return await self._request("POST", "/orders/cancel", json_body={"ids": [int(i) for i in shiprocket_order_ids]})
