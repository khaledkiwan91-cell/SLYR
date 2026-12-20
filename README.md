# SLYR® — Custom Grillz & Luxury Dental Jewelry E-Commerce

**SILVER WITH AN ATTITUDE.**  
**THE WORLD IS OURS.**

A full-stack luxury editorial e-commerce platform built with **FastAPI**, **SQLite** (WAL mode, transactional inventory & sessions), and a bespoke zero-build-step high-fashion frontend (`HTML5` / `CSS3` tokens / modular `ES6`).

## Run Locally

```powershell
# Using the project virtualenv created with uv:
.\.venv\Scripts\uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
```

Open **http://127.0.0.1:8000** in your browser.

## Seeded Accounts (Local Development)

- **Admin Portal (`/admin`):** `admin@slyr.luxury` / `SlyrAdmin!2026` (override via `.env`)
- **Demo Customer (`/account`):** `naya@example.com` / `SlyrMember!2026`
- **Sample Order Tracking (`/track`):** `SLYR-2026-NV82K` + `naya@example.com`

## Discount Codes

- `ATTITUDE10` — 10% off orders $150+
- `WORLD15` — 15% off orders $600+
- `SLYR50` — $50 off orders $300+

## Honest Payment Processing

Checkout **never fakes card charges**:
- **Bank Transfer / Wire**, **Cash on Delivery (COD)**, and **Studio Pickup** create real database orders with atomic stock decrement, server-calculated totals, discount redemption, and honest status (`awaiting_verification` / `pending`).
- **Credit / Debit Card (Stripe)** is honestly disabled until you copy `.env.example` to `.env` and add a real `STRIPE_SECRET_KEY`.

## Key Structure

- `backend/` — FastAPI REST API (`main.py`), SQLite schema (`db.py`), scrypt auth & image upload validation (`security.py`), rich catalog seed (`seed.py`)
- `frontend/` — Luxury editorial SPA (`index.html`, `css/tokens.css`, `css/styles.css`, `js/pages/*.js`, `assets/images/*.jpg`)
- `data/` — Auto-created SQLite database (`slyr.db`) and uploaded customer/admin images (`uploads/`)
