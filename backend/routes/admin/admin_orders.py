import math
import io
from datetime import date, datetime, time, timedelta, timezone
from uuid import UUID

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy import String, cast, func, or_
from sqlalchemy.orm import Session, contains_eager, joinedload, selectinload
from utils.comprobante_generator import generar_comprobante_pdf

from config.db import get_session
from models.models import Order, OrderItem, OrderStatus, Payment, PaymentStatus, User
from schemas.admin_order import (
    AdminCustomerOut, AdminOrderDetail, AdminOrderItemOut, AdminOrderListResponse,
    AdminOrderStatusResponse, AdminOrderSummary, AdminPaymentOut,
    OrderStatsOut, OrderStatusUpdate,
)
from services import notification_service
from services.order_admin_service import (
    CancelReasonRequiredError, InvalidTransitionError,
    OrderNotFoundError, SameStatusError, change_order_status,
)

admin_orders = APIRouter(prefix="/orders", tags=["Admin - Pedidos"])

REFUND_NOTICE = (
    "El pedido fue cancelado y el stock devuelto. El reembolso NO es automático: "
    "debes realizarlo manualmente en Mercado Pago."
)


# =====================
# HELPERS
# =====================
def _approved_payment_condition():
    return Order.payments.any(Payment.status == PaymentStatus.aprobado)


def _pick_payment(order: Order) -> Payment | None:
    if not order.payments:
        return None
    approved = [p for p in order.payments if p.status == PaymentStatus.aprobado]
    if approved:
        return approved[0]
    epoch = datetime.min.replace(tzinfo=timezone.utc)
    return max(order.payments, key=lambda p: p.created_at or epoch)


def _customer(user: User, with_dni: bool = False) -> AdminCustomerOut:
    return AdminCustomerOut(
        id         = user.id,
        first_name = user.first_name,
        last_name  = user.last_name,
        email      = user.email,
        phone      = user.phone,
        dni        = user.dni if with_dni else None,
    )


def _summary(order: Order) -> AdminOrderSummary:
    payment = _pick_payment(order)
    return AdminOrderSummary(
        id             = order.id,
        short_id       = str(order.id)[:8].upper(),
        customer       = _customer(order.client),
        status         = order.status.value,
        total_amount   = order.total_amount,
        items_count    = len(order.items),
        payment_status = payment.status.value if payment else None,
        created_at     = order.created_at,
    )


def _detail(order: Order) -> AdminOrderDetail:
    payment = _pick_payment(order)
    items   = []
    for it in order.items:
        items.append(AdminOrderItemOut(
            product_id   = it.product_id,
            product_name = it.product.name if it.product else "",
            image_url    = it.product.image_url if it.product else None,
            variant_id   = it.variant_id,
            size         = it.variant.size if it.variant else None,
            color        = it.variant.color if it.variant else None,
            sku          = it.variant.sku if it.variant else None,
            quantity     = it.quantity,
            unit_price   = it.unit_price,
            subtotal     = it.unit_price * it.quantity,
        ))

    return AdminOrderDetail(
        id            = order.id,
        short_id      = str(order.id)[:8].upper(),
        customer      = _customer(order.client, with_dni=True),
        status        = order.status.value,
        total_amount  = order.total_amount,
        notes         = order.notes,
        admin_notes   = order.admin_notes,
        created_at    = order.created_at,
        confirmed_at  = order.confirmed_at,
        ready_at      = order.ready_at,
        delivered_at  = order.delivered_at,
        cancelled_at  = order.cancelled_at,
        cancel_reason = order.cancel_reason,
        items         = items,
        payment       = AdminPaymentOut(
            payment_method = payment.payment_method,
            amount         = payment.amount,
            status         = payment.status.value,
            paid_at        = payment.paid_at,
        ) if payment else None,
    )


def _load_order(db: Session, order_id: UUID) -> Order:
    order = (
        db.query(Order)
        .filter(Order.id == order_id)
        .options(
            joinedload(Order.client),
            selectinload(Order.items).joinedload(OrderItem.product),
            selectinload(Order.items).joinedload(OrderItem.variant),
            selectinload(Order.payments),
        )
        .first()
    )
    if not order:
        raise HTTPException(status_code=404, detail="Pedido no encontrado")
    return order


