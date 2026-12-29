import math
from typing import Any, Generic, TypeVar

from pydantic import BaseModel, Field

T = TypeVar("T")


class PageParams(BaseModel):
    page: int = Field(default=1, ge=1)
    limit: int = Field(default=20, ge=1, le=100)

    @property
    def skip(self) -> int:
        return (self.page - 1) * self.limit


class PaginationMeta(BaseModel):
    page: int
    limit: int
    total: int
    total_pages: int


def build_pagination_meta(page: int, limit: int, total: int) -> dict[str, int]:
    total_pages = math.ceil(total / limit) if total > 0 else 1
    return {
        "page": page,
        "limit": limit,
        "total": total,
        "total_pages": total_pages,
    }


class PaginatedData(BaseModel, Generic[T]):
    items: list[T]
    meta: PaginationMeta


def serialize_pagination(items: list[Any], page: int, limit: int, total: int) -> tuple[list[Any], dict[str, int]]:
    return items, build_pagination_meta(page=page, limit=limit, total=total)
