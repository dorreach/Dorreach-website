from typing import Any

from pymongo.asynchronous.database import AsyncDatabase

from app.core.exceptions import NotFoundError
from app.core.security import utc_now
from app.modules.cart.models import make_stored_cart_item
from app.modules.cart.repository import CartRepository
from app.modules.cart.schemas import AddCartItemRequest, MergeCartRequest, UpdateCartItemRequest
from app.modules.products.service import ProductsService
from app.shared.object_id import parse_object_id


class CartService:
    """Cart business rules; hydrates live prices without exposing internal stock counts to shoppers."""

    def __init__(self, db: AsyncDatabase) -> None:
        self.repo = CartRepository(db)
        self.products_service = ProductsService(db)

    async def _hydrate(self, raw_items: list[dict[str, Any]]) -> dict[str, Any]:
        if not raw_items:
            return {"items": [], "total_items": 0, "subtotal": 0.0, "has_unavailable_items": False}

        product_ids = list({str(i["product_id"]) for i in raw_items})
        products_map = await self.products_service.get_raw_by_ids(product_ids)

        hydrated_items: list[dict[str, Any]] = []
        subtotal = 0.0
        total_items = 0
        has_unavailable = False

        for line in raw_items:
            pid = str(line["product_id"])
            sku = line["sku"].upper()
            qty = int(line["quantity"])
            product = products_map.get(pid)

            if not product:
                has_unavailable = True
                hydrated_items.append(
                    {
                        "product_id": pid,
                        "slug": "",
                        "name": "Unavailable Product",
                        "category_name": "",
                        "sku": sku,
                        "pack_size": "",
                        "pack_label": "",
                        "image": None,
                        "unit_price": 0.0,
                        "quantity": qty,
                        "line_total": 0.0,
                        "available": False,
                        "issue": "Product is no longer available.",
                    }
                )
                continue

            variant = next((v for v in product.get("variants", []) if v["sku"].upper() == sku), None)
            if not product.get("active", True) or not variant or not variant.get("active", True):
                has_unavailable = True
                hydrated_items.append(
                    {
                        "product_id": pid,
                        "slug": product["slug"],
                        "name": product["name"],
                        "category_name": product.get("category_name", ""),
                        "sku": sku,
                        "pack_size": variant["pack_size"] if variant else "",
                        "pack_label": variant["label"] if variant else "",
                        "image": product["images"][0] if product.get("images") else None,
                        "unit_price": round(float(variant["price"]), 2) if variant else 0.0,
                        "quantity": qty,
                        "line_total": 0.0,
                        "available": False,
                        "issue": "This pack size is currently unavailable.",
                    }
                )
                continue

            unit_price = round(float(variant["price"]), 2)
            line_total = round(unit_price * qty, 2)
            subtotal += line_total
            total_items += qty

            hydrated_items.append(
                {
                    "product_id": pid,
                    "slug": product["slug"],
                    "name": product["name"],
                    "category_name": product.get("category_name", ""),
                    "sku": sku,
                    "pack_size": variant["pack_size"],
                    "pack_label": variant["label"],
                    "image": product["images"][0] if product.get("images") else None,
                    "unit_price": unit_price,
                    "quantity": qty,
                    "line_total": line_total,
                    "available": True,
                    "issue": None,
                }
            )

        return {
            "items": hydrated_items,
            "total_items": total_items,
            "subtotal": round(subtotal, 2),
            "has_unavailable_items": has_unavailable,
        }

    async def _find_active_variant(self, product_id: str, sku: str) -> tuple[dict[str, Any], dict[str, Any]]:
        product = await self.products_service.get_raw_by_id(product_id)
        if not product or not product.get("active", True):
            raise NotFoundError("Product not found or unavailable.", code="PRODUCT_NOT_FOUND")
        variant = next(
            (v for v in product.get("variants", []) if v["sku"].upper() == sku.upper() and v.get("active", True)),
            None,
        )
        if not variant:
            raise NotFoundError("Pack size not found or unavailable.", code="VARIANT_NOT_FOUND")
        return product, variant

    async def get_cart(self, user_id: str) -> dict[str, Any]:
        uid = parse_object_id(user_id, "user_id")
        doc = await self.repo.find_by_user(uid)
        return await self._hydrate(doc.get("items", []) if doc else [])

    async def add_item(self, user_id: str, payload: AddCartItemRequest) -> dict[str, Any]:
        uid = parse_object_id(user_id, "user_id")
        product, variant = await self._find_active_variant(payload.product_id, payload.sku)

        doc = await self.repo.find_by_user(uid)
        items = list(doc.get("items", [])) if doc else []

        target_sku = variant["sku"].upper()
        found = next((i for i in items if i["sku"].upper() == target_sku), None)
        if found:
            found["quantity"] = min(99, int(found["quantity"]) + payload.quantity)
        else:
            items.append(make_stored_cart_item(product["_id"], target_sku, min(99, payload.quantity)))

        await self.repo.upsert_items(uid, items, utc_now())
        return await self._hydrate(items)

    async def update_item(self, user_id: str, sku: str, payload: UpdateCartItemRequest) -> dict[str, Any]:
        uid = parse_object_id(user_id, "user_id")
        target_sku = sku.strip().upper()
        doc = await self.repo.find_by_user(uid)
        items = list(doc.get("items", [])) if doc else []

        idx = next((i for i, item in enumerate(items) if item["sku"].upper() == target_sku), -1)
        if idx == -1:
            raise NotFoundError("Cart item not found.", code="CART_ITEM_NOT_FOUND")

        if payload.quantity == 0:
            items.pop(idx)
        else:
            await self._find_active_variant(str(items[idx]["product_id"]), target_sku)
            items[idx]["quantity"] = min(99, payload.quantity)

        await self.repo.upsert_items(uid, items, utc_now())
        return await self._hydrate(items)

    async def remove_item(self, user_id: str, sku: str) -> dict[str, Any]:
        uid = parse_object_id(user_id, "user_id")
        target_sku = sku.strip().upper()
        doc = await self.repo.find_by_user(uid)
        items = [i for i in (doc.get("items", []) if doc else []) if i["sku"].upper() != target_sku]
        await self.repo.upsert_items(uid, items, utc_now())
        return await self._hydrate(items)

    async def clear_cart(self, user_id: str) -> dict[str, Any]:
        uid = parse_object_id(user_id, "user_id")
        await self.repo.clear_for_user(uid, utc_now())
        return {"items": [], "total_items": 0, "subtotal": 0.0, "has_unavailable_items": False}

    async def merge_guest_cart(self, user_id: str, payload: MergeCartRequest) -> dict[str, Any]:
        uid = parse_object_id(user_id, "user_id")
        doc = await self.repo.find_by_user(uid)
        merged_by_sku: dict[str, dict[str, Any]] = {
            item["sku"].upper(): dict(item) for item in (doc.get("items", []) if doc else [])
        }
        warnings: list[str] = []

        for guest_item in payload.items:
            sku = guest_item.sku.upper()
            try:
                product, _ = await self._find_active_variant(guest_item.product_id, sku)
            except NotFoundError:
                warnings.append(f"Removed unavailable item ({sku}) from your saved cart.")
                continue

            existing = merged_by_sku.get(sku)
            desired_qty = (int(existing["quantity"]) if existing else 0) + guest_item.quantity
            merged_by_sku[sku] = make_stored_cart_item(product["_id"], sku, min(99, desired_qty))

        final_items = list(merged_by_sku.values())
        await self.repo.upsert_items(uid, final_items, utc_now())
        cart = await self._hydrate(final_items)
        return {"cart": cart, "warnings": warnings}
