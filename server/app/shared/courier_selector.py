"""Pure automatic Shiprocket courier comparison, exclusion filtering, and selection engine.

Strategies:
- CHEAPEST (default): Lowest total quoted rate (rate + cod_charges for COD).
- BALANCED: Weighted composite score of price (45%), speed (25%), and courier performance/rating (30%).
- FASTEST: Fewest estimated delivery days (tie-break by lower total rate, then higher rating).
- SHIPROCKET_RECOMMENDED: Shiprocket recommended courier ID/flag if returned; falls back to BALANCED.

NOTE: Internal selection scores, exclusion reasons, and performance metrics are ADMIN ONLY.
"""

import re
from decimal import ROUND_HALF_UP, Decimal
from typing import Any

COURIER_STRATEGIES: tuple[str, ...] = (
    "CHEAPEST",
    "BALANCED",
    "FASTEST",
    "SHIPROCKET_RECOMMENDED",
)

_DAYS_RE = re.compile(r"\d+")


def _q2(val: float | int | Decimal) -> float:
    return float(Decimal(str(val)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP))


def _to_float(val: Any, default: float = 0.0) -> float:
    if val is None or val == "":
        return default
    try:
        return float(val)
    except (TypeError, ValueError):
        return default


def _parse_days(val: Any) -> int:
    if val is None:
        return 99
    if isinstance(val, (int, float)):
        return max(0, int(val))
    match = _DAYS_RE.search(str(val))
    return int(match.group(0)) if match else 99


def normalize_courier_quote(
    raw: dict[str, Any],
    *,
    cod: bool,
    recommended_courier_id: int | None = None,
) -> dict[str, Any]:
    """Normalize a single Shiprocket available_courier_companies entry into a typed dict."""
    cid_raw = raw.get("courier_company_id")
    cid = int(cid_raw) if cid_raw is not None else 0
    freight = _q2(max(0.0, _to_float(raw.get("rate") or raw.get("freight_charge"), 0.0)))
    cod_charge = _q2(max(0.0, _to_float(raw.get("cod_charges"), 0.0)))
    rto_charge = _q2(max(0.0, _to_float(raw.get("rto_charges"), 0.0)))
    total_quoted = _q2(freight + (cod_charge if cod else 0.0))

    raw_cod_flag = raw.get("cod")
    cod_available = True if raw_cod_flag is None else str(raw_cod_flag).strip().lower() in ("1", "true", "yes")
    etd_days_raw = raw.get("estimated_delivery_days")
    etd_days_num = _parse_days(etd_days_raw)

    is_recommended = bool(
        raw.get("is_recommended")
        or (recommended_courier_id is not None and cid == int(recommended_courier_id))
    )

    return {
        "courier_company_id": cid,
        "courier_name": str(raw.get("courier_name") or "").strip(),
        "rate": freight,
        "cod_charges": cod_charge,
        "rto_charges": rto_charge,
        "total_quoted_rate": total_quoted,
        "estimated_delivery_days": str(etd_days_raw or ""),
        "estimated_delivery_days_num": etd_days_num,
        "etd": str(raw.get("etd") or ""),
        "rating": _q2(max(0.0, min(5.0, _to_float(raw.get("rating"), 0.0)))),
        "pickup_performance": _q2(max(0.0, min(5.0, _to_float(raw.get("pickup_performance"), 0.0)))),
        "delivery_performance": _q2(max(0.0, min(5.0, _to_float(raw.get("delivery_performance"), 0.0)))),
        "rto_performance": _q2(max(0.0, min(5.0, _to_float(raw.get("rto_performance"), 0.0)))),
        "cod_available": cod_available,
        "charge_weight": _q2(max(0.0, _to_float(raw.get("charge_weight"), 0.0))),
        "min_weight": _q2(max(0.0, _to_float(raw.get("min_weight"), 0.0))),
        "is_recommended": is_recommended,
        "is_surface": bool(raw.get("is_surface", True)),
        "eligible": True,
        "excluded_reason": None,
        "selection_score": None,
        "selected": False,
    }


def _compute_balanced_scores(eligible: list[dict[str, Any]]) -> None:
    """Assign normalized 0-100 composite score (higher is better) using proportional ratios.

    Proportional ratios avoid exaggerating tiny ₹5 price differences into a 100-vs-0 cliff
    when only two eligible couriers are returned.
    """
    if not eligible:
        return
    min_r = max(0.01, min(c["total_quoted_rate"] for c in eligible))
    min_d = max(1, min(max(1, c["estimated_delivery_days_num"]) for c in eligible))

    for c in eligible:
        rate = max(min_r, c["total_quoted_rate"])
        days = max(min_d, c["estimated_delivery_days_num"])
        price_score = (min_r / rate) * 100.0
        speed_score = (min_d / days) * 100.0
        # Average available 0-5 performance indicators; default neutral 3.0 if courier omits a metric
        metrics = [
            c["rating"] if c["rating"] > 0 else 3.0,
            c["pickup_performance"] if c["pickup_performance"] > 0 else 3.0,
            c["delivery_performance"] if c["delivery_performance"] > 0 else 3.0,
            c["rto_performance"] if c["rto_performance"] > 0 else 3.0,
        ]
        perf_score = (sum(metrics) / len(metrics)) / 5.0 * 100.0
        composite = 0.55 * price_score + 0.15 * speed_score + 0.30 * perf_score
        c["selection_score"] = _q2(composite)


