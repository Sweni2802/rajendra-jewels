from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func, or_, desc, asc
from app.database import get_db
from app.models import Product, ProductVariant, ProductImage, Category, CollectionEdit, product_collection, MetalColour
from app.schemas import ProductListSchema, ProductDetailSchema, PriceRangeSchema, CategorySchema, CollectionSchema, ProductVariantSchema, ProductImageSchema, MetalColourSchema

router = APIRouter(prefix="/api/products", tags=["Products"])

def format_product_list_item(product: Product) -> ProductListSchema:
    # Compute min/max price across variants
    prices = [float(v.price) for v in product.variants] if product.variants else [float(product.base_price)]
    min_p = min(prices) if prices else float(product.base_price)
    max_p = max(prices) if prices else float(product.base_price)

    purities = sorted(list(set(v.purity for v in product.variants))) if product.variants else []
    colours = sorted(list(set(v.metal_colour for v in product.variants))) if product.variants else []
    collections = [c.name for c in product.collections]

    # Find primary and secondary images (honoring sort_order so cover image is first)
    all_imgs = []
    for v in product.variants:
        all_imgs.extend(v.images)
    all_imgs.sort(key=lambda img: img.sort_order)
    images = [img.image_url for img in all_imgs]
    
    primary_image = images[0] if len(images) > 0 else "https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=800&q=80"
    secondary_image = images[1] if len(images) > 1 else primary_image

    return ProductListSchema(
        id=product.id,
        name=product.name,
        slug=product.slug,
        description=product.description,
        category_name=product.category.name if product.category else None,
        category_slug=product.category.slug if product.category else None,
        base_price=float(product.base_price),
        min_price=min_p,
        max_price=max_p,
        primary_image=primary_image,
        secondary_image=secondary_image,
        available_purities=purities,
        available_colours=colours,
        collections=collections,
        is_active=product.is_active
    )

COMBINED_CHAIN_MANGALSUTRA_SLUGS = {
    "chain-mangalsutra",
    "chains-mangalsutras",
    "chain-maganlsutra",
    "chains-maganlsutras",
    "chains-and-mangalsutras",
    "chain-and-mangalsutra",
    "chain_mangalsutra",
    "chain_maganlsutra",
}

CATEGORY_SLUG_ALIASES = {
    "chains": "chain",
    "mangalsutras": "mangalsutra",
    "maganlsutra": "mangalsutra",
    "maganlsutras": "mangalsutra",
    "ring": "rings",
    "necklaces": "necklace",
    "earring": "earrings",
    "bracelet": "bracelets",
    "bangle": "bangles",
    "nosepins": "nosepin",
    "brooch": "brooches",
}

def resolve_category_filter(category_str: str) -> List[str]:
    raw_terms = [t.strip().lower() for t in category_str.split(",") if t.strip()]
    resolved_slugs = []
    for term in raw_terms:
        if term in COMBINED_CHAIN_MANGALSUTRA_SLUGS:
            resolved_slugs.extend(["chain", "mangalsutra"])
        else:
            resolved_slugs.append(CATEGORY_SLUG_ALIASES.get(term, term))
    return list(set(resolved_slugs))

@router.get("/metal-colours", response_model=List[MetalColourSchema])
def get_public_metal_colours(db: Session = Depends(get_db)):
    return db.query(MetalColour).order_by(MetalColour.id.asc()).all()

