import html
import logging
import os
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from pathlib import Path
from string import Template
from uuid import UUID

from sqlalchemy.orm import Session

from models.models import Notification, NotificationType, Order, User, UserRole

logger = logging.getLogger(__name__)

SMTP_TIMEOUT = 10


# =====================
# TEXTOS DE NOTIFICACIONES (COPY)
# =====================
NOTIFICATION_COPY = {
    NotificationType.pedido_nuevo: {
        "title"  : lambda short_id: f"Pedido #{short_id} recibido",
        "message": lambda short_id: "Recibimos tu pedido y tu pago. Te avisaremos cuando sea confirmado.",
    },
    NotificationType.pedido_pendiente: {
        "title"  : lambda short_id: f"Pedido pendiente #{short_id}",
        "message": lambda short_id: "Hay un nuevo pedido pagado esperando tu confirmación.",
    },
    NotificationType.pedido_confirmado: {
        "title"  : lambda short_id: f"Pedido #{short_id} confirmado",
        "message": lambda short_id: "Tu pedido fue confirmado. Te avisaremos cuando esté listo para recoger en tienda.",
    },
    NotificationType.pedido_listo: {
        "title"  : lambda short_id: f"Pedido #{short_id} listo para recoger",
        "message": lambda short_id: "Ya puedes recogerlo en nuestra tienda.",
    },
    NotificationType.pedido_entregado: {
        "title"  : lambda short_id: f"Pedido #{short_id} entregado",
        "message": lambda short_id: "Gracias por tu compra.",
    },
    NotificationType.pedido_cancelado: {
        "title"  : lambda short_id: f"Pedido #{short_id} cancelado",
        "message": lambda short_id: "Tu pedido fue cancelado.",
    },
}

NOTIFY_BY_EMAIL = {
    NotificationType.pedido_nuevo,
    NotificationType.pedido_confirmado,
    NotificationType.pedido_listo,
    NotificationType.pedido_entregado,
    NotificationType.pedido_cancelado,
}

EMAIL_TEMPLATES = {
    NotificationType.pedido_nuevo      : "pedido_nuevo.html",
    NotificationType.pedido_confirmado : "pedido_confirmado.html",
    NotificationType.pedido_listo      : "pedido_listo.html",
    NotificationType.pedido_entregado  : "pedido_entregado.html",
    NotificationType.pedido_cancelado  : "pedido_cancelado.html",
}

EMAIL_SUBJECTS = {
    NotificationType.pedido_nuevo      : lambda short_id: f"¡Gracias por tu compra! Pedido #{short_id}",
    NotificationType.pedido_confirmado : lambda short_id: f"Tu pedido #{short_id} ha sido confirmado",
    NotificationType.pedido_listo      : lambda short_id: f"Tu pedido #{short_id} está listo para recoger",
    NotificationType.pedido_entregado  : lambda short_id: f"Tu pedido #{short_id} fue entregado",
    NotificationType.pedido_cancelado  : lambda short_id: f"Tu pedido #{short_id} fue cancelado",
}


# =====================
# TEMPLATE HTML
# =====================
def _load_template(filename: str, **kwargs) -> str:
    base_dir      = Path(__file__).resolve().parent.parent
    template_path = base_dir / "templates" / filename

    with open(template_path, "r", encoding="utf-8") as f:
        raw = f.read()

    return Template(raw).safe_substitute(**kwargs)


# =====================
# CREAR NOTIFICACIÓN EN BD (solo flush)
# =====================
def create_notification(
    db      : Session,
    user_id : UUID,
    ntype   : NotificationType,
    order_id: UUID,
    message : str | None = None,
) -> Notification:
    short_id  = str(order_id)[:8].upper() if order_id else ""
    copy_info = NOTIFICATION_COPY.get(ntype)

    if copy_info:
        title      = copy_info["title"](short_id)
        final_text = message or copy_info["message"](short_id)
    else:
        title      = ntype.value
        final_text = message or ntype.value

    notification = Notification(
        user_id        = user_id,
        type           = ntype,
        title          = title,
        message        = final_text,
        reference_id   = order_id,
        reference_type = "order",
        is_read        = False,
    )
    db.add(notification)
    db.flush()
    return notification


