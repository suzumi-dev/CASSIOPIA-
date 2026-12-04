"""Small helpers for secrets, hashing and staff access."""

import hashlib
import hmac
import secrets

from fastapi import Header, HTTPException

from app.config import settings

# Same alphabet as the frontend case ID (no 0, O, 1, I)
ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"


def _chunk(n: int) -> str:
    return "".join(secrets.choice(ALPHABET) for _ in range(n))


def new_case_id() -> str:
    return f"BL-{_chunk(4)}-{_chunk(4)}"


def new_secret() -> str:
    return secrets.token_urlsafe(32)


def sha256_hex(value: str) -> str:
    return hashlib.sha256(value.encode()).hexdigest()


def same(a: str, b: str) -> bool:
    return hmac.compare_digest(a, b)


def staff_auth(x_staff_key: str = Header(...)) -> None:
    if not same(x_staff_key, settings.staff_api_key):
        raise HTTPException(status_code=401, detail="Staff access only")
