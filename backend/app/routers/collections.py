from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database import get_db
from app.models import CollectionEdit, product_collection, Product
from app.schemas import CollectionSchema

router = APIRouter(prefix="/api/collections", tags=["Collections"])

@router.get("", response_model=List[CollectionSchema])
def get_collections(db: Session = Depends(get_db)):
    rows = (
        db.query(CollectionEdit, func.count(Product.id))
        .outerjoin(product_collection, product_collection.c.collection_edit_id == CollectionEdit.id)
        .outerjoin(Product, (Product.id == product_collection.c.product_id) & (Product.is_active == True))
        .group_by(CollectionEdit.id)
        .order_by(CollectionEdit.id.asc())
        .all()
    )
    return [
        CollectionSchema(
            id=col.id,
            name=col.name,
            slug=col.slug,
            description=col.description,
            banner_image=col.banner_image,
            product_count=count or 0,
        )
        for col, count in rows
    ]

@router.get("/{slug}", response_model=CollectionSchema)
def get_collection_by_slug(slug: str, db: Session = Depends(get_db)):
    col = db.query(CollectionEdit).filter(CollectionEdit.slug == slug).first()
    if not col:
        raise HTTPException(status_code=404, detail="Collection not found")
    count = db.query(func.count(product_collection.c.product_id)).join(
        Product, Product.id == product_collection.c.product_id
    ).filter(
        product_collection.c.collection_edit_id == col.id,
        Product.is_active == True
    ).scalar()
    return CollectionSchema(
        id=col.id,
        name=col.name,
        slug=col.slug,
        description=col.description,
        banner_image=col.banner_image,
        product_count=count or 0
    )
