from decimal import Decimal
from datetime import datetime, timezone
import logging
import uuid

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException  # CAMBIO: BackgroundTasks
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, selectinload

from config.db import get_session
from config.auth import get_current_user
from models.models import (
    Cart, CartItem, Order, OrderItem, Payment, Product, ProductVariant,
    User, OrderStatus, PaymentStatus, NotificationType
)
from schemas.payment import CheckoutRequest, PaymentResponse
from services import mercadopago_service, notification_service  # CAMBIO: notification_service
from services.notification_service import notify_order_status, notify_admins_new_order

logger = logging.getLogger(__name__)

checkout_router = APIRouter(prefix="/checkout", tags=["Checkout"])


# ──────────────────────────────────────────────────────────────
#  Helpers
# ──────────────────────────────────────────────────────────────

def _get_price(product: Product, variant: ProductVariant | None) -> Decimal:
    """Devuelve el precio efectivo del item (variante tiene prioridad)."""
    if variant and variant.price is not None:
        return Decimal(str(variant.price))
    if product.price is not None:
        return Decimal(str(product.price))
    raise ValueError(f"El producto '{product.name}' no tiene precio configurado.")


def _build_description(items) -> str:
    """Genera una descripción corta del pedido para Mercado Pago."""
    names = [item.product.name for item in items[:3]]
    desc  = ", ".join(names)
    if len(items) > 3:
        desc += f" y {len(items) - 3} producto(s) más"
    return desc[:255]   # MP tiene límite de longitud


# ──────────────────────────────────────────────────────────────
#  POST /api/checkout
# ──────────────────────────────────────────────────────────────

