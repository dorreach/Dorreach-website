from pydantic import BaseModel, Field, field_validator


class RazorpayCreateOrderRequest(BaseModel):
    address_id: str | None = None
    order_id: str | None = None  # Provided when retrying payment on an existing pending order
    customer_note: str | None = Field(default=None, max_length=500)
    courier_company_id: int | None = None


class RazorpayVerifyRequest(BaseModel):
    order_id: str = Field(..., min_length=1)
    razorpay_order_id: str = Field(..., min_length=1, max_length=120)
    razorpay_payment_id: str = Field(..., min_length=1, max_length=120)
    razorpay_signature: str = Field(..., min_length=1, max_length=256)


class RazorpayMarkFailedRequest(BaseModel):
    order_id: str = Field(..., min_length=1)
    razorpay_order_id: str | None = Field(default=None, max_length=120)
    razorpay_payment_id: str | None = Field(default=None, max_length=120)
    error_code: str | None = Field(default=None, max_length=100)
    error_description: str | None = Field(default=None, max_length=500)


class RefundRequest(BaseModel):
    amount: float | None = Field(default=None, gt=0)
    reason: str = Field(..., min_length=3, max_length=400)

    @field_validator("reason")
    @classmethod
    def clean_reason(cls, v: str) -> str:
        cleaned = v.strip()
        if len(cleaned) < 3:
            raise ValueError("Please provide a refund reason.")
        return cleaned
