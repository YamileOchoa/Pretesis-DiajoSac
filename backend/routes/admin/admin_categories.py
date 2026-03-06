from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from config.db import get_session
from models.models import Category as CategoryModel
from schemas.category import Category as CategorySchema, CategoryCreate

admin_categories = APIRouter(
    prefix="/categories",
    tags=["Admin - Categories"]
)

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