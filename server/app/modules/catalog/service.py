import re
from typing import Any

from bson import ObjectId
from fastapi import UploadFile
from pymongo.asynchronous.database import AsyncDatabase

from app.core.dependencies import CurrentUser
from app.core.exceptions import BadRequestError, NotFoundError
from app.core.security import utc_now
from app.modules.catalog.models import serialize_catalog_admin, serialize_catalog_public
from app.modules.catalog.repository import CatalogRepository
from app.modules.catalog.schemas import CreateCatalogRequest, UpdateCatalogRequest
from app.modules.produce_listings.service import ProduceListingsService
from app.shared.object_id import parse_object_id
from app.shared.pagination import build_pagination_meta
from app.shared.storage import get_storage_backend


def _build_purpose_regex(business_purpose: str) -> dict[str, Any] | None:
    p = business_purpose.strip()
    if p == "Hotels & Catering":
        return {"business_use": {"$regex": "hotel|kitchen|restaurant|cater", "$options": "i"}}
    if p == "Retailers & Supermarkets":
        return {"business_use": {"$regex": "retail|supermarket", "$options": "i"}}
    if p == "Wholesalers & Bulk":
        return {"business_use": {"$regex": "wholesal|bulk", "$options": "i"}}
    if p == "Processors & Mills":
        return {"business_use": {"$regex": "mill|processor|roaster|grinder|masala", "$options": "i"}}
    return None


