from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from config.db import get_session
from models.models import Category as CategoryModel
from schemas.category import Category as CategorySchema, CategoryCreate
import os
import cloudinary
import cloudinary.uploader
from dotenv import load_dotenv
from fastapi import UploadFile, File

admin_categories = APIRouter(
    prefix="/categories",
    tags=["Admin - Categories"]
)

load_dotenv()
cloudinary.config(
    cloud_name = os.getenv("CLOUDINARY_CLOUD_NAME"),
    api_key    = os.getenv("CLOUDINARY_API_KEY"),
    api_secret = os.getenv("CLOUDINARY_API_SECRET"),
)

@admin_categories.post("/upload-image")
async def upload_brand_image(image: UploadFile = File(...)):
    try:
        result = cloudinary.uploader.upload(
            image.file,
            folder="diajosac/Categories",
            resource_type="image",
        )
        return {"url": result["secure_url"]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al subir imagen: {str(e)}")

# Listar todas las categorías
@admin_categories.get("/", response_model=list[CategorySchema])
async def get_categories(session: Session = Depends(get_session)):
    categories = session.query(CategoryModel).all()
    if not categories:
        raise HTTPException(status_code=404, detail="No se encontraron categorías")
    return categories

# Crear categoría
@admin_categories.post("/", response_model=CategorySchema)
async def create_category(
    category_data: CategoryCreate,
    session: Session = Depends(get_session)
):
    new_category = CategoryModel(**category_data.model_dump())
    session.add(new_category)
    session.commit()
    session.refresh(new_category)
    return new_category

# Editar categoría
@admin_categories.put("/{id}", response_model=CategorySchema)
async def update_category(
    id: int,
    category_data: CategoryCreate,
    session: Session = Depends(get_session)
):
    category = session.query(CategoryModel).filter(CategoryModel.id == id).first()
    if not category:
        raise HTTPException(status_code=404, detail="Categoría no encontrada")
    
    category.name = category_data.name
    category.image_url = category_data.image_url
    session.commit()
    session.refresh(category)
    return category

# Eliminar categoría
@admin_categories.delete("/{id}")
async def delete_category(
    id: int,
    session: Session = Depends(get_session)
):
    category = session.query(CategoryModel).filter(CategoryModel.id == id).first()
    if not category:
        raise HTTPException(status_code=404, detail="Categoría no encontrada")
    
    session.delete(category)
    session.commit()
    return {"message": "Categoría eliminada exitosamente"}