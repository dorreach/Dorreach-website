from typing import Any

from pymongo.asynchronous.database import AsyncDatabase

from app.core.security import utc_now
from app.modules.settings.models import (
    DEFAULT_STORE_SETTINGS,
    GST_SETTINGS_ID,
    PAYMENT_SETTINGS_ID,
    SHIPPING_SETTINGS_ID,
    default_gst_settings,
    default_payment_settings,
    default_shipping_settings,
    serialize_gst_settings,
    serialize_payment_settings,
    serialize_public_settings,
    serialize_settings,
    serialize_shipping_settings,
)
from app.modules.settings.repository import SettingsRepository
from app.modules.settings.schemas import (
    UpdateGstSettingsRequest,
    UpdatePaymentSettingsRequest,
    UpdateSettingsRequest,
    UpdateShippingSettingsRequest,
)
from app.shared.gst_calculator import resolve_state_code


class SettingsService:
    """Business rules for storefront, GST, payment, and shipping settings."""

    def __init__(self, db: AsyncDatabase) -> None:
        self.repo = SettingsRepository(db)

    async def _get_merged(self, doc_id: str, defaults: dict[str, Any]) -> dict[str, Any]:
        stored = await self.repo.get_by_id(doc_id)
        merged = dict(defaults)
        if stored:
            merged.update(stored)
        return merged

    async def _get_merged_doc(self) -> dict[str, Any]:
        return await self._get_merged(DEFAULT_STORE_SETTINGS["_id"], DEFAULT_STORE_SETTINGS)

    async def get_public_settings(self) -> dict[str, Any]:
        return serialize_public_settings(await self._get_merged_doc())

    async def get_admin_settings(self) -> dict[str, Any]:
        return serialize_settings(await self._get_merged_doc())

    async def get_low_stock_threshold(self) -> int:
        doc = await self._get_merged_doc()
        return int(doc.get("low_stock_threshold", 10))

    async def update_settings(self, admin_id: str, payload: UpdateSettingsRequest) -> dict[str, Any]:
        data = payload.model_dump(exclude_unset=True)
        current = await self._get_merged_doc()
        updates: dict[str, Any] = {
            k: current[k]
            for k in [
                "brand_name",
                "contact_phone",
                "farmer_helpline",
                "whatsapp_number",
                "contact_email",
                "business_address",
                "low_stock_threshold",
                "manual_payment_instructions",
            ]
        }
        for key, value in data.items():
            updates[key] = value.strip() or None if isinstance(value, str) else value
        updates["updated_at"] = utc_now()
        updates["updated_by"] = admin_id
        saved = await self.repo.upsert_store_settings(updates)
        return serialize_settings(saved)

    # --- GST Settings ---
    async def get_gst_settings(self) -> dict[str, Any]:
        return serialize_gst_settings(await self._get_merged(GST_SETTINGS_ID, default_gst_settings()))

    async def update_gst_settings(
        self, admin_id: str, payload: UpdateGstSettingsRequest
    ) -> dict[str, Any]:
        current = await self.get_gst_settings()
        updates = {
            k: current[k]
            for k in [
                "enabled",
                "seller_gstin",
                "seller_business_name",
                "seller_business_address",
                "seller_state",
                "seller_state_code",
                "invoice_prefix",
                "default_gst_rate",
                "shipping_gst_rate",
                "prices_include_gst_default",
            ]
        }
        for key, value in payload.model_dump(exclude_unset=True).items():
            if isinstance(value, str):
                updates[key] = value.strip().upper() if key in ("seller_gstin", "invoice_prefix") else value.strip()
            else:
                updates[key] = value
        if not updates.get("seller_state_code"):
            updates["seller_state_code"] = resolve_state_code(updates.get("seller_state"))
        updates["updated_at"] = utc_now()
        updates["updated_by"] = admin_id
        saved = await self.repo.upsert_by_id(GST_SETTINGS_ID, updates)
        return serialize_gst_settings(saved)

    # --- Payment Settings ---
    async def get_payment_settings(self) -> dict[str, Any]:
        return serialize_payment_settings(
            await self._get_merged(PAYMENT_SETTINGS_ID, default_payment_settings())
        )

    async def update_payment_settings(
        self, admin_id: str, payload: UpdatePaymentSettingsRequest
    ) -> dict[str, Any]:
        current = await self.get_payment_settings()
        updates = {
            k: current[k]
            for k in [
                "razorpay_enabled",
                "cod_enabled",
                "manual_enabled",
                "enable_customer_payment_charge",
                "razorpay_fee_percent",
                "razorpay_fee_fixed",
                "cod_fee",
                "max_cod_order_amount",
            ]
        }
        for key, value in payload.model_dump(exclude_unset=True).items():
            updates[key] = value
        updates["updated_at"] = utc_now()
        updates["updated_by"] = admin_id
        saved = await self.repo.upsert_by_id(PAYMENT_SETTINGS_ID, updates)
        return serialize_payment_settings(saved)

    # --- Shipping Settings ---
    async def get_shipping_settings(self) -> dict[str, Any]:
        return serialize_shipping_settings(
            await self._get_merged(SHIPPING_SETTINGS_ID, default_shipping_settings())
        )

    async def update_shipping_settings(
        self, admin_id: str, payload: UpdateShippingSettingsRequest
    ) -> dict[str, Any]:
        current = await self.get_shipping_settings()
        updates = {
            k: current[k]
            for k in [
                "shiprocket_enabled",
                "auto_create_shipment_on_confirm",
                "pickup_location",
                "pickup_pincode",
                "default_weight_grams",
                "default_length_cm",
                "default_breadth_cm",
                "default_height_cm",
                "volumetric_divisor",
                "fragile_cushioning_grams",
                "box_fill_factor",
                "use_slab_rounding",
                "slab_step_kg",
                "package_presets",
                "auto_select_courier",
                "courier_selection_strategy",
                "blocked_courier_ids",
                "blocked_courier_names",
                "min_courier_rating",
                "max_cod_fee",
                "fallback_shipping_charge",
                "free_shipping_threshold",
            ]
        }
        for key, value in payload.model_dump(exclude_unset=True).items():
            updates[key] = value.strip() if isinstance(value, str) else value
        updates["updated_at"] = utc_now()
        updates["updated_by"] = admin_id
        saved = await self.repo.upsert_by_id(SHIPPING_SETTINGS_ID, updates)
        return serialize_shipping_settings(saved)

    # Safe public checkout capabilities (zero secrets!)
    async def get_public_checkout_config(self) -> dict[str, Any]:
        pay = await self.get_payment_settings()
        ship = await self.get_shipping_settings()
        gst = await self.get_gst_settings()
        return {
            "razorpay_available": bool(pay["razorpay_enabled"] and pay["razorpay_configured"]),
            "cod_enabled": bool(pay["cod_enabled"]),
            "manual_enabled": bool(pay["manual_enabled"]),
            "cod_fee": pay["cod_fee"],
            "max_cod_order_amount": pay["max_cod_order_amount"],
            "enable_customer_payment_charge": pay["enable_customer_payment_charge"],
            "razorpay_fee_percent": pay["razorpay_fee_percent"] if pay["enable_customer_payment_charge"] else 0.0,
            "razorpay_fee_fixed": pay["razorpay_fee_fixed"] if pay["enable_customer_payment_charge"] else 0.0,
            "shiprocket_available": bool(ship["shiprocket_enabled"] and ship["shiprocket_configured"]),
            "free_shipping_threshold": ship["free_shipping_threshold"],
            "gst_enabled": gst["enabled"],
        }
