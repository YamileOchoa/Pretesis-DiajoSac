import io
import uuid
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session, selectinload
from sqlalchemy import desc

from config.db import get_session
from config.auth import get_current_user
from models.models import Order, OrderItem, Payment, OrderStatus, User
from schemas.order import (
    OrderDetail, OrderListResponse, OrderSummary, OrderPaymentDetail
)
from utils.comprobante_generator import generar_comprobante_pdf

orders_router = APIRouter(prefix="/orders", tags=["Orders"])


# ══════════════════════════════════════════════════════════════
#  GET /api/orders — Historial paginado con filtros
# ══════════════════════════════════════════════════════════════
@orders_router.get("", response_model=OrderListResponse, summary="Historial de pedidos del cliente")
def get_orders(
    page   : int           = Query(1, ge=1),
    limit  : int           = Query(10, ge=1, le=50),
    status : Optional[str] = Query(None, description="Filtrar por estado: pendiente, confirmado, listo, entregado, cancelado"),
    session: Session       = Depends(get_session),
    user   : User          = Depends(get_current_user),
):
    query = session.query(Order).filter(Order.client_id == user.id)

    if status:
        try:
            status_enum = OrderStatus(status)
            query = query.filter(Order.status == status_enum)
        except ValueError:
            raise HTTPException(status_code=400, detail=f"Estado inválido: {status}")

    total  = query.count()
    pages  = max(1, (total + limit - 1) // limit)
    offset = (page - 1) * limit

    orders = (
        query
        .options(
            selectinload(Order.payments),
            selectinload(Order.items),
        )
        .order_by(desc(Order.created_at))
        .offset(offset)
        .limit(limit)
        .all()
    )

    results = []
    for order in orders:
        payment = order.payments[-1] if order.payments else None
        results.append(OrderSummary(
            id           = order.id,
            status       = order.status.value,
            total_amount = order.total_amount,
            created_at   = order.created_at,
            confirmed_at = order.confirmed_at,
            cancelled_at = order.cancelled_at,
            items_count  = len(order.items),
            payment      = OrderPaymentDetail(
                id             = payment.id,
                status         = payment.status.value,
                payment_method = payment.payment_method,
                amount         = payment.amount,
                paid_at        = payment.paid_at,
            ) if payment else None,
        ))

    return OrderListResponse(
        total   = total,
        page    = page,
        pages   = pages,
        limit   = limit,
        results = results,
    )


# ══════════════════════════════════════════════════════════════
#  GET /api/orders/{order_id} — Detalle completo de un pedido
# ══════════════════════════════════════════════════════════════
@orders_router.get("/{order_id}", response_model=OrderDetail, summary="Detalle de un pedido")
def get_order_detail(
    order_id: uuid.UUID,
    session : Session = Depends(get_session),
    user    : User    = Depends(get_current_user),
):
    order = (
        session.query(Order)
        .filter(Order.id == order_id)
        .options(
            selectinload(Order.payments),
            selectinload(Order.items).selectinload(OrderItem.product),
            selectinload(Order.items).selectinload(OrderItem.variant),
        )
        .first()
    )

    if not order:
        raise HTTPException(status_code=404, detail="Pedido no encontrado")

    if str(order.client_id) != str(user.id):
        raise HTTPException(status_code=403, detail="No autorizado")

    payment = order.payments[-1] if order.payments else None

    return OrderDetail(
        id            = order.id,
        status        = order.status.value,
        total_amount  = order.total_amount,
        notes         = order.notes,
        created_at    = order.created_at,
        confirmed_at  = order.confirmed_at,
        ready_at      = order.ready_at,
        delivered_at  = order.delivered_at,
        cancelled_at  = order.cancelled_at,
        cancel_reason = order.cancel_reason,
        items         = order.items,
        payment       = OrderPaymentDetail(
            id             = payment.id,
            status         = payment.status.value,
            payment_method = payment.payment_method,
            amount         = payment.amount,
            paid_at        = payment.paid_at,
        ) if payment else None,
    )


# ══════════════════════════════════════════════════════════════
#  GET /api/orders/{order_id}/comprobante — Descarga el PDF
# ══════════════════════════════════════════════════════════════
@orders_router.get("/{order_id}/comprobante", summary="Descargar comprobante en PDF")
def descargar_comprobante(
    order_id: uuid.UUID,
    session : Session = Depends(get_session),
    user    : User    = Depends(get_current_user),
):
    order = (
        session.query(Order)
        .filter(Order.id == order_id)
        .options(
            selectinload(Order.client),
            selectinload(Order.payments),
            selectinload(Order.items).selectinload(OrderItem.product),
            selectinload(Order.items).selectinload(OrderItem.variant),
        )
        .first()
    )

    if not order:
        raise HTTPException(status_code=404, detail="Pedido no encontrado")

    if str(order.client_id) != str(user.id):
        raise HTTPException(status_code=403, detail="No autorizado")

    pdf_bytes      = generar_comprobante_pdf(order)
    order_id_short = str(order.id).upper().replace("-", "")[:8]

    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={
            "Content-Disposition": f"attachment; filename=comprobante-{order_id_short}.pdf"
        },
    )