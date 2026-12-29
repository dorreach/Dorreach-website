import hashlib
import hmac
import logging
from datetime import datetime, timezone
from typing import Any

from bson import ObjectId
from pymongo.asynchronous.database import AsyncDatabase

from app.core.exceptions import AppError, BadRequestError, ConflictError
from app.core.security import utc_now
from app.modules.settings.service import SettingsService
from app.modules.shipping.models import (
    map_shiprocket_status,
    serialize_shipment,
    serialize_tracking_event,
)
from app.modules.shipping.repository import ShippingRepository
from app.modules.shipping.schemas import CourierBillingAdjustmentRequest
from app.modules.shipping.shiprocket_client import ShiprocketClient
from app.shared.courier_selector import (
    compute_billing_reconciliation,
    select_best_courier,
    strip_internal_courier_fields,
)
from app.shared.shipping_calculator import (
    calculate_order_shipping_package,
    compute_billing_weights,
)

logger = logging.getLogger(__name__)


def _event_fingerprint(awb: str, status_label: str, event_time: str, activity: str) -> str:
    raw = f"{awb}|{status_label}|{event_time}|{activity}".encode("utf-8")
    return hashlib.sha256(raw).hexdigest()


def _parse_dt(raw: str | None) -> datetime:
    if not raw:
        return utc_now()
    for fmt in ("%Y-%m-%d %H:%M:%S", "%Y-%m-%dT%H:%M:%S", "%d-%m-%Y %H:%M:%S"):
        try:
            return datetime.strptime(raw.strip()[:19], fmt).replace(tzinfo=timezone.utc)
        except ValueError:
            continue
    try:
        dt = datetime.fromisoformat(raw.strip().replace("Z", "+00:00"))
        return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)
    except ValueError:
        return utc_now()


