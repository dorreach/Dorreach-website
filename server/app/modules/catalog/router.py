from fastapi import APIRouter, Depends, Query
from pymongo.asynchronous.database import AsyncDatabase

from app.core.database import get_db
from app.modules.catalog.service import CatalogService
from app.shared.responses import ok

router = APIRouter(prefix="/catalog", tags=["Live Catalog"])


@router.get("/filters")
async def get_catalog_filters(
    state: str | None = Query(default=None),
    db: AsyncDatabase = Depends(get_db),
):
    service = CatalogService(db)
    return ok(await service.get_public_filters(state=state))


@router.get("")
async def list_public_catalog(
    availability: str | None = Query(default=None),
    readiness_status: str | None = Query(default=None),
    business_purpose: str | None = Query(default=None),
    crop_category: str | None = Query(default=None),
    quality_processing: str | None = Query(default=None),
    state: str | None = Query(default=None),
    district: str | None = Query(default=None),
    search: str | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=50, ge=1, le=100),
    db: AsyncDatabase = Depends(get_db),
):
    service = CatalogService(db)
    items, meta = await service.list_public(
        availability=availability,
        readiness_status=readiness_status,
        business_purpose=business_purpose,
        crop_category=crop_category,
        quality_processing=quality_processing,
        state=state,
        district=district,
        search=search,
        page=page,
        limit=limit,
    )
    return ok(items, meta=meta)


@router.get("/{listing_code}")
async def get_public_catalog_item(
    listing_code: str,
    db: AsyncDatabase = Depends(get_db),
):
    service = CatalogService(db)
    return ok(await service.get_public_by_code(listing_code))
