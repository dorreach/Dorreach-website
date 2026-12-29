import re
import secrets
from datetime import datetime, time, timedelta, timezone
from pathlib import Path
from typing import Any

from bson import ObjectId
from fastapi import UploadFile
from pymongo.asynchronous.database import AsyncDatabase
from pymongo.errors import DuplicateKeyError

from app.core.config import get_settings
from app.core.dependencies import CurrentUser
from app.core.exceptions import BadRequestError, NotFoundError, TooManyRequestsError
from app.core.security import utc_now
from app.modules.produce_listings.models import (
    ALLOWED_TRANSITIONS,
    ProduceStatus,
    serialize_produce_admin,
    serialize_produce_public_receipt,
)
from app.modules.produce_listings.repository import ProduceListingsRepository
from app.modules.produce_listings.schemas import (
    CreateProduceListingRequest,
    UpdateProduceAdminRequest,
)
from app.shared.object_id import parse_object_id
from app.shared.pagination import build_pagination_meta
from app.shared.rate_limit import SlidingWindowRateLimiter
from app.shared.storage import get_storage_backend

_submit_limiter: SlidingWindowRateLimiter | None = None
_upload_limiter: SlidingWindowRateLimiter | None = None


def get_produce_submit_limiter() -> SlidingWindowRateLimiter:
    global _submit_limiter
    if _submit_limiter is None:
        settings = get_settings()
        _submit_limiter = SlidingWindowRateLimiter(
            max_attempts=settings.lead_rate_limit_max_attempts,
            window_seconds=settings.lead_rate_limit_window_seconds,
        )
    return _submit_limiter


def get_produce_upload_limiter() -> SlidingWindowRateLimiter:
    global _upload_limiter
    if _upload_limiter is None:
        settings = get_settings()
        _upload_limiter = SlidingWindowRateLimiter(
            max_attempts=settings.produce_photo_rate_limit_max_attempts,
            window_seconds=settings.lead_rate_limit_window_seconds,
        )
    return _upload_limiter


def _parse_date_bound(raw: str | None, *, end_of_day: bool = False) -> datetime | None:
    if not raw or not raw.strip():
        return None
    try:
        d = datetime.strptime(raw.strip(), "%Y-%m-%d").date()
    except ValueError as exc:
        raise BadRequestError("Dates must be in YYYY-MM-DD format.", code="INVALID_DATE") from exc
    ist = timezone(timedelta(hours=5, minutes=30))
    dt_ist = datetime.combine(d, time.max if end_of_day else time.min, tzinfo=ist)
    return dt_ist.astimezone(timezone.utc)


