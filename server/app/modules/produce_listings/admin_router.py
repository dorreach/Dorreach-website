from fastapi import APIRouter, Depends, Query
from fastapi.responses import FileResponse
from pymongo.asynchronous.database import AsyncDatabase

from app.core.database import get_db
from app.core.dependencies import CurrentUser, require_admin
from app.modules.produce_listings.schemas import UpdateProduceAdminRequest
from app.modules.produce_listings.service import ProduceListingsService
from app.shared.csv_export import build_csv_response
from app.shared.responses import ok

router = APIRouter(prefix="/admin/produce-listings", tags=["Admin Produce Listings"])


@router.get("")
async def list_produce_listings(
    status: str | None = Query(default=None),
    supplier_type: str | None = Query(default=None),
    search: str | None = Query(default=None),
    date_from: str | None = Query(default=None),
    date_to: str | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = ProduceListingsService(db)
    items, meta = await service.list_admin(
        status=status,
        supplier_type=supplier_type,
        search=search,
        date_from=date_from,
        date_to=date_to,
        page=page,
        limit=limit,
    )
    return ok(items, meta=meta)


@router.get("/export")
async def export_produce_listings_csv(
    status: str | None = Query(default=None),
    supplier_type: str | None = Query(default=None),
    search: str | None = Query(default=None),
    date_from: str | None = Query(default=None),
    date_to: str | None = Query(default=None),
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = ProduceListingsService(db)
    filename, headers, rows = await service.export_admin_csv_data(
        status=status,
        supplier_type=supplier_type,
        search=search,
        date_from=date_from,
        date_to=date_to,
    )
    return build_csv_response(filename, headers, rows)


@router.get("/{listing_id}")
async def get_produce_listing_detail(
    listing_id: str,
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = ProduceListingsService(db)
    return ok(await service.get_admin_detail(listing_id))


@router.get("/{listing_id}/photos/{slot}")
async def get_produce_listing_photo(
    listing_id: str,
    slot: int,
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = ProduceListingsService(db)
    file_path, mime_type = await service.get_private_photo_file(listing_id, slot)
    return FileResponse(path=str(file_path), media_type=mime_type)


@router.patch("/{listing_id}")
async def update_produce_listing(
    listing_id: str,
    payload: UpdateProduceAdminRequest,
    admin: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = ProduceListingsService(db)
    return ok(await service.update_admin(listing_id, payload, admin))
