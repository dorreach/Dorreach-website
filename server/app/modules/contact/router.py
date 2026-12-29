from fastapi import APIRouter, Depends, Header, Request, status
from pymongo.asynchronous.database import AsyncDatabase

from app.core.database import get_db
from app.core.dependencies import CurrentUser, get_optional_user_silent
from app.modules.contact.schemas import CreateContactMessageRequest
from app.modules.contact.service import ContactService
from app.shared.responses import ok

router = APIRouter(prefix="/contact", tags=["Contact"])


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_contact_message(
    payload: CreateContactMessageRequest,
    request: Request,
    idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
    current_user: CurrentUser | None = Depends(get_optional_user_silent),
    db: AsyncDatabase = Depends(get_db),
):
    ip_address = request.client.host if request.client else None
    service = ContactService(db)
    receipt = await service.submit_message(
        payload,
        ip_address=ip_address,
        current_user=current_user,
        idempotency_key=idempotency_key,
    )
    return ok(receipt)
