from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from config.db import get_session
from models.models import Guide as GuideModel
from schemas.guide import Guide as GuideSchema, GuideCreate

admin_guides = APIRouter(
    prefix="/guides",
    tags=["Admin - Guides"]
)

# Listar todas las guías
@admin_guides.get("/", response_model=list[GuideSchema])
async def get_guides(session: Session = Depends(get_session)):
    guides = session.query(GuideModel).all()
    if not guides:
        raise HTTPException(status_code=404, detail="No se encontraron guías")
    return guides

# Obtener guía por ID
@admin_guides.get("/{id}", response_model=GuideSchema)
async def get_guide(id: int, session: Session = Depends(get_session)):
    guide = session.query(GuideModel).filter(GuideModel.id == id).first()
    if not guide:
        raise HTTPException(status_code=404, detail="Guía no encontrada")
    return guide

# Crear guía
@admin_guides.post("/", response_model=GuideSchema)
async def create_guide(
    guide_data: GuideCreate,
    session: Session = Depends(get_session)
):
    new_guide = GuideModel(**guide_data.model_dump())
    session.add(new_guide)
    session.commit()
    session.refresh(new_guide)
    return new_guide

# Editar guía
@admin_guides.put("/{id}", response_model=GuideSchema)
async def update_guide(
    id: int,
    guide_data: GuideCreate,
    session: Session = Depends(get_session)
):
    guide = session.query(GuideModel).filter(GuideModel.id == id).first()
    if not guide:
        raise HTTPException(status_code=404, detail="Guía no encontrada")

    for key, value in guide_data.model_dump().items():
        setattr(guide, key, value)

    session.commit()
    session.refresh(guide)
    return guide

# Eliminar guía
@admin_guides.delete("/{id}")
async def delete_guide(
    id: int,
    session: Session = Depends(get_session)
):
    guide = session.query(GuideModel).filter(GuideModel.id == id).first()
    if not guide:
        raise HTTPException(status_code=404, detail="Guía no encontrada")

    session.delete(guide)
    session.commit()
    return {"message": "Guía eliminada exitosamente"}