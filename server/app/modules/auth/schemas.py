from pydantic import BaseModel, Field, field_validator, model_validator

from app.modules.users.schemas import UserPublic
from app.shared.validators import normalize_email, normalize_phone, parse_login_identifier


class RegisterRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: str | None = None
    phone: str | None = None
    password: str = Field(..., min_length=8, max_length=72)

    @field_validator("name")
    @classmethod
    def clean_name(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise ValueError("Name must be at least 2 characters.")
        return cleaned

    @field_validator("email")
    @classmethod
    def clean_email(cls, value: str | None) -> str | None:
        return normalize_email(value)

    @field_validator("phone")
    @classmethod
    def clean_phone(cls, value: str | None) -> str | None:
        return normalize_phone(value)

    @field_validator("password")
    @classmethod
    def check_password_bytes(cls, value: str) -> str:
        if len(value.encode("utf-8")) > 72:
            raise ValueError("Password must be 72 bytes or fewer.")
        return value

    @model_validator(mode="after")
    def require_email_or_phone(self) -> "RegisterRequest":
        if not self.email and not self.phone:
            raise ValueError("Please provide at least an email address or a mobile number.")
        return self


class LoginRequest(BaseModel):
    identifier: str = Field(..., min_length=3, max_length=120)
    password: str = Field(..., min_length=1, max_length=72)

    @field_validator("identifier")
    @classmethod
    def validate_identifier(cls, value: str) -> str:
        # Validate early; parse_login_identifier is called again in service for kind + normalized value.
        parse_login_identifier(value)
        return value.strip()


class AuthTokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
    user: UserPublic
