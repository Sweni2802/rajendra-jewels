import os
import re
import uuid
import shutil
import hashlib
import hmac
import secrets
from datetime import datetime, timedelta
from typing import List, Optional
from collections import defaultdict
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status, Request, Response
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func, asc, desc
from app.database import get_db
from app.config import settings
from app.models import (
    AdminUser, AdminPasswordReset, Product, ProductVariant, ProductImage,
    Category, CollectionEdit, CompanyInfo, ContactInquiry, product_collection,
    GoldPurity, MetalColour, MediaFile
)
from app.schemas import (
    LoginRequest, TokenSchema, AdminUserSchema,
    ProductDetailSchema, ProductCreate, ProductUpdate,
    ProductVariantCreate, ProductVariantUpdate, ProductVariantSchema,
    ProductImageCreate, ProductImageSchema,
    CategoryCreate, CategoryUpdate, CategorySchema,
    CollectionCreate, CollectionUpdate, CollectionSchema,
    CompanyInfoUpdate, CompanyInfoSchema,
    ContactInquirySchema,
    PurityCreate, PurityUpdate, PuritySchema,
    MetalColourCreate, MetalColourUpdate, MetalColourSchema,
    ForgotPasswordInfoResponse, SendOtpResponse, VerifyOtpRequest,
    VerifyOtpResponse, ResetPasswordRequest, ResetPasswordResponse
)
from app.auth import verify_password, create_access_token, get_current_admin, hash_password
from app.routers.products import format_product_list_item
from app.services.email_service import send_otp_email

router = APIRouter(prefix="/api/admin", tags=["Admin Panel"])

def slugify(text: str) -> str:
    text = (text or "").lower().strip()
    text = re.sub(r'[^\w\s-]', '', text)
    text = re.sub(r'[\s_-]+', '-', text)
    return text.strip('-') or "jewel"

def ensure_unique_sku(db: Session, base_sku: str, variant_id: Optional[int] = None) -> str:
    sku = (base_sku or "").strip() or "RDJ-SKU"
    candidate = sku
    counter = 1
    while True:
        query = db.query(ProductVariant).filter(ProductVariant.sku == candidate)
        if variant_id:
            query = query.filter(ProductVariant.id != variant_id)
        if not query.first():
            return candidate
        counter += 1
        candidate = f"{sku}-{counter:02d}"

def ensure_unique_product_slug(db: Session, base_slug: str, fallback_name: str = "", product_id: Optional[int] = None) -> str:
    raw = base_slug.strip() if base_slug and base_slug.strip() else fallback_name
    candidate = slugify(raw)
    counter = 1
    while True:
        query = db.query(Product).filter(Product.slug == candidate)
        if product_id:
            query = query.filter(Product.id != product_id)
        existing = query.first()
        if not existing:
            return candidate
        # If existing product has 0 variants (leftover from an aborted/failed creation), safely recycle it
        if not product_id and len(existing.variants) == 0:
            db.delete(existing)
            db.flush()
            return candidate
        counter += 1
        candidate = f"{slugify(raw)}-{counter}"


def ensure_unique_category_slug(db: Session, base_slug: str, fallback_name: str = "", category_id: Optional[int] = None) -> str:
    raw = base_slug.strip() if base_slug and base_slug.strip() else fallback_name
    candidate = slugify(raw)
    counter = 1
    while True:
        query = db.query(Category).filter(Category.slug == candidate)
        if category_id:
            query = query.filter(Category.id != category_id)
        existing = query.first()
        if not existing:
            return candidate
        counter += 1
        candidate = f"{slugify(raw)}-{counter}"


def mask_recovery_email(email: str) -> str:
    if not email or "@" not in email:
        return "ra*************@gmail.com"
    parts = email.split("@")
    user, domain = parts[0], parts[1]
    if len(user) <= 2:
        masked_user = user[0] + "*" * 8
    else:
        masked_user = user[:2] + ("*" * (len(user) - 2))
    return f"{masked_user}@{domain}"

def hash_otp_code(otp: str, email: str) -> str:
    salt = settings.SECRET_KEY
    return hashlib.sha256(f"{salt}:{otp.strip()}:{email.strip().lower()}".encode("utf-8")).hexdigest()


# =========================================================================
# FORGOT PASSWORD / EMAIL OTP RECOVERY ENDPOINTS
# =========================================================================

@router.get("/forgot-password/info", response_model=ForgotPasswordInfoResponse)
def get_forgot_password_info():
    """
    Returns the masked admin recovery email address and timer defaults.
    """
    return {
        "masked_email": mask_recovery_email(settings.ADMIN_EMAIL),
        "cooldown_seconds": 300
    }