# =====================
# GET /admin/orders
# =====================
@admin_orders.get("", response_model=AdminOrderListResponse)
@admin_orders.get("/", response_model=AdminOrderListResponse, include_in_schema=False)
def list_orders(
    page           : int                = Query(1, ge=1),
    limit          : int                = Query(10, ge=1, le=50),
    status         : OrderStatus | None = None,
    search         : str | None         = None,
    date_from      : date | None        = None,
    date_to        : date | None        = None,
    include_unpaid : bool               = False,
    db             : Session            = Depends(get_session),
):
    conditions = []

    if not include_unpaid:
        conditions.append(_approved_payment_condition())
    if status:
        conditions.append(Order.status == status)
    if date_from:
        conditions.append(Order.created_at >= datetime.combine(date_from, time.min, tzinfo=timezone.utc))
    if date_to:
        conditions.append(Order.created_at < datetime.combine(date_to + timedelta(days=1), time.min, tzinfo=timezone.utc))
    if search and search.strip():
        term = search.strip()
        like = f"%{term}%"
        conditions.append(or_(
            cast(Order.id, String).ilike(f"{term}%"),
            User.first_name.ilike(like),
            User.last_name.ilike(like),
            func.concat(User.first_name, " ", User.last_name).ilike(like),
            User.email.ilike(like),
            User.phone.ilike(like),
            User.dni.ilike(like),
        ))

    total = (
        db.query(func.count(Order.id))
        .join(User, User.id == Order.client_id)
        .filter(*conditions)
        .scalar()
    ) or 0

    orders = (
        db.query(Order)
        .join(User, User.id == Order.client_id)
        .filter(*conditions)
        .options(
            contains_eager(Order.client),
            selectinload(Order.items),
            selectinload(Order.payments),
        )
        .order_by(Order.created_at.desc())
        .offset((page - 1) * limit)
        .limit(limit)
        .all()
    )

    return AdminOrderListResponse(
        total   = total,
        page    = page,
        pages   = math.ceil(total / limit) if total else 0,
        limit   = limit,
        results = [_summary(o) for o in orders],
    )


# =====================
# GET /admin/orders/stats  (antes de /{order_id})
# =====================
@admin_orders.get("/stats", response_model=OrderStatsOut)
def order_stats(db: Session = Depends(get_session)):
    rows = (
        db.query(Order.status, func.count(Order.id))
        .filter(_approved_payment_condition())
        .group_by(Order.status)
        .all()
    )
    counts = {status.value: n for status, n in rows}

    return OrderStatsOut(
        total_count     = sum(counts.values()),
        pending_count   = counts.get("pendiente", 0),
        confirmed_count = counts.get("confirmado", 0),
        ready_count     = counts.get("listo", 0),
        delivered_count = counts.get("entregado", 0),
        cancelled_count = counts.get("cancelado", 0),
    )


# =====================
# GET /admin/orders/{order_id}
# =====================
@admin_orders.get("/{order_id}", response_model=AdminOrderDetail)
def get_order(order_id: UUID, db: Session = Depends(get_session)):
    return _detail(_load_order(db, order_id))


# =====================
# PATCH /admin/orders/{order_id}/status
# =====================
@admin_orders.patch("/{order_id}/status", response_model=AdminOrderStatusResponse)
def update_order_status(
    order_id         : UUID,
    body             : OrderStatusUpdate,
    background_tasks : BackgroundTasks,
    db               : Session = Depends(get_session),
):
    try:
        result = change_order_status(
            db            = db,
            order_id      = order_id,
            new_status    = body.status,
            admin_notes   = body.admin_notes,
            cancel_reason = body.cancel_reason,
        )
    except OrderNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except SameStatusError as exc:
        raise HTTPException(status_code=409, detail=str(exc))
    except (InvalidTransitionError, CancelReasonRequiredError) as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    if result.email_payload:
        background_tasks.add_task(
            notification_service.send_notification_email,
            result.email_payload,
        )

    return AdminOrderStatusResponse(
        order         = _detail(_load_order(db, order_id)),
        refund_notice = REFUND_NOTICE if result.refund_pending else None,
    )
    
# =====================
# GET /admin/orders/{order_id}/comprobante
# =====================
@admin_orders.get("/{order_id}/comprobante")
def download_receipt(order_id: UUID, db: Session = Depends(get_session)):
    order          = _load_order(db, order_id)
    pdf_bytes      = generar_comprobante_pdf(order)
    order_id_short = str(order.id).upper().replace("-", "")[:8]

    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={
            "Content-Disposition": f"attachment; filename=comprobante-{order_id_short}.pdf"
        },
    )