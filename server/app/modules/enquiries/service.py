import re
from datetime import datetime, time, timedelta, timezone
from typing import Any

from bson import ObjectId
from pymongo.asynchronous.database import AsyncDatabase
from pymongo.errors import DuplicateKeyError

from app.core.config import get_settings
from app.core.dependencies import CurrentUser
from app.core.exceptions import BadRequestError, NotFoundError, TooManyRequestsError
from app.core.security import utc_now
from app.modules.enquiries.models import (
    ALLOWED_TRANSITIONS,
    EnquirySource,
    LeadStatus,
    serialize_enquiry_admin,
    serialize_enquiry_public_receipt,
)
from app.modules.enquiries.repository import EnquiriesRepository
from app.modules.enquiries.schemas import CreateEnquiryRequest, UpdateEnquiryAdminRequest
from app.shared.object_id import parse_object_id
from app.shared.pagination import build_pagination_meta
from app.shared.rate_limit import SlidingWindowRateLimiter

_enquiry_limiter: SlidingWindowRateLimiter | None = None


def get_enquiry_rate_limiter() -> SlidingWindowRateLimiter:
    global _enquiry_limiter
    if _enquiry_limiter is None:
        settings = get_settings()
        _enquiry_limiter = SlidingWindowRateLimiter(
            max_attempts=settings.lead_rate_limit_max_attempts,
            window_seconds=settings.lead_rate_limit_window_seconds,
        )
    return _enquiry_limiter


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


