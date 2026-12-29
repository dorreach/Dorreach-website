from datetime import datetime
from typing import Any


def _iso(val: Any) -> Any:
    return val.isoformat() if isinstance(val, datetime) else val


def serialize_invoice(doc: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": str(doc["_id"]),
        "invoice_number": doc["invoice_number"],
        "order_id": str(doc["order_id"]),
        "order_number": doc["order_number"],
        "user_id": str(doc["user_id"]),
        "customer_name": doc.get("customer_name", ""),
        "customer_email": doc.get("customer_email"),
        "seller_gstin": doc.get("seller_gstin", ""),
        "seller_business_name": doc.get("seller_business_name", ""),
        "seller_business_address": doc.get("seller_business_address", ""),
        "seller_state": doc.get("seller_state", ""),
        "seller_state_code": doc.get("seller_state_code", ""),
        "seller_email": doc.get("seller_email", ""),
        "buyer_snapshot": dict(doc.get("buyer_snapshot", {})),
        "items": list(doc.get("items", [])),
        "gst_breakdown": dict(doc.get("gst_breakdown", {})),
        "subtotal": round(float(doc.get("subtotal", 0)), 2),
        "discount_amount": round(float(doc.get("discount_amount", 0)), 2),
        "shipping_charge": round(float(doc.get("shipping_charge", 0)), 2),
        "payment_charge": round(float(doc.get("payment_charge", 0)), 2),
        "total": round(float(doc.get("total", 0)), 2),
        "payment_method": doc.get("payment_method", ""),
        "payment_status": doc.get("payment_status", ""),
        "payment_reference": doc.get("payment_reference"),
        "razorpay_payment_id": doc.get("razorpay_payment_id"),
        "issued_at": _iso(doc.get("issued_at")),
        "created_at": _iso(doc.get("created_at")),
    }
