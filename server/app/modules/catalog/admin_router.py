from fastapi import APIRouter, Depends, File, Query, UploadFile, status
from pymongo.asynchronous.database import AsyncDatabase

from app.core.database import get_db
from app.core.dependencies import CurrentUser, require_admin
from app.modules.catalog.schemas import CreateCatalogRequest, UpdateCatalogRequest
from app.modules.catalog.service import CatalogService
from app.shared.responses import ok

router = APIRouter(prefix="/admin/catalog", tags=["Admin Live Catalog"])


@router.post("/upload-photo", status_code=status.HTTP_201_CREATED)
async def upload_catalog_photo(
    file: UploadFile = File(...),
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = CatalogService(db)
    url = await service.upload_public_photo(file)
    return ok({"url": url})


@router.get("")
async def list_admin_catalog(
    availability: str | None = Query(default=None),
    crop_category: str | None = Query(default=None),
    active: bool | None = Query(default=None),
    search: str | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = CatalogService(db)
    items, meta = await service.list_admin(
        availability=availability,
        crop_category=crop_category,
        active=active,
        search=search,
        page=page,
        limit=limit,
    )
    return ok(items, meta=meta)


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_catalog_listing(
    payload: CreateCatalogRequest,
    admin: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = CatalogService(db)
    return ok(await service.create_admin(payload, admin))


@router.get("/{catalog_id}")
async def get_admin_catalog_item(
    catalog_id: str,
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = CatalogService(db)
    return ok(await service.get_admin_by_id(catalog_id))


@router.patch("/{catalog_id}")
async def update_catalog_listing(
    catalog_id: str,
    payload: UpdateCatalogRequest,
    admin: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = CatalogService(db)
    return ok(await service.update_admin(catalog_id, payload, admin))


@router.delete("/{catalog_id}")
async def delete_catalog_listing(
    catalog_id: str,
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = CatalogService(db)
    await service.delete_admin(catalog_id)
    return ok({"deleted": True})
