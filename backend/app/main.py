import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.config import settings
from app.database import engine, Base
from app.routers import categories, collections, products, company, wishlist, admin
from app.seed_data import seed_database

# Create tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Fine Jewellery E-Commerce API for Rajendra Diamond Jewels, Surat",
    version="1.0.0"
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static files for uploaded media
os.makedirs(settings.MEDIA_DIR, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=settings.MEDIA_DIR), name="uploads")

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
