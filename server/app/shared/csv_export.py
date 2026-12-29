import csv
import io
import re
from datetime import datetime
from typing import Any

from fastapi.responses import Response

_FORMULA_PREFIXES = ("=", "+", "-", "@", "\t", "\r")
UTF8_BOM = "\ufeff"


def sanitize_csv_cell(value: Any) -> str:
    """Convert any value to a safe CSV cell string, neutralizing spreadsheet formula injection."""
    if value is None:
        return ""
    if isinstance(value, bool):
        text = "Yes" if value else "No"
    elif isinstance(value, datetime):
        text = value.isoformat()
    elif isinstance(value, (list, tuple)):
        text = "; ".join(str(item) for item in value if item is not None)
    else:
        text = str(value)

    if text and text[0] in _FORMULA_PREFIXES:
        return f"'{text}"
    return text


def build_csv_bytes(headers: list[str], rows: list[list[Any]]) -> bytes:
    """Encode CSV rows as UTF-8 with BOM so Excel renders Indic scripts accurately."""
    buf = io.StringIO()
    writer = csv.writer(buf, quoting=csv.QUOTE_MINIMAL, lineterminator="\r\n")
    writer.writerow([sanitize_csv_cell(h) for h in headers])
    for row in rows:
        writer.writerow([sanitize_csv_cell(cell) for cell in row])
    return (UTF8_BOM + buf.getvalue()).encode("utf-8")


def build_csv_response(filename: str, headers: list[str], rows: list[list[Any]]) -> Response:
    """Return a downloadable CSV HTTP response with UTF-8 BOM and nosniff header."""
    safe_name = re.sub(r"[^a-zA-Z0-9._-]+", "-", filename).strip("-") or "export.csv"
    if not safe_name.lower().endswith(".csv"):
        safe_name = f"{safe_name}.csv"
    content = build_csv_bytes(headers, rows)
    return Response(
        content=content,
        media_type="text/csv; charset=utf-8",
        headers={
            "Content-Disposition": f'attachment; filename="{safe_name}"',
            "X-Content-Type-Options": "nosniff",
        },
    )
