from __future__ import annotations

import json
import mimetypes
import re
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Optional

from fastapi import Depends, FastAPI, File, Form, HTTPException, Query, Request, Response, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from backend.config import (
    ADMIN_EMAIL,
    COOKIE_SECURE,
    FRONTEND_DIR,
    GUEST_CART_COOKIE_NAME,
    INSTAGRAM_HANDLE,
    PUBLIC_BASE_URL,
    SESSION_COOKIE_NAME,
    SESSION_TTL_DAYS,
    STRIPE_SECRET_KEY,
    SUPPORT_EMAIL,
    UPLOADS_DIR,
    WHATSAPP_NUMBER,
)
from backend.db import db_session, init_db, utcnow_iso
from backend.security import (
    generate_order_code,
    hash_password,
    hash_token,
    is_valid_email,
    new_session_token,
    save_validated_image,
    verify_password,
)
from backend.seed import seed_database

init_db()
seed_database()

app = FastAPI(title="SLYR® Luxury Grillz API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[PUBLIC_BASE_URL, "http://127.0.0.1:8000", "http://localhost:8000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    if request.url.path.endswith((".js", ".css", ".html")) or request.url.path in ("/", "/checkout", "/shop", "/custom"):
        response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
    return response


# ---------------------------------------------------------------------------
# Helpers & Serialization
# ---------------------------------------------------------------------------

def _safe_json_load(raw: Any, fallback: Any) -> Any:
    if raw is None:
        return fallback
    if isinstance(raw, (list, dict)):
        return raw
    try:
        return json.loads(raw)
    except Exception:
        return fallback


def serialize_product(row: Any) -> dict[str, Any]:
    d = dict(row)
    return {
        "id": d["id"],
        "slug": d["slug"],
        "name": d["name"],
        "collection_slug": d["collection_slug"],
        "category": d["category"],
        "material": d["material"],
        "price_cents": d["price_cents"],
        "compare_at_cents": d["compare_at_cents"],
        "stock": d["stock"],
        "sku": d["sku"],
        "short_description": d["short_description"],
        "description": d["description"],
        "specs": _safe_json_load(d.get("specs_json"), {}),
        "designs": _safe_json_load(d.get("designs_json"), []),
        "finishes": _safe_json_load(d.get("finishes_json"), []),
        "images": _safe_json_load(d.get("images_json"), []),
        "is_featured": bool(d["is_featured"]),
        "is_best_seller": bool(d["is_best_seller"]),
        "is_new_arrival": bool(d["is_new_arrival"]),
        "is_drop": bool(d.get("is_drop", 0)),
        "is_active": bool(d["is_active"]),
        "created_at": d["created_at"],
    }


def serialize_user(row: Any) -> dict[str, Any]:
    d = dict(row)
    return {
        "id": d["id"],
        "email": d["email"],
        "full_name": d["full_name"],
        "phone": d.get("phone") or "",
        "role": d["role"],
        "shipping_address": d.get("shipping_address") or "",
        "shipping_city": d.get("shipping_city") or "",
        "shipping_country": d.get("shipping_country") or "",
        "shipping_postal": d.get("shipping_postal") or "",
        "created_at": d["created_at"],
    }


def get_current_user(request: Request) -> Optional[dict[str, Any]]:
    raw = request.cookies.get(SESSION_COOKIE_NAME)
    if not raw:
        return None
    token_hash = hash_token(raw)
    now = utcnow_iso()
    with db_session() as conn:
        row = conn.execute(
            """
            SELECT u.* FROM sessions s
            JOIN users u ON u.id = s.user_id
            WHERE s.token_hash = ? AND s.expires_at > ?
            """,
            (token_hash, now),
        ).fetchone()
        if not row:
            return None
        return serialize_user(row)


def require_user(request: Request) -> dict[str, Any]:
    user = get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Please sign in to continue.")
    return user


def require_admin(request: Request) -> dict[str, Any]:
    user = require_user(request)
    if user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin access required.")
    return user


def _create_session(conn: Any, user_id: int, response: Response) -> None:
    raw, token_hash = new_session_token()
    expires = (datetime.now(timezone.utc) + timedelta(days=SESSION_TTL_DAYS)).replace(microsecond=0).isoformat()
    conn.execute(
        "INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)",
        (token_hash, user_id, expires, utcnow_iso()),
    )
    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=raw,
        httponly=True,
        samesite="lax",
        secure=COOKIE_SECURE,
        max_age=SESSION_TTL_DAYS * 86400,
        path="/",
    )


def _get_cart_owner_key(request: Request, response: Optional[Response] = None, create: bool = False) -> Optional[str]:
    user = get_current_user(request)
    if user:
        return f"user:{user['id']}"
    guest_id = request.cookies.get(GUEST_CART_COOKIE_NAME)
    if guest_id and re.match(r"^[a-zA-Z0-9_-]{16,80}$", guest_id):
        return f"guest:{guest_id}"
    if create and response is not None:
        raw, _ = new_session_token()
        response.set_cookie(
            key=GUEST_CART_COOKIE_NAME,
            value=raw,
            httponly=True,
            samesite="lax",
            secure=COOKIE_SECURE,
            max_age=30 * 86400,
            path="/",
        )
        return f"guest:{raw}"
    return None


def _merge_guest_cart_into_user(conn: Any, request: Request, user_id: int) -> None:
    guest_id = request.cookies.get(GUEST_CART_COOKIE_NAME)
    if not guest_id:
        return
    guest_key = f"guest:{guest_id}"
    user_key = f"user:{user_id}"
    guest_items = conn.execute("SELECT * FROM cart_items WHERE owner_key = ?", (guest_key,)).fetchall()
    for gi in guest_items:
        existing = conn.execute(
            """
            SELECT id, quantity FROM cart_items
            WHERE owner_key = ? AND product_id = ? AND selected_design = ? AND selected_finish = ? AND selected_teeth = ? AND engraving = ?
            """,
            (user_key, gi["product_id"], gi["selected_design"], gi["selected_finish"], gi["selected_teeth"], gi["engraving"]),
        ).fetchone()
        if existing:
            conn.execute("UPDATE cart_items SET quantity = quantity + ? WHERE id = ?", (gi["quantity"], existing["id"]))
            conn.execute("DELETE FROM cart_items WHERE id = ?", (gi["id"],))
        else:
            conn.execute("UPDATE cart_items SET owner_key = ? WHERE id = ?", (user_key, gi["id"]))


def _compute_shipping_cents(subtotal_cents: int, payment_method: str) -> int:
    if payment_method == "studio_pickup":
        return 0
    if subtotal_cents >= 35000:
        return 0
    return 2500


def _evaluate_discount(conn: Any, code: str, subtotal_cents: int) -> tuple[Optional[dict[str, Any]], int, str]:
    clean = (code or "").strip().upper()
    if not clean:
        return None, 0, ""
    row = conn.execute("SELECT * FROM discounts WHERE UPPER(code) = ?", (clean,)).fetchone()
    if not row or not row["is_active"]:
        return None, 0, "Invalid or inactive discount code."
    if row["expires_at"]:
        try:
            exp = row["expires_at"]
            today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
            if exp[:10] < today:
                return None, 0, "This discount code has expired."
        except Exception:
            pass
    if row["max_uses"] is not None and row["uses_count"] >= row["max_uses"]:
        return None, 0, "This discount code has reached its usage limit."
    if subtotal_cents < row["min_subtotal_cents"]:
        return None, 0, f"Minimum order of ${row['min_subtotal_cents']/100:.0f} required for {clean}."
    if row["discount_type"] == "percent":
        discount_cents = int(round(subtotal_cents * (row["value"] / 100.0)))
    else:
        discount_cents = int(row["value"])
    discount_cents = min(discount_cents, subtotal_cents)
    return dict(row), discount_cents, ""


