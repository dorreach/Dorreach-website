import re
from typing import Any

from bson import ObjectId
from pymongo import ASCENDING, DESCENDING
from pymongo.asynchronous.database import AsyncDatabase
from pymongo.errors import DuplicateKeyError

from app.core.exceptions import BadRequestError, ConflictError, NotFoundError
from app.core.security import utc_now
from app.modules.categories.service import CategoriesService
from app.modules.products.models import serialize_product
from app.modules.products.repository import ProductsRepository
from app.modules.products.schemas import (
    ProductCreateRequest,
    ProductStatusUpdateRequest,
    ProductUpdateRequest,
    VariantStockUpdateRequest,
)
from app.shared.object_id import parse_object_id
from app.shared.pagination import build_pagination_meta
from app.shared.validators import slugify

SORT_OPTIONS: dict[str, list[tuple[str, int]]] = {
    "featured": [("featured", DESCENDING), ("featured_order", ASCENDING), ("created_at", DESCENDING)],
    "newest": [("created_at", DESCENDING)],
    "price_asc": [("variants.price", ASCENDING), ("name", ASCENDING)],
    "price_desc": [("variants.price", DESCENDING), ("name", ASCENDING)],
    "name_asc": [("name", ASCENDING)],
}


def _normalize_shipping_weights(
    *,
    net_g: int | None,
    pkg_g: int | None,
    final_g: int | None,
    legacy_g: int | None,
) -> tuple[int | None, int | None, int | None, int | None]:
    """Compute final_packed_weight_grams authoritatively on the backend."""
    if final_g is not None and net_g is not None and final_g < net_g:
        raise BadRequestError(
            "Final packed weight cannot be less than net product weight.",
            code="INVALID_SHIPPING_WEIGHT",
        )
    resolved_final = final_g
    if resolved_final is None:
        if net_g is not None and pkg_g is not None:
            resolved_final = net_g + pkg_g
        elif net_g is not None:
            resolved_final = net_g
        elif legacy_g is not None:
            resolved_final = legacy_g
    resolved_legacy = resolved_final if resolved_final is not None else legacy_g
    return net_g, pkg_g, resolved_final, resolved_legacy


def _normalize_variant_shipping(v: dict[str, Any]) -> dict[str, Any]:
    net_g, pkg_g, final_g, legacy_g = _normalize_shipping_weights(
        net_g=v.get("net_weight_grams"),
        pkg_g=v.get("packaging_weight_grams"),
        final_g=v.get("final_packed_weight_grams"),
        legacy_g=v.get("weight_grams"),
    )
    v["net_weight_grams"] = net_g
    v["packaging_weight_grams"] = pkg_g
    v["final_packed_weight_grams"] = final_g
    v["weight_grams"] = legacy_g
    return v


