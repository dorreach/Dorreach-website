import re
from datetime import datetime, timezone
from typing import Any

from fastapi import UploadFile
from pymongo.asynchronous.database import AsyncDatabase
from pymongo.errors import DuplicateKeyError

from app.core.dependencies import CurrentUser
from app.core.exceptions import ConflictError, NotFoundError
from app.core.security import utc_now
from app.modules.blog.models import (
    BlogStatus,
    serialize_blog_admin,
    serialize_blog_public,
)
from app.modules.blog.repository import BlogRepository
from app.modules.blog.schemas import CreateBlogPostRequest, UpdateBlogPostRequest
from app.shared.html_sanitizer import sanitize_html
from app.shared.object_id import parse_object_id
from app.shared.pagination import build_pagination_meta
from app.shared.storage import get_storage_backend
from app.shared.validators import slugify


def _parse_publish_date(raw: str | None) -> datetime | None:
    if not raw or not raw.strip():
        return None
    cleaned = raw.strip()
    try:
        dt = datetime.fromisoformat(cleaned.replace("Z", "+00:00"))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(timezone.utc)
    except ValueError:
        try:
            d = datetime.strptime(cleaned, "%Y-%m-%d")
            return d.replace(tzinfo=timezone.utc)
        except ValueError:
            return None


def _clean_tags(raw: list[str] | None) -> list[str]:
    if not raw:
        return []
    seen: set[str] = set()
    out: list[str] = []
    for item in raw:
        cleaned = item.strip()
        if cleaned and cleaned.lower() not in seen:
            seen.add(cleaned.lower())
            out.append(cleaned)
    return out[:20]


