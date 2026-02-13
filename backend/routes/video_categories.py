from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from config.db import get_session
from models.models import VideoCategory as VideoCategoryModel
from schemas.video_category import VideoCategoryResponse


# Definimos el router con el prefijo /video-categories
video_categories = APIRouter(
    prefix="/video-categories",
    tags=["Video Categories"]
)


@video_categories.get("/", response_model=List[VideoCategoryResponse])
async def get_video_categories(session: Session = Depends(get_session)):
    """
    Obtiene una lista de todas las categorías de videos activas.

    Returns:
        List[VideoCategoryResponse]:
        Lista de categorías disponibles para los videos de capacitación.

    Raises:
        HTTPException:
        Si no se encuentran categorías activas.
    """

    # Consultamos las categorías activas usando SQLAlchemy ORM
    categories = (
        session.query(VideoCategoryModel)
        .filter(VideoCategoryModel.is_active == 1)
        .order_by(VideoCategoryModel.name.asc())
        .all()
    )

    # Validamos que existan resultados
    if not categories:
        raise HTTPException(
            status_code=404,
            detail="No video categories found"
        )

    return categories
