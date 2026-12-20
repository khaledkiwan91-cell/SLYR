"""SLYR® 925 Sterling Silver Custom Grillz Pricing, Quote & Vodafone Cash Deposit API."""

from __future__ import annotations

import json
from typing import Any, Optional

from fastapi import APIRouter, File, Form, HTTPException, Query, Request, UploadFile
from pydantic import BaseModel, Field

from backend.db import db_session, utcnow_iso
from backend.security import generate_order_code, is_valid_email, save_validated_image

VODAFONE_CASH_NUMBER = "01095452431"
WHATSAPP_INTL = "201095452431"

ORDER_STATUSES = [
    "custom_request_submitted",
    "awaiting_quote_review",
    "quote_approved",
    "awaiting_deposit",
    "payment_verification",
    "deposit_confirmed",
    "in_production",
    "ready_for_delivery",
    "shipped",
    "delivered",
    "remaining_balance_due",
    "fully_paid",
]

VALID_STYLES = ("Classic", "Gothic", "Fang", "Open Face", "Custom Design")
VALID_ARCHES = ("Top", "Bottom", "Top & Bottom")
VALID_FINISHES = ("Mirror Polish", "Brushed Finish", "Oxidized Finish")
VALID_STONES = ("No Stones", "Stone Accents", "Full Stone Setting")


def _load_json(raw: Any, fallback: Any) -> Any:
    if isinstance(raw, (dict, list)):
        return raw
    try:
        return json.loads(raw or "")
    except Exception:
        return fallback


def get_current_silver_rate(conn: Any) -> dict[str, Any]:
    row = conn.execute(
        "SELECT * FROM silver_market_rates ORDER BY id DESC LIMIT 1"
    ).fetchone()
    if not row:
        return {"price_per_gram_egp": 65.0, "note": "Default manual rate", "created_at": utcnow_iso(), "updated_by": "system"}
    return dict(row)


def get_pricing_settings(conn: Any) -> dict[str, Any]:
    row = conn.execute("SELECT * FROM custom_pricing_settings WHERE id = 1").fetchone()
    d = dict(row)
    return {
        "manufacturing_fee_egp": float(d["manufacturing_fee_egp"]),
        "margin_percent": float(d["margin_percent"]),
        "min_order_egp": float(d["min_order_egp"]),
        "style_weights": _load_json(d["style_weights_json"], {}),
        "style_fees": _load_json(d["style_fees_json"], {}),
        "finishing_fees": _load_json(d["finishing_fees_json"], {}),
        "stone_fees": _load_json(d["stone_fees_json"], {}),
        "remaining_balance_timing": d["remaining_balance_timing"],
        "updated_at": d["updated_at"],
    }


