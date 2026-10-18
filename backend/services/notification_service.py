import os
import smtplib
import logging
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from string import Template
from pathlib import Path
from uuid import UUID
from sqlalchemy.orm import Session

from models.models import Notification, NotificationType, Order, User, UserRole

logger = logging.getLogger(__name__)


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


# =====================
# EMAILS QUE SÍ SE ENVÍAN
# =====================
NOTIFY_BY_EMAIL = {
    NotificationType.pedido_nuevo,
    NotificationType.pedido_listo,
}

EMAIL_TEMPLATES = {
    NotificationType.pedido_nuevo : "pedido_nuevo.html",
    NotificationType.pedido_listo : "pedido_listo.html",
}

EMAIL_SUBJECTS = {
    NotificationType.pedido_nuevo : lambda short_id: f"¡Gracias por tu compra! Pedido #{short_id}",
    NotificationType.pedido_listo : lambda short_id: f"Tu pedido #{short_id} está listo para recoger",
}


# =====================
# CARGAR TEMPLATE HTML
# =====================
def _load_template(filename: str, **kwargs) -> str:
    base_dir      = Path(__file__).resolve().parent.parent
    template_path = base_dir / "templates" / filename

    with open(template_path, "r", encoding="utf-8") as f:
        html = f.read()

    return Template(html).safe_substitute(**kwargs)


# =====================
# CREAR NOTIFICACIÓN EN BD
# =====================
def create_notification(
    db      : Session,
    user_id : UUID,
    ntype   : NotificationType,
    order_id: UUID,
) -> Notification:
    short_id  = str(order_id)[:8].upper() if order_id else ""
    copy_info = NOTIFICATION_COPY.get(ntype)

    if copy_info:
        title   = copy_info["title"](short_id)
        message = copy_info["message"](short_id)
    else:
        title   = ntype.value
        message = ntype.value

    notification = Notification(
        user_id        = user_id,
        type           = ntype,
        title          = title,
        message        = message,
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
def notify_admins_new_order(
    db   : Session,
    order: Order,
) -> None:
    active_admins = (
        db.query(User)
        .filter(
            User.role == UserRole.admin,
            User.is_active.is_(True),
        )
        .all()
    )

    if not active_admins:
        logger.warning(
            "No se encontraron administradores activos para notificar el pedido %s",
            order.id,
        )
        return

    # Consultar en una sola query los admins que ya tienen la notificación para esta orden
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
# ENVIAR EMAIL
# =====================
def send_notification_email(user: User, ntype: NotificationType, order: Order) -> None:
    smtp_host = os.getenv("SMTP_HOST")
    smtp_port = int(os.getenv("SMTP_PORT", 587))
    smtp_user = os.getenv("SMTP_USER")
    smtp_pass = os.getenv("SMTP_PASSWORD")

    if not all([smtp_host, smtp_user, smtp_pass]):
        print("[EMAIL] Variables SMTP no configuradas, se omite envío.")
        return

    short_id     = str(order.id)[:8].upper()
    total_amount = f"{order.total_amount:,.2f}"
    first_name   = user.first_name or user.email

    subject       = EMAIL_SUBJECTS[ntype](short_id)
    template_file = EMAIL_TEMPLATES[ntype]

    try:
        html_body = _load_template(
            template_file,
            first_name   = first_name,
            short_id     = short_id,
            total_amount = total_amount,
        )
    except FileNotFoundError:
        print(f"[EMAIL] Template no encontrado: {template_file}, se omite envío.")
        return

    msg            = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"]    = smtp_user
    msg["To"]      = user.email

    msg.attach(MIMEText(html_body, "html"))

    try:
        with smtplib.SMTP(smtp_host, smtp_port) as server:
            server.starttls()
            server.login(smtp_user, smtp_pass)
            server.sendmail(smtp_user, user.email, msg.as_string())
        print(f"[EMAIL] Enviado a {user.email} — {subject}")
    except Exception as e:
        print(f"[EMAIL] Error al enviar: {e}")


# =====================
# FUNCIÓN PRINCIPAL
# =====================
def notify_order_status(
    db    : Session,
    order : Order,
    ntype : NotificationType,
) -> None:
    user = order.client
    if not user:
        return

    create_notification(
        db       = db,
        user_id  = user.id,
        ntype    = ntype,
        order_id = order.id,
    )

    if ntype in NOTIFY_BY_EMAIL:
        send_notification_email(user, ntype, order)