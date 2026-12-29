import json
import logging
import re
from datetime import datetime, time, timezone
from typing import Any

from bson import ObjectId
from pymongo.asynchronous.database import AsyncDatabase
from pymongo.errors import DuplicateKeyError

from app.core.config import get_settings
from app.core.dependencies import CurrentUser
from app.core.exceptions import AppError, BadRequestError, ConflictError, NotFoundError
from app.core.security import utc_now
from app.modules.cart.service import CartService
from app.modules.inventory.schemas import ReservationItem
from app.modules.inventory.service import InventoryService
from app.modules.invoices.service import InvoicesService
from app.modules.orders.models import serialize_order
from app.modules.orders.repository import OrdersRepository
from app.modules.orders.schemas import (
    AdminOrderStatusRequest,
    CancelOrderRequest,
    CheckoutValidateRequest,
    CreateOrderRequest,
    UpdatePaymentStatusRequest,
    UpdateTrackingRequest,
)
from app.modules.payments.models import PaymentMethod, PaymentStatus, build_payment_event
from app.modules.payments.razorpay_client import RazorpayClient
from app.modules.payments.schemas import (
    RazorpayCreateOrderRequest,
    RazorpayMarkFailedRequest,
    RazorpayVerifyRequest,
    RefundRequest,
)
from app.modules.payments.service import PaymentsService
from app.modules.products.service import ProductsService
from app.modules.settings.service import SettingsService
from app.modules.shipping.schemas import (
    CourierBillingAdjustmentRequest,
    CreateShipmentAdminRequest,
    ShippingOverrideRequest,
)
from app.modules.shipping.service import ShippingService
from app.modules.shipping.shiprocket_client import ShiprocketClient
from app.modules.tracking.models import (
    CUSTOMER_CANCELLABLE_STATUSES,
    OrderStatus,
    build_status_event,
)
from app.modules.tracking.service import TrackingService
from app.modules.users.service import UsersService
from app.shared.gst_calculator import calculate_customer_payment_fee, calculate_order_totals
from app.shared.object_id import is_valid_object_id, parse_object_id
from app.shared.pagination import build_pagination_meta
from app.shared.shipping_calculator import (
    calculate_order_shipping_package,
    resolve_product_shipping_config,
)

logger = logging.getLogger(__name__)


