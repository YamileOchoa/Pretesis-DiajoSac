from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from models.models import Category as CategoryModel
from schemas.category import Category as CategorySchema
from config.db import get_session

# Definimos el router con el prefijo `/api`
category = APIRouter(prefix="/categories", tags=["categories"])

@category.get("/", response_model=list[CategorySchema])
async def get_categories(session: Session = Depends(get_session)):
    """
    Obtiene una lista de todas las categorías.

    Returns:
        List[CategorySchema]: Una lista de objetos Category.

    Raises:
        HTTPException: Si no se encuentran categorías.
    """
    # Consultamos todas las categorías usando el ORM de SQLAlchemy
    categories_list = session.query(CategoryModel).all()

    if not categories_list:
        raise HTTPException(status_code=404, detail="Categories not found")

    return categories_list
@category.get("/{id}", response_model=CategorySchema)
async def get_category(id: int, session: Session = Depends(get_session)):
    """
    Endpoint para obtener una categoría por su ID.

    Parameters:
        id: El ID de la categoría que se desea obtener.

    Returns:
        CategorySchema: El objeto de categoría con el ID especificado.

    Raises:
        HTTPException: Si no se encuentra la categoría.
    """
    # Consultamos la categoría por ID usando el ORM de SQLAlchemy
    category_row = session.query(CategoryModel).filter(CategoryModel.id == id).first()

    if category_row is None:
        raise HTTPException(status_code=404, detail="Category not found")

    return category_row
