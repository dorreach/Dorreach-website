from datetime import datetime
from enum import Enum
from typing import Any


class LeadStatus(str, Enum):
    NEW = "NEW"
    CONTACTED = "CONTACTED"
    IN_PROGRESS = "IN_PROGRESS"
    CONVERTED = "CONVERTED"
    CLOSED = "CLOSED"


CONTACT_CATEGORIES: tuple[str, ...] = (
    "General Enquiries",
    "Farmer Support",
    "Bulk Buyer Enquiries",
    "Own Product Enquiries",
)

ALLOWED_TRANSITIONS: dict[LeadStatus, set[LeadStatus]] = {
    LeadStatus.NEW: {
        LeadStatus.CONTACTED,
        LeadStatus.IN_PROGRESS,
        LeadStatus.CONVERTED,
        LeadStatus.CLOSED,
    },
    LeadStatus.CONTACTED: {
        LeadStatus.IN_PROGRESS,
        LeadStatus.CONVERTED,
        LeadStatus.CLOSED,
    },
    LeadStatus.IN_PROGRESS: {
        LeadStatus.CONVERTED,
        LeadStatus.CLOSED,
    },
    LeadStatus.CONVERTED: set(),
    LeadStatus.CLOSED: set(),
}


def _iso(value: Any) -> str | None:
    if isinstance(value, datetime):
        return value.isoformat()
    return value


def serialize_contact_public_receipt(doc: dict[str, Any]) -> dict[str, Any]:
    return {
        "reference_number": doc["reference_number"],
        "category": doc["category"],
        "name": doc["name"],
        "created_at": _iso(doc.get("created_at")),
    }


def serialize_contact_admin(doc: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": str(doc["_id"]),
        "reference_number": doc["reference_number"],
        "user_id": str(doc["user_id"]) if doc.get("user_id") else None,
        "user_name": doc.get("user_name"),
        "category": doc["category"],
        "name": doc["name"],
        "phone": doc["phone"],
        "email": doc.get("email") or "",
        "city": doc.get("city") or "",
        "message": doc["message"],
        "status": doc["status"],
        "follow_up_date": doc.get("follow_up_date"),
        "internal_notes": [
            {
                "note": n["note"],
                "author_id": n.get("author_id"),
                "author_name": n.get("author_name"),
                "timestamp": _iso(n.get("timestamp")),
            }
            for n in doc.get("internal_notes", [])
        ],
        "status_history": [
            {
                "status": h["status"],
                "actor_id": h.get("actor_id"),
                "actor_name": h.get("actor_name"),
                "actor_role": h.get("actor_role"),
                "note": h.get("note"),
                "timestamp": _iso(h.get("timestamp")),
            }
            for h in doc.get("status_history", [])
        ],
        "created_at": _iso(doc.get("created_at")),
        "updated_at": _iso(doc.get("updated_at")),
    }
