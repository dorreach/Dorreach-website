from fastapi import APIRouter, Depends, Query
from pymongo.asynchronous.database import AsyncDatabase

from app.core.database import get_db
from app.core.dependencies import CurrentUser, require_admin
from app.core.exceptions import BadRequestError
from app.modules.translation.schemas import (
    ClearTranslationCacheRequest,
    UpdateLanguageSettingsRequest,
)
from app.services.translation_service import TranslationService
from app.shared.responses import ok

router = APIRouter(prefix="/admin/translation", tags=["Admin Translation"])


# Note: currently guarded by require_admin (roles: customer, admin).
# When a dedicated super_admin role is introduced, narrow /settings and /cache/clear to super_admin.
@router.get("/status")
async def get_translation_status(
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = TranslationService(db)
    return ok(await service.get_admin_status())


@router.patch("/settings")
async def update_translation_settings(
    payload: UpdateLanguageSettingsRequest,
    admin: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = TranslationService(db)
    try:
        await service.update_language_settings(
            default_language=payload.default_language,
            enabled_languages=payload.enabled_languages,
            updated_by=admin.email or admin.phone or admin.id,
        )
    except ValueError as exc:
        raise BadRequestError(str(exc), code="INVALID_LANGUAGE_SETTINGS") from exc
    return ok(await service.get_admin_status())


@router.get("/failures")
async def list_translation_failures(
    limit: int = Query(default=50, ge=1, le=200),
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = TranslationService(db)
    return ok(await service.list_failures(limit=limit))


@router.post("/cache/clear")
async def clear_translation_cache(
    payload: ClearTranslationCacheRequest | None = None,
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = TranslationService(db)
    target = payload.target_lang if payload else None
    cleared = await service.clear_cache(target_lang=target)
    return ok(cleared)
