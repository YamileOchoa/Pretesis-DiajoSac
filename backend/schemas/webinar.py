from pydantic import BaseModel
from datetime import datetime
from typing import Optional


class WebinarBase(BaseModel):
    title: str
    description: Optional[str]

    event_date: datetime
    start_time: str
    end_time: str


class WebinarCreate(WebinarBase):
    pass


class WebinarResponse(WebinarBase):
    id: int
    is_active: int
    created_at: datetime

    class Config:
        from_attributes = True
