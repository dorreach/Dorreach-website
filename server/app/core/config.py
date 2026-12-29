from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

SERVER_ROOT = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    """Application settings loaded from server/.env and environment variables."""

    model_config = SettingsConfigDict(
        env_file=SERVER_ROOT / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    # App
    app_name: str = "DorReach API"
    app_env: Literal["development", "testing", "production"] = "development"
    debug: bool = False
    api_prefix: str = "/api/v1"

    # Server & CORS
    host: str = "127.0.0.1"
    port: int = 8000
    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"
    public_base_url: str = "http://localhost:8000"

    # MongoDB
    mongodb_uri: str = "mongodb://localhost:27017"
    mongodb_db_name: str = "dorreach"

    # JWT & Refresh Cookie
    jwt_secret_key: str = Field(..., min_length=16)
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 15
    refresh_token_expire_days: int = 7
    refresh_cookie_name: str = "dorreach_refresh_token"
    refresh_cookie_secure: bool = False
    refresh_cookie_samesite: Literal["lax", "strict", "none"] = "lax"

    # Rate Limiting
    login_rate_limit_max_attempts: int = 5
    login_rate_limit_window_seconds: int = 60
    lead_rate_limit_max_attempts: int = 5
    lead_rate_limit_window_seconds: int = 60
    produce_photo_rate_limit_max_attempts: int = 10

    # Storage
    storage_backend: Literal["local", "s3"] = "local"
    uploads_dir: str = "uploads"
    private_uploads_dir: str = "private_uploads"
    max_upload_size_bytes: int = 5 * 1024 * 1024
    max_video_upload_size_bytes: int = 50 * 1024 * 1024
    max_raw_video_upload_size_bytes: int = 500 * 1024 * 1024

    # Offline Translation (NLLB-200 CT2 INT8)
    translation_model_dir: str = "models/nllb-200-ct2-int8"
    translation_enabled: bool = True
    translation_beam_size: int = 1
    translation_max_text_length: int = 4000
    translation_max_batch_size: int = 100

    # Seed Admin
    seed_admin_name: str = "DorReach Admin"
    seed_admin_email: str = "admin@dorreachfarms.com"
    seed_admin_phone: str = "9876543210"
    seed_admin_password: str = "ChangeMe@12345"

    # Razorpay Payment Gateway (server-side secrets — never expose via API except public key_id)
    razorpay_key_id: str = ""
    razorpay_key_secret: str = ""
    razorpay_webhook_secret: str = ""
    razorpay_api_base_url: str = "https://api.razorpay.com/v1"

    # Shiprocket Shipping Integration (server-side secrets)
    shiprocket_email: str = ""
    shiprocket_password: str = ""
    shiprocket_webhook_secret: str = ""
    shiprocket_api_base_url: str = "https://apiv2.shiprocket.in/v1/external"

    # Pickup & Seller GST Defaults
    pickup_location: str = "Primary"
    pickup_pincode: str = "500081"
    seller_gstin: str = ""
    seller_business_name: str = "DorReach"
    seller_business_address: str = "Madhapur, Hyderabad, Telangana 500081, India"
    seller_state: str = "Telangana"
    seller_state_code: str = "36"

    # Outbound API timeouts (seconds)
    external_api_timeout_seconds: float = 15.0

    @field_validator("api_prefix")
    @classmethod
    def normalize_prefix(cls, value: str) -> str:
        cleaned = "/" + value.strip().strip('"').strip("'").strip("/")
        return "" if cleaned == "/" else cleaned

    @property
    def cors_origin_list(self) -> list[str]:
        origins: list[str] = []
        raw = self.cors_origins.strip()
        if raw.startswith("[") and raw.endswith("]"):
            # Support accidental JSON-array style values in hosting dashboards
            raw = raw[1:-1]
        for part in raw.split(","):
            origin = part.strip().strip('"').strip("'").strip().rstrip("/")
            if not origin or origin == "*":
                continue
            if origin not in origins:
                origins.append(origin)
        return origins

    @property
    def uploads_path(self) -> Path:
        raw = Path(self.uploads_dir)
        return raw if raw.is_absolute() else (SERVER_ROOT / raw).resolve()

    @property
    def private_uploads_path(self) -> Path:
        raw = Path(self.private_uploads_dir)
        return raw if raw.is_absolute() else (SERVER_ROOT / raw).resolve()

    @property
    def refresh_cookie_path(self) -> str:
        return f"{self.api_prefix}/auth"

    @property
    def is_razorpay_configured(self) -> bool:
        return bool(self.razorpay_key_id.strip() and self.razorpay_key_secret.strip())

    @property
    def is_razorpay_webhook_configured(self) -> bool:
        return bool(self.razorpay_webhook_secret.strip())

    @property
    def is_shiprocket_configured(self) -> bool:
        return bool(self.shiprocket_email.strip() and self.shiprocket_password.strip())

    @property
    def is_shiprocket_webhook_configured(self) -> bool:
        return bool(self.shiprocket_webhook_secret.strip())


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
