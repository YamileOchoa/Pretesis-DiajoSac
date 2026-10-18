import logging
from dataclasses import dataclass
from datetime import datetime, timezone
from uuid import UUID

from sqlalchemy.orm import Session, joinedload

from models.models import (
    Notification, NotificationType,
    Order, OrderItem, OrderStatus,
    Payment, PaymentStatus,
    Product, ProductVariant,
    PurchaseHistory,
)
from services.notification_service import (
    build_order_email_payload,
    notify_order_status,
)

logger = logging.getLogger(__name__)


# =====================
# EXCEPCIONES
# =====================
class OrderNotFoundError(Exception):
    pass


class InvalidTransitionError(Exception):
    pass


class SameStatusError(Exception):
    pass


class CancelReasonRequiredError(Exception):
    pass


# =====================
# TRANSICIONES
# =====================
VALID_TRANSITIONS: dict[OrderStatus, set[OrderStatus]] = {
    OrderStatus.pendiente  : {OrderStatus.confirmado, OrderStatus.cancelado},
    OrderStatus.confirmado : {OrderStatus.listo, OrderStatus.cancelado},
    OrderStatus.listo      : {OrderStatus.entregado, OrderStatus.cancelado},
    OrderStatus.entregado  : set(),
    OrderStatus.cancelado  : set(),
}

STATUS_NOTIFICATION_MAP = {
    OrderStatus.confirmado : NotificationType.pedido_confirmado,
    OrderStatus.listo      : NotificationType.pedido_listo,
    OrderStatus.entregado  : NotificationType.pedido_entregado,
    OrderStatus.cancelado  : NotificationType.pedido_cancelado,
}


@dataclass
class StatusChangeResult:
    order_id       : UUID
    refund_pending : bool
    email_payload  : dict | None


def validate_transition(current: OrderStatus, target: OrderStatus) -> None:
    if current == target:
        raise SameStatusError(f"El pedido ya está en estado '{current.value}'")

    allowed = VALID_TRANSITIONS.get(current, set())
    if target not in allowed:
        if not allowed:
            raise InvalidTransitionError(
                f"El pedido en estado '{current.value}' es final y no puede cambiar"
            )
        valid_str = ", ".join(sorted(s.value for s in allowed))
        raise InvalidTransitionError(
            f"Transición inválida: '{current.value}' → '{target.value}'. "
            f"Permitidas desde '{current.value}': {valid_str}"
        )


# =====================
# AUXILIARES
# =====================
def _has_approved_payment(db: Session, order_id: UUID) -> bool:
    return (
        db.query(Payment.id)
        .filter(Payment.order_id == order_id, Payment.status == PaymentStatus.aprobado)
        .first()
        is not None
    )


def _return_stock(db: Session, order_id: UUID) -> None:
    items = db.query(OrderItem).filter(OrderItem.order_id == order_id).all()
    for item in items:
        if item.variant_id:
            variant = (
                db.query(ProductVariant)
                .filter(ProductVariant.id == item.variant_id)
                .with_for_update()
                .first()
            )
            if variant:
                variant.stock += item.quantity
        else:
            product = (
                db.query(Product)
                .filter(Product.id == item.product_id)
                .with_for_update()
                .first()
            )
            if product:
                product.stock += item.quantity


def _mark_admin_pending_as_read(db: Session, order_id: UUID, now: datetime) -> None:
    db.query(Notification).filter(
        Notification.reference_id == order_id,
        Notification.type == NotificationType.pedido_pendiente,
        Notification.is_read.is_(False),
    ).update(
        {"is_read": True, "read_at": now},
        synchronize_session=False,
    )


def _fill_purchase_history(db: Session, order: Order, now: datetime) -> None:
    """
    Una fila por item al pasar a entregado. No duplica porque 'entregado' es
    un estado final y la orden está bloqueada con FOR UPDATE.
    """
    items = (
        db.query(OrderItem)
        .options(joinedload(OrderItem.product))
        .filter(OrderItem.order_id == order.id)
        .all()
    )
    for item in items:
        if not item.product:
            continue
        db.add(
            PurchaseHistory(
                user_id      = order.client_id,
                product_id   = item.product_id,
                category_id  = item.product.category_id,
                brand_id     = item.product.brand_id,
                quantity     = item.quantity,
                purchased_at = now,
            )
        )


# =====================
# CAMBIAR ESTADO
# =====================
def change_order_status(
    db           : Session,
    order_id     : UUID,
    new_status   : OrderStatus,
    admin_notes  : str | None = None,
    cancel_reason: str | None = None,
) -> StatusChangeResult:
    # Bloquea la fila: el segundo admin (o doble clic) espera y luego recibe 409
    order = (
        db.query(Order)
        .filter(Order.id == order_id)
        .with_for_update()
        .first()
    )
    if not order:
        raise OrderNotFoundError("Pedido no encontrado")

    validate_transition(order.status, new_status)

    cancel_reason = (cancel_reason or "").strip() or None
    if new_status == OrderStatus.cancelado and not cancel_reason:
        raise CancelReasonRequiredError("Se requiere un motivo para cancelar el pedido")

    now            = datetime.now(timezone.utc)
    refund_pending = False
    left_pending   = order.status == OrderStatus.pendiente

    if new_status == OrderStatus.confirmado:
        order.confirmed_at = now
    elif new_status == OrderStatus.listo:
        order.ready_at = now
    elif new_status == OrderStatus.entregado:
        order.delivered_at = now
    elif new_status == OrderStatus.cancelado:
        order.cancelled_at  = now
        order.cancel_reason = cancel_reason

    order.status = new_status
    if admin_notes:
        order.admin_notes = admin_notes

    if new_status == OrderStatus.cancelado and _has_approved_payment(db, order.id):
        _return_stock(db, order.id)
        refund_pending = True

    if new_status == OrderStatus.entregado:
        _fill_purchase_history(db, order, now)

    if left_pending:
        _mark_admin_pending_as_read(db, order.id, now)

    ntype         = STATUS_NOTIFICATION_MAP[new_status]
    email_payload = None
    notification  = notify_order_status(db=db, order=order, ntype=ntype, cancel_reason=cancel_reason)
    if notification:
        email_payload = build_order_email_payload(order, ntype, cancel_reason)

    result = StatusChangeResult(
        order_id       = order.id,
        refund_pending = refund_pending,
        email_payload  = email_payload,
    )
    db.commit()
    return result