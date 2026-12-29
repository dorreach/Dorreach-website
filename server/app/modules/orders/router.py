from fastapi import APIRouter, Depends, Header, Query, Response, status
from pymongo.asynchronous.database import AsyncDatabase

from app.core.database import get_db
from app.core.dependencies import CurrentUser, get_current_user
from app.modules.orders.schemas import CancelOrderRequest, CreateOrderRequest
from app.modules.orders.service import OrdersService
from app.shared.responses import ok

router = APIRouter(prefix="/orders", tags=["Orders"])


@router.post("", status_code=status.HTTP_201_CREATED)
@router.post("/create", status_code=status.HTTP_201_CREATED)
async def place_order(
    payload: CreateOrderRequest,
    response: Response,
    idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
):
    service = OrdersService(db)
    order, is_duplicate = await service.place_order(current_user, payload, idempotency_key)
    if is_duplicate:
        response.status_code = status.HTTP_200_OK
    return ok(order)


@router.get("")
@router.get("/my-orders")
async def list_my_orders(
    status_filter: str | None = Query(default=None, alias="status"),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
):
    service = OrdersService(db)
    items, meta = await service.list_my_orders(
        current_user.id, status=status_filter, page=page, limit=limit
    )
    return ok(items, meta=meta)


@router.get("/{id_or_number}")
async def get_my_order(
    id_or_number: str,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
):
    service = OrdersService(db)
    return ok(await service.get_my_order(current_user.id, id_or_number))


@router.get("/{id_or_number}/tracking")
async def get_my_order_tracking(
    id_or_number: str,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
):
    service = OrdersService(db)
    return ok(await service.get_my_order_tracking(current_user.id, id_or_number))


@router.get("/{id_or_number}/invoice")
async def download_my_invoice(
    id_or_number: str,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
):
    service = OrdersService(db)
    filename, pdf_bytes = await service.get_invoice_pdf_for_user(current_user.id, id_or_number)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"',
            "X-Content-Type-Options": "nosniff",
        },
    )


@router.post("/{order_id}/cancel")
async def cancel_my_order(
    order_id: str,
    payload: CancelOrderRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
):
    service = OrdersService(db)
    return ok(await service.cancel_my_order(current_user, order_id, payload))