@router.post("/forgot-password/send-otp", response_model=SendOtpResponse)
def send_forgot_password_otp(db: Session = Depends(get_db)):
    """
    Sends a single-use 6-digit OTP to ADMIN_EMAIL.
    Enforces rate-limits (max 3 per 15 mins, 60s cooldown).
    Stores only hashed OTP with 5-minute expiry.
    """
    admin_email = settings.ADMIN_EMAIL.strip().lower()
    fifteen_mins_ago = datetime.utcnow() - timedelta(minutes=15)
    one_min_ago = datetime.utcnow() - timedelta(seconds=60)

    # 1. Rate Limiting: Max 3 requests in 15 minutes
    recent_requests_count = db.query(AdminPasswordReset).filter(
        AdminPasswordReset.email == admin_email,
        AdminPasswordReset.created_at >= fifteen_mins_ago
    ).count()

    if recent_requests_count >= 3:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many password reset requests. For security reasons, please wait 15 minutes before trying again."
        )

    # 2. Anti-spam cooldown: Check if an OTP was requested in the last 60 seconds
    latest_request = db.query(AdminPasswordReset).filter(
        AdminPasswordReset.email == admin_email
    ).order_by(desc(AdminPasswordReset.created_at)).first()

    if latest_request and latest_request.created_at >= one_min_ago:
        elapsed = int((datetime.utcnow() - latest_request.created_at).total_seconds())
        remaining = max(1, 60 - elapsed)
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Please wait {remaining} seconds before requesting another code."
        )

    # 3. Invalidate any existing unused OTPs
    db.query(AdminPasswordReset).filter(
        AdminPasswordReset.email == admin_email,
        AdminPasswordReset.is_used == False
    ).update({"is_used": True})

    # 4. Generate cryptographically secure 6-digit OTP
    otp_code = f"{secrets.randbelow(900000) + 100000}"
    hashed_otp = hash_otp_code(otp_code, admin_email)

    # 5. Store record in database with 5-minute expiry
    reset_entry = AdminPasswordReset(
        email=admin_email,
        hashed_otp=hashed_otp,
        attempts=0,
        is_verified=False,
        is_used=False,
        expires_at=datetime.utcnow() + timedelta(minutes=5),
        created_at=datetime.utcnow()
    )
    db.add(reset_entry)
    db.commit()

    # 6. Dispatch email via Gmail SMTP (or fallback to dev console mock)
    delivery_status = send_otp_email(settings.ADMIN_EMAIL, otp_code)

    is_mock = delivery_status.get("mock", False)
    return {
        "message": "A 6-digit verification code has been dispatched to your recovery email address." if not is_mock else "Dev Mock Mode: OTP generated for testing.",
        "masked_email": mask_recovery_email(settings.ADMIN_EMAIL),
        "resend_available_in": 300,
        "mock_mode": is_mock,
        "dev_otp": otp_code if is_mock else None
    }

@router.post("/forgot-password/verify-otp", response_model=VerifyOtpResponse)
def verify_forgot_password_otp(payload: VerifyOtpRequest, db: Session = Depends(get_db)):
    """
    Verifies the 6-digit OTP against the server's hashed OTP.
    Enforces 5-minute expiration, max 5 attempts, and single-use.
    Returns a short-lived, single-use reset token upon success.
    """
    admin_email = settings.ADMIN_EMAIL.strip().lower()
    otp_input = payload.otp.strip()

    if not otp_input or len(otp_input) != 6 or not otp_input.isdigit():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please provide a valid 6-digit verification code."
        )

    record = db.query(AdminPasswordReset).filter(
        AdminPasswordReset.email == admin_email,
        AdminPasswordReset.is_used == False,
        AdminPasswordReset.is_verified == False
    ).order_by(desc(AdminPasswordReset.created_at)).first()

    if not record:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No active verification code found or code has already been used. Please request a new code."
        )

    # Check 5-minute expiry
    if record.expires_at < datetime.utcnow():
        record.is_used = True
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The verification code has expired (valid for 5 minutes). Please request a new code."
        )

    # Check max 5 attempts
    if record.attempts >= 5:
        record.is_used = True
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Maximum verification attempts exceeded. For security, this code has been invalidated. Please request a new code."
        )

    record.attempts += 1
    expected_hash = hash_otp_code(otp_input, admin_email)

    if not hmac.compare_digest(record.hashed_otp, expected_hash):
        remaining = max(0, 5 - record.attempts)
        if remaining == 0:
            record.is_used = True
            db.commit()
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Incorrect verification code. Maximum attempts exceeded. Please request a new code."
            )
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Incorrect verification code. {remaining} attempt(s) remaining."
        )

    # Verification successful: issue single-use reset token valid for 10 minutes
    reset_token = secrets.token_urlsafe(36)
    record.is_verified = True
    record.reset_token = reset_token
    record.reset_token_expires_at = datetime.utcnow() + timedelta(minutes=10)
    db.commit()

    return {
        "message": "Verification code verified successfully.",
        "reset_token": reset_token
    }

@router.post("/forgot-password/reset", response_model=ResetPasswordResponse)
def reset_forgot_password(payload: ResetPasswordRequest, db: Session = Depends(get_db)):
    """
    Completes password reset using verified reset token.
    Enforces strong password rules (min 8 chars, uppercase, lowercase, number, symbol),
    updates password with bcrypt hash, invalidates the reset session.
    """
    new_pw = payload.new_password
    confirm_pw = payload.confirm_password

    if not new_pw or not new_pw.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password cannot be empty."
        )

    if new_pw != confirm_pw:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password and confirmation password do not match."
        )

    # Validate reset token
    record = db.query(AdminPasswordReset).filter(
        AdminPasswordReset.reset_token == payload.reset_token,
        AdminPasswordReset.is_verified == True,
        AdminPasswordReset.is_used == False
    ).first()

    if not record or not record.reset_token_expires_at or record.reset_token_expires_at < datetime.utcnow():
        if record:
            record.is_used = True
            db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired reset session. Please restart the forgot password process."
        )

    # Invalidate reset token (single-use)
    record.is_used = True

    # Hash new password with bcrypt
    new_hashed_pw = hash_password(new_pw)

    # Update admin user matching ADMIN_EMAIL or primary admin
    admin_recovery_email = settings.ADMIN_EMAIL.strip().lower()
    user = db.query(AdminUser).filter(AdminUser.email == admin_recovery_email).first()

    if user:
        user.hashed_password = new_hashed_pw
    else:
        # Also update the primary admin if exists
        primary = db.query(AdminUser).filter(AdminUser.role == "admin").first()
        if primary:
            primary.hashed_password = new_hashed_pw
        # Create user for admin_recovery_email as well so both work
        new_admin = AdminUser(
            email=admin_recovery_email,
            hashed_password=new_hashed_pw,
            role="admin"
        )
        db.add(new_admin)

    db.commit()

    return {
        "message": "Staff portal password has been reset successfully. Please sign in with your new password."
    }



