from typing import Any

from bson import ObjectId
from pymongo import ASCENDING
from pymongo.asynchronous.database import AsyncDatabase


class CategoriesRepository:
    """MongoDB data access for the categories collection only."""

    def __init__(self, db: AsyncDatabase) -> None:
        self.collection = db.categories

    async def list_all(self, *, active_only: bool = False) -> list[dict[str, Any]]:
        query: dict[str, Any] = {"active": True} if active_only else {}
        cursor = self.collection.find(query).sort([("sort_order", ASCENDING), ("name", ASCENDING)])
        return await cursor.to_list(length=500)

    async def find_by_id(self, category_id: ObjectId) -> dict[str, Any] | None:
        return await self.collection.find_one({"_id": category_id})

    async def find_by_slug(self, slug: str) -> dict[str, Any] | None:
        return await self.collection.find_one({"slug": slug})

    async def insert(self, document: dict[str, Any]) -> dict[str, Any]:
        result = await self.collection.insert_one(document)
        document["_id"] = result.inserted_id
        return document

    async def update_by_id(self, category_id: ObjectId, updates: dict[str, Any]) -> dict[str, Any] | None:
        return await self.collection.find_one_and_update(
            {"_id": category_id},
            {"$set": updates},
            return_document=True,
        )

    async def delete_by_id(self, category_id: ObjectId) -> bool:
        result = await self.collection.delete_one({"_id": category_id})
        return result.deleted_count == 1
