from datetime import datetime
from typing import Any

from bson import ObjectId
from pymongo.asynchronous.database import AsyncDatabase


class RefreshTokensRepository:
    """MongoDB data access for the refresh_tokens collection only."""

    def __init__(self, db: AsyncDatabase) -> None:
        self.collection = db.refresh_tokens

    async def insert_token(self, document: dict[str, Any]) -> None:
        await self.collection.insert_one(document)

    async def find_by_hash(self, token_hash: str) -> dict[str, Any] | None:
        return await self.collection.find_one({"token_hash": token_hash})

    async def mark_rotated(self, token_id: ObjectId, replaced_by_hash: str, revoked_at: datetime) -> bool:
        result = await self.collection.update_one(
            {"_id": token_id, "revoked_at": None},
            {"$set": {"revoked_at": revoked_at, "replaced_by_hash": replaced_by_hash}},
        )
        return result.modified_count == 1

    async def revoke_family(self, family_id: str, revoked_at: datetime) -> int:
        result = await self.collection.update_many(
            {"family_id": family_id, "revoked_at": None},
            {"$set": {"revoked_at": revoked_at}},
        )
        return result.modified_count

    async def revoke_all_for_user(self, user_id: ObjectId, revoked_at: datetime) -> int:
        result = await self.collection.update_many(
            {"user_id": user_id, "revoked_at": None},
            {"$set": {"revoked_at": revoked_at}},
        )
        return result.modified_count
