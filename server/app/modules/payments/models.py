from datetime import datetime
from enum import Enum
from typing import Any


class PaymentMethod(str, Enum):
    COD = "COD"
    MANUAL = "MANUAL"
    RAZORPAY = "RAZORPAY"


class PaymentStatus(str, Enum):
    PENDING = "PENDING"
    AUTHORIZED = "AUTHORIZED"
    PAID = "PAID"
    FAILED = "FAILED"
    PARTIALLY_REFUNDED = "PARTIALLY_REFUNDED"
    REFUNDED = "REFUNDED"


def _iso(val: Any) -> Any:
    return val.isoformat() if isinstance(val, datetime) else val


def build_payment_event(
    *,
    payment_status: PaymentStatus,
    timestamp: datetime,
    actor_id: str,
    actor_name: str,
    note: str | None = None,
) -> dict[str, Any]:
    return {
        "payment_status": payment_status.value,
        "timestamp": timestamp,
        "actor_id": actor_id,
        "actor_name": actor_name,
        "note": note.strip() if note else None,
    }


def serialize_payment(doc: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": str(doc["_id"]),
        "order_id": str(doc["order_id"]),
        "order_number": doc.get("order_number", ""),
        "user_id": str(doc["user_id"]),
        "method": doc.get("method", ""),
        "status": doc.get("status", ""),
        "amount": round(float(doc.get("amount", 0)), 2),
        "currency": doc.get("currency", "INR"),
        "customer_payment_charge": round(float(doc.get("customer_payment_charge", 0)), 2),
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
        "razorpay_order_id": doc.get("razorpay_order_id"),
        "razorpay_payment_id": doc.get("razorpay_payment_id"),
        "payment_method_detail": doc.get("payment_method_detail"),
        "error_code": doc.get("error_code"),
        "error_description": doc.get("error_description"),
        "captured_at": _iso(doc.get("captured_at")),
        "created_at": _iso(doc.get("created_at")),
        "updated_at": _iso(doc.get("updated_at")),
    }


def serialize_refund(doc: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": str(doc["_id"]),
        "order_id": str(doc["order_id"]),
        "order_number": doc.get("order_number", ""),
        "payment_id": str(doc["payment_id"]) if doc.get("payment_id") else None,
        "razorpay_payment_id": doc.get("razorpay_payment_id"),
        "razorpay_refund_id": doc.get("razorpay_refund_id"),
        "amount": round(float(doc.get("amount", 0)), 2),
        "currency": doc.get("currency", "INR"),
        "mode": doc.get("mode", "MANUAL"),
        "status": doc.get("status", "PENDING"),
        "reason": doc.get("reason"),
        "initiated_by_id": doc.get("initiated_by_id"),
        "initiated_by_name": doc.get("initiated_by_name"),
        "created_at": _iso(doc.get("created_at")),
        "updated_at": _iso(doc.get("updated_at")),
    }


def serialize_webhook_event(doc: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": str(doc["_id"]),
        "provider": doc.get("provider", ""),
        "event_key": doc.get("event_key", ""),
        "event_type": doc.get("event_type", ""),
        "order_number": doc.get("order_number"),
        "status": doc.get("status", "PROCESSED"),
        "note": doc.get("note"),
        "created_at": _iso(doc.get("created_at")),
    }
