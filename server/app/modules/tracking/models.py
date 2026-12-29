from datetime import datetime
from enum import Enum
from typing import Any


class OrderStatus(str, Enum):
    PAYMENT_PENDING = "PAYMENT_PENDING"
    PLACED = "PLACED"
    CONFIRMED = "CONFIRMED"
    PROCESSING = "PROCESSING"
    PACKED = "PACKED"
    READY_TO_SHIP = "READY_TO_SHIP"
    SHIPMENT_CREATED = "SHIPMENT_CREATED"
    PICKED_UP = "PICKED_UP"
    SHIPPED = "SHIPPED"
    IN_TRANSIT = "IN_TRANSIT"
    OUT_FOR_DELIVERY = "OUT_FOR_DELIVERY"
    DELIVERED = "DELIVERED"
    DELIVERY_FAILED = "DELIVERY_FAILED"
    RTO_INITIATED = "RTO_INITIATED"
    RETURNED = "RETURNED"
    CANCELLED = "CANCELLED"


ALLOWED_TRANSITIONS: dict[OrderStatus, set[OrderStatus]] = {
    OrderStatus.PAYMENT_PENDING: {OrderStatus.CONFIRMED, OrderStatus.PLACED, OrderStatus.CANCELLED},
    OrderStatus.PLACED: {OrderStatus.CONFIRMED, OrderStatus.CANCELLED},
    OrderStatus.CONFIRMED: {
        OrderStatus.PROCESSING,
        OrderStatus.PACKED,
        OrderStatus.READY_TO_SHIP,
        OrderStatus.SHIPMENT_CREATED,
        OrderStatus.CANCELLED,
    },
    OrderStatus.PROCESSING: {
        OrderStatus.PACKED,
        OrderStatus.READY_TO_SHIP,
        OrderStatus.SHIPMENT_CREATED,
        OrderStatus.CANCELLED,
    },
    OrderStatus.PACKED: {
        OrderStatus.READY_TO_SHIP,
        OrderStatus.SHIPMENT_CREATED,
        OrderStatus.SHIPPED,
        OrderStatus.CANCELLED,
    },
    OrderStatus.READY_TO_SHIP: {
        OrderStatus.SHIPMENT_CREATED,
        OrderStatus.SHIPPED,
        OrderStatus.CANCELLED,
    },
    OrderStatus.SHIPMENT_CREATED: {
        OrderStatus.PICKED_UP,
        OrderStatus.SHIPPED,
        OrderStatus.IN_TRANSIT,
        OrderStatus.CANCELLED,
    },
    OrderStatus.PICKED_UP: {
        OrderStatus.SHIPPED,
        OrderStatus.IN_TRANSIT,
        OrderStatus.OUT_FOR_DELIVERY,
        OrderStatus.DELIVERED,
        OrderStatus.DELIVERY_FAILED,
        OrderStatus.RTO_INITIATED,
    },
    OrderStatus.SHIPPED: {
        OrderStatus.IN_TRANSIT,
        OrderStatus.OUT_FOR_DELIVERY,
        OrderStatus.DELIVERED,
        OrderStatus.DELIVERY_FAILED,
        OrderStatus.RTO_INITIATED,
    },
    OrderStatus.IN_TRANSIT: {
        OrderStatus.OUT_FOR_DELIVERY,
        OrderStatus.DELIVERED,
        OrderStatus.DELIVERY_FAILED,
        OrderStatus.RTO_INITIATED,
    },
    OrderStatus.OUT_FOR_DELIVERY: {
        OrderStatus.DELIVERED,
        OrderStatus.DELIVERY_FAILED,
        OrderStatus.RTO_INITIATED,
    },
    OrderStatus.DELIVERY_FAILED: {
        OrderStatus.OUT_FOR_DELIVERY,
        OrderStatus.DELIVERED,
        OrderStatus.RTO_INITIATED,
    },
    OrderStatus.RTO_INITIATED: {OrderStatus.RETURNED},
    OrderStatus.RETURNED: set(),
    OrderStatus.DELIVERED: set(),
    OrderStatus.CANCELLED: set(),
}

CUSTOMER_CANCELLABLE_STATUSES: set[OrderStatus] = {
    OrderStatus.PAYMENT_PENDING,
    OrderStatus.PLACED,
    OrderStatus.CONFIRMED,
}

STOCK_RESTORE_ON_CANCEL_STATUSES: set[OrderStatus] = {
    OrderStatus.PAYMENT_PENDING,
    OrderStatus.PLACED,
    OrderStatus.CONFIRMED,
    OrderStatus.PROCESSING,
    OrderStatus.PACKED,
    OrderStatus.READY_TO_SHIP,
    OrderStatus.SHIPMENT_CREATED,
}

PENDING_ORDER_STATUSES: tuple[str, ...] = (
    OrderStatus.PAYMENT_PENDING.value,
    OrderStatus.PLACED.value,
    OrderStatus.CONFIRMED.value,
    OrderStatus.PROCESSING.value,
    OrderStatus.PACKED.value,
    OrderStatus.READY_TO_SHIP.value,
)


def build_status_event(
    *,
    status: OrderStatus,
    timestamp: datetime,
    actor_id: str,
    actor_role: str,
    actor_name: str,
    note: str | None = None,
) -> dict[str, Any]:
    return {
        "status": status.value,
        "timestamp": timestamp,
        "actor_id": actor_id,
        "actor_role": actor_role,
        "actor_name": actor_name,
        "note": note.strip() if note else None,
    }