def _estimate_custom_range_cents(material: str, teeth_count: int, arch: str, stone_option: str) -> tuple[int, int]:
    base_per_tooth = {
        "925 Sterling Silver": 5500,
        "10K Solid Gold": 14500,
        "14K Solid Gold": 19500,
        "18K Solid Gold": 25500,
        "Platinum (PT950)": 36000,
    }.get(material, 6500)
    multiplier = 1.9 if "Bottom" in arch and "Top" in arch else 1.0
    stone_addon = {
        "None": 0,
        "Flush VVS Diamond Pinpoints": 18000,
        "Lab Ruby Accents": 14000,
        "Full Micro-Pavé VVS1": 22000 * teeth_count,
        "Step-Cut Baguette Channel": 19000 * teeth_count,
    }.get(stone_option, 0)
    core = int(round(base_per_tooth * teeth_count * multiplier + stone_addon))
    min_c = int(round(core * 0.9 / 500) * 500)
    max_c = int(round(core * 1.18 / 500) * 500)
    return max(min_c, 12000), max(max_c, 16000)


def _fetch_order_detail(conn: Any, row: Any) -> dict[str, Any]:
    o = dict(row)
    items = [dict(r) for r in conn.execute("SELECT * FROM order_items WHERE order_id = ? ORDER BY id", (o["id"],)).fetchall()]
    events = [dict(r) for r in conn.execute("SELECT * FROM order_events WHERE order_id = ? ORDER BY created_at ASC, id ASC", (o["id"],)).fetchall()]
    o["items"] = items
    o["events"] = events
    return o


