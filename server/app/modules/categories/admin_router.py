from fastapi import APIRouter, Depends, File, UploadFile, status
from pymongo.asynchronous.database import AsyncDatabase

from app.core.database import get_db
from app.core.dependencies import CurrentUser, require_admin
from app.modules.categories.schemas import CategoryCreateRequest, CategoryUpdateRequest
from app.modules.categories.service import CategoriesService
from app.modules.products.service import ProductsService
from app.shared.responses import ok
from app.shared.storage import get_storage_backend

router = APIRouter(prefix="/admin/categories", tags=["Admin Categories"])


@router.get("")
async def list_admin_categories(
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    products_service = ProductsService(db)
    counts = await products_service.get_category_product_counts()
    categories_service = CategoriesService(db)
    categories = await categories_service.list_admin(product_counts=counts)
    return ok(categories)


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_category(
    payload: CategoryCreateRequest,
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    service = CategoriesService(db)
    created = await service.create(payload)
    return ok(created)


@router.patch("/{category_id}")
async def update_category(
    category_id: str,
    payload: CategoryUpdateRequest,
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    categories_service = CategoriesService(db)
    updated = await categories_service.update(category_id, payload)
    products_service = ProductsService(db)
    await products_service.sync_category_metadata(category_id, updated["name"], updated["slug"])
    counts = await products_service.get_category_product_counts()
    updated["product_count"] = counts.get(category_id, 0)
    return ok(updated)


@router.delete("/{category_id}")
async def delete_category(
    category_id: str,
    _: CurrentUser = Depends(require_admin),
    db: AsyncDatabase = Depends(get_db),
):
    products_service = ProductsService(db)
    count = await products_service.count_products_in_category(category_id)
    categories_service = CategoriesService(db)
    await categories_service.delete(category_id, product_count=count)
    return ok({"deleted": True, "id": category_id})


@router.post("/upload-image")
async def upload_category_image(
    file: UploadFile = File(...),
    _: CurrentUser = Depends(require_admin),
):
    storage = get_storage_backend()
    url = await storage.save_image(file, subdir="categories")
    return ok({"url": url})
