from datetime import datetime
from typing import Any

_INTERNAL_ITEM_SHIPPING_KEYS = (
    "net_weight_grams",
    "packaging_weight_grams",
    "final_packed_weight_grams",
    "weight_grams",
    "length_cm",
    "breadth_cm",
    "height_cm",
    "packaging_type",
    "shipping_category",
    "fragile_or_liquid",
)


def _iso(val: Any) -> Any:
    return val.isoformat() if isinstance(val, datetime) else val


def serialize_order(
    doc: dict[str, Any],
    *,
    include_internal_shipping: bool = False,
) -> dict[str, Any]:
    courier_raw = doc.get("courier") or {}
    items_out: list[dict[str, Any]] = []
    for raw_item in doc.get("items", []):
        if include_internal_shipping:
            items_out.append(dict(raw_item))
        else:
            items_out.append(
                {k: v for k, v in raw_item.items() if k not in _INTERNAL_ITEM_SHIPPING_KEYS}
            )

    out: dict[str, Any] = {
        "id": str(doc["_id"]),
        "order_number": doc["order_number"],
        "user_id": str(doc["user_id"]),
        "customer_name": doc.get("customer_name", ""),
        "customer_email": doc.get("customer_email"),
        "customer_phone": doc.get("customer_phone"),
        "items": items_out,
        "address_snapshot": dict(doc.get("address_snapshot", {})),
        "subtotal": round(float(doc["subtotal"]), 2),
        "discount_amount": round(float(doc.get("discount_amount", 0.0) or 0.0), 2),
        "delivery_charge": (
            round(float(doc["delivery_charge"]), 2)
            if doc.get("delivery_charge") is not None
            else None
        ),
        "shipping_charge": round(
            float(doc.get("shipping_charge") if doc.get("shipping_charge") is not None else (doc.get("delivery_charge") or 0.0)),
            2,
        ),
        "payment_charge": round(float(doc.get("payment_charge", 0.0) or 0.0), 2),
        "gateway_fee_actual": (
            round(float(doc["gateway_fee_actual"]), 2)
            if doc.get("gateway_fee_actual") is not None
            else None
        ),
        "gateway_tax_actual": (
            round(float(doc["gateway_tax_actual"]), 2)
            if doc.get("gateway_tax_actual") is not None
            else None
        ),
        "gst_breakdown": doc.get("gst_breakdown"),
        "total": round(float(doc["total"]), 2),
        "status": doc["status"],
        "shipping_status": doc.get("shipping_status"),
        "payment_method": doc["payment_method"],
        "payment_status": doc["payment_status"],
        "payment_reference": doc.get("payment_reference"),
        "razorpay_order_id": doc.get("razorpay_order_id"),
        "razorpay_payment_id": doc.get("razorpay_payment_id"),
        "invoice_number": doc.get("invoice_number"),
        "invoice_id": str(doc["invoice_id"]) if doc.get("invoice_id") else None,
        "shipment_id": str(doc["shipment_id"]) if doc.get("shipment_id") else None,
        "awb_number": doc.get("awb_number") or courier_raw.get("tracking_id"),
        "courier_name": doc.get("courier_name") or courier_raw.get("name"),
        "tracking_url": doc.get("tracking_url") or courier_raw.get("tracking_url"),
        "estimated_delivery_date": doc.get("estimated_delivery_date"),
        "label_url": doc.get("label_url"),
        "manifest_url": doc.get("manifest_url"),
        "customer_note": doc.get("customer_note"),
        "courier": {
            "name": courier_raw.get("name") or doc.get("courier_name"),
            "tracking_id": courier_raw.get("tracking_id") or doc.get("awb_number"),
            "tracking_url": courier_raw.get("tracking_url") or doc.get("tracking_url"),
            "dispatched_at": _iso(courier_raw.get("dispatched_at")),
        },
        "status_history": [
            {**event, "timestamp": _iso(event.get("timestamp"))}
            for event in doc.get("status_history", [])
        ],
        "payment_history": [
            {**event, "timestamp": _iso(event.get("timestamp"))}
            for event in doc.get("payment_history", [])
        ],
        "cancelled_reason": doc.get("cancelled_reason"),
        "cancelled_by_role": doc.get("cancelled_by_role"),
        "created_at": _iso(doc.get("created_at")),
        "updated_at": _iso(doc.get("updated_at")),
    }
    if include_internal_shipping:
        out["shipping_snapshot"] = doc.get("shipping_snapshot")
        out["shipping_override_history"] = [
            {**ev, "timestamp": _iso(ev.get("timestamp"))}
            for ev in doc.get("shipping_override_history", [])
        ]
        out["courier_company_id"] = doc.get("courier_company_id")
        out["courier_selection_strategy"] = doc.get("courier_selection_strategy")
        out["quoted_shipping_rate"] = doc.get("quoted_shipping_rate")
    return out
