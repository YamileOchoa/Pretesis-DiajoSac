from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routes.categories import category
from routes.products import product
from routes.brands import brand
from routes.guides import guide
from routes.contact_messages import contact_form_router
from routes.video_categories import video_categories
from routes.training_videos import training_videos
from routes.webinars import webinars
from routes.webinar_registrations import webinar_registrations
from fastapi.middleware.cors import CORSMiddleware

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
    openapi_url="/openapi.json"
)

# Configuración de CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Permitir todas las origines
    allow_credentials=True,
    allow_methods=["GET","POST"],  # Permitir todos los métodos, pero puedes restringirlo si es necesario
    allow_headers=["*"],  # Permitir todos los headers
)

# Prefijo "/api" para todas las rutas
app.include_router(category, prefix="/api")
app.include_router(product, prefix="/api")
app.include_router(brand, prefix="/api")
app.include_router(contact_form_router, prefix="/api")
app.include_router(guide, prefix="/api")

app.include_router(video_categories, prefix="/api")
app.include_router(training_videos, prefix="/api")
app.include_router(webinars, prefix="/api")
app.include_router(webinar_registrations, prefix="/api")
