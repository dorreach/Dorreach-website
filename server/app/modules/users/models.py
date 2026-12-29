from datetime import datetime
from enum import Enum
from typing import Any


class UserRole(str, Enum):
    CUSTOMER = "customer"
    ADMIN = "admin"


def serialize_user(doc: dict[str, Any]) -> dict[str, Any]:
    """Convert a MongoDB user document into a safe API dictionary (never exposes password_hash)."""
    created_at = doc.get("created_at")
    updated_at = doc.get("updated_at")
    return {
        "id": str(doc["_id"]),
        "name": doc["name"],
        "email": doc.get("email"),
        "phone": doc.get("phone"),
        "role": doc["role"],
        "is_blocked": bool(doc.get("is_blocked", False)),
        "preferred_language": doc.get("preferred_language"),
        "created_at": created_at.isoformat() if isinstance(created_at, datetime) else created_at,
        "updated_at": updated_at.isoformat() if isinstance(updated_at, datetime) else updated_at,
    }


def serialize_address(doc: dict[str, Any]) -> dict[str, Any]:
    created_at = doc.get("created_at")
    updated_at = doc.get("updated_at")
    return {
        "id": str(doc["_id"]),
        "user_id": str(doc["user_id"]),
        "label": doc["label"],
        "recipient_name": doc["recipient_name"],
        "phone": doc["phone"],
        "line1": doc["line1"],
        "line2": doc.get("line2"),
        "city": doc["city"],
        "district": doc.get("district") or doc["city"],
        "state": doc["state"],
        "pincode": doc["pincode"],
        "email": doc.get("email"),
        "landmark": doc.get("landmark"),
        "is_default": bool(doc.get("is_default", False)),
        "created_at": created_at.isoformat() if isinstance(created_at, datetime) else created_at,
        "updated_at": updated_at.isoformat() if isinstance(updated_at, datetime) else updated_at,
    }
