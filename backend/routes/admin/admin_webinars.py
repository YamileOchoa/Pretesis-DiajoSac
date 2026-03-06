from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from config.db import get_session
from models.models import Webinar as WebinarModel, WebinarRegistration
from schemas.webinar import WebinarCreate, WebinarResponse
from schemas.webinar_registration import WebinarRegistrationResponse

admin_webinars = APIRouter(
    prefix="/webinars",
    tags=["Admin - Webinars"]
)

# Listar todos los webinars (activos e inactivos)
@admin_webinars.get("/", response_model=list[WebinarResponse])
async def get_webinars(session: Session = Depends(get_session)):
    webinars = (
        session.query(WebinarModel)
        .order_by(WebinarModel.event_date.asc())
        .all()
    )
    if not webinars:
        raise HTTPException(status_code=404, detail="No se encontraron webinars")
    return webinars

# Obtener webinar por ID
@admin_webinars.get("/{id}", response_model=WebinarResponse)
async def get_webinar(id: int, session: Session = Depends(get_session)):
    webinar = session.query(WebinarModel).filter(WebinarModel.id == id).first()
    if not webinar:
        raise HTTPException(status_code=404, detail="Webinar no encontrado")
    return webinar

# Crear webinar
@admin_webinars.post("/", response_model=WebinarResponse)
async def create_webinar(
    webinar_data: WebinarCreate,
    session: Session = Depends(get_session)
):
    new_webinar = WebinarModel(**webinar_data.model_dump())
    session.add(new_webinar)
    session.commit()
    session.refresh(new_webinar)
    return new_webinar

# Editar webinar
@admin_webinars.put("/{id}", response_model=WebinarResponse)
async def update_webinar(
    id: int,
    webinar_data: WebinarCreate,
    session: Session = Depends(get_session)
):
    webinar = session.query(WebinarModel).filter(WebinarModel.id == id).first()
    if not webinar:
        raise HTTPException(status_code=404, detail="Webinar no encontrado")

    for key, value in webinar_data.model_dump().items():
        setattr(webinar, key, value)

    session.commit()
    session.refresh(webinar)
    return webinar

# Activar / desactivar webinar
@admin_webinars.patch("/{id}/toggle", response_model=WebinarResponse)
async def toggle_webinar(
    id: int,
    session: Session = Depends(get_session)
):
    webinar = session.query(WebinarModel).filter(WebinarModel.id == id).first()
    if not webinar:
        raise HTTPException(status_code=404, detail="Webinar no encontrado")

    webinar.is_active = 0 if webinar.is_active == 1 else 1
    session.commit()
    session.refresh(webinar)
    return webinar

# Eliminar webinar
@admin_webinars.delete("/{id}")
async def delete_webinar(
    id: int,
    session: Session = Depends(get_session)
):
    webinar = session.query(WebinarModel).filter(WebinarModel.id == id).first()
    if not webinar:
        raise HTTPException(status_code=404, detail="Webinar no encontrado")

    session.delete(webinar)
    session.commit()
    return {"message": "Webinar eliminado exitosamente"}

# Ver inscripciones de un webinar
@admin_webinars.get("/{id}/registrations", response_model=list[WebinarRegistrationResponse])
async def get_webinar_registrations(
    id: int,
    session: Session = Depends(get_session)
):
    webinar = session.query(WebinarModel).filter(WebinarModel.id == id).first()
    if not webinar:
        raise HTTPException(status_code=404, detail="Webinar no encontrado")

    registrations = session.query(WebinarRegistration).filter(
        WebinarRegistration.webinar_id == id
    ).all()

    if not registrations:
        raise HTTPException(status_code=404, detail="No hay inscripciones para este webinar")

    return registrations