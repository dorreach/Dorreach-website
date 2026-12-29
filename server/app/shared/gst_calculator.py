"""Pure Indian GST, payment fee, and INR currency calculation helpers using Decimal ROUND_HALF_UP."""

from decimal import ROUND_HALF_UP, Decimal
from typing import Any

TWO_DP = Decimal("0.01")

# Standard Indian GST State / UT codes
INDIAN_STATE_CODES: dict[str, str] = {
    "jammu and kashmir": "01",
    "himachal pradesh": "02",
    "punjab": "03",
    "chandigarh": "04",
    "uttarakhand": "05",
    "haryana": "06",
    "delhi": "07",
    "nct of delhi": "07",
    "rajasthan": "08",
    "uttar pradesh": "09",
    "bihar": "10",
    "sikkim": "11",
    "arunachal pradesh": "12",
    "nagaland": "13",
    "manipur": "14",
    "mizoram": "15",
    "tripura": "16",
    "meghalaya": "17",
    "assam": "18",
    "west bengal": "19",
    "jharkhand": "20",
    "odisha": "21",
    "orissa": "21",
    "chhattisgarh": "22",
    "madhya pradesh": "23",
    "gujarat": "24",
    "dadra and nagar haveli and daman and diu": "26",
    "maharashtra": "27",
    "andhra pradesh": "37",
    "karnataka": "29",
    "goa": "30",
    "lakshadweep": "31",
    "kerala": "32",
    "tamil nadu": "33",
    "puducherry": "34",
    "pondicherry": "34",
    "andaman and nicobar islands": "35",
    "telangana": "36",
    "ladakh": "38",
}


def q2(value: Decimal | float | int | str) -> Decimal:
    return Decimal(str(value)).quantize(TWO_DP, rounding=ROUND_HALF_UP)


def resolve_state_code(state_name: str | None) -> str:
    if not state_name:
        return ""
    return INDIAN_STATE_CODES.get(state_name.strip().lower(), "")


def calculate_line_gst(
    *,
    unit_price: float,
    quantity: int,
    gst_rate: float,
    gst_inclusive: bool,
    is_intra_state: bool,
    hsn_code: str = "",
) -> dict[str, Any]:
    """Calculate authoritative taxable value and CGST/SGST or IGST for one order line."""
    qty = max(0, int(quantity))
    rate = q2(max(0.0, float(gst_rate)))
    price = q2(max(0.0, float(unit_price)))
    gross_amount = q2(price * qty)

    if rate == Decimal("0.00"):
        taxable = gross_amount
        gst_total = Decimal("0.00")
    elif gst_inclusive:
        divisor = Decimal("1") + (rate / Decimal("100"))
        taxable = (gross_amount / divisor).quantize(TWO_DP, rounding=ROUND_HALF_UP)
        gst_total = q2(gross_amount - taxable)
    else:
        taxable = gross_amount
        gst_total = (taxable * rate / Decimal("100")).quantize(TWO_DP, rounding=ROUND_HALF_UP)

    if is_intra_state:
        cgst_rate = q2(rate / Decimal("2"))
        sgst_rate = q2(rate - cgst_rate)
        cgst_amount = (gst_total / Decimal("2")).quantize(TWO_DP, rounding=ROUND_HALF_UP)
        sgst_amount = q2(gst_total - cgst_amount)
        igst_rate = Decimal("0.00")
        igst_amount = Decimal("0.00")
    else:
        cgst_rate = Decimal("0.00")
        sgst_rate = Decimal("0.00")
        cgst_amount = Decimal("0.00")
        sgst_amount = Decimal("0.00")
        igst_rate = rate
        igst_amount = gst_total

    line_total_incl_tax = q2(taxable + gst_total)

    return {
        "hsn_code": (hsn_code or "").strip(),
        "gst_rate": float(rate),
        "gst_inclusive": bool(gst_inclusive),
        "unit_price": float(price),
        "quantity": qty,
        "taxable_value": float(taxable),
        "cgst_rate": float(cgst_rate),
        "cgst_amount": float(cgst_amount),
        "sgst_rate": float(sgst_rate),
        "sgst_amount": float(sgst_amount),
        "igst_rate": float(igst_rate),
        "igst_amount": float(igst_amount),
        "gst_amount": float(gst_total),
        "line_total": float(line_total_incl_tax),
    }


