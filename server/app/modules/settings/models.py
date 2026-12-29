from datetime import datetime
from typing import Any

from app.core.config import get_settings
from app.shared.shipping_calculator import DEFAULT_PACKAGE_PRESETS

STORE_SETTINGS_ID = "store_settings"
GST_SETTINGS_ID = "gst_settings"
PAYMENT_SETTINGS_ID = "payment_settings"
SHIPPING_SETTINGS_ID = "shipping_settings"

DEFAULT_STORE_SETTINGS: dict[str, Any] = {
    "_id": STORE_SETTINGS_ID,
    "brand_name": "DorReach",
    "contact_phone": "+91 79954 39421",
    "farmer_helpline": "+91 79954 39421",
    "whatsapp_number": "917995439421",
    "contact_email": "contact@dorreachfarms.com",
    "business_address": "Madhapur, Hyderabad, Telangana 500081, India",
    "low_stock_threshold": 10,
    "manual_payment_instructions": "Please transfer the confirmed total (including delivery charge) via UPI or bank transfer after order confirmation, and share your reference number with us.",
    "updated_at": None,
    "updated_by": None,
}


def default_gst_settings() -> dict[str, Any]:
    s = get_settings()
    return {
        "_id": GST_SETTINGS_ID,
        "enabled": True,
        "seller_gstin": s.seller_gstin,
        "seller_business_name": s.seller_business_name,
        "seller_business_address": s.seller_business_address,
        "seller_state": s.seller_state,
        "seller_state_code": s.seller_state_code,
        "invoice_prefix": "DR",
        "default_gst_rate": 0.0,
        "shipping_gst_rate": 0.0,
        "prices_include_gst_default": True,
        "updated_at": None,
        "updated_by": None,
    }


def default_payment_settings() -> dict[str, Any]:
    return {
        "_id": PAYMENT_SETTINGS_ID,
        "razorpay_enabled": True,
        "cod_enabled": True,
        "manual_enabled": True,
        # IMPORTANT: Do NOT pass Razorpay fees to customers by default.
        # Enable ONLY where legally and contractually permitted.
        "enable_customer_payment_charge": False,
        "razorpay_fee_percent": 0.0,
        "razorpay_fee_fixed": 0.0,
        "cod_fee": 0.0,
        "max_cod_order_amount": 25000.0,
        "updated_at": None,
        "updated_by": None,
    }


def default_shipping_settings() -> dict[str, Any]:
    s = get_settings()
    return {
        "_id": SHIPPING_SETTINGS_ID,
        "shiprocket_enabled": True,
        "auto_create_shipment_on_confirm": False,
        "pickup_location": s.pickup_location,
        "pickup_pincode": s.pickup_pincode,
        "default_weight_grams": 500,
        "default_length_cm": 15.0,
        "default_breadth_cm": 12.0,
        "default_height_cm": 10.0,
        "volumetric_divisor": 5000.0,
        "fragile_cushioning_grams": 150,
        "box_fill_factor": 0.85,
        "use_slab_rounding": True,
        "slab_step_kg": 0.5,
        "package_presets": [dict(p) for p in DEFAULT_PACKAGE_PRESETS],
        "auto_select_courier": True,
        "courier_selection_strategy": "CHEAPEST",
        "blocked_courier_ids": [],
        "blocked_courier_names": [],
        "min_courier_rating": 0.0,
        "max_cod_fee": None,
        "fallback_shipping_charge": 0.0,
        "free_shipping_threshold": None,
        "updated_at": None,
        "updated_by": None,
    }


def _iso(val: Any) -> Any:
    return val.isoformat() if isinstance(val, datetime) else val


def serialize_settings(doc: dict[str, Any]) -> dict[str, Any]:
    return {
        "brand_name": doc.get("brand_name", DEFAULT_STORE_SETTINGS["brand_name"]),
        "contact_phone": doc.get("contact_phone", DEFAULT_STORE_SETTINGS["contact_phone"]),
        "farmer_helpline": doc.get("farmer_helpline", DEFAULT_STORE_SETTINGS["farmer_helpline"]),
        "whatsapp_number": doc.get("whatsapp_number", DEFAULT_STORE_SETTINGS["whatsapp_number"]),
        "contact_email": doc.get("contact_email", DEFAULT_STORE_SETTINGS["contact_email"]),
        "business_address": doc.get("business_address", DEFAULT_STORE_SETTINGS["business_address"]),
        "low_stock_threshold": int(
            doc.get("low_stock_threshold", DEFAULT_STORE_SETTINGS["low_stock_threshold"])
        ),
        "manual_payment_instructions": doc.get("manual_payment_instructions"),
        "updated_at": _iso(doc.get("updated_at")),
        "updated_by": doc.get("updated_by"),
    }


def serialize_public_settings(doc: dict[str, Any]) -> dict[str, Any]:
    full = serialize_settings(doc)
    return {
        "brand_name": full["brand_name"],
        "contact_phone": full["contact_phone"],
        "farmer_helpline": full["farmer_helpline"],
        "whatsapp_number": full["whatsapp_number"],
        "contact_email": full["contact_email"],
        "business_address": full["business_address"],
        "manual_payment_instructions": full["manual_payment_instructions"],
    }


