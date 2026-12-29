from fastapi import APIRouter, Depends, File, Header, Request, UploadFile, status
from pymongo.asynchronous.database import AsyncDatabase

from app.core.database import get_db
from app.core.dependencies import CurrentUser, get_optional_user_silent
from app.modules.produce_listings.schemas import CreateProduceListingRequest
from app.modules.produce_listings.service import ProduceListingsService
from app.shared.responses import ok

router = APIRouter(prefix="/produce-listings", tags=["Produce Listings"])


@router.post("/upload-photo", status_code=status.HTTP_201_CREATED)
async def upload_produce_photo(
    request: Request,
    file: UploadFile = File(...),
    db: AsyncDatabase = Depends(get_db),
):
    ip_address = request.client.host if request.client else None
    service = ProduceListingsService(db)
    data = await service.upload_private_photo(file, ip_address=ip_address)
    return ok(data)


@router.post("", status_code=status.HTTP_201_CREATED)
async def submit_produce_listing(
    payload: CreateProduceListingRequest,
    request: Request,
    idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
    current_user: CurrentUser | None = Depends(get_optional_user_silent),
    db: AsyncDatabase = Depends(get_db),
):
    ip_address = request.client.host if request.client else None
    service = ProduceListingsService(db)
    receipt = await service.submit_listing(
        payload,
        ip_address=ip_address,
        current_user=current_user,
        idempotency_key=idempotency_key,
    )
    return ok(receipt)
