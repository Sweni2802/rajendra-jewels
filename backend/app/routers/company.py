from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import CompanyInfo, ContactInquiry
from app.schemas import CompanyInfoSchema, ContactInquiryCreate, ContactInquirySchema

router = APIRouter(prefix="", tags=["Company & Contact"])

@router.get("/api/company-info", response_model=CompanyInfoSchema)
def get_company_info(db: Session = Depends(get_db)):
    info = db.query(CompanyInfo).first()
    if not info:
        # Create default company info
        info = CompanyInfo(
            brand_name="Rajendra Diamond Jewels",
            tagline="Jewellery That Turns Moments into Memories",
            about_text="Rooted in the diamond capital of Surat, Rajendra Diamond Jewels crafts heirloom-worthy fine jewellery blending traditional Indian heritage with contemporary European refinement. Every diamond is certified for exceptional cut, clarity, and ethical provenance.",
            mission_text="To deliver uncompromised luxury, absolute gold hallmarking integrity, and timeless diamond jewellery directly to connoisseurs worldwide.",
            heritage_text="With decades of diamond expertise originating from the diamond bourses of Surat, our master artisans bring unmatched finesse to each handset stone.",
            about_title="Crafted With Meaning & Permanence",
            about_subtitle="OUR PHILOSOPHY",
            about_image="https://images.unsplash.com/photo-1573408301185-9146fe634ad0?auto=format&fit=crop&w=1000&q=80",
            contact_phone="+91 98251 00000",
            contact_whatsapp="+91 9426632055",
            contact_email="rajendra.jewels24@gmail.com",
            address="1st floor opp Devkrupa Building, mahidharpura 395003, Surat",
            social_links={
                "instagram": "https://www.instagram.com/rajendra_jewels?knvt=MTU5MzE1NGVqbnYzdw==",
                "facebook": "https://www.facebook.com/share/1FkoRuRPej/"
            }
        )
        db.add(info)
        db.commit()
        db.refresh(info)
    return info

@router.post("/api/contact", response_model=ContactInquirySchema)
def create_contact_inquiry(inquiry_in: ContactInquiryCreate, db: Session = Depends(get_db)):
    inquiry = ContactInquiry(
        name=inquiry_in.name,
        email=inquiry_in.email,
        phone=inquiry_in.phone,
        subject=inquiry_in.subject,
        message=inquiry_in.message
    )
    db.add(inquiry)
    db.commit()
    db.refresh(inquiry)
    return inquiry
