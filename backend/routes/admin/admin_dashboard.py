import traceback
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session, selectinload
from sqlalchemy import select, func
from config.db import get_session
from datetime import datetime, timezone

from models.models import (
    Product as ProductModel,
    Brand as BrandModel,
    Category as CategoryModel,
    TrainingVideo as TrainingVideoModel,
    Webinar as WebinarModel,
    WebinarRegistration as WebinarRegistrationModel,
    ContactMessage as ContactMessageModel,
    Guide as GuideModel
)

admin_dashboard = APIRouter(prefix="/dashboard", tags=["Admin - Dashboard"])

def model_to_dict(obj):
    return {c.name: getattr(obj, c.name) for c in obj.__table__.columns}

@admin_dashboard.get("/")
async def get_dashboard(session: Session = Depends(get_session)):
    try:
        def count(model, condition=None):
            q = select(func.count()).select_from(model)
            if condition is not None:
                q = q.where(condition)
            return session.execute(q).scalar()

        total_products      = count(ProductModel)
        total_videos        = count(TrainingVideoModel, TrainingVideoModel.is_active == True)
        total_registrations = count(WebinarRegistrationModel)
        total_messages      = count(ContactMessageModel)
        total_brands        = count(BrandModel)
        total_categories    = count(CategoryModel)
        total_guides        = count(GuideModel)
        total_webinars      = count(WebinarModel, WebinarModel.is_active == True)

        recent_products_raw = session.execute(
            select(ProductModel)
            .options(selectinload(ProductModel.category), selectinload(ProductModel.brand))
            .order_by(ProductModel.id.desc())
            .limit(4)
        ).scalars().all()

        recent_products = [
            {
                **model_to_dict(p),
                "category": model_to_dict(p.category) if p.category else None,
                "brand":    model_to_dict(p.brand)    if p.brand    else None,
            }
            for p in recent_products_raw
        ]

        recent_videos_raw = session.execute(
            select(TrainingVideoModel)
            .where(TrainingVideoModel.is_active == True)
            .order_by(TrainingVideoModel.created_at.desc())
            .limit(6)
        ).scalars().all()

        recent_videos = [model_to_dict(v) for v in recent_videos_raw]

        upcoming_webinars_raw = session.execute(
            select(WebinarModel, func.count(WebinarRegistrationModel.id).label("registration_count"))
            .outerjoin(WebinarRegistrationModel, WebinarRegistrationModel.webinar_id == WebinarModel.id)
            .where(WebinarModel.is_active == True, WebinarModel.event_date >= datetime.now(timezone.utc))
            .group_by(WebinarModel.id)
            .order_by(WebinarModel.event_date.asc())
            .limit(3)
        ).all()

        upcoming_webinars = [
            {**model_to_dict(w), "registration_count": count}
            for w, count in upcoming_webinars_raw
        ]

        return {
            "stats": {
                "total_products":      total_products,
                "total_videos":        total_videos,
                "total_registrations": total_registrations,
                "total_messages":      total_messages,
                "total_brands":        total_brands,
                "total_categories":    total_categories,
                "total_guides":        total_guides,
                "total_webinars":      total_webinars,
            },
            "recent_products":   recent_products,
            "recent_videos":     recent_videos,
            "upcoming_webinars": upcoming_webinars,
        }

    except Exception as e:
        traceback.print_exc()
        raise