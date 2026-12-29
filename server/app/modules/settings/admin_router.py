from fastapi import APIRouter, Depends
from pymongo.asynchronous.database import AsyncDatabase

from app.core.database import get_db
from app.core.dependencies import CurrentUser, require_admin
from app.modules.settings.schemas import (
    UpdateGstSettingsRequest,
    UpdatePaymentSettingsRequest,
    UpdateSettingsRequest,
    UpdateShippingSettingsRequest,
)
from app.modules.settings.service import SettingsService
from app.shared.responses import ok

router = APIRouter(prefix="/admin/settings", tags=["Admin Settings"])


@router.get("")
async def get_admin_settings(
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = SettingsService(db)
    return ok(await service.get_admin_settings())


@router.patch("")
async def update_admin_settings(
    payload: UpdateSettingsRequest,
    admin: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = SettingsService(db)
    return ok(await service.update_settings(admin.id, payload))


@router.get("/gst")
async def get_gst_settings(
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = SettingsService(db)
    return ok(await service.get_gst_settings())


@router.patch("/gst")
async def update_gst_settings(
    payload: UpdateGstSettingsRequest,
    admin: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = SettingsService(db)
    return ok(await service.update_gst_settings(admin.id, payload))


@router.get("/payment")
async def get_payment_settings(
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = SettingsService(db)
    return ok(await service.get_payment_settings())


@router.patch("/payment")
async def update_payment_settings(
    payload: UpdatePaymentSettingsRequest,
    admin: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = SettingsService(db)
    return ok(await service.update_payment_settings(admin.id, payload))


@router.get("/shipping")
async def get_shipping_settings(
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = SettingsService(db)
    return ok(await service.get_shipping_settings())


@router.patch("/shipping")
async def update_shipping_settings(
    payload: UpdateShippingSettingsRequest,
    admin: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = SettingsService(db)
    return ok(await service.update_shipping_settings(admin.id, payload))
