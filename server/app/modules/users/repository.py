from typing import Any

from bson import ObjectId
from pymongo import DESCENDING
from pymongo.asynchronous.database import AsyncDatabase


class UsersRepository:
    """MongoDB data access for the users collection."""

    def __init__(self, db: AsyncDatabase) -> None:
        self.collection = db.users

    async def find_by_id(self, user_id: ObjectId, *, include_password: bool = False) -> dict[str, Any] | None:
        projection = None if include_password else {"password_hash": 0}
        return await self.collection.find_one({"_id": user_id}, projection)

    async def find_by_email(self, email: str, *, include_password: bool = False) -> dict[str, Any] | None:
        projection = None if include_password else {"password_hash": 0}
        return await self.collection.find_one({"email": email}, projection)

    async def find_by_phone(self, phone: str, *, include_password: bool = False) -> dict[str, Any] | None:
        projection = None if include_password else {"password_hash": 0}
        return await self.collection.find_one({"phone": phone}, projection)

    async def insert_user(self, document: dict[str, Any]) -> dict[str, Any]:
        result = await self.collection.insert_one(document)
        document["_id"] = result.inserted_id
        return document

    async def update_user(
        self,
        user_id: ObjectId,
        *,
        set_fields: dict[str, Any] | None = None,
        unset_fields: dict[str, Any] | None = None,
    ) -> dict[str, Any] | None:
        update_doc: dict[str, Any] = {}
        if set_fields:
            update_doc["$set"] = set_fields
        if unset_fields:
            update_doc["$unset"] = unset_fields
        return await self.collection.find_one_and_update(
            {"_id": user_id},
            update_doc,
            projection={"password_hash": 0},
            return_document=True,
        )

    async def find_customers_paginated(
        self,
        query: dict[str, Any],
        *,
        skip: int,
        limit: int,
    ) -> tuple[list[dict[str, Any]], int]:
        total = await self.collection.count_documents(query)
        cursor = (
            self.collection.find(query, {"password_hash": 0})
            .sort([("created_at", DESCENDING)])
            .skip(skip)
            .limit(limit)
        )
        docs = await cursor.to_list(length=limit)
        return docs, total


class AddressesRepository:
    """MongoDB data access for the addresses collection."""

    def __init__(self, db: AsyncDatabase) -> None:
        self.collection = db.addresses

    async def list_by_user(self, user_id: ObjectId) -> list[dict[str, Any]]:
        cursor = self.collection.find({"user_id": user_id}).sort(
            [("is_default", DESCENDING), ("created_at", DESCENDING)]
        )
        return await cursor.to_list(length=50)

    async def find_by_id_and_user(self, address_id: ObjectId, user_id: ObjectId) -> dict[str, Any] | None:
        return await self.collection.find_one({"_id": address_id, "user_id": user_id})

    async def count_by_user(self, user_id: ObjectId) -> int:
        return await self.collection.count_documents({"user_id": user_id})

    async def clear_default_for_user(self, user_id: ObjectId) -> None:
        await self.collection.update_many(
            {"user_id": user_id, "is_default": True},
            {"$set": {"is_default": False}},
        )

    async def insert(self, document: dict[str, Any]) -> dict[str, Any]:
        result = await self.collection.insert_one(document)
        document["_id"] = result.inserted_id
        return document

    async def update_by_id_and_user(
        self,
        address_id: ObjectId,
        user_id: ObjectId,
        updates: dict[str, Any],
    ) -> dict[str, Any] | None:
        return await self.collection.find_one_and_update(
            {"_id": address_id, "user_id": user_id},
            {"$set": updates},
            return_document=True,
        )

    async def delete_by_id_and_user(self, address_id: ObjectId, user_id: ObjectId) -> bool:
        result = await self.collection.delete_one({"_id": address_id, "user_id": user_id})
        return result.deleted_count == 1