class OrdersService:
    """Orchestrates checkout validation, GST, invoices, Razorpay payments, Shiprocket shipping, refunds, and admin ops."""

    def __init__(
        self,
        db: AsyncDatabase,
        *,
        rzp_client: RazorpayClient | None = None,
        sr_client: ShiprocketClient | None = None,
    ) -> None:
        self.db = db
        self.repo = OrdersRepository(db)
        self.cart_service = CartService(db)
        self.products_service = ProductsService(db)
        self.users_service = UsersService(db)
        self.inventory_service = InventoryService(db)
        self.tracking_service = TrackingService()
        self.settings_service = SettingsService(db)
        self.invoices_service = InvoicesService(db)
        self.payments_service = PaymentsService(db, rzp_client=rzp_client)
        self.shipping_service = ShippingService(db, sr_client=sr_client)

    async def _build_server_quote(
        self,
        user_id: str,
        *,
        buyer_state: str,
        buyer_pincode: str | None,
        payment_method: PaymentMethod,
        courier_company_id: int | None = None,
    ) -> dict[str, Any]:
        cart = await self.cart_service.get_cart(user_id)
        cart_items = cart["items"]
        if not cart_items:
            raise BadRequestError("Your cart is empty.", code="EMPTY_CART")
        if cart["has_unavailable_items"]:
            raise BadRequestError(
                "Some items in your cart are unavailable. Please review your cart before checkout.",
                code="CART_HAS_UNAVAILABLE_ITEMS",
                details={"items": [i for i in cart_items if not i["available"]]},
            )

        product_ids = list({i["product_id"] for i in cart_items})
        raw_products = await self.products_service.get_raw_by_ids(product_ids)
        gst_cfg = await self.settings_service.get_gst_settings()
        pay_cfg = await self.settings_service.get_payment_settings()
        ship_cfg = await self.settings_service.get_shipping_settings()

        lines: list[dict[str, Any]] = []
        reservations: list[ReservationItem] = []
        raw_items_sum = 0.0
        vol_divisor = float(ship_cfg.get("volumetric_divisor", 5000.0) or 5000.0)

        for item in cart_items:
            prod = raw_products.get(item["product_id"]) or {}
            qty = int(item["quantity"])
            unit_price = round(float(item["unit_price"]), 2)
            raw_items_sum += unit_price * qty

            matched_variant = next(
                (v for v in prod.get("variants", []) if v.get("sku") == item["sku"]),
                {},
            )
            ship_info = resolve_product_shipping_config(
                prod,
                matched_variant,
                volumetric_divisor=vol_divisor,
            )

            gst_rate = (
                float(prod.get("gst_rate", gst_cfg["default_gst_rate"]) or 0.0)
                if gst_cfg["enabled"]
                else 0.0
            )
            gst_inclusive = bool(
                prod.get("gst_inclusive", gst_cfg["prices_include_gst_default"])
            )

            lines.append(
                {
                    "product_id": item["product_id"],
                    "product_name": item["name"],
                    "slug": item["slug"],
                    "sku": item["sku"],
                    "pack_size": item["pack_size"],
                    "label": item["pack_label"],
                    "image": item.get("image"),
                    "unit_price": unit_price,
                    "mrp": item.get("mrp"),
                    "quantity": qty,
                    "hsn_code": prod.get("hsn_code") or "",
                    "gst_rate": gst_rate,
                    "gst_inclusive": gst_inclusive,
                    "net_weight_grams": ship_info["net_weight_grams"],
                    "packaging_weight_grams": ship_info["packaging_weight_grams"],
                    "final_packed_weight_grams": ship_info["final_packed_weight_grams"],
                    "weight_grams": ship_info["weight_grams"],
                    "length_cm": ship_info["length_cm"],
                    "breadth_cm": ship_info["breadth_cm"],
                    "height_cm": ship_info["height_cm"],
                    "packaging_type": ship_info["packaging_type"],
                    "shipping_category": ship_info["shipping_category"],
                    "fragile_or_liquid": ship_info["fragile_or_liquid"],
                }
            )
            reservations.append(
                ReservationItem(
                    product_id=item["product_id"],
                    sku=item["sku"],
                    quantity=qty,
                    product_name=item["name"],
                )
            )

        # Authoritative multi-product shipping snapshot (presets + tare + fragile + volumetric)
        shipping_snapshot = calculate_order_shipping_package(
            items_with_shipping=lines,
            package_presets=list(ship_cfg.get("package_presets") or []),
            volumetric_divisor=vol_divisor,
            fragile_cushioning_grams=int(ship_cfg.get("fragile_cushioning_grams", 150) or 0),
            box_fill_factor=float(ship_cfg.get("box_fill_factor", 0.85) or 0.85),
            use_slab_rounding=bool(ship_cfg.get("use_slab_rounding", True)),
            slab_step_kg=float(ship_cfg.get("slab_step_kg", 0.5) or 0.5),
            fallback_weight_grams=int(ship_cfg.get("default_weight_grams", 500) or 500),
            fallback_length_cm=float(ship_cfg.get("default_length_cm", 15.0) or 15.0),
            fallback_breadth_cm=float(ship_cfg.get("default_breadth_cm", 12.0) or 12.0),
            fallback_height_cm=float(ship_cfg.get("default_height_cm", 10.0) or 10.0),
        )

        # Shipping serviceability check (live Shiprocket if configured, else store default)
        serviceability: dict[str, Any] = {
            "provider_configured": bool(
                ship_cfg["shiprocket_enabled"] and ship_cfg["shiprocket_configured"]
            ),
            "serviceable": True,
            "pickup_pincode": ship_cfg["pickup_pincode"],
            "delivery_pincode": buyer_pincode or "",
            "recommended_charge": float(ship_cfg.get("fallback_shipping_charge", 0.0)),
            "free_shipping_applied": False,
            "couriers": [],
            "message": "Using store shipping setting.",
        }

        rate_weight_kg = float(
            shipping_snapshot.get("chargeable_weight_kg")
            or max(0.1, float(ship_cfg.get("default_weight_grams", 500)) / 1000.0)
        )
        rate_len = float(shipping_snapshot.get("length_cm") or ship_cfg["default_length_cm"])
        rate_brd = float(shipping_snapshot.get("breadth_cm") or ship_cfg["default_breadth_cm"])
        rate_hgt = float(shipping_snapshot.get("height_cm") or ship_cfg["default_height_cm"])

        if buyer_pincode and re.fullmatch(r"^[1-9]\d{5}$", buyer_pincode.strip()):
            try:
                serviceability = await self.shipping_service.check_serviceability(
                    delivery_pincode=buyer_pincode.strip(),
                    weight_kg=rate_weight_kg,
                    cod=(payment_method == PaymentMethod.COD),
                    order_value=raw_items_sum,
                    length_cm=rate_len,
                    breadth_cm=rate_brd,
                    height_cm=rate_hgt,
                )
            except AppError as exc:
                logger.warning("Serviceability check error for PIN %s: %s", buyer_pincode, exc.message)
                serviceability = {
                    "provider_configured": True,
                    "serviceable": False,
                    "pickup_pincode": ship_cfg["pickup_pincode"],
                    "delivery_pincode": buyer_pincode,
                    "recommended_charge": None,
                    "free_shipping_applied": False,
                    "couriers": [],
                    "message": exc.message,
                }

        shipping_charge = 0.0
        shipping_determined = False
        if serviceability.get("provider_configured") and serviceability.get("serviceable"):
            shipping_determined = True
            selected_courier = None
            if courier_company_id:
                selected_courier = next(
                    (c for c in serviceability.get("couriers", []) if c.get("courier_company_id") == courier_company_id),
                    None,
                )
            if serviceability.get("free_shipping_applied"):
                shipping_charge = 0.0
            elif selected_courier:
                shipping_charge = float(selected_courier.get("rate", 0.0))
            else:
                shipping_charge = float(serviceability.get("recommended_charge") or 0.0)
        elif float(ship_cfg.get("fallback_shipping_charge", 0.0)) > 0:
            shipping_determined = True
            shipping_charge = float(serviceability.get("recommended_charge") or 0.0)

        # Customer-facing payment fee ONLY when explicitly enabled in PaymentSettings
        payment_charge = 0.0
        if payment_method == PaymentMethod.COD:
            if not pay_cfg["cod_enabled"]:
                raise BadRequestError("Cash on Delivery is currently disabled.", code="PAYMENT_METHOD_DISABLED")
            payment_charge = float(pay_cfg.get("cod_fee", 0.0))
        elif payment_method == PaymentMethod.MANUAL:
            if not pay_cfg["manual_enabled"]:
                raise BadRequestError("Manual payment is currently disabled.", code="PAYMENT_METHOD_DISABLED")
        elif payment_method == PaymentMethod.RAZORPAY:
            if not pay_cfg["razorpay_enabled"]:
                raise BadRequestError("Online payment is currently disabled.", code="PAYMENT_METHOD_DISABLED")
            base_for_fee = raw_items_sum + shipping_charge
            payment_charge = calculate_customer_payment_fee(
                base_amount=base_for_fee,
                enable_customer_fee=bool(pay_cfg["enable_customer_payment_charge"]),
                fee_percent=float(pay_cfg["razorpay_fee_percent"]),
                fee_fixed=float(pay_cfg["razorpay_fee_fixed"]),
            )

        totals = calculate_order_totals(
            lines=lines,
            seller_state=gst_cfg["seller_state"],
            seller_state_code=gst_cfg["seller_state_code"],
            buyer_state=buyer_state,
            shipping_charge=shipping_charge,
            shipping_gst_rate=float(gst_cfg.get("shipping_gst_rate", 0.0)) if gst_cfg["enabled"] else 0.0,
            discount_amount=0.0,
            payment_charge=payment_charge,
        )

        if (
            payment_method == PaymentMethod.COD
            and pay_cfg["max_cod_order_amount"] > 0
            and totals["total"] > float(pay_cfg["max_cod_order_amount"])
        ):
            raise BadRequestError(
                f"Cash on Delivery is available up to ₹{pay_cfg['max_cod_order_amount']:,.0f}. "
                "Please choose online payment.",
                code="COD_LIMIT_EXCEEDED",
            )

        return {
            **totals,
            "shipping_determined": shipping_determined,
            "shipping_snapshot": shipping_snapshot,
            "reservations": reservations,
            "serviceability": serviceability,
            "payment_options": {
                "razorpay_available": bool(pay_cfg["razorpay_enabled"] and pay_cfg["razorpay_configured"]),
                "cod_enabled": bool(pay_cfg["cod_enabled"]),
                "manual_enabled": bool(pay_cfg["manual_enabled"]),
                "enable_customer_payment_charge": bool(pay_cfg["enable_customer_payment_charge"]),
                "cod_fee": float(pay_cfg["cod_fee"]),
                "max_cod_order_amount": float(pay_cfg["max_cod_order_amount"]),
            },
        }

    async def validate_checkout(self, user: CurrentUser, payload: CheckoutValidateRequest) -> dict[str, Any]:
        buyer_state = payload.state or ""
        buyer_pincode = payload.pincode or ""
        if payload.address_id:
            addr = await self.users_service.get_address_for_user(user.id, payload.address_id)
            buyer_state = addr["state"]
            buyer_pincode = addr["pincode"]
        if not buyer_state:
            gst_cfg = await self.settings_service.get_gst_settings()
            buyer_state = gst_cfg["seller_state"]

        quote = await self._build_server_quote(
            user.id,
            buyer_state=buyer_state,
            buyer_pincode=buyer_pincode or None,
            payment_method=payload.payment_method,
            courier_company_id=payload.courier_company_id,
        )
        # Never expose internal shipping configuration, weights, or dimensions to customers
        quote.pop("reservations", None)
        quote.pop("shipping_snapshot", None)
        internal_keys = {
            "net_weight_grams",
            "packaging_weight_grams",
            "final_packed_weight_grams",
            "weight_grams",
            "length_cm",
            "breadth_cm",
            "height_cm",
            "packaging_type",
            "shipping_category",
            "fragile_or_liquid",
        }
        quote["lines"] = [
            {k: v for k, v in ln.items() if k not in internal_keys}
            for ln in quote.get("lines", [])
        ]
        return quote

    def _address_snapshot(self, address: dict[str, Any], user: CurrentUser) -> dict[str, Any]:
        return {
            "label": address["label"],
            "recipient_name": address["recipient_name"],
            "phone": address["phone"],
            "email": address.get("email") or user.email,
            "line1": address["line1"],
            "line2": address.get("line2"),
            "city": address["city"],
            "district": address.get("district") or address["city"],
            "state": address["state"],
            "pincode": address["pincode"],
            "landmark": address.get("landmark"),
        }

    # --- Classic COD / Manual Order Placement ---
    async def place_order(
        self,
        user: CurrentUser,
        payload: CreateOrderRequest,
        idempotency_key: str | None,
    ) -> tuple[dict[str, Any], bool]:
        if payload.payment_method == PaymentMethod.RAZORPAY:
            raise BadRequestError(
                "Use /api/v1/payments/razorpay/create-order to initialize Razorpay checkout.",
                code="USE_RAZORPAY_ENDPOINT",
            )

        clean_key = (idempotency_key or "").strip()
        if len(clean_key) < 8 or len(clean_key) > 128:
            raise BadRequestError(
                "A valid Idempotency-Key header (8–128 characters) is required.",
                code="IDEMPOTENCY_KEY_REQUIRED",
            )

        user_oid = parse_object_id(user.id, "user_id")
        existing = await self.repo.find_by_idempotency_key(user_oid, clean_key)
        if existing is not None:
            return serialize_order(existing), True

        address = await self.users_service.get_address_for_user(user.id, payload.address_id)
        quote = await self._build_server_quote(
            user.id,
            buyer_state=address["state"],
            buyer_pincode=address["pincode"],
            payment_method=payload.payment_method,
            courier_company_id=payload.courier_company_id,
        )
        if quote["serviceability"].get("provider_configured") and not quote["serviceability"].get("serviceable"):
            raise BadRequestError(
                quote["serviceability"].get("message") or "Delivery is not available to this PIN code.",
                code="PINCODE_NOT_SERVICEABLE",
            )

        reservations: list[ReservationItem] = quote["reservations"]
        await self.inventory_service.reserve_items(reservations, allow_negative=True)

        now = utc_now()
        try:
            order_number = await self.repo.next_order_number(now.year)
            delivery_charge_field = (
                quote["shipping_charge"] if quote["shipping_determined"] else None
            )
            doc: dict[str, Any] = {
                "order_number": order_number,
                "user_id": user_oid,
                "customer_name": user.name,
                "customer_email": user.email or address.get("email"),
                "customer_phone": user.phone or address.get("phone"),
                "idempotency_key": clean_key,
                "items": quote["lines"],
                "address_snapshot": self._address_snapshot(address, user),
                "subtotal": quote["subtotal"],
                "discount_amount": quote["discount_amount"],
                "delivery_charge": delivery_charge_field,
                "shipping_charge": quote["shipping_charge"],
                "payment_charge": quote["payment_charge"],
                "gateway_fee_actual": None,
                "gateway_tax_actual": None,
                "gst_breakdown": quote["gst_breakdown"],
                "total": quote["total"],
                "status": OrderStatus.PLACED.value,
                "shipping_status": None,
                "payment_method": payload.payment_method.value,
                "payment_status": PaymentStatus.PENDING.value,
                "payment_reference": None,
                "razorpay_order_id": None,
                "razorpay_payment_id": None,
                "invoice_number": None,
                "invoice_id": None,
                "shipment_id": None,
                "awb_number": None,
                "courier_name": None,
                "tracking_url": None,
                "label_url": None,
                "manifest_url": None,
                "shipping_snapshot": quote["shipping_snapshot"],
                "shipping_override_history": [],
                "customer_note": payload.customer_note.strip() if payload.customer_note else None,
                "courier": {"name": None, "tracking_id": None, "tracking_url": None, "dispatched_at": None},
                "status_history": [
                    build_status_event(
                        status=OrderStatus.PLACED,
                        timestamp=now,
                        actor_id=user.id,
                        actor_role=user.role,
                        actor_name=user.name,
                        note="Order placed by customer.",
                    )
                ],
                "payment_history": [
                    build_payment_event(
                        payment_status=PaymentStatus.PENDING,
                        timestamp=now,
                        actor_id=user.id,
                        actor_name=user.name,
                        note=f"Order created with {payload.payment_method.value} payment method.",
                    )
                ],
                "cancelled_reason": None,
                "cancelled_by_role": None,
                "created_at": now,
                "updated_at": now,
            }
            created = await self.repo.insert(doc)
        except DuplicateKeyError:
            await self.inventory_service.restore_items(reservations)
            winner = await self.repo.find_by_idempotency_key(user_oid, clean_key)
            if winner is not None:
                return serialize_order(winner), True
            raise
        except Exception:
            await self.inventory_service.restore_items(reservations)
            raise

        await self.payments_service.create_pending_payment(
            order_id=created["_id"],
            order_number=created["order_number"],
            user_id=user_oid,
            method=payload.payment_method.value,
            amount=created["total"],
            customer_payment_charge=quote["payment_charge"],
        )
        await self.cart_service.clear_cart(user.id)
        return serialize_order(created), False

    # --- Razorpay Payment Flow ---
    async def create_razorpay_checkout_order(
        self,
        user: CurrentUser,
        payload: RazorpayCreateOrderRequest,
        idempotency_key: str | None,
    ) -> dict[str, Any]:
        settings = get_settings()
        if not settings.is_razorpay_configured:
            raise AppError(
                "Razorpay payment gateway is not configured on the server. "
                "Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in server/.env.",
                status_code=503,
                code="PAYMENT_GATEWAY_NOT_CONFIGURED",
            )

        user_oid = parse_object_id(user.id, "user_id")
        order_doc: dict[str, Any] | None = None

        if payload.order_id:
            # Retry payment on an existing pending order owned by this customer
            oid = parse_object_id(payload.order_id, "order_id")
            order_doc = await self.repo.find_by_id_for_user(oid, user_oid)
            if not order_doc:
                raise NotFoundError("Order not found.", code="ORDER_NOT_FOUND")
            if order_doc["payment_status"] == PaymentStatus.PAID.value:
                raise ConflictError("This order is already paid.", code="ORDER_ALREADY_PAID")
            if order_doc["status"] == OrderStatus.CANCELLED.value:
                raise ConflictError("Cancelled orders cannot be paid.", code="ORDER_CANCELLED")
            rzp_order = await self.payments_service.create_razorpay_order(
                amount_inr=order_doc["total"],
                order_number=order_doc["order_number"],
                notes={"order_number": order_doc["order_number"], "retry": "true"},
            )
            rzp_order_id = rzp_order["id"]
            await self.repo.atomic_transition(
                {"_id": order_doc["_id"]},
                set_fields={
                    "razorpay_order_id": rzp_order_id,
                    "payment_method": PaymentMethod.RAZORPAY.value,
                    "updated_at": utc_now(),
                },
            )
            await self.payments_service.create_pending_payment(
                order_id=order_doc["_id"],
                order_number=order_doc["order_number"],
                user_id=user_oid,
                method=PaymentMethod.RAZORPAY.value,
                amount=order_doc["total"],
                customer_payment_charge=float(order_doc.get("payment_charge", 0.0) or 0.0),
                razorpay_order_id=rzp_order_id,
            )
        else:
            if not payload.address_id:
                raise BadRequestError("Delivery address is required.", code="ADDRESS_REQUIRED")
            clean_key = (idempotency_key or "").strip()
            if len(clean_key) < 8 or len(clean_key) > 128:
                raise BadRequestError(
                    "A valid Idempotency-Key header (8–128 characters) is required.",
                    code="IDEMPOTENCY_KEY_REQUIRED",
                )
            existing = await self.repo.find_by_idempotency_key(user_oid, clean_key)
            if existing is not None:
                order_doc = existing
                if order_doc.get("razorpay_order_id"):
                    return {
                        "key_id": settings.razorpay_key_id.strip(),
                        "razorpay_order_id": order_doc["razorpay_order_id"],
                        "amount_paise": int(round(float(order_doc["total"]) * 100)),
                        "currency": "INR",
                        "order_id": str(order_doc["_id"]),
                        "order_number": order_doc["order_number"],
                        "total": round(float(order_doc["total"]), 2),
                        "prefill": {
                            "name": order_doc.get("customer_name") or user.name,
                            "email": order_doc.get("customer_email") or user.email or "",
                            "contact": (order_doc.get("address_snapshot") or {}).get("phone") or user.phone or "",
                        },
                    }

            address = await self.users_service.get_address_for_user(user.id, payload.address_id)
            quote = await self._build_server_quote(
                user.id,
                buyer_state=address["state"],
                buyer_pincode=address["pincode"],
                payment_method=PaymentMethod.RAZORPAY,
                courier_company_id=payload.courier_company_id,
            )
            if quote["serviceability"].get("provider_configured") and not quote["serviceability"].get("serviceable"):
                raise BadRequestError(
                    quote["serviceability"].get("message") or "Delivery is not available to this PIN code.",
                    code="PINCODE_NOT_SERVICEABLE",
                )

            reservations: list[ReservationItem] = quote["reservations"]
            await self.inventory_service.reserve_items(reservations, allow_negative=True)
            now = utc_now()
            try:
                order_number = await self.repo.next_order_number(now.year)
                rzp_order = await self.payments_service.create_razorpay_order(
                    amount_inr=quote["total"],
                    order_number=order_number,
                    notes={"order_number": order_number, "user_id": user.id},
                )
                rzp_order_id = rzp_order["id"]
                doc: dict[str, Any] = {
                    "order_number": order_number,
                    "user_id": user_oid,
                    "customer_name": user.name,
                    "customer_email": user.email or address.get("email"),
                    "customer_phone": user.phone or address.get("phone"),
                    "idempotency_key": clean_key,
                    "items": quote["lines"],
                    "address_snapshot": self._address_snapshot(address, user),
                    "subtotal": quote["subtotal"],
                    "discount_amount": quote["discount_amount"],
                    "delivery_charge": quote["shipping_charge"],
                    "shipping_charge": quote["shipping_charge"],
                    "payment_charge": quote["payment_charge"],
                    "gateway_fee_actual": None,
                    "gateway_tax_actual": None,
                    "gst_breakdown": quote["gst_breakdown"],
                    "total": quote["total"],
                    "status": OrderStatus.PAYMENT_PENDING.value,
                    "shipping_status": None,
                    "payment_method": PaymentMethod.RAZORPAY.value,
                    "payment_status": PaymentStatus.PENDING.value,
                    "payment_reference": None,
                    "razorpay_order_id": rzp_order_id,
                    "razorpay_payment_id": None,
                    "invoice_number": None,
                    "invoice_id": None,
                    "shipment_id": None,
                    "awb_number": None,
                    "courier_name": None,
                    "tracking_url": None,
                    "label_url": None,
                    "manifest_url": None,
                    "shipping_snapshot": quote["shipping_snapshot"],
                    "shipping_override_history": [],
                    "customer_note": payload.customer_note.strip() if payload.customer_note else None,
                    "courier": {"name": None, "tracking_id": None, "tracking_url": None, "dispatched_at": None},
                    "status_history": [
                        build_status_event(
                            status=OrderStatus.PAYMENT_PENDING,
                            timestamp=now,
                            actor_id=user.id,
                            actor_role=user.role,
                            actor_name=user.name,
                            note="Awaiting verified Razorpay payment.",
                        )
                    ],
                    "payment_history": [
                        build_payment_event(
                            payment_status=PaymentStatus.PENDING,
                            timestamp=now,
                            actor_id=user.id,
                            actor_name=user.name,
                            note=f"Razorpay order initialized ({rzp_order_id}).",
                        )
                    ],
                    "cancelled_reason": None,
                    "cancelled_by_role": None,
                    "created_at": now,
                    "updated_at": now,
                }
                order_doc = await self.repo.insert(doc)
            except Exception:
                await self.inventory_service.restore_items(reservations)
                raise

            await self.payments_service.create_pending_payment(
                order_id=order_doc["_id"],
                order_number=order_doc["order_number"],
                user_id=user_oid,
                method=PaymentMethod.RAZORPAY.value,
                amount=order_doc["total"],
                customer_payment_charge=quote["payment_charge"],
                razorpay_order_id=rzp_order_id,
            )

        assert order_doc is not None
        return {
            "key_id": settings.razorpay_key_id.strip(),
            "razorpay_order_id": rzp_order_id,
            "amount_paise": int(round(float(order_doc["total"]) * 100)),
            "currency": "INR",
            "order_id": str(order_doc["_id"]),
            "order_number": order_doc["order_number"],
            "total": round(float(order_doc["total"]), 2),
            "prefill": {
                "name": order_doc.get("customer_name") or user.name,
                "email": order_doc.get("customer_email") or user.email or "",
                "contact": (order_doc.get("address_snapshot") or {}).get("phone") or user.phone or "",
            },
        }

    async def _finalize_paid_order(
        self,
        order_doc: dict[str, Any],
        *,
        razorpay_order_id: str,
        razorpay_payment_id: str,
        actor_id: str,
        actor_role: str,
        actor_name: str,
        payment_method_detail: str | None = None,
        gateway_fee_paise: int | None = None,
        gateway_tax_paise: int | None = None,
        source_note: str = "Razorpay payment verified on server.",
    ) -> dict[str, Any]:
        """Atomically confirm a paid order once, record payment, issue GST invoice, clear cart, optionally ship."""
        await self.payments_service.record_verified_payment(
            order_id=order_doc["_id"],
            order_number=order_doc["order_number"],
            user_id=order_doc["user_id"],
            amount=float(order_doc["total"]),
            customer_payment_charge=float(order_doc.get("payment_charge", 0.0) or 0.0),
            razorpay_order_id=razorpay_order_id,
            razorpay_payment_id=razorpay_payment_id,
            status=PaymentStatus.PAID,
            payment_method_detail=payment_method_detail,
            gateway_fee_paise=gateway_fee_paise,
            gateway_tax_paise=gateway_tax_paise,
        )

        fee_inr = round(gateway_fee_paise / 100.0, 2) if gateway_fee_paise is not None else order_doc.get("gateway_fee_actual")
        tax_inr = round(gateway_tax_paise / 100.0, 2) if gateway_tax_paise is not None else order_doc.get("gateway_tax_actual")
        now = utc_now()

        # Idempotent: only transition status if not already CONFIRMED/beyond
        next_status = order_doc["status"]
        should_push_status = False
        if order_doc["status"] in (OrderStatus.PAYMENT_PENDING.value, OrderStatus.PLACED.value):
            next_status = OrderStatus.CONFIRMED.value
            should_push_status = True

        set_fields: dict[str, Any] = {
            "payment_status": PaymentStatus.PAID.value,
            "payment_reference": razorpay_payment_id,
            "razorpay_order_id": razorpay_order_id,
            "razorpay_payment_id": razorpay_payment_id,
            "status": next_status,
            "updated_at": now,
        }
        if fee_inr is not None:
            set_fields["gateway_fee_actual"] = fee_inr
        if tax_inr is not None:
            set_fields["gateway_tax_actual"] = tax_inr

        already_paid = order_doc["payment_status"] == PaymentStatus.PAID.value
        updated = await self.repo.atomic_transition(
            {"_id": order_doc["_id"]},
            set_fields=set_fields,
            push_status_event=(
                build_status_event(
                    status=OrderStatus.CONFIRMED,
                    timestamp=now,
                    actor_id=actor_id,
                    actor_role=actor_role,
                    actor_name=actor_name,
                    note=source_note,
                )
                if should_push_status
                else None
            ),
            push_payment_event=(
                build_payment_event(
                    payment_status=PaymentStatus.PAID,
                    timestamp=now,
                    actor_id=actor_id,
                    actor_name=actor_name,
                    note=f"{source_note} (Payment ID: {razorpay_payment_id})",
                )
                if not already_paid
                else None
            ),
        )
        assert updated is not None

        # Generate sequential GST tax invoice (idempotent)
        invoice = await self.invoices_service.ensure_invoice_for_order(updated)
        if not updated.get("invoice_number"):
            updated_inv = await self.repo.atomic_transition(
                {"_id": updated["_id"]},
                set_fields={
                    "invoice_number": invoice["invoice_number"],
                    "invoice_id": ObjectId(invoice["id"]),
                    "updated_at": utc_now(),
                },
            )
            if updated_inv:
                updated = updated_inv

        await self.cart_service.clear_cart(str(updated["user_id"]))

        # Optional auto-create shipment on confirm (failure preserves the paid order!)
        ship_cfg = await self.settings_service.get_shipping_settings()
        if (
            not already_paid
            and ship_cfg.get("auto_create_shipment_on_confirm")
            and ship_cfg.get("shiprocket_enabled")
            and ship_cfg.get("shiprocket_configured")
            and not updated.get("awb_number")
        ):
            try:
                shipment, eff_snap, _ = await self.shipping_service.create_shipment_for_order(updated)
                if shipment.get("awb_number"):
                    updated = await self._apply_shipment_to_order(
                        updated,
                        shipment,
                        actor_id="system",
                        actor_name="Auto Shiprocket",
                        effective_snapshot=eff_snap,
                    )
            except Exception as exc:
                logger.warning(
                    "Auto shipment creation failed for paid order %s (preserved for admin retry): %s",
                    updated["order_number"],
                    exc,
                )

        return serialize_order(updated)

    async def verify_razorpay_payment(self, user: CurrentUser, payload: RazorpayVerifyRequest) -> dict[str, Any]:
        uid = parse_object_id(user.id, "user_id")
        oid = parse_object_id(payload.order_id, "order_id")
        order_doc = await self.repo.find_by_id_for_user(oid, uid)
        if not order_doc:
            raise NotFoundError("Order not found.", code="ORDER_NOT_FOUND")

        if order_doc.get("razorpay_order_id") and order_doc["razorpay_order_id"] != payload.razorpay_order_id:
            raise BadRequestError("Razorpay order ID does not match this order.", code="PAYMENT_ORDER_MISMATCH")

        if not self.payments_service.verify_signature(
            razorpay_order_id=payload.razorpay_order_id,
            razorpay_payment_id=payload.razorpay_payment_id,
            razorpay_signature=payload.razorpay_signature,
        ):
            await self.payments_service.record_failed_payment(
                order_id=order_doc["_id"],
                order_number=order_doc["order_number"],
                user_id=uid,
                amount=float(order_doc["total"]),
                razorpay_order_id=payload.razorpay_order_id,
                razorpay_payment_id=payload.razorpay_payment_id,
                error_code="INVALID_SIGNATURE",
                error_description="Signature verification failed.",
            )
            raise BadRequestError("Payment signature verification failed.", code="INVALID_PAYMENT_SIGNATURE")

        # Fetch authoritative payment metadata (amount, status, actual gateway fee & tax)
        method_detail = None
        fee_paise = None
        tax_paise = None
        try:
            rzp_pay = await self.payments_service.fetch_razorpay_payment(payload.razorpay_payment_id)
            expected_paise = int(round(float(order_doc["total"]) * 100))
            if int(rzp_pay.get("amount", expected_paise)) != expected_paise:
                raise BadRequestError("Paid amount does not match the order total.", code="PAYMENT_AMOUNT_MISMATCH")
            if rzp_pay.get("status") not in ("captured", "authorized"):
                raise BadRequestError(
                    f"Payment is not captured yet (status: {rzp_pay.get('status')}).",
                    code="PAYMENT_NOT_CAPTURED",
                )
            method_detail = rzp_pay.get("method")
            fee_paise = rzp_pay.get("fee")
            tax_paise = rzp_pay.get("tax")
        except AppError as exc:
            # Signature already verified; if API fetch merely timed out, proceed cautiously only on timeout
            if exc.code in ("PAYMENT_AMOUNT_MISMATCH", "PAYMENT_NOT_CAPTURED"):
                raise

        return await self._finalize_paid_order(
            order_doc,
            razorpay_order_id=payload.razorpay_order_id,
            razorpay_payment_id=payload.razorpay_payment_id,
            actor_id=user.id,
            actor_role=user.role,
            actor_name=user.name,
            payment_method_detail=method_detail,
            gateway_fee_paise=fee_paise,
            gateway_tax_paise=tax_paise,
        )

    async def mark_razorpay_failed(self, user: CurrentUser, payload: RazorpayMarkFailedRequest) -> dict[str, Any]:
        uid = parse_object_id(user.id, "user_id")
        oid = parse_object_id(payload.order_id, "order_id")
        order_doc = await self.repo.find_by_id_for_user(oid, uid)
        if not order_doc:
            raise NotFoundError("Order not found.", code="ORDER_NOT_FOUND")
        if order_doc["payment_status"] == PaymentStatus.PAID.value:
            return serialize_order(order_doc)

        await self.payments_service.record_failed_payment(
            order_id=order_doc["_id"],
            order_number=order_doc["order_number"],
            user_id=uid,
            amount=float(order_doc["total"]),
            razorpay_order_id=payload.razorpay_order_id or order_doc.get("razorpay_order_id"),
            razorpay_payment_id=payload.razorpay_payment_id,
            error_code=payload.error_code or "PAYMENT_FAILED",
            error_description=payload.error_description or "Payment cancelled or failed during checkout.",
        )
        updated = await self.repo.atomic_transition(
            {"_id": oid, "payment_status": {"$ne": PaymentStatus.PAID.value}},
            set_fields={"payment_status": PaymentStatus.FAILED.value, "updated_at": utc_now()},
            push_payment_event=build_payment_event(
                payment_status=PaymentStatus.FAILED,
                timestamp=utc_now(),
                actor_id=user.id,
                actor_name=user.name,
                note=payload.error_description or "Payment failed or cancelled by customer.",
            ),
        )
        return serialize_order(updated or order_doc)

    # --- Verified Webhooks ---
    async def process_razorpay_webhook(self, raw_body: bytes, signature_header: str) -> dict[str, Any]:
        settings = get_settings()
        if not settings.is_razorpay_webhook_configured:
            raise AppError(
                "Razorpay webhook secret is not configured.",
                status_code=503,
                code="WEBHOOK_NOT_CONFIGURED",
            )
        if not self.payments_service.verify_webhook(raw_body=raw_body, signature_header=signature_header):
            raise AppError("Invalid webhook signature.", status_code=401, code="INVALID_WEBHOOK_SIGNATURE")

        try:
            body = json.loads(raw_body.decode("utf-8"))
        except Exception as exc:
            raise BadRequestError("Invalid JSON webhook payload.", code="INVALID_JSON") from exc

        event_type = str(body.get("event") or "unknown")
        pay_entity = (((body.get("payload") or {}).get("payment") or {}).get("entity") or {})
        ord_entity = (((body.get("payload") or {}).get("order") or {}).get("entity") or {})
        ref_entity = (((body.get("payload") or {}).get("refund") or {}).get("entity") or {})

        event_key = (
            body.get("id")
            or f"{event_type}:{pay_entity.get('id') or ord_entity.get('id') or ref_entity.get('id') or ''}:{body.get('created_at', '')}"
        )
        claimed = await self.payments_service.claim_webhook_event(
            provider="RAZORPAY",
            event_key=str(event_key),
            event_type=event_type,
            payload_summary={
                "razorpay_order_id": pay_entity.get("order_id") or ord_entity.get("id"),
                "razorpay_payment_id": pay_entity.get("id") or ref_entity.get("payment_id"),
                "razorpay_refund_id": ref_entity.get("id"),
            },
        )
        if not claimed:
            return {"status": "duplicate", "event_key": event_key}

        rzp_order_id = pay_entity.get("order_id") or ord_entity.get("id")
        rzp_payment_id = pay_entity.get("id") or ref_entity.get("payment_id")
        order_doc = await self.repo.find_by_razorpay_order_id(rzp_order_id) if rzp_order_id else None

        if not order_doc and rzp_payment_id:
            pay_rec = await self.payments_service.repo.find_payment_by_razorpay_id(rzp_payment_id)
            if pay_rec:
                order_doc = await self.repo.find_by_id(pay_rec["order_id"])

        if not order_doc:
            await self.payments_service.finish_webhook_event(
                provider="RAZORPAY",
                event_key=str(event_key),
                status="IGNORED",
                note="No matching DorReach order found.",
            )
            return {"status": "ignored", "event_type": event_type}

        order_num = order_doc["order_number"]
        if event_type in ("payment.captured", "order.paid") and rzp_payment_id:
            await self._finalize_paid_order(
                order_doc,
                razorpay_order_id=rzp_order_id or order_doc.get("razorpay_order_id") or "",
                razorpay_payment_id=rzp_payment_id,
                actor_id="webhook",
                actor_role="system",
                actor_name="Razorpay Webhook",
                payment_method_detail=pay_entity.get("method"),
                gateway_fee_paise=pay_entity.get("fee"),
                gateway_tax_paise=pay_entity.get("tax"),
                source_note=f"Confirmed via Razorpay webhook ({event_type}).",
            )
        elif event_type == "payment.authorized" and rzp_payment_id:
            await self.payments_service.record_verified_payment(
                order_id=order_doc["_id"],
                order_number=order_num,
                user_id=order_doc["user_id"],
                amount=float(order_doc["total"]),
                customer_payment_charge=float(order_doc.get("payment_charge", 0.0) or 0.0),
                razorpay_order_id=rzp_order_id or "",
                razorpay_payment_id=rzp_payment_id,
                status=PaymentStatus.AUTHORIZED,
                payment_method_detail=pay_entity.get("method"),
            )
        elif event_type == "payment.failed":
            if order_doc["payment_status"] != PaymentStatus.PAID.value:
                await self.payments_service.record_failed_payment(
                    order_id=order_doc["_id"],
                    order_number=order_num,
                    user_id=order_doc["user_id"],
                    amount=float(order_doc["total"]),
                    razorpay_order_id=rzp_order_id,
                    razorpay_payment_id=rzp_payment_id,
                    error_code=pay_entity.get("error_code"),
                    error_description=pay_entity.get("error_description"),
                )
                await self.repo.atomic_transition(
                    {"_id": order_doc["_id"], "payment_status": {"$ne": PaymentStatus.PAID.value}},
                    set_fields={"payment_status": PaymentStatus.FAILED.value, "updated_at": utc_now()},
                    push_payment_event=build_payment_event(
                        payment_status=PaymentStatus.FAILED,
                        timestamp=utc_now(),
                        actor_id="webhook",
                        actor_name="Razorpay Webhook",
                        note=pay_entity.get("error_description") or "Payment failed (webhook).",
                    ),
                )
        elif event_type in ("refund.processed", "refund.failed") and ref_entity.get("id"):
            ref_status = "PROCESSED" if event_type == "refund.processed" else "FAILED"
            await self.payments_service.upsert_refund_from_webhook(
                order_id=order_doc["_id"],
                order_number=order_num,
                razorpay_payment_id=rzp_payment_id or "",
                razorpay_refund_id=ref_entity["id"],
                amount_paise=int(ref_entity.get("amount", 0)),
                status=ref_status,
            )
            if ref_status == "PROCESSED":
                all_refunds = await self.payments_service.get_order_refunds(order_doc["_id"])
                refunded_total = sum(r["amount"] for r in all_refunds if r["status"] == "PROCESSED")
                new_pay_status = (
                    PaymentStatus.REFUNDED
                    if refunded_total + 0.01 >= float(order_doc["total"])
                    else PaymentStatus.PARTIALLY_REFUNDED
                )
                await self.repo.atomic_transition(
                    {"_id": order_doc["_id"]},
                    set_fields={"payment_status": new_pay_status.value, "updated_at": utc_now()},
                )

        await self.payments_service.finish_webhook_event(
            provider="RAZORPAY",
            event_key=str(event_key),
            status="PROCESSED",
            order_number=order_num,
            note=f"Handled {event_type}.",
        )
        return {"status": "processed", "order_number": order_num, "event_type": event_type}

    async def process_shiprocket_webhook(self, body: dict[str, Any], api_key_header: str) -> dict[str, Any]:
        settings = get_settings()
        if not settings.is_shiprocket_webhook_configured:
            raise AppError("Shiprocket webhook secret is not configured.", status_code=503, code="WEBHOOK_NOT_CONFIGURED")
        if not self.shipping_service.verify_webhook_secret(api_key_header):
            raise AppError("Invalid Shiprocket webhook key.", status_code=401, code="INVALID_WEBHOOK_SIGNATURE")

        awb = str(body.get("awb") or "").strip()
        status_label = str(body.get("current_status") or body.get("shipment_status") or "")
        status_code_raw = body.get("current_status_id") or body.get("shipment_status_id")
        try:
            status_code = int(status_code_raw) if status_code_raw is not None else None
        except (ValueError, TypeError):
            status_code = None
        timestamp_raw = str(body.get("current_timestamp") or "")
        scans = body.get("scans") or []
        latest_scan = scans[0] if isinstance(scans, list) and scans else {}
        activity = str(latest_scan.get("activity") or status_label)
        location = str(latest_scan.get("location") or "")

        event_key = f"{awb}:{status_label}:{timestamp_raw}:{activity}"[:200]
        claimed = await self.payments_service.claim_webhook_event(
            provider="SHIPROCKET",
            event_key=event_key,
            event_type=status_label or "TRACKING_UPDATE",
            payload_summary={"awb": awb, "status": status_label, "status_id": status_code},
        )
        if not claimed:
            return {"status": "duplicate"}

        shipment, mapped_status = await self.shipping_service.record_webhook_tracking_event(
            awb_number=awb,
            status_label=status_label,
            status_code=status_code,
            activity=activity,
            location=location,
            event_time_raw=timestamp_raw or None,
        )
        order_doc = await self.repo.find_by_awb(awb) if awb else None
        order_num = order_doc["order_number"] if order_doc else None

        if order_doc and mapped_status:
            now = utc_now()
            await self.repo.atomic_transition(
                {"_id": order_doc["_id"]},
                set_fields={
                    "status": mapped_status,
                    "shipping_status": mapped_status,
                    "updated_at": now,
                },
                push_status_event=build_status_event(
                    status=OrderStatus(mapped_status),
                    timestamp=now,
                    actor_id="webhook",
                    actor_role="system",
                    actor_name="Shiprocket Webhook",
                    note=f"{status_label}" + (f" — {location}" if location else ""),
                ),
            )

        await self.payments_service.finish_webhook_event(
            provider="SHIPROCKET",
            event_key=event_key,
            status="PROCESSED" if (shipment or order_doc) else "IGNORED",
            order_number=order_num,
            note=f"Mapped to {mapped_status or 'unmapped'}.",
        )
        return {"status": "processed", "awb": awb, "mapped_status": mapped_status}

    # --- Customer Read / Track / Invoice / Cancel ---
    async def list_my_orders(
        self,
        user_id: str,
        *,
        status: str | None = None,
        page: int = 1,
        limit: int = 20,
    ) -> tuple[list[dict[str, Any]], dict[str, int]]:
        uid = parse_object_id(user_id, "user_id")
        query: dict[str, Any] = {"user_id": uid}
        if status and status.upper() != "ALL":
            query["status"] = status.upper()
        skip = (page - 1) * limit
        docs, total = await self.repo.find_paginated(query, skip=skip, limit=limit)
        return [serialize_order(d, include_internal_shipping=True) for d in docs], build_pagination_meta(
            page=page, limit=limit, total=total
        )

    async def _find_user_order_doc(self, user_id: str, id_or_number: str) -> dict[str, Any]:
        uid = parse_object_id(user_id, "user_id")
        doc = None
        if is_valid_object_id(id_or_number):
            doc = await self.repo.find_by_id_for_user(parse_object_id(id_or_number), uid)
        if doc is None:
            doc = await self.repo.find_by_number_for_user(id_or_number, uid)
        if not doc:
            raise NotFoundError("Order not found.", code="ORDER_NOT_FOUND")
        return doc

    async def _find_admin_order_doc(self, id_or_number: str) -> dict[str, Any]:
        doc = None
        if is_valid_object_id(id_or_number):
            doc = await self.repo.find_by_id(parse_object_id(id_or_number))
        if doc is None:
            doc = await self.repo.find_by_number(id_or_number)
        if not doc:
            raise NotFoundError("Order not found.", code="ORDER_NOT_FOUND")
        return doc

    async def get_my_order(self, user_id: str, id_or_number: str) -> dict[str, Any]:
        return serialize_order(await self._find_user_order_doc(user_id, id_or_number))

    async def get_my_order_tracking(self, user_id: str, id_or_number: str) -> dict[str, Any]:
        doc = await self._find_user_order_doc(user_id, id_or_number)
        shipment = await self.shipping_service.get_shipment_for_order(doc["_id"])
        events = await self.shipping_service.get_events_for_order(doc["_id"])
        return {
            "order": serialize_order(doc),
            "shipment": shipment,
            "tracking_events": events,
        }

    async def get_invoice_pdf_for_user(self, user_id: str, id_or_number: str) -> tuple[str, bytes]:
        doc = await self._find_user_order_doc(user_id, id_or_number)
        return await self._render_invoice_for_doc(doc)

    async def get_invoice_pdf_for_admin(self, id_or_number: str) -> tuple[str, bytes]:
        doc = await self._find_admin_order_doc(id_or_number)
        return await self._render_invoice_for_doc(doc)

    async def _render_invoice_for_doc(self, doc: dict[str, Any]) -> tuple[str, bytes]:
        if doc["payment_method"] == PaymentMethod.RAZORPAY.value and doc["status"] == OrderStatus.PAYMENT_PENDING.value:
            raise ConflictError(
                "Invoice will be generated once payment is verified.",
                code="INVOICE_NOT_READY",
            )
        invoice = await self.invoices_service.ensure_invoice_for_order(doc)
        if not doc.get("invoice_number"):
            await self.repo.atomic_transition(
                {"_id": doc["_id"]},
                set_fields={
                    "invoice_number": invoice["invoice_number"],
                    "invoice_id": ObjectId(invoice["id"]),
                    "updated_at": utc_now(),
                },
            )
        pdf_bytes = await self.invoices_service.render_pdf(invoice)
        safe_num = re.sub(r"[^A-Za-z0-9_-]+", "-", invoice["invoice_number"])
        return f"DorReach-Invoice-{safe_num}.pdf", pdf_bytes

    async def cancel_my_order(
        self,
        user: CurrentUser,
        order_id: str,
        payload: CancelOrderRequest,
    ) -> dict[str, Any]:
        uid = parse_object_id(user.id, "user_id")
        oid = parse_object_id(order_id, "order_id")
        current = await self.repo.find_by_id_for_user(oid, uid)
        if not current:
            raise NotFoundError("Order not found.", code="ORDER_NOT_FOUND")

        self.tracking_service.assert_customer_can_cancel(current["status"])

        now = utc_now()
        reason = payload.reason.strip() if payload.reason and payload.reason.strip() else "Cancelled by customer."
        allowed_values = [s.value for s in CUSTOMER_CANCELLABLE_STATUSES]

        updated = await self.repo.atomic_transition(
            {"_id": oid, "user_id": uid, "status": {"$in": allowed_values}},
            set_fields={
                "status": OrderStatus.CANCELLED.value,
                "cancelled_reason": reason,
                "cancelled_by_role": "customer",
                "updated_at": now,
            },
            push_status_event=build_status_event(
                status=OrderStatus.CANCELLED,
                timestamp=now,
                actor_id=user.id,
                actor_role=user.role,
                actor_name=user.name,
                note=reason,
            ),
        )
        if updated is None:
            latest = await self.repo.find_by_id_for_user(oid, uid)
            if latest:
                self.tracking_service.assert_customer_can_cancel(latest["status"])
            raise NotFoundError("Order not found.", code="ORDER_NOT_FOUND")

        if self.tracking_service.should_restore_stock_on_cancel(current["status"]):
            await self.inventory_service.restore_items(
                [
                    ReservationItem(
                        product_id=item["product_id"],
                        sku=item["sku"],
                        quantity=int(item["quantity"]),
                        product_name=item.get("product_name", ""),
                    )
                    for item in updated.get("items", [])
                ]
            )
        return serialize_order(updated)

    # --- Admin Order Management ---
    def _build_admin_query(
        self,
        *,
        search: str | None = None,
        status: str | None = None,
        shipping_status: str | None = None,
        payment_status: str | None = None,
        payment_method: str | None = None,
        date_from: str | None = None,
        date_to: str | None = None,
    ) -> dict[str, Any]:
        query: dict[str, Any] = {}
        if status and status.upper() != "ALL":
            query["status"] = status.upper()
        if shipping_status and shipping_status.upper() != "ALL":
            query["shipping_status"] = shipping_status.upper()
        if payment_status and payment_status.upper() != "ALL":
            query["payment_status"] = payment_status.upper()
        if payment_method and payment_method.upper() != "ALL":
            query["payment_method"] = payment_method.upper()

        created_range: dict[str, datetime] = {}
        if date_from:
            try:
                parsed = datetime.strptime(date_from, "%Y-%m-%d").date()
                created_range["$gte"] = datetime.combine(parsed, time.min, tzinfo=timezone.utc)
            except ValueError as exc:
                raise BadRequestError("date_from must be YYYY-MM-DD.", code="INVALID_DATE") from exc
        if date_to:
            try:
                parsed = datetime.strptime(date_to, "%Y-%m-%d").date()
                created_range["$lte"] = datetime.combine(parsed, time.max, tzinfo=timezone.utc)
            except ValueError as exc:
                raise BadRequestError("date_to must be YYYY-MM-DD.", code="INVALID_DATE") from exc
        if created_range:
            query["created_at"] = created_range

        if search and search.strip():
            pattern = re.escape(search.strip())
            query["$or"] = [
                {"order_number": {"$regex": pattern, "$options": "i"}},
                {"customer_name": {"$regex": pattern, "$options": "i"}},
                {"customer_phone": {"$regex": pattern, "$options": "i"}},
                {"customer_email": {"$regex": pattern, "$options": "i"}},
                {"awb_number": {"$regex": pattern, "$options": "i"}},
                {"razorpay_payment_id": {"$regex": pattern, "$options": "i"}},
                {"address_snapshot.phone": {"$regex": pattern, "$options": "i"}},
                {"address_snapshot.recipient_name": {"$regex": pattern, "$options": "i"}},
            ]
        return query

    async def list_admin_orders(
        self,
        *,
        search: str | None = None,
        status: str | None = None,
        shipping_status: str | None = None,
        payment_status: str | None = None,
        payment_method: str | None = None,
        date_from: str | None = None,
        date_to: str | None = None,
        page: int = 1,
        limit: int = 20,
    ) -> tuple[list[dict[str, Any]], dict[str, int]]:
        query = self._build_admin_query(
            search=search,
            status=status,
            shipping_status=shipping_status,
            payment_status=payment_status,
            payment_method=payment_method,
            date_from=date_from,
            date_to=date_to,
        )
        skip = (page - 1) * limit
        docs, total = await self.repo.find_paginated(query, skip=skip, limit=limit)
        return [serialize_order(d, include_internal_shipping=True) for d in docs], build_pagination_meta(
            page=page, limit=limit, total=total
        )

    async def export_admin_orders_csv_data(
        self,
        *,
        search: str | None = None,
        status: str | None = None,
        shipping_status: str | None = None,
        payment_status: str | None = None,
        payment_method: str | None = None,
        date_from: str | None = None,
        date_to: str | None = None,
    ) -> tuple[str, list[str], list[list[Any]]]:
        query = self._build_admin_query(
            search=search,
            status=status,
            shipping_status=shipping_status,
            payment_status=payment_status,
            payment_method=payment_method,
            date_from=date_from,
            date_to=date_to,
        )
        docs = await self.repo.find_all(query, limit=5000)
        headers = [
            "Order Number",
            "Invoice Number",
            "Date",
            "Customer Name",
            "Phone",
            "State",
            "PIN Code",
            "Status",
            "Shipping Status",
            "Payment Method",
            "Payment Status",
            "Razorpay Payment ID",
            "Subtotal",
            "GST Total",
            "Shipping Charge",
            "Payment Charge",
            "Gateway Fee Actual",
            "Total",
            "Courier",
            "AWB",
            "Packed Weight (kg)",
            "Volumetric Weight (kg)",
            "Billable Weight (kg)",
            "Weight Basis",
            "Box Preset",
        ]
        rows: list[list[Any]] = []
        for raw in docs:
            o = serialize_order(raw, include_internal_shipping=True)
            gst = o.get("gst_breakdown") or {}
            addr = o.get("address_snapshot") or {}
            snap = o.get("shipping_snapshot") or {}
            rows.append(
                [
                    o["order_number"],
                    o.get("invoice_number") or "",
                    o.get("created_at") or "",
                    o.get("customer_name") or "",
                    addr.get("phone") or o.get("customer_phone") or "",
                    addr.get("state") or "",
                    addr.get("pincode") or "",
                    o["status"],
                    o.get("shipping_status") or "",
                    o["payment_method"],
                    o["payment_status"],
                    o.get("razorpay_payment_id") or "",
                    o["subtotal"],
                    gst.get("total_gst", 0),
                    o["shipping_charge"],
                    o["payment_charge"],
                    o.get("gateway_fee_actual") if o.get("gateway_fee_actual") is not None else "",
                    o["total"],
                    o.get("courier_name") or "",
                    o.get("awb_number") or "",
                    snap.get("actual_packed_weight_kg") if snap.get("actual_packed_weight_kg") is not None else "",
                    snap.get("volumetric_weight_kg") if snap.get("volumetric_weight_kg") is not None else "",
                    snap.get("chargeable_weight_kg") if snap.get("chargeable_weight_kg") is not None else "",
                    snap.get("weight_basis") or "",
                    snap.get("package_preset_code") or "",
                ]
            )
        return "dorreach-orders.csv", headers, rows

    async def get_admin_order(self, id_or_number: str) -> dict[str, Any]:
        return serialize_order(await self._find_admin_order_doc(id_or_number), include_internal_shipping=True)

    async def get_admin_order_full_detail(self, id_or_number: str) -> dict[str, Any]:
        doc = await self._find_admin_order_doc(id_or_number)
        oid = doc["_id"]
        payments = await self.payments_service.get_order_payments(oid)
        refunds = await self.payments_service.get_order_refunds(oid)
        invoice = await self.invoices_service.get_by_order_id(oid)
        shipment = await self.shipping_service.get_shipment_for_order(oid)
        tracking_events = await self.shipping_service.get_events_for_order(oid)
        webhooks, _ = await self.payments_service.list_webhooks(order_number=doc["order_number"], limit=50)
        return {
            "order": serialize_order(doc, include_internal_shipping=True),
            "payments": payments,
            "refunds": refunds,
            "invoice": invoice,
            "shipment": shipment,
            "tracking_events": tracking_events,
            "webhook_events": webhooks,
        }

    async def _apply_shipment_to_order(
        self,
        order_doc: dict[str, Any],
        shipment: dict[str, Any],
        *,
        actor_id: str,
        actor_name: str,
        effective_snapshot: dict[str, Any] | None = None,
        previous_snapshot: dict[str, Any] | None = None,
        override_reason: str | None = None,
    ) -> dict[str, Any]:
        now = utc_now()
        courier = dict(order_doc.get("courier") or {})
        courier["name"] = shipment.get("courier_name") or courier.get("name")
        courier["tracking_id"] = shipment.get("awb_number") or courier.get("tracking_id")
        courier["tracking_url"] = shipment.get("tracking_url") or courier.get("tracking_url")
        courier["dispatched_at"] = now

        next_status = order_doc["status"]
        if order_doc["status"] in (
            OrderStatus.CONFIRMED.value,
            OrderStatus.PROCESSING.value,
            OrderStatus.PACKED.value,
            OrderStatus.READY_TO_SHIP.value,
        ):
            next_status = OrderStatus.SHIPMENT_CREATED.value

        set_fields: dict[str, Any] = {
            "status": next_status,
            "shipping_status": shipment.get("status"),
            "shipment_id": ObjectId(shipment["id"]),
            "awb_number": shipment.get("awb_number"),
            "courier_company_id": shipment.get("courier_company_id"),
            "courier_name": shipment.get("courier_name"),
            "courier_selection_strategy": shipment.get("selection_strategy"),
            "quoted_shipping_rate": shipment.get("quoted_total"),
            "estimated_delivery_date": shipment.get("estimated_delivery_date"),
            "tracking_url": shipment.get("tracking_url"),
            "label_url": shipment.get("label_url"),
            "manifest_url": shipment.get("manifest_url"),
            "courier": courier,
            "updated_at": now,
        }
        if effective_snapshot is not None:
            set_fields["shipping_snapshot"] = effective_snapshot

        override_event = None
        if previous_snapshot is not None and effective_snapshot is not None:
            override_event = {
                "timestamp": now,
                "actor_id": actor_id,
                "actor_name": actor_name,
                "reason": override_reason or effective_snapshot.get("override_reason") or "Manual shipment override",
                "previous_values": {
                    "final_packed_weight_grams": previous_snapshot.get("final_packed_weight_grams"),
                    "chargeable_weight_kg": previous_snapshot.get("chargeable_weight_kg"),
                    "length_cm": previous_snapshot.get("length_cm"),
                    "breadth_cm": previous_snapshot.get("breadth_cm"),
                    "height_cm": previous_snapshot.get("height_cm"),
                    "package_preset_code": previous_snapshot.get("package_preset_code"),
                },
                "new_values": {
                    "final_packed_weight_grams": effective_snapshot.get("final_packed_weight_grams"),
                    "chargeable_weight_kg": effective_snapshot.get("chargeable_weight_kg"),
                    "length_cm": effective_snapshot.get("length_cm"),
                    "breadth_cm": effective_snapshot.get("breadth_cm"),
                    "height_cm": effective_snapshot.get("height_cm"),
                    "package_preset_code": effective_snapshot.get("package_preset_code"),
                },
            }

        note = f"Shiprocket shipment created ({shipment.get('courier_name') or 'Courier'}, AWB: {shipment.get('awb_number')})."
        if shipment.get("auto_selected"):
            note += f" [Auto-selected via {shipment.get('selection_strategy')}]"
        elif shipment.get("courier_override"):
            extra = f": {shipment.get('courier_override_reason')}" if shipment.get("courier_override_reason") else ""
            note += f" [Courier overridden by admin{extra}]"
        if override_event:
            note += f" [Manual shipping override: {override_event['reason']}]"

        updated = await self.repo.atomic_transition(
            {"_id": order_doc["_id"]},
            set_fields=set_fields,
            push_status_event=build_status_event(
                status=OrderStatus(next_status),
                timestamp=now,
                actor_id=actor_id,
                actor_role="admin" if actor_id != "system" else "system",
                actor_name=actor_name,
                note=note,
            ),
            push_shipping_override_event=override_event,
        )
        return updated or order_doc

    async def admin_override_shipping(
        self, admin: CurrentUser, order_id: str, payload: ShippingOverrideRequest
    ) -> dict[str, Any]:
        doc = await self._find_admin_order_doc(order_id)
        if doc.get("awb_number"):
            raise ConflictError(
                "Cannot override shipping weight/dimensions after an AWB has already been assigned.",
                code="SHIPMENT_ALREADY_ASSIGNED",
            )
        ship_cfg = await self.settings_service.get_shipping_settings()
        new_snap, prev_snap = self.shipping_service.build_effective_shipping_snapshot(
            doc,
            ship_cfg,
            package_preset_code=payload.package_preset_code,
            override_weight_kg=payload.weight_kg,
            override_length_cm=payload.length_cm,
            override_breadth_cm=payload.breadth_cm,
            override_height_cm=payload.height_cm,
            override_reason=payload.override_reason,
        )
        now = utc_now()
        override_event = {
            "timestamp": now,
            "actor_id": admin.id,
            "actor_name": admin.name,
            "reason": payload.override_reason,
            "previous_values": {
                "final_packed_weight_grams": (prev_snap or {}).get("final_packed_weight_grams"),
                "chargeable_weight_kg": (prev_snap or {}).get("chargeable_weight_kg"),
                "length_cm": (prev_snap or {}).get("length_cm"),
                "breadth_cm": (prev_snap or {}).get("breadth_cm"),
                "height_cm": (prev_snap or {}).get("height_cm"),
                "package_preset_code": (prev_snap or {}).get("package_preset_code"),
            },
            "new_values": {
                "final_packed_weight_grams": new_snap.get("final_packed_weight_grams"),
                "chargeable_weight_kg": new_snap.get("chargeable_weight_kg"),
                "length_cm": new_snap.get("length_cm"),
                "breadth_cm": new_snap.get("breadth_cm"),
                "height_cm": new_snap.get("height_cm"),
                "package_preset_code": new_snap.get("package_preset_code"),
            },
        }
        updated = await self.repo.atomic_transition(
            {"_id": doc["_id"]},
            set_fields={"shipping_snapshot": new_snap, "updated_at": now},
            push_status_event=build_status_event(
                status=OrderStatus(doc["status"]),
                timestamp=now,
                actor_id=admin.id,
                actor_role=admin.role,
                actor_name=admin.name,
                note=(
                    f"Shipping snapshot overridden ({new_snap.get('length_cm')}×{new_snap.get('breadth_cm')}×"
                    f"{new_snap.get('height_cm')} cm, billable {new_snap.get('chargeable_weight_kg')} kg). "
                    f"Reason: {payload.override_reason}"
                ),
            ),
            push_shipping_override_event=override_event,
        )
        assert updated is not None
        return serialize_order(updated, include_internal_shipping=True)

    async def admin_get_courier_quotes(self, order_id: str) -> dict[str, Any]:
        doc = await self._find_admin_order_doc(order_id)
        ship_cfg = await self.settings_service.get_shipping_settings()
        eff_snap, _ = self.shipping_service.build_effective_shipping_snapshot(doc, ship_cfg)
        if not eff_snap.get("is_complete"):
            raise BadRequestError(
                "Cannot fetch live courier quotes because mandatory product shipping weight/dimensions are missing.",
                code="SHIPPING_INFO_INCOMPLETE",
                details={"missing_items": eff_snap.get("missing_items", [])},
            )
        addr = doc.get("address_snapshot") or {}
        is_cod = doc.get("payment_method") == "COD" and doc.get("payment_status") != "PAID"
        return await self.shipping_service.check_serviceability(
            delivery_pincode=str(addr.get("pincode") or ""),
            weight_kg=float(eff_snap["chargeable_weight_kg"]),
            cod=is_cod,
            order_value=float(doc.get("total", 0.0) or 0.0),
            length_cm=float(eff_snap["length_cm"]),
            breadth_cm=float(eff_snap["breadth_cm"]),
            height_cm=float(eff_snap["height_cm"]),
            include_internal_selection=True,
        )

    async def admin_update_shipping_billing(
        self, admin: CurrentUser, order_id: str, payload: CourierBillingAdjustmentRequest
    ) -> dict[str, Any]:
        doc = await self._find_admin_order_doc(order_id)
        shipment = await self.shipping_service.update_billing_reconciliation(doc["_id"], payload)
        recon = shipment.get("billing_reconciliation") or {}
        await self.repo.atomic_transition(
            {"_id": doc["_id"]},
            set_fields={"updated_at": utc_now()},
            push_status_event=build_status_event(
                status=OrderStatus(doc["status"]),
                timestamp=utc_now(),
                actor_id=admin.id,
                actor_role=admin.role,
                actor_name=admin.name,
                note=(
                    f"Courier billing reconciled: final ₹{recon.get('final_billed_amount', 0):.2f} "
                    f"(variance ₹{recon.get('billing_variance', 0):+.2f})."
                ),
            ),
        )
        return {"shipment": shipment, "billing_reconciliation": recon}

    async def admin_create_shipment(
        self, admin: CurrentUser, order_id: str, payload: CreateShipmentAdminRequest
    ) -> dict[str, Any]:
        doc = await self._find_admin_order_doc(order_id)
        if doc["status"] in (OrderStatus.CANCELLED.value, OrderStatus.PAYMENT_PENDING.value):
            raise ConflictError(
                f"Cannot create shipment for order in {doc['status']} status.",
                code="ORDER_NOT_ELIGIBLE_FOR_SHIPMENT",
            )
        shipment, eff_snap, prev_snap = await self.shipping_service.create_shipment_for_order(
            doc,
            courier_company_id=payload.courier_company_id,
            courier_override_reason=payload.courier_override_reason,
            package_preset_code=payload.package_preset_code,
            weight_kg=payload.weight_kg,
            length_cm=payload.length_cm,
            breadth_cm=payload.breadth_cm,
            height_cm=payload.height_cm,
            override_reason=payload.override_reason,
            generate_manifest=payload.generate_manifest,
        )
        updated = await self._apply_shipment_to_order(
            doc,
            shipment,
            actor_id=admin.id,
            actor_name=admin.name,
            effective_snapshot=eff_snap,
            previous_snapshot=prev_snap,
            override_reason=payload.override_reason,
        )
        return {"order": serialize_order(updated, include_internal_shipping=True), "shipment": shipment}

    async def admin_sync_tracking(self, admin: CurrentUser, order_id: str) -> dict[str, Any]:
        doc = await self._find_admin_order_doc(order_id)
        awb = doc.get("awb_number") or (doc.get("courier") or {}).get("tracking_id")
        if not awb:
            raise BadRequestError("No AWB tracking number assigned to this order yet.", code="NO_AWB_ASSIGNED")
        result = await self.shipping_service.sync_tracking_for_awb(awb)
        mapped = result.get("latest_mapped_status")
        if mapped:
            now = utc_now()
            await self.repo.atomic_transition(
                {"_id": doc["_id"]},
                set_fields={
                    "status": mapped if mapped != doc["status"] else doc["status"],
                    "shipping_status": mapped,
                    "tracking_url": result.get("tracking_url") or doc.get("tracking_url"),
                    "updated_at": now,
                },
                push_status_event=(
                    build_status_event(
                        status=OrderStatus(mapped),
                        timestamp=now,
                        actor_id=admin.id,
                        actor_role=admin.role,
                        actor_name=admin.name,
                        note=f"Tracking synced from Shiprocket ({mapped}).",
                    )
                    if mapped != doc["status"]
                    else None
                ),
            )
        return result

    async def admin_refund_order(self, admin: CurrentUser, order_id: str, payload: RefundRequest) -> dict[str, Any]:
        doc = await self._find_admin_order_doc(order_id)
        if doc["payment_status"] not in (
            PaymentStatus.PAID.value,
            PaymentStatus.PARTIALLY_REFUNDED.value,
        ):
            raise ConflictError(
                "Only paid or partially refunded orders can be refunded.",
                code="ORDER_NOT_REFUNDABLE",
            )
        existing_refunds = await self.payments_service.get_order_refunds(doc["_id"])
        refunded_so_far = sum(r["amount"] for r in existing_refunds if r["status"] in ("PROCESSED", "PENDING"))
        remaining = round(float(doc["total"]) - refunded_so_far, 2)
        if remaining <= 0:
            raise ConflictError("This order has already been fully refunded.", code="ALREADY_REFUNDED")

        amount = round(float(payload.amount), 2) if payload.amount is not None else remaining
        if amount > remaining + 0.001:
            raise BadRequestError(
                f"Refund amount exceeds refundable balance (₹{remaining:.2f}).",
                code="REFUND_AMOUNT_EXCEEDED",
            )

        refund = await self.payments_service.initiate_refund(
            order_id=doc["_id"],
            order_number=doc["order_number"],
            payment_method=doc["payment_method"],
            razorpay_payment_id=doc.get("razorpay_payment_id"),
            amount_inr=amount,
            reason=payload.reason,
            admin_id=admin.id,
            admin_name=admin.name,
        )

        new_total_refunded = round(refunded_so_far + amount, 2)
        new_pay_status = (
            PaymentStatus.REFUNDED
            if new_total_refunded + 0.01 >= float(doc["total"])
            else PaymentStatus.PARTIALLY_REFUNDED
        )
        now = utc_now()
        updated = await self.repo.atomic_transition(
            {"_id": doc["_id"]},
            set_fields={"payment_status": new_pay_status.value, "updated_at": now},
            push_payment_event=build_payment_event(
                payment_status=new_pay_status,
                timestamp=now,
                actor_id=admin.id,
                actor_name=admin.name,
                note=f"Refund of ₹{amount:.2f} ({refund['mode']}). Reason: {payload.reason}",
            ),
        )
        assert updated is not None
        return {"order": serialize_order(updated, include_internal_shipping=True), "refund": refund}

    async def admin_transition_status(
        self,
        admin: CurrentUser,
        order_id: str,
        payload: AdminOrderStatusRequest,
    ) -> dict[str, Any]:
        oid = parse_object_id(order_id, "order_id")
        current = await self.repo.find_by_id(oid)
        if not current:
            raise NotFoundError("Order not found.", code="ORDER_NOT_FOUND")

        current_status = current["status"]
        target = payload.status
        self.tracking_service.validate_transition(current_status, target)

        now = utc_now()
        set_fields: dict[str, Any] = {"status": target.value, "updated_at": now}
        note = payload.note.strip() if payload.note and payload.note.strip() else None

        if target == OrderStatus.CONFIRMED:
            if payload.delivery_charge is None:
                raise BadRequestError(
                    "Delivery charge is required when confirming an order (enter 0 for free delivery).",
                    code="DELIVERY_CHARGE_REQUIRED",
                )
            charge = round(float(payload.delivery_charge), 2)
            subtotal = round(float(current["subtotal"]), 2)
            payment_charge = round(float(current.get("payment_charge", 0.0) or 0.0), 2)
            discount = round(float(current.get("discount_amount", 0.0) or 0.0), 2)
            set_fields["delivery_charge"] = charge
            set_fields["shipping_charge"] = charge
            set_fields["total"] = round(subtotal - discount + charge + payment_charge, 2)
            if not note:
                note = f"Order confirmed. Delivery charge set to ₹{charge:g}."

        elif target == OrderStatus.SHIPPED:
            courier = dict(current.get("courier") or {})
            if payload.courier_name is not None:
                courier["name"] = payload.courier_name.strip() or None
                set_fields["courier_name"] = courier["name"]
            if payload.tracking_id is not None:
                courier["tracking_id"] = payload.tracking_id.strip() or None
                set_fields["awb_number"] = courier["tracking_id"]
            if payload.tracking_url is not None:
                courier["tracking_url"] = payload.tracking_url.strip() or None
                set_fields["tracking_url"] = courier["tracking_url"]
            courier["dispatched_at"] = now
            set_fields["courier"] = courier
            set_fields["shipping_status"] = OrderStatus.SHIPPED.value
            if not note and courier.get("name"):
                tid = f" (Tracking: {courier['tracking_id']})" if courier.get("tracking_id") else ""
                note = f"Dispatched via {courier['name']}{tid}."

        elif target == OrderStatus.CANCELLED:
            cancel_reason = note or "Cancelled by admin."
            set_fields["cancelled_reason"] = cancel_reason
            set_fields["cancelled_by_role"] = "admin"
            note = cancel_reason

        updated = await self.repo.atomic_transition(
            {"_id": oid, "status": current_status},
            set_fields=set_fields,
            push_status_event=build_status_event(
                status=target,
                timestamp=now,
                actor_id=admin.id,
                actor_role=admin.role,
                actor_name=admin.name,
                note=note,
            ),
        )
        if updated is None:
            raise ConflictError(
                "Order status changed concurrently. Please refresh and try again.",
                code="CONCURRENT_STATUS_CHANGE",
            )

        if target == OrderStatus.CANCELLED and self.tracking_service.should_restore_stock_on_cancel(
            current_status
        ):
            await self.inventory_service.restore_items(
                [
                    ReservationItem(
                        product_id=item["product_id"],
                        sku=item["sku"],
                        quantity=int(item["quantity"]),
                        product_name=item.get("product_name", ""),
                    )
                    for item in updated.get("items", [])
                ]
            )
            if updated.get("shipment_id"):
                try:
                    await self.shipping_service.cancel_remote_shipment(oid)
                except AppError as exc:
                    logger.warning("Remote Shiprocket cancel failed for %s: %s", updated["order_number"], exc.message)

        return serialize_order(updated, include_internal_shipping=True)

    async def admin_update_tracking(
        self,
        admin: CurrentUser,
        order_id: str,
        payload: UpdateTrackingRequest,
    ) -> dict[str, Any]:
        oid = parse_object_id(order_id, "order_id")
        current = await self.repo.find_by_id(oid)
        if not current:
            raise NotFoundError("Order not found.", code="ORDER_NOT_FOUND")

        now = utc_now()
        courier = dict(current.get("courier") or {})
        set_fields: dict[str, Any] = {"updated_at": now}
        if payload.courier_name is not None:
            courier["name"] = payload.courier_name.strip() or None
            set_fields["courier_name"] = courier["name"]
        if payload.tracking_id is not None:
            courier["tracking_id"] = payload.tracking_id.strip() or None
            set_fields["awb_number"] = courier["tracking_id"]
        if payload.tracking_url is not None:
            courier["tracking_url"] = payload.tracking_url.strip() or None
            set_fields["tracking_url"] = courier["tracking_url"]
        set_fields["courier"] = courier

        status_event = None
        if payload.note and payload.note.strip():
            status_event = build_status_event(
                status=OrderStatus(current["status"]),
                timestamp=now,
                actor_id=admin.id,
                actor_role=admin.role,
                actor_name=admin.name,
                note=payload.note.strip(),
            )

        updated = await self.repo.atomic_transition(
            {"_id": oid},
            set_fields=set_fields,
            push_status_event=status_event,
        )
        assert updated is not None
        return serialize_order(updated, include_internal_shipping=True)

    async def admin_update_payment(
        self,
        admin: CurrentUser,
        order_id: str,
        payload: UpdatePaymentStatusRequest,
    ) -> dict[str, Any]:
        oid = parse_object_id(order_id, "order_id")
        current = await self.repo.find_by_id(oid)
        if not current:
            raise NotFoundError("Order not found.", code="ORDER_NOT_FOUND")

        now = utc_now()
        set_fields: dict[str, Any] = {
            "payment_status": payload.payment_status.value,
            "updated_at": now,
        }
        if payload.payment_reference is not None:
            set_fields["payment_reference"] = payload.payment_reference.strip() or None

        updated = await self.repo.atomic_transition(
            {"_id": oid},
            set_fields=set_fields,
            push_payment_event=build_payment_event(
                payment_status=payload.payment_status,
                timestamp=now,
                actor_id=admin.id,
                actor_name=admin.name,
                note=payload.note or f"Payment status updated to {payload.payment_status.value}.",
            ),
        )
        assert updated is not None
        if payload.payment_status == PaymentStatus.PAID and not updated.get("invoice_number"):
            inv = await self.invoices_service.ensure_invoice_for_order(updated)
            updated2 = await self.repo.atomic_transition(
                {"_id": oid},
                set_fields={"invoice_number": inv["invoice_number"], "invoice_id": ObjectId(inv["id"])},
            )
            if updated2:
                updated = updated2
        return serialize_order(updated, include_internal_shipping=True)

    async def get_customer_stats(self, user_ids: list[str]) -> dict[str, dict[str, Any]]:
        oids = [ObjectId(uid) for uid in user_ids if is_valid_object_id(uid)]
        return await self.repo.aggregate_customer_stats(oids)

    async def get_dashboard_metrics(self, today_start_utc: datetime) -> dict[str, Any]:
        return await self.repo.aggregate_dashboard_metrics(today_start_utc)
