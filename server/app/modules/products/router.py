from typing import Literal

from fastapi import APIRouter, Depends, Query
from pymongo.asynchronous.database import AsyncDatabase

from app.core.database import get_db
from app.modules.products.service import ProductsService
from app.shared.responses import ok

router = APIRouter(prefix="/products", tags=["Products"])


@router.get("")
async def list_public_products(
    search: str | None = Query(default=None, max_length=120),
    category: str | None = Query(default=None, max_length=120),
    featured: bool | None = Query(default=None),
    in_stock: bool | None = Query(default=None),
    sort: Literal["featured", "newest", "price_asc", "price_desc", "name_asc"] = Query(default="featured"),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
    db: AsyncDatabase = Depends(get_db),
):
    service = ProductsService(db)
    items, meta = await service.list_public(
        search=search,
        category=category,
        featured=featured,
        in_stock=in_stock,
        sort=sort,
        page=page,
        limit=limit,
    )
    return ok(items, meta=meta)


@router.get("/{slug}")
async def get_public_product(
    slug: str,
    db: AsyncDatabase = Depends(get_db),
):
    service = ProductsService(db)
    product = await service.get_public_by_slug(slug)
    return ok(product)
