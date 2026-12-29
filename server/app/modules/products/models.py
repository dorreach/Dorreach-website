from datetime import datetime
from typing import Any

from app.shared.shipping_calculator import resolve_product_shipping_config


def serialize_variant(
    variant: dict[str, Any],
    *,
    include_internal_stock: bool = True,
    include_internal_shipping: bool | None = None,
) -> dict[str, Any]:
    show_shipping = include_internal_stock if include_internal_shipping is None else include_internal_shipping
    price = round(float(variant["price"]), 2)
    out: dict[str, Any] = {
        "sku": variant["sku"],
        "pack_size": variant["pack_size"],
        "label": variant["label"],
        "price": price,
        "active": bool(variant.get("active", True)),
    }
    if include_internal_stock:
        out["stock"] = int(variant.get("stock", 0))
        mrp_raw = variant.get("mrp")
        out["mrp"] = round(float(mrp_raw), 2) if mrp_raw is not None else None
    if show_shipping:
        for field in (
            "net_weight_grams",
            "packaging_weight_grams",
            "final_packed_weight_grams",
            "weight_grams",
        ):
            if variant.get(field) is not None:
                out[field] = int(variant[field])
        for field in ("length_cm", "breadth_cm", "height_cm"):
            if variant.get(field) is not None:
                out[field] = round(float(variant[field]), 2)
    return out


def serialize_product(
    doc: dict[str, Any],
    *,
    include_inactive_variants: bool = False,
    include_internal_stock: bool = True,
    include_internal_shipping: bool | None = None,
) -> dict[str, Any]:
    show_shipping = include_internal_stock if include_internal_shipping is None else include_internal_shipping
    raw_variants = doc.get("variants", [])
    variants = [
        serialize_variant(
            v,
            include_internal_stock=include_internal_stock,
            include_internal_shipping=show_shipping,
        )
        for v in raw_variants
        if include_inactive_variants or v.get("active", True)
    ]
    active_variants = [v for v in variants if v["active"]]
    min_price = min((v["price"] for v in active_variants), default=0.0)

    created_at = doc.get("created_at")
    updated_at = doc.get("updated_at")
    out: dict[str, Any] = {
        "id": str(doc["_id"]),
        "name": doc["name"],
        "slug": doc["slug"],
        "subtitle": doc.get("subtitle"),
        "badge": doc.get("badge"),
        "short_description": doc.get("short_description", ""),
        "description": doc.get("description", ""),
        "category_id": str(doc["category_id"]),
        "category_name": doc.get("category_name", ""),
        "category_slug": doc.get("category_slug", ""),
        "images": list(doc.get("images", [])),
        "videos": list(doc.get("videos", [])),
        "gallery_captions": list(doc.get("gallery_captions", [])),
        "variants": variants,
        "default_pack_size": doc.get("default_pack_size"),
        "active": bool(doc.get("active", True)),
        "featured": bool(doc.get("featured", False)),
        "featured_order": doc.get("featured_order"),
        "ingredients": list(doc.get("ingredients", [])),
        "sourcing_details": doc.get("sourcing_details", ""),
        "processing_info": doc.get("processing_info", ""),
        "storage_instructions": doc.get("storage_instructions", ""),
        "nutrition_per_100g": list(doc.get("nutrition_per_100g", [])),
        "highlights": list(doc.get("highlights", [])),
        "related_slugs": list(doc.get("related_slugs", [])),
        "hsn_code": doc.get("hsn_code") or "",
        "gst_rate": round(float(doc.get("gst_rate", 0.0) or 0.0), 2),
        "gst_inclusive": bool(doc.get("gst_inclusive", True)),
        "min_price": round(min_price, 2),
        "created_at": created_at.isoformat() if isinstance(created_at, datetime) else created_at,
        "updated_at": updated_at.isoformat() if isinstance(updated_at, datetime) else updated_at,
    }
    if show_shipping:
        # Internal shipping configuration is NEVER exposed to public/customer responses.
        ship = resolve_product_shipping_config(doc)
        out["net_weight_grams"] = ship["net_weight_grams"]
        out["packaging_weight_grams"] = ship["packaging_weight_grams"]
        out["final_packed_weight_grams"] = ship["final_packed_weight_grams"]
        out["weight_grams"] = ship["weight_grams"]
        out["length_cm"] = ship["length_cm"]
        out["breadth_cm"] = ship["breadth_cm"]
        out["height_cm"] = ship["height_cm"]
        out["packaging_type"] = ship["packaging_type"]
        out["shipping_category"] = ship["shipping_category"]
        out["fragile_or_liquid"] = ship["fragile_or_liquid"]
        out["volumetric_weight_kg"] = ship["volumetric_weight_kg"]
        out["shipping_complete"] = ship["shipping_complete"]
        out["shipping_missing_fields"] = ship["shipping_missing_fields"]
    if include_internal_stock:
        raw_active = [v for v in raw_variants if v.get("active", True)]
        out["total_stock"] = sum(int(v.get("stock", 0)) for v in raw_active)
        out["in_stock"] = any(int(v.get("stock", 0)) > 0 for v in raw_active)
    return out
