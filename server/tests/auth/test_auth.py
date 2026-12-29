"""Tests for authentication, token rotation, reuse detection, rate limit, and role guards."""

import httpx
from pymongo.asynchronous.database import AsyncDatabase

from app.core.config import get_settings
from app.core.security import hash_password
from app.modules.users.models import UserRole
from app.modules.users.service import UsersService

API = "/api/v1"


async def test_health_check(client: httpx.AsyncClient):
    res = await client.get(f"{API}/health")
    assert res.status_code == 200
    body = res.json()
    assert body["success"] is True
    assert body["data"]["database"] == "connected"


async def test_register_and_login_with_email_and_phone(client: httpx.AsyncClient):
    settings = get_settings()
    reg_res = await client.post(
        f"{API}/auth/register",
        json={
            "name": "Ravi Kumar",
            "email": "Ravi@Example.com",
            "phone": "+91 98765 43210",
            "password": "StrongPassword123",
        },
    )
    assert reg_res.status_code == 201
    reg_data = reg_res.json()
    assert reg_data["success"] is True
    assert reg_data["data"]["user"]["email"] == "ravi@example.com"
    assert reg_data["data"]["user"]["phone"] == "9876543210"
    assert reg_data["data"]["user"]["role"] == "customer"
    assert "password_hash" not in reg_data["data"]["user"]
    assert settings.refresh_cookie_name in reg_res.cookies

    # Duplicate email rejected
    dup_res = await client.post(
        f"{API}/auth/register",
        json={
            "name": "Another",
            "email": "ravi@example.com",
            "password": "StrongPassword123",
        },
    )
    assert dup_res.status_code == 409
    assert dup_res.json()["error"]["code"] == "EMAIL_EXISTS"

    # Login by email
    login_email = await client.post(
        f"{API}/auth/login",
        json={"identifier": "ravi@example.com", "password": "StrongPassword123"},
    )
    assert login_email.status_code == 200
    token = login_email.json()["data"]["access_token"]

    # Login by normalized phone format
    login_phone = await client.post(
        f"{API}/auth/login",
        json={"identifier": "+91-98765-43210", "password": "StrongPassword123"},
    )
    assert login_phone.status_code == 200

    # /auth/me succeeds with access token
    me_res = await client.get(f"{API}/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me_res.status_code == 200
    assert me_res.json()["data"]["name"] == "Ravi Kumar"


async def test_register_requires_email_or_phone(client: httpx.AsyncClient):
    res = await client.post(
        f"{API}/auth/register",
        json={"name": "No Contact", "password": "StrongPassword123"},
    )
    assert res.status_code == 422
    assert res.json()["success"] is False
    assert res.json()["error"]["code"] == "VALIDATION_ERROR"


async def test_refresh_rotation_reuse_detection_and_logout(client: httpx.AsyncClient):
    settings = get_settings()
    reg_res = await client.post(
        f"{API}/auth/register",
        json={
            "name": "Sita Devi",
            "email": "sita@example.com",
            "password": "StrongPassword123",
        },
    )
    old_refresh = reg_res.cookies.get(settings.refresh_cookie_name)
    assert old_refresh

    # Rotate once (set cookie directly on client instance to avoid httpx deprecation warning)
    client.cookies.set(settings.refresh_cookie_name, old_refresh, path=settings.refresh_cookie_path)
    rot_res = await client.post(f"{API}/auth/refresh")
    assert rot_res.status_code == 200
    new_refresh = rot_res.cookies.get(settings.refresh_cookie_name)
    assert new_refresh and new_refresh != old_refresh

    # Reuse old rotated token -> detected, revokes whole family
    client.cookies.clear()
    client.cookies.set(settings.refresh_cookie_name, old_refresh, path=settings.refresh_cookie_path)
    reuse_res = await client.post(f"{API}/auth/refresh")
    assert reuse_res.status_code == 401
    assert reuse_res.json()["error"]["code"] == "REFRESH_TOKEN_REUSED"

    # Even the newer token in the same family is now revoked
    client.cookies.clear()
    client.cookies.set(settings.refresh_cookie_name, new_refresh, path=settings.refresh_cookie_path)
    after_reuse = await client.post(f"{API}/auth/refresh")
    assert after_reuse.status_code == 401

    # Fresh login + logout revokes refresh token
    client.cookies.clear()
    login_res = await client.post(
        f"{API}/auth/login",
        json={"identifier": "sita@example.com", "password": "StrongPassword123"},
    )
    active_refresh = login_res.cookies.get(settings.refresh_cookie_name)
    assert active_refresh

    client.cookies.set(settings.refresh_cookie_name, active_refresh, path=settings.refresh_cookie_path)
    logout_res = await client.post(f"{API}/auth/logout")
    assert logout_res.status_code == 200

    client.cookies.set(settings.refresh_cookie_name, active_refresh, path=settings.refresh_cookie_path)
    after_logout = await client.post(f"{API}/auth/refresh")
    assert after_logout.status_code == 401


async def test_login_rate_limit(client: httpx.AsyncClient):
    settings = get_settings()
    await client.post(
        f"{API}/auth/register",
        json={
            "name": "Limit Test",
            "email": "limit@example.com",
            "password": "CorrectPassword123",
        },
    )

    for _ in range(settings.login_rate_limit_max_attempts):
        bad = await client.post(
            f"{API}/auth/login",
            json={"identifier": "limit@example.com", "password": "WrongPassword"},
        )
        assert bad.status_code == 401

    blocked = await client.post(
        f"{API}/auth/login",
        json={"identifier": "limit@example.com", "password": "WrongPassword"},
    )
    assert blocked.status_code == 429
    assert blocked.json()["error"]["code"] == "RATE_LIMITED"
    assert "Retry-After" in blocked.headers


async def test_blocked_user_denied(client: httpx.AsyncClient, test_db: AsyncDatabase):
    reg_res = await client.post(
        f"{API}/auth/register",
        json={
            "name": "Blocked User",
            "email": "blocked@example.com",
            "password": "StrongPassword123",
        },
    )
    token = reg_res.json()["data"]["access_token"]
    user_id = reg_res.json()["data"]["user"]["id"]

    # Block user in DB
    from bson import ObjectId

    await test_db.users.update_one({"_id": ObjectId(user_id)}, {"$set": {"is_blocked": True}})

    me_res = await client.get(f"{API}/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me_res.status_code == 403
    assert me_res.json()["error"]["code"] == "ACCOUNT_BLOCKED"

    login_res = await client.post(
        f"{API}/auth/login",
        json={"identifier": "blocked@example.com", "password": "StrongPassword123"},
    )
    assert login_res.status_code == 403


async def test_role_guards(client: httpx.AsyncClient, test_db: AsyncDatabase):
    # Customer cannot access admin route
    cust_reg = await client.post(
        f"{API}/auth/register",
        json={
            "name": "Customer One",
            "email": "cust1@example.com",
            "password": "StrongPassword123",
        },
    )
    cust_token = cust_reg.json()["data"]["access_token"]

    res_admin_denied = await client.get(
        f"{API}/_test/admin-only",
        headers={"Authorization": f"Bearer {cust_token}"},
    )
    assert res_admin_denied.status_code == 403

    res_cust_ok = await client.get(
        f"{API}/_test/customer-only",
        headers={"Authorization": f"Bearer {cust_token}"},
    )
    assert res_cust_ok.status_code == 200

    # Seed admin directly via UsersService
    users_service = UsersService(test_db)
    await users_service.create_user(
        name="Admin One",
        email="admin1@example.com",
        phone="9999988888",
        password_hash=await hash_password("AdminPass123!"),
        role=UserRole.ADMIN,
    )
    admin_login = await client.post(
        f"{API}/auth/login",
        json={"identifier": "admin1@example.com", "password": "AdminPass123!"},
    )
    assert admin_login.status_code == 200
    admin_token = admin_login.json()["data"]["access_token"]

    res_admin_ok = await client.get(
        f"{API}/_test/admin-only",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert res_admin_ok.status_code == 200
    assert res_admin_ok.json()["data"]["role"] == "admin"

    # Unauthenticated returns 401
    res_unauth = await client.get(f"{API}/_test/admin-only")
    assert res_unauth.status_code == 401
