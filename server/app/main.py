from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.api import api_router
from app.core.config import get_settings
from app.core.database import db_manager
from app.core.exceptions import register_exception_handlers
from app.core.logging import configure_logging


def create_app(*, manage_lifespan: bool = True) -> FastAPI:
    configure_logging()
    settings = get_settings()
    settings.uploads_path.mkdir(parents=True, exist_ok=True)

    @asynccontextmanager
    async def lifespan(_: FastAPI):
        if manage_lifespan:
            await db_manager.connect()
        try:
            yield
        finally:
            if manage_lifespan:
                await db_manager.close()

    application = FastAPI(
        title=settings.app_name,
        version="1.0.0",
        docs_url="/docs",
        redoc_url="/redoc",
        lifespan=lifespan,
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type", "Idempotency-Key"],
    )

    register_exception_handlers(application)

    application.mount("/uploads", StaticFiles(directory=str(settings.uploads_path)), name="uploads")
    application.include_router(api_router, prefix=settings.api_prefix)

    return application


app = create_app()
