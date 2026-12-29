"""Pure backend shipping weight, volumetric billing, preset packing, and validation helpers.

IMPORTANT:
- Internal shipping configuration MUST NEVER be exposed in public/customer API responses.
- All weight and dimension calculations run strictly on the backend using Decimal ROUND_HALF_UP.
- Shiprocket standard volumetric divisor is 5000: (L * W * H in cm) / 5000 = volumetric kg.
"""

import math
from decimal import ROUND_CEILING, ROUND_HALF_UP, Decimal
from typing import Any

TWO_DP = Decimal("0.01")
THREE_DP = Decimal("0.001")

PACKAGING_TYPES: tuple[str, ...] = (
    "GLASS_JAR",
    "PLASTIC_BOTTLE",
    "POUCH",
    "TIN",
    "CORRUGATED_BOX",
    "CARTON",
    "OTHER",
)

SHIPPING_CATEGORIES: tuple[str, ...] = (
    "STANDARD",
    "LIQUID",
    "FRAGILE",
    "DRY_GOODS",
    "PERISHABLE",
    "BULK",
)

DEFAULT_PACKAGE_PRESETS: list[dict[str, Any]] = [
    {
        "code": "SMALL_BOX",
        "name": "Small Retail Box",
        "length_cm": 18.0,
        "breadth_cm": 14.0,
        "height_cm": 12.0,
        "max_weight_grams": 1500,
        "tare_weight_grams": 120,
        "active": True,
    },
    {
        "code": "MEDIUM_BOX",
        "name": "Medium Pantry Box",
        "length_cm": 26.0,
        "breadth_cm": 20.0,
        "height_cm": 16.0,
        "max_weight_grams": 4000,
        "tare_weight_grams": 250,
        "active": True,
    },
    {
        "code": "LARGE_CARTON",
        "name": "Large Master Carton",
        "length_cm": 36.0,
        "breadth_cm": 28.0,
        "height_cm": 24.0,
        "max_weight_grams": 12000,
        "tare_weight_grams": 450,
        "active": True,
    },
]


def _q2(val: Decimal | float | int) -> float:
    return float(Decimal(str(val)).quantize(TWO_DP, rounding=ROUND_HALF_UP))


def _q3(val: Decimal | float | int) -> float:
    return float(Decimal(str(val)).quantize(THREE_DP, rounding=ROUND_HALF_UP))


def calculate_volumetric_weight_kg(
    length_cm: float,
    breadth_cm: float,
    height_cm: float,
    *,
    divisor: float = 5000.0,
) -> float:
    """Compute courier volumetric weight in kg: (L * W * H) / divisor."""
    if length_cm <= 0 or breadth_cm <= 0 or height_cm <= 0:
        return 0.0
    div = Decimal(str(divisor if divisor > 0 else 5000.0))
    vol = (Decimal(str(length_cm)) * Decimal(str(breadth_cm)) * Decimal(str(height_cm))) / div
    return _q3(vol)


def round_up_courier_slab_kg(weight_kg: float, slab_kg: float = 0.5) -> float:
    """Round billable weight up to the courier slab (Shiprocket commonly bills in 0.5 kg increments)."""
    if weight_kg <= 0:
        return 0.0
    step = Decimal(str(slab_kg if slab_kg > 0 else 0.5))
    w = Decimal(str(weight_kg))
    steps = (w / step).to_integral_value(rounding=ROUND_CEILING)
    return _q2(max(step, steps * step))


def compute_billing_weights(
    *,
    actual_packed_weight_kg: float,
    length_cm: float,
    breadth_cm: float,
    height_cm: float,
    volumetric_divisor: float = 5000.0,
    use_slab_rounding: bool = True,
    slab_step_kg: float = 0.5,
) -> dict[str, Any]:
    actual_kg = _q3(max(0.0, float(actual_packed_weight_kg)))
    vol_kg = calculate_volumetric_weight_kg(
        length_cm, breadth_cm, height_cm, divisor=volumetric_divisor
    )
    raw_chargeable = max(actual_kg, vol_kg)
    basis = "VOLUMETRIC" if vol_kg > actual_kg else "ACTUAL"
    slab_kg = round_up_courier_slab_kg(raw_chargeable, slab_step_kg) if raw_chargeable > 0 else 0.0
    chargeable_for_api = slab_kg if (use_slab_rounding and slab_kg > 0) else _q2(raw_chargeable)
    return {
        "actual_packed_weight_kg": actual_kg,
        "volumetric_weight_kg": vol_kg,
        "raw_chargeable_weight_kg": _q3(raw_chargeable),
        "courier_slab_kg": slab_kg,
        "chargeable_weight_kg": chargeable_for_api,
        "weight_basis": basis,
        "volumetric_divisor": float(volumetric_divisor),
    }


