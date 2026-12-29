from datetime import datetime
from enum import Enum
from typing import Any


class EnquirySource(str, Enum):
    CATALOG = "catalog"
    DIRECT = "direct"


class LeadStatus(str, Enum):
    NEW = "NEW"
    CONTACTED = "CONTACTED"
    IN_PROGRESS = "IN_PROGRESS"
    CONVERTED = "CONVERTED"
    CLOSED = "CLOSED"


BUYER_TYPES: tuple[str, ...] = (
    "Hotel / Restaurant / Cloud Kitchen",
    "Retailer / Supermarket",
    "Wholesaler / Distributor",
    "Mill Owner / Food Processor",
    "Corporate Canteen / Institutional",
    "Export Packhouse",
)

DELIVERY_TIMELINES: tuple[str, ...] = (
    "Immediate (Within 48 Hours)",
    "Within 7 Days",
    "Within 2–3 Weeks",
    "Monthly Recurring Contract",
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


def serialize_enquiry_public_receipt(doc: dict[str, Any]) -> dict[str, Any]:
    return {
        "reference_number": doc["reference_number"],
        "source": doc["source"],
        "listing_code": doc.get("listing_code"),
        "business_name": doc["business_name"],
        "required_products": doc["required_products"],
        "required_quantity": doc["required_quantity"],
        "delivery_timeline": doc["delivery_timeline"],
        "delivery_city": doc["delivery_city"],
        "pin_code": doc["pin_code"],
        "created_at": _iso(doc.get("created_at")),
    }


def serialize_enquiry_admin(doc: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": str(doc["_id"]),
        "reference_number": doc["reference_number"],
        "source": doc["source"],
        "listing_code": doc.get("listing_code"),
        "user_id": str(doc["user_id"]) if doc.get("user_id") else None,
        "user_name": doc.get("user_name"),
        "buyer_name": doc["buyer_name"],
        "business_name": doc["business_name"],
        "buyer_type": doc["buyer_type"],
        "phone": doc["phone"],
        "delivery_city": doc["delivery_city"],
        "pin_code": doc["pin_code"],
        "required_products": doc["required_products"],
        "required_quantity": doc["required_quantity"],
        "delivery_timeline": doc["delivery_timeline"],
        "additional_requirements": doc.get("additional_requirements") or "",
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
