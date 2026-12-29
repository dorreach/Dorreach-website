import re

from pydantic import BaseModel, Field, field_validator

from app.core.language_config import LANGUAGE_BY_CODE
from app.modules.users.models import UserRole
from app.shared.validators import normalize_email, normalize_phone

_PINCODE_RE = re.compile(r"^\d{6}$")


class UserPublic(BaseModel):
    id: str
    name: str
    email: str | None = None
    phone: str | None = None
    role: UserRole
    is_blocked: bool = False
    preferred_language: str | None = None
    created_at: str | None = None
    updated_at: str | None = None


class UpdateProfileRequest(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=100)
    email: str | None = None
    phone: str | None = None
    preferred_language: str | None = None

    @field_validator("preferred_language")
    @classmethod
    def clean_language(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip().lower().split("-")[0]
        if cleaned not in LANGUAGE_BY_CODE:
            raise ValueError(f"Unsupported language '{value}'.")
        return cleaned

    @field_validator("name")
    @classmethod
    def clean_name(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise ValueError("Name must be at least 2 characters.")
        return cleaned

    @field_validator("email")
    @classmethod
    def clean_email(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return normalize_email(value)

    @field_validator("phone")
    @classmethod
    def clean_phone(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return normalize_phone(value)


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(..., min_length=1, max_length=72)
    new_password: str = Field(..., min_length=8, max_length=72)

    @field_validator("new_password")
    @classmethod
    def check_bytes(cls, value: str) -> str:
        if len(value.encode("utf-8")) > 72:
            raise ValueError("Password must be 72 bytes or fewer.")
        return value


class BlockCustomerRequest(BaseModel):
    is_blocked: bool


class AddressCreateRequest(BaseModel):
    label: str = Field(default="Home", min_length=1, max_length=40)
    recipient_name: str = Field(..., min_length=2, max_length=100)
    phone: str = Field(..., min_length=10, max_length=20)
    line1: str = Field(..., min_length=4, max_length=200)
    line2: str | None = Field(default=None, max_length=200)
    city: str = Field(..., min_length=2, max_length=80)
    district: str | None = Field(default=None, max_length=80)
    state: str = Field(..., min_length=2, max_length=80)
    pincode: str = Field(..., min_length=6, max_length=10)
    email: str | None = None
    landmark: str | None = Field(default=None, max_length=120)
    is_default: bool = False

    @field_validator("phone")
    @classmethod
    def clean_phone(cls, value: str) -> str:
        normalized = normalize_phone(value)
        if not normalized:
            raise ValueError("Please enter a valid 10-digit Indian mobile number.")
        return normalized

    @field_validator("pincode")
    @classmethod
    def clean_pincode(cls, value: str) -> str:
        cleaned = value.strip()
        if not _PINCODE_RE.match(cleaned):
            raise ValueError("PIN code must be exactly 6 digits.")
        return cleaned

    @field_validator("label", "recipient_name", "line1", "city", "state")
    @classmethod
    def strip_required(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be empty.")
        return cleaned


class AddressUpdateRequest(BaseModel):
    label: str | None = Field(default=None, min_length=1, max_length=40)
    recipient_name: str | None = Field(default=None, min_length=2, max_length=100)
    phone: str | None = Field(default=None, min_length=10, max_length=20)
    line1: str | None = Field(default=None, min_length=4, max_length=200)
    line2: str | None = Field(default=None, max_length=200)
    city: str | None = Field(default=None, min_length=2, max_length=80)
    district: str | None = Field(default=None, max_length=80)
    state: str | None = Field(default=None, min_length=2, max_length=80)
    pincode: str | None = Field(default=None, min_length=6, max_length=10)
    email: str | None = None
    landmark: str | None = Field(default=None, max_length=120)
    is_default: bool | None = None

    @field_validator("phone")
    @classmethod
    def clean_phone(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return normalize_phone(value)

    @field_validator("pincode")
    @classmethod
    def clean_pincode(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not _PINCODE_RE.match(cleaned):
            raise ValueError("PIN code must be exactly 6 digits.")
        return cleaned

    @field_validator("email")
    @classmethod
    def clean_email(cls, value: str | None) -> str | None:
        if value is None or not value.strip():
            return None
        return normalize_email(value)