class BlogService:
    """Business rules for Blog CMS and published storefront articles."""

    def __init__(self, db: AsyncDatabase) -> None:
        self.repo = BlogRepository(db)

    async def upload_cover_image(self, file: UploadFile) -> str:
        storage = get_storage_backend()
        return await storage.save_image(file, subdir="blog")

    async def list_public(
        self,
        *,
        category: str | None = None,
        tag: str | None = None,
        search: str | None = None,
        page: int = 1,
        limit: int = 20,
    ) -> tuple[list[dict[str, Any]], dict[str, int]]:
        query: dict[str, Any] = {"status": BlogStatus.PUBLISHED.value}
        if category and category != "All":
            query["category"] = category
        if tag and tag.strip():
            query["tags"] = {"$regex": f"^{re.escape(tag.strip())}$", "$options": "i"}
        if search and search.strip():
            escaped = re.escape(search.strip())
            rx = {"$regex": escaped, "$options": "i"}
            query["$or"] = [
                {"title": rx},
                {"summary": rx},
                {"category": rx},
                {"tags": rx},
            ]

        skip = (page - 1) * limit
        docs, total = await self.repo.find_paginated(query, skip=skip, limit=limit)
        items = [serialize_blog_public(d) for d in docs]
        return items, build_pagination_meta(page=page, limit=limit, total=total)

    async def get_public_categories(self) -> list[dict[str, Any]]:
        return await self.repo.aggregate_published_categories()

    async def get_public_by_slug(self, slug: str) -> dict[str, Any]:
        doc = await self.repo.find_by_slug(slug.strip().lower(), published_only=True)
        if not doc:
            raise NotFoundError("Article not found.", code="BLOG_POST_NOT_FOUND")
        related_docs = await self.repo.find_related_published(
            category=doc["category"], exclude_id=doc["_id"], limit=3
        )
        out = serialize_blog_public(doc)
        out["related"] = [serialize_blog_public(r) for r in related_docs]
        return out

    async def list_admin(
        self,
        *,
        category: str | None = None,
        status: str | None = None,
        search: str | None = None,
        page: int = 1,
        limit: int = 20,
    ) -> tuple[list[dict[str, Any]], dict[str, int]]:
        query: dict[str, Any] = {}
        if category and category != "All":
            query["category"] = category
        if status and status in (BlogStatus.DRAFT.value, BlogStatus.PUBLISHED.value):
            query["status"] = status
        if search and search.strip():
            escaped = re.escape(search.strip())
            rx = {"$regex": escaped, "$options": "i"}
            query["$or"] = [
                {"title": rx},
                {"slug": rx},
                {"summary": rx},
                {"tags": rx},
            ]

        skip = (page - 1) * limit
        docs, total = await self.repo.find_paginated(query, skip=skip, limit=limit)
        items = [serialize_blog_admin(d) for d in docs]
        return items, build_pagination_meta(page=page, limit=limit, total=total)

    async def get_admin_by_id(self, post_id: str) -> dict[str, Any]:
        oid = parse_object_id(post_id, "post_id")
        doc = await self.repo.find_by_id(oid)
        if not doc:
            raise NotFoundError("Blog post not found.", code="BLOG_POST_NOT_FOUND")
        return serialize_blog_admin(doc)

    async def create_admin(
        self, payload: CreateBlogPostRequest, admin: CurrentUser
    ) -> dict[str, Any]:
        now = utc_now()
        raw_slug = payload.slug.strip() if payload.slug else payload.title
        final_slug = slugify(raw_slug)
        if not final_slug:
            raise ConflictError("Slug cannot be empty.", code="INVALID_SLUG")

        parsed_pub = _parse_publish_date(payload.published_at)
        if payload.status == BlogStatus.PUBLISHED and parsed_pub is None:
            parsed_pub = now

        doc: dict[str, Any] = {
            "slug": final_slug,
            "title": payload.title.strip(),
            "summary": payload.summary.strip(),
            "content_html": sanitize_html(payload.content_html),
            "cover_image": (payload.cover_image or "").strip(),
            "category": payload.category,
            "tags": _clean_tags(payload.tags),
            "author": payload.author.strip(),
            "author_role": payload.author_role.strip(),
            "read_time": payload.read_time.strip() or "4 min read",
            "featured": payload.featured,
            "published_at": parsed_pub,
            "seo_title": (payload.seo_title or "").strip() or payload.title.strip(),
            "seo_description": (payload.seo_description or "").strip() or payload.summary.strip(),
            "status": payload.status.value,
            "created_at": now,
            "updated_at": now,
            "created_by": admin.id,
            "updated_by": admin.id,
        }

        try:
            saved = await self.repo.insert(doc)
        except DuplicateKeyError as exc:
            raise ConflictError(
                f"A blog post with slug '{final_slug}' already exists.",
                code="DUPLICATE_SLUG",
            ) from exc
        return serialize_blog_admin(saved)

    async def update_admin(
        self, post_id: str, payload: UpdateBlogPostRequest, admin: CurrentUser
    ) -> dict[str, Any]:
        oid = parse_object_id(post_id, "post_id")
        existing = await self.repo.find_by_id(oid)
        if not existing:
            raise NotFoundError("Blog post not found.", code="BLOG_POST_NOT_FOUND")

        data = payload.model_dump(exclude_unset=True)
        now = utc_now()
        set_fields: dict[str, Any] = {"updated_at": now, "updated_by": admin.id}

        if "slug" in data and data["slug"] is not None:
            new_slug = slugify(data["slug"])
            if not new_slug:
                raise ConflictError("Slug cannot be empty.", code="INVALID_SLUG")
            set_fields["slug"] = new_slug
        if "title" in data and data["title"] is not None:
            set_fields["title"] = data["title"].strip()
        if "summary" in data and data["summary"] is not None:
            set_fields["summary"] = data["summary"].strip()
        if "content_html" in data and data["content_html"] is not None:
            set_fields["content_html"] = sanitize_html(data["content_html"])
        if "cover_image" in data and data["cover_image"] is not None:
            set_fields["cover_image"] = data["cover_image"].strip()
        if "category" in data and data["category"] is not None:
            set_fields["category"] = data["category"]
        if "tags" in data and data["tags"] is not None:
            set_fields["tags"] = _clean_tags(data["tags"])
        if "author" in data and data["author"] is not None:
            set_fields["author"] = data["author"].strip()
        if "author_role" in data and data["author_role"] is not None:
            set_fields["author_role"] = data["author_role"].strip()
        if "read_time" in data and data["read_time"] is not None:
            set_fields["read_time"] = data["read_time"].strip() or "4 min read"
        if "featured" in data and data["featured"] is not None:
            set_fields["featured"] = bool(data["featured"])
        if "seo_title" in data and data["seo_title"] is not None:
            set_fields["seo_title"] = data["seo_title"].strip()
        if "seo_description" in data and data["seo_description"] is not None:
            set_fields["seo_description"] = data["seo_description"].strip()
        if "published_at" in data:
            set_fields["published_at"] = _parse_publish_date(data["published_at"])
        if "status" in data and data["status"] is not None:
            st = data["status"]
            set_fields["status"] = st.value if isinstance(st, BlogStatus) else str(st)
            if set_fields["status"] == BlogStatus.PUBLISHED.value:
                if "published_at" not in set_fields and not existing.get("published_at"):
                    set_fields["published_at"] = now
                elif set_fields.get("published_at") is None:
                    set_fields["published_at"] = existing.get("published_at") or now

        try:
            updated = await self.repo.update_by_id(oid, set_fields)
        except DuplicateKeyError as exc:
            raise ConflictError(
                "A blog post with this slug already exists.",
                code="DUPLICATE_SLUG",
            ) from exc
        assert updated is not None
        return serialize_blog_admin(updated)

    async def delete_admin(self, post_id: str) -> None:
        oid = parse_object_id(post_id, "post_id")
        deleted = await self.repo.delete_by_id(oid)
        if not deleted:
            raise NotFoundError("Blog post not found.", code="BLOG_POST_NOT_FOUND")
