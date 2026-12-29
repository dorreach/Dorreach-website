import re

from pydantic import BaseModel, Field, field_validator

from app.modules.produce_listings.models import (
    STOCK_STATUS_OPTIONS,
    SUPPLIER_TYPES,
    ProduceStatus,
)
from app.shared.validators import normalize_phone

_DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")


class CreateProduceListingRequest(BaseModel):
    supplier_type: str
    supplier_name: str = Field(..., min_length=2, max_length=160)
    contact_person: str | None = Field(default=None, max_length=120)
    phone: str = Field(..., min_length=10, max_length=20)
    state: str = Field(..., min_length=2, max_length=80)
    district: str = Field(..., min_length=2, max_length=100)
    mandal: str | None = Field(default=None, max_length=100)
    village: str | None = Field(default=None, max_length=100)
    crop: str = Field(..., min_length=2, max_length=120)
    variety: str = Field(..., min_length=2, max_length=140)
    stock_status: str = Field(default=STOCK_STATUS_OPTIONS[0])
    availability_date: str | None = None
    quantity: str = Field(..., min_length=1, max_length=100)
    bag_size: str | None = Field(default="50 kg PP Bag", max_length=100)
    moq: str = Field(..., min_length=1, max_length=100)
    moisture: str = Field(..., min_length=1, max_length=80)
    broken_or_kernel: str | None = Field(default=None, max_length=120)
    processing_details: str | None = Field(default="Farm Graded / Cleaned", max_length=1000)
    photo_1_id: str = Field(..., min_length=8, max_length=80)
    photo_2_id: str = Field(..., min_length=8, max_length=80)
    website: str | None = Field(default=None, max_length=200)  # honeypot

    @field_validator("supplier_type")
    @classmethod
    def validate_supplier_type(cls, value: str) -> str:
        cleaned = value.strip()
        if cleaned not in SUPPLIER_TYPES:
            raise ValueError("Please select a valid supplier type.")
        return cleaned

    @field_validator("stock_status")
    @classmethod
    def validate_stock_status(cls, value: str) -> str:
        cleaned = value.strip()
        if cleaned not in STOCK_STATUS_OPTIONS:
            raise ValueError("Please select a valid stock status.")
        return cleaned

    @field_validator("supplier_name", "state", "district", "crop", "variety", "quantity", "moq", "moisture")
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

    @field_validator("availability_date")
    @classmethod
    def validate_avail_date(cls, value: str | None) -> str | None:
        if value is None or not value.strip():
            return None
        cleaned = value.strip()
        if not _DATE_RE.match(cleaned):
            raise ValueError("Availability date must be in YYYY-MM-DD format.")
        return cleaned


class UpdateProduceAdminRequest(BaseModel):
    status: ProduceStatus | None = None
    rejection_reason: str | None = Field(default=None, max_length=1000)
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
