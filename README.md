# Rajendra Diamond Jewels — E-Commerce Platform

A production-grade luxury jewellery e-commerce application built for **Rajendra Diamond Jewels** (Surat, India).

---

## 💎 Live Access

Both the backend and frontend are already configured and running:

- **Customer Storefront:** [http://localhost:5173](http://localhost:5173)
- **Staff / Admin Portal:** [http://localhost:5173/admin/login](http://localhost:5173/admin/login)
  - **Email:** `admin@rajendradiamond.com`
  - **Password:** `admin123`
- **FastAPI Interactive Docs:** [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)

---

## 🚀 How to Run the Website

### Option 1: One-Click Launch (Recommended)
Double-click or run from terminal:
```cmd
D:\jewellery\start_servers.bat
```

### Option 2: Run in Two Separate Terminals

#### Terminal 1 — Backend (FastAPI + PostgreSQL):
```powershell
cd D:\jewellery\backend
.\venv\Scripts\python.exe run.py
```
*(Runs on `http://127.0.0.1:8000`)*

#### Terminal 2 — Frontend (React + Vite):
```powershell
cd D:\jewellery\frontend
npm run dev
```
*(Runs on `http://localhost:5173`)*

---

## 🛠️ Architecture & Tech Stack

- **Frontend:** React 19, Vite, React Router 7, Tailwind CSS (Custom Luxury Palette: `#1F1F1F` Charcoal, `#B89B5E` Soft Gold, `#F7F3ED` Warm Ivory, Playfair Display + Poppins typography).
- **Backend:** Python 3.13, FastAPI, SQLAlchemy 2.0.
- **Database:** PostgreSQL (`rajendra_jewels` database running on `localhost:5432`).
- **Authentication:** JWT (JSON Web Tokens) for the staff admin panel.
- **Media:** Static asset and image upload handling via `/uploads`.
- **Catalogue:**
  - 9 Categories: Rings, Bracelets, Necklace, Earrings, Bangles, Nosepin, Chain, Mangalsutra, Brooches.
  - 6 Curated Edits: Bridal Edit, Bestseller, Heritage, Gift, Festival, Solitaire.
  - Variant Combinations: 18kt, 14kt, 9kt gold purities with Yellow Gold, White Gold, and Rose Gold finishes with dedicated photography per variant.
  - Dynamic price filter chips generated from inventory min/max.
  - Floating WhatsApp concierge (`wa.me`) on all pages.