class CatalogService:
    """Business rules for public Live Catalog and admin CMS."""

    def __init__(self, db: AsyncDatabase) -> None:
        self.db = db
        self.repo = CatalogRepository(db)

    async def upload_public_photo(self, file: UploadFile) -> str:
        storage = get_storage_backend()
        return await storage.save_image(file, subdir="catalog")

    async def list_public(
        self,
        *,
        availability: str | None = None,
        readiness_status: str | None = None,
        business_purpose: str | None = None,
        crop_category: str | None = None,
        quality_processing: str | None = None,
        state: str | None = None,
        district: str | None = None,
        search: str | None = None,
        page: int = 1,
        limit: int = 50,
    ) -> tuple[list[dict[str, Any]], dict[str, int]]:
        query: dict[str, Any] = {"active": True}
        if availability and availability != "All":
            query["availability"] = availability
        if readiness_status and readiness_status != "All":
            query["readiness_status"] = readiness_status
        if crop_category and crop_category != "All":
            query["crop_category"] = crop_category
        if quality_processing and quality_processing != "All":
            query["quality_processing"] = quality_processing
        if state and state != "All":
            query["state"] = state
        if district and district != "All":
            query["district"] = district

        if business_purpose and business_purpose != "All":
            pf = _build_purpose_regex(business_purpose)
            if pf:
                query.update(pf)

        if search and search.strip():
            escaped = re.escape(search.strip())
            rx = {"$regex": escaped, "$options": "i"}
            query["$or"] = [
                {"listing_code": rx},
                {"crop_name": rx},
                {"crop_category": rx},
                {"variety": rx},
                {"district": rx},
                {"state": rx},
                {"supplier_type": rx},
            ]

        skip = (page - 1) * limit
        docs, total = await self.repo.find_paginated(
            query, skip=skip, limit=limit, sort_by_code=True
        )
        items = [serialize_catalog_public(d) for d in docs]
        return items, build_pagination_meta(page=page, limit=limit, total=total)

    async def get_public_filters(self, state: str | None = None) -> dict[str, Any]:
        base = {"active": True}
        states = await self.repo.distinct_values("state", base)
        district_query = dict(base)
        if state and state != "All":
            district_query["state"] = state
        districts = await self.repo.distinct_values("district", district_query)
        categories = await self.repo.distinct_values("crop_category", base)
        total_active = await self.repo.count(base)
        return {
            "states": states,
            "districts": districts,
            "crop_categories": categories,
            "total_active": total_active,
        }

    async def get_public_by_code(self, listing_code: str) -> dict[str, Any]:
        doc = await self.repo.find_by_code(listing_code, active_only=True)
        if not doc:
            raise NotFoundError("Catalog listing not found.", code="CATALOG_NOT_FOUND")
        return serialize_catalog_public(doc)

    async def list_admin(
        self,
        *,
        availability: str | None = None,
        crop_category: str | None = None,
        active: bool | None = None,
        search: str | None = None,
        page: int = 1,
        limit: int = 20,
    ) -> tuple[list[dict[str, Any]], dict[str, int]]:
        query: dict[str, Any] = {}
        if availability and availability != "All":
            query["availability"] = availability
        if crop_category and crop_category != "All":
            query["crop_category"] = crop_category
        if active is not None:
            query["active"] = active
        if search and search.strip():
            escaped = re.escape(search.strip())
            rx = {"$regex": escaped, "$options": "i"}
            query["$or"] = [
                {"listing_code": rx},
                {"crop_name": rx},
                {"variety": rx},
                {"district": rx},
                {"state": rx},
            ]

        skip = (page - 1) * limit
        docs, total = await self.repo.find_paginated(query, skip=skip, limit=limit)
        items = [serialize_catalog_admin(d) for d in docs]
        return items, build_pagination_meta(page=page, limit=limit, total=total)

    async def get_admin_by_id(self, catalog_id: str) -> dict[str, Any]:
        oid = parse_object_id(catalog_id, "catalog_id")
        doc = await self.repo.find_by_id(oid)
        if not doc:
            raise NotFoundError("Catalog listing not found.", code="CATALOG_NOT_FOUND")
        return serialize_catalog_admin(doc)

    async def create_admin(
        self, payload: CreateCatalogRequest, admin: CurrentUser
    ) -> dict[str, Any]:
        photos = [p.model_dump() for p in payload.photos]
        source_oid: ObjectId | None = None
        produce_service: ProduceListingsService | None = None

        if payload.source_produce_listing_id:
            produce_service = ProduceListingsService(self.db)
            source_doc = await produce_service.get_raw_doc_for_catalog(
                payload.source_produce_listing_id
            )
            source_oid = source_doc["_id"]
            if payload.copy_source_photos or len(photos) == 0:
                storage = get_storage_backend()
                copied: list[dict[str, str]] = []
                for idx, sp in enumerate(
                    sorted(source_doc.get("photos", []), key=lambda x: x["slot"])[:2], start=1
                ):
                    public_url = storage.copy_private_image_to_public(
                        sp["private_path"], subdir="catalog"
                    )
                    existing_meta = photos[idx - 1] if idx - 1 < len(photos) else {}
                    copied.append(
                        {
                            "url": public_url,
                            "caption": existing_meta.get("caption")
                            or f"{payload.crop_name} Sample {idx}",
                            "verification_note": existing_meta.get("verification_note")
                            or "Verified by DorReach prior to publishing.",
                        }
                    )
                if len(copied) == 2:
                    photos = copied

        if len(photos) != 2:
            raise BadRequestError(
                "Please provide exactly two sample photos for the catalog listing.",
                code="TWO_PHOTOS_REQUIRED",
            )

        now = utc_now()
        code = await self.repo.next_listing_code()
        translations_dict = {
            k: v
            for k, v in payload.translations.model_dump().items()
            if v is not None
        }

        doc: dict[str, Any] = {
            "listing_code": code,
            "source_produce_listing_id": source_oid,
            "active": payload.active,
            "availability": payload.availability,
            "readiness_status": payload.readiness_status,
            "supplier_type": payload.supplier_type,
            "crop_category": payload.crop_category,
            "crop_name": payload.crop_name.strip(),
            "variety": payload.variety.strip(),
            "business_use": payload.business_use.strip(),
            "quality_processing": payload.quality_processing,
            "moisture_percent": payload.moisture_percent.strip(),
            "broken_or_kernel_count": payload.broken_or_kernel_count.strip(),
            "bag_size": payload.bag_size.strip(),
            "total_quantity": payload.total_quantity.strip(),
            "moq": payload.moq.strip(),
            "village": payload.village.strip(),
            "mandal": payload.mandal.strip(),
            "district": payload.district.strip(),
            "state": payload.state.strip(),
            "harvest_window": payload.harvest_window.strip(),
            "photos": photos,
            "translations": translations_dict,
            "created_at": now,
            "updated_at": now,
            "created_by": admin.id,
            "updated_by": admin.id,
        }

        saved = await self.repo.insert(doc)
        if produce_service and payload.source_produce_listing_id:
            await produce_service.link_catalog_code(payload.source_produce_listing_id, code)

        return serialize_catalog_admin(saved)

    async def update_admin(
        self, catalog_id: str, payload: UpdateCatalogRequest, admin: CurrentUser
    ) -> dict[str, Any]:
        oid = parse_object_id(catalog_id, "catalog_id")
        existing = await self.repo.find_by_id(oid)
        if not existing:
            raise NotFoundError("Catalog listing not found.", code="CATALOG_NOT_FOUND")

        data = payload.model_dump(exclude_unset=True)
        set_fields: dict[str, Any] = {"updated_at": utc_now(), "updated_by": admin.id}
        for key, value in data.items():
            if key == "photos" and value is not None:
                if len(value) != 2:
                    raise BadRequestError(
                        "Catalog listing must have exactly two sample photos.",
                        code="TWO_PHOTOS_REQUIRED",
                    )
                set_fields["photos"] = value
            elif key == "translations" and value is not None:
                merged = dict(existing.get("translations", {}))
                for lang_k, lang_v in value.items():
                    if lang_v is not None:
                        merged[lang_k] = lang_v
                set_fields["translations"] = merged
            elif isinstance(value, str):
                set_fields[key] = value.strip()
            else:
                set_fields[key] = value

        updated = await self.repo.update_by_id(oid, set_fields)
        assert updated is not None
        return serialize_catalog_admin(updated)

    async def delete_admin(self, catalog_id: str) -> None:
        oid = parse_object_id(catalog_id, "catalog_id")
        deleted = await self.repo.delete_by_id(oid)
        if not deleted:
            raise NotFoundError("Catalog listing not found.", code="CATALOG_NOT_FOUND")
