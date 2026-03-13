from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from config.db import get_session
from models.models import Brand as BrandModel
from schemas.brand import Brand as BrandSchema, BrandCreate
import os
import cloudinary
import cloudinary.uploader
from dotenv import load_dotenv
from fastapi import UploadFile, File

admin_brands = APIRouter(
    prefix="/brands",
    tags=["Admin - Brands"]
)
load_dotenv()
cloudinary.config(
    cloud_name = os.getenv("CLOUDINARY_CLOUD_NAME"),
    api_key    = os.getenv("CLOUDINARY_API_KEY"),
    api_secret = os.getenv("CLOUDINARY_API_SECRET"),
)

@admin_brands.post("/upload-image")
async def upload_brand_image(image: UploadFile = File(...)):
    try:
        result = cloudinary.uploader.upload(
            image.file,
            folder="diajosac/Brands",
            resource_type="image",
        )
        return {"url": result["secure_url"]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al subir imagen: {str(e)}")

# Listar todas las marcas
@admin_brands.get("/", response_model=list[BrandSchema])
async def get_brands(session: Session = Depends(get_session)):
    brands = session.query(BrandModel).all()
    if not brands:
        raise HTTPException(status_code=404, detail="No se encontraron marcas")
    return brands

# Crear marca
@admin_brands.post("/", response_model=BrandSchema)
async def create_brand(
    brand_data: BrandCreate,
    session: Session = Depends(get_session)
):
    new_brand = BrandModel(**brand_data.model_dump())
    session.add(new_brand)
    session.commit()
    session.refresh(new_brand)
    return new_brand

# Editar marca
@admin_brands.put("/{id}", response_model=BrandSchema)
async def update_brand(
    id: int,
    brand_data: BrandCreate,
    session: Session = Depends(get_session)
):
    brand = session.query(BrandModel).filter(BrandModel.id == id).first()
    if not brand:
        raise HTTPException(status_code=404, detail="Marca no encontrada")
    
    brand.name = brand_data.name
    brand.image_url = brand_data.image_url
    session.commit()
    session.refresh(brand)
    return brand

# Eliminar marca
@admin_brands.delete("/{id}")
async def delete_brand(
    id: int,
    session: Session = Depends(get_session)
):
    brand = session.query(BrandModel).filter(BrandModel.id == id).first()
    if not brand:
        raise HTTPException(status_code=404, detail="Marca no encontrada")
    
    session.delete(brand)
    session.commit()
    return {"message": "Marca eliminada exitosamente"}