# In-memory sliding window rate limiter for admin login: key -> list of failed attempt timestamps
_login_failed_attempts = defaultdict(list)
LOGIN_MAX_FAILED_ATTEMPTS = 5
LOGIN_LOCKOUT_WINDOW_SECONDS = 900  # 15 minutes

def check_login_rate_limit(key: str):
    now = datetime.utcnow().timestamp()
    attempts = [t for t in _login_failed_attempts[key] if now - t < LOGIN_LOCKOUT_WINDOW_SECONDS]
    _login_failed_attempts[key] = attempts
    if len(attempts) >= LOGIN_MAX_FAILED_ATTEMPTS:
        remaining_lockout = int(LOGIN_LOCKOUT_WINDOW_SECONDS - (now - attempts[0]))
        remaining_mins = max(1, remaining_lockout // 60)
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Too many failed login attempts. Account temporarily locked for {remaining_mins} minutes."
        )

def record_login_failure(key: str):
    _login_failed_attempts[key].append(datetime.utcnow().timestamp())

def clear_login_failures(key: str):
    if key in _login_failed_attempts:
        del _login_failed_attempts[key]


@router.post("/login", response_model=TokenSchema)
def admin_login(creds: LoginRequest, request: Request, db: Session = Depends(get_db)):
    client_ip = request.client.host if request and request.client else "unknown"
    rate_limit_key = f"{client_ip}:{creds.email.strip().lower()}"

    # 1. Enforce rate limiting before checking credentials
    check_login_rate_limit(rate_limit_key)

    user = db.query(AdminUser).filter(AdminUser.email == creds.email.lower().strip()).first()
    if not user or not verify_password(creds.password, user.hashed_password):
        record_login_failure(rate_limit_key)
        now = datetime.utcnow().timestamp()
        recent_failures = len([t for t in _login_failed_attempts[rate_limit_key] if now - t < LOGIN_LOCKOUT_WINDOW_SECONDS])
        remaining = max(0, LOGIN_MAX_FAILED_ATTEMPTS - recent_failures)
        if remaining == 0:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many failed login attempts. Account temporarily locked for 15 minutes."
            )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Incorrect email or password. {remaining} attempt(s) remaining before lockout.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # 2. Login successful: clear any recorded failures
    clear_login_failures(rate_limit_key)
    token = create_access_token(data={"sub": user.email, "role": user.role})
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "email": user.email,
            "role": user.role
        }
    }

@router.get("/me", response_model=AdminUserSchema)
def get_admin_me(current_user: AdminUser = Depends(get_current_admin)):
    return current_user

@router.get("/stats")
def get_admin_stats(db: Session = Depends(get_db), current_user: AdminUser = Depends(get_current_admin)):
    total_products = db.query(func.count(Product.id)).scalar() or 0
    active_products = db.query(func.count(Product.id)).filter(Product.is_active == True).scalar() or 0
    total_categories = db.query(func.count(Category.id)).scalar() or 0
    total_collections = db.query(func.count(CollectionEdit.id)).scalar() or 0
    total_variants = db.query(func.count(ProductVariant.id)).scalar() or 0
    total_inquiries = db.query(func.count(ContactInquiry.id)).scalar() or 0

    return {
        "total_products": total_products,
        "active_products": active_products,
        "total_categories": total_categories,
        "total_collections": total_collections,
        "total_variants": total_variants,
        "total_inquiries": total_inquiries
    }

@router.get("/inquiries", response_model=List[ContactInquirySchema])
def get_inquiries(db: Session = Depends(get_db), current_user: AdminUser = Depends(get_current_admin)):
    return db.query(ContactInquiry).order_by(ContactInquiry.created_at.desc()).limit(50).all()

@router.get("/products")
def admin_list_products(
    response: Response,
    search: Optional[str] = None,
    category_id: Optional[int] = None,
    sort: Optional[str] = "newest",
    page: int = 1,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: AdminUser = Depends(get_current_admin)
):
    response.headers["Cache-Control"] = "no-cache, no-store, must-revalidate, max-age=0"
    response.headers["Pragma"] = "no-cache"

    query = db.query(Product)
    if search:
        query = query.filter(Product.name.ilike(f"%{search}%"))
    if category_id:
        query = query.filter(Product.category_id == category_id)

    total = query.count()
    if sort in ("asc", "name_asc"):
        order_clause = asc(Product.name)
    elif sort in ("desc", "name_desc"):
        order_clause = desc(Product.name)
    elif sort == "oldest":
        order_clause = asc(Product.id)
    else:
        order_clause = desc(Product.id)

    products = query.order_by(order_clause).offset((page - 1) * limit).limit(limit).options(
        joinedload(Product.category),
        joinedload(Product.collections),
        joinedload(Product.variants).joinedload(ProductVariant.images)
    ).all()

    items = []
    for p in products:
        item = format_product_list_item(p)
        items.append({
            "id": p.id,
            "name": p.name,
            "slug": p.slug,
            "base_price": float(p.base_price),
            "is_active": p.is_active,
            "category_name": p.category.name if p.category else None,
            "variants_count": len(p.variants),
            "primary_image": item.primary_image,
            "collections": [c.name for c in p.collections]
        })

    return {
        "items": items,
        "total": total,
        "page": page,
        "limit": limit
    }

