from typing import Any

from bson import ObjectId
from bson.errors import InvalidId

from app.core.exceptions import BadRequestError


def parse_object_id(value: str, field_name: str = "id") -> ObjectId:
    """Validate and convert a string into a BSON ObjectId."""
    try:
        return ObjectId(value)
    except (InvalidId, TypeError) as exc:
        raise BadRequestError(
            f"Invalid {field_name} format.",
            code="INVALID_ID",
            details={"field": field_name, "value": value},
        ) from exc


def is_valid_object_id(value: str) -> bool:
    try:
        ObjectId(value)
        return True
    except (InvalidId, TypeError):
        return False


def serialize_id(doc: dict[str, Any] | None) -> dict[str, Any] | None:
    """Convert MongoDB _id into string id without mutating caller expectations."""
    if doc is None:
        return None
    out = dict(doc)
    if "_id" in out:
        out["id"] = str(out.pop("_id"))
    return out