@checkout_router.post("/", status_code=201, response_model=PaymentResponse)
def process_checkout(
    body            : CheckoutRequest,
    background_tasks: BackgroundTasks,  # CAMBIO
    session         : Session = Depends(get_session),
    user            : User    = Depends(get_current_user),
):
    # ── 1. Cargar carrito con relaciones ───────────────────────
    cart = (
        session.query(Cart)
        .filter(Cart.user_id == user.id)
        .options(
            selectinload(Cart.items).selectinload(CartItem.product),
            selectinload(Cart.items).selectinload(CartItem.variant),
        )
        .first()
    )

    if not cart or not cart.items:
        raise HTTPException(status_code=400, detail="El carrito está vacío")

    # ── 2. Validar stock y calcular total ──────────────────────
    total = Decimal("0.00")
    for item in cart.items:
        product = item.product
        variant = item.variant

        if not product or not product.is_active:
            raise HTTPException(
                status_code=400,
                detail=f"El producto ID {item.product_id} ya no está disponible"
            )

        # Precio efectivo
        try:
            unit_price = _get_price(product, variant)
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))

        # Stock disponible
        stock_disponible = variant.stock if variant else product.stock
        if stock_disponible < item.quantity:
            nombre = product.name
            if variant:
                nombre += f" (talla {variant.size or ''} / {variant.color or ''})".strip(" /")
            raise HTTPException(
                status_code=400,
                detail=f"Stock insuficiente para '{nombre}': disponible {stock_disponible}"
            )

        total += unit_price * item.quantity

    mp_token = None

    if body.card_data:
        # Tokenizar desde el backend (evita CORS del browser)
        try:
            mp_token = mercadopago_service.create_card_token(
                card_number      = body.card_data.card_number,
                expiration_month = body.card_data.expiration_month,
                expiration_year  = body.card_data.expiration_year,
                security_code    = body.card_data.security_code,
                cardholder_name  = body.card_data.cardholder_name,
                cardholder_dni   = body.card_data.cardholder_dni,
            )
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))
    elif body.mp_token:
        mp_token = body.mp_token
    else:
        raise HTTPException(status_code=422, detail="Se requiere card_data o mp_token")

    # ── 4. Llamar a Mercado Pago ───────────────────────────────
    description = _build_description(cart.items)
    mp_data     = None
    mp_error    = None

    is_yape = mp_token and mp_token.startswith("YAPE-")

    if not is_yape:
        try:
            mp_data = mercadopago_service.charge_card(
                token           = mp_token,
                amount          = float(total),
                description     = description,
                payer_email     = user.email,
                idempotency_key = str(uuid.uuid4()),
            )
        except ValueError as exc:
            mp_error = str(exc)

    mp_status        = mp_data.get("status")        if mp_data else "rejected"
    mp_status_detail = mp_data.get("status_detail") if mp_data else mp_error
    mp_payment_id    = str(mp_data.get("id"))       if mp_data and mp_data.get("id") else None
    mp_method        = mp_data.get("payment_method_id") if mp_data else None
    is_approved      = mp_status == "approved"

    # ── 5. Crear Order, OrderItems, Payment y actualizar stock ─
    try:
        # CAMBIO: pago aprobado -> 'pendiente' (el admin lo confirma luego), sin confirmed_at
        order = Order(
            client_id    = user.id,
            status       = OrderStatus.pendiente if is_approved else OrderStatus.cancelado,
            total_amount = total,
            notes        = body.notes,
            cancelled_at = None if is_approved else datetime.now(timezone.utc),
            cancel_reason= None if is_approved else f"Pago rechazado: {mp_status_detail}",
        )
        session.add(order)
        session.flush()

        # ── 6. Crear OrderItems ────────────────────────────────
        for item in cart.items:
            variant    = item.variant
            unit_price = _get_price(item.product, variant)

            order_item = OrderItem(
                order_id   = order.id,
                product_id = item.product_id,
                variant_id = item.variant_id,
                quantity   = item.quantity,
                unit_price = unit_price,
            )
            session.add(order_item)

        # ── 7. Crear Payment ───────────────────────────────────
        payment_status = PaymentStatus.aprobado if is_approved else PaymentStatus.rechazado
        payment = Payment(
            order_id      = order.id,
            mp_payment_id = mp_payment_id,
            mp_token      = mp_token,
            amount        = total,
            currency      = "PEN",
            status        = payment_status,
            payment_method= mp_method,
            error_message = None if is_approved else mp_status_detail,
            paid_at       = datetime.now(timezone.utc) if is_approved else None,
        )
        session.add(payment)

        # ── 8. Si aprobado: descontar stock y vaciar carrito ───
        if is_approved:
            for item in cart.items:
                if item.variant_id:
                    # FOR UPDATE bloquea la fila hasta que termine el commit
                    variant = (
                        session.query(ProductVariant)
                        .filter(ProductVariant.id == item.variant_id)
                        .with_for_update()
                        .first()
                    )
                    if variant:
                        if variant.stock < item.quantity:
                            session.rollback()
                            raise HTTPException(
                                status_code=400,
                                detail=f"Stock insuficiente para '{item.product.name}': "
                                       f"otro usuario se adelantó"
                            )
                        variant.stock -= item.quantity
                else:
                    product = (
                        session.query(Product)
                        .filter(Product.id == item.product_id)
                        .with_for_update()
                        .first()
                    )
                    if product:
                        if product.stock < item.quantity:
                            session.rollback()
                            raise HTTPException(
                                status_code=400,
                                detail=f"Stock insuficiente para '{product.name}': "
                                       f"otro usuario se adelantó"
                            )
                        product.stock -= item.quantity

            # Vaciar carrito
            session.query(CartItem).filter(CartItem.cart_id == cart.id).delete()

        # ── 9. Commit y respuesta ──────────────────────────────
        session.commit()
    except HTTPException:
        session.rollback()
        raise
    except SQLAlchemyError:
        session.rollback()
        logger.exception(
            "Error de base de datos al persistir checkout (user_id=%s, mp_payment_id=%s, is_approved=%s)",
            user.id,
            mp_payment_id,
            is_approved,
        )
        if is_approved:
            raise HTTPException(
                status_code=503,
                detail="No pudimos confirmar el registro de tu pedido por un problema temporal de base de datos. Por favor, revisa 'Mis pedidos' antes de reintentar.",
            )
        raise HTTPException(
            status_code=503,
            detail="El servicio de base de datos no está disponible temporalmente. Por favor, intenta nuevamente en unos momentos.",
        )

    if is_approved:
        try:
            order_with_client = (
                session.query(Order)
                .filter(Order.id == order.id)
                .options(selectinload(Order.client))
                .first()
            )

            # CAMBIO: notificación al cliente protegida (un fallo no devuelve 500 con el pago ya cobrado)
            email_payload = None
            try:
                with session.begin_nested():
                    notify_order_status(
                        db    = session,
                        order = order_with_client,
                        ntype = NotificationType.pedido_nuevo,
                    )
                    email_payload = notification_service.build_order_email_payload(
                        order_with_client, NotificationType.pedido_nuevo
                    )
            except Exception:
                logger.exception(
                    "Error al notificar al cliente sobre el pedido %s",
                    order.id,
                )

            try:
                with session.begin_nested():
                    notify_admins_new_order(db=session, order=order_with_client)
            except Exception:
                logger.exception(
                    "Error al notificar a los administradores sobre el pedido %s",
                    order.id,
                )

            session.commit()

            # CAMBIO: el correo se envía en segundo plano, después del commit
            if email_payload:
                background_tasks.add_task(
                    notification_service.send_notification_email,
                    email_payload,
                )
        except Exception:
            session.rollback()
            logger.exception(
                "Error post-commit al procesar notificaciones del pedido %s",
                order.id,
            )

    if is_approved:
        return PaymentResponse(
            status           = "aprobado",
            order_id         = order.id,
            payment_id       = payment.id,
            message          = "Pago aprobado. Tu pedido ha sido registrado.",
            mp_status        = mp_status,
            mp_status_detail = mp_status_detail,
            total_amount     = total,
        )
    else:
        raise HTTPException(
            status_code=402,
            detail={
                "status":           "rechazado",
                "order_id":         str(order.id),
                "payment_id":       str(payment.id),
                "message":          "El pago fue rechazado por Mercado Pago.",
                "mp_status":        mp_status,
                "mp_status_detail": mp_status_detail,
            }
        )