from typing import Any

from bson import ObjectId
from pymongo.asynchronous.database import AsyncDatabase


class InvoicesRepository:
    """MongoDB data access for sequential GST tax invoices."""

    def __init__(self, db: AsyncDatabase) -> None:
        self.collection = db.invoices
        self.settings_collection = db.settings

    async def next_invoice_number(self, prefix: str, fy_label: str) -> str:
        clean_prefix = (prefix or "DR").strip().upper()
        counter_id = f"invoice_seq_{fy_label}"
        doc = await self.settings_collection.find_one_and_update(
            {"_id": counter_id},
            {"$inc": {"seq": 1}, "$setOnInsert": {"fy": fy_label}},
            upsert=True,
            return_document=True,
        )
        assert doc is not None
        seq = int(doc["seq"])
        return f"{clean_prefix}/{fy_label}/{seq:04d}"

    async def find_by_order_id(self, order_id: ObjectId) -> dict[str, Any] | None:
        return await self.collection.find_one({"order_id": order_id})

    async def insert(self, document: dict[str, Any]) -> dict[str, Any]:
        res = await self.collection.insert_one(document)
        document["_id"] = res.inserted_id
        return document

    async def update_payment_meta(
        self,
        order_id: ObjectId,
        *,
        payment_status: str,
        payment_reference: str | None = None,
        razorpay_payment_id: str | None = None,
    ) -> dict[str, Any] | None:
        fields: dict[str, Any] = {"payment_status": payment_status}
        if payment_reference is not None:
            fields["payment_reference"] = payment_reference
        if razorpay_payment_id is not None:
            fields["razorpay_payment_id"] = razorpay_payment_id
        return await self.collection.find_one_and_update(
            {"order_id": order_id},
            {"$set": fields},
            return_document=True,
        )
