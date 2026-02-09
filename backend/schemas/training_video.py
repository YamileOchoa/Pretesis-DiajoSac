from pydantic import BaseModel
from datetime import datetime
from typing import Optional


class TrainingVideoBase(BaseModel):
    title: str
    description: Optional[str]

    youtube_url: str
    youtube_id: str
    thumbnail_url: str

    duration_minutes: int
    category_id: int


class TrainingVideoCreate(TrainingVideoBase):
    pass


class TrainingVideoResponse(TrainingVideoBase):
    id: int
    is_featured: int
    is_new: int
    is_active: int
    created_at: datetime

    class Config:
        from_attributes = True
