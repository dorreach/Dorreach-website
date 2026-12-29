from fastapi import APIRouter, Depends, Request, Response, status
from pymongo.asynchronous.database import AsyncDatabase

from app.core.config import get_settings
from app.core.database import get_db
from app.core.dependencies import CurrentUser, get_current_user
from app.core.exceptions import AppError
from app.modules.auth.schemas import LoginRequest, RegisterRequest
from app.modules.auth.service import AuthService, AuthSessionResult
from app.shared.responses import ok

router = APIRouter(prefix="/auth", tags=["Auth"])


def _set_refresh_cookie(response: Response, refresh_token: str) -> None:
    settings = get_settings()
    response.set_cookie(
        key=settings.refresh_cookie_name,
        value=refresh_token,
        max_age=settings.refresh_token_expire_days * 24 * 60 * 60,
        httponly=True,
        secure=settings.refresh_cookie_secure,
        samesite=settings.refresh_cookie_samesite,
        path=settings.refresh_cookie_path,
    )


def _clear_refresh_cookie(response: Response) -> None:
    settings = get_settings()
    response.delete_cookie(
        key=settings.refresh_cookie_name,
        httponly=True,
        secure=settings.refresh_cookie_secure,
        samesite=settings.refresh_cookie_samesite,
        path=settings.refresh_cookie_path,
    )


def _session_response(result: AuthSessionResult, response: Response) -> dict:
    _set_refresh_cookie(response, result.refresh_token)
    return ok(
        {
            "access_token": result.access_token,
            "token_type": "bearer",
            "expires_in": result.expires_in,
            "user": result.user,
        }
    )


def _client_meta(request: Request) -> tuple[str | None, str | None]:
    user_agent = request.headers.get("user-agent")
    ip_address = request.client.host if request.client else None
    return user_agent, ip_address


@router.post("/register", status_code=status.HTTP_201_CREATED)
async def register(
    payload: RegisterRequest,
    request: Request,
    response: Response,
    db: AsyncDatabase = Depends(get_db),
):
    user_agent, ip_address = _client_meta(request)
    service = AuthService(db)
    result = await service.register(payload, user_agent=user_agent, ip_address=ip_address)
    return _session_response(result, response)


@router.post("/login")
async def login(
    payload: LoginRequest,
    request: Request,
    response: Response,
    db: AsyncDatabase = Depends(get_db),
):
    user_agent, ip_address = _client_meta(request)
    service = AuthService(db)
    result = await service.login(payload, user_agent=user_agent, ip_address=ip_address)
    return _session_response(result, response)


@router.post("/refresh")
async def refresh(
    request: Request,
    response: Response,
    db: AsyncDatabase = Depends(get_db),
):
    settings = get_settings()
    raw_token = request.cookies.get(settings.refresh_cookie_name)
    user_agent, ip_address = _client_meta(request)
    service = AuthService(db)
    try:
        result = await service.refresh(raw_token, user_agent=user_agent, ip_address=ip_address)
    except AppError:
        _clear_refresh_cookie(response)
        raise
    return _session_response(result, response)


@router.post("/logout")
async def logout(
    request: Request,
    response: Response,
    db: AsyncDatabase = Depends(get_db),
):
    settings = get_settings()
    raw_token = request.cookies.get(settings.refresh_cookie_name)
    service = AuthService(db)
    await service.logout(raw_token)
    _clear_refresh_cookie(response)
    return ok({"message": "Logged out successfully."})


@router.get("/me")
async def me(
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncDatabase = Depends(get_db),
):
    service = AuthService(db)
    user = await service.get_me(current_user.id)
    return ok(user)
