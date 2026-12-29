import logging
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pymongo.asynchronous.database import AsyncDatabase

from app.api import api_router
from app.core.config import get_settings
from app.core.database import db_manager, get_db
from app.core.exceptions import register_exception_handlers
from app.core.logging import configure_logging
from app.shared.responses import ok

logger = logging.getLogger(__name__)


def create_app(*, manage_lifespan: bool = True) -> FastAPI:
    configure_logging()
    settings = get_settings()
    settings.uploads_path.mkdir(parents=True, exist_ok=True)
    allowed_origins = settings.cors_origin_list

    @asynccontextmanager
    async def lifespan(_: FastAPI):
        logger.info("CORS allowed origins: %s", allowed_origins)
        if not allowed_origins:
            logger.warning(
                "CORS_ORIGINS is empty or only contained '*'. Set explicit origin(s) because credentials are enabled."
            )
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

    register_exception_handlers(application)

    @application.get("/", tags=["Health"])
    async def root():
        return ok(
            {
                "service": settings.app_name,
                "version": "1.0.0",
                "status": "running",
                "environment": settings.app_env,
                "api_prefix": settings.api_prefix,
                "endpoints": {
                    "health": "/health",
                    "ready": "/ready",
                    "api_health": f"{settings.api_prefix}/health",
                    "docs": "/docs",
                    "redoc": "/redoc",
                    "products": f"{settings.api_prefix}/products",
                    "categories": f"{settings.api_prefix}/categories",
                    "live_catalog": f"{settings.api_prefix}/catalog",
                    "blog": f"{settings.api_prefix}/blog",
                    "settings": f"{settings.api_prefix}/settings",
                    "checkout_config": f"{settings.api_prefix}/settings/checkout-config",
                },
            }
        )

    @application.get("/health", tags=["Health"])
    async def liveness_check():
        return ok(
            {
                "status": "ok",
                "service": settings.app_name,
                "version": "1.0.0",
            }
        )

    @application.get("/ready", tags=["Health"])
    async def readiness_check(db: AsyncDatabase = Depends(get_db)):
        try:
            await db.command("ping")
            return ok(
                {
                    "status": "ready",
                    "database": "connected",
                    "service": settings.app_name,
                }
            )
        except Exception:
            return JSONResponse(
                status_code=503,
                content={
                    "success": False,
                    "error": {
                        "code": "DATABASE_UNAVAILABLE",
                        "message": "Database connection check failed.",
                    },
                },
            )

    @application.get("/api/health", tags=["Health"])
    async def api_health_alias(db: AsyncDatabase = Depends(get_db)):
        try:
            await db.command("ping")
            return ok({"status": "ok", "database": "connected"})
        except Exception:
            return JSONResponse(
                status_code=503,
                content={
                    "success": False,
                    "error": {
                        "code": "DATABASE_UNAVAILABLE",
                        "message": "Database connection check failed.",
                    },
                },
            )

    application.mount("/uploads", StaticFiles(directory=str(settings.uploads_path)), name="uploads")
    application.include_router(api_router, prefix=settings.api_prefix)

    # Register CORSMiddleware last so it wraps every route, preflight OPTIONS request, and error response.
    application.add_middleware(
        CORSMiddleware,
        allow_origins=allowed_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    return application


app = create_app()
