from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload
from app.database import get_db
from app.models import WishlistItem, Product, ProductVariant
from app.schemas import WishlistCreate, WishlistItemSchema, ProductListSchema, ProductVariantSchema
from app.routers.products import format_product_list_item

router = APIRouter(prefix="/api/wishlist", tags=["Wishlist"])

@router.get("/{session_id}", response_model=List[WishlistItemSchema])
def get_wishlist(session_id: str, db: Session = Depends(get_db)):
    items = db.query(WishlistItem).filter(
        WishlistItem.session_id == session_id
    ).options(
        joinedload(WishlistItem.product).joinedload(Product.category),
        joinedload(WishlistItem.product).joinedload(Product.collections),
        joinedload(WishlistItem.product).joinedload(Product.variants).joinedload(ProductVariant.images),
        joinedload(WishlistItem.variant).joinedload(ProductVariant.images)
    ).all()

    results = []
    for item in items:
        if not item.product:
            continue
        p_schema = format_product_list_item(item.product)
        v_schema = None
        if item.variant:
            v_schema = ProductVariantSchema.from_orm(item.variant)
        results.append(WishlistItemSchema(
            id=item.id,
            session_id=item.session_id,
            product_id=item.product_id,
            variant_id=item.variant_id,
            product=p_schema,
            variant=v_schema,
            created_at=item.created_at
        ))
    return results

@router.post("")
def add_to_wishlist(payload: WishlistCreate, db: Session = Depends(get_db)):
    existing = db.query(WishlistItem).filter(
        WishlistItem.session_id == payload.session_id,
        WishlistItem.product_id == payload.product_id
    ).first()

    if existing:
        # If already in wishlist, remove it (toggle behavior)
        db.delete(existing)
        db.commit()
        return {"status": "removed", "product_id": payload.product_id}
    else:
        item = WishlistItem(
            session_id=payload.session_id,
            product_id=payload.product_id,
            variant_id=payload.variant_id
        )
        db.add(item)
        db.commit()
        return {"status": "added", "product_id": payload.product_id}

@router.delete("/{session_id}/{product_id}")
def remove_from_wishlist(session_id: str, product_id: int, db: Session = Depends(get_db)):
    existing = db.query(WishlistItem).filter(
        WishlistItem.session_id == session_id,
        WishlistItem.product_id == product_id
    ).first()
    if existing:
        db.delete(existing)
        db.commit()
    return {"status": "success", "message": "Item removed"}
