from dataclasses import dataclass
from typing import Literal

import jwt
from bson import ObjectId
from bson.errors import InvalidId
from fastapi import Depends, Security
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pymongo.asynchronous.database import AsyncDatabase

from app.core.database import get_db
from app.core.exceptions import AppError, ForbiddenError, UnauthorizedError
from app.core.security import decode_access_token

UserRole = Literal["customer", "admin"]

_bearer_scheme = HTTPBearer(auto_error=False)


@dataclass(frozen=True)
class CurrentUser:
    id: str
    name: str
    email: str | None
    phone: str | None
    role: UserRole
    is_blocked: bool


async def _resolve_user_from_token(token: str, db: AsyncDatabase) -> CurrentUser:
    try:
        payload = decode_access_token(token)
    except jwt.ExpiredSignatureError as exc:
        raise UnauthorizedError("Access token has expired.", code="TOKEN_EXPIRED") from exc
    except jwt.PyJWTError as exc:
        raise UnauthorizedError("Invalid access token.", code="INVALID_TOKEN") from exc

    raw_user_id = payload.get("sub")
    if not raw_user_id:
        raise UnauthorizedError("Invalid access token subject.", code="INVALID_TOKEN")

    try:
        object_id = ObjectId(raw_user_id)
    except (InvalidId, TypeError) as exc:
        raise UnauthorizedError("Invalid user identifier in token.", code="INVALID_TOKEN") from exc

    doc = await db.users.find_one({"_id": object_id}, {"password_hash": 0})
    if not doc:
        raise UnauthorizedError("User account not found.", code="USER_NOT_FOUND")

    if doc.get("is_blocked", False):
        raise ForbiddenError("Your account has been blocked. Please contact support.", code="ACCOUNT_BLOCKED")

    return CurrentUser(
        id=str(doc["_id"]),
        name=doc["name"],
        email=doc.get("email"),
        phone=doc.get("phone"),
        role=doc["role"],
        is_blocked=bool(doc.get("is_blocked", False)),
    )


async def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Security(_bearer_scheme),
    db: AsyncDatabase = Depends(get_db),
) -> CurrentUser:
    if credentials is None or credentials.scheme.lower() != "bearer" or not credentials.credentials:
        raise UnauthorizedError("Authentication credentials were not provided.", code="AUTH_REQUIRED")
    return await _resolve_user_from_token(credentials.credentials, db)


async def get_optional_user(
    credentials: HTTPAuthorizationCredentials | None = Security(_bearer_scheme),
    db: AsyncDatabase = Depends(get_db),
) -> CurrentUser | None:
    if credentials is None or credentials.scheme.lower() != "bearer" or not credentials.credentials:
        return None
    return await _resolve_user_from_token(credentials.credentials, db)


async def get_optional_user_silent(
    credentials: HTTPAuthorizationCredentials | None = Security(_bearer_scheme),
    db: AsyncDatabase = Depends(get_db),
) -> CurrentUser | None:
    """Resolve user when a valid bearer token is attached, otherwise silently return None.

    Used on public lead forms so expired/stale tokens never block visitors from submitting.
    """
    if credentials is None or credentials.scheme.lower() != "bearer" or not credentials.credentials:
        return None
    try:
        return await _resolve_user_from_token(credentials.credentials, db)
    except AppError:
        return None


def require_roles(*allowed_roles: UserRole):
    async def _guard(user: CurrentUser = Depends(get_current_user)) -> CurrentUser:
        if user.role not in allowed_roles:
            raise ForbiddenError("You do not have permission to perform this action.", code="INSUFFICIENT_ROLE")
        return user

    return _guard


require_admin = require_roles("admin")
require_customer = require_roles("customer")
