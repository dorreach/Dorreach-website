from typing import Any

from bson import ObjectId
from pymongo import ASCENDING, DESCENDING
from pymongo.asynchronous.database import AsyncDatabase


class CatalogRepository:
    """MongoDB data access for live_catalog."""

    def __init__(self, db: AsyncDatabase) -> None:
        self.collection = db.live_catalog
        self.settings_collection = db.settings

    async def next_listing_code(self) -> str:
        # Ensure counter starts after seeded 107 if uninitialized
        await self.settings_collection.update_one(
            {"_id": "catalog_seq"},
            {"$max": {"seq": 107}},
            upsert=True,
        )
        doc = await self.settings_collection.find_one_and_update(
            {"_id": "catalog_seq"},
            {"$inc": {"seq": 1}},
            return_document=True,
        )
        assert doc is not None
        return f"DR-LC-{int(doc['seq'])}"

    async def insert(self, document: dict[str, Any]) -> dict[str, Any]:
        res = await self.collection.insert_one(document)
        document["_id"] = res.inserted_id
        return document

    async def find_by_id(self, catalog_id: ObjectId) -> dict[str, Any] | None:
        return await self.collection.find_one({"_id": catalog_id})

    async def find_by_code(self, code: str, *, active_only: bool = True) -> dict[str, Any] | None:
        query: dict[str, Any] = {"listing_code": code.upper()}
        if active_only:
            query["active"] = True
        return await self.collection.find_one(query)

    async def find_paginated(
        self,
        query: dict[str, Any],
        *,
        skip: int,
        limit: int,
        sort_by_code: bool = False,
    ) -> tuple[list[dict[str, Any]], int]:
        total = await self.collection.count_documents(query)
        sort_spec = [("listing_code", ASCENDING)] if sort_by_code else [("created_at", DESCENDING)]
        cursor = self.collection.find(query).sort(sort_spec).skip(skip).limit(limit)
        docs = await cursor.to_list(length=limit)
        return docs, total

    async def distinct_values(self, field: str, query: dict[str, Any]) -> list[str]:
        vals = await self.collection.distinct(field, query)
        return sorted(str(v) for v in vals if v)

    async def count(self, query: dict[str, Any]) -> int:
        return await self.collection.count_documents(query)

    async def update_by_id(self, catalog_id: ObjectId, set_fields: dict[str, Any]) -> dict[str, Any] | None:
        return await self.collection.find_one_and_update(
            {"_id": catalog_id},
            {"$set": set_fields},
            return_document=True,
        )

    async def delete_by_id(self, catalog_id: ObjectId) -> bool:
        res = await self.collection.delete_one({"_id": catalog_id})
        return res.deleted_count > 0
