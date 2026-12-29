from typing import Any

from bson import ObjectId
from pymongo import DESCENDING
from pymongo.asynchronous.database import AsyncDatabase
from pymongo.errors import DuplicateKeyError


class PaymentsRepository:
    """MongoDB data access for payments, refunds, and webhook_events."""

    def __init__(self, db: AsyncDatabase) -> None:
        self.payments = db.payments
        self.refunds = db.refunds
        self.webhooks = db.webhook_events

    # --- Payments ---
    async def insert_payment(self, doc: dict[str, Any]) -> dict[str, Any]:
        res = await self.payments.insert_one(doc)
        doc["_id"] = res.inserted_id
        return doc

    async def find_payment_by_razorpay_id(self, razorpay_payment_id: str) -> dict[str, Any] | None:
        return await self.payments.find_one({"razorpay_payment_id": razorpay_payment_id})

    async def find_latest_payment_for_rzp_order(self, razorpay_order_id: str) -> dict[str, Any] | None:
        return await self.payments.find_one(
            {"razorpay_order_id": razorpay_order_id},
            sort=[("created_at", DESCENDING)],
        )

    async def find_payments_for_order(self, order_id: ObjectId) -> list[dict[str, Any]]:
        cursor = self.payments.find({"order_id": order_id}).sort([("created_at", DESCENDING)])
        return await cursor.to_list(length=100)

    async def find_failed_payments(self, *, skip: int = 0, limit: int = 30) -> tuple[list[dict[str, Any]], int]:
        query = {"status": "FAILED"}
        total = await self.payments.count_documents(query)
        cursor = self.payments.find(query).sort([("created_at", DESCENDING)]).skip(skip).limit(limit)
        return await cursor.to_list(length=limit), total

    async def update_payment_by_id(self, payment_id: ObjectId, set_fields: dict[str, Any]) -> dict[str, Any] | None:
        return await self.payments.find_one_and_update(
            {"_id": payment_id},
            {"$set": set_fields},
            return_document=True,
        )

    # --- Refunds ---
    async def insert_refund(self, doc: dict[str, Any]) -> dict[str, Any]:
        res = await self.refunds.insert_one(doc)
        doc["_id"] = res.inserted_id
        return doc

    async def find_refund_by_rzp_id(self, razorpay_refund_id: str) -> dict[str, Any] | None:
        return await self.refunds.find_one({"razorpay_refund_id": razorpay_refund_id})

    async def find_refunds_for_order(self, order_id: ObjectId) -> list[dict[str, Any]]:
        cursor = self.refunds.find({"order_id": order_id}).sort([("created_at", DESCENDING)])
        return await cursor.to_list(length=100)

    async def update_refund_by_id(self, refund_id: ObjectId, set_fields: dict[str, Any]) -> dict[str, Any] | None:
        return await self.refunds.find_one_and_update(
            {"_id": refund_id},
            {"$set": set_fields},
            return_document=True,
        )

    # --- Webhook Events (strict idempotency!) ---
    async def record_webhook_event_once(self, doc: dict[str, Any]) -> bool:
        """Returns True if inserted (first time seeing event), False if duplicate."""
        try:
            await self.webhooks.insert_one(doc)
            return True
        except DuplicateKeyError:
            return False

    async def update_webhook_status(
        self,
        provider: str,
        event_key: str,
        *,
        status: str,
        order_number: str | None = None,
        note: str | None = None,
    ) -> None:
        fields: dict[str, Any] = {"status": status}
        if order_number is not None:
            fields["order_number"] = order_number
        if note is not None:
            fields["note"] = note
        await self.webhooks.update_one(
            {"provider": provider, "event_key": event_key},
            {"$set": fields},
        )

    async def find_webhooks(
        self,
        *,
        provider: str | None = None,
        order_number: str | None = None,
        skip: int = 0,
        limit: int = 50,
    ) -> tuple[list[dict[str, Any]], int]:
        query: dict[str, Any] = {}
        if provider:
            query["provider"] = provider
        if order_number:
            query["order_number"] = order_number
        total = await self.webhooks.count_documents(query)
        cursor = self.webhooks.find(query).sort([("created_at", DESCENDING)]).skip(skip).limit(limit)
        return await cursor.to_list(length=limit), total
