from fastapi import APIRouter, Depends, Query, Response
from pymongo.asynchronous.database import AsyncDatabase

from app.core.database import get_db
from app.core.dependencies import CurrentUser, require_admin
from app.modules.orders.schemas import (
    AdminOrderStatusRequest,
    CancelOrderRequest,
    UpdatePaymentStatusRequest,
    UpdateTrackingRequest,
)
from app.modules.orders.service import OrdersService
from app.modules.payments.schemas import RefundRequest
from app.modules.payments.service import PaymentsService
from app.modules.shipping.schemas import (
    CourierBillingAdjustmentRequest,
    CreateShipmentAdminRequest,
    ShippingOverrideRequest,
)
from app.modules.shipping.service import ShippingService
from app.modules.tracking.models import OrderStatus
from app.shared.csv_export import build_csv_response
from app.shared.responses import ok

router = APIRouter(prefix="/admin/orders", tags=["Admin Orders"])


@router.get("/export")
async def export_admin_orders(
    search: str | None = Query(default=None, max_length=120),
    status_filter: str | None = Query(default=None, alias="status"),
    shipping_status: str | None = Query(default=None),
    payment_status: str | None = Query(default=None),
    payment_method: str | None = Query(default=None),
    date_from: str | None = Query(default=None),
    date_to: str | None = Query(default=None),
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = OrdersService(db)
    filename, headers, rows = await service.export_admin_orders_csv_data(
        search=search,
        status=status_filter,
        shipping_status=shipping_status,
        payment_status=payment_status,
        payment_method=payment_method,
        date_from=date_from,
        date_to=date_to,
    )
    return build_csv_response(filename, headers, rows)


@router.get("/payments/failed")
async def list_failed_payments(
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    payments = PaymentsService(db)
    items, meta = await payments.list_failed_payments(page=page, limit=limit)
    return ok(items, meta=meta)


@router.get("/courier-performance")
async def get_courier_performance(
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    shipping = ShippingService(db)
    return ok(await shipping.get_courier_performance())


@router.get("/webhooks")
async def list_webhook_events(
    provider: str | None = Query(default=None),
    order_number: str | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=30, ge=1, le=100),
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    payments = PaymentsService(db)
    items, meta = await payments.list_webhooks(
        provider=provider, order_number=order_number, page=page, limit=limit
    )
    return ok(items, meta=meta)


@router.get("")
async def list_admin_orders(
    search: str | None = Query(default=None, max_length=120),
    status_filter: str | None = Query(default=None, alias="status"),
    shipping_status: str | None = Query(default=None),
    payment_status: str | None = Query(default=None),
    payment_method: str | None = Query(default=None),
    date_from: str | None = Query(default=None),
    date_to: str | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = OrdersService(db)
    items, meta = await service.list_admin_orders(
        search=search,
        status=status_filter,
        shipping_status=shipping_status,
        payment_status=payment_status,
        payment_method=payment_method,
        date_from=date_from,
        date_to=date_to,
        page=page,
        limit=limit,
    )
    return ok(items, meta=meta)


@router.get("/{id_or_number}")
async def get_admin_order(
    id_or_number: str,
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = OrdersService(db)
    return ok(await service.get_admin_order(id_or_number))


@router.get("/{id_or_number}/detail")
async def get_admin_order_full_detail(
    id_or_number: str,
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = OrdersService(db)
    return ok(await service.get_admin_order_full_detail(id_or_number))


@router.get("/{id_or_number}/invoice")
async def download_admin_invoice(
    id_or_number: str,
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = OrdersService(db)
    filename, pdf_bytes = await service.get_invoice_pdf_for_admin(id_or_number)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"',
            "X-Content-Type-Options": "nosniff",
        },
    )


@router.post("/{order_id}/status")
@router.patch("/{order_id}/status")
async def update_order_status(
    order_id: str,
    payload: AdminOrderStatusRequest,
    admin: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = OrdersService(db)
    return ok(await service.admin_transition_status(admin, order_id, payload))


@router.post("/{order_id}/cancel")
async def cancel_admin_order(
    order_id: str,
    payload: CancelOrderRequest,
    admin: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = OrdersService(db)
    return ok(
        await service.admin_transition_status(
            admin,
            order_id,
            AdminOrderStatusRequest(status=OrderStatus.CANCELLED, note=payload.reason),
        )
    )


@router.post("/{order_id}/refund")
async def refund_admin_order(
    order_id: str,
    payload: RefundRequest,
    admin: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = OrdersService(db)
    return ok(await service.admin_refund_order(admin, order_id, payload))


@router.get("/{order_id}/courier-quotes")
async def get_order_courier_quotes(
    order_id: str,
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = OrdersService(db)
    return ok(await service.admin_get_courier_quotes(order_id))


@router.patch("/{order_id}/shipping-billing")
async def update_order_shipping_billing(
    order_id: str,
    payload: CourierBillingAdjustmentRequest,
    admin: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = OrdersService(db)
    return ok(await service.admin_update_shipping_billing(admin, order_id, payload))


@router.patch("/{order_id}/shipping-override")
async def override_order_shipping(
    order_id: str,
    payload: ShippingOverrideRequest,
    admin: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = OrdersService(db)
    return ok(await service.admin_override_shipping(admin, order_id, payload))


@router.post("/{order_id}/create-shipment")
async def create_order_shipment(
    order_id: str,
    payload: CreateShipmentAdminRequest,
    admin: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = OrdersService(db)
    return ok(await service.admin_create_shipment(admin, order_id, payload))


@router.post("/{order_id}/sync-tracking")
async def sync_order_tracking(
    order_id: str,
    admin: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = OrdersService(db)
    return ok(await service.admin_sync_tracking(admin, order_id))


@router.patch("/{order_id}/tracking")
async def update_order_tracking(
    order_id: str,
    payload: UpdateTrackingRequest,
    admin: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = OrdersService(db)
    return ok(await service.admin_update_tracking(admin, order_id, payload))


@router.patch("/{order_id}/payment")
async def update_order_payment(
    order_id: str,
    payload: UpdatePaymentStatusRequest,
    admin: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = OrdersService(db)
    return ok(await service.admin_update_payment(admin, order_id, payload))
