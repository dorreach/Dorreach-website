"""Checkout validation, Razorpay payment/webhook, and Shiprocket serviceability/tracking/webhook routes."""

from fastapi import APIRouter, Depends, Header, Request, status
from pymongo.asynchronous.database import AsyncDatabase

from app.core.database import get_db
from app.core.dependencies import CurrentUser, get_current_user, require_admin
from app.core.exceptions import ForbiddenError, NotFoundError
from app.modules.orders.schemas import CheckoutValidateRequest
from app.modules.orders.service import OrdersService
from app.modules.payments.schemas import (
    RazorpayCreateOrderRequest,
    RazorpayMarkFailedRequest,
    RazorpayVerifyRequest,
)
from app.modules.shipping.schemas import ServiceabilityRequest
from app.modules.shipping.service import ShippingService
from app.shared.responses import ok

router = APIRouter(tags=["Checkout, Payments & Shipping"])


@router.post("/checkout/validate")
async def validate_checkout(
    payload: CheckoutValidateRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
):
    service = OrdersService(db)
    return ok(await service.validate_checkout(current_user, payload))


# --- Razorpay Payments ---
@router.post("/payments/razorpay/create-order", status_code=status.HTTP_201_CREATED)
async def create_razorpay_order(
    payload: RazorpayCreateOrderRequest,
    idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
):
    service = OrdersService(db)
    return ok(await service.create_razorpay_checkout_order(current_user, payload, idempotency_key))


@router.post("/payments/razorpay/verify")
async def verify_razorpay_payment(
    payload: RazorpayVerifyRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
):
    service = OrdersService(db)
    return ok(await service.verify_razorpay_payment(current_user, payload))


@router.post("/payments/razorpay/mark-failed")
async def mark_razorpay_failed(
    payload: RazorpayMarkFailedRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
):
    service = OrdersService(db)
    return ok(await service.mark_razorpay_failed(current_user, payload))


@router.post("/webhooks/razorpay")
async def razorpay_webhook(
    request: Request,
    x_razorpay_signature: str = Header(default="", alias="X-Razorpay-Signature"),
    db: AsyncDatabase = Depends(get_db),
):
    raw_body = await request.body()
    service = OrdersService(db)
    return ok(await service.process_razorpay_webhook(raw_body, x_razorpay_signature))


# --- Shiprocket Shipping ---
@router.post("/shipping/serviceability")
async def check_shipping_serviceability(
    payload: ServiceabilityRequest,
    db: AsyncDatabase = Depends(get_db),
):
    """Public PIN serviceability check using backend product/default weight & dims only.

    Never trusts client-submitted parcel weights or dimensions.
    """
    from app.modules.products.service import ProductsService
    from app.modules.settings.service import SettingsService
    from app.shared.shipping_calculator import (
        calculate_order_shipping_package,
        resolve_product_shipping_config,
    )

    shipping = ShippingService(db)
    settings_svc = SettingsService(db)
    ship_cfg = await settings_svc.get_shipping_settings()

    weight_kg = round(max(0.1, float(ship_cfg.get("default_weight_grams", 500)) / 1000.0), 2)
    length_cm = float(ship_cfg.get("default_length_cm", 15.0))
    breadth_cm = float(ship_cfg.get("default_breadth_cm", 12.0))
    height_cm = float(ship_cfg.get("default_height_cm", 10.0))

    if payload.product_id:
        products_svc = ProductsService(db)
        try:
            prod_doc = await products_svc.get_raw_by_id(payload.product_id)
        except Exception:
            prod_doc = None
        if prod_doc:
            variant_doc = None
            if payload.sku:
                variant_doc = next(
                    (v for v in prod_doc.get("variants", []) if v.get("sku") == payload.sku.strip().upper()),
                    None,
                )
            info = resolve_product_shipping_config(
                prod_doc,
                variant_doc,
                volumetric_divisor=float(ship_cfg.get("volumetric_divisor", 5000.0) or 5000.0),
            )
            pkg = calculate_order_shipping_package(
                items_with_shipping=[
                    {
                        **info,
                        "sku": (variant_doc or {}).get("sku") or "",
                        "product_name": prod_doc.get("name", ""),
                        "quantity": payload.quantity,
                    }
                ],
                package_presets=list(ship_cfg.get("package_presets") or []),
                volumetric_divisor=float(ship_cfg.get("volumetric_divisor", 5000.0) or 5000.0),
                fragile_cushioning_grams=int(ship_cfg.get("fragile_cushioning_grams", 150) or 0),
                box_fill_factor=float(ship_cfg.get("box_fill_factor", 0.85) or 0.85),
                use_slab_rounding=bool(ship_cfg.get("use_slab_rounding", True)),
                slab_step_kg=float(ship_cfg.get("slab_step_kg", 0.5) or 0.5),
                fallback_weight_grams=int(ship_cfg.get("default_weight_grams", 500) or 500),
                fallback_length_cm=length_cm,
                fallback_breadth_cm=breadth_cm,
                fallback_height_cm=height_cm,
            )
            if pkg.get("chargeable_weight_kg"):
                weight_kg = float(pkg["chargeable_weight_kg"])
            if pkg.get("length_cm") and pkg.get("breadth_cm") and pkg.get("height_cm"):
                length_cm = float(pkg["length_cm"])
                breadth_cm = float(pkg["breadth_cm"])
                height_cm = float(pkg["height_cm"])

    return ok(
        await shipping.check_serviceability(
            delivery_pincode=payload.delivery_pincode,
            weight_kg=weight_kg,
            cod=payload.cod,
            order_value=payload.order_value or 0.0,
            length_cm=length_cm,
            breadth_cm=breadth_cm,
            height_cm=height_cm,
        )
    )


@router.get("/shipping/track/{awb}")
async def track_by_awb(
    awb: str,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
):
    orders_service = OrdersService(db)
    order_doc = await orders_service.repo.find_by_awb(awb.strip())
    if not order_doc:
        raise NotFoundError("No shipment found for this AWB number.", code="SHIPMENT_NOT_FOUND")
    if current_user.role != "admin" and str(order_doc["user_id"]) != current_user.id:
        raise ForbiddenError("You do not have access to this shipment.", code="FORBIDDEN")
    shipping = ShippingService(db)
    shipment = await shipping.get_shipment_for_order(order_doc["_id"])
    events = await shipping.get_events_for_awb(awb.strip())
    return ok({"awb_number": awb.strip(), "shipment": shipment, "events": events})


@router.post("/shipping/create-shipment")
async def create_shipment_alias(
    order_id: str,
    admin: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    from app.modules.shipping.schemas import CreateShipmentAdminRequest

    service = OrdersService(db)
    return ok(await service.admin_create_shipment(admin, order_id, CreateShipmentAdminRequest()))


@router.post("/webhooks/shiprocket")
async def shiprocket_webhook(
    request: Request,
    x_api_key: str = Header(default="", alias="x-api-key"),
    db: AsyncDatabase = Depends(get_db),
):
    body = await request.json()
    service = OrdersService(db)
    return ok(await service.process_shiprocket_webhook(body, x_api_key))
