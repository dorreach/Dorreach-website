from datetime import datetime
from typing import Any

AVAILABILITY_OPTIONS: tuple[str, ...] = ("Fresh Stock", "Upcoming Harvest")

READINESS_OPTIONS: tuple[str, ...] = (
    "Ready for Dispatch",
    "Sortex Ready",
    "Harvesting This Week",
    "Harvesting Next Month",
)

CROP_CATEGORIES: tuple[str, ...] = (
    "Rice",
    "Tomatoes",
    "Vegetables",
    "Fruits",
    "Pulses",
    "Groundnut",
    "Spices",
)

QUALITY_PROCESSING_OPTIONS: tuple[str, ...] = (
    "Sortex Cleaned",
    "Raw / Unpolished",
    "Farm Graded",
    "Sun Dried",
    "Fresh Harvest",
)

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


def _iso(value: Any) -> str | None:
    if isinstance(value, datetime):
        return value.isoformat()
    return value


def serialize_catalog_public(doc: dict[str, Any]) -> dict[str, Any]:
    """Strictly public serialization — never exposes farmer phone or private details."""
    return {
        "id": str(doc["_id"]),
        "listing_code": doc["listing_code"],
        "availability": doc["availability"],
        "readiness_status": doc["readiness_status"],
        "supplier_type": doc["supplier_type"],
        "crop_category": doc["crop_category"],
        "crop_name": doc["crop_name"],
        "variety": doc["variety"],
        "business_use": doc["business_use"],
        "quality_processing": doc["quality_processing"],
        "moisture_percent": doc["moisture_percent"],
        "broken_or_kernel_count": doc["broken_or_kernel_count"],
        "bag_size": doc["bag_size"],
        "total_quantity": doc["total_quantity"],
        "moq": doc["moq"],
        "village": doc.get("village") or "",
        "mandal": doc.get("mandal") or "",
        "district": doc["district"],
        "state": doc["state"],
        "harvest_window": doc.get("harvest_window") or "",
        "photos": [
            {
                "url": p["url"],
                "caption": p.get("caption") or "",
                "verification_note": p.get("verification_note") or "",
            }
            for p in doc.get("photos", [])[:2]
        ],
        "translations": doc.get("translations", {}),
    }


def serialize_catalog_admin(doc: dict[str, Any]) -> dict[str, Any]:
    out = serialize_catalog_public(doc)
    out.update(
        {
            "active": bool(doc.get("active", True)),
            "source_produce_listing_id": (
                str(doc["source_produce_listing_id"])
                if doc.get("source_produce_listing_id")
                else None
            ),
            "created_at": _iso(doc.get("created_at")),
            "updated_at": _iso(doc.get("updated_at")),
        }
    )
    return out
