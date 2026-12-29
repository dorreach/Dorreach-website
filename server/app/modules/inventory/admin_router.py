from fastapi import APIRouter, Depends, Query
from pymongo.asynchronous.database import AsyncDatabase

from app.core.database import get_db
from app.core.dependencies import CurrentUser, require_admin
from app.modules.inventory.service import InventoryService
from app.shared.responses import ok

router = APIRouter(prefix="/admin/inventory", tags=["Admin Inventory"])


@router.get("/low-stock")
async def get_low_stock(
    threshold: int = Query(default=10, ge=0, le=10000),
    limit: int = Query(default=50, ge=1, le=200),
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = InventoryService(db)
    rows = await service.list_low_stock(threshold=threshold, limit=limit)
    return ok(rows)
