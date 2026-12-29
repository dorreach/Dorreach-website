from datetime import datetime
from enum import Enum
from typing import Any


class BlogStatus(str, Enum):
    DRAFT = "draft"
    PUBLISHED = "published"


BLOG_CATEGORIES: tuple[str, ...] = (
    "Farming",
    "Agricultural Updates",
    "Rice & Grains",
    "Natural Food",
    "Honey & Ghee",
    "Farmer Stories",
    "DorReach Updates",
)


def _iso(value: Any) -> str | None:
    if isinstance(value, datetime):
        return value.isoformat()
    return value


def serialize_blog_public(doc: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": str(doc["_id"]),
        "slug": doc["slug"],
        "title": doc["title"],
        "summary": doc["summary"],
        "content_html": doc.get("content_html") or "",
        "cover_image": doc.get("cover_image") or "",
        "category": doc["category"],
        "tags": doc.get("tags") or [],
        "author": doc.get("author") or "DorReach Team",
        "author_role": doc.get("author_role") or "",
        "read_time": doc.get("read_time") or "4 min read",
        "featured": bool(doc.get("featured", False)),
        "published_at": _iso(doc.get("published_at")),
        "seo_title": doc.get("seo_title") or doc["title"],
        "seo_description": doc.get("seo_description") or doc["summary"],
        "status": doc["status"],
    }


def serialize_blog_admin(doc: dict[str, Any]) -> dict[str, Any]:
    out = serialize_blog_public(doc)
    out.update(
        {
            "created_at": _iso(doc.get("created_at")),
            "updated_at": _iso(doc.get("updated_at")),
            "created_by": doc.get("created_by"),
            "updated_by": doc.get("updated_by"),
        }
    )
    return out
