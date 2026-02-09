from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from models.models import Webinar as WebinarModel
from schemas.webinar import (
    WebinarCreate,
    WebinarResponse
)
from config.db import get_session

# Router de webinars
webinars = APIRouter(prefix="/webinars", tags=["webinars"])


@webinars.get("/", response_model=list[WebinarResponse])
async def get_webinars(session: Session = Depends(get_session)):
    """
    Obtiene todos los webinars activos.

    Este endpoint se usa para mostrar la sección de webinars
    en el frontend (lista o cards).

    Returns:
        List[WebinarResponse]: Lista de webinars.
    """

    webinars_list = (
        session.query(WebinarModel)
        .filter(WebinarModel.is_active == 1)
        .order_by(WebinarModel.event_date.asc())
        .all()
    )

    if not webinars_list:
        raise HTTPException(status_code=404, detail="Webinars not found")

    return webinars_list


@webinars.get("/{id}", response_model=WebinarResponse)
async def get_webinar(id: int, session: Session = Depends(get_session)):
    """
    Obtiene un webinar por su ID.

    Parameters:
        id (int): ID del webinar

    Returns:
        WebinarResponse: Información del webinar
    """

    webinar = (
        session.query(WebinarModel)
        .filter(
            WebinarModel.id == id,
            WebinarModel.is_active == 1
        )
        .first()
    )

    if webinar is None:
        raise HTTPException(status_code=404, detail="Webinar not found")

    return webinar


@webinars.post("/", response_model=WebinarResponse)
async def create_webinar(
    webinar: WebinarCreate,
    session: Session = Depends(get_session)
):
    """
    Crea un nuevo webinar.

    Este endpoint es normalmente usado desde un panel admin.
    """

    new_webinar = WebinarModel(**webinar.dict())

    session.add(new_webinar)
    session.commit()
    session.refresh(new_webinar)

    return new_webinar
