from __future__ import annotations

import json
from datetime import datetime, timedelta, timezone

from backend.config import ADMIN_EMAIL, ADMIN_PASSWORD
from backend.db import db_session, utcnow_iso
from backend.security import hash_password


def _days_ago_iso(days: int) -> str:
    return (datetime.now(timezone.utc) - timedelta(days=days)).replace(microsecond=0).isoformat()


def _days_ahead_date(days: int) -> str:
    return (datetime.now(timezone.utc) + timedelta(days=days)).strftime("%Y-%m-%d")


def seed_database() -> None:
    with db_session() as conn:
        # Always ensure admin exists
        existing_admin = conn.execute("SELECT id FROM users WHERE email = ?", (ADMIN_EMAIL,)).fetchone()
        if not existing_admin:
            conn.execute(
                """
                INSERT INTO users (email, password_hash, full_name, phone, role, shipping_city, shipping_country, created_at)
                VALUES (?, ?, ?, ?, 'admin', 'New York', 'United States', ?)
                """,
                (ADMIN_EMAIL, hash_password(ADMIN_PASSWORD), "SLYR Atelier Director", "+1 212 555 0199", utcnow_iso()),
            )

        # Skip catalog seed if already populated
        if conn.execute("SELECT COUNT(*) FROM products").fetchone()[0] > 0:
            return

        now = utcnow_iso()

        # Demo customer account (clearly documented in README)
        cur = conn.execute(
            """
            INSERT INTO users (email, password_hash, full_name, phone, role, shipping_address, shipping_city, shipping_country, shipping_postal, created_at)
            VALUES (?, ?, ?, ?, 'customer', ?, ?, ?, ?, ?)
            """,
            (
                "naya@example.com",
                hash_password("SlyrMember!2026"),
                "Naya Laurent",
                "+1 310 555 0148",
                "412 Mercer St, Apt 6B",
                "New York",
                "United States",
                "10012",
                _days_ago_iso(24),
            ),
        )
        demo_user_id = cur.lastrowid

        # Collections
        collections = [
            (
                "silver",
                "Silver Grillz",
                "925 Sterling & Liquid Chrome",
                "Mirror-polished .925 sterling silver sculpted into fangs, open-face frames, and gothic star relief.",
                "/assets/images/prod-silver-star.jpg",
                1,
            ),
            (
                "gold",
                "Gold Grillz",
                "14K & 18K Solid Yellow Gold",
                "Warm architectural gold with knife-edge satin brushing, deep diamond cuts, and heirloom weight.",
                "/assets/images/prod-gold-bar.jpg",
                2,
            ),
            (
                "diamond",
                "Diamond Grillz",
                "VVS1 Pavé & Flush Settings",
                "Hand-set natural and lab-grown VVS diamonds engineered for low-profile comfort and relentless fire.",
                "/assets/images/prod-diamond-pave.jpg",
                3,
            ),
            (
                "custom",
                "Custom Grillz",
                "Bespoke 1-of-1 Commissions",
                "Cast directly from your dental impression. Gothic calligraphy, piercing cutouts, fangs, and mixed metals.",
                "/assets/images/custom-craft.jpg",
                4,
            ),
        ]
        conn.executemany(
            """
            INSERT INTO collections (slug, name, subtitle, description, image_url, sort_order)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            collections,
        )

        # Products (12 signature pieces)
        products = [
            {
                "slug": "nocturne-star-chrome-6",
                "name": "Nocturne Star Chrome — 6 Top",
                "collection_slug": "silver",
                "category": "Silver Grillz",
                "material": "925 Sterling Silver (Rhodium Mirror Finish)",
                "price_cents": 39000,
                "compare_at_cents": 46000,
                "stock": 14,
                "sku": "SLYR-AG-001",
                "short_description": "Our signature campaign piece. Hand-engraved gothic eight-point stars across mirror-chrome sterling silver.",
                "description": "Seen in the SLYR® Campaign 01 hero shoot. Individually lost-wax cast in .925 nickel-free sterling silver and double-plated with platinum-grade rhodium for a razor-sharp liquid chrome mirror. Eight-point star motifs are hand-graved and oxidized slightly at the core so every glint hits with depth.",
                "specs": {"Purity": ".925 Sterling Silver", "Plating": "Rhodium Liquid Chrome", "Coverage": "6 Top Teeth (Custom Fit)", "Weight": "~11.4 g", "Origin": "Hand-cast in Studio"},
                "designs": ["Solid Star Relief", "Open-Face Star", "Fang Accent Ends"],
                "finishes": ["Mirror Chrome", "Brushed Satin", "Oxidized Gothic"],
                "images": ["/assets/images/prod-silver-star.jpg", "/assets/images/hero-1.jpg", "/assets/images/prod-silver-open.jpg"],
                "is_featured": 1, "is_best_seller": 1, "is_new_arrival": 1,
            },
            {
                "slug": "eclipse-fang-pair",
                "name": "Eclipse Canine Fangs — Silver Pair",
                "collection_slug": "silver",
                "category": "Silver Grillz",
                "material": "925 Sterling Silver",
                "price_cents": 24000,
                "compare_at_cents": None,
                "stock": 22,
                "sku": "SLYR-AG-002",
                "short_description": "Razor-tapered twin canine caps sculpted to lengthen naturally along your smile line.",
                "description": "Minimalist menace. Crafted to snap securely over your upper canines with feathered gumline margins for seamless speech and effortless wear. Available in razor sharp or subtle editorial taper.",
                "specs": {"Purity": ".925 Sterling Silver", "Thickness": "0.65 mm Precision Wall", "Coverage": "2 Canine Caps", "Fit": "Precision Impression Cast", "Hypoallergenic": "Yes, Nickel-Free"},
                "designs": ["Sharp Fang", "Subtle Fang", "Cross-Engraved Fang"],
                "finishes": ["Mirror Chrome", "Antiqued Silver"],
                "images": ["/assets/images/prod-silver-fang.jpg", "/assets/images/prod-silver-star.jpg"],
                "is_featured": 1, "is_best_seller": 1, "is_new_arrival": 0,
            },
            {
                "slug": "phantom-open-face-8",
                "name": "Phantom Open-Face Frame — 8 Top",
                "collection_slug": "silver",
                "category": "Silver Grillz",
                "material": "925 Sterling Silver",
                "price_cents": 44000,
                "compare_at_cents": 51000,
                "stock": 9,
                "sku": "SLYR-AG-003",
                "short_description": "Architectural chrome window frames outlining your natural enamel in liquid silver.",
                "description": "For purists who want maximum attitude with whisper-thin precision. The Phantom Open-Face series traces every contour of the front eight teeth with chamfered chrome bezels that catch strobe and candlelight alike.",
                "specs": {"Purity": ".925 Sterling Silver", "Frame Width": "1.2 mm Bezel", "Coverage": "8 Top Teeth", "Weight": "~7.8 g", "Care": "Microfiber & Ionic Cloth Included"},
                "designs": ["Full 8-Tooth Window", "Alternating Solid / Open", "Deep Cut Line"],
                "finishes": ["Mirror Chrome", "Satin Hairline"],
                "images": ["/assets/images/prod-silver-open.jpg", "/assets/images/hero-3.jpg"],
                "is_featured": 1, "is_best_seller": 0, "is_new_arrival": 1,
            },
            {
                "slug": "velvet-dagger-bottom-6",
                "name": "Velvet Dagger — 6 Bottom Silver",
                "collection_slug": "silver",
                "category": "Silver Grillz",
                "material": "925 Sterling Silver",
                "price_cents": 34000,
                "compare_at_cents": None,
                "stock": 12,
                "sku": "SLYR-AG-004",
                "short_description": "Deep-cut vertical drip striations sculpted across a low-profile bottom six set.",
                "description": "Engineered specifically for the lower arch with ultra-smooth inner curves so you forget you're wearing armor until you speak. Deep hand-carved dagger flutes pull burgundy and silver reflections into every ridge.",
                "specs": {"Purity": ".925 Sterling Silver", "Coverage": "6 Bottom Teeth", "Texture": "Hand-Cut Dagger Flutes", "Weight": "~9.2 g"},
                "designs": ["Dagger Flutes", "Smooth Mirror", "Perm-Cut Deep Lines"],
                "finishes": ["Mirror Chrome", "Oxidized Relief"],
                "images": ["/assets/images/prod-silver-drip.jpg", "/assets/images/prod-silver-star.jpg"],
                "is_featured": 0, "is_best_seller": 1, "is_new_arrival": 0,
            },
            {
                "slug": "sovereign-18k-mirror-6",
                "name": "Sovereign 18K Mirror — 6 Top",
                "collection_slug": "gold",
                "category": "Gold Grillz",
                "material": "18K Solid Yellow Gold",
                "price_cents": 148000,
                "compare_at_cents": None,
                "stock": 6,
                "sku": "SLYR-AU-001",
                "short_description": "Unapologetic heirloom weight in solid 18K yellow gold with deep-cut separation lines.",
                "description": "Cast from ethically refined 18K solid yellow gold — never plated, never hollow. Each tooth is individually sculpted and mirror-lapped on leather wheels for that unmistakable liquid-gold sheen associated with royalty and downtown icons.",
                "specs": {"Purity": "18K Solid Yellow Gold (750)", "Coverage": "6 Top Teeth", "Weight": "~14.6 g", "Hallmark": "Stamped 750 + SLYR®"},
                "designs": ["Classic Deep-Cut", "Straight Bar", "Fang Pair Ends"],
                "finishes": ["High Mirror Polish", "Brushed Velvet Satin", "Diamond Dust"],
                "images": ["/assets/images/prod-gold-bar.jpg", "/assets/images/hero-2.jpg"],
                "is_featured": 1, "is_best_seller": 1, "is_new_arrival": 0,
            },
            {
                "slug": "baroque-gold-open-4",
                "name": "Baroque Frame 14K — 4 Top",
                "collection_slug": "gold",
                "category": "Gold Grillz",
                "material": "14K Solid Yellow Gold",
                "price_cents": 89000,
                "compare_at_cents": 99000,
                "stock": 8,
                "sku": "SLYR-AU-002",
                "short_description": "Four-tooth sculptural gold outlines with micro-beaded Florentine edge texture.",
                "description": "Old-world Venetian engraving meets hip-hop minimalism. Hand-beaded 14K yellow gold frames wrap around the front four teeth for a refined statement that transitions from studio sessions to black-tie galas.",
                "specs": {"Purity": "14K Solid Yellow Gold (585)", "Coverage": "4 Top Teeth", "Edge Work": "Hand Milgrain Beading", "Weight": "~6.4 g"},
                "designs": ["Open Frame", "Half-Solid Drop", "Star Corner Accent"],
                "finishes": ["Mirror Gold", "Florentine Satin"],
                "images": ["/assets/images/prod-gold-open.jpg", "/assets/images/prod-gold-bar.jpg"],
                "is_featured": 0, "is_best_seller": 0, "is_new_arrival": 1,
            },
            {
                "slug": "crimson-signet-fang-gold",
                "name": "Crimson Signet Fang — 18K Set",
                "collection_slug": "gold",
                "category": "Gold Grillz",
                "material": "18K Solid Gold & Lab Ruby",
                "price_cents": 112000,
                "compare_at_cents": None,
                "stock": 4,
                "sku": "SLYR-AU-003",
                "short_description": "Twin solid 18K gold fangs flush-set with deep burgundy pigeon-blood rubies.",
                "description": "Pure SLYR® DNA. Two hand-carved 18K yellow gold canine fangs anchored with 2mm deep-burgundy lab rubies in low-profile gypsy settings. Subtle in shadow, lethal in flash photography.",
                "specs": {"Purity": "18K Solid Gold", "Stones": "2 × 2mm Deep Burgundy Lab Rubies", "Coverage": "2 Canine Caps", "Setting": "Flush Gypsy Set"},
                "designs": ["Flush Ruby Fang", "Starburst Ruby Fang", "No-Stone Classic"],
                "finishes": ["Mirror Polish", "Antiqued Gold"],
                "images": ["/assets/images/prod-gold-ruby.jpg", "/assets/images/hero-2.jpg"],
                "is_featured": 1, "is_best_seller": 0, "is_new_arrival": 1,
            },
            {
                "slug": "astral-vvs-iced-8",
                "name": "Astral VVS1 Iced — 8 Top",
                "collection_slug": "diamond",
                "category": "Diamond Grillz",
                "material": "18K White Gold + VVS1 Diamonds",
                "price_cents": 320000,
                "compare_at_cents": 365000,
                "stock": 3,
                "sku": "SLYR-DM-001",
                "short_description": "Over 3.4 carats of micro-pavé VVS1 diamonds locked into hand-sculpted white gold.",
                "description": "Engineered under 40× magnification for zero-snag perfection. Honeycomb micro-pavé seats over 210 matched VVS1 colorless diamonds seamlessly edge-to-edge across eight upper teeth. Delivered in a numbered burgundy velvet vault box with gemologist dossier.",
                "specs": {"Metal": "18K Solid White Gold", "Stones": "3.42 ct VVS1 / D-E Color Diamonds", "Setting": "Honeycomb Micro-Pavé", "Coverage": "8 Top Teeth", "Certificate": "IGI / Studio Dossier Included"},
                "designs": ["Full Honeycomb Pavé", "Star Void Cutout", "Iced Fang Ends"],
                "finishes": ["Mirror Rhodium", "Black Rhodium Prongs"],
                "images": ["/assets/images/prod-diamond-pave.jpg", "/assets/images/hero-3.jpg"],
                "is_featured": 1, "is_best_seller": 1, "is_new_arrival": 1,
            },
            {
                "slug": "siren-baguette-bottom-6",
                "name": "Siren Baguette Channel — 6 Bottom",
                "collection_slug": "diamond",
                "category": "Diamond Grillz",
                "material": "Platinum-Plated 925 / VVS Moissanite or Lab Diamond",
                "price_cents": 165000,
                "compare_at_cents": None,
                "stock": 5,
                "sku": "SLYR-DM-002",
                "short_description": "Step-cut baguette stones aligned like architecture across a gleaming lower six bar.",
                "description": "For flashes of icy mirror light rather than glitter. Straight-cut baguettes sit dead-flat in a precision channel framed by ultra-clean chrome walls. Available in VVS1 lab diamonds or custom-upgraded natural stones.",
                "specs": {"Metal": "14K White Gold", "Stones": "1.95 ct Step-Cut Baguettes", "Coverage": "6 Bottom Teeth", "Cut Grade": "Excellent / VVS1"},
                "designs": ["Continuous Baguette Bar", "Split Center Gap", "Mixed Round + Baguette"],
                "finishes": ["Liquid Chrome", "Brushed Platinum"],
                "images": ["/assets/images/prod-diamond-baguette.jpg", "/assets/images/prod-diamond-pave.jpg"],
                "is_featured": 0, "is_best_seller": 1, "is_new_arrival": 0,
            },
            {
                "slug": "halo-dust-scatter-4",
                "name": "Halo Starlight Scatter — 4 Top",
                "collection_slug": "diamond",
                "category": "Diamond Grillz",
                "material": "925 Sterling Silver + Flush VVS Diamonds",
                "price_cents": 78000,
                "compare_at_cents": None,
                "stock": 10,
                "sku": "SLYR-DM-003",
                "short_description": "Starburst-engraved chrome silver dotted with flush-set diamond pinpoints.",
                "description": "Understated firepower. Hand-cut star rays surround individual 1.5mm VVS diamonds recessed directly into liquid chrome sterling silver — catching light like constellations across a dark velvet sky.",
                "specs": {"Metal": "925 Sterling Silver (Rhodium)", "Stones": "0.36 ct VVS Flush Diamonds", "Coverage": "4 Top Teeth", "Profile": "Ultra-Thin Everyday Fit"},
                "designs": ["Constellation Scatter", "Center Star Only", "Cross Rays"],
                "finishes": ["Mirror Chrome", "Satin Matte"],
                "images": ["/assets/images/prod-silver-star.jpg", "/assets/images/prod-diamond-pave.jpg"],
                "is_featured": 0, "is_best_seller": 0, "is_new_arrival": 1,
            },
            {
                "slug": "atelier-bespoke-deposit",
                "name": "Atelier 1-of-1 Bespoke Commission",
                "collection_slug": "custom",
                "category": "Custom Grillz",
                "material": "Choice of 925 Silver / 14K / 18K / Platinum",
                "price_cents": 25000,
                "compare_at_cents": None,
                "stock": 50,
                "sku": "SLYR-CST-001",
                "short_description": "Design retainer & home impression kit deposit — fully credited toward your custom piece.",
                "description": "Start a completely one-of-one commission with the SLYR® master bench. Includes our luxury two-putty dental impression kit (dispatched worldwide), a 1-on-1 design consultation, 3D CAD wax preview, and full $250 credit applied directly toward your final custom build.",
                "specs": {"Includes": "Impression Kit + Return Shipping + CAD Render", "Credit": "100% Applied to Final Quote", "Lead Time": "14–21 Business Days", "Revisions": "2 Free CAD Design Revisions"},
                "designs": ["Custom Gothic Script", "Mixed Metal Split", "Pierced Drip / Cutout"],
                "finishes": ["Mirror Chrome", "Brushed Satin", "Oxidized Gothic", "Ice Pavé"],
                "images": ["/assets/images/custom-craft.jpg", "/assets/images/hero-3.jpg"],
                "is_featured": 1, "is_best_seller": 0, "is_new_arrival": 1,
            },
            {
                "slug": "obsidian-chrome-single-cap",
                "name": "Obsidian Chrome Single Cap",
                "collection_slug": "custom",
                "category": "Custom Grillz",
                "material": "925 Sterling Silver (Black Rhodium or Chrome)",
                "price_cents": 16000,
                "compare_at_cents": None,
                "stock": 30,
                "sku": "SLYR-CST-002",
                "short_description": "One precision tooth cap tailored to any position — smooth, engraved, or star-cut.",
                "description": "The gateway into SLYR®. Order a single sculpted cap for an incisor, canine, or premolar in gleaming liquid chrome or deep obsidian black rhodium. Mix multiple single caps across your smile for an asymmetrical editorial look.",
                "specs": {"Purity": ".925 Sterling Silver", "Coverage": "1 Single Tooth (Any Position)", "Lead Time": "10–14 Business Days", "Packaging": "Burgundy Microsuede Vault Pouch"},
                "designs": ["Smooth Mirror", "Engraved Star", "Open Heart Cutout", "Gothic Initial"],
                "finishes": ["Mirror Chrome", "Obsidian Black Rhodium", "Brushed Silver"],
                "images": ["/assets/images/prod-silver-fang.jpg", "/assets/images/custom-craft.jpg"],
                "is_featured": 0, "is_best_seller": 1, "is_new_arrival": 0,
            },
        ]

        product_id_map: dict[str, int] = {}
        for idx, p in enumerate(products):
            cur = conn.execute(
                """
                INSERT INTO products (
                    slug, name, collection_slug, category, material,
                    price_cents, compare_at_cents, stock, sku,
                    short_description, description, specs_json,
                    designs_json, finishes_json, images_json,
                    is_featured, is_best_seller, is_new_arrival, is_active, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
                """,
                (
                    p["slug"], p["name"], p["collection_slug"], p["category"], p["material"],
                    p["price_cents"], p["compare_at_cents"], p["stock"], p["sku"],
                    p["short_description"], p["description"], json.dumps(p["specs"]),
                    json.dumps(p["designs"]), json.dumps(p["finishes"]), json.dumps(p["images"]),
                    p["is_featured"], p["is_best_seller"], p["is_new_arrival"],
                    _days_ago_iso(30 - idx * 2),
                ),
            )
            product_id_map[p["slug"]] = cur.lastrowid

        # Discount codes
        conn.executemany(
            """
            INSERT INTO discounts (code, description, discount_type, value, min_subtotal_cents, max_uses, uses_count, is_active, expires_at, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
            """,
            [
                ("ATTITUDE10", "10% off your first SLYR® piece", "percent", 10, 15000, 500, 12, _days_ahead_date(180), now),
                ("WORLD15", "15% off orders over $600", "percent", 15, 60000, 200, 4, _days_ahead_date(120), now),
                ("SLYR50", "$50 atelier credit on any order $300+", "fixed", 5000, 30000, 100, 2, _days_ahead_date(90), now),
            ],
        )

        # Gallery / Our Work items
        gallery_items = [
            ("Campaign 01 — Nocturne Chrome", "editorial", "Gloss, shadow, and hand-engraved eight-point sterling stars.", "925 Silver", "/assets/images/hero-1.jpg", 1),
            ("Campaign 02 — Liquid Gold Era", "editorial", "18K yellow gold sculpted against velvet burgundy lighting.", "18K Gold", "/assets/images/hero-2.jpg", 2),
            ("Vault Study — Starlight Relic", "custom", "Raw wet obsidian meets flush-set VVS1 diamond chrome armor.", "VVS1 + Silver", "/assets/images/hero-3.jpg", 3),
            ("Custom Commission #044 — Star 6", "custom", "Bespoke gothic star relief cast from client 3D intraoral scan.", "925 Rhodium", "/assets/images/prod-silver-star.jpg", 4),
            ("Behind the Bench — Lost-Wax Casting", "bts", "Every tooth wall is carved to 0.6mm precision under magnification.", "Atelier Craft", "/assets/images/custom-craft.jpg", 5),
            ("Archive — Twin Eclipse Fangs", "previous", "Minimalist canine pair tapered for effortless speech.", "925 Silver", "/assets/images/prod-silver-fang.jpg", 6),
            ("Customer Look — Studio Night", "customer", "Astral VVS1 8-top shot backstage in London.", "18K White Gold", "/assets/images/lookbook-1.jpg", 7),
            ("Customer Look — Velvet Room", "customer", "Open-face chrome paired with chunky silver signet stacks.", "925 Chrome", "/assets/images/lookbook-2.jpg", 8),
            ("Archive — Sovereign 18K Set", "previous", "Deep-cut solid yellow gold bar built for permanence.", "18K Gold", "/assets/images/prod-gold-bar.jpg", 9),
            ("Behind the Bench — Diamond Setting", "bts", "Hand-paving 210 matched stones under 40× Leica optics.", "VVS1 Setting", "/assets/images/prod-diamond-pave.jpg", 10),
        ]
        conn.executemany(
            """
            INSERT INTO gallery_items (title, category, caption, material_tag, image_url, sort_order)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            gallery_items,
        )

        # Reviews (verified + editorial photos)
        reviews = [
            (product_id_map["nocturne-star-chrome-6"], demo_user_id, "Naya Laurent", "New York, NY", 5, "Literally looks like liquid mirror", "The snap fit on my top six is insane — zero slipping when I talk or shoot video. The star engravings catch burgundy club light like nothing else I own.", "/assets/images/lookbook-2.jpg", 1, 1, 1, _days_ago_iso(6)),
            (product_id_map["eclipse-fang-pair"], None, "Kairo Mercer", "London, UK", 5, "Sharpest silhouette in my collection", "Took the impression kit in 10 minutes, mailed it back, and two weeks later these fangs showed up in a velvet box that feels like a museum piece.", "/assets/images/prod-silver-fang.jpg", 1, 1, 1, _days_ago_iso(11)),
            (product_id_map["sovereign-18k-mirror-6"], None, "Darius V.", "Los Angeles, CA", 5, "Heirloom weight, zero gimmicks", "Real solid 18K gold you can feel the second you pick it up. Deep separation cuts look completely natural on camera. Already commissioned a matching bottom 6.", "/assets/images/prod-gold-bar.jpg", 1, 1, 1, _days_ago_iso(14)),
            (product_id_map["astral-vvs-iced-8"], None, "Mila K.", "Paris, FR", 5, "Blindly brilliant under flash", "Wore the Astral VVS set for fashion week. Smooth inside edge, zero snagging, and the sparkle under flash photography stopped every room I walked into.", "/assets/images/lookbook-1.jpg", 1, 1, 1, _days_ago_iso(9)),
            (product_id_map["phantom-open-face-8"], None, "Zayd H.", "Cairo, EG", 5, "Minimalist perfection", "Asked for brushed satin instead of mirror chrome and the atelier nailed it. WhatsApp updates kept me informed at every casting stage.", "", 1, 1, 0, _days_ago_iso(4)),
            (product_id_map["velvet-dagger-bottom-6"], None, "Rhea Cole", "Toronto, CA", 4, "Unreal detail, worth the wait", "Took 17 business days from impression receipt to doorstep, which was inside the estimate. The dagger flutes look sculptural up close.", "", 1, 1, 0, _days_ago_iso(19)),
        ]
        conn.executemany(
            """
            INSERT INTO reviews (product_id, user_id, author_name, location, rating, title, body, photo_url, verified_purchase, is_approved, is_featured, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            reviews,
        )

        # FAQ items covering all 8 required questions
        faqs = [
            ("Basics", "What Are Grillz?", "Grillz are custom-sculpted, removable decorative jewelry crafted to snap seamlessly over your teeth. Unlike generic one-size-fits-all caps, every SLYR® piece is lost-wax cast from a precise impression of your exact teeth in precious metals—.925 sterling silver, 14K/18K solid gold, or platinum—for comfort, clarity of speech, and zero enamel abrasion.", 1),
            ("Materials", "What Materials Do You Use?", "We work exclusively with nickel-free, hypoallergenic precious metals: .925 Sterling Silver (with optional platinum-grade rhodium or black rhodium plating), 14K and 18K Solid Yellow, White, and Rose Gold, and PT950 Platinum. Stones include natural and IGI-certified lab-grown VVS1 diamonds, rubies, and sapphires.", 2),
            ("Ordering", "How Do I Order?", "Choose a signature piece from our Shop collections or launch a 1-of-1 commission via the Custom Order builder. Once placed, we either ship our two-putty dental impression kit to your door or accept a verified 3D STL scan from your dentist. After your impression is approved, our jewelers cast, hand-finish, and ship your finished grillz in our signature burgundy vault case.", 3),
            ("Measurements", "How Do I Get My Measurements?", "You have two verified options: (1) Use the SLYR® At-Home Impression Kit—we send medical-grade putty trays with step-by-step video guidance and review photos of your mold before you ship it back; or (2) Visit any local dentist for a physical alginate mold or digital intraoral 3D scan (STL file) and upload/email it directly through your Custom Order portal.", 4),
            ("Production", "How Long Does Production Take?", "Ready-to-customize silver pieces ship within 10–14 business days after we receive and approve your dental impression. Solid gold and custom sculptural builds take 14–21 business days. Heavy micro-pavé VVS diamond sets require 21–28 business days for stone matching, setting under 40× magnification, and quality verification.", 5),
            ("Customization", "Can I Customize My Design?", "Yes—every SLYR® piece is made to order. You can customize tooth count (single cap up to 10-on-10), open-face frames, sharp fangs, gothic engravings, enamel drip lines, mixed metals, flush gemstones, and surface finish (mirror chrome, brushed velvet satin, or oxidized relief). Start your brief on our Custom Order page.", 6),
            ("Care", "How Do I Clean My Grillz?", "Rinse gently with cool water and brush softly using a clean, bristle-soft toothbrush and mild alcohol-free soap after each wear. Avoid toothpaste abrasives, bleach, boiling water, or harsh ultrasonic baths on plated/stone-set pieces. Dry fully with the included microfiber cloth and store inside your airtight SLYR® vault box. Never eat, sleep, or smoke in your grillz.", 7),
            ("Shipping", "Shipping & Returns", "We ship worldwide via insured express courier with signature confirmation and live tracking. Because every set is custom-cast exclusively to your dental anatomy, all custom-fitted grillz are final sale once casting begins. However, fit perfection is guaranteed: if a set requires adjustment upon arrival, our atelier provides a complimentary 14-day refit or polish service.", 8),
        ]
        conn.executemany(
            "INSERT INTO faq_items (category, question, answer, sort_order) VALUES (?, ?, ?, ?)",
            faqs,
        )

        # Seed 3 realistic orders for tracking & admin analytics
        sample_orders = [
            {
                "order_number": "SLYR-2026-NV82K",
                "user_id": demo_user_id,
                "email": "naya@example.com",
                "name": "Naya Laurent",
                "phone": "+1 310 555 0148",
                "addr": "412 Mercer St, Apt 6B", "city": "New York", "country": "United States", "postal": "10012",
                "pay_method": "bank_transfer", "pay_status": "paid",
                "prod_status": "finishing", "ship_status": "preparing",
                "tracking": "DHL-SLYR-8841209", "eta": _days_ahead_date(5),
                "subtotal": 39000, "discount": 3900, "shipping": 0, "total": 35100, "code": "ATTITUDE10",
                "days_ago": 8,
                "item": ("nocturne-star-chrome-6", "Nocturne Star Chrome — 6 Top", 39000, 1, "Solid Star Relief", "Mirror Chrome", "6 Top"),
                "events": [
                    ("order", "Order Placed", "Order received with code ATTITUDE10 applied.", 8),
                    ("payment", "Wire Payment Verified", "Bank transfer cleared and verified by SLYR® Atelier.", 7),
                    ("production", "Impression Received & Approved", "Upper arch mold passed laser margin check.", 5),
                    ("production", "Lost-Wax Casting Complete", "925 sterling silver cast and rhodium bath underway.", 2),
                ],
            },
            {
                "order_number": "SLYR-2026-AU91P",
                "user_id": None,
                "email": "darius@studio-la.com",
                "name": "Darius Vance",
                "phone": "+1 213 555 0192",
                "addr": "8420 Sunset Blvd", "city": "Los Angeles", "country": "United States", "postal": "90069",
                "pay_method": "bank_transfer", "pay_status": "paid",
                "prod_status": "ready", "ship_status": "delivered",
                "tracking": "FDX-992104512", "eta": _days_ago_iso(2)[:10],
                "subtotal": 148000, "discount": 0, "shipping": 0, "total": 148000, "code": "",
                "days_ago": 19,
                "item": ("sovereign-18k-mirror-6", "Sovereign 18K Mirror — 6 Top", 148000, 1, "Classic Deep-Cut", "High Mirror Polish", "6 Top"),
                "events": [
                    ("order", "Order Placed", "Solid 18K commission opened.", 19),
                    ("payment", "Wire Payment Verified", "Full payment confirmed.", 18),
                    ("production", "Quality Check Passed", "Mirror polish & hallmark 750 verified.", 6),
                    ("shipping", "Delivered", "Signed for at Los Angeles studio.", 2),
                ],
            },
            {
                "order_number": "SLYR-2026-DM44X",
                "user_id": None,
                "email": "mila.k@paris-agency.fr",
                "name": "Mila Kowalski",
                "phone": "+33 6 12 34 56 78",
                "addr": "19 Rue de Turenne", "city": "Paris", "country": "France", "postal": "75004",
                "pay_method": "cod", "pay_status": "pending",
                "prod_status": "impression_kit_sent", "ship_status": "not_shipped",
                "tracking": "DHL-KIT-449012", "eta": _days_ahead_date(18),
                "subtotal": 320000, "discount": 0, "shipping": 2500, "total": 322500, "code": "",
                "days_ago": 3,
                "item": ("astral-vvs-iced-8", "Astral VVS1 Iced — 8 Top", 320000, 1, "Full Honeycomb Pavé", "Mirror Rhodium", "8 Top"),
                "events": [
                    ("order", "Order Placed", "Order awaiting deposit/COD verification.", 3),
                    ("production", "Impression Kit Dispatched", "Two-putty impression kit sent via DHL Express.", 1),
                ],
            },
        ]

        for o in sample_orders:
            created = _days_ago_iso(o["days_ago"])
            updated = _days_ago_iso(max(1, o["days_ago"] - 4))
            cur = conn.execute(
                """
                INSERT INTO orders (
                    order_number, user_id, customer_email, customer_name, customer_phone,
                    shipping_address, shipping_city, shipping_country, shipping_postal,
                    payment_method, payment_status, production_status, shipping_status,
                    tracking_number, estimated_delivery, discount_code,
                    subtotal_cents, discount_cents, shipping_cents, total_cents,
                    created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    o["order_number"], o["user_id"], o["email"], o["name"], o["phone"],
                    o["addr"], o["city"], o["country"], o["postal"],
                    o["pay_method"], o["pay_status"], o["prod_status"], o["ship_status"],
                    o["tracking"], o["eta"], o["code"],
                    o["subtotal"], o["discount"], o["shipping"], o["total"],
                    created, updated,
                ),
            )
            oid = cur.lastrowid
            slug, pname, price, qty, design, finish, teeth = o["item"]
            conn.execute(
                """
                INSERT INTO order_items (
                    order_id, product_id, product_name, product_slug, product_image,
                    unit_price_cents, quantity, selected_design, selected_finish, selected_teeth
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    oid, product_id_map[slug], pname, slug,
                    products[0]["images"][0] if slug == "nocturne-star-chrome-6" else "/assets/images/prod-gold-bar.jpg" if slug == "sovereign-18k-mirror-6" else "/assets/images/prod-diamond-pave.jpg",
                    price, qty, design, finish, teeth,
                ),
            )
            for stage, title, detail, ev_days in o["events"]:
                conn.execute(
                    "INSERT INTO order_events (order_id, stage, title, detail, created_at) VALUES (?, ?, ?, ?, ?)",
                    (oid, stage, title, detail, _days_ago_iso(ev_days)),
                )

        # Seed 2 custom order requests
        conn.executemany(
            """
            INSERT INTO custom_orders (
                request_code, user_id, customer_name, customer_email, customer_phone,
                material, style, teeth_count, arch, finish, stone_option,
                impression_method, impression_notes, special_requests, reference_images_json,
                estimated_min_cents, estimated_max_cents, quoted_cents, status, admin_notes,
                created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', ?, ?, ?, ?, ?, ?, ?)
            """,
            [
                (
                    "SLYR-CST-7102A", demo_user_id, "Naya Laurent", "naya@example.com", "+1 310 555 0148",
                    "925 Sterling Silver", "Gothic Star & Drip", 8, "Top", "Mirror Chrome", "Lab Ruby Accents",
                    "SLYR At-Home Impression Kit", "Need kit mailed to NYC address",
                    "Engrave subtle cross star on left canine and tiny ruby flush dot on right incisor.",
                    52000, 68000, 59500, "quoted", "Sent CAD mockup preview on Dec 18.",
                    _days_ago_iso(5), _days_ago_iso(2),
                ),
                (
                    "SLYR-CST-8841B", None, "Soren Malik", "soren@example.com", "+44 7700 900123",
                    "18K Solid Yellow Gold", "Open-Face Baroque", 6, "Top & Bottom", "Brushed Satin", "None",
                    "Dentist 3D STL Scan", "Will email STL from Harley Street dental lab",
                    "Ultra-thin 0.5mm bottom frame with heavy satin top fangs.",
                    185000, 235000, None, "new", "",
                    _days_ago_iso(1), _days_ago_iso(1),
                ),
            ],
        )

        # Seed newsletter subscribers & 1 contact inquiry
        conn.executemany(
            "INSERT INTO newsletter_subscribers (email, created_at) VALUES (?, ?)",
            [
                ("naya@example.com", _days_ago_iso(20)),
                ("collector@slyr.luxury", _days_ago_iso(12)),
                ("editorial@vogue-archive.example", _days_ago_iso(4)),
            ],
        )
        conn.execute(
            """
            INSERT INTO contact_messages (name, email, phone, subject, message, status, created_at)
            VALUES (?, ?, ?, ?, ?, 'new', ?)
            """,
            (
                "Lena Haddad",
                "lena@example.com",
                "+971 50 555 0134",
                "Editorial Shoot Loan Request",
                "Hi SLYR® team, styling a luxury streetwear editorial in Dubai next month and would love to discuss pulling 2 sterling chrome sets.",
                _days_ago_iso(2),
            ),
        )
