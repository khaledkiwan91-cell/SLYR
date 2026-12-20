from __future__ import annotations

import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
FRONTEND_DIR = BASE_DIR / "frontend"
_IS_VERCEL = bool(os.environ.get("VERCEL"))
DATA_DIR = Path("/tmp/slyr-data") if _IS_VERCEL else (BASE_DIR / "data")
UPLOADS_DIR = DATA_DIR / "uploads"
DB_PATH = Path(os.environ.get("SLYR_DB_PATH", str(DATA_DIR / "slyr.db")))


def _load_dotenv_if_present() -> None:
    env_file = BASE_DIR / ".env"
    if not env_file.exists():
        return
    for raw in env_file.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip().strip('"').strip("'")
        if key and key not in os.environ:
            os.environ[key] = value


_load_dotenv_if_present()

PUBLIC_BASE_URL = os.environ.get("PUBLIC_BASE_URL", "http://127.0.0.1:8000").rstrip("/")
COOKIE_SECURE = os.environ.get("SLYR_COOKIE_SECURE", "false").lower() == "true"
SESSION_COOKIE_NAME = "slyr_session"
GUEST_CART_COOKIE_NAME = "slyr_guest_id"
SESSION_TTL_DAYS = 14

STRIPE_SECRET_KEY = os.environ.get("STRIPE_SECRET_KEY", "").strip()
STRIPE_WEBHOOK_SECRET = os.environ.get("STRIPE_WEBHOOK_SECRET", "").strip()

ADMIN_EMAIL = os.environ.get("SLYR_ADMIN_EMAIL", "admin@slyr.luxury").strip().lower()
ADMIN_PASSWORD = os.environ.get("SLYR_ADMIN_PASSWORD", "SlyrAdmin!2026")

SUPPORT_EMAIL = os.environ.get("SLYR_SUPPORT_EMAIL", "atelier@slyr.luxury")
WHATSAPP_NUMBER = os.environ.get("SLYR_WHATSAPP_NUMBER", "+12125550199")
INSTAGRAM_HANDLE = os.environ.get("SLYR_INSTAGRAM_HANDLE", "@slyr.official")

DATA_DIR.mkdir(parents=True, exist_ok=True)
UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
