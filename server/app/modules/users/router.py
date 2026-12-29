from fastapi import APIRouter, Depends, Response, status
from pymongo.asynchronous.database import AsyncDatabase

from app.core.config import get_settings
from app.core.database import get_db
from app.core.dependencies import CurrentUser, get_current_user
from app.modules.auth.service import AuthService
from app.modules.users.schemas import (
    AddressCreateRequest,
    AddressUpdateRequest,
    ChangePasswordRequest,
    UpdateProfileRequest,
)
from app.modules.users.service import UsersService
from app.shared.responses import ok

router = APIRouter(prefix="/users", tags=["Users & Addresses"])


@router.get("/me")
async def get_my_profile(
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
):
    service = UsersService(db)
    return ok(await service.get_public_user(current_user.id))


@router.patch("/me")
async def update_my_profile(
    payload: UpdateProfileRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
):
    service = UsersService(db)
    return ok(await service.update_profile(current_user.id, payload))


@router.post("/me/change-password")
async def change_my_password(
    payload: ChangePasswordRequest,
    response: Response,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
):
    users_service = UsersService(db)
    await users_service.change_password(current_user.id, payload)
    auth_service = AuthService(db)
    await auth_service.revoke_all_user_sessions(current_user.id)
    settings = get_settings()
    response.delete_cookie(
        key=settings.refresh_cookie_name,
        httponly=True,
        secure=settings.refresh_cookie_secure,
        samesite=settings.refresh_cookie_samesite,
        path=settings.refresh_cookie_path,
    )
    return ok({"message": "Password changed successfully. Please sign in again."})


@router.get("/me/addresses")
async def list_my_addresses(
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
):
    service = UsersService(db)
    return ok(await service.list_addresses(current_user.id))


@router.post("/me/addresses", status_code=status.HTTP_201_CREATED)
async def create_my_address(
    payload: AddressCreateRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
):
    service = UsersService(db)
    return ok(await service.create_address(current_user.id, payload))


@router.patch("/me/addresses/{address_id}")
async def update_my_address(
    address_id: str,
    payload: AddressUpdateRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
):
    service = UsersService(db)
    return ok(await service.update_address(current_user.id, address_id, payload))


@router.patch("/me/addresses/{address_id}/default")
async def set_default_my_address(
    address_id: str,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
):
    service = UsersService(db)
    return ok(await service.set_default_address(current_user.id, address_id))


@router.delete("/me/addresses/{address_id}")
async def delete_my_address(
    address_id: str,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
):
    service = UsersService(db)
    await service.delete_address(current_user.id, address_id)
    return ok({"deleted": True, "id": address_id})
