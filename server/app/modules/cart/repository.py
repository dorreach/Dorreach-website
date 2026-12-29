from datetime import datetime
from typing import Any

from bson import ObjectId
from pymongo.asynchronous.database import AsyncDatabase


class CartRepository:
    """MongoDB data access for the carts collection only."""

    def __init__(self, db: AsyncDatabase) -> None:
        self.collection = db.carts

    async def find_by_user(self, user_id: ObjectId) -> dict[str, Any] | None:
        return await self.collection.find_one({"user_id": user_id})

    async def upsert_items(
        self,
        user_id: ObjectId,
        items: list[dict[str, Any]],
        updated_at: datetime,
    ) -> dict[str, Any]:
        doc = await self.collection.find_one_and_update(
            {"user_id": user_id},
            {"$set": {"items": items, "updated_at": updated_at}, "$setOnInsert": {"user_id": user_id}},
            upsert=True,
            return_document=True,
        )
        assert doc is not None
        return doc

    async def clear_for_user(self, user_id: ObjectId, updated_at: datetime) -> None:
        await self.collection.update_one(
            {"user_id": user_id},
            {"$set": {"items": [], "updated_at": updated_at}},
            upsert=True,
        )
