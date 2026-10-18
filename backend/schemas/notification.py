from pydantic import BaseModel
from typing import Optional
from uuid import UUID
from datetime import datetime


class NotificationOut(BaseModel):
    id             : UUID
    type           : str
    title          : str
    message        : str
    reference_id   : Optional[UUID] = None
    reference_type : Optional[str]  = None
    is_read        : bool
    read_at        : Optional[datetime] = None
    created_at     : datetime

    class Config:
        from_attributes = True


class NotificationSummary(BaseModel):
    total       : int
    unread_count: int
    notifications: list[NotificationOut]


class UnreadCountOut(BaseModel):
    unread_count: int