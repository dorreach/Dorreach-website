from typing import Any

from bson import ObjectId
from pymongo import DESCENDING
from pymongo.asynchronous.database import AsyncDatabase

from app.modules.tracking.models import PENDING_ORDER_STATUSES


class OrdersRepository:
    """MongoDB data access for the orders collection and atomic order sequence in settings."""

    def __init__(self, db: AsyncDatabase) -> None:
        self.collection = db.orders
        self.settings_collection = db.settings

    async def next_order_number(self, year: int) -> str:
        counter_id = f"order_seq_{year}"
        doc = await self.settings_collection.find_one_and_update(
            {"_id": counter_id},
            {"$inc": {"seq": 1}, "$setOnInsert": {"year": year}},
            upsert=True,
            return_document=True,
        )
        assert doc is not None
        seq = int(doc["seq"])
        return f"DR-{year}-{seq:04d}"

    async def find_by_idempotency_key(self, user_id: ObjectId, key: str) -> dict[str, Any] | None:
        return await self.collection.find_one({"user_id": user_id, "idempotency_key": key})

    async def insert(self, document: dict[str, Any]) -> dict[str, Any]:
        result = await self.collection.insert_one(document)
        document["_id"] = result.inserted_id
        return document

    async def find_by_id(self, order_id: ObjectId) -> dict[str, Any] | None:
        return await self.collection.find_one({"_id": order_id})

    async def find_by_number(self, order_number: str) -> dict[str, Any] | None:
        return await self.collection.find_one({"order_number": order_number.upper()})

    async def find_by_razorpay_order_id(self, razorpay_order_id: str) -> dict[str, Any] | None:
        return await self.collection.find_one({"razorpay_order_id": razorpay_order_id})

    async def find_by_awb(self, awb_number: str) -> dict[str, Any] | None:
        return await self.collection.find_one(
            {"$or": [{"awb_number": awb_number}, {"courier.tracking_id": awb_number}]}
        )

    async def find_by_id_for_user(self, order_id: ObjectId, user_id: ObjectId) -> dict[str, Any] | None:
        return await self.collection.find_one({"_id": order_id, "user_id": user_id})

    async def find_by_number_for_user(self, order_number: str, user_id: ObjectId) -> dict[str, Any] | None:
        return await self.collection.find_one({"order_number": order_number.upper(), "user_id": user_id})

    async def find_paginated(
        self,
        query: dict[str, Any],
        *,
        skip: int,
        limit: int,
    ) -> tuple[list[dict[str, Any]], int]:
        total = await self.collection.count_documents(query)
        cursor = self.collection.find(query).sort([("created_at", DESCENDING)]).skip(skip).limit(limit)
        docs = await cursor.to_list(length=limit)
        return docs, total

    async def find_all(self, query: dict[str, Any], *, limit: int = 5000) -> list[dict[str, Any]]:
        cursor = self.collection.find(query).sort([("created_at", DESCENDING)]).limit(limit)
        return await cursor.to_list(length=limit)

    async def atomic_transition(
        self,
        query: dict[str, Any],
        *,
        set_fields: dict[str, Any],
        push_status_event: dict[str, Any] | None = None,
        push_payment_event: dict[str, Any] | None = None,
        push_shipping_override_event: dict[str, Any] | None = None,
    ) -> dict[str, Any] | None:
        update_doc: dict[str, Any] = {"$set": set_fields}
        push_doc: dict[str, Any] = {}
        if push_status_event is not None:
            push_doc["status_history"] = push_status_event
        if push_payment_event is not None:
            push_doc["payment_history"] = push_payment_event
        if push_shipping_override_event is not None:
            push_doc["shipping_override_history"] = push_shipping_override_event
        if push_doc:
            update_doc["$push"] = push_doc

        return await self.collection.find_one_and_update(
            query,
            update_doc,
            return_document=True,
        )

    async def aggregate_customer_stats(self, user_ids: list[ObjectId]) -> dict[str, dict[str, Any]]:
        if not user_ids:
            return {}
        pipeline = [
            {"$match": {"user_id": {"$in": user_ids}}},
            {
                "$group": {
                    "_id": "$user_id",
                    "order_count": {"$sum": 1},
                    "total_spent": {
                        "$sum": {
                            "$cond": [{"$ne": ["$status", "CANCELLED"]}, "$total", 0]
                        }
                    },
                    "last_order_at": {"$max": "$created_at"},
                }
            },
        ]
        cursor = await self.collection.aggregate(pipeline)
        rows = await cursor.to_list(length=len(user_ids))
        return {
            str(r["_id"]): {
                "order_count": int(r["order_count"]),
                "total_spent": round(float(r["total_spent"]), 2),
                "last_order_at": r["last_order_at"],
            }
            for r in rows
        }

    async def aggregate_dashboard_metrics(self, today_start_utc: Any) -> dict[str, Any]:
        total_orders = await self.collection.count_documents({})
        orders_today = await self.collection.count_documents(
            {"created_at": {"$gte": today_start_utc}}
        )
        pending_orders = await self.collection.count_documents(
            {"status": {"$in": list(PENDING_ORDER_STATUSES)}}
        )

        revenue_pipeline = [
            {"$match": {"status": {"$ne": "CANCELLED"}}},
            {
                "$group": {
                    "_id": None,
                    "revenue_paid": {
                        "$sum": {
                            "$cond": [{"$eq": ["$payment_status", "PAID"]}, "$total", 0]
                        }
                    },
                    "revenue_today": {
                        "$sum": {
                            "$cond": [
                                {
                                    "$and": [
                                        {"$eq": ["$payment_status", "PAID"]},
                                        {"$gte": ["$created_at", today_start_utc]},
                                    ]
                                },
                                "$total",
                                0,
                            ]
                        }
                    },
                    "pending_payment_value": {
                        "$sum": {
                            "$cond": [{"$eq": ["$payment_status", "PENDING"]}, "$total", 0]
                        }
                    },
                }
            },
        ]
        cursor = await self.collection.aggregate(revenue_pipeline)
        rows = await cursor.to_list(length=1)
        stats = rows[0] if rows else {}
        return {
            "total_orders": total_orders,
            "orders_today": orders_today,
            "pending_orders": pending_orders,
            "revenue_paid": round(float(stats.get("revenue_paid", 0.0)), 2),
            "revenue_today": round(float(stats.get("revenue_today", 0.0)), 2),
            "pending_payment_value": round(float(stats.get("pending_payment_value", 0.0)), 2),
        }
