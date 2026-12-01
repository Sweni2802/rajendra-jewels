from typing import List, Optional, Any, Dict
from pydantic import BaseModel
from datetime import datetime


# Category schemas
class CategoryBase(BaseModel):
    name: str
    slug: Optional[str] = None
    description: Optional[str] = None
    banner_image: Optional[str] = None

class CategoryCreate(CategoryBase):
    pass

class CategoryUpdate(BaseModel):
    name: Optional[str] = None
    slug: Optional[str] = None
    description: Optional[str] = None
    banner_image: Optional[str] = None


class CategorySchema(CategoryBase):
    id: int
    product_count: Optional[int] = 0

    class Config:
        from_attributes = True

# Collection schemas
class CollectionBase(BaseModel):
    name: str
    slug: str
    description: Optional[str] = None
    banner_image: Optional[str] = None

class CollectionCreate(CollectionBase):
    pass

class CollectionUpdate(BaseModel):
    name: Optional[str] = None
    slug: Optional[str] = None
    description: Optional[str] = None
    banner_image: Optional[str] = None

class CollectionSchema(CollectionBase):
    id: int
    product_count: Optional[int] = 0

    class Config:
        from_attributes = True

# Product Image schemas
class ProductImageBase(BaseModel):
    image_url: str
    sort_order: int = 0
    alt_text: Optional[str] = None

class ProductImageCreate(ProductImageBase):
    pass

class ProductImageSchema(ProductImageBase):
    id: int
    variant_id: int

    class Config:
        from_attributes = True

# Gold Purity schemas
class PurityBase(BaseModel):
    name: str

class PurityCreate(PurityBase):
    pass

class PurityUpdate(BaseModel):
    name: str

class PuritySchema(PurityBase):
    id: int

    class Config:
        from_attributes = True

# Metal Colour schemas
class MetalColourBase(BaseModel):
    name: str
    color_code: Optional[str] = '#E5C158'
    hex_code: Optional[str] = '#E5C158'

class MetalColourCreate(BaseModel):
    name: str
    color_code: Optional[str] = '#E5C158'
    hex_code: Optional[str] = None

class MetalColourUpdate(BaseModel):
    name: Optional[str] = None
    color_code: Optional[str] = None
    hex_code: Optional[str] = None

class MetalColourSchema(BaseModel):
    id: int
    name: str
    color_code: Optional[str] = '#E5C158'
    hex_code: Optional[str] = '#E5C158'

    class Config:
        from_attributes = True

# Product Variant schemas
class ProductVariantBase(BaseModel):
    purity: str # '18kt', '14kt', '9kt'
    metal_colour: str # 'Yellow Gold', 'White Gold', 'Rose Gold'
    price: float
    stock_quantity: int = 10
    sku: str

class ProductVariantCreate(ProductVariantBase):
    images: List[ProductImageCreate] = []

class ProductVariantUpdate(BaseModel):
    purity: Optional[str] = None
    metal_colour: Optional[str] = None
    price: Optional[float] = None
    stock_quantity: Optional[int] = None
    sku: Optional[str] = None

class ProductVariantSchema(ProductVariantBase):
    id: int
    product_id: int
    images: List[ProductImageSchema] = []

    class Config:
        from_attributes = True

# Product schemas
class ProductBase(BaseModel):
    name: str
    slug: str
    description: Optional[str] = None
    category_id: Optional[int] = None
    base_price: float
    is_active: bool = True

class ProductCreate(ProductBase):
    collection_ids: List[int] = []
    variants: List[ProductVariantCreate] = []

class ProductUpdate(BaseModel):
    name: Optional[str] = None
    slug: Optional[str] = None
    description: Optional[str] = None
    category_id: Optional[int] = None
    base_price: Optional[float] = None
    is_active: Optional[bool] = None
    collection_ids: Optional[List[int]] = None

# Product List item (compact for grids)
class ProductListSchema(BaseModel):
    id: int
    name: str
    slug: str
    description: Optional[str] = None
    category_name: Optional[str] = None
    category_slug: Optional[str] = None
    base_price: float
    min_price: float
    max_price: float
    primary_image: Optional[str] = None
    secondary_image: Optional[str] = None
    available_purities: List[str] = []
    available_colours: List[str] = []
    collections: List[str] = []
    is_active: bool = True

    class Config:
        from_attributes = True

# Product Detail
class ProductDetailSchema(BaseModel):
    id: int
    name: str
    slug: str
    description: Optional[str] = None
    category: Optional[CategorySchema] = None
    collections: List[CollectionSchema] = []
    base_price: float
    is_active: bool
    created_at: datetime
    updated_at: datetime
    variants: List[ProductVariantSchema] = []

    class Config:
        from_attributes = True

# Price range response
class PriceRangeSchema(BaseModel):
    min_price: float
    max_price: float
    suggested_chips: List[float] = []

# Company Info schemas
class CompanyInfoBase(BaseModel):
    brand_name: str
    tagline: str
    about_text: Optional[str] = None
    mission_text: Optional[str] = None
    heritage_text: Optional[str] = None
    about_title: Optional[str] = "Crafted With Meaning & Permanence"
    about_subtitle: Optional[str] = "OUR PHILOSOPHY"
    about_image: Optional[str] = None
    contact_phone: str
    contact_whatsapp: str
    contact_email: str
    address: str
    social_links: Dict[str, Any] = {}

class CompanyInfoUpdate(BaseModel):
    brand_name: Optional[str] = None
    tagline: Optional[str] = None
    about_text: Optional[str] = None
    mission_text: Optional[str] = None
    heritage_text: Optional[str] = None
    about_title: Optional[str] = None
    about_subtitle: Optional[str] = None
    about_image: Optional[str] = None
    contact_phone: Optional[str] = None
    contact_whatsapp: Optional[str] = None
    contact_email: Optional[str] = None
    address: Optional[str] = None
    social_links: Optional[Dict[str, Any]] = None

class CompanyInfoSchema(CompanyInfoBase):
    id: int

    class Config:
        from_attributes = True

# Wishlist schemas
class WishlistCreate(BaseModel):
    session_id: str
    product_id: int
    variant_id: Optional[int] = None

class WishlistItemSchema(BaseModel):
    id: int
    session_id: str
    product_id: int
    variant_id: Optional[int] = None
    product: ProductListSchema
    variant: Optional[ProductVariantSchema] = None
    created_at: datetime

    class Config:
        from_attributes = True

# Auth schemas
class LoginRequest(BaseModel):
    email: str
    password: str

class TokenSchema(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: Dict[str, Any]

class AdminUserCreate(BaseModel):
    email: str
    password: str
    role: str = "staff"

class AdminUserSchema(BaseModel):
    id: int
    email: str
    role: str
    created_at: datetime

    class Config:
        from_attributes = True

# Contact Inquiry
class ContactInquiryCreate(BaseModel):
    name: str
    email: str
    phone: Optional[str] = None
    subject: Optional[str] = None
    message: str

class ContactInquirySchema(ContactInquiryCreate):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

# Forgot Password schemas
class ForgotPasswordInfoResponse(BaseModel):
    masked_email: str
    cooldown_seconds: int = 300

class SendOtpResponse(BaseModel):
    message: str
    masked_email: str
    resend_available_in: int = 300
    mock_mode: bool = False
    dev_otp: Optional[str] = None

class VerifyOtpRequest(BaseModel):
    otp: str

class VerifyOtpResponse(BaseModel):
    message: str
    reset_token: str

class ResetPasswordRequest(BaseModel):
    reset_token: str
    new_password: str
    confirm_password: str

class ResetPasswordResponse(BaseModel):
    message: str

