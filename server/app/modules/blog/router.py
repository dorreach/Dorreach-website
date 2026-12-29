from fastapi import APIRouter, Depends, Query
from pymongo.asynchronous.database import AsyncDatabase

from app.core.database import get_db
from app.modules.blog.service import BlogService
from app.shared.responses import ok

router = APIRouter(prefix="/blog", tags=["Blog"])


@router.get("/categories")
async def get_blog_categories(db: AsyncDatabase = Depends(get_db)):
    service = BlogService(db)
    return ok(await service.get_public_categories())


@router.get("")
async def list_published_posts(
    category: str | None = Query(default=None),
    tag: str | None = Query(default=None),
    search: str | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
    db: AsyncDatabase = Depends(get_db),
):
    service = BlogService(db)
    items, meta = await service.list_public(
        category=category,
        tag=tag,
        search=search,
        page=page,
        limit=limit,
    )
    return ok(items, meta=meta)


@router.get("/{slug}")
async def get_published_post(slug: str, db: AsyncDatabase = Depends(get_db)):
    service = BlogService(db)
    return ok(await service.get_public_by_slug(slug))
