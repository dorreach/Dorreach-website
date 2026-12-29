from typing import Literal

from fastapi import APIRouter, Depends, File, Query, UploadFile, status
from pymongo.asynchronous.database import AsyncDatabase

from app.core.database import get_db
from app.core.dependencies import CurrentUser, require_admin
from app.modules.products.schemas import (
    ProductCreateRequest,
    ProductStatusUpdateRequest,
    ProductUpdateRequest,
    VariantStockUpdateRequest,
)
from app.modules.products.service import ProductsService
from app.shared.responses import ok
from app.shared.storage import get_storage_backend

router = APIRouter(prefix="/admin/products", tags=["Admin Products"])


@router.get("")
async def list_admin_products(
    search: str | None = Query(default=None, max_length=120),
    category: str | None = Query(default=None, max_length=120),
    active: bool | None = Query(default=None),
    featured: bool | None = Query(default=None),
    low_stock: bool = Query(default=False),
    threshold: int = Query(default=10, ge=0, le=10000),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = ProductsService(db)
    items, meta = await service.list_admin(
        search=search,
        category=category,
        active=active,
        featured=featured,
        low_stock=low_stock,
        low_stock_threshold=threshold,
        page=page,
        limit=limit,
    )
    return ok(items, meta=meta)


@router.get("/stock")
async def list_stock_overview(
    filter_mode: Literal["all", "low", "out"] = Query(default="all"),
    threshold: int = Query(default=10, ge=0, le=10000),
    search: str | None = Query(default=None, max_length=120),
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = ProductsService(db)
    rows = await service.list_stock_overview(
        filter_mode=filter_mode,
        threshold=threshold,
        search=search,
    )
    return ok(rows)


@router.post("/upload-image")
async def upload_product_image(
    file: UploadFile = File(...),
    _: CurrentUser = Depends(require_admin),
):
    storage = get_storage_backend()
    url = await storage.save_image(file, subdir="products")
    return ok({"url": url})


@router.post("/upload-video")
async def upload_product_video(
    file: UploadFile = File(...),
    _: CurrentUser = Depends(require_admin),
):
    storage = get_storage_backend()
    result = await storage.save_video(file, subdir="videos")
    return ok(
        {
            "url": result.url,
            "original_size_bytes": result.original_size_bytes,
            "final_size_bytes": result.final_size_bytes,
            "compressed": result.compressed,
        }
    )


@router.get("/{product_id}")
async def get_admin_product(
    product_id: str,
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = ProductsService(db)
    product = await service.get_admin_by_id(product_id)
    return ok(product)


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_product(
    payload: ProductCreateRequest,
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = ProductsService(db)
    created = await service.create(payload)
    return ok(created)


@router.patch("/{product_id}")
async def update_product(
    product_id: str,
    payload: ProductUpdateRequest,
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = ProductsService(db)
    updated = await service.update(product_id, payload)
    return ok(updated)


@router.patch("/{product_id}/status")
async def update_product_status(
    product_id: str,
    payload: ProductStatusUpdateRequest,
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = ProductsService(db)
    updated = await service.update_status(product_id, payload)
    return ok(updated)


@router.patch("/{product_id}/variants/{sku}/stock")
async def update_variant_stock(
    product_id: str,
    sku: str,
    payload: VariantStockUpdateRequest,
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = ProductsService(db)
    updated = await service.update_variant_stock(product_id, sku, payload)
    return ok(updated)
