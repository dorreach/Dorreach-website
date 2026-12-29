from typing import Any

from bson import ObjectId
from pymongo import DESCENDING
from pymongo.asynchronous.database import AsyncDatabase


class ContactRepository:
    """MongoDB data access for the contact_messages collection."""

    def __init__(self, db: AsyncDatabase) -> None:
        self.collection = db.contact_messages
        self.settings_collection = db.settings

    async def next_reference_number(self, year: int) -> str:
        counter_id = f"contact_seq_{year}"
        doc = await self.settings_collection.find_one_and_update(
            {"_id": counter_id},
            {"$inc": {"seq": 1}, "$setOnInsert": {"year": year}},
            upsert=True,
            return_document=True,
        )
        assert doc is not None
        seq = int(doc["seq"])
        return f"DR-CNT-{year}-{seq:04d}"

    async def find_by_idempotency_key(self, key: str) -> dict[str, Any] | None:
        return await self.collection.find_one({"idempotency_key": key})

    async def insert(self, document: dict[str, Any]) -> dict[str, Any]:
        result = await self.collection.insert_one(document)
        document["_id"] = result.inserted_id
        return document

    async def find_by_id(self, message_id: ObjectId) -> dict[str, Any] | None:
        return await self.collection.find_one({"_id": message_id})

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
            .sort([("created_at", DESCENDING)])
            .skip(skip)
            .limit(limit)
        )
        docs = await cursor.to_list(length=limit)
        return docs, total

    async def find_all(self, query: dict[str, Any], *, limit: int = 5000) -> list[dict[str, Any]]:
        cursor = (
            self.collection.find(query)
            .sort([("created_at", DESCENDING)])
            .limit(limit)
        )
        return await cursor.to_list(length=limit)

    async def count(self, query: dict[str, Any]) -> int:
        return await self.collection.count_documents(query)

    async def update_by_id(
        self,
        message_id: ObjectId,
        *,
        set_fields: dict[str, Any],
        push_fields: dict[str, Any] | None = None,
    ) -> dict[str, Any] | None:
        update_doc: dict[str, Any] = {"$set": set_fields}
        if push_fields:
            update_doc["$push"] = push_fields
        return await self.collection.find_one_and_update(
            {"_id": message_id},
            update_doc,
            return_document=True,
        )