def calculate_silver_estimate(
    conn: Any,
    style: str,
    arch: str,
    teeth_top: int,
    teeth_bottom: int,
    finish: str,
    stone_option: str,
    thickness: str = "standard",
) -> dict[str, Any]:
    rate = get_current_silver_rate(conn)
    settings = get_pricing_settings(conn)

    if arch == "Top":
        total_teeth = max(1, min(10, int(teeth_top or 6)))
    elif arch == "Bottom":
        total_teeth = max(1, min(10, int(teeth_bottom or 6)))
    else:
        total_teeth = max(1, min(10, int(teeth_top or 6))) + max(1, min(10, int(teeth_bottom or 6)))

    base_weight = float(settings["style_weights"].get(style, 0))
    if base_weight <= 0:
        return {"can_estimate": False, "silver_rate_egp": rate["price_per_gram_egp"]}

    thickness_mult = {"slim": 0.85, "standard": 1.0, "heavy": 1.25}.get(thickness, 1.0)
    arch_complexity = 1.08 if arch == "Top & Bottom" else 1.0
    estimated_weight_g = round(base_weight * total_teeth * thickness_mult * arch_complexity, 2)

    metal_cost = round(estimated_weight_g * float(rate["price_per_gram_egp"]), 2)
    manufacturing_cost = round(float(settings["manufacturing_fee_egp"]) * (1.35 if arch == "Top & Bottom" else 1.0), 2)
    style_fee = round(float(settings["style_fees"].get(style, 0)) * (1.25 if arch == "Top & Bottom" else 1.0), 2)
    finishing_cost = round(float(settings["finishing_fees"].get(finish, 0)), 2)

    base_stone_fee = float(settings["stone_fees"].get(stone_option, 0))
    stone_cost = 0.0
    if stone_option == "Stone Accents":
        stone_cost = round(base_stone_fee * max(1, total_teeth / 2), 2)
    elif stone_option == "Full Stone Setting":
        stone_cost = round(base_stone_fee * total_teeth * 0.45, 2)

    subtotal = metal_cost + manufacturing_cost + style_fee + finishing_cost + stone_cost
    margin_amount = round(subtotal * (float(settings["margin_percent"]) / 100.0), 2)
    raw_total = subtotal + margin_amount
    estimated_total_egp = round(max(raw_total, float(settings["min_order_egp"])))

    return {
        "can_estimate": True,
        "material": "925 Sterling Silver",
        "style": style,
        "arch": arch,
        "total_teeth": total_teeth,
        "finish": finish,
        "stone_option": stone_option,
        "silver_rate_egp": float(rate["price_per_gram_egp"]),
        "silver_rate_updated_at": rate["created_at"],
        "estimated_weight_g": estimated_weight_g,
        "metal_cost_egp": round(metal_cost),
        "manufacturing_cost_egp": round(manufacturing_cost),
        "style_fee_egp": round(style_fee),
        "finishing_cost_egp": round(finishing_cost),
        "stone_cost_egp": round(stone_cost),
        "margin_egp": round(margin_amount),
        "estimated_total_egp": estimated_total_egp,
        "estimated_total_cents": estimated_total_egp * 100,
        "remaining_balance_timing": settings["remaining_balance_timing"],
    }


def serialize_custom_order(row: Any) -> dict[str, Any]:
    d = dict(row)
    d["reference_images"] = _load_json(d.pop("reference_images_json", "[]"), [])
    d["breakdown"] = _load_json(d.pop("breakdown_json", "{}"), {})
    return d


