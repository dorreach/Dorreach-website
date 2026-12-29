from fastapi import APIRouter, Depends
from pymongo.asynchronous.database import AsyncDatabase

from app.core.database import get_db
from app.modules.categories.service import CategoriesService
from app.shared.responses import ok

router = APIRouter(prefix="/categories", tags=["Categories"])


@router.get("")
async def list_public_categories(db: AsyncDatabase = Depends(get_db)):
    service = CategoriesService(db)
    categories = await service.list_public()
    return ok(categories)
