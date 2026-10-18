from uuid import UUID
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func

from config.db import get_session
from models.models import Notification, User
from schemas.notification import NotificationOut, NotificationSummary, UnreadCountOut
from config.auth import get_current_user

notifications_router = APIRouter(prefix="/notifications", tags=["Notificaciones"])


# ── GET /api/notifications ────────────────────────────────────────────────────
@notifications_router.get("/", response_model=NotificationSummary)
def get_my_notifications(
    session     : Session = Depends(get_session),
    current_user: User    = Depends(get_current_user),
):
    notifications = (
        session.query(Notification)
        .filter(Notification.user_id == current_user.id)
        .order_by(Notification.created_at.desc())
        .all()
    )

    unread_count = sum(1 for n in notifications if not n.is_read)

    return NotificationSummary(
        total            = len(notifications),
        unread_count     = unread_count,
        notifications    = notifications,
    )


# ── GET /api/notifications/unread-count ───────────────────────────────────────
@notifications_router.get("/unread-count", response_model=UnreadCountOut)
def get_unread_count(
    session     : Session = Depends(get_session),
    current_user: User    = Depends(get_current_user),
):
    count = (
        session.query(func.count(Notification.id))
        .filter(
            Notification.user_id == current_user.id,
            Notification.is_read.is_(False),
        )
        .scalar()
    )
    return UnreadCountOut(unread_count=count or 0)


# ── PATCH /api/notifications/{id}/read ───────────────────────────────────────
@notifications_router.patch("/{notification_id}/read", response_model=NotificationOut)
def mark_as_read(
    notification_id: UUID,
    session        : Session = Depends(get_session),
    current_user   : User    = Depends(get_current_user),
):
    notification = (
        session.query(Notification)
        .filter(
            Notification.id      == notification_id,
            Notification.user_id == current_user.id,
        )
        .first()
    )

    if not notification:
        raise HTTPException(status_code=404, detail="Notificación no encontrada")

    if not notification.is_read:
        notification.is_read = True
        notification.read_at = datetime.now(timezone.utc)
        session.commit()
        session.refresh(notification)

    return notification


# ── DELETE /api/notifications/clear ──────────────────────────────────────────
@notifications_router.delete("/clear")
def clear_read_notifications(
    session     : Session = Depends(get_session),
    current_user: User    = Depends(get_current_user),
):
    deleted = (
        session.query(Notification)
        .filter(
            Notification.user_id == current_user.id,
            Notification.is_read == True,
        )
        .delete()
    )
    session.commit()

    return {"message": f"{deleted} notificaciones eliminadas"}