import logging
from fastapi import APIRouter, Depends, Query, HTTPException
from fastapi_pagination import Page, Params, add_pagination
from fastapi_pagination.ext.sqlalchemy import paginate
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session
from sqlalchemy.future import select
from typing import Optional
from datetime import datetime, timedelta, timezone

from config.db import get_session
from models.models import TrainingVideo as TrainingVideoModel
from schemas.training_video import TrainingVideoResponse

logger = logging.getLogger(__name__)

training_videos = APIRouter(
    prefix="/training-videos",
    tags=["Training Videos"]
)

add_pagination(training_videos)

# Solo GET - público
@training_videos.get("/", response_model=Page[TrainingVideoResponse])
async def get_training_videos(
    category_id: Optional[int] = Query(default=None),
    is_featured: Optional[int] = Query(default=None),  # ← agregar
    is_active: Optional[int] = Query(default=None),    # ← agregar
    include_featured: bool = Query(default=True),
    params: Params = Depends(),
    session: Session = Depends(get_session)
):
    query = (
        select(TrainingVideoModel)
        .where(TrainingVideoModel.is_active == True)  # Filtrar solo videos activos por defecto
        .order_by(
            TrainingVideoModel.is_new.desc(),
            TrainingVideoModel.created_at.desc()
        )
    )

    if category_id:
        query = query.where(TrainingVideoModel.category_id == category_id)
    
    if is_featured is not None:
        query = query.where(TrainingVideoModel.is_featured == bool(is_featured))

    # El is_active del query param sobreescribe el filtro base si se pasa
    # (opcional, ya filtra is_active==1 arriba por defecto)

    try:
        fecha_limite = datetime.now(timezone.utc) - timedelta(days=3)
        all_videos = session.execute(query).scalars().all()

        updated = False
        for video in all_videos:
            if video.is_new == True and video.created_at < fecha_limite:
                video.is_new = False
                updated = True

        if updated:
            session.commit()
    except SQLAlchemyError:
        session.rollback()
        logger.warning("No se pudo actualizar flag is_new en training_videos", exc_info=True)

    return paginate(session, query, params)

@training_videos.get("/{video_id}", response_model=TrainingVideoResponse)
async def get_training_video(
    video_id: int,
    session: Session = Depends(get_session)
):
    video = session.query(TrainingVideoModel).filter(
        TrainingVideoModel.id == video_id
    ).first()

    if not video:
        raise HTTPException(status_code=404, detail="Video no encontrado")

    return video