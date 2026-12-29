import re
from typing import Literal

from pydantic import BaseModel, Field, field_validator

from app.modules.enquiries.models import BUYER_TYPES, DELIVERY_TIMELINES, LeadStatus
from app.shared.validators import normalize_phone

_PIN_RE = re.compile(r"^[1-9]\d{5}$")
_DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")


class CreateEnquiryRequest(BaseModel):
    buyer_name: str = Field(..., min_length=2, max_length=120)
    business_name: str = Field(..., min_length=2, max_length=160)
    buyer_type: str = Field(default=BUYER_TYPES[0])
    phone: str = Field(..., min_length=10, max_length=20)
    delivery_city: str = Field(..., min_length=2, max_length=100)
    pin_code: str = Field(..., min_length=6, max_length=6)
    required_products: str = Field(..., min_length=2, max_length=300)
    required_quantity: str = Field(..., min_length=1, max_length=100)
    delivery_timeline: str = Field(default=DELIVERY_TIMELINES[1])
    additional_requirements: str | None = Field(default=None, max_length=2000)
    source: Literal["catalog", "direct"] = "direct"
    listing_code: str | None = Field(default=None, max_length=40)
    website: str | None = Field(default=None, max_length=200)  # honeypot

    @field_validator("buyer_name", "business_name", "delivery_city", "required_products", "required_quantity")
    @classmethod
    def strip_required(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("This field is required.")
        return cleaned

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, value: str) -> str:
        normalized = normalize_phone(value)
        if not normalized:
            raise ValueError("Please enter a valid 10-digit Indian mobile number.")
        return normalized

    @field_validator("pin_code")
    @classmethod
    def validate_pin(cls, value: str) -> str:
        cleaned = value.strip()
        if not _PIN_RE.match(cleaned):
            raise ValueError("Please enter a valid 6-digit Indian PIN code.")
        return cleaned

    @field_validator("buyer_type")
    @classmethod
    def validate_buyer_type(cls, value: str) -> str:
        cleaned = value.strip()
        if cleaned not in BUYER_TYPES:
            raise ValueError("Please select a valid buyer type.")
        return cleaned

    @field_validator("delivery_timeline")
    @classmethod
    def validate_timeline(cls, value: str) -> str:
        cleaned = value.strip()
        if cleaned not in DELIVERY_TIMELINES:
            raise ValueError("Please select a valid delivery timeline.")
        return cleaned

    @field_validator("listing_code")
    @classmethod
    def clean_listing_code(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip().upper()
        return cleaned or None


class UpdateEnquiryAdminRequest(BaseModel):
    status: LeadStatus | None = None
    follow_up_date: str | None = None
    internal_note: str | None = Field(default=None, max_length=1500)
    status_note: str | None = Field(default=None, max_length=500)

    @field_validator("follow_up_date")
    @classmethod
    def validate_follow_up(cls, value: str | None) -> str | None:
        if value is None or value == "":
            return None
        cleaned = value.strip()
        if not _DATE_RE.match(cleaned):
            raise ValueError("Follow-up date must be in YYYY-MM-DD format.")
        return cleaned