def select_best_courier(
    raw_couriers: list[dict[str, Any]],
    *,
    cod: bool,
    strategy: str = "CHEAPEST",
    blocked_courier_ids: list[int] | None = None,
    blocked_courier_names: list[str] | None = None,
    min_courier_rating: float = 0.0,
    max_cod_fee: float | None = None,
    recommended_courier_id: int | None = None,
) -> dict[str, Any]:
    """Normalize, filter by rules, score, and automatically pick the winning courier."""
    norm_strategy = (strategy or "CHEAPEST").strip().upper()
    if norm_strategy not in COURIER_STRATEGIES:
        norm_strategy = "CHEAPEST"

    blocked_ids = {int(x) for x in (blocked_courier_ids or [])}
    blocked_names = [n.strip().lower() for n in (blocked_courier_names or []) if n and n.strip()]

    all_quotes: list[dict[str, Any]] = []
    eligible: list[dict[str, Any]] = []

    for raw in raw_couriers:
        q = normalize_courier_quote(
            raw,
            cod=cod,
            recommended_courier_id=recommended_courier_id,
        )
        reason: str | None = None
        if q["courier_company_id"] <= 0:
            reason = "Missing courier ID"
        elif q["rate"] <= 0:
            reason = "Zero or invalid freight rate"
        elif q["courier_company_id"] in blocked_ids:
            reason = f"Blocked courier ID ({q['courier_company_id']})"
        elif any(pat in q["courier_name"].lower() for pat in blocked_names):
            reason = f"Blocked by courier name rule"
        elif cod and not q["cod_available"]:
            reason = "COD not available"
        elif cod and max_cod_fee is not None and q["cod_charges"] > float(max_cod_fee):
            reason = f"COD charge ₹{q['cod_charges']} exceeds max ₹{float(max_cod_fee)}"
        elif min_courier_rating > 0 and q["rating"] > 0 and q["rating"] < float(min_courier_rating):
            reason = f"Rating {q['rating']} below minimum {min_courier_rating}"

        if reason:
            q["eligible"] = False
            q["excluded_reason"] = reason
        else:
            eligible.append(q)
        all_quotes.append(q)

    _compute_balanced_scores(eligible)

    winner: dict[str, Any] | None = None
    effective_strategy = norm_strategy
    fallback_used = False

    if eligible:
        if norm_strategy == "CHEAPEST":
            eligible.sort(key=lambda c: (c["total_quoted_rate"], c["estimated_delivery_days_num"], -c["rating"]))
            winner = eligible[0]
        elif norm_strategy == "FASTEST":
            eligible.sort(key=lambda c: (c["estimated_delivery_days_num"], c["total_quoted_rate"], -c["rating"]))
            winner = eligible[0]
        elif norm_strategy == "BALANCED":
            eligible.sort(key=lambda c: (-(c["selection_score"] or 0.0), c["total_quoted_rate"]))
            winner = eligible[0]
        elif norm_strategy == "SHIPROCKET_RECOMMENDED":
            rec = next((c for c in eligible if c["is_recommended"]), None)
            if rec:
                winner = rec
            else:
                fallback_used = True
                effective_strategy = "BALANCED"
                eligible.sort(key=lambda c: (-(c["selection_score"] or 0.0), c["total_quoted_rate"]))
                winner = eligible[0]

        if winner:
            winner["selected"] = True

    # Sort returned full list: eligible first (winner at top), then excluded by total rate
    all_quotes.sort(
        key=lambda c: (
            0 if c["selected"] else (1 if c["eligible"] else 2),
            c["total_quoted_rate"] if norm_strategy == "CHEAPEST" else (
                c["estimated_delivery_days_num"] if norm_strategy == "FASTEST" else -(c["selection_score"] or 0.0)
            ),
            c["total_quoted_rate"],
        )
    )

    return {
        "strategy_requested": norm_strategy,
        "strategy_used": effective_strategy,
        "fallback_used": fallback_used,
        "selected_courier": winner,
        "eligible_count": len(eligible),
        "excluded_count": len(all_quotes) - len(eligible),
        "quotations": all_quotes,
    }


def strip_internal_courier_fields(courier: dict[str, Any]) -> dict[str, Any]:
    """Return ONLY safe customer-facing courier fields (no internal scores/performance/rules)."""
    return {
        "courier_company_id": courier["courier_company_id"],
        "courier_name": courier["courier_name"],
        "rate": courier["total_quoted_rate"],
        "cod_charges": courier["cod_charges"],
        "estimated_delivery_days": courier["estimated_delivery_days"],
        "etd": courier["etd"],
        "rating": courier["rating"],
    }


def compute_billing_reconciliation(
    *,
    quoted_total: float,
    billed_freight_charge: float,
    additional_weight_charge: float = 0.0,
    rto_charge: float = 0.0,
    cod_fee_actual: float = 0.0,
    other_adjustment: float = 0.0,
    note: str | None = None,
) -> dict[str, Any]:
    final_billed = _q2(
        max(0.0, billed_freight_charge)
        + max(0.0, additional_weight_charge)
        + max(0.0, rto_charge)
        + max(0.0, cod_fee_actual)
        + float(other_adjustment)
    )
    variance = _q2(final_billed - max(0.0, quoted_total))
    return {
        "quoted_total": _q2(quoted_total),
        "billed_freight_charge": _q2(max(0.0, billed_freight_charge)),
        "additional_weight_charge": _q2(max(0.0, additional_weight_charge)),
        "rto_charge": _q2(max(0.0, rto_charge)),
        "cod_fee_actual": _q2(max(0.0, cod_fee_actual)),
        "other_adjustment": _q2(float(other_adjustment)),
        "final_billed_amount": final_billed,
        "billing_variance": variance,
        "reconciliation_note": (note or "").strip() or None,
    }
