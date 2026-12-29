from datetime import datetime, timedelta, timezone
from typing import Any

from bson import ObjectId
from pymongo.asynchronous.database import AsyncDatabase
from pymongo.errors import DuplicateKeyError

from app.core.security import utc_now
from app.modules.invoices.models import serialize_invoice
from app.modules.invoices.repository import InvoicesRepository
from app.modules.settings.service import SettingsService
from app.shared.invoice_pdf import generate_gst_invoice_pdf

IST = timezone(timedelta(hours=5, minutes=30))


def _indian_fy_label(dt: datetime) -> str:
    local = dt.astimezone(IST)
    start_year = local.year if local.month >= 4 else local.year - 1
    end_year = (start_year + 1) % 100
    return f"{start_year % 100:02d}-{end_year:02d}"


class InvoicesService:
    """Issues immutable sequential GST invoices and renders downloadable PDFs."""

    def __init__(self, db: AsyncDatabase) -> None:
        self.repo = InvoicesRepository(db)
        self.settings_service = SettingsService(db)

    async def get_by_order_id(self, order_id: ObjectId) -> dict[str, Any] | None:
        doc = await self.repo.find_by_order_id(order_id)
        return serialize_invoice(doc) if doc else None

    async def ensure_invoice_for_order(self, order_doc: dict[str, Any]) -> dict[str, Any]:
        """Idempotently issue a GST invoice for an order document."""
        existing = await self.repo.find_by_order_id(order_doc["_id"])
        if existing:
            updated = await self.repo.update_payment_meta(
                order_doc["_id"],
                payment_status=order_doc["payment_status"],
                payment_reference=order_doc.get("payment_reference"),
                razorpay_payment_id=order_doc.get("razorpay_payment_id"),
            )
            return serialize_invoice(updated or existing)

        gst_cfg = await self.settings_service.get_gst_settings()
        store_cfg = await self.settings_service.get_admin_settings()
        now = utc_now()
        fy = _indian_fy_label(now)
        inv_number = await self.repo.next_invoice_number(gst_cfg.get("invoice_prefix", "DR"), fy)

        doc: dict[str, Any] = {
            "invoice_number": inv_number,
            "order_id": order_doc["_id"],
            "order_number": order_doc["order_number"],
            "user_id": order_doc["user_id"],
            "customer_name": order_doc.get("customer_name", ""),
            "customer_email": order_doc.get("customer_email")
            or (order_doc.get("address_snapshot") or {}).get("email"),
            "seller_gstin": gst_cfg.get("seller_gstin", ""),
            "seller_business_name": gst_cfg.get("seller_business_name") or store_cfg["brand_name"],
            "seller_business_address": gst_cfg.get("seller_business_address") or store_cfg["business_address"],
            "seller_state": gst_cfg.get("seller_state", "Telangana"),
            "seller_state_code": gst_cfg.get("seller_state_code", "36"),
            "seller_email": store_cfg.get("contact_email", ""),
            "buyer_snapshot": dict(order_doc.get("address_snapshot") or {}),
            "items": list(order_doc.get("items") or []),
            "gst_breakdown": dict(order_doc.get("gst_breakdown") or {}),
            "subtotal": round(float(order_doc.get("subtotal", 0)), 2),
            "discount_amount": round(float(order_doc.get("discount_amount", 0)), 2),
            "shipping_charge": round(float(order_doc.get("shipping_charge") or order_doc.get("delivery_charge") or 0), 2),
            "payment_charge": round(float(order_doc.get("payment_charge", 0)), 2),
            "total": round(float(order_doc.get("total", 0)), 2),
            "payment_method": order_doc.get("payment_method", ""),
            "payment_status": order_doc.get("payment_status", ""),
            "payment_reference": order_doc.get("payment_reference"),
            "razorpay_payment_id": order_doc.get("razorpay_payment_id"),
            "issued_at": now,
            "created_at": now,
        }
        try:
            saved = await self.repo.insert(doc)
            return serialize_invoice(saved)
        except DuplicateKeyError:
            winner = await self.repo.find_by_order_id(order_doc["_id"])
            assert winner is not None
            return serialize_invoice(winner)

    async def render_pdf(self, invoice_data: dict[str, Any]) -> bytes:
        return generate_gst_invoice_pdf(invoice_data)
