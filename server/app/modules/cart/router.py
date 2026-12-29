from fastapi import APIRouter, Depends
from pymongo.asynchronous.database import AsyncDatabase

from app.core.database import get_db
from app.core.dependencies import CurrentUser, get_current_user
from app.modules.cart.schemas import AddCartItemRequest, MergeCartRequest, UpdateCartItemRequest
from app.modules.cart.service import CartService
from app.shared.responses import ok

router = APIRouter(prefix="/cart", tags=["Cart"])


@router.get("")
async def get_cart(
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
):
    service = CartService(db)
    return ok(await service.get_cart(current_user.id))


@router.post("/items")
async def add_cart_item(
    payload: AddCartItemRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
):
    service = CartService(db)
    return ok(await service.add_item(current_user.id, payload))


@router.patch("/items/{sku}")
async def update_cart_item(
    sku: str,
    payload: UpdateCartItemRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
):
    service = CartService(db)
    return ok(await service.update_item(current_user.id, sku, payload))


@router.delete("/items/{sku}")
async def remove_cart_item(
    sku: str,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
):
    service = CartService(db)
    return ok(await service.remove_item(current_user.id, sku))


@router.delete("")
async def clear_cart(
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
):
    service = CartService(db)
    return ok(await service.clear_cart(current_user.id))


@router.post("/merge")
async def merge_guest_cart(
    payload: MergeCartRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
):
    service = CartService(db)
    return ok(await service.merge_guest_cart(current_user.id, payload))