@router.post("/products")
def admin_create_product(
    data: ProductCreate,
    db: Session = Depends(get_db),
    current_user: AdminUser = Depends(get_current_admin)
):
    try:
        final_slug = ensure_unique_product_slug(db, data.slug, data.name)

        product = Product(
            name=data.name.strip(),
            slug=final_slug,
            description=data.description,
            category_id=data.category_id,
            base_price=data.base_price,
            is_active=data.is_active
        )

        if data.collection_ids:
            collections = db.query(CollectionEdit).filter(CollectionEdit.id.in_(data.collection_ids)).all()
            product.collections = collections

        db.add(product)
        db.flush()

        # Add variants
        for v in data.variants:
            raw_sku = v.sku or f"{final_slug.upper()[:8]}-{v.purity}-{v.metal_colour[:2].upper()}"
            unique_sku = ensure_unique_sku(db, raw_sku)
            variant = ProductVariant(
                product_id=product.id,
                purity=v.purity,
                metal_colour=v.metal_colour,
                price=v.price,
                stock_quantity=v.stock_quantity,
                sku=unique_sku
            )
            db.add(variant)
            db.flush()

            for img in v.images:
                image = ProductImage(
                    variant_id=variant.id,
                    image_url=img.image_url,
                    sort_order=img.sort_order,
                    alt_text=img.alt_text or f"{product.name} {v.purity} {v.metal_colour}"
                )
                db.add(image)

        db.commit()
        db.refresh(product)
        return {"status": "success", "id": product.id, "slug": product.slug}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=f"Failed to create product: {str(e)}")

@router.get("/products/{id}", response_model=ProductDetailSchema)
def admin_get_product(
    id: int,
    db: Session = Depends(get_db),
    current_user: AdminUser = Depends(get_current_admin)
):
    product = db.query(Product).filter(Product.id == id).options(
        joinedload(Product.category),
        joinedload(Product.collections),
        joinedload(Product.variants).joinedload(ProductVariant.images)
    ).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    # Serialize
    variants_data = []
    for v in product.variants:
        imgs = [ProductImageSchema(id=img.id, variant_id=img.variant_id, image_url=img.image_url, sort_order=img.sort_order, alt_text=img.alt_text) for img in v.images]
        variants_data.append(ProductVariantSchema(
            id=v.id,
            product_id=v.product_id,
            purity=v.purity,
            metal_colour=v.metal_colour,
            price=float(v.price),
            stock_quantity=v.stock_quantity,
            sku=v.sku,
            images=imgs
        ))

    cat_data = CategorySchema.from_orm(product.category) if product.category else None
    cols_data = [CollectionSchema.from_orm(c) for c in product.collections]

    return ProductDetailSchema(
        id=product.id,
        name=product.name,
        slug=product.slug,
        description=product.description,
        category=cat_data,
        collections=cols_data,
        base_price=float(product.base_price),
        is_active=product.is_active,
        created_at=product.created_at,
        updated_at=product.updated_at,
        variants=variants_data
    )

@router.put("/products/{id}")
def admin_update_product(
    id: int,
    data: ProductUpdate,
    db: Session = Depends(get_db),
    current_user: AdminUser = Depends(get_current_admin)
):
    product = db.query(Product).filter(Product.id == id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    try:
        if data.name is not None and data.name.strip():
            product.name = data.name.strip()
        if data.slug is not None and data.slug.strip():
            product.slug = ensure_unique_product_slug(db, data.slug, product.name, product_id=id)
        elif data.name is not None and not product.slug:
            product.slug = ensure_unique_product_slug(db, data.name, data.name, product_id=id)

        if data.description is not None:
            product.description = data.description
        if data.category_id is not None:
            product.category_id = data.category_id
        if data.base_price is not None:
            product.base_price = data.base_price
        if data.is_active is not None:
            product.is_active = data.is_active
        if data.collection_ids is not None:
            collections = db.query(CollectionEdit).filter(CollectionEdit.id.in_(data.collection_ids)).all()
            product.collections = collections

        db.commit()
        db.refresh(product)
        return {"status": "success", "message": "Product updated", "slug": product.slug}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=f"Failed to update product: {str(e)}")