class ProductsService:
    """Business rules for products and variant inventory delegation."""

    def __init__(self, db: AsyncDatabase) -> None:
        self.repo = ProductsRepository(db)
        self.categories_service = CategoriesService(db)

    async def list_public(
        self,
        *,
        search: str | None = None,
        category: str | None = None,
        featured: bool | None = None,
        in_stock: bool | None = None,
        sort: str = "featured",
        page: int = 1,
        limit: int = 20,
    ) -> tuple[list[dict[str, Any]], dict[str, int]]:
        query: dict[str, Any] = {"active": True}

        if category and category.lower() != "all":
            cat_doc = await self.categories_service.get_raw_by_id_or_slug(category)
            if cat_doc is None or not cat_doc.get("active", True):
                return [], build_pagination_meta(page=page, limit=limit, total=0)
            query["category_id"] = cat_doc["_id"]

        if featured is not None:
            query["featured"] = featured

        if in_stock is True:
            query["variants"] = {"$elemMatch": {"active": True, "stock": {"$gt": 0}}}

        if search and search.strip():
            pattern = re.escape(search.strip())
            query["$or"] = [
                {"name": {"$regex": pattern, "$options": "i"}},
                {"short_description": {"$regex": pattern, "$options": "i"}},
                {"description": {"$regex": pattern, "$options": "i"}},
                {"category_name": {"$regex": pattern, "$options": "i"}},
                {"slug": {"$regex": pattern, "$options": "i"}},
            ]

        sort_spec = SORT_OPTIONS.get(sort, SORT_OPTIONS["featured"])
        skip = (page - 1) * limit
        docs, total = await self.repo.find_paginated(query, sort=sort_spec, skip=skip, limit=limit)
        items = [
            serialize_product(doc, include_inactive_variants=False, include_internal_stock=False)
            for doc in docs
        ]
        return items, build_pagination_meta(page=page, limit=limit, total=total)

    async def get_public_by_slug(self, slug: str) -> dict[str, Any]:
        doc = await self.repo.find_by_slug(slugify(slug), active_only=True)
        if not doc:
            raise NotFoundError("Product not found.", code="PRODUCT_NOT_FOUND")

        product = serialize_product(
            doc, include_inactive_variants=False, include_internal_stock=False
        )
        related_slugs = [s for s in product["related_slugs"] if s != product["slug"]]
        related_docs = await self.repo.find_by_slugs(related_slugs, active_only=True)
        if related_docs:
            order_map = {s: i for i, s in enumerate(related_slugs)}
            related_docs.sort(key=lambda d: order_map.get(d["slug"], 999))
        if len(related_docs) < 3:
            fallback = await self.repo.find_related_fallback(
                doc["category_id"], doc["_id"], limit=3 - len(related_docs)
            )
            existing_ids = {d["_id"] for d in related_docs}
            for item in fallback:
                if item["_id"] not in existing_ids:
                    related_docs.append(item)

        product["related_products"] = [
            serialize_product(r, include_inactive_variants=False, include_internal_stock=False)
            for r in related_docs[:3]
        ]
        return product

    async def list_admin(
        self,
        *,
        search: str | None = None,
        category: str | None = None,
        active: bool | None = None,
        featured: bool | None = None,
        low_stock: bool = False,
        low_stock_threshold: int = 10,
        page: int = 1,
        limit: int = 20,
    ) -> tuple[list[dict[str, Any]], dict[str, int]]:
        query: dict[str, Any] = {}

        if category and category.lower() != "all":
            cat_doc = await self.categories_service.get_raw_by_id_or_slug(category)
            if cat_doc is None:
                return [], build_pagination_meta(page=page, limit=limit, total=0)
            query["category_id"] = cat_doc["_id"]

        if active is not None:
            query["active"] = active
        if featured is not None:
            query["featured"] = featured
        if low_stock:
            query["variants"] = {"$elemMatch": {"stock": {"$lte": low_stock_threshold}}}

        if search and search.strip():
            pattern = re.escape(search.strip())
            query["$or"] = [
                {"name": {"$regex": pattern, "$options": "i"}},
                {"slug": {"$regex": pattern, "$options": "i"}},
                {"category_name": {"$regex": pattern, "$options": "i"}},
                {"variants.sku": {"$regex": pattern, "$options": "i"}},
            ]

        skip = (page - 1) * limit
        docs, total = await self.repo.find_paginated(
            query,
            sort=[("created_at", DESCENDING)],
            skip=skip,
            limit=limit,
        )
        items = [serialize_product(doc, include_inactive_variants=True) for doc in docs]
        return items, build_pagination_meta(page=page, limit=limit, total=total)

    async def get_admin_by_id(self, product_id: str) -> dict[str, Any]:
        oid = parse_object_id(product_id, "product_id")
        doc = await self.repo.find_by_id(oid)
        if not doc:
            raise NotFoundError("Product not found.", code="PRODUCT_NOT_FOUND")
        return serialize_product(doc, include_inactive_variants=True)

    async def get_raw_by_id(self, product_id: str) -> dict[str, Any] | None:
        oid = parse_object_id(product_id, "product_id")
        return await self.repo.find_by_id(oid)

    async def get_raw_by_ids(self, product_ids: list[str]) -> dict[str, dict[str, Any]]:
        oids = [parse_object_id(pid, "product_id") for pid in product_ids]
        docs = await self.repo.find_by_ids(oids)
        return {str(doc["_id"]): doc for doc in docs}

    async def create(self, payload: ProductCreateRequest) -> dict[str, Any]:
        cat_doc = await self.categories_service.get_raw_by_id(payload.category_id)
        slug = payload.slug or slugify(payload.name)
        if not slug:
            raise ConflictError("Could not derive a valid slug from product name.", code="INVALID_SLUG")

        if await self.repo.find_by_slug(slug):
            raise ConflictError(f"Product slug '{slug}' already exists.", code="PRODUCT_SLUG_EXISTS")

        skus = [v.sku for v in payload.variants]
        sku_conflicts = await self.repo.find_existing_skus(skus)
        if sku_conflicts:
            raise ConflictError(
                f"SKU(s) already in use: {', '.join(sku_conflicts)}.",
                code="SKU_EXISTS",
                details={"skus": sku_conflicts},
            )

        net_g, pkg_g, final_g, legacy_g = _normalize_shipping_weights(
            net_g=payload.net_weight_grams,
            pkg_g=payload.packaging_weight_grams,
            final_g=payload.final_packed_weight_grams,
            legacy_g=payload.weight_grams,
        )
        now = utc_now()
        doc: dict[str, Any] = {
            "name": payload.name,
            "slug": slug,
            "subtitle": payload.subtitle.strip() if payload.subtitle else None,
            "badge": payload.badge.strip() if payload.badge else None,
            "short_description": payload.short_description.strip(),
            "description": payload.description.strip(),
            "category_id": cat_doc["_id"],
            "category_name": cat_doc["name"],
            "category_slug": cat_doc["slug"],
            "images": [img.strip() for img in payload.images if img.strip()],
            "videos": [vid.strip() for vid in payload.videos if vid.strip()],
            "gallery_captions": [c.strip() for c in payload.gallery_captions],
            "variants": [_normalize_variant_shipping(v.model_dump()) for v in payload.variants],
            "default_pack_size": payload.default_pack_size or payload.variants[0].pack_size,
            "active": payload.active,
            "featured": payload.featured,
            "featured_order": payload.featured_order,
            "ingredients": [i.strip() for i in payload.ingredients if i.strip()],
            "sourcing_details": payload.sourcing_details.strip(),
            "processing_info": payload.processing_info.strip(),
            "storage_instructions": payload.storage_instructions.strip(),
            "nutrition_per_100g": [row.model_dump() for row in payload.nutrition_per_100g],
            "highlights": [h.strip() for h in payload.highlights if h.strip()],
            "related_slugs": [slugify(s) for s in payload.related_slugs if s.strip()],
            "hsn_code": payload.hsn_code.strip(),
            "gst_rate": round(float(payload.gst_rate), 2),
            "gst_inclusive": bool(payload.gst_inclusive),
            "net_weight_grams": net_g,
            "packaging_weight_grams": pkg_g,
            "final_packed_weight_grams": final_g,
            "weight_grams": legacy_g,
            "length_cm": round(float(payload.length_cm), 2) if payload.length_cm is not None else None,
            "breadth_cm": round(float(payload.breadth_cm), 2) if payload.breadth_cm is not None else None,
            "height_cm": round(float(payload.height_cm), 2) if payload.height_cm is not None else None,
            "packaging_type": payload.packaging_type,
            "shipping_category": payload.shipping_category,
            "fragile_or_liquid": bool(payload.fragile_or_liquid),
            "created_at": now,
            "updated_at": now,
        }
        try:
            created = await self.repo.insert(doc)
        except DuplicateKeyError as exc:
            raise ConflictError("Product slug or SKU already exists.", code="PRODUCT_DUPLICATE") from exc
        return serialize_product(created, include_inactive_variants=True)

    async def update(self, product_id: str, payload: ProductUpdateRequest) -> dict[str, Any]:
        oid = parse_object_id(product_id, "product_id")
        current = await self.repo.find_by_id(oid)
        if not current:
            raise NotFoundError("Product not found.", code="PRODUCT_NOT_FOUND")

        data = payload.model_dump(exclude_unset=True)
        updates: dict[str, Any] = {}

        if "name" in data and data["name"] is not None:
            updates["name"] = data["name"].strip()

        if "slug" in data and data["slug"] is not None:
            new_slug = data["slug"]
            if new_slug != current["slug"]:
                conflict = await self.repo.find_by_slug(new_slug)
                if conflict and conflict["_id"] != oid:
                    raise ConflictError(
                        f"Product slug '{new_slug}' already exists.", code="PRODUCT_SLUG_EXISTS"
                    )
            updates["slug"] = new_slug

        if "category_id" in data and data["category_id"] is not None:
            cat_doc = await self.categories_service.get_raw_by_id(data["category_id"])
            updates["category_id"] = cat_doc["_id"]
            updates["category_name"] = cat_doc["name"]
            updates["category_slug"] = cat_doc["slug"]

        if "variants" in data and data["variants"] is not None:
            skus = [v["sku"] for v in data["variants"]]
            conflicts = await self.repo.find_existing_skus(skus, exclude_product_id=oid)
            if conflicts:
                raise ConflictError(
                    f"SKU(s) already in use by another product: {', '.join(conflicts)}.",
                    code="SKU_EXISTS",
                    details={"skus": conflicts},
                )
            updates["variants"] = [_normalize_variant_shipping(v) for v in data["variants"]]

        simple_fields = [
            "subtitle",
            "badge",
            "short_description",
            "description",
            "default_pack_size",
            "active",
            "featured",
            "featured_order",
            "sourcing_details",
            "processing_info",
            "storage_instructions",
            "hsn_code",
            "gst_rate",
            "gst_inclusive",
            "net_weight_grams",
            "packaging_weight_grams",
            "final_packed_weight_grams",
            "weight_grams",
            "length_cm",
            "breadth_cm",
            "height_cm",
            "packaging_type",
            "shipping_category",
            "fragile_or_liquid",
        ]
        for field in simple_fields:
            if field in data:
                val = data[field]
                updates[field] = val.strip() if isinstance(val, str) else val

        if any(
            k in data
            for k in ("net_weight_grams", "packaging_weight_grams", "final_packed_weight_grams", "weight_grams")
        ):
            eff_net = data.get("net_weight_grams", current.get("net_weight_grams"))
            eff_pkg = data.get("packaging_weight_grams", current.get("packaging_weight_grams"))
            eff_final = (
                data["final_packed_weight_grams"]
                if "final_packed_weight_grams" in data
                else current.get("final_packed_weight_grams")
            )
            eff_legacy = data["weight_grams"] if "weight_grams" in data else current.get("weight_grams")
            # Recompute final packed weight if caller updated net/pkg without explicitly sending a new final_packed_weight_grams
            if "final_packed_weight_grams" not in data and ("net_weight_grams" in data or "packaging_weight_grams" in data):
                eff_final = None
            net_g, pkg_g, final_g, legacy_g = _normalize_shipping_weights(
                net_g=eff_net,
                pkg_g=eff_pkg,
                final_g=eff_final,
                legacy_g=eff_legacy,
            )
            updates["net_weight_grams"] = net_g
            updates["packaging_weight_grams"] = pkg_g
            updates["final_packed_weight_grams"] = final_g
            updates["weight_grams"] = legacy_g

        if "images" in data and data["images"] is not None:
            updates["images"] = [img.strip() for img in data["images"] if img.strip()]
        if "videos" in data and data["videos"] is not None:
            updates["videos"] = [vid.strip() for vid in data["videos"] if vid.strip()]
        if "gallery_captions" in data and data["gallery_captions"] is not None:
            updates["gallery_captions"] = [c.strip() for c in data["gallery_captions"]]
        if "ingredients" in data and data["ingredients"] is not None:
            updates["ingredients"] = [i.strip() for i in data["ingredients"] if i.strip()]
        if "highlights" in data and data["highlights"] is not None:
            updates["highlights"] = [h.strip() for h in data["highlights"] if h.strip()]
        if "nutrition_per_100g" in data and data["nutrition_per_100g"] is not None:
            updates["nutrition_per_100g"] = data["nutrition_per_100g"]
        if "related_slugs" in data and data["related_slugs"] is not None:
            updates["related_slugs"] = [slugify(s) for s in data["related_slugs"] if s.strip()]

        if not updates:
            return serialize_product(current, include_inactive_variants=True)

        updates["updated_at"] = utc_now()
        try:
            updated = await self.repo.update_by_id(oid, updates)
        except DuplicateKeyError as exc:
            raise ConflictError("Product slug or SKU already exists.", code="PRODUCT_DUPLICATE") from exc
        if not updated:
            raise NotFoundError("Product not found.", code="PRODUCT_NOT_FOUND")
        return serialize_product(updated, include_inactive_variants=True)

    async def update_status(self, product_id: str, payload: ProductStatusUpdateRequest) -> dict[str, Any]:
        oid = parse_object_id(product_id, "product_id")
        updates: dict[str, Any] = {}
        if payload.active is not None:
            updates["active"] = payload.active
        if payload.featured is not None:
            updates["featured"] = payload.featured
        if not updates:
            return await self.get_admin_by_id(product_id)
        updates["updated_at"] = utc_now()
        updated = await self.repo.update_by_id(oid, updates)
        if not updated:
            raise NotFoundError("Product not found.", code="PRODUCT_NOT_FOUND")
        return serialize_product(updated, include_inactive_variants=True)

    async def update_variant_stock(
        self,
        product_id: str,
        sku: str,
        payload: VariantStockUpdateRequest,
    ) -> dict[str, Any]:
        oid = parse_object_id(product_id, "product_id")
        normalized_sku = sku.strip().upper()
        now = utc_now()

        if payload.stock is not None:
            updated = await self.repo.set_variant_stock(oid, normalized_sku, payload.stock, now)
            if not updated:
                raise NotFoundError("Product or variant SKU not found.", code="VARIANT_NOT_FOUND")
            return serialize_product(updated, include_inactive_variants=True)

        assert payload.delta is not None
        updated = await self.repo.adjust_variant_stock_conditional(oid, normalized_sku, payload.delta, now)
        if not updated:
            exists = await self.repo.find_by_id(oid)
            if not exists or not any(v["sku"] == normalized_sku for v in exists.get("variants", [])):
                raise NotFoundError("Product or variant SKU not found.", code="VARIANT_NOT_FOUND")
            raise ConflictError("Stock cannot go below zero.", code="INSUFFICIENT_STOCK")
        return serialize_product(updated, include_inactive_variants=True)

    async def list_stock_overview(
        self,
        *,
        filter_mode: str = "all",
        threshold: int = 10,
        search: str | None = None,
    ) -> list[dict[str, Any]]:
        max_stock: int | None = None
        if filter_mode == "low":
            max_stock = threshold
        elif filter_mode == "out":
            max_stock = 0
        escaped = re.escape(search.strip()) if search and search.strip() else None
        return await self.repo.list_variants_with_stock(max_stock=max_stock, search=escaped)

    async def list_low_stock_variants(self, threshold: int = 10, limit: int = 50) -> list[dict[str, Any]]:
        return await self.repo.list_variants_with_stock(
            max_stock=threshold,
            active_products_only=True,
            limit=limit,
        )

    async def count_low_stock_variants(self, threshold: int = 10) -> int:
        return await self.repo.count_low_stock_variants(threshold)

    async def count_products_in_category(self, category_id: str) -> int:
        oid = parse_object_id(category_id, "category_id")
        return await self.repo.count_by_category(oid)

    async def get_category_product_counts(self) -> dict[str, int]:
        return await self.repo.count_grouped_by_category()

    async def sync_category_metadata(self, category_id: str, name: str, slug: str) -> int:
        oid = parse_object_id(category_id, "category_id")
        return await self.repo.sync_category_fields(oid, name, slug)

    # Atomic stock helpers used by inventory service
    async def decrement_stock_atomic(
        self,
        product_id: str,
        sku: str,
        quantity: int,
        *,
        allow_negative: bool = False,
    ) -> bool:
        if quantity <= 0:
            return False
        oid = parse_object_id(product_id, "product_id")
        updated = await self.repo.adjust_variant_stock_conditional(
            oid,
            sku.strip().upper(),
            -quantity,
            utc_now(),
            require_active=True,
            allow_negative=allow_negative,
        )
        return updated is not None

    async def restore_stock_atomic(self, product_id: str, sku: str, quantity: int) -> bool:
        if quantity <= 0:
            return False
        oid = parse_object_id(product_id, "product_id")
        updated = await self.repo.adjust_variant_stock_conditional(
            oid, sku.strip().upper(), quantity, utc_now(), require_active=False
        )
        return updated is not None
