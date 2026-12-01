from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database import get_db
from app.models import Category, Product
from app.schemas import CategorySchema

router = APIRouter(prefix="/api/categories", tags=["Categories"])

@router.get("", response_model=List[CategorySchema])
def get_categories(db: Session = Depends(get_db)):
    categories = db.query(Category).order_by(Category.name.asc()).all()
    results = []
    for cat in categories:
        count = db.query(func.count(Product.id)).filter(
            Product.category_id == cat.id,
            Product.is_active == True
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

@router.get("/{slug}", response_model=CategorySchema)
def get_category_by_slug(slug: str, db: Session = Depends(get_db)):
    clean_slug = slug.strip().lower()

    # Handle composite Chains & Mangalsutras category
    if clean_slug in COMBINED_CHAIN_MANGALSUTRA_SLUGS:
        chain_cats = db.query(Category).filter(Category.slug.in_(["chain", "mangalsutra"])).all()
        cat_ids = [c.id for c in chain_cats]
        count = db.query(func.count(Product.id)).filter(
            Product.category_id.in_(cat_ids),
            Product.is_active == True
        ).scalar() if cat_ids else 0

        banner = next((c.banner_image for c in chain_cats if c.banner_image), "https://images.unsplash.com/photo-1573408301185-9146fe634ad0?auto=format&fit=crop&w=1200&q=80")

        return CategorySchema(
            id=0,
            name="Chains & Mangalsutras",
            slug="chain-mangalsutra",
            description="Exquisite Italian-finish gold chains and auspicious diamond mangalsutras crafted for daily grace and timeless devotion.",
            banner_image=banner,
            product_count=count or 0
        )

    # Check direct match or alias
    target_slug = CATEGORY_SLUG_ALIASES.get(clean_slug, clean_slug)
    cat = db.query(Category).filter(Category.slug == target_slug).first()
    if not cat:
        # Fallback case-insensitive name match
        cat = db.query(Category).filter(Category.name.ilike(clean_slug)).first()

    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")

    count = db.query(func.count(Product.id)).filter(
        Product.category_id == cat.id,
        Product.is_active == True
    ).scalar()
    return CategorySchema(
        id=cat.id,
        name=cat.name,
        slug=cat.slug,
        description=cat.description,
        banner_image=cat.banner_image,
        product_count=count or 0
    )
