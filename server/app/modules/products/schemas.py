from pydantic import BaseModel, Field, field_validator, model_validator

from app.shared.shipping_calculator import PACKAGING_TYPES, SHIPPING_CATEGORIES
from app.shared.validators import slugify


def _validate_enum_opt(value: str | None, allowed: tuple[str, ...], label: str) -> str | None:
    if value is None or not value.strip():
        return None
    cleaned = value.strip().upper()
    if cleaned not in allowed:
        raise ValueError(f"Invalid {label} '{value}'. Allowed: {', '.join(allowed)}.")
    return cleaned


class NutritionRowInput(BaseModel):
    nutrient: str = Field(..., min_length=1, max_length=120)
    per_100g: str = Field(..., min_length=1, max_length=60)
    note: str | None = Field(default=None, max_length=120)


class ProductVariantInput(BaseModel):
    sku: str = Field(..., min_length=2, max_length=64)
    pack_size: str = Field(..., min_length=1, max_length=40)
    label: str = Field(..., min_length=1, max_length=80)
    price: float = Field(..., gt=0)
    mrp: float | None = Field(default=None, ge=0)
    stock: int = Field(default=0)
    net_weight_grams: int | None = Field(default=None, ge=1, le=100000)
    packaging_weight_grams: int | None = Field(default=None, ge=0, le=50000)
    final_packed_weight_grams: int | None = Field(default=None, ge=1, le=150000)
    weight_grams: int | None = Field(default=None, ge=1, le=150000)
    length_cm: float | None = Field(default=None, gt=0, le=300)
    breadth_cm: float | None = Field(default=None, gt=0, le=300)
    height_cm: float | None = Field(default=None, gt=0, le=300)
    active: bool = True

    @model_validator(mode="after")
    def validate_variant_weights(self) -> "ProductVariantInput":
        if (
            self.final_packed_weight_grams is not None
            and self.net_weight_grams is not None
            and self.final_packed_weight_grams < self.net_weight_grams
        ):
            raise ValueError(
                f"Variant '{self.sku}': final packed weight cannot be less than net product weight."
            )
        return self

    @field_validator("sku")
    @classmethod
    def clean_sku(cls, value: str) -> str:
        cleaned = value.strip().upper()
        if len(cleaned) < 2:
            raise ValueError("SKU must be at least 2 characters.")
        return cleaned

    @field_validator("pack_size", "label")
    @classmethod
    def strip_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be empty.")
        return cleaned

    @field_validator("price", "mrp")
    @classmethod
    def round_money(cls, value: float | None) -> float | None:
        if value is None:
            return None
        return round(float(value), 2)


class ProductCreateRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=160)
    slug: str | None = Field(default=None, max_length=180)
    subtitle: str | None = Field(default=None, max_length=200)
    badge: str | None = Field(default=None, max_length=60)
    short_description: str = Field(default="", max_length=400)
    description: str = Field(default="", max_length=4000)
    category_id: str = Field(..., min_length=1)
    images: list[str] = Field(default_factory=list)
    videos: list[str] = Field(default_factory=list)
    gallery_captions: list[str] = Field(default_factory=list)
    variants: list[ProductVariantInput] = Field(..., min_length=1)
    default_pack_size: str | None = Field(default=None, max_length=40)
    active: bool = True
    featured: bool = False
    featured_order: int | None = Field(default=None, ge=0, le=9999)
    ingredients: list[str] = Field(default_factory=list)
    sourcing_details: str = Field(default="", max_length=1500)
    processing_info: str = Field(default="", max_length=1500)
    storage_instructions: str = Field(default="", max_length=1500)
    nutrition_per_100g: list[NutritionRowInput] = Field(default_factory=list)
    highlights: list[str] = Field(default_factory=list)
    related_slugs: list[str] = Field(default_factory=list)
    hsn_code: str = Field(default="", max_length=16)
    gst_rate: float = Field(default=0.0, ge=0.0, le=28.0)
    gst_inclusive: bool = True
    net_weight_grams: int | None = Field(default=None, ge=1, le=100000)
    packaging_weight_grams: int | None = Field(default=None, ge=0, le=50000)
    final_packed_weight_grams: int | None = Field(default=None, ge=1, le=150000)
    weight_grams: int | None = Field(default=None, ge=1, le=150000)
    length_cm: float | None = Field(default=None, gt=0, le=300)
    breadth_cm: float | None = Field(default=None, gt=0, le=300)
    height_cm: float | None = Field(default=None, gt=0, le=300)
    packaging_type: str | None = Field(default=None, max_length=40)
    shipping_category: str | None = Field(default=None, max_length=40)
    fragile_or_liquid: bool = False

    @field_validator("packaging_type")
    @classmethod
    def check_packaging_type(cls, value: str | None) -> str | None:
        return _validate_enum_opt(value, PACKAGING_TYPES, "packaging_type")

    @field_validator("shipping_category")
    @classmethod
    def check_shipping_category(cls, value: str | None) -> str | None:
        return _validate_enum_opt(value, SHIPPING_CATEGORIES, "shipping_category")

    @model_validator(mode="after")
    def validate_packed_weight(self) -> "ProductCreateRequest":
        if (
            self.final_packed_weight_grams is not None
            and self.net_weight_grams is not None
            and self.final_packed_weight_grams < self.net_weight_grams
        ):
            raise ValueError("Final packed weight cannot be less than net product weight.")
        return self

    @field_validator("name")
    @classmethod
    def clean_name(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise ValueError("Product name must be at least 2 characters.")
        return cleaned

    @field_validator("slug")
    @classmethod
    def clean_slug(cls, value: str | None) -> str | None:
        if value is None or not value.strip():
            return None
        cleaned = slugify(value)
        if not cleaned:
            raise ValueError("Invalid product slug.")
        return cleaned

    @model_validator(mode="after")
    def unique_skus(self) -> "ProductCreateRequest":
        seen: set[str] = set()
        for variant in self.variants:
            if variant.sku in seen:
                raise ValueError(f"Duplicate SKU '{variant.sku}' in variants.")
            seen.add(variant.sku)
        return self


class ProductUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=160)
    slug: str | None = Field(default=None, max_length=180)
    subtitle: str | None = Field(default=None, max_length=200)
    badge: str | None = Field(default=None, max_length=60)
    short_description: str | None = Field(default=None, max_length=400)
    description: str | None = Field(default=None, max_length=4000)
    category_id: str | None = None
    images: list[str] | None = None
    videos: list[str] | None = None
    gallery_captions: list[str] | None = None
    variants: list[ProductVariantInput] | None = Field(default=None, min_length=1)
    default_pack_size: str | None = Field(default=None, max_length=40)
    active: bool | None = None
    featured: bool | None = None
    featured_order: int | None = Field(default=None, ge=0, le=9999)
    ingredients: list[str] | None = None
    sourcing_details: str | None = Field(default=None, max_length=1500)
    processing_info: str | None = Field(default=None, max_length=1500)
    storage_instructions: str | None = Field(default=None, max_length=1500)
    nutrition_per_100g: list[NutritionRowInput] | None = None
    highlights: list[str] | None = None
    related_slugs: list[str] | None = None
    hsn_code: str | None = Field(default=None, max_length=16)
    gst_rate: float | None = Field(default=None, ge=0.0, le=28.0)
    gst_inclusive: bool | None = None
    net_weight_grams: int | None = Field(default=None, ge=1, le=100000)
    packaging_weight_grams: int | None = Field(default=None, ge=0, le=50000)
    final_packed_weight_grams: int | None = Field(default=None, ge=1, le=150000)
    weight_grams: int | None = Field(default=None, ge=1, le=150000)
    length_cm: float | None = Field(default=None, gt=0, le=300)
    breadth_cm: float | None = Field(default=None, gt=0, le=300)
    height_cm: float | None = Field(default=None, gt=0, le=300)
    packaging_type: str | None = Field(default=None, max_length=40)
    shipping_category: str | None = Field(default=None, max_length=40)
    fragile_or_liquid: bool | None = None

    @field_validator("packaging_type")
    @classmethod
    def check_packaging_type(cls, value: str | None) -> str | None:
        return _validate_enum_opt(value, PACKAGING_TYPES, "packaging_type")

    @field_validator("shipping_category")
    @classmethod
    def check_shipping_category(cls, value: str | None) -> str | None:
        return _validate_enum_opt(value, SHIPPING_CATEGORIES, "shipping_category")

    @field_validator("slug")
    @classmethod
    def clean_slug(cls, value: str | None) -> str | None:
        if value is None:
            return None
        if not value.strip():
            raise ValueError("Slug cannot be empty.")
        cleaned = slugify(value)
        if not cleaned:
            raise ValueError("Invalid product slug.")
        return cleaned

    @model_validator(mode="after")
    def unique_skus(self) -> "ProductUpdateRequest":
        if self.variants is not None:
            seen: set[str] = set()
            for variant in self.variants:
                if variant.sku in seen:
                    raise ValueError(f"Duplicate SKU '{variant.sku}' in variants.")
                seen.add(variant.sku)
        return self


class ProductStatusUpdateRequest(BaseModel):
    active: bool | None = None
    featured: bool | None = None


class VariantStockUpdateRequest(BaseModel):
    stock: int | None = Field(default=None, ge=0)
    delta: int | None = None

    @model_validator(mode="after")
    def require_stock_or_delta(self) -> "VariantStockUpdateRequest":
        if (self.stock is None) == (self.delta is None):
            raise ValueError("Provide either 'stock' (absolute) or 'delta' (relative adjustment).")
        return self