def calculate_order_totals(
    *,
    lines: list[dict[str, Any]],
    seller_state: str,
    seller_state_code: str,
    buyer_state: str,
    shipping_charge: float,
    shipping_gst_rate: float = 0.0,
    discount_amount: float = 0.0,
    payment_charge: float = 0.0,
) -> dict[str, Any]:
    """Compute complete server-authoritative order & GST breakdown."""
    s_code = (seller_state_code or resolve_state_code(seller_state)).strip()
    b_code = resolve_state_code(buyer_state)
    if s_code and b_code:
        is_intra_state = s_code == b_code
    else:
        is_intra_state = seller_state.strip().lower() == buyer_state.strip().lower()

    supply_type = "INTRA_STATE" if is_intra_state else "INTER_STATE"

    computed_lines: list[dict[str, Any]] = []
    hsn_map: dict[tuple[str, float], dict[str, Decimal]] = {}

    total_taxable = Decimal("0.00")
    total_cgst = Decimal("0.00")
    total_sgst = Decimal("0.00")
    total_igst = Decimal("0.00")
    items_subtotal_incl = Decimal("0.00")

    for ln in lines:
        calc = calculate_line_gst(
            unit_price=float(ln["unit_price"]),
            quantity=int(ln["quantity"]),
            gst_rate=float(ln.get("gst_rate", 0.0)),
            gst_inclusive=bool(ln.get("gst_inclusive", True)),
            is_intra_state=is_intra_state,
            hsn_code=str(ln.get("hsn_code") or ""),
        )
        merged = {**ln, **calc}
        computed_lines.append(merged)

        total_taxable += q2(calc["taxable_value"])
        total_cgst += q2(calc["cgst_amount"])
        total_sgst += q2(calc["sgst_amount"])
        total_igst += q2(calc["igst_amount"])
        items_subtotal_incl += q2(calc["line_total"])

        key = (calc["hsn_code"] or "NA", float(calc["gst_rate"]))
        bucket = hsn_map.setdefault(
            key,
            {
                "taxable_value": Decimal("0.00"),
                "cgst_amount": Decimal("0.00"),
                "sgst_amount": Decimal("0.00"),
                "igst_amount": Decimal("0.00"),
                "gst_amount": Decimal("0.00"),
            },
        )
        bucket["taxable_value"] += q2(calc["taxable_value"])
        bucket["cgst_amount"] += q2(calc["cgst_amount"])
        bucket["sgst_amount"] += q2(calc["sgst_amount"])
        bucket["igst_amount"] += q2(calc["igst_amount"])
        bucket["gst_amount"] += q2(calc["gst_amount"])

    # Shipping GST (assumed shipping charge is GST-inclusive if shipping_gst_rate > 0)
    ship_dec = q2(max(0.0, float(shipping_charge)))
    ship_gst_calc = calculate_line_gst(
        unit_price=float(ship_dec),
        quantity=1,
        gst_rate=float(shipping_gst_rate),
        gst_inclusive=True,
        is_intra_state=is_intra_state,
        hsn_code="996812",
    )
    shipping_taxable = q2(ship_gst_calc["taxable_value"])
    shipping_gst = q2(ship_gst_calc["gst_amount"])
    shipping_cgst = q2(ship_gst_calc["cgst_amount"])
    shipping_sgst = q2(ship_gst_calc["sgst_amount"])
    shipping_igst = q2(ship_gst_calc["igst_amount"])

    disc_dec = q2(max(0.0, float(discount_amount)))
    pay_fee_dec = q2(max(0.0, float(payment_charge)))

    grand_total = q2(max(Decimal("0.00"), items_subtotal_incl - disc_dec + ship_dec + pay_fee_dec))

    hsn_summary = [
        {
            "hsn_code": hsn,
            "gst_rate": rate,
            "taxable_value": float(q2(vals["taxable_value"])),
            "cgst_amount": float(q2(vals["cgst_amount"])),
            "sgst_amount": float(q2(vals["sgst_amount"])),
            "igst_amount": float(q2(vals["igst_amount"])),
            "gst_amount": float(q2(vals["gst_amount"])),
        }
        for (hsn, rate), vals in sorted(hsn_map.items())
    ]

    return {
        "lines": computed_lines,
        "subtotal": float(q2(items_subtotal_incl)),
        "discount_amount": float(disc_dec),
        "shipping_charge": float(ship_dec),
        "shipping_taxable": float(shipping_taxable),
        "shipping_gst_rate": float(q2(shipping_gst_rate)),
        "shipping_gst": float(shipping_gst),
        "shipping_cgst": float(shipping_cgst),
        "shipping_sgst": float(shipping_sgst),
        "shipping_igst": float(shipping_igst),
        "payment_charge": float(pay_fee_dec),
        "total": float(grand_total),
        "gst_breakdown": {
            "seller_state": seller_state,
            "seller_state_code": s_code,
            "place_of_supply": buyer_state,
            "place_of_supply_code": b_code,
            "supply_type": supply_type,
            "total_taxable_value": float(q2(total_taxable + shipping_taxable)),
            "items_taxable_value": float(q2(total_taxable)),
            "total_cgst": float(q2(total_cgst + shipping_cgst)),
            "total_sgst": float(q2(total_sgst + shipping_sgst)),
            "total_igst": float(q2(total_igst + shipping_igst)),
            "total_gst": float(q2(total_cgst + total_sgst + total_igst + shipping_gst)),
            "shipping_gst_rate": float(q2(shipping_gst_rate)),
            "shipping_gst": float(shipping_gst),
            "hsn_summary": hsn_summary,
        },
    }


