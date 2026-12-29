from pydantic import BaseModel, Field, field_validator

from app.modules.catalog.models import (
    AVAILABILITY_OPTIONS,
    CROP_CATEGORIES,
    QUALITY_PROCESSING_OPTIONS,
    READINESS_OPTIONS,
    SUPPLIER_TYPES,
)


class CatalogPhotoSchema(BaseModel):
    url: str = Field(..., min_length=1, max_length=500)
    caption: str = Field(default="", max_length=200)
    verification_note: str = Field(default="", max_length=500)

    @field_validator("url")
    @classmethod
    def check_url(cls, value: str) -> str:
        cleaned = value.strip()
        if not (
            cleaned.startswith("/uploads/")
            or cleaned.startswith("https://")
            or cleaned.startswith("http://")
        ):
            raise ValueError("Photo URL must start with /uploads/, https://, or http://.")
        return cleaned


class CropSpecTranslationSchema(BaseModel):
    title: str = Field(..., min_length=2, max_length=160)
    variety_label: str = Field(default="", max_length=160)
    summary: str = Field(..., min_length=2, max_length=500)
    quality_note: str = Field(default="", max_length=240)
    processing_note: str = Field(default="", max_length=240)


class CatalogTranslationsSchema(BaseModel):
    en: CropSpecTranslationSchema
    hi: CropSpecTranslationSchema | None = None
    te: CropSpecTranslationSchema | None = None
    ta: CropSpecTranslationSchema | None = None
    ml: CropSpecTranslationSchema | None = None
    kn: CropSpecTranslationSchema | None = None


class CreateCatalogRequest(BaseModel):
    source_produce_listing_id: str | None = None
    copy_source_photos: bool = False
    active: bool = True
    availability: str
    readiness_status: str
    supplier_type: str
    crop_category: str
    crop_name: str = Field(..., min_length=2, max_length=160)
    variety: str = Field(..., min_length=2, max_length=160)
    business_use: str = Field(..., min_length=2, max_length=200)
    quality_processing: str
    moisture_percent: str = Field(..., min_length=1, max_length=80)
    broken_or_kernel_count: str = Field(default="", max_length=120)
    bag_size: str = Field(..., min_length=1, max_length=120)
    total_quantity: str = Field(..., min_length=1, max_length=120)
    moq: str = Field(..., min_length=1, max_length=120)
    village: str = Field(default="", max_length=120)
    mandal: str = Field(default="", max_length=120)
    district: str = Field(..., min_length=2, max_length=120)
    state: str = Field(..., min_length=2, max_length=100)
    harvest_window: str = Field(default="", max_length=160)
    photos: list[CatalogPhotoSchema] = Field(default_factory=list)
    translations: CatalogTranslationsSchema

    @field_validator("availability")
    @classmethod
    def check_avail(cls, v: str) -> str:
        if v not in AVAILABILITY_OPTIONS:
            raise ValueError("Invalid availability option.")
        return v

    @field_validator("readiness_status")
    @classmethod
    def check_readiness(cls, v: str) -> str:
        if v not in READINESS_OPTIONS:
            raise ValueError("Invalid readiness status.")
        return v

    @field_validator("supplier_type")
    @classmethod
    def check_supplier(cls, v: str) -> str:
        if v not in SUPPLIER_TYPES:
            raise ValueError("Invalid supplier type.")
        return v

    @field_validator("crop_category")
    @classmethod
    def check_cat(cls, v: str) -> str:
        if v not in CROP_CATEGORIES:
            raise ValueError("Invalid crop category.")
        return v

    @field_validator("quality_processing")
    @classmethod
    def check_quality(cls, v: str) -> str:
        if v not in QUALITY_PROCESSING_OPTIONS:
            raise ValueError("Invalid quality/processing option.")
        return v


class UpdateCatalogRequest(BaseModel):
    active: bool | None = None
    availability: str | None = None
    readiness_status: str | None = None
    supplier_type: str | None = None
    crop_category: str | None = None
    crop_name: str | None = Field(default=None, min_length=2, max_length=160)
    variety: str | None = Field(default=None, min_length=2, max_length=160)
    business_use: str | None = Field(default=None, min_length=2, max_length=200)
    quality_processing: str | None = None
    moisture_percent: str | None = Field(default=None, min_length=1, max_length=80)
    broken_or_kernel_count: str | None = Field(default=None, max_length=120)
    bag_size: str | None = Field(default=None, min_length=1, max_length=120)
    total_quantity: str | None = Field(default=None, min_length=1, max_length=120)
    moq: str | None = Field(default=None, min_length=1, max_length=120)
    village: str | None = Field(default=None, max_length=120)
    mandal: str | None = Field(default=None, max_length=120)
    district: str | None = Field(default=None, min_length=2, max_length=120)
    state: str | None = Field(default=None, min_length=2, max_length=100)
    harvest_window: str | None = Field(default=None, max_length=160)
    photos: list[CatalogPhotoSchema] | None = None
    translations: CatalogTranslationsSchema | None = None
