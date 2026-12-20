from __future__ import annotations

import hashlib
import hmac
import re
import secrets
from pathlib import Path
from typing import Optional

from fastapi import HTTPException, UploadFile

from backend.config import UPLOADS_DIR

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
MAX_UPLOAD_BYTES = 5 * 1024 * 1024  # 5 MB

# Allowed image magic signatures -> safe extension
_IMAGE_SIGNATURES: tuple[tuple[bytes, str], ...] = (
    (b"\x89PNG\r\n\x1a\n", ".png"),
    (b"\xff\xd8\xff", ".jpg"),
)


def _detect_image_ext(data: bytes) -> Optional[str]:
    for sig, ext in _IMAGE_SIGNATURES:
        if data.startswith(sig):
            return ext
    if len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return ".webp"
    return None


def is_valid_email(email: str) -> bool:
    return bool(EMAIL_RE.match(email.strip()))


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    derived = hashlib.scrypt(password.encode("utf-8"), salt=salt, n=16384, r=8, p=1, dklen=32)
    return f"scrypt${salt.hex()}${derived.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        scheme, salt_hex, hash_hex = stored_hash.split("$", 2)
        if scheme != "scrypt":
            return False
        salt = bytes.fromhex(salt_hex)
        expected = bytes.fromhex(hash_hex)
    except ValueError:
        return False
    actual = hashlib.scrypt(password.encode("utf-8"), salt=salt, n=16384, r=8, p=1, dklen=len(expected))
    return hmac.compare_digest(actual, expected)


def new_session_token() -> tuple[str, str]:
    raw = secrets.token_urlsafe(32)
    token_hash = hash_token(raw)
    return raw, token_hash


def hash_token(raw: str) -> str:
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


def generate_order_code(prefix: str = "SLYR") -> str:
    alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    suffix = "".join(secrets.choice(alphabet) for _ in range(5))
    return f"{prefix}-2026-{suffix}"


async def save_validated_image(upload: UploadFile, subdir: str = "general") -> str:
    if not upload or not upload.filename:
        raise HTTPException(status_code=400, detail="Empty file upload.")
    content = await upload.read(MAX_UPLOAD_BYTES + 1)
    if len(content) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(content) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=400, detail="Image exceeds the 5 MB size limit.")
    ext = _detect_image_ext(content)
    if not ext:
        raise HTTPException(
            status_code=400,
            detail="Only valid PNG, JPEG, or WebP images are accepted.",
        )
    safe_subdir = re.sub(r"[^a-z0-9_-]", "", subdir.lower()) or "general"
    target_dir: Path = (UPLOADS_DIR / safe_subdir).resolve()
    if not str(target_dir).startswith(str(UPLOADS_DIR.resolve())):
        raise HTTPException(status_code=400, detail="Invalid upload destination.")
    target_dir.mkdir(parents=True, exist_ok=True)
    filename = f"{secrets.token_hex(12)}{ext}"
    (target_dir / filename).write_bytes(content)
    return f"/uploads/{safe_subdir}/{filename}"
