from typing import Any

from bson import ObjectId
from pymongo.asynchronous.database import AsyncDatabase
from pymongo.errors import DuplicateKeyError

from app.core.exceptions import ConflictError, NotFoundError
from app.core.security import utc_now
from app.modules.categories.models import serialize_category
from app.modules.categories.repository import CategoriesRepository
from app.modules.categories.schemas import CategoryCreateRequest, CategoryUpdateRequest
from app.shared.object_id import is_valid_object_id, parse_object_id
from app.shared.validators import slugify


class CategoriesService:
    """Business rules for categories (does not import from products to avoid cycles)."""

    def __init__(self, db: AsyncDatabase) -> None:
        self.repo = CategoriesRepository(db)

    async def list_public(self) -> list[dict[str, Any]]:
        docs = await self.repo.list_all(active_only=True)
        return [serialize_category(doc) for doc in docs]

    async def list_admin(self, product_counts: dict[str, int] | None = None) -> list[dict[str, Any]]:
        docs = await self.repo.list_all(active_only=False)
        counts = product_counts or {}
        return [serialize_category(doc, product_count=counts.get(str(doc["_id"]), 0)) for doc in docs]

    async def get_raw_by_id_or_slug(self, id_or_slug: str) -> dict[str, Any] | None:
        if is_valid_object_id(id_or_slug):
            doc = await self.repo.find_by_id(ObjectId(id_or_slug))
            if doc is not None:
                return doc
        return await self.repo.find_by_slug(slugify(id_or_slug))

    async def get_by_id(self, category_id: str) -> dict[str, Any]:
        oid = parse_object_id(category_id, "category_id")
        doc = await self.repo.find_by_id(oid)
        if not doc:
            raise NotFoundError("Category not found.", code="CATEGORY_NOT_FOUND")
        return serialize_category(doc)

    async def get_raw_by_id(self, category_id: str) -> dict[str, Any]:
        oid = parse_object_id(category_id, "category_id")
        doc = await self.repo.find_by_id(oid)
        if not doc:
            raise NotFoundError("Category not found.", code="CATEGORY_NOT_FOUND")
        return doc

    async def create(self, payload: CategoryCreateRequest) -> dict[str, Any]:
        slug = payload.slug or slugify(payload.name)
        if not slug:
            raise ConflictError("Could not derive a valid slug from category name.", code="INVALID_SLUG")

        existing = await self.repo.find_by_slug(slug)
        if existing:
            raise ConflictError(f"Category slug '{slug}' already exists.", code="CATEGORY_SLUG_EXISTS")

        now = utc_now()
        doc: dict[str, Any] = {
            "name": payload.name,
            "slug": slug,
            "description": payload.description.strip() if payload.description else None,
            "image": payload.image.strip() if payload.image else None,
            "sort_order": payload.sort_order,
            "active": payload.active,
            "created_at": now,
            "updated_at": now,
        }
        try:
            created = await self.repo.insert(doc)
        except DuplicateKeyError as exc:
            raise ConflictError(f"Category slug '{slug}' already exists.", code="CATEGORY_SLUG_EXISTS") from exc
        return serialize_category(created, product_count=0)

    async def update(self, category_id: str, payload: CategoryUpdateRequest) -> dict[str, Any]:
        oid = parse_object_id(category_id, "category_id")
        current = await self.repo.find_by_id(oid)
        if not current:
            raise NotFoundError("Category not found.", code="CATEGORY_NOT_FOUND")

        updates: dict[str, Any] = {}
        data = payload.model_dump(exclude_unset=True)
        if "name" in data and data["name"] is not None:
            updates["name"] = data["name"]
        if "slug" in data and data["slug"] is not None:
            new_slug = data["slug"]
            if new_slug != current["slug"]:
                conflict = await self.repo.find_by_slug(new_slug)
                if conflict and conflict["_id"] != oid:
                    raise ConflictError(
                        f"Category slug '{new_slug}' already exists.", code="CATEGORY_SLUG_EXISTS"
                    )
            updates["slug"] = new_slug
        if "description" in data:
            updates["description"] = data["description"].strip() if data["description"] else None
        if "image" in data:
            updates["image"] = data["image"].strip() if data["image"] else None
        if "sort_order" in data and data["sort_order"] is not None:
            updates["sort_order"] = data["sort_order"]
        if "active" in data and data["active"] is not None:
            updates["active"] = data["active"]

        if not updates:
            return serialize_category(current)

        updates["updated_at"] = utc_now()
        try:
            updated = await self.repo.update_by_id(oid, updates)
        except DuplicateKeyError as exc:
            raise ConflictError("Category slug already exists.", code="CATEGORY_SLUG_EXISTS") from exc
        if not updated:
            raise NotFoundError("Category not found.", code="CATEGORY_NOT_FOUND")
        return serialize_category(updated)

    async def delete(self, category_id: str, *, product_count: int) -> None:
        oid = parse_object_id(category_id, "category_id")
        existing = await self.repo.find_by_id(oid)
        if not existing:
            raise NotFoundError("Category not found.", code="CATEGORY_NOT_FOUND")
        if product_count > 0:
            raise ConflictError(
                f"Cannot delete category with {product_count} linked product(s). Deactivate it or reassign products first.",
                code="CATEGORY_IN_USE",
                details={"product_count": product_count},
            )
        await self.repo.delete_by_id(oid)
