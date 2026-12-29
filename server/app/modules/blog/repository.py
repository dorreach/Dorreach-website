from typing import Any

from bson import ObjectId
from pymongo import DESCENDING
from pymongo.asynchronous.database import AsyncDatabase


class BlogRepository:
    """MongoDB data access for blog_posts."""

    def __init__(self, db: AsyncDatabase) -> None:
        self.collection = db.blog_posts

    async def insert(self, document: dict[str, Any]) -> dict[str, Any]:
        res = await self.collection.insert_one(document)
        document["_id"] = res.inserted_id
        return document

    async def find_by_id(self, post_id: ObjectId) -> dict[str, Any] | None:
        return await self.collection.find_one({"_id": post_id})

    async def find_by_slug(self, slug: str, *, published_only: bool = True) -> dict[str, Any] | None:
        query: dict[str, Any] = {"slug": slug}
        if published_only:
            query["status"] = "published"
        return await self.collection.find_one(query)

    async def find_paginated(
        self,
        query: dict[str, Any],
        *,
        skip: int,
        limit: int,
    ) -> tuple[list[dict[str, Any]], int]:
        total = await self.collection.count_documents(query)
        cursor = (
            self.collection.find(query)
            .sort([("published_at", DESCENDING), ("created_at", DESCENDING)])
            .skip(skip)
            .limit(limit)
        )
        docs = await cursor.to_list(length=limit)
        return docs, total

    async def find_related_published(
        self, category: str, exclude_id: ObjectId, limit: int = 3
    ) -> list[dict[str, Any]]:
        cursor = (
            self.collection.find(
                {"status": "published", "category": category, "_id": {"$ne": exclude_id}}
            )
            .sort([("published_at", DESCENDING)])
            .limit(limit)
        )
        return await cursor.to_list(length=limit)

    async def aggregate_published_categories(self) -> list[dict[str, Any]]:
        pipeline = [
            {"$match": {"status": "published"}},
            {"$group": {"_id": "$category", "count": {"$sum": 1}}},
            {"$sort": {"_id": 1}},
        ]
        cursor = await self.collection.aggregate(pipeline)
        rows = await cursor.to_list(length=100)
        return [{"category": r["_id"], "count": int(r["count"])} for r in rows]

    async def update_by_id(self, post_id: ObjectId, set_fields: dict[str, Any]) -> dict[str, Any] | None:
        return await self.collection.find_one_and_update(
            {"_id": post_id},
            {"$set": set_fields},
            return_document=True,
        )

    async def delete_by_id(self, post_id: ObjectId) -> bool:
        res = await self.collection.delete_one({"_id": post_id})
        return res.deleted_count > 0
