import os
import sys
import unittest
from datetime import datetime, timedelta

# Ensure backend root is in sys.path
BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

TEST_DB_PATH = os.path.join(BACKEND_DIR, "tests", "test_database.db")
if os.path.exists(TEST_DB_PATH):
    try:
        os.remove(TEST_DB_PATH)
    except Exception:
        pass

# Force SQLite for test execution
os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB_PATH.replace(os.sep, '/')}"
os.environ["SECRET_KEY"] = "test-secret-key-for-unit-testing-32-chars-min"
os.environ["DEV_MOCK_OTP"] = "true"
os.environ["ADMIN_INITIAL_PASSWORD"] = "admin123"

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.database import Base
from app.models import (
    Category, CollectionEdit, Product, ProductVariant, ProductImage,
    CompanyInfo, WishlistItem, AdminUser, ContactInquiry, AdminPasswordReset,
    product_collection
)
from app.auth import hash_password, verify_password, create_access_token
from app.routers.admin import slugify, ensure_unique_sku, ensure_unique_product_slug
from app.routers import categories, collections, products, company, wishlist, admin
from app.schemas import (
    ContactInquiryCreate, WishlistCreate, LoginRequest,
    ProductCreate, ProductVariantCreate, CategoryCreate
)
from app.seed_data import seed_database
import jwt


