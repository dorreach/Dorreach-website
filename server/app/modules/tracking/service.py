from app.core.exceptions import ConflictError
from app.modules.tracking.models import (
    ALLOWED_TRANSITIONS,
    CUSTOMER_CANCELLABLE_STATUSES,
    STOCK_RESTORE_ON_CANCEL_STATUSES,
    OrderStatus,
)


class TrackingService:
    """Order status state-machine and cancellation rules."""

    @staticmethod
    def validate_transition(current: str, target: OrderStatus) -> None:
        current_enum = OrderStatus(current)
        allowed = ALLOWED_TRANSITIONS.get(current_enum, set())
        if target not in allowed:
            raise ConflictError(
                f"Cannot change order status from {current_enum.value} to {target.value}.",
                code="INVALID_STATUS_TRANSITION",
                details={
                    "current_status": current_enum.value,
                    "target_status": target.value,
                    "allowed_next": sorted(s.value for s in allowed),
                },
            )

    @staticmethod
    def assert_customer_can_cancel(current: str) -> None:
        current_enum = OrderStatus(current)
        if current_enum not in CUSTOMER_CANCELLABLE_STATUSES:
            raise ConflictError(
                f"Orders in {current_enum.value} status cannot be cancelled by customers. Please contact support.",
                code="CANNOT_CANCEL_ORDER",
                details={"current_status": current_enum.value},
            )

    @staticmethod
    def should_restore_stock_on_cancel(previous_status: str) -> bool:
        return OrderStatus(previous_status) in STOCK_RESTORE_ON_CANCEL_STATUSES
