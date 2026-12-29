"""Shared pytest fixtures using an isolated MongoDB test database."""

import os
from collections.abc import AsyncIterator

import httpx
import pytest
import pytest_asyncio
from fastapi import Depends, FastAPI
from pymongo import AsyncMongoClient
from pymongo.asynchronous.database import AsyncDatabase

os.environ.setdefault("APP_ENV", "testing")

from app.core.config import get_settings
from app.core.database import ensure_indexes, get_db
from app.core.dependencies import CurrentUser, require_admin, require_customer
from app.main import create_app
from app.modules.auth.service import login_rate_limiter
from app.modules.contact.service import get_contact_rate_limiter
from app.modules.enquiries.service import get_enquiry_rate_limiter
from app.modules.produce_listings.service import (
    get_produce_submit_limiter,
    get_produce_upload_limiter,
)
from app.shared.responses import ok

TEST_DB_SUFFIX = "_test"


@pytest_asyncio.fixture
async def test_db() -> AsyncIterator[AsyncDatabase]:
    settings = get_settings()
    test_db_name = f"{settings.mongodb_db_name}{TEST_DB_SUFFIX}"
    client = AsyncMongoClient(settings.mongodb_uri, tz_aware=True, serverSelectionTimeoutMS=5000)
    db = client[test_db_name]

    await client.drop_database(test_db_name)
    await ensure_indexes(db)
    await login_rate_limiter.clear_all()
    await get_enquiry_rate_limiter().clear_all()
    await get_contact_rate_limiter().clear_all()
    await get_produce_submit_limiter().clear_all()
    await get_produce_upload_limiter().clear_all()

    try:
        yield db
    finally:
        await login_rate_limiter.clear_all()
        await get_enquiry_rate_limiter().clear_all()
        await get_contact_rate_limiter().clear_all()
        await get_produce_submit_limiter().clear_all()
        await get_produce_upload_limiter().clear_all()
        await client.drop_database(test_db_name)
        await client.close()


@pytest.fixture
def test_app(test_db: AsyncDatabase) -> FastAPI:
    app = create_app(manage_lifespan=False)

    async def _override_db() -> AsyncDatabase:
        return test_db

    app.dependency_overrides[get_db] = _override_db

    # Minimal guard probe routes for Phase 1 role-access testing
    @app.get("/api/v1/_test/admin-only")
    async def _admin_probe(user: CurrentUser = Depends(require_admin)):
        return ok({"role": user.role, "user_id": user.id})

    @app.get("/api/v1/_test/customer-only")
    async def _customer_probe(user: CurrentUser = Depends(require_customer)):
        return ok({"role": user.role, "user_id": user.id})

    return app


@pytest_asyncio.fixture
async def client(test_app: FastAPI) -> AsyncIterator[httpx.AsyncClient]:
    transport = httpx.ASGITransport(app=test_app)
    async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as ac:
        yield ac
