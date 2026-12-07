from datetime import datetime
from typing import Literal, Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from models.models import PostStatus


class GeneratePostRequest(BaseModel):
    product_id: int
    tone: Literal["profesional", "cercano", "urgente"] = "profesional"
    extra_instructions: Optional[str] = Field(default=None, max_length=300)


class SocialPostUpdate(BaseModel):
    ai_title: Optional[str] = Field(default=None, max_length=80)
    ai_description: Optional[str] = Field(default=None, max_length=1800)
    ai_hashtags: Optional[list[str]] = Field(default=None, max_length=30)
    image_url: Optional[str] = Field(default=None, max_length=500)


class PublishRequest(BaseModel):
    facebook: bool = True
    instagram: bool = True


class SocialPostOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    product_id: Optional[int] = None
    ai_title: Optional[str] = None
    ai_description: Optional[str] = None
    ai_hashtags: Optional[list[str]] = None
    image_url: Optional[str] = None
    status: PostStatus
    meta_post_id: Optional[str] = None
    facebook_published: bool
    instagram_published: bool
    published_at: Optional[datetime] = None
    error_message: Optional[str] = None
    created_at: datetime


class MetaStatusOut(BaseModel):
    dry_run: bool
    graph_version: str
    facebook_configured: bool
    instagram_configured: bool