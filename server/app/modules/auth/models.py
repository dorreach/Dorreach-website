from datetime import datetime
from typing import Any

from bson import ObjectId


def build_refresh_token_doc(
    *,
    user_id: ObjectId,
    token_hash: str,
    family_id: str,
    expires_at: datetime,
    created_at: datetime,
    user_agent: str | None = None,
    ip_address: str | None = None,
) -> dict[str, Any]:
    return {
        "user_id": user_id,
        "token_hash": token_hash,
        "family_id": family_id,
        "expires_at": expires_at,
        "revoked_at": None,
        "replaced_by_hash": None,
        "user_agent": user_agent,
        "ip_address": ip_address,
        "created_at": created_at,
    }
