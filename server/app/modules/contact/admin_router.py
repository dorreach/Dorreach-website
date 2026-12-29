from fastapi import APIRouter, Depends, Query
from pymongo.asynchronous.database import AsyncDatabase

from app.core.database import get_db
from app.core.dependencies import CurrentUser, require_admin
from app.modules.contact.schemas import UpdateContactAdminRequest
from app.modules.contact.service import ContactService
from app.shared.csv_export import build_csv_response
from app.shared.responses import ok

router = APIRouter(prefix="/admin/contact", tags=["Admin Contact"])


@router.get("")
async def list_contact_messages(
    category: str | None = Query(default=None),
    status: str | None = Query(default=None),
    search: str | None = Query(default=None),
    date_from: str | None = Query(default=None),
    date_to: str | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = ContactService(db)
    items, meta = await service.list_admin(
        category=category,
        status=status,
        search=search,
        date_from=date_from,
        date_to=date_to,
        page=page,
        limit=limit,
    )
    return ok(items, meta=meta)


@router.get("/export")
async def export_contact_csv(
    category: str | None = Query(default=None),
    status: str | None = Query(default=None),
    search: str | None = Query(default=None),
    date_from: str | None = Query(default=None),
    date_to: str | None = Query(default=None),
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = ContactService(db)
    filename, headers, rows = await service.export_admin_csv_data(
        category=category,
        status=status,
        search=search,
        date_from=date_from,
        date_to=date_to,
    )
    return build_csv_response(filename, headers, rows)


@router.get("/{message_id}")
async def get_contact_detail(
    message_id: str,
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = ContactService(db)
    return ok(await service.get_admin_detail(message_id))


@router.patch("/{message_id}")
async def update_contact_message(
    message_id: str,
    payload: UpdateContactAdminRequest,
    admin: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = ContactService(db)
    return ok(await service.update_admin(message_id, payload, admin))
