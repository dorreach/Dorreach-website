from typing import Any

from bson import ObjectId
from pymongo import DESCENDING
from pymongo.asynchronous.database import AsyncDatabase
from pymongo.errors import DuplicateKeyError


class ShippingRepository:
    """MongoDB data access for shipments and shipment_tracking_events."""

    def __init__(self, db: AsyncDatabase) -> None:
        self.shipments = db.shipments
        self.events = db.shipment_tracking_events

    async def find_by_order_id(self, order_id: ObjectId) -> dict[str, Any] | None:
        return await self.shipments.find_one({"order_id": order_id})

    async def find_by_awb(self, awb_number: str) -> dict[str, Any] | None:
        return await self.shipments.find_one({"awb_number": awb_number})

    async def upsert_shipment(self, order_id: ObjectId, set_fields: dict[str, Any]) -> dict[str, Any]:
        doc = await self.shipments.find_one_and_update(
            {"order_id": order_id},
            {"$set": set_fields, "$setOnInsert": {"order_id": order_id}},
            upsert=True,
            return_document=True,
        )
        assert doc is not None
        return doc

    async def insert_tracking_event_once(self, doc: dict[str, Any]) -> bool:
        try:
            await self.events.insert_one(doc)
            return True
        except DuplicateKeyError:
            return False

    async def find_events_for_order(self, order_id: ObjectId) -> list[dict[str, Any]]:
        cursor = self.events.find({"order_id": order_id}).sort([("event_time", DESCENDING)])
        return await cursor.to_list(length=200)

    async def find_events_for_awb(self, awb_number: str) -> list[dict[str, Any]]:
        cursor = self.events.find({"awb_number": awb_number}).sort([("event_time", DESCENDING)])
        return await cursor.to_list(length=200)

    async def aggregate_courier_performance(self) -> list[dict[str, Any]]:
        """Summarize real historical shipment counts, delivery/RTO rates, and billing variances per courier."""
        pipeline = [
            {"$match": {"courier_name": {"$nin": [None, ""]}}},
            {
                "$group": {
                    "_id": {
                        "courier_company_id": "$courier_company_id",
                        "courier_name": "$courier_name",
                    },
                    "total_shipments": {"$sum": 1},
                    "delivered": {
                        "$sum": {"$cond": [{"$eq": ["$status", "DELIVERED"]}, 1, 0]}
                    },
                    "in_transit": {
                        "$sum": {
                            "$cond": [
                                {"$in": ["$status", ["SHIPMENT_CREATED", "PICKED_UP", "SHIPPED", "IN_TRANSIT", "OUT_FOR_DELIVERY"]]},
                                1,
                                0,
                            ]
                        }
                    },
                    "delivery_failed": {
                        "$sum": {"$cond": [{"$eq": ["$status", "DELIVERY_FAILED"]}, 1, 0]}
                    },
                    "rto_or_returned": {
                        "$sum": {
                            "$cond": [{"$in": ["$status", ["RTO_INITIATED", "RETURNED"]]}, 1, 0]
                        }
                    },
                    "cancelled": {
                        "$sum": {"$cond": [{"$eq": ["$status", "CANCELLED"]}, 1, 0]}
                    },
                    "avg_quoted_total": {"$avg": "$quoted_total"},
                    "avg_final_billed": {"$avg": "$billing_reconciliation.final_billed_amount"},
                    "total_billing_variance": {"$sum": {"$ifNull": ["$billing_reconciliation.billing_variance", 0]}},
                    "avg_rating": {"$avg": "$courier_rating"},
                }
            },
            {"$sort": {"total_shipments": -1}},
        ]
        cursor = await self.shipments.aggregate(pipeline)
        rows = await cursor.to_list(length=100)
        out: list[dict[str, Any]] = []
        for r in rows:
            total = int(r["total_shipments"] or 0)
            delivered = int(r["delivered"] or 0)
            rto = int(r["rto_or_returned"] or 0)
            out.append(
                {
                    "courier_company_id": r["_id"].get("courier_company_id"),
                    "courier_name": r["_id"].get("courier_name") or "Unknown",
                    "total_shipments": total,
                    "delivered": delivered,
                    "in_transit": int(r["in_transit"] or 0),
                    "delivery_failed": int(r["delivery_failed"] or 0),
                    "rto_or_returned": rto,
                    "cancelled": int(r["cancelled"] or 0),
                    "delivery_rate_pct": round((delivered / total) * 100.0, 1) if total else 0.0,
                    "rto_rate_pct": round((rto / total) * 100.0, 1) if total else 0.0,
                    "avg_quoted_total": round(float(r["avg_quoted_total"]), 2) if r.get("avg_quoted_total") is not None else None,
                    "avg_final_billed": round(float(r["avg_final_billed"]), 2) if r.get("avg_final_billed") is not None else None,
                    "total_billing_variance": round(float(r["total_billing_variance"] or 0.0), 2),
                    "avg_rating": round(float(r["avg_rating"]), 2) if r.get("avg_rating") is not None else None,
                }
            )
        return out
