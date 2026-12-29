from fastapi import APIRouter, Depends, Header, Request, status
from pymongo.asynchronous.database import AsyncDatabase

from app.core.database import get_db
from app.core.dependencies import CurrentUser, get_optional_user_silent
from app.modules.enquiries.schemas import CreateEnquiryRequest
from app.modules.enquiries.service import EnquiriesService
from app.shared.responses import ok

router = APIRouter(prefix="/enquiries", tags=["Enquiries"])


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_enquiry(
    payload: CreateEnquiryRequest,
    request: Request,
    idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
    current_user: CurrentUser | None = Depends(get_optional_user_silent),
    db: AsyncDatabase = Depends(get_db),
):
    ip_address = request.client.host if request.client else None
    service = EnquiriesService(db)
    receipt = await service.submit_enquiry(
        payload,
        ip_address=ip_address,
        current_user=current_user,
        idempotency_key=idempotency_key,
    )
    return ok(receipt)
