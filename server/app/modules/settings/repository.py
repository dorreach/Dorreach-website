from typing import Any

from pymongo.asynchronous.database import AsyncDatabase

from app.modules.settings.models import STORE_SETTINGS_ID


class SettingsRepository:
    """MongoDB data access for settings documents keyed by _id."""

    def __init__(self, db: AsyncDatabase) -> None:
        self.collection = db.settings

    async def get_by_id(self, doc_id: str) -> dict[str, Any] | None:
        return await self.collection.find_one({"_id": doc_id})

    async def upsert_by_id(self, doc_id: str, updates: dict[str, Any]) -> dict[str, Any]:
        doc = await self.collection.find_one_and_update(
            {"_id": doc_id},
            {"$set": updates, "$setOnInsert": {"_id": doc_id}},
            upsert=True,
            return_document=True,
        )
        assert doc is not None
        return doc

    async def get_store_settings(self) -> dict[str, Any] | None:
        return await self.get_by_id(STORE_SETTINGS_ID)

    async def upsert_store_settings(self, updates: dict[str, Any]) -> dict[str, Any]:
        return await self.upsert_by_id(STORE_SETTINGS_ID, updates)
