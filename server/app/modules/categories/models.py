from datetime import datetime
from typing import Any


def serialize_category(doc: dict[str, Any], *, product_count: int | None = None) -> dict[str, Any]:
    created_at = doc.get("created_at")
    updated_at = doc.get("updated_at")
    out: dict[str, Any] = {
        "id": str(doc["_id"]),
        "name": doc["name"],
        "slug": doc["slug"],
        "description": doc.get("description"),
        "image": doc.get("image"),
        "sort_order": int(doc.get("sort_order", 0)),
        "active": bool(doc.get("active", True)),
        "created_at": created_at.isoformat() if isinstance(created_at, datetime) else created_at,
        "updated_at": updated_at.isoformat() if isinstance(updated_at, datetime) else updated_at,
    }
    if product_count is not None:
        out["product_count"] = product_count
    return out