# =====================
# NOTIFICAR A ADMINISTRADORES
# =====================
def notify_admins_new_order(db: Session, order: Order) -> None:
    active_admins = (
        db.query(User)
        .filter(User.role == UserRole.admin, User.is_active.is_(True))
        .all()
    )

    if not active_admins:
        logger.warning(
            "No se encontraron administradores activos para notificar el pedido %s",
            order.id,
        )
        return

    existing_admin_ids = {
        row[0]
        for row in db.query(Notification.user_id)
        .filter(
            Notification.reference_id == order.id,
            Notification.type == NotificationType.pedido_pendiente,
        )
        .all()
    }

    for admin in active_admins:
        if admin.id not in existing_admin_ids:
            create_notification(
                db       = db,
                user_id  = admin.id,
                ntype    = NotificationType.pedido_pendiente,
                order_id = order.id,
            )


# =====================
# NOTIFICAR AL CLIENTE (solo BD: flush, sin commit y sin SMTP)
# =====================
def notify_order_status(
    db           : Session,
    order        : Order,
    ntype        : NotificationType,
    cancel_reason: str | None = None,
) -> Notification | None:
    user = order.client
    if not user:
        return None

    # Evitar duplicados: solo crear si no existe notificación previa del mismo tipo para este pedido
    existing = (
        db.query(Notification)
        .filter(
            Notification.user_id == user.id,
            Notification.reference_id == order.id,
            Notification.type == ntype,
        )
        .first()
    )
    if existing:
        return None

    message = None
    if ntype == NotificationType.pedido_cancelado and cancel_reason:
        message = f"Tu pedido fue cancelado. Motivo: {cancel_reason}"

    return create_notification(
        db       = db,
        user_id  = user.id,
        ntype    = ntype,
        order_id = order.id,
        message  = message,
    )


# =====================
# DATOS PRIMITIVOS PARA EL CORREO
# =====================
def build_order_email_payload(
    order        : Order,
    ntype        : NotificationType,
    cancel_reason: str | None = None,
) -> dict | None:
    """Devuelve datos primitivos o None si el tipo no envía correo."""
    if ntype not in NOTIFY_BY_EMAIL:
        return None

    user = order.client
    if not user or not user.email:
        return None

    return {
        "ntype"        : ntype.value,
        "email"        : user.email,
        "first_name"   : user.first_name or user.email,
        "short_id"     : str(order.id)[:8].upper(),
        "total_amount" : f"{order.total_amount:,.2f}",
        "cancel_reason": cancel_reason or "",
    }


# =====================
# ENVIAR CORREO (se agenda con BackgroundTasks DESPUÉS del commit)
# =====================
def send_notification_email(payload: dict | None) -> None:
    if not payload:
        return

    smtp_host = os.getenv("SMTP_HOST")
    smtp_port = int(os.getenv("SMTP_PORT", 587))
    smtp_user = os.getenv("SMTP_USER")
    smtp_pass = os.getenv("SMTP_PASSWORD")

    if not all([smtp_host, smtp_user, smtp_pass]):
        logger.info("Variables SMTP no configuradas, se omite el envío del correo.")
        return

    try:
        ntype     = NotificationType(payload["ntype"])
        subject   = EMAIL_SUBJECTS[ntype](payload["short_id"])
        html_body = _load_template(
            EMAIL_TEMPLATES[ntype],
            first_name    = html.escape(payload["first_name"]),
            short_id      = html.escape(payload["short_id"]),
            total_amount  = html.escape(payload["total_amount"]),
            cancel_reason = html.escape(payload.get("cancel_reason", "")),
        )
    except Exception:
        logger.exception("No se pudo preparar el correo del pedido")
        return

    msg            = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"]    = smtp_user
    msg["To"]      = payload["email"]
    msg.attach(MIMEText(html_body, "html"))

    try:
        with smtplib.SMTP(smtp_host, smtp_port, timeout=SMTP_TIMEOUT) as server:
            server.starttls()
            server.login(smtp_user, smtp_pass)
            server.sendmail(smtp_user, payload["email"], msg.as_string())
        logger.info("Correo enviado: %s", subject)
    except Exception:
        logger.exception("Error al enviar el correo del pedido")