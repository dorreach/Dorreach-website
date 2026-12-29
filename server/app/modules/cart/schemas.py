from pydantic import BaseModel, Field, field_validator


class AddCartItemRequest(BaseModel):
    product_id: str = Field(..., min_length=1)
    sku: str = Field(..., min_length=2, max_length=64)
    quantity: int = Field(default=1, ge=1, le=99)

    @field_validator("sku")
    @classmethod
    def clean_sku(cls, value: str) -> str:
        return value.strip().upper()


class UpdateCartItemRequest(BaseModel):
    quantity: int = Field(..., ge=0, le=99)


class MergeCartItemInput(BaseModel):
    product_id: str = Field(..., min_length=1)
    sku: str = Field(..., min_length=2, max_length=64)
    quantity: int = Field(..., ge=1, le=99)

    @field_validator("sku")
    @classmethod
    def clean_sku(cls, value: str) -> str:
        return value.strip().upper()


class MergeCartRequest(BaseModel):
    items: list[MergeCartItemInput] = Field(default_factory=list, max_length=100)
