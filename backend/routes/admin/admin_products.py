import os
import shutil
import cloudinary
import cloudinary.uploader
from dotenv import load_dotenv
from fastapi import APIRouter, HTTPException, Depends, UploadFile, File
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session, selectinload
from sqlalchemy.future import select
from config.db import get_session
from models.models import Product as ProductModel
from schemas.product import ProductCreate, ProductDetail

load_dotenv()
cloudinary.config(
    cloud_name = os.getenv("CLOUDINARY_CLOUD_NAME"),
    api_key    = os.getenv("CLOUDINARY_API_KEY"),
    api_secret = os.getenv("CLOUDINARY_API_SECRET"),
)
import platform
if platform.system() == "Windows":
    # Local (Windows)
    BASE_DIR = os.path.dirname(os.path.abspath(__file__))
    PDF_DIR  = os.path.normpath(os.path.join(BASE_DIR, "..", "..", "fichas_tecnicas"))
else:
    # Producción (GoDaddy Linux)
    PDF_DIR = "/home/yzp9w5c8thla/public_html/fichas_tecnicas"

os.makedirs(PDF_DIR, exist_ok=True)

admin_products = APIRouter(
    prefix="/products",
    tags=["Admin - Products"]
)

# ── UPLOAD IMAGEN → Cloudinary ─────────────────────────────
@admin_products.post("/upload-image")
async def upload_product_image(image: UploadFile = File(...)):
    try:
        result = cloudinary.uploader.upload(
            image.file,
            folder="diajosac/Products",
            resource_type="image",
        )
        return {"url": result["secure_url"]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al subir imagen: {str(e)}")

# ── UPLOAD PDF → servidor ──────────────────────────────────
@admin_products.post("/upload-pdf")
async def upload_product_pdf(pdf: UploadFile = File(...)):
    if not pdf.filename.endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Solo se permiten archivos PDF")
    try:
        # Sanitizar nombre
        safe_name = pdf.filename.replace(" ", "-").lower()
        dest = os.path.join(PDF_DIR, safe_name)
        with open(dest, "wb") as f:
            shutil.copyfileobj(pdf.file, f)
        return {"file_name": safe_name}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al guardar PDF: {str(e)}")

# ── CRUD (sin cambios) ─────────────────────────────────────

@admin_products.get("/", response_model=list[ProductDetail])
async def get_products(session: Session = Depends(get_session)):
    query = (
        select(ProductModel)
        .options(
            selectinload(ProductModel.category),
            selectinload(ProductModel.brand)
        )
    )
    products = session.execute(query).scalars().all()
    if not products:
        raise HTTPException(status_code=404, detail="No se encontraron productos")
    return products

@admin_products.get("/{id}", response_model=ProductDetail)
async def get_product(id: int, session: Session = Depends(get_session)):
    query = (
        select(ProductModel)
        .where(ProductModel.id == id)
        .options(
            selectinload(ProductModel.category),
            selectinload(ProductModel.brand)
        )
    )
    product = session.execute(query).scalars().first()
    if not product:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    return product

@admin_products.post("/", response_model=ProductDetail)
async def create_product(
    product_data: ProductCreate,
    session: Session = Depends(get_session)
):
    new_product = ProductModel(**product_data.model_dump())
    session.add(new_product)
    session.commit()
    session.refresh(new_product)
    query = (
        select(ProductModel)
        .where(ProductModel.id == new_product.id)
        .options(
            selectinload(ProductModel.category),
            selectinload(ProductModel.brand)
        )
    )
    return session.execute(query).scalars().first()

@admin_products.put("/{id}", response_model=ProductDetail)
async def update_product(
    id: int,
    product_data: ProductCreate,
    session: Session = Depends(get_session)
):
    product = session.query(ProductModel).filter(ProductModel.id == id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    for key, value in product_data.model_dump().items():
        setattr(product, key, value)
    session.commit()
    session.refresh(product)
    query = (
        select(ProductModel)
        .where(ProductModel.id == product.id)
        .options(
            selectinload(ProductModel.category),
            selectinload(ProductModel.brand)
        )
    )
    return session.execute(query).scalars().first()

@admin_products.delete("/{id}")
async def delete_product(
    id: int,
    session: Session = Depends(get_session)
):
    product = session.query(ProductModel).filter(ProductModel.id == id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    session.delete(product)
    session.commit()
    return {"message": "Producto eliminado exitosamente"}