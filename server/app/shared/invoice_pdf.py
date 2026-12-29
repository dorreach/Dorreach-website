"""GST-compliant Tax Invoice PDF generator using ReportLab."""

import io
from typing import Any

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

from app.shared.gst_calculator import amount_in_words_inr

FOREST = colors.HexColor("#123F27")
LEAF = colors.HexColor("#4D8B38")
SAGE = colors.HexColor("#EAF3DF")
CREAM = colors.HexColor("#FAF8EF")
GOLD = colors.HexColor("#D9B65D")
MUTED = colors.HexColor("#5B655C")
BORDER = colors.HexColor("#D4DEC9")


def _fmt(val: Any) -> str:
    return f"Rs. {float(val or 0):,.2f}"


def generate_gst_invoice_pdf(invoice: dict[str, Any]) -> bytes:
    """Render an immutable invoice snapshot dictionary into a downloadable PDF byte buffer."""
    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=A4,
        leftMargin=14 * mm,
        rightMargin=14 * mm,
        topMargin=14 * mm,
        bottomMargin=14 * mm,
        title=f"Tax Invoice {invoice.get('invoice_number', '')}",
        author=invoice.get("seller_business_name", "DorReach"),
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "DRTitle",
        parent=styles["Heading1"],
        fontSize=19,
        textColor=colors.white,
        spaceAfter=2,
        leading=22,
    )
    sub_white = ParagraphStyle(
        "DRSubWhite",
        parent=styles["Normal"],
        fontSize=8.5,
        textColor=SAGE,
        leading=11,
    )
    label_style = ParagraphStyle(
        "DRLabel",
        parent=styles["Normal"],
        fontSize=8,
        textColor=LEAF,
        fontName="Helvetica-Bold",
        leading=10,
    )
    body_style = ParagraphStyle(
        "DRBody",
        parent=styles["Normal"],
        fontSize=8.5,
        textColor=colors.HexColor("#202820"),
        leading=11.5,
    )
    right_body = ParagraphStyle("DRRight", parent=body_style, alignment=2)
    small_muted = ParagraphStyle(
        "DRMuted",
        parent=styles["Normal"],
        fontSize=7.5,
        textColor=MUTED,
        leading=10,
    )

    gst = invoice.get("gst_breakdown") or {}
    is_intra = gst.get("supply_type") == "INTRA_STATE"
    buyer = invoice.get("buyer_snapshot") or {}

    elements: list[Any] = []

    # Branded Header Banner
    header_data = [
        [
            Paragraph(f"<b>{invoice.get('seller_business_name', 'DorReach')}</b>", title_style),
            Paragraph(
                f"<b>TAX INVOICE</b><br/>Invoice No: <b>{invoice.get('invoice_number', '')}</b><br/>"
                f"Date: {str(invoice.get('issued_at', ''))[:10]}<br/>"
                f"Order No: {invoice.get('order_number', '')}",
                ParagraphStyle("DRHdrRight", parent=sub_white, alignment=2),
            ),
        ]
    ]
    header_tbl = Table(header_data, colWidths=[96 * mm, 86 * mm])
    header_tbl.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), FOREST),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("LEFTPADDING", (0, 0), (-1, -1), 12),
                ("RIGHTPADDING", (0, 0), (-1, -1), 12),
                ("TOPPADDING", (0, 0), (-1, -1), 12),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 12),
                ("LINEBELOW", (0, 0), (-1, -1), 2.5, GOLD),
            ]
        )
    )
    elements.append(header_tbl)
    elements.append(Spacer(1, 5 * mm))

    # Seller & Buyer Details
    seller_lines = [
        f"<b>{invoice.get('seller_business_name', 'DorReach')}</b>",
        str(invoice.get("seller_business_address", "")),
        f"State: {invoice.get('seller_state', '')} ({invoice.get('seller_state_code', '')})",
    ]
    if invoice.get("seller_gstin"):
        seller_lines.append(f"<b>GSTIN:</b> {invoice['seller_gstin']}")
    else:
        seller_lines.append("GSTIN: Not Configured")
    if invoice.get("seller_email"):
        seller_lines.append(f"Email: {invoice['seller_email']}")

    buyer_lines = [
        f"<b>{buyer.get('recipient_name', invoice.get('customer_name', ''))}</b>",
        f"{buyer.get('line1', '')}" + (f", {buyer['line2']}" if buyer.get("line2") else ""),
        f"{buyer.get('city', '')}"
        + (f", {buyer['district']}" if buyer.get("district") else "")
        + f", {buyer.get('state', '')} - {buyer.get('pincode', '')}",
        f"Phone: {buyer.get('phone', '')}",
    ]
    if invoice.get("customer_email"):
        buyer_lines.append(f"Email: {invoice['customer_email']}")
    supply_label = "Intra-State (CGST + SGST)" if is_intra else "Inter-State (IGST)"
    buyer_lines.append(
        f"Place of Supply: {gst.get('place_of_supply', buyer.get('state', ''))} "
        f"({gst.get('place_of_supply_code', '')}) — <b>{supply_label}</b>"
    )

    info_tbl = Table(
        [
            [Paragraph("SOLD BY", label_style), Paragraph("BILL TO / SHIP TO", label_style)],
            [Paragraph("<br/>".join(seller_lines), body_style), Paragraph("<br/>".join(buyer_lines), body_style)],
        ],
        colWidths=[91 * mm, 91 * mm],
    )
    info_tbl.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), CREAM),
                ("BOX", (0, 0), (-1, -1), 0.6, BORDER),
                ("INNERGRID", (0, 0), (-1, -1), 0.5, BORDER),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LEFTPADDING", (0, 0), (-1, -1), 8),
                ("RIGHTPADDING", (0, 0), (-1, -1), 8),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
            ]
        )
    )
    elements.append(info_tbl)
    elements.append(Spacer(1, 5 * mm))

    # Items & GST Table
    if is_intra:
        col_widths = [50 * mm, 16 * mm, 10 * mm, 22 * mm, 13 * mm, 18 * mm, 18 * mm, 18 * mm, 17 * mm]
        rows: list[list[Any]] = [
            [
                "Item Description",
                "HSN",
                "Qty",
                "Taxable",
                "GST%",
                "CGST",
                "SGST",
                "Total",
                "Pack",
            ]
        ]
        # Reorder Pack next to Item? Cleaner: 8 columns!
        col_widths = [58 * mm, 18 * mm, 10 * mm, 24 * mm, 13 * mm, 19 * mm, 19 * mm, 21 * mm]
        rows = [["Item / Pack", "HSN", "Qty", "Taxable Val", "GST%", "CGST", "SGST", "Total"]]
    else:
        col_widths = [64 * mm, 20 * mm, 11 * mm, 26 * mm, 15 * mm, 22 * mm, 24 * mm]
        rows = [["Item / Pack", "HSN", "Qty", "Taxable Val", "GST%", "IGST", "Total"]]

    for item in invoice.get("items", []):
        desc = Paragraph(
            f"<b>{item.get('product_name', '')}</b><br/>"
            f"<font color='#5B655C' size='7'>{item.get('label', '')} | SKU: {item.get('sku', '')}</font>",
            body_style,
        )
        if is_intra:
            rows.append(
                [
                    desc,
                    item.get("hsn_code") or "-",
                    str(item.get("quantity", 1)),
                    _fmt(item.get("taxable_value")),
                    f"{float(item.get('gst_rate', 0)):g}%",
                    _fmt(item.get("cgst_amount")),
                    _fmt(item.get("sgst_amount")),
                    _fmt(item.get("line_total")),
                ]
            )
        else:
            rows.append(
                [
                    desc,
                    item.get("hsn_code") or "-",
                    str(item.get("quantity", 1)),
                    _fmt(item.get("taxable_value")),
                    f"{float(item.get('gst_rate', 0)):g}%",
                    _fmt(item.get("igst_amount")),
                    _fmt(item.get("line_total")),
                ]
            )

    item_tbl = Table(rows, colWidths=col_widths, repeatRows=1)
    item_tbl.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), SAGE),
                ("TEXTCOLOR", (0, 0), (-1, 0), FOREST),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 7.8),
                ("ALIGN", (2, 0), (-1, -1), "RIGHT"),
                ("ALIGN", (1, 0), (1, -1), "CENTER"),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("BOX", (0, 0), (-1, -1), 0.6, BORDER),
                ("INNERGRID", (0, 0), (-1, -1), 0.4, BORDER),
                ("LEFTPADDING", (0, 0), (-1, -1), 5),
                ("RIGHTPADDING", (0, 0), (-1, -1), 5),
                ("TOPPADDING", (0, 0), (-1, -1), 5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ]
        )
    )
    elements.append(item_tbl)
    elements.append(Spacer(1, 5 * mm))

    # Totals Summary + Payment Metadata side by side
    pay_lines = [
        f"<b>Payment Method:</b> {invoice.get('payment_method', '')}",
        f"<b>Payment Status:</b> {invoice.get('payment_status', '')}",
    ]
    if invoice.get("payment_reference"):
        pay_lines.append(f"<b>Payment Ref:</b> {invoice['payment_reference']}")
    if invoice.get("razorpay_payment_id"):
        pay_lines.append(f"<b>Razorpay ID:</b> {invoice['razorpay_payment_id']}")
    pay_lines.append("")
    pay_lines.append(f"<b>Amount in Words:</b><br/>{amount_in_words_inr(invoice.get('total', 0))}")

    summary_rows: list[list[Any]] = [
        ["Items Taxable Value", _fmt(gst.get("items_taxable_value", 0))],
    ]
    if is_intra:
        summary_rows.append(["CGST", _fmt(gst.get("total_cgst", 0))])
        summary_rows.append(["SGST", _fmt(gst.get("total_sgst", 0))])
    else:
        summary_rows.append(["IGST", _fmt(gst.get("total_igst", 0))])
    if float(invoice.get("discount_amount", 0) or 0) > 0:
        summary_rows.append(["Discount", f"- {_fmt(invoice.get('discount_amount', 0))}"])
    summary_rows.append(["Shipping Charges", _fmt(invoice.get("shipping_charge", 0))])
    if float(invoice.get("payment_charge", 0) or 0) > 0:
        summary_rows.append(["Payment Processing Charge", _fmt(invoice.get("payment_charge", 0))])
    summary_rows.append(["Grand Total (INR)", _fmt(invoice.get("total", 0))])

    sum_tbl = Table(summary_rows, colWidths=[50 * mm, 36 * mm])
    sum_tbl.setStyle(
        TableStyle(
            [
                ("FONTSIZE", (0, 0), (-1, -2), 8.2),
                ("FONTSIZE", (0, -1), (-1, -1), 9.5),
                ("FONTNAME", (0, -1), (-1, -1), "Helvetica-Bold"),
                ("BACKGROUND", (0, -1), (-1, -1), SAGE),
                ("TEXTCOLOR", (0, -1), (-1, -1), FOREST),
                ("ALIGN", (1, 0), (1, -1), "RIGHT"),
                ("BOX", (0, 0), (-1, -1), 0.6, BORDER),
                ("LINEABOVE", (0, -1), (-1, -1), 1.0, FOREST),
                ("INNERGRID", (0, 0), (-1, -1), 0.35, BORDER),
                ("LEFTPADDING", (0, 0), (-1, -1), 6),
                ("RIGHTPADDING", (0, 0), (-1, -1), 6),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
            ]
        )
    )

    bottom_tbl = Table(
        [[Paragraph("<br/>".join(pay_lines), body_style), sum_tbl]],
        colWidths=[96 * mm, 86 * mm],
    )
    bottom_tbl.setStyle(
        TableStyle(
            [
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("RIGHTPADDING", (0, 0), (0, -1), 8),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (1, 0), (1, -1), 0),
            ]
        )
    )
    elements.append(bottom_tbl)
    elements.append(Spacer(1, 5 * mm))

    # HSN Summary Table
    hsn_summary = gst.get("hsn_summary") or []
    if hsn_summary:
        elements.append(Paragraph("HSN / SAC TAX SUMMARY", label_style))
        elements.append(Spacer(1, 2 * mm))
        if is_intra:
            h_rows = [["HSN / SAC", "GST Rate", "Taxable Value", "CGST", "SGST", "Total Tax"]]
            for h in hsn_summary:
                h_rows.append(
                    [
                        h.get("hsn_code") or "NA",
                        f"{float(h.get('gst_rate', 0)):g}%",
                        _fmt(h.get("taxable_value")),
                        _fmt(h.get("cgst_amount")),
                        _fmt(h.get("sgst_amount")),
                        _fmt(h.get("gst_amount")),
                    ]
                )
            h_tbl = Table(h_rows, colWidths=[30 * mm, 24 * mm, 34 * mm, 30 * mm, 30 * mm, 34 * mm])
        else:
            h_rows = [["HSN / SAC", "GST Rate", "Taxable Value", "IGST", "Total Tax"]]
            for h in hsn_summary:
                h_rows.append(
                    [
                        h.get("hsn_code") or "NA",
                        f"{float(h.get('gst_rate', 0)):g}%",
                        _fmt(h.get("taxable_value")),
                        _fmt(h.get("igst_amount")),
                        _fmt(h.get("gst_amount")),
                    ]
                )
            h_tbl = Table(h_rows, colWidths=[36 * mm, 28 * mm, 42 * mm, 38 * mm, 38 * mm])
        h_tbl.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, 0), CREAM),
                    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                    ("FONTSIZE", (0, 0), (-1, -1), 7.8),
                    ("ALIGN", (1, 0), (-1, -1), "RIGHT"),
                    ("ALIGN", (0, 0), (0, -1), "CENTER"),
                    ("BOX", (0, 0), (-1, -1), 0.5, BORDER),
                    ("INNERGRID", (0, 0), (-1, -1), 0.35, BORDER),
                    ("LEFTPADDING", (0, 0), (-1, -1), 5),
                    ("RIGHTPADDING", (0, 0), (-1, -1), 5),
                    ("TOPPADDING", (0, 0), (-1, -1), 4),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
                ]
            )
        )
        elements.append(h_tbl)
        elements.append(Spacer(1, 6 * mm))

    elements.append(
        Paragraph(
            "This is a computer-generated GST tax invoice issued by "
            f"{invoice.get('seller_business_name', 'DorReach')} and does not require a physical signature.",
            small_muted,
        )
    )

    doc.build(elements)
    return buf.getvalue()
