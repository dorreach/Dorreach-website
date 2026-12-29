from typing import Any

from bson import ObjectId


def make_stored_cart_item(product_id: ObjectId, sku: str, quantity: int) -> dict[str, Any]:
    return {
        "product_id": product_id,
        "sku": sku.strip().upper(),
        "quantity": int(quantity),
    }
