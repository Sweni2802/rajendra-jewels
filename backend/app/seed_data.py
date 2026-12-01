import os
from sqlalchemy.orm import Session
from app.database import SessionLocal, engine, Base
from app.models import Category, CollectionEdit, Product, ProductVariant, ProductImage, CompanyInfo, AdminUser
from app.auth import hash_password
from app.config import settings

def seed_database():
    Base.metadata.create_all(bind=engine)
    db: Session = SessionLocal()

    try:
        # Check if already seeded
        if db.query(Category).first():
            print("Database already contains data. Skipping full re-seed.")
            return

        print("Seeding Rajendra Diamond Jewels database...")

        # 1. Admin User (No hardcoded credentials)
        initial_admin_email = os.getenv("ADMIN_EMAIL", "rajendra.jewels24@gmail.com").strip().lower()
        initial_admin_pwd = os.getenv("ADMIN_INITIAL_PASSWORD")
        if initial_admin_pwd:
            admin = AdminUser(
                email=initial_admin_email,
                hashed_password=hash_password(initial_admin_pwd),
                role="admin"
            )
            db.add(admin)
            print(f"Initial admin seeded for {initial_admin_email}.")
        else:
            print("ADMIN_INITIAL_PASSWORD not set. Skipping default admin seeding (configure via environment or recovery flow).")

        # 2. Company Info
        company = CompanyInfo(
            brand_name="Rajendra Diamond Jewels",
            tagline="Jewellery That Turns Moments into Memories",
            about_text="Born in Surat, the world's premier diamond hub, Rajendra Diamond Jewels represents a legacy of unyielding perfection and artisanal mastery. Every diamond is handpicked for exceptional brilliance, and every setting is handcrafted in 100% hallmarked gold to turn precious moments into eternal heirlooms.",
            mission_text="To deliver uncompromised luxury, absolute gold hallmarking integrity, and timeless diamond jewellery directly to connoisseurs worldwide.",
            heritage_text="Over three generations of diamond grading, bespoke craftsmanship, and devotion to the eternal sparkle of natural and certified lab-grown solitaires.",
            contact_phone="+91 9825541274",
            contact_whatsapp="+91 9426632055",
            contact_email="rajendra.jewels24@gmail.com",
            address="1st floor opp Devkrupa Building, mahidharpura 395003, Surat",
            social_links={
                "instagram": "https://www.instagram.com/rajendra_jewels?knvt=MTU5MzE1NGVqbnYzdw==",
                "facebook": "https://www.facebook.com/share/1FkoRuRPej/"
            }
        )
        db.add(company)
        db.commit()

        # 3. Categories (9 categories)
        categories_data = [
            {
                "name": "Rings",
                "slug": "rings",
                "description": "Exquisite solitaire, halo, and eternity rings crafted in pure 18kt, 14kt, and 9kt gold.",
                "banner_image": "https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=1200&q=80"
            },
            {
                "name": "Necklace",
                "slug": "necklace",
                "description": "Showstopping diamond necklaces and artisanal collars designed to captivate every gaze.",
                "banner_image": "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=1200&q=80"
            },
            {
                "name": "Earrings",
                "slug": "earrings",
                "description": "From daily diamond studs to dramatic chandeliers, sculpt your signature look.",
                "banner_image": "https://images.unsplash.com/photo-1630019852942-f89202989a59?auto=format&fit=crop&w=1200&q=80"
            },
            {
                "name": "Bracelets",
                "slug": "bracelets",
                "description": "Fluid diamond tennis bracelets and contemporary wristwear designed for effortless grace.",
                "banner_image": "https://images.unsplash.com/photo-1611591475152-473523dd665e?auto=format&fit=crop&w=1200&q=80"
            },
            {
                "name": "Bangles",
                "slug": "bangles",
                "description": "Heirloom bridal and contemporary diamond bangles forged in lustrous gold.",
                "banner_image": "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=1200&q=80"
            },
            {
                "name": "Nosepin",
                "slug": "nosepin",
                "description": "Subtle, gleaming diamond nosepins celebrating time-honoured Indian elegance.",
                "banner_image": "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=1200&q=80"
            },
            {
                "name": "Chain",
                "slug": "chain",
                "description": "Italian-finish diamond-cut gold chains that drape seamlessly around the neckline.",
                "banner_image": "https://images.unsplash.com/photo-1573408301185-9146fe634ad0?auto=format&fit=crop&w=1200&q=80"
            },
            {
                "name": "Mangalsutra",
                "slug": "mangalsutra",
                "description": "Sacred vows re-imagined with modern diamond motifs and auspicious black beads.",
                "banner_image": "https://images.unsplash.com/photo-1506630448388-4e683c67ddb0?auto=format&fit=crop&w=1200&q=80"
            },
            {
                "name": "Brooches",
                "slug": "brooches",
                "description": "Art-deco and royal court-inspired diamond lapel brooches for discerning collectors.",
                "banner_image": "https://images.unsplash.com/photo-1535632787350-4e68ef0ac584?auto=format&fit=crop&w=1200&q=80"
            }
        ]

        cat_objs = {}
        for c in categories_data:
            cat = Category(**c)
            db.add(cat)
            db.commit()
            db.refresh(cat)
            cat_objs[c["slug"]] = cat

        # 4. Curated Collections / Edits (6 edits)
        edits_data = [
            {
                "name": "Bridal Edit",
                "slug": "bridal-edit",
                "description": "Grandeur and timeless romance for your most sacred celebration.",
                "banner_image": "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=1200&q=80"
            },
            {
                "name": "Bestseller",
                "slug": "bestseller",
                "description": "Our most coveted fine jewellery creations, beloved by patrons across India.",
                "banner_image": "https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=1200&q=80"
            },
            {
                "name": "Heritage",
                "slug": "heritage",
                "description": "Echoes of royal dynasties infused with Surat's highest diamond cutting precision.",
                "banner_image": "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=1200&q=80"
            },
            {
                "name": "Gift",
                "slug": "gift",
                "description": "Meaningful tokens of affection encased in sparkling gold and diamonds.",
                "banner_image": "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=1200&q=80"
            },
            {
                "name": "Festival",
                "slug": "festival",
                "description": "Luminous gold creations to adorn life's most joyful and auspicious festivities.",
                "banner_image": "https://images.unsplash.com/photo-1573408301185-9146fe634ad0?auto=format&fit=crop&w=1200&q=80"
            },
            {
                "name": "Solitaire",
                "slug": "solitaire",
                "description": "Single-stone masterworks certified for exceptional colour, cut, and fire.",
                "banner_image": "https://images.unsplash.com/photo-1603561591411-07134e71a2a9?auto=format&fit=crop&w=1200&q=80"
            }
        ]

        edit_objs = {}
        for e in edits_data:
            edit = CollectionEdit(**e)
            db.add(edit)
            db.commit()
            db.refresh(edit)
            edit_objs[e["slug"]] = edit

        # Curated image banks per metal colour to give realistic variant visuals
        images_bank = {
            "Yellow Gold": [
                "https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=800&q=80",
                "https://images.unsplash.com/photo-1603561591411-07134e71a2a9?auto=format&fit=crop&w=800&q=80",
                "https://images.unsplash.com/photo-1598560917505-59a3ad559071?auto=format&fit=crop&w=800&q=80",
                "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=800&q=80"
            ],
            "White Gold": [
                "https://images.unsplash.com/photo-1599643477877-530eb83abc8e?auto=format&fit=crop&w=800&q=80",
                "https://images.unsplash.com/photo-1602751584552-8ba73aad10e1?auto=format&fit=crop&w=800&q=80",
                "https://images.unsplash.com/photo-1611591475152-473523dd665e?auto=format&fit=crop&w=800&q=80",
                "https://images.unsplash.com/photo-1630019852942-f89202989a59?auto=format&fit=crop&w=800&q=80"
            ],
            "Rose Gold": [
                "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=800&q=80",
                "https://images.unsplash.com/photo-1573408301185-9146fe634ad0?auto=format&fit=crop&w=800&q=80",
                "https://images.unsplash.com/photo-1506630448388-4e683c67ddb0?auto=format&fit=crop&w=800&q=80",
                "https://images.unsplash.com/photo-1535632787350-4e68ef0ac584?auto=format&fit=crop&w=800&q=80"
            ]
        }

        # 5. Seed Products across all 9 categories
        products_catalog = [
            # RINGS
            {
                "name": "The Surat Solitaire Diamond Ring",
                "slug": "surat-solitaire-diamond-ring",
                "category": "rings",
                "edits": ["solitaire", "bestseller", "bridal-edit"],
                "base_price": 54000.0,
                "description": "Featuring a hand-selected 0.75ct brilliant-cut solitaire diamond set in a tapered knife-edge band. Handcrafted in Surat with certified diamond clarity and supreme brilliance.",
                "variants": [
                    {"purity": "18kt", "colour": "Yellow Gold", "price": 58000.0, "sku": "RDJ-RNG-01-18KY"},
                    {"purity": "18kt", "colour": "White Gold", "price": 59000.0, "sku": "RDJ-RNG-01-18KW"},
                    {"purity": "18kt", "colour": "Rose Gold", "price": 58500.0, "sku": "RDJ-RNG-01-18KR"},
                    {"purity": "14kt", "colour": "Yellow Gold", "price": 49000.0, "sku": "RDJ-RNG-01-14KY"},
                    {"purity": "14kt", "colour": "White Gold", "price": 50000.0, "sku": "RDJ-RNG-01-14KW"},
                    {"purity": "14kt", "colour": "Rose Gold", "price": 49500.0, "sku": "RDJ-RNG-01-14KR"},
                    {"purity": "9kt", "colour": "Yellow Gold", "price": 38000.0, "sku": "RDJ-RNG-01-09KY"},
                    {"purity": "9kt", "colour": "Rose Gold", "price": 38000.0, "sku": "RDJ-RNG-01-09KR"},
                ]
            },
            {
                "name": "Celestial Halo Diamond Ring",
                "slug": "celestial-halo-diamond-ring",
                "category": "rings",
                "edits": ["bridal-edit", "bestseller"],
                "base_price": 68000.0,
                "description": "A dazzling cushion-cut centre stone encircled by a micro-pavé halo that reflects light from every angle. Designed for modern romance.",
                "variants": [
                    {"purity": "18kt", "colour": "Yellow Gold", "price": 72000.0, "sku": "RDJ-RNG-02-18KY"},
                    {"purity": "18kt", "colour": "White Gold", "price": 74000.0, "sku": "RDJ-RNG-02-18KW"},
                    {"purity": "18kt", "colour": "Rose Gold", "price": 73000.0, "sku": "RDJ-RNG-02-18KR"},
                    {"purity": "14kt", "colour": "Yellow Gold", "price": 62000.0, "sku": "RDJ-RNG-02-14KY"},
                    {"purity": "14kt", "colour": "White Gold", "price": 63000.0, "sku": "RDJ-RNG-02-14KW"},
                    {"purity": "9kt", "colour": "Rose Gold", "price": 46000.0, "sku": "RDJ-RNG-02-09KR"},
                ]
            },
            {
                "name": "Aura Eternity Diamond Band",
                "slug": "aura-eternity-diamond-band",
                "category": "rings",
                "edits": ["gift", "bestseller"],
                "base_price": 42000.0,
                "description": "Continuous line of meticulously matched round brilliant diamonds channel-set for daily luxury and comfortable stackable wear.",
                "variants": [
                    {"purity": "18kt", "colour": "Yellow Gold", "price": 46000.0, "sku": "RDJ-RNG-03-18KY"},
                    {"purity": "18kt", "colour": "White Gold", "price": 47000.0, "sku": "RDJ-RNG-03-18KW"},
                    {"purity": "18kt", "colour": "Rose Gold", "price": 46000.0, "sku": "RDJ-RNG-03-18KR"},
                    {"purity": "14kt", "colour": "Yellow Gold", "price": 39000.0, "sku": "RDJ-RNG-03-14KY"},
                    {"purity": "9kt", "colour": "Yellow Gold", "price": 31000.0, "sku": "RDJ-RNG-03-09KY"},
                ]
            },

            # NECKLACE
            {
                "name": "Rajendra Imperial Diamond Choker",
                "slug": "rajendra-imperial-diamond-choker",
                "category": "necklace",
                "edits": ["bridal-edit", "heritage"],
                "base_price": 285000.0,
                "description": "An opulent cascade of pear and marquise cut diamonds framing the collarbone. Hand-set by master craftsmen in Surat for royal bridal splendour.",
                "variants": [
                    {"purity": "18kt", "colour": "Yellow Gold", "price": 310000.0, "sku": "RDJ-NCK-01-18KY"},
                    {"purity": "18kt", "colour": "White Gold", "price": 325000.0, "sku": "RDJ-NCK-01-18KW"},
                    {"purity": "18kt", "colour": "Rose Gold", "price": 315000.0, "sku": "RDJ-NCK-01-18KR"},
                    {"purity": "14kt", "colour": "Yellow Gold", "price": 265000.0, "sku": "RDJ-NCK-01-14KY"},
                ]
            },
            {
                "name": "Lumière Floating Solitaire Pendant",
                "slug": "lumiere-floating-solitaire-pendant",
                "category": "necklace",
                "edits": ["solitaire", "gift", "bestseller"],
                "base_price": 36000.0,
                "description": "Minimalist modern luxury. A bezel-set solitaire diamond suspended on a delicate whisper chain in high-polish gold.",
                "variants": [
                    {"purity": "18kt", "colour": "Yellow Gold", "price": 39500.0, "sku": "RDJ-NCK-02-18KY"},
                    {"purity": "18kt", "colour": "White Gold", "price": 41000.0, "sku": "RDJ-NCK-02-18KW"},
                    {"purity": "18kt", "colour": "Rose Gold", "price": 40000.0, "sku": "RDJ-NCK-02-18KR"},
                    {"purity": "14kt", "colour": "Yellow Gold", "price": 34000.0, "sku": "RDJ-NCK-02-14KY"},
                    {"purity": "9kt", "colour": "Yellow Gold", "price": 27500.0, "sku": "RDJ-NCK-02-09KY"},
                ]
            },
            {
                "name": "Vedic Heritage Kundan Diamond Haar",
                "slug": "vedic-heritage-kundan-diamond-haar",
                "category": "necklace",
                "edits": ["heritage", "festival"],
                "base_price": 220000.0,
                "description": "Traditional royal craftsmanship featuring uncut polki diamonds set in pure gold foil with south-sea pearl drops.",
                "variants": [
                    {"purity": "18kt", "colour": "Yellow Gold", "price": 240000.0, "sku": "RDJ-NCK-03-18KY"},
                    {"purity": "14kt", "colour": "Yellow Gold", "price": 205000.0, "sku": "RDJ-NCK-03-14KY"},
                ]
            },

            # EARRINGS
            {
                "name": "Classic Solitaire Diamond Studs",
                "slug": "classic-solitaire-diamond-studs",
                "category": "earrings",
                "edits": ["solitaire", "gift", "bestseller"],
                "base_price": 32000.0,
                "description": "The quintessential luxury staple. Twin matching brilliant-cut solitaire diamonds in four-prong martini settings.",
                "variants": [
                    {"purity": "18kt", "colour": "Yellow Gold", "price": 35000.0, "sku": "RDJ-EAR-01-18KY"},
                    {"purity": "18kt", "colour": "White Gold", "price": 36000.0, "sku": "RDJ-EAR-01-18KW"},
                    {"purity": "18kt", "colour": "Rose Gold", "price": 35500.0, "sku": "RDJ-EAR-01-18KR"},
                    {"purity": "14kt", "colour": "Yellow Gold", "price": 29500.0, "sku": "RDJ-EAR-01-14KY"},
                    {"purity": "9kt", "colour": "Yellow Gold", "price": 22000.0, "sku": "RDJ-EAR-01-09KY"},
                ]
            },
            {
                "name": "Chandramukhi Diamond Jhumkas",
                "slug": "chandramukhi-diamond-jhumkas",
                "category": "earrings",
                "edits": ["heritage", "festival", "bridal-edit"],
                "base_price": 145000.0,
                "description": "Intricate crescent motif cascading into delicate bell drops encrusted with brilliant pavé diamonds.",
                "variants": [
                    {"purity": "18kt", "colour": "Yellow Gold", "price": 160000.0, "sku": "RDJ-EAR-02-18KY"},
                    {"purity": "18kt", "colour": "Rose Gold", "price": 162000.0, "sku": "RDJ-EAR-02-18KR"},
                    {"purity": "14kt", "colour": "Yellow Gold", "price": 138000.0, "sku": "RDJ-EAR-02-14KY"},
                ]
            },
            {
                "name": "Symphony Diamond Drop Earrings",
                "slug": "symphony-diamond-drop-earrings",
                "category": "earrings",
                "edits": ["bridal-edit", "gift"],
                "base_price": 88000.0,
                "description": "Articulated linear drop earrings culminating in dangling teardrop diamonds with high sway and light refraction.",
                "variants": [
                    {"purity": "18kt", "colour": "Yellow Gold", "price": 95000.0, "sku": "RDJ-EAR-03-18KY"},
                    {"purity": "18kt", "colour": "White Gold", "price": 98000.0, "sku": "RDJ-EAR-03-18KW"},
                    {"purity": "18kt", "colour": "Rose Gold", "price": 96000.0, "sku": "RDJ-EAR-03-18KR"},
                ]
            },

            # BRACELETS
            {
                "name": "The Royal Court Diamond Tennis Bracelet",
                "slug": "royal-court-diamond-tennis-bracelet",
                "category": "bracelets",
                "edits": ["bestseller", "bridal-edit"],
                "base_price": 115000.0,
                "description": "Fifty-two uniform F-colour VS diamonds set in flexible gold links with double safety latch closure.",
                "variants": [
                    {"purity": "18kt", "colour": "Yellow Gold", "price": 128000.0, "sku": "RDJ-BRC-01-18KY"},
                    {"purity": "18kt", "colour": "White Gold", "price": 132000.0, "sku": "RDJ-BRC-01-18KW"},
                    {"purity": "18kt", "colour": "Rose Gold", "price": 130000.0, "sku": "RDJ-BRC-01-18KR"},
                    {"purity": "14kt", "colour": "Yellow Gold", "price": 105000.0, "sku": "RDJ-BRC-01-14KY"},
                    {"purity": "14kt", "colour": "White Gold", "price": 108000.0, "sku": "RDJ-BRC-01-14KW"},
                ]
            },
            {
                "name": "Infini Diamond Chain Bracelet",
                "slug": "infini-diamond-chain-bracelet",
                "category": "bracelets",
                "edits": ["gift", "bestseller"],
                "base_price": 38000.0,
                "description": "Delicate interconnected infinity motif encrusted with micro-diamonds on an adjustable box chain.",
                "variants": [
                    {"purity": "18kt", "colour": "Yellow Gold", "price": 42000.0, "sku": "RDJ-BRC-02-18KY"},
                    {"purity": "18kt", "colour": "Rose Gold", "price": 42500.0, "sku": "RDJ-BRC-02-18KR"},
                    {"purity": "14kt", "colour": "Rose Gold", "price": 36000.0, "sku": "RDJ-BRC-02-14KR"},
                    {"purity": "9kt", "colour": "Yellow Gold", "price": 28000.0, "sku": "RDJ-BRC-02-09KY"},
                ]
            },

            # BANGLES
            {
                "name": "Nawabi Diamond Kada Bangle",
                "slug": "nawabi-diamond-kada-bangle",
                "category": "bangles",
                "edits": ["heritage", "bridal-edit", "festival"],
                "base_price": 185000.0,
                "description": "Solid gold screw-lock kada studded with round brilliant diamonds in double-line pavé setting.",
                "variants": [
                    {"purity": "18kt", "colour": "Yellow Gold", "price": 205000.0, "sku": "RDJ-BNG-01-18KY"},
                    {"purity": "18kt", "colour": "Rose Gold", "price": 208000.0, "sku": "RDJ-BNG-01-18KR"},
                    {"purity": "14kt", "colour": "Yellow Gold", "price": 172000.0, "sku": "RDJ-BNG-01-14KY"},
                ]
            },
            {
                "name": "Grace Daily Diamond Bangles (Pair)",
                "slug": "grace-daily-diamond-bangles-pair",
                "category": "bangles",
                "edits": ["bestseller", "festival"],
                "base_price": 140000.0,
                "description": "Pair of sleek, stackable everyday diamond bangles in smooth hallmarked gold.",
                "variants": [
                    {"purity": "18kt", "colour": "Yellow Gold", "price": 155000.0, "sku": "RDJ-BNG-02-18KY"},
                    {"purity": "18kt", "colour": "White Gold", "price": 158000.0, "sku": "RDJ-BNG-02-18KW"},
                    {"purity": "14kt", "colour": "Yellow Gold", "price": 132000.0, "sku": "RDJ-BNG-02-14KY"},
                ]
            },

            # NOSEPIN
            {
                "name": "Surat Star Diamond Nosepin",
                "slug": "surat-star-diamond-nosepin",
                "category": "nosepin",
                "edits": ["bestseller", "gift"],
                "base_price": 12500.0,
                "description": "Single hand-cut diamond set in six-prong star setting with comfortable screw back mechanism.",
                "variants": [
                    {"purity": "18kt", "colour": "Yellow Gold", "price": 14500.0, "sku": "RDJ-NSP-01-18KY"},
                    {"purity": "18kt", "colour": "White Gold", "price": 15000.0, "sku": "RDJ-NSP-01-18KW"},
                    {"purity": "18kt", "colour": "Rose Gold", "price": 14500.0, "sku": "RDJ-NSP-01-18KR"},
                    {"purity": "14kt", "colour": "Yellow Gold", "price": 12000.0, "sku": "RDJ-NSP-01-14KY"},
                    {"purity": "9kt", "colour": "Yellow Gold", "price": 9500.0, "sku": "RDJ-NSP-01-09KY"},
                ]
            },
            {
                "name": "Floral Cluster Diamond Nose Ring",
                "slug": "floral-cluster-diamond-nose-ring",
                "category": "nosepin",
                "edits": ["bridal-edit", "festival"],
                "base_price": 24000.0,
                "description": "Seven sparkling diamonds arranged in a blooming flower motif, traditional yet modern.",
                "variants": [
                    {"purity": "18kt", "colour": "Yellow Gold", "price": 26500.0, "sku": "RDJ-NSP-02-18KY"},
                    {"purity": "18kt", "colour": "Rose Gold", "price": 27000.0, "sku": "RDJ-NSP-02-18KR"},
                    {"purity": "14kt", "colour": "Yellow Gold", "price": 22500.0, "sku": "RDJ-NSP-02-14KY"},
                ]
            },

            # CHAIN
            {
                "name": "Venetian Diamond-Cut Gold Rope Chain",
                "slug": "venetian-diamond-cut-gold-rope-chain",
                "category": "chain",
                "edits": ["bestseller", "gift"],
                "base_price": 48000.0,
                "description": "Precision diamond-cut faceting gives this Italian rope chain continuous, mirror-like sparkle.",
                "variants": [
                    {"purity": "18kt", "colour": "Yellow Gold", "price": 54000.0, "sku": "RDJ-CHN-01-18KY"},
                    {"purity": "18kt", "colour": "White Gold", "price": 56000.0, "sku": "RDJ-CHN-01-18KW"},
                    {"purity": "18kt", "colour": "Rose Gold", "price": 54500.0, "sku": "RDJ-CHN-01-18KR"},
                    {"purity": "14kt", "colour": "Yellow Gold", "price": 44000.0, "sku": "RDJ-CHN-01-14KY"},
                ]
            },
            {
                "name": "Milano Figaro Diamond Accent Chain",
                "slug": "milano-figaro-diamond-accent-chain",
                "category": "chain",
                "edits": ["heritage", "festival"],
                "base_price": 62000.0,
                "description": "Timeless Figaro link architecture punctuated with diamond pave accent stations.",
                "variants": [
                    {"purity": "18kt", "colour": "Yellow Gold", "price": 68000.0, "sku": "RDJ-CHN-02-18KY"},
                    {"purity": "14kt", "colour": "Yellow Gold", "price": 58000.0, "sku": "RDJ-CHN-02-14KY"},
                ]
            },

            # MANGALSUTRA
            {
                "name": "Pavé Solitaire Modern Mangalsutra",
                "slug": "pave-solitaire-modern-mangalsutra",
                "category": "mangalsutra",
                "edits": ["bridal-edit", "bestseller"],
                "base_price": 52000.0,
                "description": "Auspicious black onyx beads subtly integrated with a central diamond pendant of modern elegance.",
                "variants": [
                    {"purity": "18kt", "colour": "Yellow Gold", "price": 56000.0, "sku": "RDJ-MNG-01-18KY"},
                    {"purity": "18kt", "colour": "Rose Gold", "price": 57000.0, "sku": "RDJ-MNG-01-18KR"},
                    {"purity": "14kt", "colour": "Yellow Gold", "price": 48000.0, "sku": "RDJ-MNG-01-14KY"},
                    {"purity": "9kt", "colour": "Yellow Gold", "price": 36000.0, "sku": "RDJ-MNG-01-09KY"},
                ]
            },
            {
                "name": "Shubham Infinity Diamond Mangalsutra",
                "slug": "shubham-infinity-diamond-mangalsutra",
                "category": "mangalsutra",
                "edits": ["heritage", "bridal-edit"],
                "base_price": 78000.0,
                "description": "Curved infinity pendant shimmering with 32 brilliant diamonds symbolising everlasting love.",
                "variants": [
                    {"purity": "18kt", "colour": "Yellow Gold", "price": 85000.0, "sku": "RDJ-MNG-02-18KY"},
                    {"purity": "18kt", "colour": "Rose Gold", "price": 86000.0, "sku": "RDJ-MNG-02-18KR"},
                    {"purity": "14kt", "colour": "Yellow Gold", "price": 72000.0, "sku": "RDJ-MNG-02-14KY"},
                ]
            },

            # BROOCHES
            {
                "name": "Royal Peacock Diamond Lapel Brooch",
                "slug": "royal-peacock-diamond-lapel-brooch",
                "category": "brooches",
                "edits": ["heritage", "festival"],
                "base_price": 95000.0,
                "description": "Grand heritage silhouette inspired by India's national bird, set with calibrated diamonds and emerald eye.",
                "variants": [
                    {"purity": "18kt", "colour": "Yellow Gold", "price": 105000.0, "sku": "RDJ-BRH-01-18KY"},
                    {"purity": "18kt", "colour": "White Gold", "price": 108000.0, "sku": "RDJ-BRH-01-18KW"},
                    {"purity": "14kt", "colour": "Yellow Gold", "price": 89000.0, "sku": "RDJ-BRH-01-14KY"},
                ]
            },
            {
                "name": "Art Deco Geometric Diamond Brooch",
                "slug": "art-deco-geometric-diamond-brooch",
                "category": "brooches",
                "edits": ["gift", "solitaire"],
                "base_price": 82000.0,
                "description": "Sharp architectural symmetry with baguette and round cut diamonds in high-polish white and yellow gold.",
                "variants": [
                    {"purity": "18kt", "colour": "White Gold", "price": 92000.0, "sku": "RDJ-BRH-02-18KW"},
                    {"purity": "18kt", "colour": "Yellow Gold", "price": 89000.0, "sku": "RDJ-BRH-02-18KY"},
                    {"purity": "18kt", "colour": "Rose Gold", "price": 90000.0, "sku": "RDJ-BRH-02-18KR"},
                ]
            }
        ]

        for p_data in products_catalog:
            product = Product(
                name=p_data["name"],
                slug=p_data["slug"],
                description=p_data["description"],
                category_id=cat_objs[p_data["category"]].id if p_data["category"] in cat_objs else None,
                base_price=p_data["base_price"],
                is_active=True
            )
            # Add collection relations
            for edit_slug in p_data["edits"]:
                if edit_slug in edit_objs:
                    product.collections.append(edit_objs[edit_slug])

            db.add(product)
            db.commit()
            db.refresh(product)

            # Add variants with images matching metal colour
            for v_data in p_data["variants"]:
                variant = ProductVariant(
                    product_id=product.id,
                    purity=v_data["purity"],
                    metal_colour=v_data["colour"],
                    price=v_data["price"],
                    stock_quantity=15,
                    sku=v_data["sku"]
                )
                db.add(variant)
                db.commit()
                db.refresh(variant)

                # Add 2 images corresponding to metal colour
                c_images = images_bank.get(v_data["colour"], images_bank["Yellow Gold"])
                img1 = ProductImage(
                    variant_id=variant.id,
                    image_url=c_images[0],
                    sort_order=1,
                    alt_text=f"{product.name} in {variant.purity} {variant.metal_colour}"
                )
                img2 = ProductImage(
                    variant_id=variant.id,
                    image_url=c_images[1],
                    sort_order=2,
                    alt_text=f"{product.name} detail view"
                )
                db.add(img1)
                db.add(img2)
                db.commit()

        print("Database seeded successfully with all categories, edits, products, variants and images!")

    except Exception as e:
        db.rollback()
        print(f"Error seeding database: {e}")
        raise
    finally:
        db.close()

if __name__ == "__main__":
    seed_database()
