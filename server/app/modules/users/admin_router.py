from datetime import datetime

from fastapi import APIRouter, Depends, Query
from pymongo.asynchronous.database import AsyncDatabase

from app.core.database import get_db
from app.core.dependencies import CurrentUser, require_admin
from app.modules.auth.service import AuthService
from app.modules.orders.service import OrdersService
from app.modules.users.schemas import BlockCustomerRequest
from app.modules.users.service import UsersService
from app.shared.responses import ok

router = APIRouter(prefix="/admin/customers", tags=["Admin Customers"])


@router.get("")
async def list_customers(
    search: str | None = Query(default=None, max_length=120),
    is_blocked: bool | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    users_service = UsersService(db)
    orders_service = OrdersService(db)
    customers, meta = await users_service.list_customers_admin(
        search=search, is_blocked=is_blocked, page=page, limit=limit
    )
    stats = await orders_service.get_customer_stats([c["id"] for c in customers])
    for customer in customers:
        st = stats.get(customer["id"], {"order_count": 0, "total_spent": 0.0, "last_order_at": None})
        last_dt = st.get("last_order_at")
        customer["order_count"] = st["order_count"]
        customer["total_spent"] = st["total_spent"]
        customer["last_order_at"] = last_dt.isoformat() if isinstance(last_dt, datetime) else last_dt
    return ok(customers, meta=meta)


@router.get("/{customer_id}")
async def get_customer_detail(
    customer_id: str,
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=10, ge=1, le=50),
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    users_service = UsersService(db)
    orders_service = OrdersService(db)
    customer = await users_service.get_customer_admin(customer_id)
    addresses = await users_service.list_addresses(customer_id)
    orders, orders_meta = await orders_service.list_my_orders(customer_id, page=page, limit=limit)
    stats = await orders_service.get_customer_stats([customer_id])
    st = stats.get(customer_id, {"order_count": 0, "total_spent": 0.0, "last_order_at": None})
    last_dt = st.get("last_order_at")
    return ok(
        {
            "customer": {
                **customer,
                "order_count": st["order_count"],
                "total_spent": st["total_spent"],
                "last_order_at": last_dt.isoformat() if isinstance(last_dt, datetime) else last_dt,
            },
            "addresses": addresses,
            "orders": orders,
            "orders_meta": orders_meta,
        }
    )


@router.patch("/{customer_id}/block")
async def toggle_block_customer(
    customer_id: str,
    payload: BlockCustomerRequest,
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    users_service = UsersService(db)
    updated = await users_service.set_customer_blocked(customer_id, payload.is_blocked)
    if payload.is_blocked:
        auth_service = AuthService(db)
        await auth_service.revoke_all_user_sessions(customer_id)
    return ok(updated)
