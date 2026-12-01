from datetime import datetime
from sqlalchemy import (
    Column, Integer, String, Text, Numeric, Boolean, DateTime, ForeignKey, Table, JSON, LargeBinary
)
from sqlalchemy.orm import relationship
from app.database import Base

# Many-to-many join table for Product and CollectionEdit
product_collection = Table(
    'product_collection',
    Base.metadata,
    Column('product_id', Integer, ForeignKey('products.id', ondelete='CASCADE'), primary_key=True),
    Column('collection_edit_id', Integer, ForeignKey('collection_edits.id', ondelete='CASCADE'), primary_key=True)
)

class Category(Base):
    __tablename__ = 'categories'

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    slug = Column(String(120), unique=True, index=True, nullable=False)
    description = Column(Text, nullable=True)
    banner_image = Column(String(500), nullable=True)

    products = relationship('Product', back_populates='category')

class CollectionEdit(Base):
    __tablename__ = 'collection_edits'

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    slug = Column(String(120), unique=True, index=True, nullable=False)
    description = Column(Text, nullable=True)
    banner_image = Column(String(500), nullable=True)

    products = relationship('Product', secondary=product_collection, back_populates='collections')

class Product(Base):
    __tablename__ = 'products'

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False, index=True)
    slug = Column(String(250), unique=True, index=True, nullable=False)
    description = Column(Text, nullable=True)
    category_id = Column(Integer, ForeignKey('categories.id', ondelete='SET NULL'), nullable=True, index=True)
    base_price = Column(Numeric(12, 2), nullable=False, default=0.0)
    is_active = Column(Boolean, default=True, index=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    category = relationship('Category', back_populates='products')
    collections = relationship('CollectionEdit', secondary=product_collection, back_populates='products')
    variants = relationship('ProductVariant', back_populates='product', cascade='all, delete-orphan')

class ProductVariant(Base):
    __tablename__ = 'product_variants'

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey('products.id', ondelete='CASCADE'), nullable=False)
    purity = Column(String(20), nullable=False) # '18kt', '14kt', '9kt'
    metal_colour = Column(String(30), nullable=False) # 'Yellow Gold', 'White Gold', 'Rose Gold'
    price = Column(Numeric(12, 2), nullable=False, index=True)
    stock_quantity = Column(Integer, default=10)
    sku = Column(String(100), unique=True, index=True, nullable=False)

    product = relationship('Product', back_populates='variants')
    images = relationship('ProductImage', back_populates='variant', cascade='all, delete-orphan', order_by='ProductImage.sort_order')

class ProductImage(Base):
    __tablename__ = 'product_images'

    id = Column(Integer, primary_key=True, index=True)
    variant_id = Column(Integer, ForeignKey('product_variants.id', ondelete='CASCADE'), nullable=False)
    image_url = Column(String(500), nullable=False)
    sort_order = Column(Integer, default=0)
    alt_text = Column(String(200), nullable=True)

    variant = relationship('ProductVariant', back_populates='images')

class CompanyInfo(Base):
    __tablename__ = 'company_info'

    id = Column(Integer, primary_key=True, index=True)
    brand_name = Column(String(100), default="Rajendra Diamond Jewels")
    tagline = Column(String(200), default="Jewellery That Turns Moments into Memories")
    about_text = Column(Text, nullable=True)
    mission_text = Column(Text, nullable=True)
    heritage_text = Column(Text, nullable=True)
    about_title = Column(String(200), default="Crafted With Meaning & Permanence")
    about_subtitle = Column(String(100), default="OUR PHILOSOPHY")
    about_image = Column(String(500), default="https://images.unsplash.com/photo-1573408301185-9146fe634ad0?auto=format&fit=crop&w=1000&q=80")
    contact_phone = Column(String(50), default="+91 9825541274")
    contact_whatsapp = Column(String(50), default="+91 9426632055")
    contact_email = Column(String(100), default="info@rajendradiamondjewels.com")
    address = Column(Text, default="1st floor opp Devkrupa Building, mahidharpura 395003, Surat")
    social_links = Column(JSON, default=lambda: {
        "instagram": "https://www.instagram.com/rajendra_jewels?knvt=MTU5MzE1NGVqbnYzdw==",
        "facebook": "https://www.facebook.com/share/1FkoRuRPej/"
    })

class WishlistItem(Base):
    __tablename__ = 'wishlist_items'

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(String(100), index=True, nullable=False)
    product_id = Column(Integer, ForeignKey('products.id', ondelete='CASCADE'), nullable=False)
    variant_id = Column(Integer, ForeignKey('product_variants.id', ondelete='CASCADE'), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    product = relationship('Product')
    variant = relationship('ProductVariant')

class AdminUser(Base):
    __tablename__ = 'admin_users'

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(150), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    role = Column(String(50), default="staff")
    created_at = Column(DateTime, default=datetime.utcnow)

class ContactInquiry(Base):
    __tablename__ = 'contact_inquiries'

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(150), nullable=False)
    phone = Column(String(50), nullable=True)
    subject = Column(String(200), nullable=True)
    message = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

class GoldPurity(Base):
    __tablename__ = 'gold_purities'

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(50), unique=True, index=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

class MetalColour(Base):
    __tablename__ = 'metal_colours'

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(50), unique=True, index=True, nullable=False)
    color_code = Column(String(20), nullable=True, default='#E5C158')
    hex_code = Column(String(20), nullable=True, default='#E5C158')
    created_at = Column(DateTime, default=datetime.utcnow)

class AdminPasswordReset(Base):
    __tablename__ = 'admin_password_resets'

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(150), index=True, nullable=False)
    hashed_otp = Column(String(255), nullable=False)
    attempts = Column(Integer, default=0, nullable=False)
    is_verified = Column(Boolean, default=False, nullable=False)
    is_used = Column(Boolean, default=False, nullable=False)
    expires_at = Column(DateTime, nullable=False)
    reset_token = Column(String(255), unique=True, index=True, nullable=True)
    reset_token_expires_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class MediaFile(Base):
    __tablename__ = 'media_files'

    id = Column(Integer, primary_key=True, index=True)
    filename = Column(String(255), unique=True, index=True, nullable=False)
    content_type = Column(String(100), nullable=False)
    data = Column(LargeBinary, nullable=False)
    size_bytes = Column(Integer, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

