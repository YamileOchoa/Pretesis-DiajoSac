from datetime import datetime, timezone
from uuid import UUID
from typing import Optional, List

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, selectinload

from config.db import get_session
from models.models import (
    Order, OrderItem, Payment, User, OrderStatus, PaymentStatus, NotificationType
)
from schemas.order import OrderDetail, OrderListItem, OrderItemDetail, OrderStatusUpdate
from schemas.payment import PaymentDetail
from services.notification_service import notify_order_status

admin_orders = APIRouter(prefix="/orders", tags=["Admin - Órdenes"])


# ── STATUS → TIPO DE NOTIFICACIÓN ─────────────────────────────────────────────

STATUS_NOTIFICATION_MAP = {
    OrderStatus.confirmado: NotificationType.pedido_confirmado,
    OrderStatus.listo      : NotificationType.pedido_listo,
    OrderStatus.entregado  : NotificationType.pedido_entregado,
    OrderStatus.cancelado  : NotificationType.pedido_cancelado,
}


# ── Helpers ──────────────────────────────────────────────────────────────────

def _order_list_item(order: Order, client: User | None) -> OrderListItem:
    return OrderListItem(
        id           = order.id,
        client_email = client.email      if client else None,
        client_name  = f"{client.first_name or ''} {client.last_name or ''}".strip() if client else None,
        status       = order.status.value,
        total_amount = order.total_amount,
        notes        = order.notes,
        created_at   = order.created_at,
    )


def _payment_detail(p: Payment) -> PaymentDetail:
    return PaymentDetail(
        id             = p.id,
        order_id       = p.order_id,
        mp_payment_id  = p.mp_payment_id,
        amount         = p.amount,
        currency       = p.currency,
        status         = p.status.value,
        payment_method = p.payment_method,
        error_message  = p.error_message,
        paid_at        = p.paid_at,
        created_at     = p.created_at,
    )


def _order_item_detail(oi: OrderItem) -> OrderItemDetail:
    variant_info = None
    if oi.variant:
        parts = []
        if oi.variant.size:
            parts.append(f"Talla {oi.variant.size}")
        if oi.variant.color:
            parts.append(oi.variant.color)
        variant_info = " / ".join(parts) if parts else None

    return OrderItemDetail(
        id           = oi.id,
        product_id   = oi.product_id,
        variant_id   = oi.variant_id,
        quantity     = oi.quantity,
        unit_price   = oi.unit_price,
        product_name = oi.product.name if oi.product else None,
        variant_info = variant_info,
    )


# ── GET /orders ───────────────────────────────────────────────────────────────

@admin_orders.get("/", response_model=List[OrderListItem])
def list_orders(
    status:  Optional[str] = Query(None, description="Filtrar por status de la orden"),
    session: Session       = Depends(get_session),
):
    query = session.query(Order).options(selectinload(Order.client))

    if status:
        try:
            status_enum = OrderStatus(status)
        except ValueError:
            valid = [s.value for s in OrderStatus]
            raise HTTPException(status_code=400, detail=f"Status inválido. Valores válidos: {valid}")
        query = query.filter(Order.status == status_enum)

    orders = query.order_by(Order.created_at.desc()).all()
    return [_order_list_item(o, o.client) for o in orders]


# ── GET /orders/{order_id} ────────────────────────────────────────────────────

@admin_orders.get("/{order_id}", response_model=OrderDetail)
def get_order(
    order_id: UUID,
    session:  Session = Depends(get_session),
):
    order = (
        session.query(Order)
        .filter(Order.id == order_id)
        .options(
            selectinload(Order.items).selectinload(OrderItem.product),
            selectinload(Order.items).selectinload(OrderItem.variant),
            selectinload(Order.payments),
            selectinload(Order.client),
        )
        .first()
    )
    if not order:
        raise HTTPException(status_code=404, detail="Orden no encontrada")

    return OrderDetail(
        id           = order.id,
        status       = order.status.value,
        total_amount = order.total_amount,
        notes        = order.notes,
        created_at   = order.created_at,
        items        = [_order_item_detail(oi) for oi in order.items],
        payments     = [_payment_detail(p) for p in order.payments],
    )


# ── PATCH /orders/{order_id}/status ──────────────────────────────────────────

@admin_orders.patch("/{order_id}/status")
def update_order_status(
    order_id: UUID,
    body:     OrderStatusUpdate,
    session:  Session = Depends(get_session),
):
    order = (
        session.query(Order)
        .filter(Order.id == order_id)
        .options(selectinload(Order.client))
        .first()
    )
    if not order:
        raise HTTPException(status_code=404, detail="Orden no encontrada")

    try:
        new_status = OrderStatus(body.status)
    except ValueError:
        valid = [s.value for s in OrderStatus]
        raise HTTPException(status_code=400, detail=f"Status inválido. Valores válidos: {valid}")

    now = datetime.now(timezone.utc)

    if new_status == OrderStatus.confirmado:
        order.confirmed_at = now
    elif new_status == OrderStatus.listo:
        order.ready_at = now
    elif new_status == OrderStatus.entregado:
        order.delivered_at = now
    elif new_status == OrderStatus.cancelado:
        order.cancelled_at  = now
        order.cancel_reason = body.cancel_reason

    order.status      = new_status
    order.admin_notes = body.admin_notes or order.admin_notes

    session.commit()

    # ── Notificación + Email ──────────────────────────────────────────────────
    ntype = STATUS_NOTIFICATION_MAP.get(new_status)
    if ntype:
        notify_order_status(db=session, order=order, ntype=ntype)
        session.commit()

    return {"message": f"Orden actualizada a '{new_status.value}'", "order_id": str(order.id)}