from typing import Any

from bson import ObjectId
from pymongo import ASCENDING, DESCENDING
from pymongo.asynchronous.database import AsyncDatabase


class ProductsRepository:
    """MongoDB data access for the products collection only."""

    def __init__(self, db: AsyncDatabase) -> None:
        self.collection = db.products

    async def find_paginated(
        self,
        query: dict[str, Any],
        *,
        sort: list[tuple[str, int]],
        skip: int,
        limit: int,
    ) -> tuple[list[dict[str, Any]], int]:
        total = await self.collection.count_documents(query)
        cursor = self.collection.find(query).sort(sort).skip(skip).limit(limit)
        docs = await cursor.to_list(length=limit)
        return docs, total

    async def find_by_id(self, product_id: ObjectId) -> dict[str, Any] | None:
        return await self.collection.find_one({"_id": product_id})

    async def find_by_slug(self, slug: str, *, active_only: bool = False) -> dict[str, Any] | None:
        query: dict[str, Any] = {"slug": slug}
        if active_only:
            query["active"] = True
        return await self.collection.find_one(query)

    async def find_by_slugs(self, slugs: list[str], *, active_only: bool = True) -> list[dict[str, Any]]:
        if not slugs:
            return []
        query: dict[str, Any] = {"slug": {"$in": slugs}}
        if active_only:
            query["active"] = True
        cursor = self.collection.find(query)
        return await cursor.to_list(length=len(slugs))

    async def find_by_ids(self, ids: list[ObjectId]) -> list[dict[str, Any]]:
        if not ids:
            return []
        cursor = self.collection.find({"_id": {"$in": ids}})
        return await cursor.to_list(length=len(ids))

    async def find_related_fallback(
        self,
        category_id: ObjectId,
        exclude_id: ObjectId,
        limit: int = 3,
    ) -> list[dict[str, Any]]:
        cursor = (
            self.collection.find(
                {"active": True, "category_id": category_id, "_id": {"$ne": exclude_id}}
            )
            .sort([("featured", DESCENDING), ("created_at", DESCENDING)])
            .limit(limit)
        )
        return await cursor.to_list(length=limit)

    async def find_existing_skus(self, skus: list[str], *, exclude_product_id: ObjectId | None = None) -> list[str]:
        if not skus:
            return []
        query: dict[str, Any] = {"variants.sku": {"$in": skus}}
        if exclude_product_id is not None:
            query["_id"] = {"$ne": exclude_product_id}
        cursor = self.collection.find(query, {"variants.sku": 1})
        docs = await cursor.to_list(length=100)
        sku_set = set(skus)
        found: list[str] = []
        for doc in docs:
            for variant in doc.get("variants", []):
                if variant.get("sku") in sku_set:
                    found.append(variant["sku"])
        return sorted(set(found))

    async def count_by_category(self, category_id: ObjectId) -> int:
        return await self.collection.count_documents({"category_id": category_id})

    async def count_grouped_by_category(self) -> dict[str, int]:
        pipeline = [{"$group": {"_id": "$category_id", "count": {"$sum": 1}}}]
        cursor = await self.collection.aggregate(pipeline)
        rows = await cursor.to_list(length=500)
        return {str(row["_id"]): int(row["count"]) for row in rows}

    async def sync_category_fields(
        self,
        category_id: ObjectId,
        category_name: str,
        category_slug: str,
    ) -> int:
        result = await self.collection.update_many(
            {"category_id": category_id},
            {"$set": {"category_name": category_name, "category_slug": category_slug}},
        )
        return result.modified_count

    async def insert(self, document: dict[str, Any]) -> dict[str, Any]:
        result = await self.collection.insert_one(document)
        document["_id"] = result.inserted_id
        return document

    async def update_by_id(self, product_id: ObjectId, updates: dict[str, Any]) -> dict[str, Any] | None:
        return await self.collection.find_one_and_update(
            {"_id": product_id},
            {"$set": updates},
            return_document=True,
        )

    async def set_variant_stock(
        self,
        product_id: ObjectId,
        sku: str,
        new_stock: int,
        updated_at: Any,
    ) -> dict[str, Any] | None:
        return await self.collection.find_one_and_update(
            {"_id": product_id, "variants.sku": sku},
            {"$set": {"variants.$.stock": new_stock, "updated_at": updated_at}},
            return_document=True,
        )

    async def adjust_variant_stock_conditional(
        self,
        product_id: ObjectId,
        sku: str,
        delta: int,
        updated_at: Any,
        *,
        require_active: bool = False,
        allow_negative: bool = False,
    ) -> dict[str, Any] | None:
        """Atomically adjust stock; guards against going below zero unless allow_negative=True."""
        elem_match: dict[str, Any] = {"sku": sku}
        if require_active:
            elem_match["active"] = True
        if delta < 0 and not allow_negative:
            elem_match["stock"] = {"$gte": abs(delta)}

        query: dict[str, Any] = {"_id": product_id, "variants": {"$elemMatch": elem_match}}
        if require_active:
            query["active"] = True

        return await self.collection.find_one_and_update(
            query,
            {"$inc": {"variants.$.stock": delta}, "$set": {"updated_at": updated_at}},
            return_document=True,
        )

    async def list_variants_with_stock(
        self,
        *,
        max_stock: int | None = None,
        active_products_only: bool = False,
        search: str | None = None,
        limit: int = 500,
    ) -> list[dict[str, Any]]:
        match_stage: dict[str, Any] = {}
        if active_products_only:
            match_stage["active"] = True

        pipeline: list[dict[str, Any]] = []
        if match_stage:
            pipeline.append({"$match": match_stage})
        pipeline.append({"$unwind": "$variants"})
        if active_products_only:
            pipeline.append({"$match": {"variants.active": True}})
        if max_stock is not None:
            pipeline.append({"$match": {"variants.stock": {"$lte": max_stock}}})
        if search:
            pipeline.append(
                {
                    "$match": {
                        "$or": [
                            {"name": {"$regex": search, "$options": "i"}},
                            {"variants.sku": {"$regex": search, "$options": "i"}},
                            {"category_name": {"$regex": search, "$options": "i"}},
                        ]
                    }
                }
            )
        pipeline.extend(
            [
                {"$sort": {"variants.stock": ASCENDING, "name": ASCENDING}},
                {"$limit": limit},
                {
                    "$project": {
                        "_id": 0,
                        "product_id": {"$toString": "$_id"},
                        "product_name": "$name",
                        "product_slug": "$slug",
                        "product_active": "$active",
                        "category_name": "$category_name",
                        "image": {"$arrayElemAt": ["$images", 0]},
                        "sku": "$variants.sku",
                        "pack_size": "$variants.pack_size",
                        "label": "$variants.label",
                        "price": "$variants.price",
                        "stock": "$variants.stock",
                        "variant_active": "$variants.active",
                    }
                },
            ]
        )
        cursor = await self.collection.aggregate(pipeline)
        return await cursor.to_list(length=limit)

    async def count_low_stock_variants(self, threshold: int) -> int:
        pipeline = [
            {"$match": {"active": True}},
            {"$unwind": "$variants"},
            {"$match": {"variants.active": True, "variants.stock": {"$lte": threshold}}},
            {"$count": "count"},
        ]
        cursor = await self.collection.aggregate(pipeline)
        rows = await cursor.to_list(length=1)
        return int(rows[0]["count"]) if rows else 0

    async def count_all(self, *, active_only: bool = False) -> int:
        query = {"active": True} if active_only else {}
        return await self.collection.count_documents(query)
