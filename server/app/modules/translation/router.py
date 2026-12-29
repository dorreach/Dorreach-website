from fastapi import APIRouter, Depends
from pymongo.asynchronous.database import AsyncDatabase

from app.core.database import get_db
from app.modules.translation.schemas import TranslateBatchRequest, TranslateTextRequest
from app.services.translation_service import TranslationService
from app.shared.responses import ok

router = APIRouter(prefix="/translation", tags=["Translation"])


@router.get("/languages")
async def get_languages(db: AsyncDatabase = Depends(get_db)):
    service = TranslationService(db)
    return ok(await service.list_languages_public())


@router.post("/translate")
async def translate_text(
    payload: TranslateTextRequest,
    db: AsyncDatabase = Depends(get_db),
):
    service = TranslationService(db)
    result = await service.translate_text(
        payload.text,
        target_lang=payload.target_lang,
        source_lang=payload.source_lang,
    )
    return ok(result)


@router.post("/batch")
async def translate_batch(
    payload: TranslateBatchRequest,
    db: AsyncDatabase = Depends(get_db),
):
    service = TranslationService(db)
    result = await service.translate_batch(
        payload.texts,
        target_lang=payload.target_lang,
        source_lang=payload.source_lang,
    )
    return ok(result)