class ProduceListingsService:
    """Business rules for 6-step producer submissions and private verification photos."""

    def __init__(self, db: AsyncDatabase) -> None:
        self.repo = ProduceListingsRepository(db)

    async def upload_private_photo(
        self, file: UploadFile, *, ip_address: str | None
    ) -> dict[str, Any]:
        limiter = get_produce_upload_limiter()
        rate_key = f"produce_photo:{ip_address or 'unknown'}"
        allowed, retry_after = await limiter.check(rate_key)
        if not allowed:
            raise TooManyRequestsError(
                f"Too many photo uploads. Please wait {retry_after} seconds and try again.",
                retry_after_seconds=retry_after,
            )

        storage = get_storage_backend()
        saved = await storage.save_private_image(file, subdir="produce_listings")
        file_id = secrets.token_hex(12)
        await self.repo.insert_photo_upload(
            {
                "file_id": file_id,
                "filename": saved.filename,
                "mime_type": saved.mime_type,
                "size_bytes": saved.size_bytes,
                "private_path": saved.relative_path,
                "linked": False,
                "listing_id": None,
                "uploaded_at": utc_now(),
            }
        )
        await limiter.record_failure(rate_key)
        return {
            "file_id": file_id,
            "mime_type": saved.mime_type,
            "size_bytes": saved.size_bytes,
        }

    async def submit_listing(
        self,
        payload: CreateProduceListingRequest,
        *,
        ip_address: str | None,
        current_user: CurrentUser | None,
        idempotency_key: str | None = None,
    ) -> dict[str, Any]:
        # Honeypot trap: silently accept without saving spam
        if payload.website and payload.website.strip():
            now = utc_now()
            return {
                "reference_number": f"DR-SUP-{now.year}-0000",
                "supplier_name": payload.supplier_name,
                "supplier_type": payload.supplier_type,
                "crop": payload.crop,
                "variety": payload.variety,
                "quantity": payload.quantity,
                "moq": payload.moq,
                "moisture": payload.moisture,
                "processing_details": payload.processing_details or "",
                "village": payload.village or "",
                "mandal": payload.mandal or "",
                "district": payload.district,
                "state": payload.state,
                "status": ProduceStatus.SUBMITTED.value,
                "created_at": now.isoformat(),
            }

        cleaned_key = idempotency_key.strip() if idempotency_key else None
        if cleaned_key:
            existing = await self.repo.find_by_idempotency_key(cleaned_key)
            if existing:
                return serialize_produce_public_receipt(existing)

        if payload.photo_1_id == payload.photo_2_id:
            raise BadRequestError(
                "Please upload two distinct sample photos.", code="DUPLICATE_PHOTO"
            )

        photo_1 = await self.repo.find_unlinked_photo(payload.photo_1_id)
        photo_2 = await self.repo.find_unlinked_photo(payload.photo_2_id)
        if not photo_1 or not photo_2:
            raise BadRequestError(
                "Both sample photos must be uploaded before submitting.",
                code="INVALID_PHOTO_REFERENCE",
            )

        limiter = get_produce_submit_limiter()
        rate_key = f"produce_submit:{ip_address or 'unknown'}"
        allowed, retry_after = await limiter.check(rate_key)
        if not allowed:
            raise TooManyRequestsError(
                f"Too many submissions. Please wait {retry_after} seconds and try again.",
                retry_after_seconds=retry_after,
            )

        now = utc_now()
        ref = await self.repo.next_reference_number(now.year)

        doc: dict[str, Any] = {
            "reference_number": ref,
            "idempotency_key": cleaned_key,
            "user_id": ObjectId(current_user.id) if current_user else None,
            "user_name": current_user.name if current_user else None,
            "supplier_type": payload.supplier_type,
            "supplier_name": payload.supplier_name,
            "contact_person": (payload.contact_person or "").strip(),
            "phone": payload.phone,
            "state": payload.state,
            "district": payload.district,
            "mandal": (payload.mandal or "").strip(),
            "village": (payload.village or "").strip(),
            "crop": payload.crop,
            "variety": payload.variety,
            "stock_status": payload.stock_status,
            "availability_date": payload.availability_date or "",
            "quantity": payload.quantity,
            "bag_size": (payload.bag_size or "").strip(),
            "moq": payload.moq,
            "moisture": payload.moisture,
            "broken_or_kernel": (payload.broken_or_kernel or "").strip(),
            "processing_details": (payload.processing_details or "").strip(),
            "photos": [
                {
                    "slot": 1,
                    "file_id": photo_1["file_id"],
                    "filename": photo_1["filename"],
                    "mime_type": photo_1["mime_type"],
                    "size_bytes": photo_1["size_bytes"],
                    "private_path": photo_1["private_path"],
                },
                {
                    "slot": 2,
                    "file_id": photo_2["file_id"],
                    "filename": photo_2["filename"],
                    "mime_type": photo_2["mime_type"],
                    "size_bytes": photo_2["size_bytes"],
                    "private_path": photo_2["private_path"],
                },
            ],
            "status": ProduceStatus.SUBMITTED.value,
            "rejection_reason": None,
            "linked_catalog_code": None,
            "follow_up_date": None,
            "internal_notes": [],
            "status_history": [
                {
                    "status": ProduceStatus.SUBMITTED.value,
                    "actor_id": current_user.id if current_user else None,
                    "actor_name": current_user.name if current_user else payload.supplier_name,
                    "actor_role": current_user.role if current_user else "visitor",
                    "note": "Submitted via List Your Produce onboarding form.",
                    "timestamp": now,
                }
            ],
            "created_at": now,
            "updated_at": now,
        }

        try:
            saved = await self.repo.insert(doc)
        except DuplicateKeyError:
            if cleaned_key:
                existing = await self.repo.find_by_idempotency_key(cleaned_key)
                if existing:
                    return serialize_produce_public_receipt(existing)
            raise

        await self.repo.mark_photos_linked(
            [payload.photo_1_id, payload.photo_2_id], saved["_id"]
        )
        await limiter.record_failure(rate_key)
        return serialize_produce_public_receipt(saved)

    async def count_new(self) -> int:
        return await self.repo.count({"status": ProduceStatus.SUBMITTED.value})

    def _build_admin_query(
        self,
        *,
        status: str | None = None,
        supplier_type: str | None = None,
        search: str | None = None,
        date_from: str | None = None,
        date_to: str | None = None,
    ) -> dict[str, Any]:
        query: dict[str, Any] = {}
        if status and status.upper() in ProduceStatus._value2member_map_:
            query["status"] = status.upper()
        if supplier_type and supplier_type.strip():
            query["supplier_type"] = supplier_type.strip()

        created_filter: dict[str, datetime] = {}
        start_dt = _parse_date_bound(date_from, end_of_day=False)
        end_dt = _parse_date_bound(date_to, end_of_day=True)
        if start_dt:
            created_filter["$gte"] = start_dt
        if end_dt:
            created_filter["$lte"] = end_dt
        if created_filter:
            query["created_at"] = created_filter

        if search and search.strip():
            escaped = re.escape(search.strip())
            rx = {"$regex": escaped, "$options": "i"}
            query["$or"] = [
                {"reference_number": rx},
                {"supplier_name": rx},
                {"phone": rx},
                {"crop": rx},
                {"variety": rx},
                {"district": rx},
                {"state": rx},
            ]
        return query

    async def list_admin(
        self,
        *,
        status: str | None = None,
        supplier_type: str | None = None,
        search: str | None = None,
        date_from: str | None = None,
        date_to: str | None = None,
        page: int = 1,
        limit: int = 20,
    ) -> tuple[list[dict[str, Any]], dict[str, int]]:
        query = self._build_admin_query(
            status=status,
            supplier_type=supplier_type,
            search=search,
            date_from=date_from,
            date_to=date_to,
        )
        skip = (page - 1) * limit
        docs, total = await self.repo.find_paginated(query, skip=skip, limit=limit)
        items = [serialize_produce_admin(d) for d in docs]
        return items, build_pagination_meta(page=page, limit=limit, total=total)

    async def export_admin_csv_data(
        self,
        *,
        status: str | None = None,
        supplier_type: str | None = None,
        search: str | None = None,
        date_from: str | None = None,
        date_to: str | None = None,
    ) -> tuple[str, list[str], list[list[Any]]]:
        query = self._build_admin_query(
            status=status,
            supplier_type=supplier_type,
            search=search,
            date_from=date_from,
            date_to=date_to,
        )
        docs = await self.repo.find_all(query, limit=5000)
        headers = [
            "Reference",
            "Supplier Type",
            "Supplier Name",
            "Contact Person",
            "Phone",
            "State",
            "District",
            "Mandal",
            "Village",
            "Crop",
            "Variety",
            "Stock Status",
            "Availability Date",
            "Quantity",
            "Bag Size",
            "MOQ",
            "Moisture",
            "Broken / Kernel",
            "Processing Details",
            "Status",
            "Rejection Reason",
            "Linked Catalog Code",
            "Follow-up Date",
            "Submitted By User",
            "Created At",
        ]
        rows: list[list[Any]] = []
        for raw in docs:
            item = serialize_produce_admin(raw)
            rows.append(
                [
                    item["reference_number"],
                    item["supplier_type"],
                    item["supplier_name"],
                    item["contact_person"],
                    item["phone"],
                    item["state"],
                    item["district"],
                    item["mandal"],
                    item["village"],
                    item["crop"],
                    item["variety"],
                    item["stock_status"],
                    item["availability_date"],
                    item["quantity"],
                    item["bag_size"],
                    item["moq"],
                    item["moisture"],
                    item["broken_or_kernel"],
                    item["processing_details"],
                    item["status"],
                    item["rejection_reason"] or "",
                    item["linked_catalog_code"] or "",
                    item["follow_up_date"] or "",
                    item["user_name"] or "Visitor",
                    item["created_at"] or "",
                ]
            )
        return "dorreach-produce-listings.csv", headers, rows

    async def get_admin_detail(self, listing_id: str) -> dict[str, Any]:
        oid = parse_object_id(listing_id, "listing_id")
        doc = await self.repo.find_by_id(oid)
        if not doc:
            raise NotFoundError("Produce listing not found.", code="PRODUCE_LISTING_NOT_FOUND")
        return serialize_produce_admin(doc)

    async def get_private_photo_file(self, listing_id: str, slot: int) -> tuple[Path, str]:
        if slot not in (1, 2):
            raise BadRequestError("Photo slot must be 1 or 2.", code="INVALID_SLOT")
        oid = parse_object_id(listing_id, "listing_id")
        doc = await self.repo.find_by_id(oid)
        if not doc:
            raise NotFoundError("Produce listing not found.", code="PRODUCE_LISTING_NOT_FOUND")
        photo = next((p for p in doc.get("photos", []) if p["slot"] == slot), None)
        if not photo:
            raise NotFoundError("Sample photo not found.", code="PHOTO_NOT_FOUND")
        storage = get_storage_backend()
        file_path = storage.resolve_private_path(photo["private_path"])
        if not file_path.is_file():
            raise NotFoundError("Photo file missing from storage.", code="PHOTO_FILE_MISSING")
        return file_path, photo["mime_type"]

    async def get_raw_doc_for_catalog(self, listing_id: str) -> dict[str, Any]:
        """Service-level helper for CatalogService (never exposes raw repo cross-module)."""
        oid = parse_object_id(listing_id, "source_produce_listing_id")
        doc = await self.repo.find_by_id(oid)
        if not doc:
            raise NotFoundError("Source produce listing not found.", code="PRODUCE_LISTING_NOT_FOUND")
        if doc["status"] != ProduceStatus.APPROVED.value:
            raise BadRequestError(
                "Only APPROVED produce listings can be copied into the Live Catalog.",
                code="LISTING_NOT_APPROVED",
            )
        return doc

    async def link_catalog_code(self, listing_id: str, catalog_code: str) -> None:
        oid = parse_object_id(listing_id, "source_produce_listing_id")
        await self.repo.update_by_id(
            oid,
            set_fields={"linked_catalog_code": catalog_code, "updated_at": utc_now()},
        )

    async def update_admin(
        self,
        listing_id: str,
        payload: UpdateProduceAdminRequest,
        admin: CurrentUser,
    ) -> dict[str, Any]:
        oid = parse_object_id(listing_id, "listing_id")
        doc = await self.repo.find_by_id(oid)
        if not doc:
            raise NotFoundError("Produce listing not found.", code="PRODUCE_LISTING_NOT_FOUND")

        now = utc_now()
        set_fields: dict[str, Any] = {"updated_at": now}
        push_fields: dict[str, Any] = {}

        data = payload.model_dump(exclude_unset=True)
        if "follow_up_date" in data:
            set_fields["follow_up_date"] = data["follow_up_date"]

        if payload.status is not None and payload.status.value != doc["status"]:
            current_status = ProduceStatus(doc["status"])
            allowed = ALLOWED_TRANSITIONS.get(current_status, set())
            if payload.status not in allowed:
                raise BadRequestError(
                    f"Cannot change status from {current_status.value} to {payload.status.value}.",
                    code="INVALID_STATUS_TRANSITION",
                )
            reason = (payload.rejection_reason or "").strip()
            if payload.status == ProduceStatus.REJECTED and not reason:
                raise BadRequestError(
                    "A rejection reason is required when rejecting a produce listing.",
                    code="REJECTION_REASON_REQUIRED",
                )
            set_fields["status"] = payload.status.value
            if payload.status == ProduceStatus.REJECTED:
                set_fields["rejection_reason"] = reason
            history_note = (
                reason
                if payload.status == ProduceStatus.REJECTED
                else ((payload.status_note or "").strip() or None)
            )
            push_fields["status_history"] = {
                "status": payload.status.value,
                "actor_id": admin.id,
                "actor_name": admin.name,
                "actor_role": admin.role,
                "note": history_note,
                "timestamp": now,
            }

        if payload.internal_note and payload.internal_note.strip():
            push_fields["internal_notes"] = {
                "note": payload.internal_note.strip(),
                "author_id": admin.id,
                "author_name": admin.name,
                "timestamp": now,
            }

        updated = await self.repo.update_by_id(
            oid,
            set_fields=set_fields,
            push_fields=push_fields or None,
        )
        assert updated is not None
        return serialize_produce_admin(updated)
