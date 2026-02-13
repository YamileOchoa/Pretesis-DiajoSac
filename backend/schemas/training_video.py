from pydantic import BaseModel
from datetime import datetime
from typing import Optional


class TrainingVideoCreate(BaseModel):
    youtube_url: str
    category_id: int
    is_featured: bool = False


class TrainingVideoBase(BaseModel):
    title: str
    description: Optional[str]
    youtube_url: str
    youtube_id: str
    thumbnail_url: str
    duration: str  
    category_id: int


class TrainingVideoResponse(TrainingVideoBase):
    id: int
    is_featured: int
    is_new: int
    is_active: int
    created_at: datetime

    class Config:
        from_attributes = True


class TrainingVideoUpdate(BaseModel):
    is_featured: Optional[bool] = None
    is_new: Optional[bool] = None
    is_active: Optional[bool] = None
    category_id: Optional[int] = None