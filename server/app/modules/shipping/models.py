from datetime import datetime
from typing import Any

from app.modules.tracking.models import OrderStatus

# Mapping official Shiprocket numeric status IDs and textual labels into DorReach OrderStatus
SHIPROCKET_STATUS_CODE_MAP: dict[int, OrderStatus] = {
    1: OrderStatus.SHIPMENT_CREATED,  # AWB Assigned / New
    2: OrderStatus.SHIPMENT_CREATED,  # Label Generated
    3: OrderStatus.READY_TO_SHIP,     # Pickup Scheduled / Generated
    4: OrderStatus.PICKED_UP,         # Pickup Queued -> treat carefully (Wait: 4=Pickup Queued, 6=Shipped, 42=Picked Up)
    5: OrderStatus.CANCELLED,         # Manifest Generated -> override below
    6: OrderStatus.SHIPPED,           # Shipped
    7: OrderStatus.DELIVERED,         # Delivered
    8: OrderStatus.CANCELLED,         # Cancelled
    9: OrderStatus.RTO_INITIATED,     # RTO Initiated
    10: OrderStatus.RETURNED,         # RTO Delivered
    12: OrderStatus.PICKED_UP,        # Pickup Error / pending? handle via text first
    13: OrderStatus.READY_TO_SHIP,    # Pickup Scheduled
    14: OrderStatus.RTO_INITIATED,    # RTO Acknowledged
    17: OrderStatus.OUT_FOR_DELIVERY, # Out for Delivery
    18: OrderStatus.IN_TRANSIT,       # In Transit
    19: OrderStatus.PICKED_UP,        # Out for Pickup
    20: OrderStatus.IN_TRANSIT,       # In Transit
    21: OrderStatus.DELIVERY_FAILED,  # Undelivered
    22: OrderStatus.IN_TRANSIT,       # Delayed
    24: OrderStatus.RETURNED,         # Destroyed / Returned
    38: OrderStatus.IN_TRANSIT,       # Reached destination hub
    42: OrderStatus.PICKED_UP,        # Picked Up
    45: OrderStatus.CANCELLED,        # Cancelled before dispatched
}


def map_shiprocket_status(status_label: str | None, status_code: int | None = None) -> OrderStatus | None:
    """Map Shiprocket status text/ID reliably into internal DorReach OrderStatus."""
    text = (status_label or "").strip().lower()
    if text:
        if "rto delivered" in text or "returned" in text:
            return OrderStatus.RETURNED
        if "rto" in text or "return to origin" in text:
            return OrderStatus.RTO_INITIATED
        if "delivered" in text and "undelivered" not in text:
            return OrderStatus.DELIVERED
        if "undelivered" in text or "delivery failed" in text or "attempt failed" in text:
            return OrderStatus.DELIVERY_FAILED
        if "out for delivery" in text or "ofd" in text:
            return OrderStatus.OUT_FOR_DELIVERY
        if "in transit" in text or "reached" in text or "hub" in text:
            return OrderStatus.IN_TRANSIT
        if "picked up" in text or "pickup done" in text:
            return OrderStatus.PICKED_UP
        if "shipped" in text or "dispatched" in text:
            return OrderStatus.SHIPPED
        if "cancelled" in text or "canceled" in text:
            return OrderStatus.CANCELLED
        if "ready to ship" in text or "pickup scheduled" in text or "manifest" in text:
            return OrderStatus.READY_TO_SHIP
        if "awb" in text or "label" in text or "shipment created" in text:
            return OrderStatus.SHIPMENT_CREATED
    if status_code is not None and status_code in SHIPROCKET_STATUS_CODE_MAP:
        return SHIPROCKET_STATUS_CODE_MAP[status_code]
    return None


def _iso(val: Any) -> Any:
    return val.isoformat() if isinstance(val, datetime) else val


def serialize_shipment(doc: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": str(doc["_id"]),
        "order_id": str(doc["order_id"]),
        "order_number": doc.get("order_number", ""),
        "provider": doc.get("provider", "SHIPROCKET"),
        "shiprocket_order_id": doc.get("shiprocket_order_id"),
        "shiprocket_shipment_id": doc.get("shiprocket_shipment_id"),
        "awb_number": doc.get("awb_number"),
        "courier_company_id": doc.get("courier_company_id"),
        "courier_name": doc.get("courier_name"),
        "tracking_url": doc.get("tracking_url"),
        "label_url": doc.get("label_url"),
        "manifest_url": doc.get("manifest_url"),
        "weight_kg": doc.get("weight_kg"),
        "actual_packed_weight_kg": doc.get("actual_packed_weight_kg"),
        "volumetric_weight_kg": doc.get("volumetric_weight_kg"),
        "chargeable_weight_kg": doc.get("chargeable_weight_kg"),
        "weight_basis": doc.get("weight_basis"),
        "package_preset_code": doc.get("package_preset_code"),
        "fragile_or_liquid": bool(doc.get("fragile_or_liquid", False)),
        "override_reason": doc.get("override_reason"),
        "selection_strategy": doc.get("selection_strategy"),
        "selection_fallback_used": bool(doc.get("selection_fallback_used", False)),
        "auto_selected": bool(doc.get("auto_selected", False)),
        "courier_override": bool(doc.get("courier_override", False)),
        "courier_override_reason": doc.get("courier_override_reason"),
        "quoted_rate": doc.get("quoted_rate"),
        "quoted_cod_charges": doc.get("quoted_cod_charges"),
        "quoted_total": doc.get("quoted_total"),
        "estimated_delivery_date": doc.get("estimated_delivery_date"),
        "estimated_delivery_days": doc.get("estimated_delivery_days"),
        "courier_rating": doc.get("courier_rating"),
        "pickup_performance": doc.get("pickup_performance"),
        "delivery_performance": doc.get("delivery_performance"),
        "rto_performance": doc.get("rto_performance"),
        "courier_quotations": list(doc.get("courier_quotations") or []),
        "billing_reconciliation": doc.get("billing_reconciliation"),
        "dimensions_cm": doc.get("dimensions_cm"),
        "status": doc.get("status", "FAILED"),
        "last_error": doc.get("last_error"),
        "last_synced_at": _iso(doc.get("last_synced_at")),
        "created_at": _iso(doc.get("created_at")),
        "updated_at": _iso(doc.get("updated_at")),
    }


def serialize_tracking_event(doc: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": str(doc["_id"]),
        "order_id": str(doc["order_id"]),
        "awb_number": doc.get("awb_number"),
        "status_label": doc.get("status_label", ""),
        "mapped_status": doc.get("mapped_status"),
        "activity": doc.get("activity", ""),
        "location": doc.get("location", ""),
        "event_time": _iso(doc.get("event_time")),
        "source": doc.get("source", "SHIPROCKET"),
    }