def serialize_gst_settings(doc: dict[str, Any]) -> dict[str, Any]:
    d = default_gst_settings()
    return {
        "enabled": bool(doc.get("enabled", d["enabled"])),
        "seller_gstin": doc.get("seller_gstin", d["seller_gstin"]),
        "seller_business_name": doc.get("seller_business_name", d["seller_business_name"]),
        "seller_business_address": doc.get("seller_business_address", d["seller_business_address"]),
        "seller_state": doc.get("seller_state", d["seller_state"]),
        "seller_state_code": doc.get("seller_state_code", d["seller_state_code"]),
        "invoice_prefix": doc.get("invoice_prefix", d["invoice_prefix"]),
        "default_gst_rate": round(float(doc.get("default_gst_rate", d["default_gst_rate"]) or 0), 2),
        "shipping_gst_rate": round(float(doc.get("shipping_gst_rate", d["shipping_gst_rate"]) or 0), 2),
        "prices_include_gst_default": bool(
            doc.get("prices_include_gst_default", d["prices_include_gst_default"])
        ),
        "updated_at": _iso(doc.get("updated_at")),
        "updated_by": doc.get("updated_by"),
    }


def serialize_payment_settings(doc: dict[str, Any]) -> dict[str, Any]:
    s = get_settings()
    d = default_payment_settings()
    return {
        "razorpay_enabled": bool(doc.get("razorpay_enabled", d["razorpay_enabled"])),
        "razorpay_configured": s.is_razorpay_configured,
        "razorpay_webhook_configured": s.is_razorpay_webhook_configured,
        "cod_enabled": bool(doc.get("cod_enabled", d["cod_enabled"])),
        "manual_enabled": bool(doc.get("manual_enabled", d["manual_enabled"])),
        "enable_customer_payment_charge": bool(
            doc.get("enable_customer_payment_charge", d["enable_customer_payment_charge"])
        ),
        "razorpay_fee_percent": round(float(doc.get("razorpay_fee_percent", d["razorpay_fee_percent"]) or 0), 2),
        "razorpay_fee_fixed": round(float(doc.get("razorpay_fee_fixed", d["razorpay_fee_fixed"]) or 0), 2),
        "cod_fee": round(float(doc.get("cod_fee", d["cod_fee"]) or 0), 2),
        "max_cod_order_amount": round(float(doc.get("max_cod_order_amount", d["max_cod_order_amount"]) or 25000), 2),
        "updated_at": _iso(doc.get("updated_at")),
        "updated_by": doc.get("updated_by"),
    }


def serialize_shipping_settings(doc: dict[str, Any]) -> dict[str, Any]:
    s = get_settings()
    d = default_shipping_settings()
    fst = doc.get("free_shipping_threshold", d["free_shipping_threshold"])
    return {
        "shiprocket_enabled": bool(doc.get("shiprocket_enabled", d["shiprocket_enabled"])),
        "shiprocket_configured": s.is_shiprocket_configured,
        "shiprocket_webhook_configured": s.is_shiprocket_webhook_configured,
        "auto_create_shipment_on_confirm": bool(
            doc.get("auto_create_shipment_on_confirm", d["auto_create_shipment_on_confirm"])
        ),
        "pickup_location": doc.get("pickup_location", d["pickup_location"]),
        "pickup_pincode": doc.get("pickup_pincode", d["pickup_pincode"]),
        "default_weight_grams": int(doc.get("default_weight_grams", d["default_weight_grams"]) or 500),
        "default_length_cm": round(float(doc.get("default_length_cm", d["default_length_cm"]) or 15), 2),
        "default_breadth_cm": round(float(doc.get("default_breadth_cm", d["default_breadth_cm"]) or 12), 2),
        "default_height_cm": round(float(doc.get("default_height_cm", d["default_height_cm"]) or 10), 2),
        "volumetric_divisor": round(float(doc.get("volumetric_divisor", d["volumetric_divisor"]) or 5000.0), 2),
        "fragile_cushioning_grams": int(doc.get("fragile_cushioning_grams", d["fragile_cushioning_grams"]) or 0),
        "box_fill_factor": round(float(doc.get("box_fill_factor", d["box_fill_factor"]) or 0.85), 2),
        "use_slab_rounding": bool(doc.get("use_slab_rounding", d["use_slab_rounding"])),
        "slab_step_kg": round(float(doc.get("slab_step_kg", d["slab_step_kg"]) or 0.5), 2),
        "package_presets": list(doc.get("package_presets") if doc.get("package_presets") is not None else d["package_presets"]),
        "auto_select_courier": bool(doc.get("auto_select_courier", d["auto_select_courier"])),
        "courier_selection_strategy": str(
            doc.get("courier_selection_strategy", d["courier_selection_strategy"]) or "CHEAPEST"
        ).upper(),
        "blocked_courier_ids": [int(x) for x in (doc.get("blocked_courier_ids") or [])],
        "blocked_courier_names": [str(x).strip() for x in (doc.get("blocked_courier_names") or []) if str(x).strip()],
        "min_courier_rating": round(float(doc.get("min_courier_rating", 0.0) or 0.0), 2),
        "max_cod_fee": round(float(doc["max_cod_fee"]), 2) if doc.get("max_cod_fee") is not None else None,
        "fallback_shipping_charge": round(
            float(doc.get("fallback_shipping_charge", d["fallback_shipping_charge"]) or 0), 2
        ),
        "free_shipping_threshold": round(float(fst), 2) if fst is not None else None,
        "updated_at": _iso(doc.get("updated_at")),
        "updated_by": doc.get("updated_by"),
    }
