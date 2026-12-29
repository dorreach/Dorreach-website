import logging
from typing import Any

from pymongo.asynchronous.database import AsyncDatabase

from app.core.exceptions import ConflictError
from app.modules.inventory.schemas import ReservationItem
from app.modules.products.service import ProductsService

logger = logging.getLogger(__name__)


class InventoryService:
    """Atomic stock reservation & restoration without requiring MongoDB transactions."""

    def __init__(self, db: AsyncDatabase) -> None:
        self.products_service = ProductsService(db)

    async def reserve_items(
        self,
        items: list[ReservationItem],
        *,
        allow_negative: bool = False,
    ) -> list[ReservationItem]:
        """Decrement stock atomically for every item; roll back prior decrements on any failure."""
        reserved: list[ReservationItem] = []

        for item in items:
            ok_dec = await self.products_service.decrement_stock_atomic(
                item.product_id,
                item.sku,
                item.quantity,
                allow_negative=allow_negative,
            )
            if not ok_dec:
                # Roll back every item we already decremented in reverse order.
                for done in reversed(reserved):
                    restored = await self.products_service.restore_stock_atomic(
                        done.product_id, done.sku, done.quantity
                    )
                    if not restored:
                        logger.error(
                            "Failed to roll back stock for product=%s sku=%s qty=%d",
                            done.product_id,
                            done.sku,
                            done.quantity,
                        )

                label = f"{item.product_name} ({item.sku})" if item.product_name else item.sku
                raise ConflictError(
                    f"Insufficient stock for {label}. Please update your cart and try again.",
                    code="INSUFFICIENT_STOCK",
                    details={"product_id": item.product_id, "sku": item.sku, "requested": item.quantity},
                )
            reserved.append(item)

        return reserved

    async def restore_items(self, items: list[ReservationItem]) -> None:
        """Restore stock atomically (used on order cancellation or insert failure rollback)."""
        for item in items:
            restored = await self.products_service.restore_stock_atomic(
                item.product_id, item.sku, item.quantity
            )
            if not restored:
                logger.error(
                    "Failed to restore stock for product=%s sku=%s qty=%d",
                    item.product_id,
                    item.sku,
                    item.quantity,
                )

    async def list_low_stock(self, threshold: int = 10, limit: int = 50) -> list[dict[str, Any]]:
        return await self.products_service.list_low_stock_variants(threshold=threshold, limit=limit)

    async def count_low_stock(self, threshold: int = 10) -> int:
        return await self.products_service.count_low_stock_variants(threshold=threshold)
