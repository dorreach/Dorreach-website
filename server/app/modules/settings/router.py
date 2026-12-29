from fastapi import APIRouter, Depends
from pymongo.asynchronous.database import AsyncDatabase

from app.core.database import get_db
from app.modules.settings.service import SettingsService
from app.shared.responses import ok

router = APIRouter(prefix="/settings", tags=["Settings"])


@router.get("/public")
async def get_public_settings(db: AsyncDatabase = Depends(get_db)):
    service = SettingsService(db)
    return ok(await service.get_public_settings())


@router.get("/checkout-config")
async def get_checkout_config(db: AsyncDatabase = Depends(get_db)):
    service = SettingsService(db)
    return ok(await service.get_public_checkout_config())
