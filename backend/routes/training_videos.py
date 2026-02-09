from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional

from config.db import get_session
from models.models import TrainingVideo as TrainingVideoModel
from schemas.training_video import TrainingVideoResponse


# Definimos el router con el prefijo /training-videos
training_videos = APIRouter(
    prefix="/training-videos",
    tags=["Training Videos"]
)


@training_videos.get("/", response_model=List[TrainingVideoResponse])
async def get_training_videos(
    category_id: Optional[int] = Query(
        default=None,
        description="ID de la categoría para filtrar los videos"
    ),
    session: Session = Depends(get_session)
):
    """
    Obtiene una lista de videos de capacitación activos.

    Puede filtrar opcionalmente por categoría.

    Parameters:
        category_id (Optional[int]):
        ID de la categoría del video.

    Returns:
        List[TrainingVideoResponse]:
        Lista de videos de capacitación.

    Raises:
        HTTPException:
        Si no se encuentran videos.
    """

    # Construimos la consulta base: solo videos activos
    query = session.query(TrainingVideoModel).filter(
        TrainingVideoModel.is_active == 1
    )

    # Aplicamos filtro por categoría si se envía
    if category_id:
        query = query.filter(
            TrainingVideoModel.category_id == category_id
        )

    # Ordenamos para una mejor experiencia de usuario
    videos = (
        query
        .order_by(
            TrainingVideoModel.is_featured.desc(),
            TrainingVideoModel.is_new.desc(),
            TrainingVideoModel.created_at.desc()
        )
        .all()
    )

    # Validamos que existan resultados
    if not videos:
        raise HTTPException(
            status_code=404,
            detail="No training videos found"
        )

    return videos
