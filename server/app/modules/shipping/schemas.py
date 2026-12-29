import re

from pydantic import BaseModel, Field, field_validator, model_validator

_PIN_RE = re.compile(r"^[1-9]\d{5}$")


class ServiceabilityRequest(BaseModel):
    delivery_pincode: str = Field(..., min_length=6, max_length=6)
    product_id: str | None = Field(default=None, max_length=64)
    sku: str | None = Field(default=None, max_length=64)
    quantity: int = Field(default=1, ge=1, le=500)
    cod: bool = False
    order_value: float | None = Field(default=None, ge=0)

    @field_validator("delivery_pincode")
    @classmethod
    def check_pin(cls, value: str) -> str:
        cleaned = value.strip()
        if not _PIN_RE.match(cleaned):
            raise ValueError("Please enter a valid 6-digit Indian PIN code.")
        return cleaned


class ShippingOverrideRequest(BaseModel):
    package_preset_code: str | None = Field(default=None, max_length=40)
    weight_kg: float | None = Field(default=None, gt=0, le=150)
    length_cm: float | None = Field(default=None, gt=0, le=300)
    breadth_cm: float | None = Field(default=None, gt=0, le=300)
    height_cm: float | None = Field(default=None, gt=0, le=300)
    override_reason: str = Field(..., min_length=3, max_length=400)

    @field_validator("override_reason")
    @classmethod
    def clean_reason(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 3:
            raise ValueError("Please provide a reason for the shipping override (at least 3 characters).")
        return cleaned

    @model_validator(mode="after")
    def require_any_override(self) -> "ShippingOverrideRequest":
        if not any(
            v is not None
            for v in (
                self.package_preset_code,
                self.weight_kg,
                self.length_cm,
                self.breadth_cm,
                self.height_cm,
            )
        ):
            raise ValueError("Provide a package preset, weight, or dimension value to override.")
        return self


class CourierBillingAdjustmentRequest(BaseModel):
    billed_freight_charge: float = Field(..., ge=0, le=100000)
    additional_weight_charge: float = Field(default=0.0, ge=0, le=100000)
    rto_charge: float = Field(default=0.0, ge=0, le=100000)
    cod_fee_actual: float = Field(default=0.0, ge=0, le=100000)
    other_adjustment: float = Field(default=0.0, ge=-50000, le=100000)
    reconciliation_note: str | None = Field(default=None, max_length=500)


class CreateShipmentAdminRequest(BaseModel):
    courier_company_id: int | None = None
    courier_override_reason: str | None = Field(default=None, max_length=400)
    package_preset_code: str | None = Field(default=None, max_length=40)
    weight_kg: float | None = Field(default=None, gt=0, le=150)
    length_cm: float | None = Field(default=None, gt=0, le=300)
    breadth_cm: float | None = Field(default=None, gt=0, le=300)
    height_cm: float | None = Field(default=None, gt=0, le=300)
    override_reason: str | None = Field(default=None, max_length=400)
    generate_manifest: bool = True

    @model_validator(mode="after")
    def require_reason_for_override(self) -> "CreateShipmentAdminRequest":
        has_pkg_override = any(
            v is not None
            for v in (
                self.package_preset_code,
                self.weight_kg,
                self.length_cm,
                self.breadth_cm,
                self.height_cm,
            )
        )
        if has_pkg_override:
            reason = (self.override_reason or "").strip()
            if len(reason) < 3:
                raise ValueError(
                    "An override_reason (at least 3 characters) is required when manually overriding weight, dimensions, or package preset."
                )
            self.override_reason = reason
        if self.courier_override_reason is not None:
            self.courier_override_reason = self.courier_override_reason.strip() or None
        return self