@router.delete("/products/{id}")
def admin_delete_product(
    id: int,
    db: Session = Depends(get_db),
    current_user: AdminUser = Depends(get_current_admin)
):
    product = db.query(Product).filter(Product.id == id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    db.delete(product)
    db.commit()
    return {"status": "success", "message": "Product deleted"}

# Variant management
@router.post("/products/{id}/variants", response_model=ProductVariantSchema)
def admin_add_variant(
    id: int,
    data: ProductVariantCreate,
    db: Session = Depends(get_db),
    current_user: AdminUser = Depends(get_current_admin)
):
    product = db.query(Product).filter(Product.id == id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    try:
        raw_sku = data.sku or f"RDJ-{id}-{data.purity}-{data.metal_colour[:2].upper()}"
        unique_sku = ensure_unique_sku(db, raw_sku)
        variant = ProductVariant(
            product_id=id,
            purity=data.purity,
            metal_colour=data.metal_colour,
            price=data.price,
            stock_quantity=data.stock_quantity,
            sku=unique_sku
        )
        db.add(variant)
        db.flush()

        for img in data.images:
            image = ProductImage(
                variant_id=variant.id,
                image_url=img.image_url,
                sort_order=img.sort_order,
                alt_text=img.alt_text or f"{product.name} {data.purity} {data.metal_colour}"
            )
            db.add(image)
        db.commit()
        db.refresh(variant)
        return ProductVariantSchema.from_orm(variant)
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=f"Failed to add variant: {str(e)}")

@router.delete("/variants/{variant_id}")
def admin_delete_variant(
    variant_id: int,
    db: Session = Depends(get_db),
    current_user: AdminUser = Depends(get_current_admin)
):
    v = db.query(ProductVariant).filter(ProductVariant.id == variant_id).first()
    if not v:
        raise HTTPException(status_code=404, detail="Variant not found")
    db.delete(v)
    db.commit()
    return {"status": "success", "message": "Variant deleted"}

# Image upload & management
@router.post("/variants/{variant_id}/images", response_model=ProductImageSchema)
def admin_add_image(
    variant_id: int,
    data: ProductImageCreate,
    db: Session = Depends(get_db),
    current_user: AdminUser = Depends(get_current_admin)
):
    img = ProductImage(
        variant_id=variant_id,
        image_url=data.image_url,
        sort_order=data.sort_order,
        alt_text=data.alt_text
    )
    db.add(img)
    db.commit()
    db.refresh(img)
    return ProductImageSchema.from_orm(img)

@router.delete("/images/{image_id}")
def admin_delete_image(
    image_id: int,
    db: Session = Depends(get_db),
    current_user: AdminUser = Depends(get_current_admin)
):
    img = db.query(ProductImage).filter(ProductImage.id == image_id).first()
    if not img:
        raise HTTPException(status_code=404, detail="Image not found")
    db.delete(img)
    db.commit()
    return {"status": "success", "message": "Image deleted"}

@router.put("/variants/{variant_id}/images/{image_id}/make-cover")
def admin_make_cover_image(
    variant_id: int,
    image_id: int,
    db: Session = Depends(get_db),
    current_user: AdminUser = Depends(get_current_admin)
):
    target_img = db.query(ProductImage).filter(
        ProductImage.id == image_id,
        ProductImage.variant_id == variant_id
    ).first()
    if not target_img:
        raise HTTPException(status_code=404, detail="Image not found on variant")

    variant_images = db.query(ProductImage).filter(
        ProductImage.variant_id == variant_id
    ).order_by(ProductImage.sort_order).all()

    target_img.sort_order = 1
    order = 2
    for img in variant_images:
        if img.id != image_id:
            img.sort_order = order
            order += 1

    db.commit()
    return {"status": "success", "message": "Cover image updated successfully"}

@router.put("/variants/{variant_id}", response_model=ProductVariantSchema)
def admin_update_variant(
    variant_id: int,
    data: ProductVariantUpdate,
    db: Session = Depends(get_db),
    current_user: AdminUser = Depends(get_current_admin)
):
    v = db.query(ProductVariant).filter(ProductVariant.id == variant_id).first()
    if not v:
        raise HTTPException(status_code=404, detail="Variant not found")
    try:
        if data.purity is not None:
            v.purity = data.purity
        if data.metal_colour is not None:
            v.metal_colour = data.metal_colour
        if data.price is not None:
            v.price = data.price
        if data.stock_quantity is not None:
            v.stock_quantity = data.stock_quantity
        if data.sku is not None:
            v.sku = ensure_unique_sku(db, data.sku, variant_id=variant_id)
        db.commit()
        db.refresh(v)
        return ProductVariantSchema.from_orm(v)
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=f"Failed to update variant: {str(e)}")

# Category Management
@router.get("/categories", response_model=List[CategorySchema])
def admin_list_categories(
    db: Session = Depends(get_db),
    current_user: AdminUser = Depends(get_current_admin)
):
    categories = db.query(Category).order_by(Category.id.asc()).all()
    results = []
    for cat in categories:
        count = db.query(func.count(Product.id)).filter(
            Product.category_id == cat.id
        ).scalar()
        results.append(CategorySchema(
            id=cat.id,
            name=cat.name,
            slug=cat.slug,
            description=cat.description,
            banner_image=cat.banner_image,
            product_count=count or 0
        ))
    return results

