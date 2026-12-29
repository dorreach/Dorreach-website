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
from app.modules.contact.models import (
    ALLOWED_TRANSITIONS,
    CONTACT_CATEGORIES,
    LeadStatus,
    serialize_contact_admin,
    serialize_contact_public_receipt,
)
from app.modules.contact.repository import ContactRepository
from app.modules.contact.schemas import (
    CreateContactMessageRequest,
    UpdateContactAdminRequest,
)
from app.shared.object_id import parse_object_id
from app.shared.pagination import build_pagination_meta
from app.shared.rate_limit import SlidingWindowRateLimiter

_contact_limiter: SlidingWindowRateLimiter | None = None


def get_contact_rate_limiter() -> SlidingWindowRateLimiter:
    global _contact_limiter
    if _contact_limiter is None:
        settings = get_settings()
        _contact_limiter = SlidingWindowRateLimiter(
            max_attempts=settings.lead_rate_limit_max_attempts,
            window_seconds=settings.lead_rate_limit_window_seconds,
        )
    return _contact_limiter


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


class ContactService:
    """Business rules for website contact form submissions."""

    def __init__(self, db: AsyncDatabase) -> None:
        self.repo = ContactRepository(db)

    async def submit_message(
        self,
        payload: CreateContactMessageRequest,
        *,
        ip_address: str | None,
        current_user: CurrentUser | None,
        idempotency_key: str | None = None,
    ) -> dict[str, Any]:
        # Honeypot trap: silently accept without saving spam
        if payload.website and payload.website.strip():
            now = utc_now()
            return {
                "reference_number": f"DR-CNT-{now.year}-0000",
                "category": payload.category,
                "name": payload.name,
                "created_at": now.isoformat(),
            }

        cleaned_key = idempotency_key.strip() if idempotency_key else None
        if cleaned_key:
            existing = await self.repo.find_by_idempotency_key(cleaned_key)
            if existing:
                return serialize_contact_public_receipt(existing)

        limiter = get_contact_rate_limiter()
        rate_key = f"contact:{ip_address or 'unknown'}"
        allowed, retry_after = await limiter.check(rate_key)
        if not allowed:
            raise TooManyRequestsError(
                f"Too many messages sent. Please wait {retry_after} seconds and try again.",
                retry_after_seconds=retry_after,
            )

        now = utc_now()
        ref = await self.repo.next_reference_number(now.year)

        doc: dict[str, Any] = {
            "reference_number": ref,
            "idempotency_key": cleaned_key,
            "user_id": ObjectId(current_user.id) if current_user else None,
            "user_name": current_user.name if current_user else None,
            "category": payload.category,
            "name": payload.name,
            "phone": payload.phone,
            "email": payload.email,
            "city": (payload.city or "").strip(),
            "message": payload.message,
            "status": LeadStatus.NEW.value,
            "follow_up_date": None,
            "internal_notes": [],
            "status_history": [
                {
                    "status": LeadStatus.NEW.value,
                    "actor_id": current_user.id if current_user else None,
                    "actor_name": current_user.name if current_user else payload.name,
                    "actor_role": current_user.role if current_user else "visitor",
                    "note": f"Submitted under {payload.category}.",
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
                    return serialize_contact_public_receipt(existing)
            raise

        await limiter.record_failure(rate_key)
        return serialize_contact_public_receipt(saved)

    async def count_new(self, category: str | None = None) -> int:
        query: dict[str, Any] = {"status": LeadStatus.NEW.value}
        if category:
            query["category"] = category
        return await self.repo.count(query)

    def _build_admin_query(
        self,
        *,
        category: str | None = None,
        status: str | None = None,
        search: str | None = None,
        date_from: str | None = None,
        date_to: str | None = None,
    ) -> dict[str, Any]:
        query: dict[str, Any] = {}
        if category and category in CONTACT_CATEGORIES:
            query["category"] = category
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
                {"name": rx},
                {"phone": rx},
                {"email": rx},
                {"city": rx},
                {"message": rx},
            ]
        return query

    async def list_admin(
        self,
        *,
        category: str | None = None,
        status: str | None = None,
        search: str | None = None,
        date_from: str | None = None,
        date_to: str | None = None,
        page: int = 1,
        limit: int = 20,
    ) -> tuple[list[dict[str, Any]], dict[str, int]]:
        query = self._build_admin_query(
            category=category,
            status=status,
            search=search,
            date_from=date_from,
            date_to=date_to,
        )
        skip = (page - 1) * limit
        docs, total = await self.repo.find_paginated(query, skip=skip, limit=limit)
        items = [serialize_contact_admin(d) for d in docs]
        return items, build_pagination_meta(page=page, limit=limit, total=total)

    async def export_admin_csv_data(
        self,
        *,
        category: str | None = None,
        status: str | None = None,
        search: str | None = None,
        date_from: str | None = None,
        date_to: str | None = None,
    ) -> tuple[str, list[str], list[list[Any]]]:
        query = self._build_admin_query(
            category=category,
            status=status,
            search=search,
            date_from=date_from,
            date_to=date_to,
        )
        docs = await self.repo.find_all(query, limit=5000)
        headers = [
            "Reference",
            "Category",
            "Name",
            "Phone",
            "Email",
            "City",
            "Message",
            "Status",
            "Follow-up Date",
            "Submitted By User",
            "Created At",
        ]
        rows: list[list[Any]] = []
        for raw in docs:
            item = serialize_contact_admin(raw)
            rows.append(
                [
                    item["reference_number"],
                    item["category"],
                    item["name"],
                    item["phone"],
                    item["email"] or "",
                    item["city"],
                    item["message"],
                    item["status"],
                    item["follow_up_date"] or "",
                    item["user_name"] or "Visitor",
                    item["created_at"] or "",
                ]
            )
        return "dorreach-contact-messages.csv", headers, rows

    async def get_admin_detail(self, message_id: str) -> dict[str, Any]:
        oid = parse_object_id(message_id, "message_id")
        doc = await self.repo.find_by_id(oid)
        if not doc:
            raise NotFoundError("Contact message not found.", code="CONTACT_NOT_FOUND")
        return serialize_contact_admin(doc)

    async def update_admin(
        self,
        message_id: str,
        payload: UpdateContactAdminRequest,
        admin: CurrentUser,
    ) -> dict[str, Any]:
        oid = parse_object_id(message_id, "message_id")
        doc = await self.repo.find_by_id(oid)
        if not doc:
            raise NotFoundError("Contact message not found.", code="CONTACT_NOT_FOUND")

        now = utc_now()
        set_fields: dict[str, Any] = {"updated_at": now}
        push_fields: dict[str, Any] = {}

        data = payload.model_dump(exclude_unset=True)
        if "follow_up_date" in data:
            set_fields["follow_up_date"] = data["follow_up_date"]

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
        return serialize_contact_admin(updated)
