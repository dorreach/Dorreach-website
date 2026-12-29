from datetime import datetime, time, timedelta, timezone
from typing import Any

from pymongo.asynchronous.database import AsyncDatabase

from app.modules.contact.service import ContactService
from app.modules.enquiries.models import EnquirySource
from app.modules.enquiries.service import EnquiriesService
from app.modules.inventory.service import InventoryService
from app.modules.orders.service import OrdersService
from app.modules.produce_listings.service import ProduceListingsService
from app.modules.products.service import ProductsService
from app.modules.settings.service import SettingsService

IST = timezone(timedelta(hours=5, minutes=30))


def _ist_today_start_utc() -> datetime:
    now_ist = datetime.now(IST)
    start_ist = datetime.combine(now_ist.date(), time.min, tzinfo=IST)
    return start_ist.astimezone(timezone.utc)


class DashboardService:
    """Aggregates store KPIs and lead badge counts strictly via other modules' services."""

    def __init__(self, db: AsyncDatabase) -> None:
        self.orders_service = OrdersService(db)
        self.inventory_service = InventoryService(db)
        self.products_service = ProductsService(db)
        self.settings_service = SettingsService(db)
        self.enquiries_service = EnquiriesService(db)
        self.contact_service = ContactService(db)
        self.produce_service = ProduceListingsService(db)

    async def get_lead_counts(self) -> dict[str, int]:
        catalog_new = await self.enquiries_service.count_new(source=EnquirySource.CATALOG.value)
        direct_new = await self.enquiries_service.count_new(source=EnquirySource.DIRECT.value)
        produce_new = await self.produce_service.count_new()
        contact_new = await self.contact_service.count_new()
        return {
            "catalog_enquiries_new": catalog_new,
            "buyer_enquiries_new": direct_new,
            "produce_listings_new": produce_new,
            "contact_messages_new": contact_new,
        }

    async def get_summary(self) -> dict[str, Any]:
        threshold = await self.settings_service.get_low_stock_threshold()
        today_start_utc = _ist_today_start_utc()

        order_metrics = await self.orders_service.get_dashboard_metrics(today_start_utc)
        recent_orders, _ = await self.orders_service.list_admin_orders(page=1, limit=6)
        low_stock_count = await self.inventory_service.count_low_stock(threshold=threshold)
        low_stock_variants = await self.inventory_service.list_low_stock(threshold=threshold, limit=10)
        _, prod_meta = await self.products_service.list_admin(active=True, page=1, limit=1)
        total_products = prod_meta["total"]
        lead_counts = await self.get_lead_counts()

        return {
            "orders_today": order_metrics["orders_today"],
            "pending_orders": order_metrics["pending_orders"],
            "revenue_paid": order_metrics["revenue_paid"],
            "revenue_today": order_metrics["revenue_today"],
            "pending_payment_value": order_metrics["pending_payment_value"],
            "total_orders": order_metrics["total_orders"],
            "active_products": total_products,
            "low_stock_threshold": threshold,
            "low_stock_count": low_stock_count,
            "recent_orders": recent_orders,
            "low_stock_variants": low_stock_variants,
            "lead_counts": lead_counts,
        }