@router.get("/categories/{id}", response_model=CategorySchema)
def admin_get_category(
    id: int,
    db: Session = Depends(get_db),
    current_user: AdminUser = Depends(get_current_admin)
):
    cat = db.query(Category).filter(Category.id == id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    count = db.query(func.count(Product.id)).filter(
        Product.category_id == cat.id
    ).scalar()
    return CategorySchema(
        id=cat.id,
        name=cat.name,
        slug=cat.slug,
        description=cat.description,
        banner_image=cat.banner_image,
        product_count=count or 0
    )

@router.post("/categories", response_model=CategorySchema)
def admin_create_category(
    data: CategoryCreate,
    db: Session = Depends(get_db),
    current_user: AdminUser = Depends(get_current_admin)
):
    name_clean = data.name.strip()
    if not name_clean:
        raise HTTPException(status_code=400, detail="Category name cannot be empty")

    # Enforce unique category name (case-insensitive)
    existing_name = db.query(Category).filter(func.lower(Category.name) == func.lower(name_clean)).first()
    if existing_name:
        raise HTTPException(status_code=400, detail=f"Category '{existing_name.name}' already exists")

    slug = ensure_unique_category_slug(db, data.slug or slugify(name_clean), fallback_name=name_clean)
    cat = Category(
        name=name_clean,
        slug=slug,
        description=data.description.strip() if data.description else None,
        banner_image=data.banner_image.strip() if data.banner_image else None
    )
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return CategorySchema(
        id=cat.id,
        name=cat.name,
        slug=cat.slug,
        description=cat.description,
        banner_image=cat.banner_image,
        product_count=0
    )

@router.put("/categories/{id}", response_model=CategorySchema)
def admin_update_category(
    id: int,
    data: CategoryUpdate,
    db: Session = Depends(get_db),
    current_user: AdminUser = Depends(get_current_admin)
):
    cat = db.query(Category).filter(Category.id == id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")

    if data.name is not None:
        name_clean = data.name.strip()
        if not name_clean:
            raise HTTPException(status_code=400, detail="Category name cannot be empty")
        existing_name = db.query(Category).filter(
            func.lower(Category.name) == func.lower(name_clean),
            Category.id != id
        ).first()
        if existing_name:
            raise HTTPException(status_code=400, detail=f"Category '{existing_name.name}' already exists")
        cat.name = name_clean
        cat.slug = ensure_unique_category_slug(db, data.slug or slugify(name_clean), fallback_name=name_clean, category_id=cat.id)
    elif data.slug is not None:
        cat.slug = ensure_unique_category_slug(db, data.slug, fallback_name=cat.name, category_id=cat.id)

    if data.description is not None:
        cat.description = data.description.strip() if data.description.strip() else None
    if data.banner_image is not None:
        cat.banner_image = data.banner_image.strip() if data.banner_image.strip() else None

    db.commit()
    db.refresh(cat)

    count = db.query(func.count(Product.id)).filter(
        Product.category_id == cat.id
    ).scalar()
    return CategorySchema(
        id=cat.id,
        name=cat.name,
        slug=cat.slug,
        description=cat.description,
        banner_image=cat.banner_image,
        product_count=count or 0
    )

@router.delete("/categories/{id}")
def admin_delete_category(
    id: int,
    db: Session = Depends(get_db),
    current_user: AdminUser = Depends(get_current_admin)
):
    cat = db.query(Category).filter(Category.id == id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")

    # Detach products safely so no products are deleted
    db.query(Product).filter(Product.category_id == id).update({"category_id": None})
    cat_name = cat.name
    db.delete(cat)
    db.commit()
    return {"status": "success", "message": f"Category '{cat_name}' deleted successfully"}

DEFAULT_PURITIES = ['14kt', '18kt', '22kt', '24kt', '9kt']
DEFAULT_METAL_COLOURS = [
    {"name": "Yellow Gold", "color_code": "#E5C158"},
    {"name": "Rose Gold", "color_code": "#E0A899"},
    {"name": "White Gold", "color_code": "#DCDCDC"}
]

def ensure_seed_purities(db: Session):
    if db.query(GoldPurity).count() == 0:
        for p in DEFAULT_PURITIES:
            db.add(GoldPurity(name=p))
        db.commit()

def ensure_seed_metal_colours(db: Session):
    if db.query(MetalColour).count() == 0:
        for c in DEFAULT_METAL_COLOURS:
            db.add(MetalColour(name=c["name"], color_code=c["color_code"], hex_code=c["color_code"]))
        db.commit()

# Gold Purity CRUD (Single Field: Name, with Uniqueness Check)
@router.get("/purities", response_model=List[PuritySchema])
def admin_list_purities(db: Session = Depends(get_db), current_user: AdminUser = Depends(get_current_admin)):
    ensure_seed_purities(db)
    return db.query(GoldPurity).order_by(GoldPurity.id.asc()).all()

@router.post("/purities", response_model=PuritySchema)
def admin_create_purity(data: PurityCreate, db: Session = Depends(get_db), current_user: AdminUser = Depends(get_current_admin)):
    clean = data.name.strip()
    if not clean:
        raise HTTPException(status_code=400, detail="Gold purity name cannot be empty")
    existing = db.query(GoldPurity).filter(func.lower(GoldPurity.name) == func.lower(clean)).first()
    if existing:
        raise HTTPException(status_code=400, detail=f"Gold Purity '{existing.name}' already exists")
    purity = GoldPurity(name=clean)
    db.add(purity)
    db.commit()
    db.refresh(purity)
    return purity

@router.put("/purities/{id}", response_model=PuritySchema)
def admin_update_purity(id: int, data: PurityUpdate, db: Session = Depends(get_db), current_user: AdminUser = Depends(get_current_admin)):
    purity = db.query(GoldPurity).filter(GoldPurity.id == id).first()
    if not purity:
        raise HTTPException(status_code=404, detail="Gold purity not found")
    clean = data.name.strip()
    if not clean:
        raise HTTPException(status_code=400, detail="Gold purity name cannot be empty")
    existing = db.query(GoldPurity).filter(func.lower(GoldPurity.name) == func.lower(clean), GoldPurity.id != id).first()
    if existing:
        raise HTTPException(status_code=400, detail=f"Gold Purity '{existing.name}' already exists")
    purity.name = clean
    db.commit()
    db.refresh(purity)
    return purity

@router.delete("/purities/{id}")
def admin_delete_purity(id: int, db: Session = Depends(get_db), current_user: AdminUser = Depends(get_current_admin)):
    purity = db.query(GoldPurity).filter(GoldPurity.id == id).first()
    if not purity:
        raise HTTPException(status_code=404, detail="Gold purity not found")
    name = purity.name
    db.delete(purity)
    db.commit()
    return {"status": "success", "message": f"Gold Purity '{name}' deleted successfully"}


# Metal Colour CRUD (Single Field: Name, with Uniqueness Check)
@router.get("/metal-colours", response_model=List[MetalColourSchema])
def admin_list_metal_colours(db: Session = Depends(get_db), current_user: AdminUser = Depends(get_current_admin)):
    ensure_seed_metal_colours(db)
    return db.query(MetalColour).order_by(MetalColour.id.asc()).all()

@router.post("/metal-colours", response_model=MetalColourSchema)
def admin_create_metal_colour(data: MetalColourCreate, db: Session = Depends(get_db), current_user: AdminUser = Depends(get_current_admin)):
    clean = data.name.strip()
    if not clean:
        raise HTTPException(status_code=400, detail="Metal colour name cannot be empty")
    existing = db.query(MetalColour).filter(func.lower(MetalColour.name) == func.lower(clean)).first()
    if existing:
        raise HTTPException(status_code=400, detail=f"Metal Colour '{existing.name}' already exists")
    
    # Choose colour code (provided or smart default)
    code = (data.color_code or data.hex_code or "").strip()
    if not code:
        lower = clean.lower()
        if "rose" in lower or "pink" in lower:
            code = "#E0A899"
        elif "white" in lower or "silver" in lower or "platinum" in lower:
            code = "#DCDCDC"
        elif "champagne" in lower:
            code = "#F7E7CE"
        elif "bronze" in lower:
            code = "#CD7F32"
        elif "black" in lower:
            code = "#2B2B2B"
        else:
            code = "#E5C158"

    col = MetalColour(name=clean, color_code=code, hex_code=code)
    db.add(col)
    db.commit()
    db.refresh(col)
    return col

@router.put("/metal-colours/{id}", response_model=MetalColourSchema)
def admin_update_metal_colour(id: int, data: MetalColourUpdate, db: Session = Depends(get_db), current_user: AdminUser = Depends(get_current_admin)):
    col = db.query(MetalColour).filter(MetalColour.id == id).first()
    if not col:
        raise HTTPException(status_code=404, detail="Metal colour not found")
    if data.name is not None:
        clean = data.name.strip()
        if not clean:
            raise HTTPException(status_code=400, detail="Metal colour name cannot be empty")
        existing = db.query(MetalColour).filter(func.lower(MetalColour.name) == func.lower(clean), MetalColour.id != id).first()
        if existing:
            raise HTTPException(status_code=400, detail=f"Metal Colour '{existing.name}' already exists")
        col.name = clean
    if data.color_code is not None or data.hex_code is not None:
        code = (data.color_code or data.hex_code).strip()
        if code:
            col.color_code = code
            col.hex_code = code
    db.commit()
    db.refresh(col)
    return col

@router.delete("/metal-colours/{id}")
def admin_delete_metal_colour(id: int, db: Session = Depends(get_db), current_user: AdminUser = Depends(get_current_admin)):
    col = db.query(MetalColour).filter(MetalColour.id == id).first()
    if not col:
        raise HTTPException(status_code=404, detail="Metal colour not found")
    name = col.name
    db.delete(col)
    db.commit()
    return {"status": "success", "message": f"Metal Colour '{name}' deleted successfully"}

# Collection / Curated Edits management
@router.get("/collections", response_model=List[CollectionSchema])
def admin_list_collections(
    db: Session = Depends(get_db),
    current_user: AdminUser = Depends(get_current_admin)
):
    cols = db.query(CollectionEdit).order_by(CollectionEdit.id.asc()).all()
    results = []
    for col in cols:
        count = db.query(func.count(product_collection.c.product_id)).join(
            Product, Product.id == product_collection.c.product_id
        ).filter(
            product_collection.c.collection_edit_id == col.id,
            Product.is_active == True
        ).scalar()
        results.append(CollectionSchema(
            id=col.id,
            name=col.name,
            slug=col.slug,
            description=col.description,
            banner_image=col.banner_image,
            product_count=count or 0
        ))
    return results

@router.post("/collections", response_model=CollectionSchema)
def admin_create_collection(
    data: CollectionCreate,
    db: Session = Depends(get_db),
    current_user: AdminUser = Depends(get_current_admin)
):
    existing = db.query(CollectionEdit).filter(CollectionEdit.slug == data.slug).first()
    if existing:
        raise HTTPException(status_code=400, detail="A collection with this slug already exists")
    col = CollectionEdit(
        name=data.name,
        slug=data.slug,
        description=data.description,
        banner_image=data.banner_image
    )
    db.add(col)
    db.commit()
    db.refresh(col)
    return CollectionSchema(
        id=col.id,
        name=col.name,
        slug=col.slug,
        description=col.description,
        banner_image=col.banner_image,
        product_count=0
    )

@router.put("/collections/{id}", response_model=CollectionSchema)
def admin_update_collection(
    id: int,
    data: CollectionUpdate,
    db: Session = Depends(get_db),
    current_user: AdminUser = Depends(get_current_admin)
):
    col = db.query(CollectionEdit).filter(CollectionEdit.id == id).first()
    if not col:
        raise HTTPException(status_code=404, detail="Collection not found")
    if data.name is not None:
        col.name = data.name
    if data.slug is not None:
        col.slug = data.slug
    if data.description is not None:
        col.description = data.description
    if data.banner_image is not None:
        col.banner_image = data.banner_image
    db.commit()
    db.refresh(col)
    count = db.query(func.count(product_collection.c.product_id)).filter(
        product_collection.c.collection_edit_id == col.id
    ).scalar()
    return CollectionSchema(
        id=col.id,
        name=col.name,
        slug=col.slug,
        description=col.description,
        banner_image=col.banner_image,
        product_count=count or 0
    )

@router.delete("/collections/{id}")
def admin_delete_collection(
    id: int,
    db: Session = Depends(get_db),
    current_user: AdminUser = Depends(get_current_admin)
):
    col = db.query(CollectionEdit).filter(CollectionEdit.id == id).first()
    if not col:
        raise HTTPException(status_code=404, detail="Collection not found")
    db.delete(col)
    db.commit()
    return {"status": "success", "message": "Collection deleted"}

MAX_IMAGE_SIZE = 10 * 1024 * 1024   # 10 Megabytes for images
MAX_VIDEO_SIZE = 100 * 1024 * 1024  # 100 Megabytes for videos

IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".gif"}
VIDEO_EXTENSIONS = {".mp4", ".webm", ".mov", ".m4v"}
ALLOWED_EXTENSIONS = IMAGE_EXTENSIONS | VIDEO_EXTENSIONS

MEDIA_CONTENT_TYPES = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".gif": "image/gif",
    ".mp4": "video/mp4",
    ".m4v": "video/x-m4v",
    ".mov": "video/quicktime",
    ".webm": "video/webm",
}

def verify_media_content(header: bytes, ext: str) -> bool:
    if ext in (".jpg", ".jpeg"):
        return header.startswith(b"\xff\xd8\xff")
    elif ext == ".png":
        return header.startswith(b"\x89PNG\r\n\x1a\n")
    elif ext == ".gif":
        return header.startswith(b"GIF87a") or header.startswith(b"GIF89a")
    elif ext == ".webp":
        return header.startswith(b"RIFF") and len(header) >= 12 and header[8:12] == b"WEBP"
    elif ext in (".mp4", ".m4v"):
        # ISO Base Media File Format: length (4 bytes), then 'ftyp'
        return len(header) >= 8 and (header[4:8] == b"ftyp" or header.startswith(b"\x00\x00\x00"))
    elif ext == ".mov":
        # QuickTime / ISO BMFF container
        return len(header) >= 8 and (
            header[4:8] in (b"ftyp", b"moov", b"mdat", b"wide", b"free", b"skip")
            or header.startswith(b"\x00\x00\x00")
        )
    elif ext == ".webm":
        # Matroska / WebM EBML element identifier
        return header.startswith(b"\x1a\x45\xdf\xa3")
    return False

@router.post("/upload")
async def admin_upload_file(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: AdminUser = Depends(get_current_admin)
):
    os.makedirs(settings.MEDIA_DIR, exist_ok=True)
    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid media format. Allowed formats: JPG, PNG, WEBP, GIF, MP4, WEBM, MOV."
        )

    # Read first 32 bytes for media signature/magic bytes verification
    header = await file.read(32)
    if not verify_media_content(header, ext):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File content does not match a valid media signature. Upload rejected."
        )

    is_video = ext in VIDEO_EXTENSIONS
    max_size = MAX_VIDEO_SIZE if is_video else MAX_IMAGE_SIZE
    size_label = "100MB" if is_video else "10MB"

    unique_filename = f"{uuid.uuid4().hex}{ext}"
    dest_path = os.path.join(settings.MEDIA_DIR, unique_filename)

    # Read chunks while strictly enforcing size limit (10MB for photos, 100MB for videos)
    chunks = [header]
    total_size = len(header)
    while True:
        chunk = await file.read(64 * 1024)  # 64KB chunks
        if not chunk:
            break
        total_size += len(chunk)
        if total_size > max_size:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail=f"File exceeds maximum allowed size limit of {size_label}."
            )
        chunks.append(chunk)

    file_bytes = b"".join(chunks)
    content_type = MEDIA_CONTENT_TYPES.get(ext, file.content_type or "application/octet-stream")

    # Persist in PostgreSQL so uploaded media survives ephemeral restarts/redeploys on Render
    media_record = MediaFile(
        filename=unique_filename,
        content_type=content_type,
        data=file_bytes,
        size_bytes=total_size,
    )
    db.add(media_record)
    db.commit()

    # Also write to local disk cache for fast serving
    with open(dest_path, "wb") as buffer:
        buffer.write(file_bytes)

    return {
        "status": "success",
        "url": f"/uploads/{unique_filename}",
        "filename": unique_filename,
        "is_video": is_video,
        "size_bytes": total_size
    }

