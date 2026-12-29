from fastapi import APIRouter, Depends
from pymongo.asynchronous.database import AsyncDatabase

from app.core.database import get_db
from app.core.dependencies import CurrentUser, require_admin
from app.modules.dashboard.service import DashboardService
from app.shared.responses import ok

router = APIRouter(prefix="/admin/dashboard", tags=["Admin Dashboard"])


@router.get("/summary")
async def get_dashboard_summary(
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = DashboardService(db)
    return ok(await service.get_summary())


@router.get("/counts")
async def get_lead_counts(
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = DashboardService(db)
    return ok(await service.get_lead_counts())
