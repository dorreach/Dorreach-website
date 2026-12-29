import re

from pydantic import BaseModel, Field, field_validator

from app.modules.contact.models import CONTACT_CATEGORIES, LeadStatus
from app.shared.validators import normalize_email, normalize_phone

_DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")


class CreateContactMessageRequest(BaseModel):
    category: str = Field(default=CONTACT_CATEGORIES[0])
    name: str = Field(..., min_length=2, max_length=120)
    phone: str = Field(..., min_length=10, max_length=20)
    email: str | None = None
    city: str | None = Field(default=None, max_length=120)
    message: str = Field(..., min_length=5, max_length=3000)
    website: str | None = Field(default=None, max_length=200)  # honeypot

    @field_validator("category")
    @classmethod
    def validate_category(cls, value: str) -> str:
        cleaned = value.strip()
        if cleaned not in CONTACT_CATEGORIES:
            raise ValueError("Please select a valid contact category.")
        return cleaned

    @field_validator("name", "message")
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

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: str | None) -> str | None:
        if value is None or not value.strip():
            return None
        return normalize_email(value)


class UpdateContactAdminRequest(BaseModel):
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