def resolve_product_shipping_config(
    product_doc: dict[str, Any],
    variant_doc: dict[str, Any] | None = None,
    *,
    volumetric_divisor: float = 5000.0,
) -> dict[str, Any]:
    """Resolve effective internal shipping config for a product (with optional variant overrides).

    Handles backward compatibility with legacy products that only stored `weight_grams`.
    Accurately reports `shipping_complete` and `shipping_missing_fields`.
    """
    v = variant_doc or {}

    net_raw = v.get("net_weight_grams") if v.get("net_weight_grams") is not None else product_doc.get("net_weight_grams")
    pkg_raw = v.get("packaging_weight_grams") if v.get("packaging_weight_grams") is not None else product_doc.get("packaging_weight_grams")
    final_raw = (
        v.get("final_packed_weight_grams")
        if v.get("final_packed_weight_grams") is not None
        else product_doc.get("final_packed_weight_grams")
    )
    legacy_raw = v.get("weight_grams") if v.get("weight_grams") is not None else product_doc.get("weight_grams")

    net_g = int(net_raw) if net_raw is not None and int(net_raw) >= 0 else None
    pkg_g = int(pkg_raw) if pkg_raw is not None and int(pkg_raw) >= 0 else None

    if final_raw is not None and int(final_raw) > 0:
        final_g = int(final_raw)
    elif net_g is not None and pkg_g is not None and (net_g + pkg_g) > 0:
        final_g = net_g + pkg_g
    elif net_g is not None and net_g > 0:
        final_g = net_g
    elif legacy_raw is not None and int(legacy_raw) > 0:
        final_g = int(legacy_raw)
    else:
        final_g = None

    len_raw = v.get("length_cm") if v.get("length_cm") is not None else product_doc.get("length_cm")
    brd_raw = v.get("breadth_cm") if v.get("breadth_cm") is not None else product_doc.get("breadth_cm")
    hgt_raw = v.get("height_cm") if v.get("height_cm") is not None else product_doc.get("height_cm")

    length_cm = round(float(len_raw), 2) if len_raw is not None and float(len_raw) > 0 else None
    breadth_cm = round(float(brd_raw), 2) if brd_raw is not None and float(brd_raw) > 0 else None
    height_cm = round(float(hgt_raw), 2) if hgt_raw is not None and float(hgt_raw) > 0 else None

    packaging_type = str(product_doc.get("packaging_type") or "").strip().upper() or None
    shipping_category = str(product_doc.get("shipping_category") or "").strip().upper() or None
    fragile_or_liquid = bool(
        product_doc.get("fragile_or_liquid")
        or shipping_category in ("LIQUID", "FRAGILE")
        or packaging_type == "GLASS_JAR"
    )

    missing_fields: list[str] = []
    if final_g is None or final_g <= 0:
        missing_fields.append("final_packed_weight_grams")
    if length_cm is None or length_cm <= 0:
        missing_fields.append("length_cm")
    if breadth_cm is None or breadth_cm <= 0:
        missing_fields.append("breadth_cm")
    if height_cm is None or height_cm <= 0:
        missing_fields.append("height_cm")

    vol_kg = (
        calculate_volumetric_weight_kg(
            length_cm, breadth_cm, height_cm, divisor=volumetric_divisor
        )
        if (length_cm and breadth_cm and height_cm)
        else 0.0
    )

    return {
        "net_weight_grams": net_g,
        "packaging_weight_grams": pkg_g,
        "final_packed_weight_grams": final_g,
        "weight_grams": final_g,
        "length_cm": length_cm,
        "breadth_cm": breadth_cm,
        "height_cm": height_cm,
        "packaging_type": packaging_type,
        "shipping_category": shipping_category,
        "fragile_or_liquid": fragile_or_liquid,
        "volumetric_weight_kg": vol_kg,
        "shipping_complete": len(missing_fields) == 0,
        "shipping_missing_fields": missing_fields,
    }


def _select_package_preset(
    *,
    presets: list[dict[str, Any]],
    total_items_packed_g: int,
    total_item_volume_cm3: float,
    min_len: float,
    min_brd: float,
    min_hgt: float,
    fill_factor: float = 0.85,
) -> dict[str, Any] | None:
    """Pick the smallest active predefined package box that fits total weight, dims, and volume."""
    active_presets = [p for p in presets if p.get("active", True)]
    active_presets.sort(
        key=lambda p: (
            float(p.get("length_cm", 0)) * float(p.get("breadth_cm", 0)) * float(p.get("height_cm", 0)),
            int(p.get("max_weight_grams", 0)),
        )
    )
    eff_fill = min(1.0, max(0.3, float(fill_factor)))
    needed_dims = sorted([min_len, min_brd, min_hgt])

    for preset in active_presets:
        p_len = float(preset.get("length_cm", 0))
        p_brd = float(preset.get("breadth_cm", 0))
        p_hgt = float(preset.get("height_cm", 0))
        p_max_w = int(preset.get("max_weight_grams", 0))
        if p_len <= 0 or p_brd <= 0 or p_hgt <= 0 or p_max_w <= 0:
            continue
        preset_dims = sorted([p_len, p_brd, p_hgt])
        dims_fit = all(needed_dims[i] <= preset_dims[i] for i in range(3))
        volume_fit = total_item_volume_cm3 <= (p_len * p_brd * p_hgt * eff_fill)
        weight_fit = total_items_packed_g <= p_max_w
        if dims_fit and volume_fit and weight_fit:
            return preset
    return None


