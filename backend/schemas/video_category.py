from pydantic import BaseModel
from datetime import datetime


class VideoCategoryBase(BaseModel):
    name: str


class VideoCategoryCreate(VideoCategoryBase):
    pass


class VideoCategoryResponse(VideoCategoryBase):
    id: int
    is_active: int
    created_at: datetime

    class Config:
        from_attributes = True
