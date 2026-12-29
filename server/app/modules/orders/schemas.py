from pydantic import BaseModel, Field

from app.modules.payments.models import PaymentMethod, PaymentStatus
from app.modules.tracking.models import OrderStatus


class CheckoutValidateRequest(BaseModel):
    address_id: str | None = None
    state: str | None = Field(default=None, max_length=80)
    pincode: str | None = Field(default=None, max_length=6)
    payment_method: PaymentMethod = PaymentMethod.RAZORPAY
    courier_company_id: int | None = None


class CreateOrderRequest(BaseModel):
    address_id: str = Field(..., min_length=1)
    payment_method: PaymentMethod = PaymentMethod.COD
    customer_note: str | None = Field(default=None, max_length=500)
    courier_company_id: int | None = None


class CancelOrderRequest(BaseModel):
    reason: str | None = Field(default=None, max_length=300)


class AdminOrderStatusRequest(BaseModel):
    status: OrderStatus
    delivery_charge: float | None = Field(default=None, ge=0)
    courier_name: str | None = Field(default=None, max_length=120)
    tracking_id: str | None = Field(default=None, max_length=120)
    tracking_url: str | None = Field(default=None, max_length=400)
    note: str | None = Field(default=None, max_length=400)


class UpdateTrackingRequest(BaseModel):
    courier_name: str | None = Field(default=None, max_length=120)
    tracking_id: str | None = Field(default=None, max_length=120)
    tracking_url: str | None = Field(default=None, max_length=400)
    note: str | None = Field(default=None, max_length=400)


class UpdatePaymentStatusRequest(BaseModel):
    payment_status: PaymentStatus
    payment_reference: str | None = Field(default=None, max_length=120)
    note: str | None = Field(default=None, max_length=400)
