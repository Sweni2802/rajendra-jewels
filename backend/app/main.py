import os
from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from app.config import settings
from app.database import engine, Base, get_db
from app.models import MediaFile
from app.routers import categories, collections, products, company, wishlist, admin
from app.seed_data import seed_database

# Create tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Fine Jewellery E-Commerce API for Rajendra Diamond Jewels, Surat",
    version="1.0.0"
)

# GZip compression for API responses
app.add_middleware(GZipMiddleware, minimum_size=500)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve uploaded media from local disk cache or persistent DB storage
os.makedirs(settings.MEDIA_DIR, exist_ok=True)


@app.get("/uploads/{filename}")
def serve_uploaded_media(filename: str, db: Session = Depends(get_db)):
    safe_name = os.path.basename(filename)
    if safe_name != filename:
        raise HTTPException(status_code=400, detail="Invalid filename")

    local_path = os.path.join(settings.MEDIA_DIR, safe_name)
    if os.path.isfile(local_path):
        return FileResponse(
            local_path,
            headers={"Cache-Control": "public, max-age=31536000, immutable"},
        )

    media = db.query(MediaFile).filter(MediaFile.filename == safe_name).first()
    if not media:
        raise HTTPException(status_code=404, detail="Not Found")

    # Warm local disk cache so FileResponse can also support range requests cleanly
    os.makedirs(settings.MEDIA_DIR, exist_ok=True)
    with open(local_path, "wb") as f:
        f.write(media.data)

    return FileResponse(
        local_path,
        media_type=media.content_type,
        headers={"Cache-Control": "public, max-age=31536000, immutable"},
    )

# Include Routers
app.include_router(categories.router)
app.include_router(collections.router)
app.include_router(products.router)
app.include_router(company.router)
app.include_router(wishlist.router)
app.include_router(admin.router)

@app.on_event("startup")
def on_startup():
    # Automatically ensure metal_colours columns exist
    try:
        from sqlalchemy import text
        with engine.connect() as conn:
            for col in ['color_code', 'hex_code']:
                try:
                    conn.execute(text(f"ALTER TABLE metal_colours ADD COLUMN {col} VARCHAR(20) DEFAULT '#E5C158'"))
                    conn.commit()
                except Exception:
                    pass
    except Exception:
        pass

    # Automatically seed initial database if empty
    try:
        seed_database()
    except Exception as e:
        print(f"Startup seed notice: {e}")

@app.get("/api/health")
def health_check():
    return {"status": "ok", "brand": "Rajendra Diamond Jewels", "city": "Surat"}
