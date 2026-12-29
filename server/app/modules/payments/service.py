from typing import Any

from bson import ObjectId
from pymongo.asynchronous.database import AsyncDatabase
from pymongo.errors import DuplicateKeyError

from app.core.security import utc_now
from app.modules.payments.models import (
    PaymentStatus,
    serialize_payment,
    serialize_refund,
    serialize_webhook_event,
)
from app.modules.payments.razorpay_client import (
    RazorpayClient,
    verify_razorpay_payment_signature,
    verify_razorpay_webhook_signature,
)
from app.modules.payments.repository import PaymentsRepository
from app.shared.pagination import build_pagination_meta


class PaymentsService:
    """Manages payment records, Razorpay API/signature verification, refunds, and webhook idempotency."""

    def __init__(self, db: AsyncDatabase, rzp_client: RazorpayClient | None = None) -> None:
        self.repo = PaymentsRepository(db)
        self.rzp_client = rzp_client or RazorpayClient()

    def verify_signature(
        self, *, razorpay_order_id: str, razorpay_payment_id: str, razorpay_signature: str
    ) -> bool:
        return verify_razorpay_payment_signature(
            razorpay_order_id=razorpay_order_id,
            razorpay_payment_id=razorpay_payment_id,
            razorpay_signature=razorpay_signature,
            secret=self.rzp_client.settings.razorpay_key_secret.strip(),
        )

    def verify_webhook(self, *, raw_body: bytes, signature_header: str) -> bool:
        return verify_razorpay_webhook_signature(
            raw_body=raw_body,
            signature_header=signature_header,
            webhook_secret=self.rzp_client.settings.razorpay_webhook_secret.strip(),
        )

    async def create_razorpay_order(
        self, *, amount_inr: float, order_number: str, notes: dict[str, str] | None = None
    ) -> dict[str, Any]:
        amount_paise = int(round(float(amount_inr) * 100))
        return await self.rzp_client.create_order(
            amount_paise=amount_paise,
            receipt=order_number,
            notes=notes,
        )

    async def fetch_razorpay_payment(self, razorpay_payment_id: str) -> dict[str, Any]:
        return await self.rzp_client.fetch_payment(razorpay_payment_id)

    async def create_pending_payment(
        self,
        *,
        order_id: ObjectId,
        order_number: str,
        user_id: ObjectId,
        method: str,
        amount: float,
        customer_payment_charge: float = 0.0,
        razorpay_order_id: str | None = None,
    ) -> dict[str, Any]:
        now = utc_now()
        doc: dict[str, Any] = {
            "order_id": order_id,
            "order_number": order_number,
            "user_id": user_id,
            "method": method,
            "status": PaymentStatus.PENDING.value,
            "amount": round(float(amount), 2),
            "currency": "INR",
            "customer_payment_charge": round(float(customer_payment_charge), 2),
            "gateway_fee_actual": None,
            "gateway_tax_actual": None,
            "razorpay_order_id": razorpay_order_id,
            "razorpay_payment_id": None,
            "payment_method_detail": None,
            "error_code": None,
            "error_description": None,
            "captured_at": None,
            "created_at": now,
            "updated_at": now,
        }
        return serialize_payment(await self.repo.insert_payment(doc))

    async def record_verified_payment(
        self,
        *,
        order_id: ObjectId,
        order_number: str,
        user_id: ObjectId,
        amount: float,
        customer_payment_charge: float,
        razorpay_order_id: str,
        razorpay_payment_id: str,
        status: PaymentStatus,
        payment_method_detail: str | None = None,
        gateway_fee_paise: int | None = None,
        gateway_tax_paise: int | None = None,
    ) -> dict[str, Any]:
        """Idempotently record or update a verified Razorpay payment (including actual gateway fees)."""
        now = utc_now()
        fee_inr = round(gateway_fee_paise / 100.0, 2) if gateway_fee_paise is not None else None
        tax_inr = round(gateway_tax_paise / 100.0, 2) if gateway_tax_paise is not None else None

        existing = await self.repo.find_payment_by_razorpay_id(razorpay_payment_id)
        if existing:
            updates: dict[str, Any] = {"updated_at": now}
            if existing["status"] != PaymentStatus.PAID.value and status == PaymentStatus.PAID:
                updates["status"] = status.value
                updates["captured_at"] = now
            if fee_inr is not None:
                updates["gateway_fee_actual"] = fee_inr
            if tax_inr is not None:
                updates["gateway_tax_actual"] = tax_inr
            if payment_method_detail:
                updates["payment_method_detail"] = payment_method_detail
            saved = await self.repo.update_payment_by_id(existing["_id"], updates)
            return serialize_payment(saved or existing)

        pending = await self.repo.find_latest_payment_for_rzp_order(razorpay_order_id)
        if pending and not pending.get("razorpay_payment_id"):
            updates = {
                "razorpay_payment_id": razorpay_payment_id,
                "status": status.value,
                "payment_method_detail": payment_method_detail,
                "gateway_fee_actual": fee_inr,
                "gateway_tax_actual": tax_inr,
                "error_code": None,
                "error_description": None,
                "updated_at": now,
            }
            if status == PaymentStatus.PAID:
                updates["captured_at"] = now
            try:
                saved = await self.repo.update_payment_by_id(pending["_id"], updates)
                return serialize_payment(saved or pending)
            except DuplicateKeyError:
                winner = await self.repo.find_payment_by_razorpay_id(razorpay_payment_id)
                if winner:
                    return serialize_payment(winner)
                raise

        doc: dict[str, Any] = {
            "order_id": order_id,
            "order_number": order_number,
            "user_id": user_id,
            "method": "RAZORPAY",
            "status": status.value,
            "amount": round(float(amount), 2),
            "currency": "INR",
            "customer_payment_charge": round(float(customer_payment_charge), 2),
            "gateway_fee_actual": fee_inr,
            "gateway_tax_actual": tax_inr,
            "razorpay_order_id": razorpay_order_id,
            "razorpay_payment_id": razorpay_payment_id,
            "payment_method_detail": payment_method_detail,
            "error_code": None,
            "error_description": None,
            "captured_at": now if status == PaymentStatus.PAID else None,
            "created_at": now,
            "updated_at": now,
        }
        try:
            return serialize_payment(await self.repo.insert_payment(doc))
        except DuplicateKeyError:
            winner = await self.repo.find_payment_by_razorpay_id(razorpay_payment_id)
            assert winner is not None
            return serialize_payment(winner)

    async def record_failed_payment(
        self,
        *,
        order_id: ObjectId,
        order_number: str,
        user_id: ObjectId,
        amount: float,
        razorpay_order_id: str | None = None,
        razorpay_payment_id: str | None = None,
        error_code: str | None = None,
        error_description: str | None = None,
    ) -> dict[str, Any]:
        now = utc_now()
        if razorpay_payment_id:
            existing = await self.repo.find_payment_by_razorpay_id(razorpay_payment_id)
            if existing:
                if existing["status"] == PaymentStatus.PAID.value:
                    return serialize_payment(existing)
                saved = await self.repo.update_payment_by_id(
                    existing["_id"],
                    {
                        "status": PaymentStatus.FAILED.value,
                        "error_code": error_code,
                        "error_description": error_description,
                        "updated_at": now,
                    },
                )
                return serialize_payment(saved or existing)

        if razorpay_order_id:
            pending = await self.repo.find_latest_payment_for_rzp_order(razorpay_order_id)
            if pending and pending["status"] == PaymentStatus.PENDING.value:
                saved = await self.repo.update_payment_by_id(
                    pending["_id"],
                    {
                        "status": PaymentStatus.FAILED.value,
                        "razorpay_payment_id": razorpay_payment_id or pending.get("razorpay_payment_id"),
                        "error_code": error_code,
                        "error_description": error_description,
                        "updated_at": now,
                    },
                )
                return serialize_payment(saved or pending)

        doc: dict[str, Any] = {
            "order_id": order_id,
            "order_number": order_number,
            "user_id": user_id,
            "method": "RAZORPAY",
            "status": PaymentStatus.FAILED.value,
            "amount": round(float(amount), 2),
            "currency": "INR",
            "customer_payment_charge": 0.0,
            "gateway_fee_actual": None,
            "gateway_tax_actual": None,
            "razorpay_order_id": razorpay_order_id,
            "razorpay_payment_id": razorpay_payment_id,
            "payment_method_detail": None,
            "error_code": error_code,
            "error_description": error_description,
            "captured_at": None,
            "created_at": now,
            "updated_at": now,
        }
        return serialize_payment(await self.repo.insert_payment(doc))

    async def initiate_refund(
        self,
        *,
        order_id: ObjectId,
        order_number: str,
        payment_method: str,
        razorpay_payment_id: str | None,
        amount_inr: float,
        reason: str,
        admin_id: str,
        admin_name: str,
    ) -> dict[str, Any]:
        now = utc_now()
        rzp_refund_id: str | None = None
        refund_status = "PROCESSED"
        mode = "MANUAL"

        if payment_method == "RAZORPAY" and razorpay_payment_id:
            mode = "RAZORPAY"
            amount_paise = int(round(float(amount_inr) * 100))
            rzp_resp = await self.rzp_client.create_refund(
                razorpay_payment_id=razorpay_payment_id,
                amount_paise=amount_paise,
                notes={"order_number": order_number, "reason": reason[:200]},
            )
            rzp_refund_id = rzp_resp.get("id")
            raw_status = str(rzp_resp.get("status", "processed")).upper()
            refund_status = "PROCESSED" if raw_status == "PROCESSED" else "PENDING"

        doc: dict[str, Any] = {
            "order_id": order_id,
            "order_number": order_number,
            "payment_id": None,
            "razorpay_payment_id": razorpay_payment_id,
            "razorpay_refund_id": rzp_refund_id,
            "amount": round(float(amount_inr), 2),
            "currency": "INR",
            "mode": mode,
            "status": refund_status,
            "reason": reason.strip(),
            "initiated_by_id": admin_id,
            "initiated_by_name": admin_name,
            "created_at": now,
            "updated_at": now,
        }
        return serialize_refund(await self.repo.insert_refund(doc))

    async def upsert_refund_from_webhook(
        self,
        *,
        order_id: ObjectId,
        order_number: str,
        razorpay_payment_id: str,
        razorpay_refund_id: str,
        amount_paise: int,
        status: str,
    ) -> dict[str, Any]:
        now = utc_now()
        existing = await self.repo.find_refund_by_rzp_id(razorpay_refund_id)
        if existing:
            saved = await self.repo.update_refund_by_id(
                existing["_id"],
                {"status": status.upper(), "updated_at": now},
            )
            return serialize_refund(saved or existing)
        doc: dict[str, Any] = {
            "order_id": order_id,
            "order_number": order_number,
            "payment_id": None,
            "razorpay_payment_id": razorpay_payment_id,
            "razorpay_refund_id": razorpay_refund_id,
            "amount": round(amount_paise / 100.0, 2),
            "currency": "INR",
            "mode": "RAZORPAY",
            "status": status.upper(),
            "reason": "Synced from Razorpay webhook",
            "initiated_by_id": "webhook",
            "initiated_by_name": "Razorpay Webhook",
            "created_at": now,
            "updated_at": now,
        }
        return serialize_refund(await self.repo.insert_refund(doc))

    async def get_order_payments(self, order_id: ObjectId) -> list[dict[str, Any]]:
        docs = await self.repo.find_payments_for_order(order_id)
        return [serialize_payment(d) for d in docs]

    async def get_order_refunds(self, order_id: ObjectId) -> list[dict[str, Any]]:
        docs = await self.repo.find_refunds_for_order(order_id)
        return [serialize_refund(d) for d in docs]

    async def list_failed_payments(self, *, page: int = 1, limit: int = 20) -> tuple[list[dict[str, Any]], dict[str, int]]:
        skip = (page - 1) * limit
        docs, total = await self.repo.find_failed_payments(skip=skip, limit=limit)
        return [serialize_payment(d) for d in docs], build_pagination_meta(page=page, limit=limit, total=total)

    async def claim_webhook_event(
        self,
        *,
        provider: str,
        event_key: str,
        event_type: str,
        order_number: str | None = None,
        payload_summary: dict[str, Any] | None = None,
    ) -> bool:
        return await self.repo.record_webhook_event_once(
            {
                "provider": provider,
                "event_key": event_key,
                "event_type": event_type,
                "order_number": order_number,
                "status": "RECEIVED",
                "payload_summary": payload_summary or {},
                "note": None,
                "created_at": utc_now(),
            }
        )

    async def finish_webhook_event(
        self,
        *,
        provider: str,
        event_key: str,
        status: str,
        order_number: str | None = None,
        note: str | None = None,
    ) -> None:
        await self.repo.update_webhook_status(
            provider, event_key, status=status, order_number=order_number, note=note
        )

    async def list_webhooks(
        self,
        *,
        provider: str | None = None,
        order_number: str | None = None,
        page: int = 1,
        limit: int = 30,
    ) -> tuple[list[dict[str, Any]], dict[str, int]]:
        skip = (page - 1) * limit
        docs, total = await self.repo.find_webhooks(
            provider=provider, order_number=order_number, skip=skip, limit=limit
        )
        return [serialize_webhook_event(d) for d in docs], build_pagination_meta(
            page=page, limit=limit, total=total
        )