def calculate_customer_payment_fee(
    *,
    base_amount: float,
    enable_customer_fee: bool,
    fee_percent: float,
    fee_fixed: float = 0.0,
) -> float:
    """Compute customer-facing checkout fee ONLY when explicitly enabled in PaymentSettings."""
    if not enable_customer_fee:
        return 0.0
    base = q2(max(0.0, float(base_amount)))
    pct = q2(max(0.0, float(fee_percent)))
    fixed = q2(max(0.0, float(fee_fixed)))
    return float(q2((base * pct / Decimal("100")) + fixed))


_ONES = [
    "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
    "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
    "Seventeen", "Eighteen", "Nineteen",
]
_TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"]


def _two_digits_words(n: int) -> str:
    if n < 20:
        return _ONES[n]
    return (_TENS[n // 10] + (" " + _ONES[n % 10] if n % 10 else "")).strip()


def _integer_to_indian_words(n: int) -> str:
    if n == 0:
        return "Zero"
    parts: list[str] = []
    crore = n // 10000000
    n %= 10000000
    lakh = n // 100000
    n %= 100000
    thousand = n // 1000
    n %= 1000
    hundred = n // 100
    rest = n % 100
    if crore:
        parts.append(f"{_integer_to_indian_words(crore)} Crore")
    if lakh:
        parts.append(f"{_two_digits_words(lakh)} Lakh")
    if thousand:
        parts.append(f"{_two_digits_words(thousand)} Thousand")
    if hundred:
        parts.append(f"{_ONES[hundred]} Hundred")
    if rest:
        parts.append(_two_digits_words(rest))
    return " ".join(parts).strip()


def amount_in_words_inr(amount: float) -> str:
    val = q2(max(0.0, float(amount)))
    rupees = int(val)
    paise = int((val - Decimal(rupees)) * 100)
    words = f"Rupees {_integer_to_indian_words(rupees)}"
    if paise > 0:
        words += f" and {_two_digits_words(paise)} Paise"
    return f"{words} Only"
