from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from config.db import engine
from models.models import Base
import os
from fastapi.staticfiles import StaticFiles

Base.metadata.create_all(bind=engine)

# Rutas públicas
from routes.categories import category
from routes.products import product
from routes.brands import brand
from routes.guides import guide
from routes.contact_messages import contact_form_router
from routes.video_categories import video_categories
from routes.training_videos import training_videos
from routes.webinars import webinars
from routes.webinar_registrations import webinar_registrations
from routes.cart import cart_router
from routes.checkout import checkout_router
from routes.orders import orders_router
from routes.recommendations import router as recommendations_router
from routes.notifications import notifications_router
from routes.quote import quotes

# Auth
from routes.auth import auth
from routes.password_reset import password_reset
from routes.profile import profile_router

# Rutas admin
from routes.admin.admin_brands import admin_brands
from routes.admin.admin_categories import admin_categories
from routes.admin.admin_products import admin_products
from routes.admin.admin_guides import admin_guides
from routes.admin.admin_webinars import admin_webinars
from routes.admin.admin_videos import admin_videos
from routes.admin.admin_contacts import admin_contacts
from routes.admin.admin_dashboard import admin_dashboard
from routes.admin.admin_orders import admin_orders
from routes.admin.admin_quotes import admin_quotes

# Guard ← nombre actualizado
from config.auth import get_current_admin

# Use venv: python -m venv venv
# Activate venv: .\venv\Scripts\activate
# install dependencies:
# pip install -r .\requirements.txt
# Comando to execute the API: uvicorn main:app --reload
# Test API: 
# Swagger UI: http://127.0.0.1:8000/docs
# ReDoc: http://127.0.0.1:8000/redoc
# ----------------------
# Use Dockerfile: docker build -t diajosac-api .
# Run the container: docker run -p 8000:8000 --name diajo-container --env-file .env diajosac-api
# Test API: 
# Swagger UI: http://localhost:8000/docs
# ReDoc: http://localhost:8000/redoc

app = FastAPI(
    title="DIAJOSAC API",
    description="API para la gestión de productos, categorías, marcas, características, formularios y colores.",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
    redirect_slashes=False
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    allow_headers=["*"],
)

# ── Rutas públicas ──────────────────────────────
app.include_router(category,                prefix="/api")
app.include_router(product,                 prefix="/api")
app.include_router(brand,                   prefix="/api")
app.include_router(contact_form_router,     prefix="/api")
app.include_router(guide,                   prefix="/api")
app.include_router(video_categories,        prefix="/api")
app.include_router(training_videos,         prefix="/api")
app.include_router(webinars,                prefix="/api")
app.include_router(webinar_registrations,   prefix="/api")
app.include_router(cart_router,             prefix="/api")
app.include_router(checkout_router,         prefix="/api")
app.include_router(orders_router,           prefix="/api")
app.include_router(recommendations_router,  prefix="/api")
app.include_router(notifications_router,    prefix="/api")
app.include_router(quotes,                  prefix="/api")

# ── Auth ────────────────────────────────────────
app.include_router(auth,           prefix="/api")
app.include_router(password_reset, prefix="/api")
app.include_router(profile_router, prefix="/api")

# ── Rutas admin (todas protegidas) ─────────────
app.include_router(admin_dashboard,   prefix="/api/admin", dependencies=[Depends(get_current_admin)])
app.include_router(admin_brands,      prefix="/api/admin", dependencies=[Depends(get_current_admin)])
app.include_router(admin_categories,  prefix="/api/admin", dependencies=[Depends(get_current_admin)])
app.include_router(admin_products,    prefix="/api/admin", dependencies=[Depends(get_current_admin)])
app.include_router(admin_guides,      prefix="/api/admin", dependencies=[Depends(get_current_admin)])
app.include_router(admin_webinars,    prefix="/api/admin", dependencies=[Depends(get_current_admin)])
app.include_router(admin_videos,      prefix="/api/admin", dependencies=[Depends(get_current_admin)])
app.include_router(admin_contacts,    prefix="/api/admin", dependencies=[Depends(get_current_admin)])
app.include_router(admin_orders,      prefix="/api/admin", dependencies=[Depends(get_current_admin)])
app.include_router(admin_quotes,      prefix="/api/admin", dependencies=[Depends(get_current_admin)])

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PDF_DIR  = os.path.join(BASE_DIR, "fichas_tecnicas")
os.makedirs(PDF_DIR, exist_ok=True)

app.mount("/fichas_tecnicas", StaticFiles(directory=PDF_DIR), name="fichas")