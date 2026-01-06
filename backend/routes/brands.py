from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from models.models import Brand as BrandModel
from schemas.brand import Brand as BrandSchema
from config.db import get_session

# Definimos el router con el prefijo `/api`
brand = APIRouter(prefix="/brands", tags=["brands"])

@brand.get("/", response_model=list[BrandSchema])
async def get_brands(session: Session = Depends(get_session)):
    """
    Obtiene una lista de todas las marcas.

    Returns:
        List[BrandSchema]: Una lista de objetos Brand.

    Raises:
        HTTPException: Si no se encuentran marcas.
    """
    # Consulta usando el ORM de SQLAlchemy
    brands_list = session.query(BrandModel).all()

    if not brands_list:
        raise HTTPException(status_code=404, detail="Brands not found")

    return brands_list
@brand.get("/{id}", response_model=BrandSchema)
async def get_brand(id: int, session: Session = Depends(get_session)):
    """
    Obtiene una marca por su ID.

    Parameters:
        id: El ID de la marca que se desea obtener.

    Returns:
        BrandSchema: El objeto de marca con el ID especificado.

    Raises:
        HTTPException: Si no se encuentra la marca.
    """
    # Consultamos la marca por ID usando el ORM de SQLAlchemy
    brand_row = session.query(BrandModel).filter(BrandModel.id == id).first()

    if brand_row is None:
        raise HTTPException(status_code=404, detail="Brand not found")

    return brand_row
