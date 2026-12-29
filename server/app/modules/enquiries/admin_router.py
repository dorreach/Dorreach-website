from fastapi import APIRouter, Depends, Query
from pymongo.asynchronous.database import AsyncDatabase

from app.core.database import get_db
from app.core.dependencies import CurrentUser, require_admin
from app.modules.enquiries.schemas import UpdateEnquiryAdminRequest
from app.modules.enquiries.service import EnquiriesService
from app.shared.csv_export import build_csv_response
from app.shared.responses import ok

router = APIRouter(prefix="/admin/enquiries", tags=["Admin Enquiries"])


@router.get("")
async def list_enquiries(
    source: str | None = Query(default=None),
    status: str | None = Query(default=None),
    search: str | None = Query(default=None),
    date_from: str | None = Query(default=None),
    date_to: str | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = EnquiriesService(db)
    items, meta = await service.list_admin(
        source=source,
        status=status,
        search=search,
        date_from=date_from,
        date_to=date_to,
        page=page,
        limit=limit,
    )
    return ok(items, meta=meta)


@router.get("/export")
async def export_enquiries_csv(
    source: str | None = Query(default=None),
    status: str | None = Query(default=None),
    search: str | None = Query(default=None),
    date_from: str | None = Query(default=None),
    date_to: str | None = Query(default=None),
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = EnquiriesService(db)
    filename, headers, rows = await service.export_admin_csv_data(
        source=source,
        status=status,
        search=search,
        date_from=date_from,
        date_to=date_to,
    )
    return build_csv_response(filename, headers, rows)


@router.get("/{enquiry_id}")
async def get_enquiry_detail(
    enquiry_id: str,
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = EnquiriesService(db)
    return ok(await service.get_admin_detail(enquiry_id))


@router.patch("/{enquiry_id}")
async def update_enquiry(
    enquiry_id: str,
    payload: UpdateEnquiryAdminRequest,
    admin: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = EnquiriesService(db)
    return ok(await service.update_admin(enquiry_id, payload, admin))