@router.get("/price-range", response_model=PriceRangeSchema)
def get_price_range(
    category: Optional[str] = None,
    collection: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(ProductVariant.price).join(Product, Product.id == ProductVariant.product_id).filter(Product.is_active == True)

    if category:
        target_cats = resolve_category_filter(category)
        cat_conditions = []
        for t in target_cats:
            cat_conditions.append(Category.slug == t)
            cat_conditions.append(Category.name.ilike(t))
        query = query.join(Category, Category.id == Product.category_id).filter(or_(*cat_conditions))

    if collection:
        query = query.join(product_collection, product_collection.c.product_id == Product.id)\
                     .join(CollectionEdit, CollectionEdit.id == product_collection.c.collection_edit_id)\
                     .filter(or_(CollectionEdit.slug == collection.lower(), CollectionEdit.name.ilike(f"%{collection}%")))

    prices = [float(p[0]) for p in query.all()]
    if not prices:
        return PriceRangeSchema(min_price=20000, max_price=200000, suggested_chips=[25000, 35000, 50000, 75000, 100000])

    min_price = min(prices)
    max_price = max(prices)

    # Generate 4-5 dynamic chips based on range
    step = (max_price - min_price) / 5
    if step < 5000:
        step = 5000
    chips = []
    curr = round(min_price / 5000) * 5000
    if curr == 0:
        curr = 10000
    while curr < max_price and len(chips) < 5:
        chips.append(curr)
        curr += round(step / 5000) * 5000

    return PriceRangeSchema(
        min_price=min_price,
        max_price=max_price,
        suggested_chips=chips
    )

@router.get("")
def list_products(
    category: Optional[str] = None,
    collection: Optional[str] = None,
    purity: Optional[str] = None, # can be comma separated e.g. 18kt,14kt
    colour: Optional[str] = None, # can be comma separated e.g. yellow,rose
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    sort: Optional[str] = Query("newest", pattern="^(price_asc|price_desc|newest|popular|asc|desc|name_asc|name_desc)$"),
    search: Optional[str] = None,
    page: int = Query(1, ge=1),
    limit: int = Query(24, ge=1, le=100),
    db: Session = Depends(get_db)
):
    query = db.query(Product).filter(Product.is_active == True)

    # Category filter
    if category:
        target_cats = resolve_category_filter(category)
        cat_conditions = []
        for t in target_cats:
            cat_conditions.append(Category.slug == t)
            cat_conditions.append(Category.name.ilike(t))
        query = query.join(Category, Category.id == Product.category_id).filter(or_(*cat_conditions))

    # Collection Edit filter
    if collection:
        collection_clean = collection.strip().lower()
        query = query.join(product_collection, product_collection.c.product_id == Product.id)\
                     .join(CollectionEdit, CollectionEdit.id == product_collection.c.collection_edit_id)\
                     .filter(or_(CollectionEdit.slug == collection_clean, CollectionEdit.name.ilike(f"%{collection_clean}%")))

    # Purity filter
    if purity:
        purity_list = [p.strip() for p in purity.split(",") if p.strip()]
        if purity_list:
            query = query.filter(Product.variants.any(ProductVariant.purity.in_(purity_list)))

    # Metal colour filter
    if colour:
        colour_terms = [c.strip().lower() for c in colour.split(",") if c.strip()]
        colour_conditions = []
        for c in colour_terms:
            colour_conditions.append(ProductVariant.metal_colour.ilike(f"%{c}%"))
        if colour_conditions:
            query = query.filter(Product.variants.any(or_(*colour_conditions)))

    # Price filters
    if min_price is not None:
        query = query.filter(Product.variants.any(ProductVariant.price >= min_price))
    if max_price is not None:
        query = query.filter(Product.variants.any(ProductVariant.price <= max_price))

    # Search filter
    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(or_(
            Product.name.ilike(term),
            Product.description.ilike(term)
        ))

    # Sorting
    if sort == "price_asc":
        query = query.order_by(asc(Product.base_price))
    elif sort == "price_desc":
        query = query.order_by(desc(Product.base_price))
    elif sort in ("asc", "name_asc"):
        query = query.order_by(asc(Product.name), asc(Product.id))
    elif sort in ("desc", "name_desc"):
        query = query.order_by(desc(Product.name), desc(Product.id))
    else: # newest
        query = query.order_by(desc(Product.created_at), desc(Product.id))

    total = query.distinct().count()
    offset = (page - 1) * limit
    products = query.distinct().options(
        joinedload(Product.category),
        joinedload(Product.collections),
        joinedload(Product.variants).joinedload(ProductVariant.images)
    ).offset(offset).limit(limit).all()

    items = [format_product_list_item(p) for p in products]

    return {
        "items": items,
        "total": total,
        "page": page,
        "limit": limit,
        "pages": (total + limit - 1) // limit if limit > 0 else 1
    }

@router.get("/{slug}", response_model=ProductDetailSchema)
def get_product_detail(slug: str, db: Session = Depends(get_db)):
    product = db.query(Product).filter(
        Product.slug == slug,
        Product.is_active == True
    ).options(
        joinedload(Product.category),
        joinedload(Product.collections),
        joinedload(Product.variants).joinedload(ProductVariant.images)
    ).first()

    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    # Serialize variants and images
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

    cat_data = None
    if product.category:
        cat_data = CategorySchema(
            id=product.category.id,
            name=product.category.name,
            slug=product.category.slug,
            description=product.category.description,
            banner_image=product.category.banner_image,
            product_count=0
        )

    cols_data = [
        CollectionSchema(
            id=c.id,
            name=c.name,
            slug=c.slug,
            description=c.description,
            banner_image=c.banner_image,
            product_count=0
        ) for c in product.collections
    ]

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
