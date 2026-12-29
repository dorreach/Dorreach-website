import secrets
from dataclasses import dataclass
from typing import Any

from bson import ObjectId
from pymongo.asynchronous.database import AsyncDatabase

from app.core.config import get_settings
from app.core.exceptions import ForbiddenError, TooManyRequestsError, UnauthorizedError
from app.core.security import (
    create_access_token,
    generate_refresh_token,
    hash_password,
    hash_refresh_token,
    refresh_token_expiry,
    utc_now,
    verify_password,
)
from app.modules.auth.models import build_refresh_token_doc
from app.modules.auth.repository import RefreshTokensRepository
from app.modules.auth.schemas import LoginRequest, RegisterRequest
from app.modules.users.models import UserRole, serialize_user
from app.modules.users.service import UsersService
from app.shared.rate_limit import SlidingWindowRateLimiter
from app.shared.validators import parse_login_identifier

_settings = get_settings()
login_rate_limiter = SlidingWindowRateLimiter(
    max_attempts=_settings.login_rate_limit_max_attempts,
    window_seconds=_settings.login_rate_limit_window_seconds,
)


@dataclass(frozen=True)
class AuthSessionResult:
    access_token: str
    expires_in: int
    refresh_token: str
    user: dict[str, Any]


class AuthService:
    """Authentication and token-rotation rules. Uses UsersService, never UsersRepository."""

    def __init__(self, db: AsyncDatabase) -> None:
        self.tokens_repo = RefreshTokensRepository(db)
        self.users_service = UsersService(db)

    async def _issue_session(
        self,
        user: dict[str, Any],
        *,
        family_id: str | None = None,
        user_agent: str | None = None,
        ip_address: str | None = None,
    ) -> AuthSessionResult:
        raw_refresh = generate_refresh_token()
        token_hash = hash_refresh_token(raw_refresh)
        now = utc_now()
        fam_id = family_id or secrets.token_hex(16)

        await self.tokens_repo.insert_token(
            build_refresh_token_doc(
                user_id=ObjectId(user["id"]),
                token_hash=token_hash,
                family_id=fam_id,
                expires_at=refresh_token_expiry(),
                created_at=now,
                user_agent=user_agent,
                ip_address=ip_address,
            )
        )
        access_token, expires_in = create_access_token(user_id=user["id"], role=user["role"])
        return AuthSessionResult(
            access_token=access_token,
            expires_in=expires_in,
            refresh_token=raw_refresh,
            user=user,
        )

    async def register(
        self,
        payload: RegisterRequest,
        *,
        user_agent: str | None = None,
        ip_address: str | None = None,
    ) -> AuthSessionResult:
        password_hash = await hash_password(payload.password)
        user = await self.users_service.create_user(
            name=payload.name,
            email=payload.email,
            phone=payload.phone,
            password_hash=password_hash,
            role=UserRole.CUSTOMER,
        )
        return await self._issue_session(user, user_agent=user_agent, ip_address=ip_address)

    async def login(
        self,
        payload: LoginRequest,
        *,
        user_agent: str | None = None,
        ip_address: str | None = None,
    ) -> AuthSessionResult:
        kind, normalized = parse_login_identifier(payload.identifier)
        rate_key = f"{ip_address or 'unknown'}:{kind}:{normalized}"

        allowed, retry_after = await login_rate_limiter.check(rate_key)
        if not allowed:
            raise TooManyRequestsError(
                f"Too many failed login attempts. Please try again in {retry_after} seconds.",
                retry_after_seconds=retry_after,
            )

        if kind == "email":
            user_doc = await self.users_service.find_by_email_raw(normalized, include_password=True)
        else:
            user_doc = await self.users_service.find_by_phone_raw(normalized, include_password=True)

        password_ok = False
        if user_doc is not None:
            password_ok = await verify_password(payload.password, user_doc["password_hash"])

        if user_doc is None or not password_ok:
            await login_rate_limiter.record_failure(rate_key)
            raise UnauthorizedError("Invalid email/phone or password.", code="INVALID_CREDENTIALS")

        if user_doc.get("is_blocked", False):
            raise ForbiddenError(
                "Your account has been blocked. Please contact support.",
                code="ACCOUNT_BLOCKED",
            )

        await login_rate_limiter.reset(rate_key)
        public_user = serialize_user(user_doc)
        return await self._issue_session(public_user, user_agent=user_agent, ip_address=ip_address)

    async def refresh(
        self,
        raw_refresh_token: str | None,
        *,
        user_agent: str | None = None,
        ip_address: str | None = None,
    ) -> AuthSessionResult:
        if not raw_refresh_token:
            raise UnauthorizedError("Refresh token is missing.", code="REFRESH_REQUIRED")

        token_hash = hash_refresh_token(raw_refresh_token)
        stored = await self.tokens_repo.find_by_hash(token_hash)
        if stored is None:
            raise UnauthorizedError("Invalid refresh token.", code="INVALID_REFRESH_TOKEN")

        now = utc_now()
        if stored.get("revoked_at") is not None:
            # Refresh token reuse detected -> revoke the entire token family immediately.
            await self.tokens_repo.revoke_family(stored["family_id"], now)
            raise UnauthorizedError(
                "Session expired for security reasons. Please sign in again.",
                code="REFRESH_TOKEN_REUSED",
            )

        expires_at = stored.get("expires_at")
        if expires_at is None or expires_at <= now:
            await self.tokens_repo.revoke_family(stored["family_id"], now)
            raise UnauthorizedError("Refresh token has expired.", code="REFRESH_EXPIRED")

        user_doc = await self.users_service.get_by_id_raw(str(stored["user_id"]), include_password=False)
        if user_doc is None:
            await self.tokens_repo.revoke_family(stored["family_id"], now)
            raise UnauthorizedError("User account not found.", code="USER_NOT_FOUND")

        if user_doc.get("is_blocked", False):
            await self.tokens_repo.revoke_family(stored["family_id"], now)
            raise ForbiddenError(
                "Your account has been blocked. Please contact support.",
                code="ACCOUNT_BLOCKED",
            )

        new_raw_refresh = generate_refresh_token()
        new_hash = hash_refresh_token(new_raw_refresh)
        rotated = await self.tokens_repo.mark_rotated(stored["_id"], new_hash, now)
        if not rotated:
            # Concurrent replay of the same token.
            await self.tokens_repo.revoke_family(stored["family_id"], now)
            raise UnauthorizedError(
                "Session expired for security reasons. Please sign in again.",
                code="REFRESH_TOKEN_REUSED",
            )

        await self.tokens_repo.insert_token(
            build_refresh_token_doc(
                user_id=stored["user_id"],
                token_hash=new_hash,
                family_id=stored["family_id"],
                expires_at=refresh_token_expiry(),
                created_at=now,
                user_agent=user_agent,
                ip_address=ip_address,
            )
        )

        public_user = serialize_user(user_doc)
        access_token, expires_in = create_access_token(user_id=public_user["id"], role=public_user["role"])
        return AuthSessionResult(
            access_token=access_token,
            expires_in=expires_in,
            refresh_token=new_raw_refresh,
            user=public_user,
        )

    async def logout(self, raw_refresh_token: str | None) -> None:
        if not raw_refresh_token:
            return
        token_hash = hash_refresh_token(raw_refresh_token)
        stored = await self.tokens_repo.find_by_hash(token_hash)
        if stored is not None:
            await self.tokens_repo.revoke_family(stored["family_id"], utc_now())

    async def revoke_all_user_sessions(self, user_id: str) -> int:
        return await self.tokens_repo.revoke_all_for_user(ObjectId(user_id), utc_now())

    async def get_me(self, user_id: str) -> dict[str, Any]:
        return await self.users_service.get_public_user(user_id)