class ShippingService:
    """Serviceability checks, Shiprocket shipment creation, label/manifest, and tracking sync."""

    def __init__(self, db: AsyncDatabase, sr_client: ShiprocketClient | None = None) -> None:
        self.repo = ShippingRepository(db)
        self.settings_service = SettingsService(db)
        self.sr_client = sr_client or ShiprocketClient()

    def verify_webhook_secret(self, header_value: str) -> bool:
        expected = self.sr_client.settings.shiprocket_webhook_secret.strip()
        if not expected or not header_value:
            return False
        return hmac.compare_digest(expected, header_value.strip())

    async def check_serviceability(
        self,
        *,
        delivery_pincode: str,
        weight_kg: float,
        cod: bool,
        order_value: float = 0.0,
        length_cm: float | None = None,
        breadth_cm: float | None = None,
        height_cm: float | None = None,
        include_internal_selection: bool = False,
    ) -> dict[str, Any]:
        ship_cfg = await self.settings_service.get_shipping_settings()
        free_threshold = ship_cfg.get("free_shipping_threshold")
        qualifies_free = free_threshold is not None and float(order_value) >= float(free_threshold)

        if not (ship_cfg["shiprocket_enabled"] and ship_cfg["shiprocket_configured"]):
            flat_rate = 0.0 if qualifies_free else float(ship_cfg.get("fallback_shipping_charge", 0.0))
            base: dict[str, Any] = {
                "provider_configured": False,
                "serviceable": True,
                "pickup_pincode": ship_cfg["pickup_pincode"],
                "delivery_pincode": delivery_pincode,
                "recommended_charge": round(flat_rate, 2),
                "free_shipping_applied": qualifies_free,
                "couriers": [],
                "message": "Shiprocket is not configured yet. Using store default shipping setting.",
            }
            if include_internal_selection:
                base["strategy_requested"] = ship_cfg.get("courier_selection_strategy", "CHEAPEST")
                base["strategy_used"] = base["strategy_requested"]
                base["fallback_used"] = False
                base["selected_courier"] = None
                base["eligible_count"] = 0
                base["excluded_count"] = 0
                base["quotations"] = []
            return base

        resp = await self.sr_client.check_serviceability(
            pickup_pincode=ship_cfg["pickup_pincode"],
            delivery_pincode=delivery_pincode,
            weight_kg=weight_kg,
            cod=cod,
            length_cm=length_cm or ship_cfg["default_length_cm"],
            breadth_cm=breadth_cm or ship_cfg["default_breadth_cm"],
            height_cm=height_cm or ship_cfg["default_height_cm"],
        )
        data_obj = resp.get("data") or {}
        raw_couriers = data_obj.get("available_courier_companies") or []
        rec_id_raw = (
            data_obj.get("recommended_courier_company_id")
            or data_obj.get("shiprocket_recommended_courier_id")
        )
        rec_id = int(rec_id_raw) if rec_id_raw not in (None, "", 0) else None

        selection = select_best_courier(
            raw_couriers,
            cod=cod,
            strategy=str(ship_cfg.get("courier_selection_strategy") or "CHEAPEST"),
            blocked_courier_ids=list(ship_cfg.get("blocked_courier_ids") or []),
            blocked_courier_names=list(ship_cfg.get("blocked_courier_names") or []),
            min_courier_rating=float(ship_cfg.get("min_courier_rating") or 0.0),
            max_cod_fee=ship_cfg.get("max_cod_fee"),
            recommended_courier_id=rec_id,
        )
        winner = selection["selected_courier"]
        eligible_quotes = [q for q in selection["quotations"] if q["eligible"]]

        if not winner:
            msg = (
                "No eligible COD courier is available for this PIN code."
                if cod and raw_couriers
                else (
                    "All available couriers were excluded by store rules."
                    if raw_couriers
                    else "Sorry, delivery is currently not serviceable to this PIN code."
                )
            )
            out_unsvc: dict[str, Any] = {
                "provider_configured": True,
                "serviceable": False,
                "pickup_pincode": ship_cfg["pickup_pincode"],
                "delivery_pincode": delivery_pincode,
                "recommended_charge": None,
                "free_shipping_applied": False,
                "couriers": [],
                "message": msg,
            }
            if include_internal_selection:
                out_unsvc.update(selection)
            return out_unsvc

        best_rate = 0.0 if qualifies_free else float(winner["total_quoted_rate"])
        public_couriers = [strip_internal_courier_fields(c) for c in eligible_quotes[:8]]
        out: dict[str, Any] = {
            "provider_configured": True,
            "serviceable": True,
            "pickup_pincode": ship_cfg["pickup_pincode"],
            "delivery_pincode": delivery_pincode,
            "recommended_charge": round(best_rate, 2),
            "free_shipping_applied": qualifies_free,
            "couriers": public_couriers,
            "message": "Delivery available to this PIN code.",
        }
        if include_internal_selection:
            out.update(selection)
        return out

    def build_effective_shipping_snapshot(
        self,
        order_doc: dict[str, Any],
        ship_cfg: dict[str, Any],
        *,
        package_preset_code: str | None = None,
        override_weight_kg: float | None = None,
        override_length_cm: float | None = None,
        override_breadth_cm: float | None = None,
        override_height_cm: float | None = None,
        override_reason: str | None = None,
    ) -> tuple[dict[str, Any], dict[str, Any] | None]:
        """Compute authoritative shipping snapshot, optionally applying a validated admin override.

        Returns (new_snapshot, previous_snapshot_if_overridden).
        """
        vol_divisor = float(ship_cfg.get("volumetric_divisor", 5000.0) or 5000.0)
        cushion_g = int(ship_cfg.get("fragile_cushioning_grams", 150) or 0)
        fill_factor = float(ship_cfg.get("box_fill_factor", 0.85) or 0.85)
        use_slab = bool(ship_cfg.get("use_slab_rounding", True))
        slab_step = float(ship_cfg.get("slab_step_kg", 0.5) or 0.5)
        presets = list(ship_cfg.get("package_presets") or [])

        existing_snap = order_doc.get("shipping_snapshot")
        base_snap = (
            dict(existing_snap)
            if isinstance(existing_snap, dict)
            else calculate_order_shipping_package(
                items_with_shipping=list(order_doc.get("items") or []),
                package_presets=presets,
                volumetric_divisor=vol_divisor,
                fragile_cushioning_grams=cushion_g,
                box_fill_factor=fill_factor,
                use_slab_rounding=use_slab,
                slab_step_kg=slab_step,
            )
        )

        has_override = any(
            v is not None
            for v in (
                package_preset_code,
                override_weight_kg,
                override_length_cm,
                override_breadth_cm,
                override_height_cm,
            )
        )
        if not has_override:
            return base_snap, None

        prev_snap = dict(base_snap)
        new_snap = dict(base_snap)

        if package_preset_code:
            matched = next(
                (p for p in presets if str(p.get("code", "")).upper() == package_preset_code.strip().upper()),
                None,
            )
            if not matched:
                raise BadRequestError(
                    f"Unknown package preset '{package_preset_code}'.",
                    code="INVALID_PACKAGE_PRESET",
                )
            new_snap["package_mode"] = "PRESET_OVERRIDE"
            new_snap["package_preset_code"] = matched["code"]
            new_snap["package_preset_name"] = matched["name"]
            new_snap["length_cm"] = round(float(override_length_cm or matched["length_cm"]), 2)
            new_snap["breadth_cm"] = round(float(override_breadth_cm or matched["breadth_cm"]), 2)
            new_snap["height_cm"] = round(float(override_height_cm or matched["height_cm"]), 2)
            new_snap["outer_box_tare_grams"] = int(matched.get("tare_weight_grams", 0) or 0)
            if override_weight_kg is None:
                items_packed_g = sum(
                    int(ln.get("line_packed_weight_grams") or 0)
                    for ln in new_snap.get("line_breakdown", [])
                )
                if items_packed_g > 0:
                    cushion = int(cushion_g if new_snap.get("fragile_or_liquid") else 0)
                    new_snap["fragile_cushioning_grams"] = cushion
                    new_snap["final_packed_weight_grams"] = items_packed_g + new_snap["outer_box_tare_grams"] + cushion
        else:
            if override_length_cm is not None:
                new_snap["length_cm"] = round(float(override_length_cm), 2)
            if override_breadth_cm is not None:
                new_snap["breadth_cm"] = round(float(override_breadth_cm), 2)
            if override_height_cm is not None:
                new_snap["height_cm"] = round(float(override_height_cm), 2)
            new_snap["package_mode"] = "ADMIN_OVERRIDE"

        if override_weight_kg is not None:
            new_snap["final_packed_weight_grams"] = int(round(float(override_weight_kg) * 1000))

        final_packed_g = int(new_snap.get("final_packed_weight_grams") or 0)
        final_len = float(new_snap.get("length_cm") or 0)
        final_brd = float(new_snap.get("breadth_cm") or 0)
        final_hgt = float(new_snap.get("height_cm") or 0)

        billing = compute_billing_weights(
            actual_packed_weight_kg=(final_packed_g / 1000.0),
            length_cm=final_len,
            breadth_cm=final_brd,
            height_cm=final_hgt,
            volumetric_divisor=vol_divisor,
            use_slab_rounding=use_slab,
            slab_step_kg=slab_step,
        )
        new_snap.update(billing)
        new_snap["is_complete"] = final_packed_g > 0 and final_len > 0 and final_brd > 0 and final_hgt > 0
        new_snap["missing_items"] = [] if new_snap["is_complete"] else new_snap.get("missing_items", [])
        new_snap["overridden"] = True
        new_snap["override_reason"] = (override_reason or "").strip() or None
        return new_snap, prev_snap

    async def create_shipment_for_order(
        self,
        order_doc: dict[str, Any],
        *,
        courier_company_id: int | None = None,
        courier_override_reason: str | None = None,
        package_preset_code: str | None = None,
        weight_kg: float | None = None,
        length_cm: float | None = None,
        breadth_cm: float | None = None,
        height_cm: float | None = None,
        override_reason: str | None = None,
        generate_manifest: bool = True,
    ) -> tuple[dict[str, Any], dict[str, Any], dict[str, Any] | None]:
        """Idempotently create a Shiprocket shipment with automatic courier comparison & selection."""
        order_id = order_doc["_id"]
        existing = await self.repo.find_by_order_id(order_id)
        if existing and existing.get("awb_number"):
            raise ConflictError(
                f"Shipment already exists for {order_doc['order_number']} (AWB: {existing['awb_number']}).",
                code="SHIPMENT_ALREADY_EXISTS",
            )

        ship_cfg = await self.settings_service.get_shipping_settings()
        eff_snap, prev_snap = self.build_effective_shipping_snapshot(
            order_doc,
            ship_cfg,
            package_preset_code=package_preset_code,
            override_weight_kg=weight_kg,
            override_length_cm=length_cm,
            override_breadth_cm=breadth_cm,
            override_height_cm=height_cm,
            override_reason=override_reason,
        )

        # Enforce mandatory shipping info BEFORE calling Shiprocket
        if not eff_snap.get("is_complete"):
            missing_desc = "; ".join(
                f"{m['sku'] or m['product_name']}: {', '.join(m['missing_fields'])}"
                for m in eff_snap.get("missing_items", [])
            )
            detail = (
                missing_desc
                if missing_desc
                else "final_packed_weight_grams, length_cm, breadth_cm, height_cm are required."
            )
            raise BadRequestError(
                f"Cannot create shipment — mandatory internal shipping details are missing ({detail}). "
                "Update the product's shipping config or apply a manual admin override with a reason.",
                code="SHIPPING_INFO_INCOMPLETE",
                details={"missing_items": eff_snap.get("missing_items", [])},
            )

        final_weight_kg = float(eff_snap["chargeable_weight_kg"])
        final_len = float(eff_snap["length_cm"])
        final_brd = float(eff_snap["breadth_cm"])
        final_hgt = float(eff_snap["height_cm"])
        if final_weight_kg <= 0 or final_len <= 0 or final_brd <= 0 or final_hgt <= 0:
            raise BadRequestError(
                "Shipment weight and dimensions must all be greater than zero.",
                code="SHIPPING_INFO_INCOMPLETE",
            )

        addr = order_doc.get("address_snapshot") or {}
        delivery_pin = str(addr.get("pincode") or "").strip()
        now = utc_now()
        name_parts = (addr.get("recipient_name") or order_doc.get("customer_name") or "Customer").split(" ", 1)
        first_name = name_parts[0]
        last_name = name_parts[1] if len(name_parts) > 1 else ""
        is_cod = order_doc.get("payment_method") == "COD" and order_doc.get("payment_status") != "PAID"

        # Step A: Automatic courier comparison & selection via Shiprocket Serviceability API
        all_quotations: list[dict[str, Any]] = []
        selected_quote: dict[str, Any] | None = None
        strategy_used = str(ship_cfg.get("courier_selection_strategy") or "CHEAPEST")
        fallback_used = False
        auto_selected = False
        courier_override = courier_company_id is not None

        try:
            svc_res = await self.check_serviceability(
                delivery_pincode=delivery_pin,
                weight_kg=final_weight_kg,
                cod=is_cod,
                order_value=float(order_doc.get("total", 0.0) or 0.0),
                length_cm=final_len,
                breadth_cm=final_brd,
                height_cm=final_hgt,
                include_internal_selection=True,
            )
            all_quotations = list(svc_res.get("quotations") or [])
            strategy_used = str(svc_res.get("strategy_used") or strategy_used)
            fallback_used = bool(svc_res.get("fallback_used", False))

            if courier_company_id is not None:
                selected_quote = next(
                    (q for q in all_quotations if int(q.get("courier_company_id", 0)) == int(courier_company_id)),
                    None,
                )
                if selected_quote and is_cod and not selected_quote.get("cod_available", True):
                    raise BadRequestError(
                        f"Selected courier '{selected_quote['courier_name']}' does not support COD for {delivery_pin}.",
                        code="COD_NOT_AVAILABLE",
                    )
            else:
                selected_quote = svc_res.get("selected_courier")
                auto_selected = selected_quote is not None
                if svc_res.get("provider_configured") and not selected_quote:
                    raise BadRequestError(
                        svc_res.get("message") or "No eligible courier is available for this shipment.",
                        code="NO_ELIGIBLE_COURIER",
                        details={"quotations": all_quotations},
                    )
        except AppError as exc:
            if exc.code in ("COD_NOT_AVAILABLE", "NO_ELIGIBLE_COURIER"):
                await self.repo.upsert_shipment(
                    order_id,
                    {
                        "order_number": order_doc["order_number"],
                        "provider": "SHIPROCKET",
                        "selection_strategy": strategy_used,
                        "courier_quotations": all_quotations,
                        "status": "FAILED",
                        "last_error": exc.message,
                        "updated_at": utc_now(),
                    },
                )
                raise
            if courier_company_id is None:
                raise
            logger.warning(
                "Serviceability preview failed for %s during manual courier override %s: %s",
                order_doc["order_number"],
                courier_company_id,
                exc.message,
            )

        target_courier_id = (
            int(courier_company_id)
            if courier_company_id is not None
            else (int(selected_quote["courier_company_id"]) if selected_quote else None)
        )

        sr_payload: dict[str, Any] = {
            "order_id": order_doc["order_number"],
            "order_date": now.strftime("%Y-%m-%d %H:%M"),
            "pickup_location": ship_cfg["pickup_location"],
            "billing_customer_name": first_name,
            "billing_last_name": last_name,
            "billing_address": addr.get("line1", ""),
            "billing_address_2": addr.get("line2") or "",
            "billing_city": addr.get("city", ""),
            "billing_pincode": delivery_pin,
            "billing_state": addr.get("state", ""),
            "billing_country": "India",
            "billing_email": order_doc.get("customer_email") or addr.get("email") or "orders@dorreachfarms.com",
            "billing_phone": str(addr.get("phone") or order_doc.get("customer_phone") or ""),
            "shipping_is_billing": True,
            "order_items": [
                {
                    "name": it.get("product_name", "Item")[:100],
                    "sku": it.get("sku", "SKU"),
                    "units": int(it.get("quantity", 1)),
                    "selling_price": round(float(it.get("unit_price", 0)), 2),
                    "hsn": it.get("hsn_code") or "",
                }
                for it in order_doc.get("items", [])
            ],
            "payment_method": "COD" if is_cod else "Prepaid",
            "sub_total": round(float(order_doc.get("total", 0)), 2),
            "length": final_len,
            "breadth": final_brd,
            "height": final_hgt,
            "weight": final_weight_kg,
        }
        if eff_snap.get("fragile_or_liquid"):
            sr_payload["comment"] = "FRAGILE / LIQUID — HANDLE WITH CARE"

        try:
            sr_order_id = existing.get("shiprocket_order_id") if existing else None
            sr_shipment_id = existing.get("shiprocket_shipment_id") if existing else None
            recovered_awb = None
            recovered_courier_name = None

            # Step B: Timeout-safe idempotency check against Shiprocket before creating a new order
            if not sr_shipment_id and existing is not None:
                remote_order = await self.sr_client.search_order_by_number(order_doc["order_number"])
                if remote_order:
                    sr_order_id = remote_order.get("id") or remote_order.get("order_id")
                    shipments_arr = remote_order.get("shipments") or []
                    first_s = shipments_arr[0] if isinstance(shipments_arr, list) and shipments_arr else {}
                    sr_shipment_id = first_s.get("id") or remote_order.get("shipment_id")
                    recovered_awb = first_s.get("awb") or remote_order.get("awb_code")
                    recovered_courier_name = first_s.get("courier") or remote_order.get("courier_name")
                    logger.info(
                        "Recovered existing Shiprocket order for %s (shipment_id=%s, awb=%s) — prevented duplicate!",
                        order_doc["order_number"],
                        sr_shipment_id,
                        recovered_awb,
                    )

            if not sr_shipment_id:
                create_resp = await self.sr_client.create_adhoc_order(sr_payload)
                sr_order_id = create_resp.get("order_id")
                sr_shipment_id = create_resp.get("shipment_id")
                if not sr_shipment_id:
                    raise AppError(
                        "Shiprocket did not return a shipment ID.",
                        status_code=502,
                        code="SHIPMENT_CREATE_INCOMPLETE",
                    )

            if recovered_awb:
                awb_number = str(recovered_awb)
                assigned_courier_name = recovered_courier_name or (selected_quote or {}).get("courier_name")
                assigned_courier_id = target_courier_id
            else:
                awb_resp = await self.sr_client.assign_awb(sr_shipment_id, courier_id=target_courier_id)
                awb_data = (awb_resp.get("response") or {}).get("data") or {}
                awb_number = awb_data.get("awb_code")
                assigned_courier_name = awb_data.get("courier_name") or (selected_quote or {}).get("courier_name")
                assigned_courier_id = awb_data.get("courier_company_id") or target_courier_id

            label_url = None
            manifest_url = None
            try:
                label_resp = await self.sr_client.generate_label(sr_shipment_id)
                label_url = label_resp.get("label_url")
            except AppError:
                pass
            if generate_manifest:
                try:
                    man_resp = await self.sr_client.generate_manifest(sr_shipment_id)
                    manifest_url = man_resp.get("manifest_url")
                except AppError:
                    pass

            tracking_url = f"https://shiprocket.co/tracking/{awb_number}" if awb_number else None
            quoted_rate = (selected_quote or {}).get("rate")
            quoted_cod = (selected_quote or {}).get("cod_charges") if is_cod else 0.0
            quoted_total = (selected_quote or {}).get("total_quoted_rate")
            billing_baseline = (
                existing.get("billing_reconciliation")
                if existing and existing.get("billing_reconciliation")
                else compute_billing_reconciliation(
                    quoted_total=float(quoted_total or 0.0),
                    billed_freight_charge=float(quoted_rate or 0.0),
                    cod_fee_actual=float(quoted_cod or 0.0),
                    note="Initial quotation estimate (awaiting actual courier billing invoice).",
                )
            )

            saved = await self.repo.upsert_shipment(
                order_id,
                {
                    "order_number": order_doc["order_number"],
                    "provider": "SHIPROCKET",
                    "shiprocket_order_id": sr_order_id,
                    "shiprocket_shipment_id": sr_shipment_id,
                    "awb_number": awb_number,
                    "courier_company_id": assigned_courier_id,
                    "courier_name": assigned_courier_name,
                    "tracking_url": tracking_url,
                    "label_url": label_url,
                    "manifest_url": manifest_url,
                    "weight_kg": final_weight_kg,
                    "actual_packed_weight_kg": eff_snap.get("actual_packed_weight_kg"),
                    "volumetric_weight_kg": eff_snap.get("volumetric_weight_kg"),
                    "chargeable_weight_kg": eff_snap.get("chargeable_weight_kg"),
                    "weight_basis": eff_snap.get("weight_basis"),
                    "package_preset_code": eff_snap.get("package_preset_code"),
                    "fragile_or_liquid": bool(eff_snap.get("fragile_or_liquid", False)),
                    "override_reason": eff_snap.get("override_reason"),
                    "selection_strategy": strategy_used,
                    "selection_fallback_used": fallback_used,
                    "auto_selected": auto_selected,
                    "courier_override": courier_override,
                    "courier_override_reason": courier_override_reason,
                    "quoted_rate": quoted_rate,
                    "quoted_cod_charges": quoted_cod,
                    "quoted_total": quoted_total,
                    "estimated_delivery_date": (selected_quote or {}).get("etd") or None,
                    "estimated_delivery_days": (selected_quote or {}).get("estimated_delivery_days") or None,
                    "courier_rating": (selected_quote or {}).get("rating"),
                    "pickup_performance": (selected_quote or {}).get("pickup_performance"),
                    "delivery_performance": (selected_quote or {}).get("delivery_performance"),
                    "rto_performance": (selected_quote or {}).get("rto_performance"),
                    "courier_quotations": all_quotations,
                    "billing_reconciliation": billing_baseline,
                    "dimensions_cm": {"length": final_len, "breadth": final_brd, "height": final_hgt},
                    "status": "SHIPMENT_CREATED" if awb_number else "FAILED",
                    "last_error": None if awb_number else "AWB assignment returned empty.",
                    "last_synced_at": now,
                    "updated_at": now,
                },
            )
            return serialize_shipment(saved), eff_snap, prev_snap
        except AppError as exc:
            await self.repo.upsert_shipment(
                order_id,
                {
                    "order_number": order_doc["order_number"],
                    "provider": "SHIPROCKET",
                    "weight_kg": final_weight_kg,
                    "actual_packed_weight_kg": eff_snap.get("actual_packed_weight_kg"),
                    "volumetric_weight_kg": eff_snap.get("volumetric_weight_kg"),
                    "chargeable_weight_kg": eff_snap.get("chargeable_weight_kg"),
                    "weight_basis": eff_snap.get("weight_basis"),
                    "package_preset_code": eff_snap.get("package_preset_code"),
                    "fragile_or_liquid": bool(eff_snap.get("fragile_or_liquid", False)),
                    "override_reason": eff_snap.get("override_reason"),
                    "selection_strategy": strategy_used,
                    "selection_fallback_used": fallback_used,
                    "courier_quotations": all_quotations,
                    "dimensions_cm": {"length": final_len, "breadth": final_brd, "height": final_hgt},
                    "status": "FAILED",
                    "last_error": exc.message,
                    "updated_at": utc_now(),
                },
            )
            raise

    async def update_billing_reconciliation(
        self, order_id: ObjectId, payload: CourierBillingAdjustmentRequest
    ) -> dict[str, Any]:
        shipment = await self.repo.find_by_order_id(order_id)
        if not shipment:
            raise BadRequestError("No shipment exists for this order yet.", code="SHIPMENT_NOT_FOUND")
        quoted_total = float(shipment.get("quoted_total") or 0.0)
        recon = compute_billing_reconciliation(
            quoted_total=quoted_total,
            billed_freight_charge=payload.billed_freight_charge,
            additional_weight_charge=payload.additional_weight_charge,
            rto_charge=payload.rto_charge,
            cod_fee_actual=payload.cod_fee_actual,
            other_adjustment=payload.other_adjustment,
            note=payload.reconciliation_note,
        )
        saved = await self.repo.upsert_shipment(
            order_id,
            {"billing_reconciliation": recon, "updated_at": utc_now()},
        )
        return serialize_shipment(saved)

    async def get_courier_performance(self) -> list[dict[str, Any]]:
        return await self.repo.aggregate_courier_performance()

    async def sync_tracking_for_awb(self, awb_number: str) -> dict[str, Any]:
        shipment = await self.repo.find_by_awb(awb_number)
        resp = await self.sr_client.track_by_awb(awb_number)
        t_data = (resp.get("tracking_data") or {})
        raw_status = t_data.get("shipment_status")
        activities = t_data.get("shipment_track_activities") or []
        track_url = t_data.get("track_url") or (shipment.get("tracking_url") if shipment else None)

        order_id = shipment["order_id"] if shipment else None
        latest_mapped = None

        if order_id:
            for act in activities:
                label = str(act.get("sr-status-label") or act.get("status") or "")
                code = act.get("sr-status")
                try:
                    code_int = int(code) if code is not None else None
                except (ValueError, TypeError):
                    code_int = None
                mapped = map_shiprocket_status(label, code_int)
                ev_time_raw = str(act.get("date") or "")
                ev_text = str(act.get("activity") or label)
                fp = _event_fingerprint(awb_number, label, ev_time_raw, ev_text)
                await self.repo.insert_tracking_event_once(
                    {
                        "order_id": order_id,
                        "awb_number": awb_number,
                        "event_fingerprint": fp,
                        "status_label": label or ev_text,
                        "mapped_status": mapped.value if mapped else None,
                        "activity": ev_text,
                        "location": str(act.get("location") or ""),
                        "event_time": _parse_dt(ev_time_raw),
                        "source": "SHIPROCKET",
                    }
                )
            if activities:
                first_act = activities[0]
                code_raw = first_act.get("sr-status")
                try:
                    c_int = int(code_raw) if code_raw is not None else None
                except (ValueError, TypeError):
                    c_int = None
                latest_mapped = map_shiprocket_status(
                    str(first_act.get("sr-status-label") or first_act.get("status") or ""),
                    c_int,
                )
            elif raw_status is not None:
                try:
                    latest_mapped = map_shiprocket_status(None, int(raw_status))
                except (ValueError, TypeError):
                    pass

            if shipment:
                await self.repo.upsert_shipment(
                    order_id,
                    {
                        "tracking_url": track_url,
                        "status": latest_mapped.value if latest_mapped else shipment.get("status"),
                        "last_synced_at": utc_now(),
                        "updated_at": utc_now(),
                    },
                )

        events = await self.repo.find_events_for_awb(awb_number)
        return {
            "awb_number": awb_number,
            "tracking_url": track_url,
            "latest_mapped_status": latest_mapped.value if latest_mapped else None,
            "events": [serialize_tracking_event(e) for e in events],
        }

    async def record_webhook_tracking_event(
        self,
        *,
        awb_number: str,
        status_label: str,
        status_code: int | None,
        activity: str,
        location: str,
        event_time_raw: str | None,
    ) -> tuple[dict[str, Any] | None, str | None]:
        shipment = await self.repo.find_by_awb(awb_number)
        mapped = map_shiprocket_status(status_label, status_code)
        mapped_val = mapped.value if mapped else None
        if not shipment:
            return None, mapped_val

        ev_time = _parse_dt(event_time_raw)
        fp = _event_fingerprint(awb_number, status_label, event_time_raw or "", activity)
        await self.repo.insert_tracking_event_once(
            {
                "order_id": shipment["order_id"],
                "awb_number": awb_number,
                "event_fingerprint": fp,
                "status_label": status_label,
                "mapped_status": mapped_val,
                "activity": activity or status_label,
                "location": location,
                "event_time": ev_time,
                "source": "SHIPROCKET_WEBHOOK",
            }
        )
        updated = await self.repo.upsert_shipment(
            shipment["order_id"],
            {
                "status": mapped_val or shipment.get("status"),
                "last_synced_at": utc_now(),
                "updated_at": utc_now(),
            },
        )
        return serialize_shipment(updated), mapped_val

    async def get_shipment_for_order(self, order_id: ObjectId) -> dict[str, Any] | None:
        doc = await self.repo.find_by_order_id(order_id)
        return serialize_shipment(doc) if doc else None

    async def get_events_for_order(self, order_id: ObjectId) -> list[dict[str, Any]]:
        docs = await self.repo.find_events_for_order(order_id)
        return [serialize_tracking_event(d) for d in docs]

    async def get_events_for_awb(self, awb_number: str) -> list[dict[str, Any]]:
        docs = await self.repo.find_events_for_awb(awb_number)
        return [serialize_tracking_event(d) for d in docs]

    async def cancel_remote_shipment(self, order_id: ObjectId) -> bool:
        doc = await self.repo.find_by_order_id(order_id)
        if not doc or not doc.get("shiprocket_order_id"):
            return False
        await self.sr_client.cancel_shiprocket_order([doc["shiprocket_order_id"]])
        await self.repo.upsert_shipment(
            order_id,
            {"status": "CANCELLED", "updated_at": utc_now()},
        )
        return True