class TestRajendraJewelsBackend(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        # Create test engine and tables
        cls.engine = create_engine(
            f"sqlite:///{TEST_DB_PATH.replace(os.sep, '/')}",
            connect_args={"check_same_thread": False}
        )
        cls.SessionTesting = sessionmaker(autocommit=False, autoflush=False, bind=cls.engine)
        Base.metadata.create_all(bind=cls.engine)

        # Seed data once for the test run
        import app.seed_data
        app.seed_data.SessionLocal = cls.SessionTesting
        seed_database()

    @classmethod
    def tearDownClass(cls):
        cls.engine.dispose()
        if os.path.exists(TEST_DB_PATH):
            try:
                os.remove(TEST_DB_PATH)
            except Exception:
                pass

    def setUp(self):
        self.db = self.SessionTesting()

    def tearDown(self):
        self.db.rollback()
        self.db.close()

    # ==========================================
    # 1. SECURITY & AUTHENTICATION TESTS
    # ==========================================
    def test_password_hashing_and_verification(self):
        raw_password = "SecretPassword123!"
        hashed = hash_password(raw_password)
        self.assertNotEqual(raw_password, hashed)
        self.assertTrue(verify_password(raw_password, hashed))
        self.assertFalse(verify_password("WrongPassword", hashed))

    def test_jwt_token_generation_and_decode(self):
        data = {"sub": "admin@rajendradiamond.com", "role": "admin"}
        token = create_access_token(data, expires_delta=timedelta(hours=1))
        self.assertIsInstance(token, str)
        self.assertTrue(len(token) > 20)

        # Decode token
        from app.config import settings
        decoded = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        self.assertEqual(decoded["sub"], "admin@rajendradiamond.com")
        self.assertEqual(decoded["role"], "admin")
        self.assertIn("exp", decoded)

    def test_slugify_utility(self):
        self.assertEqual(slugify("Solitaire Diamond Ring"), "solitaire-diamond-ring")
        self.assertEqual(slugify("18KT Gold & Diamond -- Mangalsutra!"), "18kt-gold-diamond-mangalsutra")
        self.assertEqual(slugify(""), "jewel")
        self.assertEqual(slugify("   Surat   Heritage   "), "surat-heritage")

    # ==========================================
    # 2. SEEDED DATA VERIFICATION
    # ==========================================
    def test_seeded_data_integrity(self):
        # Verify seeded categories (9 categories)
        cats = self.db.query(Category).all()
        cat_slugs = {c.slug for c in cats}
        expected_cats = {"rings", "necklace", "earrings", "bracelets", "bangles", "nosepin", "chain", "mangalsutra", "brooches"}
        self.assertTrue(expected_cats.issubset(cat_slugs), f"Missing categories: {expected_cats - cat_slugs}")
        self.assertGreaterEqual(len(cats), 9)

        # Verify seeded curated edits (6 collections)
        edits = self.db.query(CollectionEdit).all()
        edit_slugs = {e.slug for e in edits}
        expected_edits = {"bridal-edit", "bestseller", "heritage", "gift", "festival", "solitaire"}
        self.assertTrue(expected_edits.issubset(edit_slugs), f"Missing edits: {expected_edits - edit_slugs}")
        self.assertGreaterEqual(len(edits), 6)

        # Verify seeded products and variants
        prods = self.db.query(Product).all()
        self.assertGreater(len(prods), 10, "Seed should provide initial product catalogue")

        # Verify variants and pricing
        variants = self.db.query(ProductVariant).all()
        self.assertGreater(len(variants), 20, "Seed should provide multiple variants")
        for v in variants:
            self.assertGreater(float(v.price), 0, f"Variant price must be positive: {v.sku}")
            self.assertIn(v.purity.lower(), ["18kt", "14kt", "9kt", "22kt", "24kt"])

        # Verify seeded admin user
        admin_user = self.db.query(AdminUser).filter(AdminUser.email == "rajendra.jewels24@gmail.com").first()
        self.assertIsNotNone(admin_user, "Admin user must be seeded")
        self.assertTrue(verify_password("admin123", admin_user.hashed_password))

    # ==========================================
    # 3. CATEGORIES & COLLECTIONS API TESTS
    # ==========================================
    def test_get_categories_api(self):
        cat_list = categories.get_categories(db=self.db)
        self.assertIsInstance(cat_list, list)
        self.assertGreaterEqual(len(cat_list), 9)
        for cat in cat_list:
            self.assertTrue(hasattr(cat, "slug"))
            self.assertTrue(hasattr(cat, "product_count"))
            self.assertGreaterEqual(cat.product_count, 0)

    def test_get_category_by_slug_standard(self):
        rings_cat = categories.get_category_by_slug("rings", db=self.db)
        self.assertEqual(rings_cat.slug, "rings")
        self.assertEqual(rings_cat.name.lower(), "rings")

    def test_get_category_by_slug_composite(self):
        # Tests composite chain-mangalsutra endpoint
        composite = categories.get_category_by_slug("chain-mangalsutra", db=self.db)
        self.assertEqual(composite.slug, "chain-mangalsutra")
        self.assertIn("Chains", composite.name)

    def test_get_collections_api(self):
        col_list = collections.get_collections(db=self.db)
        self.assertGreaterEqual(len(col_list), 6)
        solitaire = collections.get_collection_by_slug("solitaire", db=self.db)
        self.assertEqual(solitaire.slug, "solitaire")

    # ==========================================
    # 4. PRODUCTS & FILTERING TESTS
    # ==========================================
    def test_products_list_and_formatting(self):
        result = products.list_products(db=self.db, page=1, limit=10)
        self.assertIn("items", result)
        self.assertIn("total", result)
        self.assertGreater(result["total"], 0)
        self.assertGreater(len(result["items"]), 0)

        first = result["items"][0]
        self.assertTrue(first.primary_image.startswith("http"))
        self.assertGreater(first.min_price, 0)
        self.assertGreaterEqual(first.max_price, first.min_price)

    def test_products_filtering_by_category(self):
        result = products.list_products(db=self.db, category="rings", page=1, limit=10)
        for item in result["items"]:
            self.assertEqual(item.category_slug, "rings")

    def test_products_price_range_endpoint(self):
        price_range = products.get_price_range(db=self.db)
        self.assertGreater(price_range.min_price, 0)
        self.assertGreaterEqual(price_range.max_price, price_range.min_price)
        self.assertIsInstance(price_range.suggested_chips, list)

    def test_product_detail_endpoint(self):
        first_prod = self.db.query(Product).first()
        self.assertIsNotNone(first_prod)
        detail = products.get_product_detail(first_prod.slug, db=self.db)
        self.assertEqual(detail.id, first_prod.id)
        self.assertEqual(detail.slug, first_prod.slug)
        self.assertGreater(len(detail.variants), 0)

    # ==========================================
    # 5. WISHLIST ENDPOINT TESTS
    # ==========================================
    def test_wishlist_workflow(self):
        first_prod = self.db.query(Product).first()
        session_id = "test_user_session_12345"

        # 1. Add to wishlist
        payload = WishlistCreate(session_id=session_id, product_id=first_prod.id)
        add_res = wishlist.add_to_wishlist(payload, db=self.db)
        self.assertEqual(add_res["status"], "added")

        # 2. Check wishlist items
        items = wishlist.get_wishlist(session_id=session_id, db=self.db)
        self.assertEqual(len(items), 1)
        self.assertEqual(items[0].product_id, first_prod.id)

        # 3. Toggle/Remove from wishlist
        remove_res = wishlist.add_to_wishlist(payload, db=self.db)
        self.assertEqual(remove_res["status"], "removed")

        items_after = wishlist.get_wishlist(session_id=session_id, db=self.db)
        self.assertEqual(len(items_after), 0)

    # ==========================================
    # 6. COMPANY INFO & CONTACT INQUIRIES
    # ==========================================
    def test_company_info(self):
        info = company.get_company_info(db=self.db)
        self.assertEqual(info.brand_name, "Rajendra Diamond Jewels")
        self.assertIn("Surat", info.address)
        self.assertTrue(info.contact_phone.startswith("+91"))

    def test_contact_inquiry_submission(self):
        inquiry_data = ContactInquiryCreate(
            name="Priya Sharma",
            email="priya@example.com",
            phone="+91 98765 43210",
            subject="Bridal Solitaire Inquiry",
            message="Interested in the 18kt Solitaire ring for upcoming wedding."
        )
        res = company.create_contact_inquiry(inquiry_data, db=self.db)
        self.assertEqual(res.name, "Priya Sharma")
        self.assertEqual(res.email, "priya@example.com")
        self.assertIsNotNone(res.id)

    # ==========================================
    # 7. ADMIN DASHBOARD & SKU / SLUG UNIQUENESS
    # ==========================================
    def test_admin_stats(self):
        admin_user = self.db.query(AdminUser).first()
        stats = admin.get_admin_stats(db=self.db, current_user=admin_user)
        self.assertGreater(stats["total_products"], 0)
        self.assertGreater(stats["total_variants"], 0)
        self.assertGreaterEqual(stats["total_categories"], 9)
        self.assertGreaterEqual(stats["total_collections"], 6)

    def test_admin_login_success(self):
        # Test valid login credentials
        creds = LoginRequest(email="rajendra.jewels24@gmail.com", password="admin123")
        res = admin.admin_login(creds=creds, request=None, db=self.db)
        self.assertIn("access_token", res)
        self.assertEqual(res["token_type"], "bearer")
        self.assertEqual(res["user"]["email"], "rajendra.jewels24@gmail.com")

    def test_admin_login_failure(self):
        # Test wrong password throws 401 HTTPException
        from fastapi import HTTPException
        creds = LoginRequest(email="rajendra.jewels24@gmail.com", password="wrongpassword")
        with self.assertRaises(HTTPException) as ctx:
            admin.admin_login(creds=creds, request=None, db=self.db)
        self.assertEqual(ctx.exception.status_code, 401)

    def test_forgot_password_info(self):
        info = admin.get_forgot_password_info()
        self.assertIn("masked_email", info)
        self.assertEqual(info["cooldown_seconds"], 300)
        self.assertTrue("*" in info["masked_email"])

    def test_ensure_unique_sku_generator(self):
        base_sku = "RDJ-RING-TEST"
        sku1 = ensure_unique_sku(self.db, base_sku)
        p = self.db.query(Product).first()
        var = ProductVariant(product_id=p.id, purity="18kt", metal_colour="Yellow Gold", price=50000, sku=sku1)
        self.db.add(var)
        self.db.commit()

        # Generating another sku with same base should produce a suffix
        sku2 = ensure_unique_sku(self.db, base_sku)
        self.assertNotEqual(sku1, sku2)
        self.assertTrue(sku2.startswith(base_sku))


if __name__ == "__main__":
    unittest.main(verbosity=2)
