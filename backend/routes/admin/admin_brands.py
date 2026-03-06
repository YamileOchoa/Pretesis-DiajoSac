from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from config.db import get_session
from models.models import Brand as BrandModel
from schemas.brand import Brand as BrandSchema, BrandCreate

admin_brands = APIRouter(
    prefix="/brands",
    tags=["Admin - Brands"]
)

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