def calculate_order_shipping_package(
    *,
    items_with_shipping: list[dict[str, Any]],
    package_presets: list[dict[str, Any]] | None = None,
    volumetric_divisor: float = 5000.0,
    fragile_cushioning_grams: int = 150,
    box_fill_factor: float = 0.85,
    use_slab_rounding: bool = True,
    slab_step_kg: float = 0.5,
    forced_preset_code: str | None = None,
    fallback_weight_grams: int | None = None,
    fallback_length_cm: float | None = None,
    fallback_breadth_cm: float | None = None,
    fallback_height_cm: float | None = None,
) -> dict[str, Any]:
    """Calculate combined shipment weight, dimensions, box selection, and billing rules for an order."""
    presets = package_presets if package_presets is not None else DEFAULT_PACKAGE_PRESETS

    total_net_g = 0
    total_item_pkg_g = 0
    total_items_packed_g = 0
    total_item_volume_cm3 = 0.0
    max_len = 0.0
    max_brd = 0.0
    max_hgt = 0.0
    total_qty = 0
    has_fragile_or_liquid = False
    packaging_types: set[str] = set()
    shipping_categories: set[str] = set()
    missing_items: list[dict[str, Any]] = []
    line_breakdown: list[dict[str, Any]] = []

    for item in items_with_shipping:
        qty = max(1, int(item.get("quantity", 1)))
        total_qty += qty
        sku = str(item.get("sku") or "")
        name = str(item.get("product_name") or sku or "Item")

        final_g = item.get("final_packed_weight_grams")
        if final_g is None:
            final_g = item.get("weight_grams")
        net_g = item.get("net_weight_grams")
        pkg_g = item.get("packaging_weight_grams")
        l_cm = item.get("length_cm")
        b_cm = item.get("breadth_cm")
        h_cm = item.get("height_cm")
        p_type = item.get("packaging_type")
        s_cat = item.get("shipping_category")
        is_fragile = bool(item.get("fragile_or_liquid"))

        item_missing: list[str] = []
        if final_g is None or float(final_g) <= 0:
            item_missing.append("final_packed_weight_grams")
        if l_cm is None or float(l_cm) <= 0:
            item_missing.append("length_cm")
        if b_cm is None or float(b_cm) <= 0:
            item_missing.append("breadth_cm")
        if h_cm is None or float(h_cm) <= 0:
            item_missing.append("height_cm")

        if item_missing:
            missing_items.append({"sku": sku, "product_name": name, "missing_fields": item_missing})

        eff_final_g = int(final_g) if (final_g is not None and float(final_g) > 0) else 0
        eff_net_g = int(net_g) if (net_g is not None and int(net_g) >= 0) else eff_final_g
        eff_pkg_g = int(pkg_g) if (pkg_g is not None and int(pkg_g) >= 0) else max(0, eff_final_g - eff_net_g)
        eff_l = float(l_cm) if (l_cm is not None and float(l_cm) > 0) else 0.0
        eff_b = float(b_cm) if (b_cm is not None and float(b_cm) > 0) else 0.0
        eff_h = float(h_cm) if (h_cm is not None and float(h_cm) > 0) else 0.0

        total_net_g += eff_net_g * qty
        total_item_pkg_g += eff_pkg_g * qty
        total_items_packed_g += eff_final_g * qty
        total_item_volume_cm3 += (eff_l * eff_b * eff_h) * qty

        max_len = max(max_len, eff_l)
        max_brd = max(max_brd, eff_b)
        max_hgt = max(max_hgt, eff_h)

        if p_type:
            packaging_types.add(str(p_type).upper())
        if s_cat:
            shipping_categories.add(str(s_cat).upper())
        if is_fragile or str(s_cat or "").upper() in ("LIQUID", "FRAGILE") or str(p_type or "").upper() == "GLASS_JAR":
            has_fragile_or_liquid = True

        line_breakdown.append(
            {
                "sku": sku,
                "product_name": name,
                "quantity": qty,
                "net_weight_grams": eff_net_g if eff_net_g > 0 else None,
                "packaging_weight_grams": eff_pkg_g if (pkg_g is not None or eff_pkg_g > 0) else 0,
                "unit_packed_weight_grams": eff_final_g if eff_final_g > 0 else None,
                "line_packed_weight_grams": eff_final_g * qty if eff_final_g > 0 else None,
                "length_cm": round(eff_l, 2) if eff_l > 0 else None,
                "breadth_cm": round(eff_b, 2) if eff_b > 0 else None,
                "height_cm": round(eff_h, 2) if eff_h > 0 else None,
                "packaging_type": p_type,
                "shipping_category": s_cat,
                "fragile_or_liquid": is_fragile,
                "missing_fields": item_missing,
            }
        )

    is_complete = len(missing_items) == 0

    # Determine parcel box dimensions and outer tare weight
    selected_preset: dict[str, Any] | None = None
    if forced_preset_code:
        selected_preset = next(
            (p for p in presets if str(p.get("code", "")).upper() == forced_preset_code.strip().upper()),
            None,
        )
    elif total_items_packed_g > 0 and max_len > 0 and max_brd > 0 and max_hgt > 0:
        if total_qty == 1 and not has_fragile_or_liquid:
            # Single non-fragile item can ship in its own configured box or smallest fitting preset
            selected_preset = _select_package_preset(
                presets=presets,
                total_items_packed_g=total_items_packed_g,
                total_item_volume_cm3=total_item_volume_cm3,
                min_len=max_len,
                min_brd=max_brd,
                min_hgt=max_hgt,
                fill_factor=box_fill_factor,
            )
        else:
            selected_preset = _select_package_preset(
                presets=presets,
                total_items_packed_g=total_items_packed_g,
                total_item_volume_cm3=total_item_volume_cm3,
                min_len=max_len,
                min_brd=max_brd,
                min_hgt=max_hgt,
                fill_factor=box_fill_factor,
            )

    if selected_preset:
        final_len = round(float(selected_preset["length_cm"]), 2)
        final_brd = round(float(selected_preset["breadth_cm"]), 2)
        final_hgt = round(float(selected_preset["height_cm"]), 2)
        outer_tare_g = int(selected_preset.get("tare_weight_grams", 0) or 0)
        box_mode = "PRESET"
        preset_code = str(selected_preset.get("code"))
        preset_name = str(selected_preset.get("name"))
    else:
        # Combined multi-item bounding box estimate when no preset fits (or single item fallback)
        if total_item_volume_cm3 > 0 and max_len > 0 and max_brd > 0:
            est_hgt = max(max_hgt, total_item_volume_cm3 / max(1.0, max_len * max_brd))
            final_len = round(max_len, 2)
            final_brd = round(max_brd, 2)
            final_hgt = round(min(300.0, math.ceil(est_hgt)), 2)
        else:
            final_len = round(float(fallback_length_cm or 0.0), 2)
            final_brd = round(float(fallback_breadth_cm or 0.0), 2)
            final_hgt = round(float(fallback_height_cm or 0.0), 2)
        outer_tare_g = 0
        box_mode = "COMBINED_CUSTOM" if is_complete else "INCOMPLETE"
        preset_code = None
        preset_name = None

    cushion_g = int(fragile_cushioning_grams) if (has_fragile_or_liquid and is_complete) else 0
    if total_items_packed_g > 0:
        final_packed_g = total_items_packed_g + outer_tare_g + cushion_g
    elif fallback_weight_grams and fallback_weight_grams > 0:
        final_packed_g = int(fallback_weight_grams) * max(1, total_qty)
    else:
        final_packed_g = 0

    billing = compute_billing_weights(
        actual_packed_weight_kg=(final_packed_g / 1000.0),
        length_cm=final_len,
        breadth_cm=final_brd,
        height_cm=final_hgt,
        volumetric_divisor=volumetric_divisor,
        use_slab_rounding=use_slab_rounding,
        slab_step_kg=slab_step_kg,
    )

    return {
        "is_complete": is_complete,
        "missing_items": missing_items,
        "package_mode": box_mode,
        "package_preset_code": preset_code,
        "package_preset_name": preset_name,
        "total_item_quantity": total_qty,
        "total_net_weight_grams": total_net_g,
        "total_item_packaging_weight_grams": total_item_pkg_g,
        "outer_box_tare_grams": outer_tare_g,
        "fragile_cushioning_grams": cushion_g,
        "final_packed_weight_grams": final_packed_g,
        "length_cm": final_len,
        "breadth_cm": final_brd,
        "height_cm": final_hgt,
        "packaging_types": sorted(packaging_types),
        "shipping_categories": sorted(shipping_categories),
        "fragile_or_liquid": has_fragile_or_liquid,
        "line_breakdown": line_breakdown,
        "overridden": False,
        "override_reason": None,
        **billing,
    }
