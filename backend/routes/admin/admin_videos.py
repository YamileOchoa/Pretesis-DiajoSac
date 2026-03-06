from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from config.db import get_session
from models.models import TrainingVideo as TrainingVideoModel, VideoCategory as VideoCategoryModel
from schemas.training_video import TrainingVideoCreate, TrainingVideoResponse, TrainingVideoUpdate
from schemas.video_category import VideoCategoryCreate, VideoCategoryResponse
from services.youtube_service import youtube_service

admin_videos = APIRouter(
    prefix="/videos",
    tags=["Admin - Videos"]
)

# =====================
# VIDEO CATEGORIES
# =====================

# Listar todas las categorías (activas e inactivas)
@admin_videos.get("/categories", response_model=list[VideoCategoryResponse])
async def get_video_categories(session: Session = Depends(get_session)):
    categories = session.query(VideoCategoryModel).order_by(VideoCategoryModel.name.asc()).all()
    if not categories:
        raise HTTPException(status_code=404, detail="No se encontraron categorías")
    return categories

# Crear categoría
@admin_videos.post("/categories", response_model=VideoCategoryResponse)
async def create_video_category(
    category_data: VideoCategoryCreate,
    session: Session = Depends(get_session)
):
    new_category = VideoCategoryModel(**category_data.model_dump())
    session.add(new_category)
    session.commit()
    session.refresh(new_category)
    return new_category

# Activar / desactivar categoría
@admin_videos.patch("/categories/{id}/toggle", response_model=VideoCategoryResponse)
async def toggle_video_category(
    id: int,
    session: Session = Depends(get_session)
):
    category = session.query(VideoCategoryModel).filter(VideoCategoryModel.id == id).first()
    if not category:
        raise HTTPException(status_code=404, detail="Categoría no encontrada")

    category.is_active = 0 if category.is_active == 1 else 1
    session.commit()
    session.refresh(category)
    return category

# Eliminar categoría
@admin_videos.delete("/categories/{id}")
async def delete_video_category(
    id: int,
    session: Session = Depends(get_session)
):
    category = session.query(VideoCategoryModel).filter(VideoCategoryModel.id == id).first()
    if not category:
        raise HTTPException(status_code=404, detail="Categoría no encontrada")

    session.delete(category)
    session.commit()
    return {"message": "Categoría eliminada exitosamente"}


# =====================
# TRAINING VIDEOS
# =====================

# Listar todos los videos (activos e inactivos)
@admin_videos.get("/", response_model=list[TrainingVideoResponse])
async def get_videos(session: Session = Depends(get_session)):
    videos = (
        session.query(TrainingVideoModel)
        .order_by(TrainingVideoModel.created_at.desc())
        .all()
    )
    if not videos:
        raise HTTPException(status_code=404, detail="No se encontraron videos")
    return videos

# Crear video (obtiene metadata de YouTube automáticamente)
@admin_videos.post("/", response_model=TrainingVideoResponse)
async def create_video(
    video_data: TrainingVideoCreate,
    session: Session = Depends(get_session)
):
    youtube_data = youtube_service.get_video_metadata(video_data.youtube_url)
    if not youtube_data:
        raise HTTPException(status_code=400, detail="No se pudo obtener información del video de YouTube")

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

# Editar propiedades del video
@admin_videos.patch("/{id}", response_model=TrainingVideoResponse)
async def update_video(
    id: int,
    video_data: TrainingVideoUpdate,
    session: Session = Depends(get_session)
):
    video = session.query(TrainingVideoModel).filter(TrainingVideoModel.id == id).first()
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

# Refrescar metadata desde YouTube
@admin_videos.patch("/{id}/refresh-metadata", response_model=TrainingVideoResponse)
async def refresh_video_metadata(
    id: int,
    session: Session = Depends(get_session)
):
    video = session.query(TrainingVideoModel).filter(TrainingVideoModel.id == id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video no encontrado")

    youtube_data = youtube_service.get_video_metadata(video.youtube_url)
    if not youtube_data:
        raise HTTPException(status_code=400, detail="No se pudo obtener información del video de YouTube")

    video.title = youtube_data['title']
    video.description = youtube_data['description']
    video.thumbnail_url = youtube_data['thumbnail_url']
    video.duration = youtube_data['duration']

    session.commit()
    session.refresh(video)
    return video

# Eliminar video
@admin_videos.delete("/{id}")
async def delete_video(
    id: int,
    session: Session = Depends(get_session)
):
    video = session.query(TrainingVideoModel).filter(TrainingVideoModel.id == id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video no encontrado")

    session.delete(video)
    session.commit()
    return {"message": "Video eliminado exitosamente"}