# Company Info update
@router.put("/company-info", response_model=CompanyInfoSchema)
def admin_update_company_info(
    data: CompanyInfoUpdate,
    db: Session = Depends(get_db),
    current_user: AdminUser = Depends(get_current_admin)
):
    info = db.query(CompanyInfo).first()
    if not info:
        info = CompanyInfo()
        db.add(info)

    if data.brand_name is not None:
        info.brand_name = data.brand_name
    if data.tagline is not None:
        info.tagline = data.tagline
    if data.about_text is not None:
        info.about_text = data.about_text
    if data.mission_text is not None:
        info.mission_text = data.mission_text
    if data.heritage_text is not None:
        info.heritage_text = data.heritage_text
    if data.about_title is not None:
        info.about_title = data.about_title
    if data.about_subtitle is not None:
        info.about_subtitle = data.about_subtitle
    if data.about_image is not None:
        info.about_image = data.about_image
    if data.contact_phone is not None:
        info.contact_phone = data.contact_phone
    if data.contact_whatsapp is not None:
        info.contact_whatsapp = data.contact_whatsapp
    if data.contact_email is not None:
        info.contact_email = data.contact_email
    if data.address is not None:
        info.address = data.address
    if data.social_links is not None:
        info.social_links = data.social_links

    db.commit()
    db.refresh(info)
    return info
