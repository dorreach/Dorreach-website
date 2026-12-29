from fastapi import APIRouter, Depends, File, Query, UploadFile, status
from pymongo.asynchronous.database import AsyncDatabase

from app.core.database import get_db
from app.core.dependencies import CurrentUser, require_admin
from app.modules.blog.schemas import CreateBlogPostRequest, UpdateBlogPostRequest
from app.modules.blog.service import BlogService
from app.shared.responses import ok

router = APIRouter(prefix="/admin/blog", tags=["Admin Blog"])


@router.post("/upload-cover", status_code=status.HTTP_201_CREATED)
async def upload_blog_cover(
    file: UploadFile = File(...),
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = BlogService(db)
    url = await service.upload_cover_image(file)
    return ok({"url": url})


@router.get("")
async def list_admin_posts(
    category: str | None = Query(default=None),
    status: str | None = Query(default=None),
    search: str | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = BlogService(db)
    items, meta = await service.list_admin(
        category=category,
        status=status,
        search=search,
        page=page,
        limit=limit,
    )
    return ok(items, meta=meta)


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_blog_post(
    payload: CreateBlogPostRequest,
    admin: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = BlogService(db)
    return ok(await service.create_admin(payload, admin))


@router.get("/{post_id}")
async def get_admin_post(
    post_id: str,
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = BlogService(db)
    return ok(await service.get_admin_by_id(post_id))


@router.patch("/{post_id}")
async def update_blog_post(
    post_id: str,
    payload: UpdateBlogPostRequest,
    admin: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = BlogService(db)
    return ok(await service.update_admin(post_id, payload, admin))


@router.delete("/{post_id}")
async def delete_blog_post(
    post_id: str,
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = BlogService(db)
    await service.delete_admin(post_id)
    return ok({"deleted": True})
