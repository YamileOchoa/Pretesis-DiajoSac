# routes/training_videos.py
from fastapi import APIRouter, Depends, Query, HTTPException
from fastapi_pagination import Page, Params, add_pagination
from fastapi_pagination.ext.sqlalchemy import paginate
from sqlalchemy.orm import Session
from sqlalchemy.future import select
from typing import List, Optional
from datetime import datetime, timedelta

from config.db import get_session
from models.models import TrainingVideo as TrainingVideoModel
from schemas.training_video import (
    TrainingVideoResponse, 
    TrainingVideoCreate,
    TrainingVideoUpdate
)
from services.youtube_service import youtube_service  


training_videos = APIRouter(
    prefix="/training-videos",
    tags=["Training Videos"]
)

add_pagination(training_videos)


@training_videos.post("/", response_model=TrainingVideoResponse)
async def create_training_video(
    video_data: TrainingVideoCreate,
    session: Session = Depends(get_session)
):
    """Crea un video de capacitación obteniendo metadata automáticamente de YouTube."""
    youtube_data = youtube_service.get_video_metadata(video_data.youtube_url)
    
    if not youtube_data:
        raise HTTPException(
            status_code=400,
            detail="No se pudo obtener información del video de YouTube. Verifica la URL."
        )
    
    # 2. Verificar que la categoría existe
    # (Opcional pero recomendado)
    
    # 3. Crear el video con los datos de YouTube
    new_video = TrainingVideoModel(
        title=youtube_data['title'],
        description=youtube_data['description'],
        youtube_url=video_data.youtube_url,
        youtube_id=youtube_data['video_id'],
        thumbnail_url=youtube_data['thumbnail_url'],
        duration=youtube_data['duration'],
        category_id=video_data.category_id,
        is_featured=1 if video_data.is_featured else 0,
        is_new=1,
        is_active=1
    )
    
    session.add(new_video)
    session.commit()
    session.refresh(new_video)
    
    return new_video


@training_videos.get("/", response_model=Page[TrainingVideoResponse])
async def get_training_videos(
    category_id: Optional[int] = Query(default=None),
    include_featured: bool = Query(default=True),  
    params: Params = Depends(),
    session: Session = Depends(get_session)
):
    query = (
        select(TrainingVideoModel)
        .where(TrainingVideoModel.is_active == 1)
        .order_by(
            TrainingVideoModel.is_new.desc(),
            TrainingVideoModel.created_at.desc()
        )
    )
    ...
    
    if category_id:
        query = query.where(TrainingVideoModel.category_id == category_id)

    # Actualizar is_new antes de paginar
    fecha_limite = datetime.now() - timedelta(days=3)
    all_videos = session.execute(query).scalars().all()
    
    for video in all_videos:
        if video.is_new == 1 and video.created_at < fecha_limite:
            video.is_new = 0
    
    session.commit()

    return paginate(session, query, params)


@training_videos.get("/{video_id}", response_model=TrainingVideoResponse)
async def get_training_video(
    video_id: int,
    session: Session = Depends(get_session)
):
    """Obtiene un video específico por ID"""
    video = session.query(TrainingVideoModel).filter(
        TrainingVideoModel.id == video_id
    ).first()
    
    if not video:
        raise HTTPException(status_code=404, detail="Video no encontrado")
    
    return video


@training_videos.patch("/{video_id}/refresh-metadata")
async def refresh_video_metadata(
    video_id: int,
    session: Session = Depends(get_session)
):
    """Actualiza la metadata de un video existente desde YouTube."""
    video = session.query(TrainingVideoModel).filter(
        TrainingVideoModel.id == video_id
    ).first()
    
    if not video:
        raise HTTPException(status_code=404, detail="Video no encontrado")
    
    # Obtener datos actualizados de YouTube
    youtube_data = youtube_service.get_video_metadata(video.youtube_url)
    
    if not youtube_data:
        raise HTTPException(
            status_code=400,
            detail="No se pudo obtener información del video de YouTube"
        )
    
    # Actualizar campos
    video.title = youtube_data['title']
    video.description = youtube_data['description']
    video.thumbnail_url = youtube_data['thumbnail_url']
    video.duration = youtube_data['duration']
    
    session.commit()
    session.refresh(video)
    
    return video


@training_videos.patch("/{video_id}", response_model=TrainingVideoResponse)
async def update_training_video(
    video_id: int,
    video_data: TrainingVideoUpdate,
    session: Session = Depends(get_session)
):
    """Actualiza propiedades del video (destacado, nuevo, activo, categoría)"""
    video = session.query(TrainingVideoModel).filter(
        TrainingVideoModel.id == video_id
    ).first()
    
    if not video:
        raise HTTPException(status_code=404, detail="Video no encontrado")
    
    if video_data.is_featured is not None:
        video.is_featured = 1 if video_data.is_featured else 0
    if video_data.is_new is not None:
        video.is_new = 1 if video_data.is_new else 0
    if video_data.is_active is not None:
        video.is_active = 1 if video_data.is_active else 0
    if video_data.category_id is not None:
        video.category_id = video_data.category_id
    
    session.commit()
    session.refresh(video)
    
    return video


@training_videos.delete("/{video_id}")
async def delete_training_video(
    video_id: int,
    session: Session = Depends(get_session)
):
    """Elimina un video de capacitación"""
    video = session.query(TrainingVideoModel).filter(
        TrainingVideoModel.id == video_id
    ).first()
    
    if not video:
        raise HTTPException(status_code=404, detail="Video no encontrado")
    
    session.delete(video)
    session.commit()
    
    return {"message": "Video eliminado exitosamente"}


@training_videos.get("/", response_model=List[TrainingVideoResponse])
async def get_training_videos(
    category_id: Optional[int] = Query(
        default=None,
        description="ID de la categoría para filtrar los videos"
    ),
    session: Session = Depends(get_session)
):
    """Obtiene lista de videos activos"""
    from datetime import datetime, timedelta
    
    query = session.query(TrainingVideoModel).filter(
        TrainingVideoModel.is_active == 1
    )
    
    if category_id:
        query = query.filter(
            TrainingVideoModel.category_id == category_id
        )
    
    videos = (
        query
        .order_by(
            TrainingVideoModel.is_featured.desc(),
            TrainingVideoModel.is_new.desc(),
            TrainingVideoModel.created_at.desc()
        )
        .all()
    )
    
    if not videos:
        raise HTTPException(
            status_code=404,
            detail="No training videos found"
        )
    
    fecha_limite = datetime.now() - timedelta(days=3)
    
    for video in videos:
        if video.is_new == 1 and video.created_at < fecha_limite:
            video.is_new = 0
    
    session.commit()
    
    return videos


@training_videos.get("/{video_id}", response_model=TrainingVideoResponse)
async def get_training_video(
    video_id: int,
    session: Session = Depends(get_session)
):
    """Obtiene un video específico por ID"""
    video = session.query(TrainingVideoModel).filter(
        TrainingVideoModel.id == video_id
    ).first()
    
    if not video:
        raise HTTPException(status_code=404, detail="Video no encontrado")
    
    return video