def _slugify(value: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")
    return s or "item"


# ---------------------------------------------------------------------------
# Public Config Endpoint
# ---------------------------------------------------------------------------

@app.get("/api/config")
def get_public_config():
    return {
        "brand": "SLYR®",
        "tagline": "SILVER WITH AN ATTITUDE.",
        "slogan": "THE WORLD IS OURS.",
        "currency": "EGP",
        "stripe_configured": False,
        "vodafone_cash_number": "01095452431",
        "whatsapp_intl": "201095452431",
        "support_email": SUPPORT_EMAIL,
        "whatsapp_number": "+201095452431",
        "instagram_handle": INSTAGRAM_HANDLE,
        "free_shipping_threshold_cents": 250000,
        "standard_shipping_cents": 0,
        "payment_methods": [
            {
                "id": "bank_transfer",
                "label": "Vodafone Cash (50% Deposit)",
                "badge": "01095452431",
                "description": "Transfer 50% deposit to Vodafone Cash 01095452431 and confirm via WhatsApp (+201095452431) with your transfer screenshot. Payment is manually verified by our team.",
                "enabled": True,
            },
        ],
    }


# ---------------------------------------------------------------------------
# Auth Routes
# ---------------------------------------------------------------------------

class RegisterPayload(BaseModel):
    email: str
    password: str = Field(min_length=8, max_length=128)
    full_name: str = Field(min_length=2, max_length=100)
    phone: str = ""


class LoginPayload(BaseModel):
    email: str
    password: str


class ProfileUpdatePayload(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    phone: Optional[str] = None
    shipping_address: Optional[str] = None
    shipping_city: Optional[str] = None
    shipping_country: Optional[str] = None
    shipping_postal: Optional[str] = None


class PasswordChangePayload(BaseModel):
    current_password: str
    new_password: str = Field(min_length=8, max_length=128)


@app.post("/api/auth/register")
def register(payload: RegisterPayload, request: Request, response: Response):
    email = payload.email.strip().lower()
    if not is_valid_email(email):
        raise HTTPException(status_code=400, detail="Please enter a valid email address.")
    with db_session() as conn:
        if conn.execute("SELECT id FROM users WHERE email = ?", (email,)).fetchone():
            raise HTTPException(status_code=409, detail="An account with this email already exists.")
        cur = conn.execute(
            """
            INSERT INTO users (email, password_hash, full_name, phone, role, created_at)
            VALUES (?, ?, ?, ?, 'customer', ?)
            """,
            (email, hash_password(payload.password), payload.full_name.strip(), payload.phone.strip(), utcnow_iso()),
        )
        user_id = cur.lastrowid
        _merge_guest_cart_into_user(conn, request, user_id)
        _create_session(conn, user_id, response)
        user_row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    return {"user": serialize_user(user_row)}


@app.post("/api/auth/login")
def login(payload: LoginPayload, request: Request, response: Response):
    email = payload.email.strip().lower()
    with db_session() as conn:
        user_row = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
        if not user_row or not verify_password(payload.password, user_row["password_hash"]):
            raise HTTPException(status_code=401, detail="Invalid email or password.")
        _merge_guest_cart_into_user(conn, request, user_row["id"])
        _create_session(conn, user_row["id"], response)
    return {"user": serialize_user(user_row)}


@app.post("/api/auth/logout")
def logout(request: Request, response: Response):
    raw = request.cookies.get(SESSION_COOKIE_NAME)
    if raw:
        with db_session() as conn:
            conn.execute("DELETE FROM sessions WHERE token_hash = ?", (hash_token(raw),))
    response.delete_cookie(SESSION_COOKIE_NAME, path="/")
    return {"ok": True}


@app.get("/api/auth/me")
def get_me(request: Request):
    user = get_current_user(request)
    return {"user": user}


@app.patch("/api/auth/me")
def update_me(payload: ProfileUpdatePayload, request: Request):
    user = require_user(request)
    updates: dict[str, Any] = {}
    for field in ("full_name", "phone", "shipping_address", "shipping_city", "shipping_country", "shipping_postal"):
        val = getattr(payload, field)
        if val is not None:
            updates[field] = val.strip()
    if not updates:
        return {"user": user}
    cols = ", ".join(f"{k} = ?" for k in updates.keys())
    with db_session() as conn:
        conn.execute(f"UPDATE users SET {cols} WHERE id = ?", (*updates.values(), user["id"]))
        row = conn.execute("SELECT * FROM users WHERE id = ?", (user["id"],)).fetchone()
    return {"user": serialize_user(row)}


@app.post("/api/auth/password")
def change_password(payload: PasswordChangePayload, request: Request):
    user = require_user(request)
    with db_session() as conn:
        row = conn.execute("SELECT password_hash FROM users WHERE id = ?", (user["id"],)).fetchone()
        if not verify_password(payload.current_password, row["password_hash"]):
            raise HTTPException(status_code=400, detail="Current password is incorrect.")
        conn.execute("UPDATE users SET password_hash = ? WHERE id = ?", (hash_password(payload.new_password), user["id"]))
    return {"ok": True}


# ---------------------------------------------------------------------------
# Catalog, Gallery & FAQ
# ---------------------------------------------------------------------------

@app.get("/api/collections")
def list_collections():
    with db_session() as conn:
        rows = conn.execute(
            """
            SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.collection_slug = c.slug AND p.is_active = 1) AS product_count
            FROM collections c
            ORDER BY c.sort_order ASC
            """
        ).fetchall()
    return {"collections": [dict(r) for r in rows]}


@app.get("/api/products")
def list_products(
    collection: Optional[str] = None,
    filter: Optional[str] = None,
    search: Optional[str] = None,
    sort: str = "featured",
    include_inactive: bool = False,
    request: Request = None,
):
    clauses: list[str] = []
    params: list[Any] = []

    is_admin = False
    if request is not None:
        u = get_current_user(request)
        is_admin = bool(u and u["role"] == "admin")

    if not (include_inactive and is_admin):
        clauses.append("is_active = 1")
    if collection and collection != "all":
        if collection == "new":
            clauses.append("is_new_arrival = 1")
        elif collection == "best":
            clauses.append("is_best_seller = 1")
        else:
            clauses.append("collection_slug = ?")
            params.append(collection)
    if filter == "featured":
        clauses.append("is_featured = 1")
    elif filter == "best":
        clauses.append("is_best_seller = 1")
    elif filter == "new":
        clauses.append("is_new_arrival = 1")
    if search:
        like = f"%{search.strip()}%"
        clauses.append("(name LIKE ? OR description LIKE ? OR material LIKE ? OR category LIKE ? OR sku LIKE ?)")
        params.extend([like, like, like, like, like])

    order_map = {
        "featured": "is_featured DESC, is_best_seller DESC, id ASC",
        "newest": "created_at DESC, id DESC",
        "price_asc": "price_cents ASC",
        "price_desc": "price_cents DESC",
        "best": "is_best_seller DESC, id ASC",
    }
    order_sql = order_map.get(sort, order_map["featured"])
    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""

    with db_session() as conn:
        rows = conn.execute(f"SELECT * FROM products {where_sql} ORDER BY {order_sql}", params).fetchall()
    return {"products": [serialize_product(r) for r in rows]}


@app.get("/api/products/{slug}")
def get_product(slug: str):
    with db_session() as conn:
        row = conn.execute("SELECT * FROM products WHERE slug = ? AND is_active = 1", (slug,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Product not found.")
        product = serialize_product(row)
        related_rows = conn.execute(
            """
            SELECT * FROM products
            WHERE is_active = 1 AND id != ?
            ORDER BY (collection_slug = ?) DESC, is_best_seller DESC, id ASC
            LIMIT 4
            """,
            (product["id"], product["collection_slug"]),
        ).fetchall()
        reviews = [
            dict(r)
            for r in conn.execute(
                """
                SELECT id, author_name, location, rating, title, body, photo_url, verified_purchase, created_at
                FROM reviews WHERE product_id = ? AND is_approved = 1
                ORDER BY created_at DESC
                """,
                (product["id"],),
            ).fetchall()
        ]
    return {"product": product, "related": [serialize_product(r) for r in related_rows], "reviews": reviews}


@app.get("/api/gallery")
def list_gallery(category: Optional[str] = None):
    with db_session() as conn:
        if category and category != "all":
            rows = conn.execute("SELECT * FROM gallery_items WHERE category = ? ORDER BY sort_order ASC", (category,)).fetchall()
        else:
            rows = conn.execute("SELECT * FROM gallery_items ORDER BY sort_order ASC").fetchall()
    return {"items": [dict(r) for r in rows]}


@app.get("/api/faq")
def list_faq():
    with db_session() as conn:
        rows = conn.execute("SELECT * FROM faq_items ORDER BY sort_order ASC").fetchall()
    return {"items": [dict(r) for r in rows]}


# ---------------------------------------------------------------------------
# Cart & Wishlist
# ---------------------------------------------------------------------------

class CartAddPayload(BaseModel):
    product_id: int
    quantity: int = Field(default=1, ge=1, le=10)
    selected_design: str = ""
    selected_finish: str = ""
    selected_teeth: str = "6 Top"
    engraving: str = ""


class CartUpdatePayload(BaseModel):
    quantity: int = Field(ge=1, le=20)


def _load_cart_response(conn: Any, owner_key: Optional[str]) -> dict[str, Any]:
    if not owner_key:
        return {"items": [], "count": 0, "subtotal_cents": 0}
    rows = conn.execute(
        """
        SELECT ci.*, p.name, p.slug, p.price_cents, p.stock, p.images_json, p.material, p.category, p.is_active
        FROM cart_items ci
        JOIN products p ON p.id = ci.product_id
        WHERE ci.owner_key = ?
        ORDER BY ci.id ASC
        """,
        (owner_key,),
    ).fetchall()
    items = []
    subtotal = 0
    count = 0
    for r in rows:
        imgs = _safe_json_load(r["images_json"], [])
        line_total = r["price_cents"] * r["quantity"]
        subtotal += line_total
        count += r["quantity"]
        items.append({
            "id": r["id"],
            "product_id": r["product_id"],
            "slug": r["slug"],
            "name": r["name"],
            "category": r["category"],
            "material": r["material"],
            "image": imgs[0] if imgs else "",
            "unit_price_cents": r["price_cents"],
            "quantity": r["quantity"],
            "stock": r["stock"],
            "line_total_cents": line_total,
            "selected_design": r["selected_design"],
            "selected_finish": r["selected_finish"],
            "selected_teeth": r["selected_teeth"],
            "engraving": r["engraving"],
        })
    return {"items": items, "count": count, "subtotal_cents": subtotal}


@app.get("/api/cart")
def get_cart(request: Request):
    owner_key = _get_cart_owner_key(request)
    with db_session() as conn:
        return _load_cart_response(conn, owner_key)


@app.post("/api/cart/items")
def add_to_cart(payload: CartAddPayload, request: Request, response: Response):
    owner_key = _get_cart_owner_key(request, response=response, create=True)
    with db_session() as conn:
        prod = conn.execute("SELECT * FROM products WHERE id = ? AND is_active = 1", (payload.product_id,)).fetchone()
        if not prod:
            raise HTTPException(status_code=404, detail="Product not found.")
        if prod["stock"] < payload.quantity:
            raise HTTPException(status_code=400, detail=f"Only {prod['stock']} unit(s) currently available.")
        designs = _safe_json_load(prod["designs_json"], [])
        finishes = _safe_json_load(prod["finishes_json"], [])
        design = payload.selected_design.strip() or (designs[0] if designs else "Signature")
        finish = payload.selected_finish.strip() or (finishes[0] if finishes else "Mirror Chrome")
        teeth = payload.selected_teeth.strip() or "6 Top"
        engraving = payload.engraving.strip()[:40]

        existing = conn.execute(
            """
            SELECT id, quantity FROM cart_items
            WHERE owner_key = ? AND product_id = ? AND selected_design = ? AND selected_finish = ? AND selected_teeth = ? AND engraving = ?
            """,
            (owner_key, payload.product_id, design, finish, teeth, engraving),
        ).fetchone()
        if existing:
            new_qty = existing["quantity"] + payload.quantity
            if new_qty > prod["stock"]:
                raise HTTPException(status_code=400, detail=f"Maximum available stock is {prod['stock']}.")
            conn.execute("UPDATE cart_items SET quantity = ? WHERE id = ?", (new_qty, existing["id"]))
        else:
            conn.execute(
                """
                INSERT INTO cart_items (owner_key, product_id, quantity, selected_design, selected_finish, selected_teeth, engraving, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (owner_key, payload.product_id, payload.quantity, design, finish, teeth, engraving, utcnow_iso()),
            )
        return _load_cart_response(conn, owner_key)


@app.patch("/api/cart/items/{item_id}")
def update_cart_item(item_id: int, payload: CartUpdatePayload, request: Request):
    owner_key = _get_cart_owner_key(request)
    if not owner_key:
        raise HTTPException(status_code=404, detail="Cart item not found.")
    with db_session() as conn:
        row = conn.execute(
            """
            SELECT ci.id, p.stock FROM cart_items ci
            JOIN products p ON p.id = ci.product_id
            WHERE ci.id = ? AND ci.owner_key = ?
            """,
            (item_id, owner_key),
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Cart item not found.")
        if payload.quantity > row["stock"]:
            raise HTTPException(status_code=400, detail=f"Only {row['stock']} unit(s) available in stock.")
        conn.execute("UPDATE cart_items SET quantity = ? WHERE id = ?", (payload.quantity, item_id))
        return _load_cart_response(conn, owner_key)


@app.delete("/api/cart/items/{item_id}")
def remove_cart_item(item_id: int, request: Request):
    owner_key = _get_cart_owner_key(request)
    if not owner_key:
        return {"items": [], "count": 0, "subtotal_cents": 0}
    with db_session() as conn:
        conn.execute("DELETE FROM cart_items WHERE id = ? AND owner_key = ?", (item_id, owner_key))
        return _load_cart_response(conn, owner_key)


@app.get("/api/wishlist")
def get_wishlist(request: Request):
    user = require_user(request)
    with db_session() as conn:
        rows = conn.execute(
            """
            SELECT p.* FROM wishlists w
            JOIN products p ON p.id = w.product_id
            WHERE w.user_id = ? AND p.is_active = 1
            ORDER BY w.created_at DESC
            """,
            (user["id"],),
        ).fetchall()
    return {"items": [serialize_product(r) for r in rows]}


@app.post("/api/wishlist/{product_id}")
def add_wishlist(product_id: int, request: Request):
    user = require_user(request)
    with db_session() as conn:
        if not conn.execute("SELECT id FROM products WHERE id = ? AND is_active = 1", (product_id,)).fetchone():
            raise HTTPException(status_code=404, detail="Product not found.")
        conn.execute(
            "INSERT OR IGNORE INTO wishlists (user_id, product_id, created_at) VALUES (?, ?, ?)",
            (user["id"], product_id, utcnow_iso()),
        )
    return {"ok": True, "product_id": product_id}


@app.delete("/api/wishlist/{product_id}")
def remove_wishlist(product_id: int, request: Request):
    user = require_user(request)
    with db_session() as conn:
        conn.execute("DELETE FROM wishlists WHERE user_id = ? AND product_id = ?", (user["id"], product_id))
    return {"ok": True, "product_id": product_id}


# ---------------------------------------------------------------------------
# Discounts, Checkout & Order Tracking
# ---------------------------------------------------------------------------

class DiscountValidatePayload(BaseModel):
    code: str
    subtotal_cents: int = Field(ge=0)


@app.post("/api/discounts/validate")
def validate_discount(payload: DiscountValidatePayload):
    with db_session() as conn:
        disc, amount, err = _evaluate_discount(conn, payload.code, payload.subtotal_cents)
    if err:
        raise HTTPException(status_code=400, detail=err)
    return {
        "valid": True,
        "code": disc["code"],
        "description": disc["description"],
        "discount_type": disc["discount_type"],
        "value": disc["value"],
        "discount_cents": amount,
    }


class CheckoutPayload(BaseModel):
    customer_name: str = Field(min_length=2, max_length=120)
    customer_email: str
    customer_phone: str = ""
    shipping_address: str = Field(min_length=4, max_length=240)
    shipping_city: str = Field(min_length=2, max_length=100)
    shipping_country: str = Field(min_length=2, max_length=100)
    shipping_postal: str = ""
    payment_method: str
    discount_code: str = ""
    notes: str = ""


def _create_stripe_checkout_session(order_number: str, items: list[dict[str, Any]], discount_cents: int, shipping_cents: int, email: str) -> dict[str, Any]:
    if not STRIPE_SECRET_KEY:
        raise HTTPException(
            status_code=501,
            detail="Online card checkout is not configured yet. Please set STRIPE_SECRET_KEY in .env, or choose Bank Transfer, Cash on Delivery, or Studio Pickup.",
        )
    # Real Stripe Checkout Sessions API call via stdlib urllib (zero extra SDK needed)
    subtotal = sum(i["unit_price_cents"] * i["quantity"] for i in items)
    total = max(0, subtotal - discount_cents + shipping_cents)
    data = {
        "mode": "payment",
        "customer_email": email,
        "success_url": f"{PUBLIC_BASE_URL}/track?order={order_number}&email={urllib.parse.quote(email)}",
        "cancel_url": f"{PUBLIC_BASE_URL}/checkout",
        "line_items[0][price_data][currency]": "usd",
        "line_items[0][price_data][product_data][name]": f"SLYR® Order {order_number}",
        "line_items[0][price_data][unit_amount]": str(total),
        "line_items[0][quantity]": "1",
        "metadata[order_number]": order_number,
    }
    encoded = urllib.parse.urlencode(data).encode("utf-8")
    req = urllib.request.Request(
        "https://api.stripe.com/v1/checkout/sessions",
        data=encoded,
        method="POST",
        headers={"Authorization": f"Bearer {STRIPE_SECRET_KEY}", "Content-Type": "application/x-www-form-urlencoded"},
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Stripe session creation failed: {exc}")


@app.post("/api/orders")
def create_order(payload: CheckoutPayload, request: Request):
    email = payload.customer_email.strip().lower()
    if not is_valid_email(email):
        raise HTTPException(status_code=400, detail="Please enter a valid email address.")
    if payload.payment_method not in ("bank_transfer", "cod", "studio_pickup", "card_stripe"):
        raise HTTPException(status_code=400, detail="Invalid payment method.")
    if payload.payment_method == "card_stripe" and not STRIPE_SECRET_KEY:
        raise HTTPException(
            status_code=501,
            detail="Card processing (Stripe) is not configured on this server. No payment was taken. Please select Bank Transfer, Cash on Delivery, or Studio Pickup.",
        )

    user = get_current_user(request)
    owner_key = _get_cart_owner_key(request)
    if not owner_key:
        raise HTTPException(status_code=400, detail="Your shopping bag is empty.")

    with db_session() as conn:
        conn.execute("BEGIN IMMEDIATE;")
        cart_rows = conn.execute(
            """
            SELECT ci.*, p.name, p.slug, p.price_cents, p.stock, p.images_json, p.is_active
            FROM cart_items ci
            JOIN products p ON p.id = ci.product_id
            WHERE ci.owner_key = ?
            """,
            (owner_key,),
        ).fetchall()
        if not cart_rows:
            raise HTTPException(status_code=400, detail="Your shopping bag is empty.")

        subtotal_cents = 0
        line_items: list[dict[str, Any]] = []
        for r in cart_rows:
            if not r["is_active"]:
                raise HTTPException(status_code=400, detail=f"{r['name']} is no longer available.")
            if r["quantity"] > r["stock"]:
                raise HTTPException(status_code=400, detail=f"Insufficient stock for {r['name']} ({r['stock']} left).")
            imgs = _safe_json_load(r["images_json"], [])
            subtotal_cents += r["price_cents"] * r["quantity"]
            line_items.append({
                "product_id": r["product_id"],
                "product_name": r["name"],
                "product_slug": r["slug"],
                "product_image": imgs[0] if imgs else "",
                "unit_price_cents": r["price_cents"],
                "quantity": r["quantity"],
                "selected_design": r["selected_design"],
                "selected_finish": r["selected_finish"],
                "selected_teeth": r["selected_teeth"],
                "engraving": r["engraving"],
            })

        disc_row, discount_cents, disc_err = _evaluate_discount(conn, payload.discount_code, subtotal_cents)
        if disc_err:
            raise HTTPException(status_code=400, detail=disc_err)

        shipping_cents = _compute_shipping_cents(subtotal_cents - discount_cents, payload.payment_method)
        total_cents = max(0, subtotal_cents - discount_cents + shipping_cents)

        payment_status = {
            "bank_transfer": "awaiting_verification",
            "cod": "pending",
            "studio_pickup": "pending",
            "card_stripe": "pending",
        }[payload.payment_method]

        order_number = generate_order_code("SLYR")
        while conn.execute("SELECT 1 FROM orders WHERE order_number = ?", (order_number,)).fetchone():
            order_number = generate_order_code("SLYR")

        stripe_session_id = ""
        stripe_url = ""
        if payload.payment_method == "card_stripe":
            stripe_res = _create_stripe_checkout_session(order_number, line_items, discount_cents, shipping_cents, email)
            stripe_session_id = stripe_res.get("id", "")
            stripe_url = stripe_res.get("url", "")

        now = utcnow_iso()
        eta = (datetime.now(timezone.utc) + timedelta(days=16)).strftime("%Y-%m-%d")

        cur = conn.execute(
            """
            INSERT INTO orders (
                order_number, user_id, customer_email, customer_name, customer_phone,
                shipping_address, shipping_city, shipping_country, shipping_postal,
                payment_method, payment_status, production_status, shipping_status,
                tracking_number, estimated_delivery, discount_code,
                subtotal_cents, discount_cents, shipping_cents, total_cents,
                stripe_session_id, notes, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'received', 'not_shipped', '', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                order_number, user["id"] if user else None, email, payload.customer_name.strip(),
                payload.customer_phone.strip(), payload.shipping_address.strip(), payload.shipping_city.strip(),
                payload.shipping_country.strip(), payload.shipping_postal.strip(),
                payload.payment_method, payment_status, eta,
                disc_row["code"] if disc_row else "",
                subtotal_cents, discount_cents, shipping_cents, total_cents,
                stripe_session_id, payload.notes.strip(), now, now,
            ),
        )
        order_id = cur.lastrowid

        for li in line_items:
            conn.execute(
                """
                INSERT INTO order_items (
                    order_id, product_id, product_name, product_slug, product_image,
                    unit_price_cents, quantity, selected_design, selected_finish, selected_teeth, engraving
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    order_id, li["product_id"], li["product_name"], li["product_slug"], li["product_image"],
                    li["unit_price_cents"], li["quantity"], li["selected_design"], li["selected_finish"],
                    li["selected_teeth"], li["engraving"],
                ),
            )
            conn.execute(
                "UPDATE products SET stock = stock - ? WHERE id = ?",
                (li["quantity"], li["product_id"]),
            )

        if disc_row:
            conn.execute("UPDATE discounts SET uses_count = uses_count + 1 WHERE id = ?", (disc_row["id"],))

        payment_note = {
            "bank_transfer": "Order reserved. Payment is awaiting manual bank transfer verification — no charge was simulated.",
            "cod": "Order reserved for Cash on Delivery. Payment is pending collection upon delivery.",
            "studio_pickup": "Order reserved for SLYR® Studio Pickup. Payment due at your fitting appointment.",
            "card_stripe": "Redirected to Stripe Checkout. Payment pending confirmation from Stripe.",
        }[payload.payment_method]

        conn.execute(
            "INSERT INTO order_events (order_id, stage, title, detail, created_at) VALUES (?, 'order', 'Order Received', ?, ?)",
            (order_id, payment_note, now),
        )
        conn.execute("DELETE FROM cart_items WHERE owner_key = ?", (owner_key,))
        order_row = conn.execute("SELECT * FROM orders WHERE id = ?", (order_id,)).fetchone()
        order_data = _fetch_order_detail(conn, order_row)

    return {"order": order_data, "stripe_checkout_url": stripe_url or None}


@app.get("/api/orders/mine")
def list_my_orders(request: Request):
    user = require_user(request)
    with db_session() as conn:
        rows = conn.execute(
            "SELECT * FROM orders WHERE user_id = ? OR LOWER(customer_email) = ? ORDER BY created_at DESC",
            (user["id"], user["email"].lower()),
        ).fetchall()
        orders = [_fetch_order_detail(conn, r) for r in rows]
    return {"orders": orders}


@app.get("/api/track")
def track_order(order_number: str = Query(..., min_length=4), email: str = Query(..., min_length=4)):
    clean_num = order_number.strip().upper()
    clean_email = email.strip().lower()
    with db_session() as conn:
        row = conn.execute(
            "SELECT * FROM orders WHERE UPPER(order_number) = ? AND LOWER(customer_email) = ?",
            (clean_num, clean_email),
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="No order found matching that order number and email.")
        order = _fetch_order_detail(conn, row)
    # Return full tracking fields without leaking unnecessary internal fields
    return {"order": order}


# ---------------------------------------------------------------------------
# Custom Grillz Order Requests (with real image upload)
# ---------------------------------------------------------------------------

@app.post("/api/_legacy_custom_estimate")
def estimate_custom(payload: dict[str, Any]):
    min_c, max_c = _estimate_custom_range_cents(
        str(payload.get("material", "925 Sterling Silver")),
        max(1, min(16, int(payload.get("teeth_count", 6)))),
        str(payload.get("arch", "Top")),
        str(payload.get("stone_option", "None")),
    )
    return {"estimated_min_cents": min_c, "estimated_max_cents": max_c}


@app.post("/api/_legacy_custom_submit")
async def submit_custom_order(
    request: Request,
    customer_name: str = Form(...),
    customer_email: str = Form(...),
    customer_phone: str = Form(""),
    material: str = Form(...),
    style: str = Form(...),
    teeth_count: int = Form(...),
    arch: str = Form(...),
    finish: str = Form(...),
    stone_option: str = Form("None"),
    impression_method: str = Form(...),
    impression_notes: str = Form(""),
    special_requests: str = Form(""),
    reference_images: list[UploadFile] = File(default=[]),
):
    email = customer_email.strip().lower()
    if not is_valid_email(email):
        raise HTTPException(status_code=400, detail="Please enter a valid email address.")
    if teeth_count < 1 or teeth_count > 16:
        raise HTTPException(status_code=400, detail="Teeth count must be between 1 and 16.")

    saved_urls: list[str] = []
    for f in reference_images[:4]:
        if f and f.filename:
            url = await save_validated_image(f, subdir="custom")
            saved_urls.append(url)

    min_c, max_c = _estimate_custom_range_cents(material, teeth_count, arch, stone_option)
    user = get_current_user(request)
    code = generate_order_code("SLYR-CST")
    now = utcnow_iso()

    with db_session() as conn:
        while conn.execute("SELECT 1 FROM custom_orders WHERE request_code = ?", (code,)).fetchone():
            code = generate_order_code("SLYR-CST")
        cur = conn.execute(
            """
            INSERT INTO custom_orders (
                request_code, user_id, customer_name, customer_email, customer_phone,
                material, style, teeth_count, arch, finish, stone_option,
                impression_method, impression_notes, special_requests, reference_images_json,
                estimated_min_cents, estimated_max_cents, status, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', ?, ?)
            """,
            (
                code, user["id"] if user else None, customer_name.strip(), email, customer_phone.strip(),
                material.strip(), style.strip(), teeth_count, arch.strip(), finish.strip(),
                stone_option.strip(), impression_method.strip(), impression_notes.strip(),
                special_requests.strip(), json.dumps(saved_urls), min_c, max_c, now, now,
            ),
        )
        row = dict(conn.execute("SELECT * FROM custom_orders WHERE id = ?", (cur.lastrowid,)).fetchone())
        row["reference_images"] = _safe_json_load(row.pop("reference_images_json", "[]"), [])
    return {"custom_order": row}


@app.get("/api/custom-orders/mine")
def my_custom_orders(request: Request):
    user = require_user(request)
    with db_session() as conn:
        rows = conn.execute(
            "SELECT * FROM custom_orders WHERE user_id = ? OR LOWER(customer_email) = ? ORDER BY created_at DESC",
            (user["id"], user["email"].lower()),
        ).fetchall()
    out = []
    for r in rows:
        d = dict(r)
        d["reference_images"] = _safe_json_load(d.pop("reference_images_json", "[]"), [])
        out.append(d)
    return {"custom_orders": out}


# ---------------------------------------------------------------------------
# Reviews, Contact & Newsletter
# ---------------------------------------------------------------------------

@app.get("/api/reviews")
def list_reviews(product_id: Optional[int] = None, verified_only: bool = False):
    clauses = ["r.is_approved = 1"]
    params: list[Any] = []
    if product_id:
        clauses.append("r.product_id = ?")
        params.append(product_id)
    if verified_only:
        clauses.append("r.verified_purchase = 1")
    with db_session() as conn:
        rows = conn.execute(
            f"""
            SELECT r.*, p.name AS product_name, p.slug AS product_slug
            FROM reviews r
            LEFT JOIN products p ON p.id = r.product_id
            WHERE {' AND '.join(clauses)}
            ORDER BY r.is_featured DESC, r.created_at DESC
            """,
            params,
        ).fetchall()
        stats = conn.execute(
            "SELECT COUNT(*) AS count, COALESCE(AVG(rating), 0) AS avg_rating, SUM(verified_purchase) AS verified_count FROM reviews WHERE is_approved = 1"
        ).fetchone()
    return {
        "reviews": [dict(r) for r in rows],
        "stats": {
            "count": stats["count"],
            "avg_rating": round(float(stats["avg_rating"]), 1),
            "verified_count": int(stats["verified_count"] or 0),
        },
    }


@app.post("/api/reviews")
async def create_review(
    request: Request,
    author_name: str = Form(...),
    location: str = Form(""),
    rating: int = Form(...),
    title: str = Form(...),
    body: str = Form(...),
    product_id: Optional[int] = Form(None),
    photo: Optional[UploadFile] = File(None),
):
    if rating < 1 or rating > 5:
        raise HTTPException(status_code=400, detail="Rating must be between 1 and 5.")
    user = get_current_user(request)
    verified = 0
    if user and product_id:
        with db_session() as conn:
            found = conn.execute(
                """
                SELECT 1 FROM orders o
                JOIN order_items oi ON oi.order_id = o.id
                WHERE (o.user_id = ? OR LOWER(o.customer_email) = ?) AND oi.product_id = ?
                LIMIT 1
                """,
                (user["id"], user["email"].lower(), product_id),
            ).fetchone()
            if found:
                verified = 1

    photo_url = ""
    if photo and photo.filename:
        photo_url = await save_validated_image(photo, subdir="reviews")

    with db_session() as conn:
        cur = conn.execute(
            """
            INSERT INTO reviews (product_id, user_id, author_name, location, rating, title, body, photo_url, verified_purchase, is_approved, is_featured, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0, ?)
            """,
            (product_id, user["id"] if user else None, author_name.strip(), location.strip(), rating, title.strip(), body.strip(), photo_url, verified, utcnow_iso()),
        )
        row = dict(conn.execute("SELECT * FROM reviews WHERE id = ?", (cur.lastrowid,)).fetchone())
    return {"review": row}


class ContactPayload(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: str
    phone: str = ""
    subject: str = Field(min_length=2, max_length=160)
    message: str = Field(min_length=6, max_length=2500)


@app.post("/api/contact")
def submit_contact(payload: ContactPayload):
    if not is_valid_email(payload.email):
        raise HTTPException(status_code=400, detail="Please enter a valid email address.")
    with db_session() as conn:
        conn.execute(
            "INSERT INTO contact_messages (name, email, phone, subject, message, status, created_at) VALUES (?, ?, ?, ?, ?, 'new', ?)",
            (payload.name.strip(), payload.email.strip().lower(), payload.phone.strip(), payload.subject.strip(), payload.message.strip(), utcnow_iso()),
        )
    return {"ok": True, "message": "Your message has been received by the SLYR® Atelier."}


class NewsletterPayload(BaseModel):
    email: str


@app.post("/api/newsletter")
def subscribe_newsletter(payload: NewsletterPayload):
    email = payload.email.strip().lower()
    if not is_valid_email(email):
        raise HTTPException(status_code=400, detail="Please enter a valid email address.")
    with db_session() as conn:
        conn.execute(
            "INSERT OR IGNORE INTO newsletter_subscribers (email, created_at) VALUES (?, ?)",
            (email, utcnow_iso()),
        )
    return {"ok": True, "message": "Welcome to the inner circle. Watch your inbox for private drops."}


# ---------------------------------------------------------------------------
# Admin API (strictly protected by role='admin')
# ---------------------------------------------------------------------------

@app.get("/api/admin/analytics")
def admin_analytics(request: Request):
    require_admin(request)
    with db_session() as conn:
        summary = conn.execute(
            """
            SELECT
                COUNT(*) AS total_orders,
                COALESCE(SUM(total_cents), 0) AS gross_revenue_cents,
                COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN total_cents ELSE 0 END), 0) AS paid_revenue_cents,
                COALESCE(SUM(CASE WHEN payment_status IN ('pending', 'awaiting_verification') THEN total_cents ELSE 0 END), 0) AS pending_revenue_cents,
                COALESCE(AVG(total_cents), 0) AS avg_order_cents
            FROM orders
            """
        ).fetchone()
        customers_count = conn.execute("SELECT COUNT(*) FROM users WHERE role = 'customer'").fetchone()[0]
        custom_new = conn.execute("SELECT COUNT(*) FROM custom_orders WHERE status IN ('new', 'reviewing')").fetchone()[0]
        custom_total = conn.execute("SELECT COUNT(*) FROM custom_orders").fetchone()[0]
        subscribers_count = conn.execute("SELECT COUNT(*) FROM newsletter_subscribers").fetchone()[0]
        low_stock = [dict(r) for r in conn.execute("SELECT id, name, sku, stock, price_cents FROM products WHERE stock <= 6 ORDER BY stock ASC LIMIT 8").fetchall()]
        top_products = [
            dict(r)
            for r in conn.execute(
                """
                SELECT product_name, SUM(quantity) AS units, SUM(unit_price_cents * quantity) AS revenue_cents
                FROM order_items
                GROUP BY product_name
                ORDER BY revenue_cents DESC
                LIMIT 6
                """
            ).fetchall()
        ]
        by_production = [
            dict(r)
            for r in conn.execute("SELECT production_status AS status, COUNT(*) AS count FROM orders GROUP BY production_status").fetchall()
        ]
        daily = [
            dict(r)
            for r in conn.execute(
                """
                SELECT SUBSTR(created_at, 1, 10) AS day, COUNT(*) AS orders, SUM(total_cents) AS revenue_cents
                FROM orders
                GROUP BY day
                ORDER BY day ASC
                LIMIT 30
                """
            ).fetchall()
        ]
    return {
        "summary": {
            "total_orders": summary["total_orders"],
            "gross_revenue_cents": summary["gross_revenue_cents"],
            "paid_revenue_cents": summary["paid_revenue_cents"],
            "pending_revenue_cents": summary["pending_revenue_cents"],
            "avg_order_cents": int(round(summary["avg_order_cents"])),
            "customers_count": customers_count,
            "custom_new": custom_new,
            "custom_total": custom_total,
            "subscribers_count": subscribers_count,
        },
        "low_stock": low_stock,
        "top_products": top_products,
        "by_production": by_production,
        "daily": daily,
    }


@app.get("/api/admin/products")
def admin_list_products(request: Request):
    require_admin(request)
    with db_session() as conn:
        rows = conn.execute("SELECT * FROM products ORDER BY id DESC").fetchall()
    return {"products": [serialize_product(r) for r in rows]}


class AdminProductPayload(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    collection_slug: str
    category: str
    material: str
    price_cents: int = Field(ge=0)
    compare_at_cents: Optional[int] = Field(default=None, ge=0)
    stock: int = Field(ge=0)
    sku: str = Field(min_length=2, max_length=60)
    short_description: str
    description: str
    designs: list[str] = Field(default_factory=lambda: ["Signature"])
    finishes: list[str] = Field(default_factory=lambda: ["Mirror Chrome"])
    images: list[str] = Field(default_factory=lambda: ["/assets/images/prod-silver-star.jpg"])
    specs: dict[str, str] = Field(default_factory=dict)
    is_featured: bool = False
    is_best_seller: bool = False
    is_new_arrival: bool = False
    is_drop: bool = False
    is_active: bool = True


@app.post("/api/admin/products")
def admin_create_product(payload: AdminProductPayload, request: Request):
    require_admin(request)
    slug = _slugify(payload.name)
    with db_session() as conn:
        if conn.execute("SELECT 1 FROM products WHERE slug = ?", (slug,)).fetchone():
            slug = f"{slug}-{generate_order_code('P')[-5:].lower()}"
        if conn.execute("SELECT 1 FROM products WHERE sku = ?", (payload.sku.strip(),)).fetchone():
            raise HTTPException(status_code=409, detail="SKU already exists.")
        cur = conn.execute(
            """
            INSERT INTO products (
                slug, name, collection_slug, category, material,
                price_cents, compare_at_cents, stock, sku,
                short_description, description, specs_json,
                designs_json, finishes_json, images_json,
                is_featured, is_best_seller, is_new_arrival, is_drop, is_active, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                slug, payload.name.strip(), payload.collection_slug, payload.category.strip(), payload.material.strip(),
                payload.price_cents, payload.compare_at_cents, payload.stock, payload.sku.strip(),
                payload.short_description.strip(), payload.description.strip(), json.dumps(payload.specs),
                json.dumps(payload.designs), json.dumps(payload.finishes), json.dumps(payload.images),
                int(payload.is_featured), int(payload.is_best_seller), int(payload.is_new_arrival), int(payload.is_drop), int(payload.is_active),
                utcnow_iso(),
            ),
        )
        row = conn.execute("SELECT * FROM products WHERE id = ?", (cur.lastrowid,)).fetchone()
    return {"product": serialize_product(row)}


class AdminProductUpdatePayload(BaseModel):
    name: Optional[str] = None
    collection_slug: Optional[str] = None
    category: Optional[str] = None
    material: Optional[str] = None
    price_cents: Optional[int] = Field(default=None, ge=0)
    compare_at_cents: Optional[int] = Field(default=None, ge=0)
    stock: Optional[int] = Field(default=None, ge=0)
    short_description: Optional[str] = None
    description: Optional[str] = None
    designs: Optional[list[str]] = None
    finishes: Optional[list[str]] = None
    images: Optional[list[str]] = None
    is_featured: Optional[bool] = None
    is_best_seller: Optional[bool] = None
    is_new_arrival: Optional[bool] = None
    is_drop: Optional[bool] = None
    is_active: Optional[bool] = None


@app.patch("/api/admin/products/{product_id}")
def admin_update_product(product_id: int, payload: AdminProductUpdatePayload, request: Request):
    require_admin(request)
    updates: dict[str, Any] = {}
    data = payload.model_dump(exclude_unset=True)
    for k, v in data.items():
        if k in ("designs", "finishes", "images"):
            updates[f"{k}_json"] = json.dumps(v)
        elif k in ("is_featured", "is_best_seller", "is_new_arrival", "is_drop", "is_active"):
            updates[k] = int(bool(v))
        else:
            updates[k] = v
    if not updates:
        raise HTTPException(status_code=400, detail="No fields supplied.")
    cols = ", ".join(f"{k} = ?" for k in updates.keys())
    with db_session() as conn:
        if not conn.execute("SELECT 1 FROM products WHERE id = ?", (product_id,)).fetchone():
            raise HTTPException(status_code=404, detail="Product not found.")
        conn.execute(f"UPDATE products SET {cols} WHERE id = ?", (*updates.values(), product_id))
        row = conn.execute("SELECT * FROM products WHERE id = ?", (product_id,)).fetchone()
    return {"product": serialize_product(row)}


@app.delete("/api/admin/products/{product_id}")
def admin_delete_product(product_id: int, request: Request):
    require_admin(request)
    with db_session() as conn:
        conn.execute("DELETE FROM products WHERE id = ?", (product_id,))
    return {"ok": True}


@app.post("/api/admin/upload")
async def admin_upload_image(request: Request, file: UploadFile = File(...)):
    require_admin(request)
    url = await save_validated_image(file, subdir="products")
    return {"url": url}


@app.get("/api/admin/orders")
def admin_list_orders(request: Request):
    require_admin(request)
    with db_session() as conn:
        rows = conn.execute("SELECT * FROM orders ORDER BY created_at DESC").fetchall()
        orders = [_fetch_order_detail(conn, r) for r in rows]
    return {"orders": orders}


class AdminOrderUpdatePayload(BaseModel):
    payment_status: Optional[str] = None
    production_status: Optional[str] = None
    shipping_status: Optional[str] = None
    tracking_number: Optional[str] = None
    estimated_delivery: Optional[str] = None
    event_note: str = ""


@app.patch("/api/admin/orders/{order_id}")
def admin_update_order(order_id: int, payload: AdminOrderUpdatePayload, request: Request):
    require_admin(request)
    valid_pay = {"pending", "awaiting_verification", "paid", "refunded", "failed"}
    valid_prod = {"received", "impression_kit_sent", "impression_received", "wax_casting", "finishing", "quality_check", "ready"}
    valid_ship = {"not_shipped", "preparing", "in_transit", "delivered"}
    updates: dict[str, Any] = {}
    changes: list[str] = []
    if payload.payment_status is not None:
        if payload.payment_status not in valid_pay:
            raise HTTPException(status_code=400, detail="Invalid payment status.")
        updates["payment_status"] = payload.payment_status
        changes.append(f"Payment → {payload.payment_status.replace('_', ' ').title()}")
    if payload.production_status is not None:
        if payload.production_status not in valid_prod:
            raise HTTPException(status_code=400, detail="Invalid production status.")
        updates["production_status"] = payload.production_status
        changes.append(f"Production → {payload.production_status.replace('_', ' ').title()}")
    if payload.shipping_status is not None:
        if payload.shipping_status not in valid_ship:
            raise HTTPException(status_code=400, detail="Invalid shipping status.")
        updates["shipping_status"] = payload.shipping_status
        changes.append(f"Shipping → {payload.shipping_status.replace('_', ' ').title()}")
    if payload.tracking_number is not None:
        updates["tracking_number"] = payload.tracking_number.strip()
    if payload.estimated_delivery is not None:
        updates["estimated_delivery"] = payload.estimated_delivery.strip()
    now = utcnow_iso()
    updates["updated_at"] = now

    cols = ", ".join(f"{k} = ?" for k in updates.keys())
    with db_session() as conn:
        if not conn.execute("SELECT 1 FROM orders WHERE id = ?", (order_id,)).fetchone():
            raise HTTPException(status_code=404, detail="Order not found.")
        conn.execute(f"UPDATE orders SET {cols} WHERE id = ?", (*updates.values(), order_id))
        if changes or payload.event_note.strip():
            title = " • ".join(changes) if changes else "Status Update"
            conn.execute(
                "INSERT INTO order_events (order_id, stage, title, detail, created_at) VALUES (?, 'update', ?, ?, ?)",
                (order_id, title, payload.event_note.strip(), now),
            )
        row = conn.execute("SELECT * FROM orders WHERE id = ?", (order_id,)).fetchone()
        return {"order": _fetch_order_detail(conn, row)}


@app.get("/api/admin/customers")
def admin_list_customers(request: Request):
    require_admin(request)
    with db_session() as conn:
        rows = conn.execute(
            """
            SELECT u.id, u.email, u.full_name, u.phone, u.shipping_city, u.shipping_country, u.created_at,
                COUNT(o.id) AS order_count,
                COALESCE(SUM(o.total_cents), 0) AS total_spent_cents
            FROM users u
            LEFT JOIN orders o ON o.user_id = u.id OR LOWER(o.customer_email) = LOWER(u.email)
            WHERE u.role = 'customer'
            GROUP BY u.id
            ORDER BY total_spent_cents DESC, u.created_at DESC
            """
        ).fetchall()
    return {"customers": [dict(r) for r in rows]}


@app.get("/api/admin/custom-orders")
def admin_list_custom_orders(request: Request):
    require_admin(request)
    with db_session() as conn:
        rows = conn.execute("SELECT * FROM custom_orders ORDER BY created_at DESC").fetchall()
    out = []
    for r in rows:
        d = dict(r)
        d["reference_images"] = _safe_json_load(d.pop("reference_images_json", "[]"), [])
        out.append(d)
    return {"custom_orders": out}


class AdminCustomUpdatePayload(BaseModel):
    status: Optional[str] = None
    quoted_cents: Optional[int] = Field(default=None, ge=0)
    admin_notes: Optional[str] = None


@app.patch("/api/admin/custom-orders/{cid}")
def admin_update_custom_order(cid: int, payload: AdminCustomUpdatePayload, request: Request):
    require_admin(request)
    valid = {"new", "reviewing", "quoted", "approved", "in_production", "completed", "cancelled"}
    updates: dict[str, Any] = {"updated_at": utcnow_iso()}
    if payload.status is not None:
        if payload.status not in valid:
            raise HTTPException(status_code=400, detail="Invalid custom order status.")
        updates["status"] = payload.status
    if payload.quoted_cents is not None:
        updates["quoted_cents"] = payload.quoted_cents
    if payload.admin_notes is not None:
        updates["admin_notes"] = payload.admin_notes.strip()
    cols = ", ".join(f"{k} = ?" for k in updates.keys())
    with db_session() as conn:
        conn.execute(f"UPDATE custom_orders SET {cols} WHERE id = ?", (*updates.values(), cid))
        row = dict(conn.execute("SELECT * FROM custom_orders WHERE id = ?", (cid,)).fetchone())
        row["reference_images"] = _safe_json_load(row.pop("reference_images_json", "[]"), [])
    return {"custom_order": row}


@app.get("/api/admin/reviews")
def admin_list_reviews(request: Request):
    require_admin(request)
    with db_session() as conn:
        rows = conn.execute(
            """
            SELECT r.*, p.name AS product_name FROM reviews r
            LEFT JOIN products p ON p.id = r.product_id
            ORDER BY r.created_at DESC
            """
        ).fetchall()
    return {"reviews": [dict(r) for r in rows]}


@app.patch("/api/admin/reviews/{rid}")
def admin_update_review(rid: int, payload: dict[str, Any], request: Request):
    require_admin(request)
    updates: dict[str, Any] = {}
    if "is_approved" in payload:
        updates["is_approved"] = int(bool(payload["is_approved"]))
    if "is_featured" in payload:
        updates["is_featured"] = int(bool(payload["is_featured"]))
    if "verified_purchase" in payload:
        updates["verified_purchase"] = int(bool(payload["verified_purchase"]))
    if updates:
        cols = ", ".join(f"{k} = ?" for k in updates.keys())
        with db_session() as conn:
            conn.execute(f"UPDATE reviews SET {cols} WHERE id = ?", (*updates.values(), rid))
    return {"ok": True}


@app.delete("/api/admin/reviews/{rid}")
def admin_delete_review(rid: int, request: Request):
    require_admin(request)
    with db_session() as conn:
        conn.execute("DELETE FROM reviews WHERE id = ?", (rid,))
    return {"ok": True}


@app.get("/api/admin/discounts")
def admin_list_discounts(request: Request):
    require_admin(request)
    with db_session() as conn:
        rows = conn.execute("SELECT * FROM discounts ORDER BY id DESC").fetchall()
    return {"discounts": [dict(r) for r in rows]}


class AdminDiscountPayload(BaseModel):
    code: str = Field(min_length=2, max_length=40)
    description: str = ""
    discount_type: str
    value: int = Field(gt=0)
    min_subtotal_cents: int = Field(default=0, ge=0)
    max_uses: Optional[int] = Field(default=None, ge=1)
    expires_at: Optional[str] = None
    is_active: bool = True


@app.post("/api/admin/discounts")
def admin_create_discount(payload: AdminDiscountPayload, request: Request):
    require_admin(request)
    if payload.discount_type not in ("percent", "fixed"):
        raise HTTPException(status_code=400, detail="Type must be 'percent' or 'fixed'.")
    if payload.discount_type == "percent" and payload.value > 90:
        raise HTTPException(status_code=400, detail="Percentage discount cannot exceed 90%.")
    code = payload.code.strip().upper()
    with db_session() as conn:
        if conn.execute("SELECT 1 FROM discounts WHERE UPPER(code) = ?", (code,)).fetchone():
            raise HTTPException(status_code=409, detail="Discount code already exists.")
        cur = conn.execute(
            """
            INSERT INTO discounts (code, description, discount_type, value, min_subtotal_cents, max_uses, is_active, expires_at, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (code, payload.description.strip(), payload.discount_type, payload.value, payload.min_subtotal_cents, payload.max_uses, int(payload.is_active), payload.expires_at or None, utcnow_iso()),
        )
        row = dict(conn.execute("SELECT * FROM discounts WHERE id = ?", (cur.lastrowid,)).fetchone())
    return {"discount": row}


@app.patch("/api/admin/discounts/{did}")
def admin_toggle_discount(did: int, payload: dict[str, Any], request: Request):
    require_admin(request)
    if "is_active" in payload:
        with db_session() as conn:
            conn.execute("UPDATE discounts SET is_active = ? WHERE id = ?", (int(bool(payload["is_active"])), did))
    return {"ok": True}


@app.delete("/api/admin/discounts/{did}")
def admin_delete_discount(did: int, request: Request):
    require_admin(request)
    with db_session() as conn:
        conn.execute("DELETE FROM discounts WHERE id = ?", (did,))
    return {"ok": True}


@app.get("/api/admin/inquiries")
def admin_inquiries(request: Request):
    require_admin(request)
    with db_session() as conn:
        messages = [dict(r) for r in conn.execute("SELECT * FROM contact_messages ORDER BY created_at DESC").fetchall()]
        subscribers = [dict(r) for r in conn.execute("SELECT * FROM newsletter_subscribers ORDER BY created_at DESC").fetchall()]
    return {"messages": messages, "subscribers": subscribers}


@app.patch("/api/admin/inquiries/{mid}")
def admin_update_inquiry(mid: int, payload: dict[str, Any], request: Request):
    require_admin(request)
    status = str(payload.get("status", "read"))
    if status in ("new", "read", "replied"):
        with db_session() as conn:
            conn.execute("UPDATE contact_messages SET status = ? WHERE id = ?", (status, mid))
    return {"ok": True}


# ---------------------------------------------------------------------------
# Static Files & SPA Fallback
# ---------------------------------------------------------------------------

from backend.custom_api import build_custom_router
app.include_router(build_custom_router(get_current_user, require_admin))

app.mount("/uploads", StaticFiles(directory=str(UPLOADS_DIR)), name="uploads")
if (FRONTEND_DIR / "assets").exists():
    app.mount("/assets", StaticFiles(directory=str(FRONTEND_DIR / "assets")), name="assets")
if (FRONTEND_DIR / "css").exists():
    app.mount("/css", StaticFiles(directory=str(FRONTEND_DIR / "css")), name="css")
if (FRONTEND_DIR / "js").exists():
    app.mount("/js", StaticFiles(directory=str(FRONTEND_DIR / "js")), name="js")


@app.get("/{full_path:path}")
def serve_spa(full_path: str):
    if full_path.startswith("api/"):
        raise HTTPException(status_code=404, detail="API route not found.")
    candidate = (FRONTEND_DIR / full_path).resolve()
    if full_path and candidate.is_file() and str(candidate).startswith(str(FRONTEND_DIR.resolve())):
        media_type, _ = mimetypes.guess_type(str(candidate))
        return FileResponse(str(candidate), media_type=media_type)
    index_file = FRONTEND_DIR / "index.html"
    if not index_file.exists():
        return HTMLResponse("<h1>SLYR® frontend is building...</h1>", status_code=200)
    return FileResponse(str(index_file), media_type="text/html")
