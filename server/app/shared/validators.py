import re

_EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
_NON_DIGITS_RE = re.compile(r"\D+")


def normalize_email(value: str | None) -> str | None:
    if value is None:
        return None
    cleaned = value.strip().lower()
    if not cleaned:
        return None
    if not _EMAIL_RE.match(cleaned):
        raise ValueError("Please enter a valid email address.")
    return cleaned


def normalize_phone(value: str | None) -> str | None:
    """Normalize Indian phone numbers to a 10-digit string."""
    if value is None:
        return None
    cleaned = value.strip()
    if not cleaned:
        return None
    digits = _NON_DIGITS_RE.sub("", cleaned)
    if len(digits) == 12 and digits.startswith("91"):
        digits = digits[2:]
    elif len(digits) == 11 and digits.startswith("0"):
        digits = digits[1:]
    if len(digits) != 10 or digits[0] not in "6789":
        raise ValueError("Please enter a valid 10-digit Indian mobile number.")
    return digits


def parse_login_identifier(identifier: str) -> tuple[str, str]:
    """Return ('email' | 'phone', normalized_value)."""
    raw = identifier.strip()
    if not raw:
        raise ValueError("Email or phone number is required.")
    if "@" in raw:
        email = normalize_email(raw)
        assert email is not None
        return "email", email
    phone = normalize_phone(raw)
    assert phone is not None
    return "phone", phone


def slugify(text: str) -> str:
    lowered = text.strip().lower()
    lowered = re.sub(r"[^a-z0-9]+", "-", lowered)
    return re.sub(r"-{2,}", "-", lowered).strip("-")
