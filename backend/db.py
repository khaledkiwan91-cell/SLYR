from __future__ import annotations

import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from typing import Iterator

from backend.config import DB_PATH


def utcnow_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(str(DB_PATH), check_same_thread=False, timeout=15.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    conn.execute("PRAGMA journal_mode = WAL;")
    return conn


@contextmanager
def db_session() -> Iterator[sqlite3.Connection]:
    conn = get_connection()
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    full_name TEXT NOT NULL,
    phone TEXT DEFAULT '',
    role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
    shipping_address TEXT DEFAULT '',
    shipping_city TEXT DEFAULT '',
    shipping_country TEXT DEFAULT '',
    shipping_postal TEXT DEFAULT '',
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS collections (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    subtitle TEXT DEFAULT '',
    description TEXT DEFAULT '',
    image_url TEXT DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    collection_slug TEXT NOT NULL REFERENCES collections(slug) ON DELETE RESTRICT,
    category TEXT NOT NULL,
    material TEXT NOT NULL,
    price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
    compare_at_cents INTEGER,
    stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
    sku TEXT UNIQUE NOT NULL,
    short_description TEXT NOT NULL,
    description TEXT NOT NULL,
    specs_json TEXT NOT NULL DEFAULT '{}',
    designs_json TEXT NOT NULL DEFAULT '[]',
    finishes_json TEXT NOT NULL DEFAULT '[]',
    images_json TEXT NOT NULL DEFAULT '[]',
    is_featured INTEGER NOT NULL DEFAULT 0,
    is_best_seller INTEGER NOT NULL DEFAULT 0,
    is_new_arrival INTEGER NOT NULL DEFAULT 0,
    is_drop INTEGER NOT NULL DEFAULT 0,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_products_collection ON products(collection_slug);
CREATE INDEX IF NOT EXISTS idx_products_active ON products(is_active);

CREATE TABLE IF NOT EXISTS cart_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    owner_key TEXT NOT NULL,
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    selected_design TEXT DEFAULT '',
    selected_finish TEXT DEFAULT '',
    selected_teeth TEXT DEFAULT '6 Top',
    engraving TEXT DEFAULT '',
    created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_cart_owner ON cart_items(owner_key);

CREATE TABLE IF NOT EXISTS wishlists (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL,
    PRIMARY KEY (user_id, product_id)
);

CREATE TABLE IF NOT EXISTS discounts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT UNIQUE NOT NULL,
    description TEXT DEFAULT '',
    discount_type TEXT NOT NULL CHECK (discount_type IN ('percent', 'fixed')),
    value INTEGER NOT NULL CHECK (value > 0),
    min_subtotal_cents INTEGER NOT NULL DEFAULT 0,
    max_uses INTEGER,
    uses_count INTEGER NOT NULL DEFAULT 0,
    is_active INTEGER NOT NULL DEFAULT 1,
    expires_at TEXT,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_number TEXT UNIQUE NOT NULL,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    customer_email TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT DEFAULT '',
    shipping_address TEXT NOT NULL,
    shipping_city TEXT NOT NULL,
    shipping_country TEXT NOT NULL,
    shipping_postal TEXT DEFAULT '',
    payment_method TEXT NOT NULL CHECK (payment_method IN ('bank_transfer', 'cod', 'studio_pickup', 'card_stripe')),
    payment_status TEXT NOT NULL CHECK (payment_status IN ('pending', 'awaiting_verification', 'paid', 'refunded', 'failed')),
    production_status TEXT NOT NULL CHECK (production_status IN ('received', 'impression_kit_sent', 'impression_received', 'wax_casting', 'finishing', 'quality_check', 'ready')),
    shipping_status TEXT NOT NULL CHECK (shipping_status IN ('not_shipped', 'preparing', 'in_transit', 'delivered')),
    tracking_number TEXT DEFAULT '',
    estimated_delivery TEXT DEFAULT '',
    discount_code TEXT DEFAULT '',
    subtotal_cents INTEGER NOT NULL,
    discount_cents INTEGER NOT NULL DEFAULT 0,
    shipping_cents INTEGER NOT NULL DEFAULT 0,
    total_cents INTEGER NOT NULL,
    stripe_session_id TEXT DEFAULT '',
    notes TEXT DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_orders_number ON orders(order_number);
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_email ON orders(customer_email);

CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
    product_name TEXT NOT NULL,
    product_slug TEXT DEFAULT '',
    product_image TEXT DEFAULT '',
    unit_price_cents INTEGER NOT NULL,
    quantity INTEGER NOT NULL,
    selected_design TEXT DEFAULT '',
    selected_finish TEXT DEFAULT '',
    selected_teeth TEXT DEFAULT '',
    engraving TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS order_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    stage TEXT NOT NULL,
    title TEXT NOT NULL,
    detail TEXT DEFAULT '',
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS custom_orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    request_code TEXT UNIQUE NOT NULL,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    customer_name TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    customer_phone TEXT DEFAULT '',
    material TEXT NOT NULL,
    style TEXT NOT NULL,
    teeth_count INTEGER NOT NULL,
    arch TEXT NOT NULL,
    finish TEXT NOT NULL,
    stone_option TEXT DEFAULT 'None',
    impression_method TEXT NOT NULL,
    impression_notes TEXT DEFAULT '',
    special_requests TEXT DEFAULT '',
    reference_images_json TEXT NOT NULL DEFAULT '[]',
    estimated_min_cents INTEGER NOT NULL DEFAULT 0,
    estimated_max_cents INTEGER NOT NULL DEFAULT 0,
    quoted_cents INTEGER,
    status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'reviewing', 'quoted', 'approved', 'in_production', 'completed', 'cancelled')),
    admin_notes TEXT DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    author_name TEXT NOT NULL,
    location TEXT DEFAULT '',
    rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    photo_url TEXT DEFAULT '',
    verified_purchase INTEGER NOT NULL DEFAULT 0,
    is_approved INTEGER NOT NULL DEFAULT 1,
    is_featured INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS gallery_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('custom', 'previous', 'editorial', 'customer', 'bts')),
    caption TEXT DEFAULT '',
    material_tag TEXT DEFAULT '',
    image_url TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS faq_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category TEXT NOT NULL,
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS contact_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT DEFAULT '',
    subject TEXT NOT NULL,
    message TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'read', 'replied')),
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    created_at TEXT NOT NULL
);
"""


def init_db() -> None:
    with db_session() as conn:
        conn.executescript(SCHEMA_SQL)
        cols = {r["name"] for r in conn.execute("PRAGMA table_info(products)").fetchall()}
        if "is_drop" not in cols:
            conn.execute("ALTER TABLE products ADD COLUMN is_drop INTEGER NOT NULL DEFAULT 0;")

        # Silver Market Rates history (manual updates only)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS silver_market_rates (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                price_per_gram_egp REAL NOT NULL,
                note TEXT DEFAULT '',
                updated_by TEXT DEFAULT 'admin',
                created_at TEXT NOT NULL
            )
        """)
        if conn.execute("SELECT COUNT(*) FROM silver_market_rates").fetchone()[0] == 0:
            conn.execute(
                "INSERT INTO silver_market_rates (price_per_gram_egp, note, updated_by, created_at) VALUES (?, ?, ?, ?)",
                (65.0, "Initial manually entered 925 sterling silver rate — update in Admin → Silver Market Rates.", "system", utcnow_iso()),
            )

        # Editable Custom Pricing Settings (single row id=1)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS custom_pricing_settings (
                id INTEGER PRIMARY KEY CHECK (id = 1),
                manufacturing_fee_egp REAL NOT NULL DEFAULT 280,
                margin_percent REAL NOT NULL DEFAULT 22,
                min_order_egp REAL NOT NULL DEFAULT 950,
                style_weights_json TEXT NOT NULL,
                style_fees_json TEXT NOT NULL,
                finishing_fees_json TEXT NOT NULL,
                stone_fees_json TEXT NOT NULL,
                remaining_balance_timing TEXT NOT NULL DEFAULT 'Due upon completion before delivery handover.',
                updated_at TEXT NOT NULL
            )
        """)
        if conn.execute("SELECT COUNT(*) FROM custom_pricing_settings").fetchone()[0] == 0:
            import json as _json
            conn.execute(
                """
                INSERT INTO custom_pricing_settings (
                    id, manufacturing_fee_egp, margin_percent, min_order_egp,
                    style_weights_json, style_fees_json, finishing_fees_json, stone_fees_json,
                    remaining_balance_timing, updated_at
                ) VALUES (1, 280, 22, 950, ?, ?, ?, ?, ?, ?)
                """,
                (
                    _json.dumps({"Classic": 0.9, "Gothic": 1.15, "Fang": 1.05, "Open Face": 0.65, "Custom Design": 1.2}),
                    _json.dumps({"Classic": 120, "Gothic": 260, "Fang": 200, "Open Face": 180, "Custom Design": 320}),
                    _json.dumps({"Mirror Polish": 80, "Brushed Finish": 100, "Oxidized Finish": 140}),
                    _json.dumps({"No Stones": 0, "Stone Accents": 260, "Full Stone Setting": 650}),
                    "Due upon completion before delivery handover.",
                    utcnow_iso(),
                ),
            )

        # Non-destructively extend custom_orders table with quote, deposit & verification columns
        co_cols = {r["name"] for r in conn.execute("PRAGMA table_info(custom_orders)").fetchall()}
        add_cols = [
            ("estimated_weight_g", "REAL DEFAULT 0"),
            ("silver_rate_egp", "REAL DEFAULT 0"),
            ("breakdown_json", "TEXT DEFAULT '{}'"),
            ("deposit_required_cents", "INTEGER DEFAULT 0"),
            ("deposit_received_cents", "INTEGER DEFAULT 0"),
            ("remaining_balance_cents", "INTEGER DEFAULT 0"),
            ("payment_status", "TEXT DEFAULT 'awaiting_quote'"),
            ("order_status", "TEXT DEFAULT 'custom_request_submitted'"),
            ("whatsapp_clicked_at", "TEXT DEFAULT ''"),
            ("payment_verified_at", "TEXT DEFAULT ''"),
            ("payment_reference", "TEXT DEFAULT ''"),
            ("payment_note", "TEXT DEFAULT ''"),
            ("remaining_balance_timing", "TEXT DEFAULT 'Due upon completion before delivery handover.'"),
        ]
        for col_name, col_def in add_cols:
            if col_name not in co_cols:
                conn.execute(f"ALTER TABLE custom_orders ADD COLUMN {col_name} {col_def};")
