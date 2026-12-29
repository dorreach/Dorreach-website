import re

from pydantic import BaseModel, Field, field_validator, model_validator

from app.shared.courier_selector import COURIER_STRATEGIES
from app.shared.validators import normalize_email

_DIGITS_RE = re.compile(r"\D+")
_PIN_RE = re.compile(r"^[1-9]\d{5}$")


class UpdateSettingsRequest(BaseModel):
    brand_name: str | None = Field(default=None, min_length=2, max_length=80)
    contact_phone: str | None = Field(default=None, min_length=8, max_length=30)
    farmer_helpline: str | None = Field(default=None, min_length=8, max_length=30)
    whatsapp_number: str | None = Field(default=None, min_length=10, max_length=20)
    contact_email: str | None = None
    business_address: str | None = Field(default=None, min_length=5, max_length=300)
    low_stock_threshold: int | None = Field(default=None, ge=0, le=10000)
    manual_payment_instructions: str | None = Field(default=None, max_length=1000)

    @field_validator("whatsapp_number")
    @classmethod
    def clean_whatsapp(cls, value: str | None) -> str | None:
        if value is None:
            return None
        digits = _DIGITS_RE.sub("", value)
        if len(digits) < 10 or len(digits) > 15:
            raise ValueError("WhatsApp number must contain 10 to 15 digits (include country code, e.g. 917995439421).")
        if len(digits) == 10:
            digits = f"91{digits}"
        return digits

    @field_validator("contact_email")
    @classmethod
    def clean_email(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = normalize_email(value)
        if not cleaned:
            raise ValueError("Please enter a valid contact email.")
        return cleaned


class UpdateGstSettingsRequest(BaseModel):
    enabled: bool | None = None
    seller_gstin: str | None = Field(default=None, max_length=20)
    seller_business_name: str | None = Field(default=None, min_length=2, max_length=160)
    seller_business_address: str | None = Field(default=None, min_length=5, max_length=400)
    seller_state: str | None = Field(default=None, min_length=2, max_length=80)
    seller_state_code: str | None = Field(default=None, max_length=4)
    invoice_prefix: str | None = Field(default=None, min_length=1, max_length=12)
    default_gst_rate: float | None = Field(default=None, ge=0.0, le=28.0)
    shipping_gst_rate: float | None = Field(default=None, ge=0.0, le=28.0)
    prices_include_gst_default: bool | None = None


class UpdatePaymentSettingsRequest(BaseModel):
    razorpay_enabled: bool | None = None
    cod_enabled: bool | None = None
    manual_enabled: bool | None = None
    enable_customer_payment_charge: bool | None = None
    razorpay_fee_percent: float | None = Field(default=None, ge=0.0, le=10.0)
    razorpay_fee_fixed: float | None = Field(default=None, ge=0.0, le=500.0)
    cod_fee: float | None = Field(default=None, ge=0.0, le=500.0)
    max_cod_order_amount: float | None = Field(default=None, ge=0.0, le=500000.0)


class PackagePresetInput(BaseModel):
    code: str = Field(..., min_length=2, max_length=40)
    name: str = Field(..., min_length=2, max_length=80)
    length_cm: float = Field(..., gt=0, le=300)
    breadth_cm: float = Field(..., gt=0, le=300)
    height_cm: float = Field(..., gt=0, le=300)
    max_weight_grams: int = Field(..., ge=50, le=100000)
    tare_weight_grams: int = Field(default=0, ge=0, le=5000)
    active: bool = True

    @field_validator("code")
    @classmethod
    def clean_code(cls, value: str) -> str:
        cleaned = re.sub(r"[^A-Za-z0-9_-]+", "_", value.strip().upper()).strip("_")
        if len(cleaned) < 2:
            raise ValueError("Package preset code must be at least 2 characters.")
        return cleaned

    @field_validator("name")
    @classmethod
    def clean_name(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise ValueError("Package preset name must be at least 2 characters.")
        return cleaned


class UpdateShippingSettingsRequest(BaseModel):
    shiprocket_enabled: bool | None = None
    auto_create_shipment_on_confirm: bool | None = None
    pickup_location: str | None = Field(default=None, min_length=1, max_length=80)
    pickup_pincode: str | None = Field(default=None, max_length=6)
    default_weight_grams: int | None = Field(default=None, ge=1, le=100000)
    default_length_cm: float | None = Field(default=None, gt=0, le=300)
    default_breadth_cm: float | None = Field(default=None, gt=0, le=300)
    default_height_cm: float | None = Field(default=None, gt=0, le=300)
    volumetric_divisor: float | None = Field(default=None, gt=0, le=20000)
    fragile_cushioning_grams: int | None = Field(default=None, ge=0, le=5000)
    box_fill_factor: float | None = Field(default=None, ge=0.3, le=1.0)
    use_slab_rounding: bool | None = None
    slab_step_kg: float | None = Field(default=None, gt=0, le=5.0)
    package_presets: list[PackagePresetInput] | None = None
    auto_select_courier: bool | None = None
    courier_selection_strategy: str | None = None
    blocked_courier_ids: list[int] | None = None
    blocked_courier_names: list[str] | None = None
    min_courier_rating: float | None = Field(default=None, ge=0.0, le=5.0)
    max_cod_fee: float | None = Field(default=None, ge=0.0, le=5000.0)
    fallback_shipping_charge: float | None = Field(default=None, ge=0.0, le=10000.0)
    free_shipping_threshold: float | None = Field(default=None, ge=0.0, le=1000000.0)

    @field_validator("courier_selection_strategy")
    @classmethod
    def check_strategy(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip().upper()
        if cleaned not in COURIER_STRATEGIES:
            raise ValueError(f"Invalid strategy '{value}'. Allowed: {', '.join(COURIER_STRATEGIES)}.")
        return cleaned

    @model_validator(mode="after")
    def unique_preset_codes(self) -> "UpdateShippingSettingsRequest":
        if self.package_presets is not None:
            seen: set[str] = set()
            for p in self.package_presets:
                if p.code in seen:
                    raise ValueError(f"Duplicate package preset code '{p.code}'.")
                seen.add(p.code)
        return self

    @field_validator("pickup_pincode")
    @classmethod
    def check_pin(cls, value: str | None) -> str | None:
        if value is None or not value.strip():
            return None
        cleaned = value.strip()
        if not _PIN_RE.match(cleaned):
            raise ValueError("Pickup PIN code must be a valid 6-digit Indian PIN code.")
        return cleaned