def build_custom_router(get_current_user_fn, require_admin_fn) -> APIRouter:
    router = APIRouter()

    @router.get("/api/custom-pricing")
    def public_custom_pricing():
        with db_session() as conn:
            rate = get_current_silver_rate(conn)
            settings = get_pricing_settings(conn)
        return {
            "material": "925 Sterling Silver",
            "currency": "EGP",
            "vodafone_cash_number": VODAFONE_CASH_NUMBER,
            "whatsapp_intl": WHATSAPP_INTL,
            "silver_rate_egp": float(rate["price_per_gram_egp"]),
            "silver_rate_updated_at": rate["created_at"],
            "remaining_balance_timing": settings["remaining_balance_timing"],
            "order_statuses": ORDER_STATUSES,
        }

    @router.post("/api/custom-orders/estimate")
    def custom_estimate_v2(payload: dict[str, Any]):
        style = str(payload.get("style", "Classic"))
        arch = str(payload.get("arch", "Top"))
        finish = str(payload.get("finish", "Mirror Polish"))
        stone_option = str(payload.get("stone_option", "No Stones"))
        thickness = str(payload.get("thickness", "standard"))
        teeth_top = int(payload.get("teeth_top", payload.get("teeth_count", 6)))
        teeth_bottom = int(payload.get("teeth_bottom", 6))
        with db_session() as conn:
            est = calculate_silver_estimate(
                conn, style, arch, teeth_top, teeth_bottom, finish, stone_option, thickness
            )
        return est

    @router.post("/api/custom-orders")
    async def submit_custom_order_v2(
        request: Request,
        customer_name: str = Form(...),
        customer_email: str = Form(...),
        customer_phone: str = Form(""),
        style: str = Form(...),
        arch: str = Form(...),
        teeth_top: int = Form(6),
        teeth_bottom: int = Form(6),
        finish: str = Form(...),
        stone_option: str = Form("No Stones"),
        thickness: str = Form("standard"),
        impression_notes: str = Form(""),
        special_requests: str = Form(""),
        reference_images: list[UploadFile] = File(default=[]),
    ):
        email = customer_email.strip().lower()
        if not is_valid_email(email):
            raise HTTPException(status_code=400, detail="Please enter a valid email address.")
        if style not in VALID_STYLES:
            style = "Custom Design"
        if arch not in VALID_ARCHES:
            arch = "Top"
        if finish not in VALID_FINISHES:
            finish = "Mirror Polish"
        if stone_option not in VALID_STONES:
            stone_option = "No Stones"

        saved_urls: list[str] = []
        for f in reference_images[:4]:
            if f and f.filename:
                saved_urls.append(await save_validated_image(f, subdir="custom"))

        user = get_current_user_fn(request)
        code = generate_order_code("SLYR-CST")
        now = utcnow_iso()

        with db_session() as conn:
            while conn.execute("SELECT 1 FROM custom_orders WHERE request_code = ?", (code,)).fetchone():
                code = generate_order_code("SLYR-CST")
            est = calculate_silver_estimate(
                conn, style, arch, teeth_top, teeth_bottom, finish, stone_option, thickness
            )
            total_teeth = est.get("total_teeth", teeth_top)
            est_cents = est.get("estimated_total_cents", 0)
            cur = conn.execute(
                """
                INSERT INTO custom_orders (
                    request_code, user_id, customer_name, customer_email, customer_phone,
                    material, style, teeth_count, arch, finish, stone_option,
                    impression_method, impression_notes, special_requests, reference_images_json,
                    estimated_min_cents, estimated_max_cents, quoted_cents, status, admin_notes,
                    estimated_weight_g, silver_rate_egp, breakdown_json,
                    deposit_required_cents, deposit_received_cents, remaining_balance_cents,
                    payment_status, order_status, remaining_balance_timing,
                    created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, '925 Sterling Silver', ?, ?, ?, ?, ?, 'Measurement & Fitting — To Be Confirmed', ?, ?, ?, ?, ?, NULL, 'new', '', ?, ?, ?, 0, 0, 0, 'awaiting_quote', 'custom_request_submitted', ?, ?, ?)
                """,
                (
                    code, user["id"] if user else None, customer_name.strip(), email, customer_phone.strip(),
                    style, total_teeth, arch, finish, stone_option,
                    impression_notes.strip(), special_requests.strip(), json.dumps(saved_urls),
                    est_cents, est_cents,
                    est.get("estimated_weight_g", 0), est.get("silver_rate_egp", 0), json.dumps(est),
                    est.get("remaining_balance_timing", "Due upon completion before delivery handover."),
                    now, now,
                ),
            )
            row = conn.execute("SELECT * FROM custom_orders WHERE id = ?", (cur.lastrowid,)).fetchone()
            return {"custom_order": serialize_custom_order(row)}

    @router.get("/api/custom-orders/lookup")
    def lookup_custom_order(code: str = Query(...), email: str = Query(...)):
        clean_code = code.strip().upper()
        clean_email = email.strip().lower()
        with db_session() as conn:
            row = conn.execute(
                "SELECT * FROM custom_orders WHERE UPPER(request_code) = ? AND LOWER(customer_email) = ?",
                (clean_code, clean_email),
            ).fetchone()
            if not row:
                raise HTTPException(status_code=404, detail="No custom request found matching that Request ID and email.")
            return {
                "custom_order": serialize_custom_order(row),
                "vodafone_cash_number": VODAFONE_CASH_NUMBER,
                "whatsapp_intl": WHATSAPP_INTL,
            }

    @router.post("/api/custom-orders/{request_code}/confirm-whatsapp")
    def mark_whatsapp_confirmation(request_code: str, payload: dict[str, Any]):
        clean_email = str(payload.get("email", "")).strip().lower()
        now = utcnow_iso()
        with db_session() as conn:
            row = conn.execute(
                "SELECT * FROM custom_orders WHERE UPPER(request_code) = ? AND LOWER(customer_email) = ?",
                (request_code.strip().upper(), clean_email),
            ).fetchone()
            if not row:
                raise HTTPException(status_code=404, detail="Custom order not found.")
            if not row["quoted_cents"] or row["quoted_cents"] <= 0:
                raise HTTPException(status_code=400, detail="This request does not have an approved final quote yet.")
            # NEVER auto-mark as paid — move strictly to manual payment_verification
            conn.execute(
                """
                UPDATE custom_orders
                SET payment_status = 'payment_verification',
                    order_status = 'payment_verification',
                    whatsapp_clicked_at = ?,
                    updated_at = ?
                WHERE id = ?
                """,
                (now, now, row["id"]),
            )
            updated = conn.execute("SELECT * FROM custom_orders WHERE id = ?", (row["id"],)).fetchone()
            return {"custom_order": serialize_custom_order(updated)}

    # --- Admin: Silver Market Rates ---
    @router.get("/api/admin/silver-rates")
    def admin_get_silver_rates(request: Request):
        require_admin_fn(request)
        with db_session() as conn:
            rows = [dict(r) for r in conn.execute("SELECT * FROM silver_market_rates ORDER BY id DESC LIMIT 50").fetchall()]
        return {"current": rows[0] if rows else None, "history": rows}

    class SilverRatePayload(BaseModel):
        price_per_gram_egp: float = Field(gt=0)
        note: str = ""

    @router.post("/api/admin/silver-rates")
    def admin_add_silver_rate(payload: SilverRatePayload, request: Request):
        admin = require_admin_fn(request)
        now = utcnow_iso()
        with db_session() as conn:
            conn.execute(
                "INSERT INTO silver_market_rates (price_per_gram_egp, note, updated_by, created_at) VALUES (?, ?, ?, ?)",
                (round(payload.price_per_gram_egp, 2), payload.note.strip() or "Manual rate update", admin["email"], now),
            )
            rows = [dict(r) for r in conn.execute("SELECT * FROM silver_market_rates ORDER BY id DESC LIMIT 50").fetchall()]
        return {"current": rows[0], "history": rows}

    # --- Admin: Custom Pricing Settings ---
    @router.get("/api/admin/pricing-settings")
    def admin_get_pricing_settings(request: Request):
        require_admin_fn(request)
        with db_session() as conn:
            return {"settings": get_pricing_settings(conn)}

    @router.put("/api/admin/pricing-settings")
    def admin_update_pricing_settings(payload: dict[str, Any], request: Request):
        require_admin_fn(request)
        now = utcnow_iso()
        with db_session() as conn:
            cur = get_pricing_settings(conn)
            mfg = float(payload.get("manufacturing_fee_egp", cur["manufacturing_fee_egp"]))
            margin = float(payload.get("margin_percent", cur["margin_percent"]))
            min_ord = float(payload.get("min_order_egp", cur["min_order_egp"]))
            sw = payload.get("style_weights", cur["style_weights"])
            sf = payload.get("style_fees", cur["style_fees"])
            ff = payload.get("finishing_fees", cur["finishing_fees"])
            stf = payload.get("stone_fees", cur["stone_fees"])
            timing = str(payload.get("remaining_balance_timing", cur["remaining_balance_timing"])).strip()
            conn.execute(
                """
                UPDATE custom_pricing_settings
                SET manufacturing_fee_egp = ?, margin_percent = ?, min_order_egp = ?,
                    style_weights_json = ?, style_fees_json = ?, finishing_fees_json = ?,
                    stone_fees_json = ?, remaining_balance_timing = ?, updated_at = ?
                WHERE id = 1
                """,
                (mfg, margin, min_ord, json.dumps(sw), json.dumps(sf), json.dumps(ff), json.dumps(stf), timing, now),
            )
            return {"settings": get_pricing_settings(conn)}

    # --- Admin: Full Quote Review, 50% Deposit & Payment Verification ---
    @router.patch("/api/admin/custom-orders/{cid}/review")
    def admin_review_custom_order(cid: int, payload: dict[str, Any], request: Request):
        require_admin_fn(request)
        now = utcnow_iso()
        with db_session() as conn:
            row = conn.execute("SELECT * FROM custom_orders WHERE id = ?", (cid,)).fetchone()
            if not row:
                raise HTTPException(status_code=404, detail="Custom order not found.")

            quoted_cents = row["quoted_cents"]
            deposit_req = row["deposit_required_cents"]
            deposit_rec = row["deposit_received_cents"]
            remaining = row["remaining_balance_cents"]
            pay_status = row["payment_status"]
            order_status = row["order_status"]
            legacy_status = row["status"]
            weight_g = row["estimated_weight_g"]
            admin_notes = row["admin_notes"]
            pay_ref = row["payment_reference"]
            pay_note = row["payment_note"]
            pay_verified_at = row["payment_verified_at"]
            timing = row["remaining_balance_timing"]

            if "estimated_weight_g" in payload and payload["estimated_weight_g"] is not None:
                weight_g = float(payload["estimated_weight_g"])
            if "admin_notes" in payload and payload["admin_notes"] is not None:
                admin_notes = str(payload["admin_notes"]).strip()
            if "payment_reference" in payload and payload["payment_reference"] is not None:
                pay_ref = str(payload["payment_reference"]).strip()
            if "payment_note" in payload and payload["payment_note"] is not None:
                pay_note = str(payload["payment_note"]).strip()
            if "remaining_balance_timing" in payload and payload["remaining_balance_timing"] is not None:
                timing = str(payload["remaining_balance_timing"]).strip()

            # Approve / update final quote -> ALWAYS calculate 50% deposit from FINAL APPROVED PRICE
            if "quoted_egp" in payload and payload["quoted_egp"] not in (None, ""):
                quoted_cents = int(round(float(payload["quoted_egp"]) * 100))
                deposit_req = int(round(quoted_cents * 0.5))
                remaining = max(0, quoted_cents - int(deposit_rec or 0))
                if pay_status == "awaiting_quote":
                    pay_status = "awaiting_deposit"
                if order_status in ("custom_request_submitted", "awaiting_quote_review"):
                    order_status = "quote_approved"
                legacy_status = "quoted"

            action = str(payload.get("action", "")).strip()
            if action == "approve_deposit":
                if not quoted_cents or quoted_cents <= 0:
                    raise HTTPException(status_code=400, detail="Set a final approved price before approving deposit.")
                deposit_rec = deposit_req
                remaining = max(0, quoted_cents - deposit_rec)
                pay_status = "deposit_confirmed"
                order_status = "deposit_confirmed"
                legacy_status = "approved"
                pay_verified_at = now
            elif action == "reject_deposit":
                pay_status = "awaiting_deposit"
                order_status = "awaiting_deposit"
                legacy_status = "quoted"
            elif action == "mark_fully_paid":
                if not quoted_cents or quoted_cents <= 0:
                    raise HTTPException(status_code=400, detail="No approved price on this order.")
                deposit_rec = quoted_cents
                remaining = 0
                pay_status = "fully_paid"
                order_status = "fully_paid"
                legacy_status = "completed"
                pay_verified_at = pay_verified_at or now

            if "order_status" in payload and payload["order_status"] in ORDER_STATUSES:
                req_status = payload["order_status"]
                if req_status == "in_production" and pay_status not in ("deposit_confirmed", "fully_paid"):
                    raise HTTPException(status_code=400, detail="Production cannot start before the 50% deposit is manually verified and approved.")
                order_status = req_status

            conn.execute(
                """
                UPDATE custom_orders
                SET quoted_cents = ?, estimated_weight_g = ?,
                    deposit_required_cents = ?, deposit_received_cents = ?, remaining_balance_cents = ?,
                    payment_status = ?, order_status = ?, status = ?,
                    admin_notes = ?, payment_reference = ?, payment_note = ?,
                    payment_verified_at = ?, remaining_balance_timing = ?, updated_at = ?
                WHERE id = ?
                """,
                (
                    quoted_cents, weight_g,
                    deposit_req, deposit_rec, remaining,
                    pay_status, order_status, legacy_status,
                    admin_notes, pay_ref, pay_note,
                    pay_verified_at, timing, now, cid,
                ),
            )
            updated = conn.execute("SELECT * FROM custom_orders WHERE id = ?", (cid,)).fetchone()
            return {"custom_order": serialize_custom_order(updated)}

    return router
