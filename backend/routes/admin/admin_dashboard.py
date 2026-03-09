from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session, selectinload
from sqlalchemy.future import select as sa_select
from config.db import get_session
from datetime import datetime
from sqlalchemy import func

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

admin_dashboard = APIRouter(
    prefix="/dashboard",
    tags=["Admin - Dashboard"]
)

@admin_dashboard.get("/")
async def get_dashboard(session: Session = Depends(get_session)):

    # ── Estadísticas generales ──
    total_products      = session.query(ProductModel).count()
    total_videos        = session.query(TrainingVideoModel).filter(TrainingVideoModel.is_active == 1).count()
    total_registrations = session.query(WebinarRegistrationModel).count()
    total_messages      = session.query(ContactMessageModel).count()
    total_brands        = session.query(BrandModel).count()
    total_categories    = session.query(CategoryModel).count()
    total_guides        = session.query(GuideModel).count()
    total_webinars      = session.query(WebinarModel).filter(WebinarModel.is_active == 1).count()

    # ── Productos recientes (con relaciones) ──
    recent_products_query = (
        sa_select(ProductModel)
        .options(
            selectinload(ProductModel.category),
            selectinload(ProductModel.brand)
        )
        .order_by(ProductModel.id.desc())
        .limit(4)
    )
    recent_products = session.execute(recent_products_query).scalars().all()

    # ── Videos recientes ──
    recent_videos = (
        session.query(TrainingVideoModel)
        .filter(TrainingVideoModel.is_active == 1)
        .order_by(TrainingVideoModel.created_at.desc())
        .limit(6)
        .all()
    )

# ── Próximos webinars ──
    upcoming_webinars_query = (
        session.query(
            WebinarModel,
            func.count(WebinarRegistrationModel.id).label("registration_count")
        )
        .outerjoin(WebinarRegistrationModel, WebinarRegistrationModel.webinar_id == WebinarModel.id)
        .filter(
            WebinarModel.is_active == 1,
            WebinarModel.event_date >= datetime.now()
        )
        .group_by(WebinarModel.id)
        .order_by(WebinarModel.event_date.asc())
        .limit(3)
        .all()
    )

    upcoming_webinars = [
        {**{c.name: getattr(w, c.name) for c in w.__table__.columns}, "registration_count": count}
        for w, count in upcoming_webinars_query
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
        "recent_products":  recent_products,
        "recent_videos":    recent_videos,
        "upcoming_webinars": upcoming_webinars
    }