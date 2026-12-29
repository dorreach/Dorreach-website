from datetime import datetime
from enum import Enum
from typing import Any


class ProduceStatus(str, Enum):
    SUBMITTED = "SUBMITTED"
    UNDER_VERIFICATION = "UNDER_VERIFICATION"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"


SUPPLIER_TYPES: tuple[str, ...] = (
    "Individual Farmer",
    "FPO / FPC",
    "Village Aggregator",
    "Primary Mill",
    "Sortex Unit",
    "Regional Wholesaler",
    "Contract Farming / Seed Co.",
    "Women's SHG",
)

STOCK_STATUS_OPTIONS: tuple[str, ...] = (
    "Fresh / Ready Stock",
    "Upcoming Harvest",
)

ALLOWED_TRANSITIONS: dict[ProduceStatus, set[ProduceStatus]] = {
    ProduceStatus.SUBMITTED: {
        ProduceStatus.UNDER_VERIFICATION,
        ProduceStatus.APPROVED,
        ProduceStatus.REJECTED,
    },
    ProduceStatus.UNDER_VERIFICATION: {
        ProduceStatus.APPROVED,
        ProduceStatus.REJECTED,
    },
    ProduceStatus.APPROVED: set(),
    ProduceStatus.REJECTED: set(),
}


def _iso(value: Any) -> str | None:
    if isinstance(value, datetime):
        return value.isoformat()
    return value


def serialize_produce_public_receipt(doc: dict[str, Any]) -> dict[str, Any]:
    return {
        "reference_number": doc["reference_number"],
        "supplier_name": doc["supplier_name"],
        "supplier_type": doc["supplier_type"],
        "crop": doc["crop"],
        "variety": doc["variety"],
        "quantity": doc["quantity"],
        "moq": doc["moq"],
        "moisture": doc["moisture"],
        "processing_details": doc.get("processing_details") or "",
        "village": doc.get("village") or "",
        "mandal": doc.get("mandal") or "",
        "district": doc["district"],
        "state": doc["state"],
        "status": doc["status"],
        "created_at": _iso(doc.get("created_at")),
    }


def serialize_produce_admin(doc: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": str(doc["_id"]),
        "reference_number": doc["reference_number"],
        "user_id": str(doc["user_id"]) if doc.get("user_id") else None,
        "user_name": doc.get("user_name"),
        "supplier_type": doc["supplier_type"],
        "supplier_name": doc["supplier_name"],
        "contact_person": doc.get("contact_person") or "",
        "phone": doc["phone"],
        "state": doc["state"],
        "district": doc["district"],
        "mandal": doc.get("mandal") or "",
        "village": doc.get("village") or "",
        "crop": doc["crop"],
        "variety": doc["variety"],
        "stock_status": doc["stock_status"],
        "availability_date": doc.get("availability_date") or "",
        "quantity": doc["quantity"],
        "bag_size": doc.get("bag_size") or "",
        "moq": doc["moq"],
        "moisture": doc["moisture"],
        "broken_or_kernel": doc.get("broken_or_kernel") or "",
        "processing_details": doc.get("processing_details") or "",
        "photos": [
            {
                "slot": p["slot"],
                "file_id": p["file_id"],
                "mime_type": p["mime_type"],
                "size_bytes": p["size_bytes"],
                "url": f"/api/v1/admin/produce-listings/{str(doc['_id'])}/photos/{p['slot']}",
            }
            for p in sorted(doc.get("photos", []), key=lambda x: x["slot"])
        ],
        "status": doc["status"],
        "rejection_reason": doc.get("rejection_reason"),
        "linked_catalog_code": doc.get("linked_catalog_code"),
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