class EnquiriesService:
    """Business rules for catalog and direct buyer enquiries."""

    def __init__(self, db: AsyncDatabase) -> None:
        self.repo = EnquiriesRepository(db)

    async def submit_enquiry(
        self,
        payload: CreateEnquiryRequest,
        *,
        ip_address: str | None,
        current_user: CurrentUser | None,
        idempotency_key: str | None = None,
    ) -> dict[str, Any]:
        # Honeypot trap: silently accept without writing spam to MongoDB
        if payload.website and payload.website.strip():
            now = utc_now()
            return {
                "reference_number": f"DR-BUY-{now.year}-0000",
                "source": EnquirySource.CATALOG.value if payload.listing_code else EnquirySource.DIRECT.value,
                "listing_code": payload.listing_code,
                "business_name": payload.business_name,
                "required_products": payload.required_products,
                "required_quantity": payload.required_quantity,
                "delivery_timeline": payload.delivery_timeline,
                "delivery_city": payload.delivery_city,
                "pin_code": payload.pin_code,
                "created_at": now.isoformat(),
            }

        cleaned_key = idempotency_key.strip() if idempotency_key else None
        if cleaned_key:
            existing = await self.repo.find_by_idempotency_key(cleaned_key)
            if existing:
                return serialize_enquiry_public_receipt(existing)

        limiter = get_enquiry_rate_limiter()
        rate_key = f"enquiries:{ip_address or 'unknown'}"
        allowed, retry_after = await limiter.check(rate_key)
        if not allowed:
            raise TooManyRequestsError(
                f"Too many enquiry submissions. Please wait {retry_after} seconds and try again.",
                retry_after_seconds=retry_after,
            )

        now = utc_now()
        source = EnquirySource.CATALOG.value if payload.listing_code else EnquirySource.DIRECT.value
        ref = await self.repo.next_reference_number(now.year)

        doc: dict[str, Any] = {
            "reference_number": ref,
            "idempotency_key": cleaned_key,
            "source": source,
            "listing_code": payload.listing_code if source == EnquirySource.CATALOG.value else None,
            "user_id": ObjectId(current_user.id) if current_user else None,
            "user_name": current_user.name if current_user else None,
            "buyer_name": payload.buyer_name,
            "business_name": payload.business_name,
            "buyer_type": payload.buyer_type,
            "phone": payload.phone,
            "delivery_city": payload.delivery_city,
            "pin_code": payload.pin_code,
            "required_products": payload.required_products,
            "required_quantity": payload.required_quantity,
            "delivery_timeline": payload.delivery_timeline,
            "additional_requirements": (payload.additional_requirements or "").strip(),
            "status": LeadStatus.NEW.value,
            "follow_up_date": None,
            "internal_notes": [],
            "status_history": [
                {
                    "status": LeadStatus.NEW.value,
                    "actor_id": current_user.id if current_user else None,
                    "actor_name": current_user.name if current_user else payload.buyer_name,
                    "actor_role": current_user.role if current_user else "visitor",
                    "note": (
                        f"Submitted via live catalog ({payload.listing_code})."
                        if source == EnquirySource.CATALOG.value
                        else "Submitted via direct buyer inquiry form."
                    ),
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
                    return serialize_enquiry_public_receipt(existing)
            raise

        await limiter.record_failure(rate_key)
        return serialize_enquiry_public_receipt(saved)

    async def count_new(self, source: str | None = None) -> int:
        query: dict[str, Any] = {"status": LeadStatus.NEW.value}
        if source:
            query["source"] = source
        return await self.repo.count(query)

    def _build_admin_query(
        self,
        *,
        source: str | None = None,
        status: str | None = None,
        search: str | None = None,
        date_from: str | None = None,
        date_to: str | None = None,
    ) -> dict[str, Any]:
        query: dict[str, Any] = {}
        if source in (EnquirySource.CATALOG.value, EnquirySource.DIRECT.value):
            query["source"] = source
        if status and status.upper() in LeadStatus._value2member_map_:
            query["status"] = status.upper()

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
                {"buyer_name": rx},
                {"business_name": rx},
                {"phone": rx},
                {"delivery_city": rx},
                {"required_products": rx},
                {"listing_code": rx},
            ]
        return query

    async def list_admin(
        self,
        *,
        source: str | None = None,
        status: str | None = None,
        search: str | None = None,
        date_from: str | None = None,
        date_to: str | None = None,
        page: int = 1,
        limit: int = 20,
    ) -> tuple[list[dict[str, Any]], dict[str, int]]:
        query = self._build_admin_query(
            source=source,
            status=status,
            search=search,
            date_from=date_from,
            date_to=date_to,
        )
        skip = (page - 1) * limit
        docs, total = await self.repo.find_paginated(query, skip=skip, limit=limit)
        items = [serialize_enquiry_admin(d) for d in docs]
        return items, build_pagination_meta(page=page, limit=limit, total=total)

    async def export_admin_csv_data(
        self,
        *,
        source: str | None = None,
        status: str | None = None,
        search: str | None = None,
        date_from: str | None = None,
        date_to: str | None = None,
    ) -> tuple[str, list[str], list[list[Any]]]:
        query = self._build_admin_query(
            source=source,
            status=status,
            search=search,
            date_from=date_from,
            date_to=date_to,
        )
        docs = await self.repo.find_all(query, limit=5000)
        headers = [
            "Reference",
            "Source",
            "Listing Code",
            "Buyer Name",
            "Business Name",
            "Buyer Type",
            "Phone",
            "Delivery City",
            "PIN Code",
            "Required Products",
            "Required Quantity",
            "Delivery Timeline",
            "Additional Requirements",
            "Status",
            "Follow-up Date",
            "Submitted By User",
            "Created At",
        ]
        rows: list[list[Any]] = []
        for raw in docs:
            item = serialize_enquiry_admin(raw)
            rows.append(
                [
                    item["reference_number"],
                    item["source"],
                    item["listing_code"] or "",
                    item["buyer_name"],
                    item["business_name"],
                    item["buyer_type"],
                    item["phone"],
                    item["delivery_city"],
                    item["pin_code"],
                    item["required_products"],
                    item["required_quantity"],
                    item["delivery_timeline"],
                    item["additional_requirements"],
                    item["status"],
                    item["follow_up_date"] or "",
                    item["user_name"] or "Visitor",
                    item["created_at"] or "",
                ]
            )
        prefix = "catalog-enquiries" if source == EnquirySource.CATALOG.value else (
            "buyer-enquiries" if source == EnquirySource.DIRECT.value else "all-enquiries"
        )
        return f"dorreach-{prefix}.csv", headers, rows

    async def get_admin_detail(self, enquiry_id: str) -> dict[str, Any]:
        oid = parse_object_id(enquiry_id, "enquiry_id")
        doc = await self.repo.find_by_id(oid)
        if not doc:
            raise NotFoundError("Enquiry not found.", code="ENQUIRY_NOT_FOUND")
        return serialize_enquiry_admin(doc)

    async def update_admin(
        self,
        enquiry_id: str,
        payload: UpdateEnquiryAdminRequest,
        admin: CurrentUser,
    ) -> dict[str, Any]:
        oid = parse_object_id(enquiry_id, "enquiry_id")
        doc = await self.repo.find_by_id(oid)
        if not doc:
            raise NotFoundError("Enquiry not found.", code="ENQUIRY_NOT_FOUND")

        now = utc_now()
        set_fields: dict[str, Any] = {"updated_at": now}
        push_fields: dict[str, Any] = {}

        if payload.follow_up_date is not None:
            set_fields["follow_up_date"] = payload.follow_up_date

        data = payload.model_dump(exclude_unset=True)
        if "follow_up_date" in data and data["follow_up_date"] is None:
            set_fields["follow_up_date"] = None

        if payload.status is not None and payload.status.value != doc["status"]:
            current_status = LeadStatus(doc["status"])
            allowed = ALLOWED_TRANSITIONS.get(current_status, set())
            if payload.status not in allowed:
                raise BadRequestError(
                    f"Cannot change status from {current_status.value} to {payload.status.value}.",
                    code="INVALID_STATUS_TRANSITION",
                )
            set_fields["status"] = payload.status.value
            push_fields["status_history"] = {
                "status": payload.status.value,
                "actor_id": admin.id,
                "actor_name": admin.name,
                "actor_role": admin.role,
                "note": (payload.status_note or "").strip() or None,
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
        return serialize_enquiry_admin(updated)
