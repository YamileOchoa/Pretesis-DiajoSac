"""
Pruebas del panel de pedidos B2C (admin).

Aislamiento por rollback (db_session de conftest.py). No dependen de datos
preexistentes: filtran por el email del cliente creado en cada test o
comparan contadores antes/después.
"""

import smtplib
import uuid
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from unittest.mock import MagicMock, patch

import pytest

from main import app
from config.auth import get_current_user
from models.models import (
    Cart, CartItem,
    Notification, NotificationType,
    Order, OrderStatus,
    Payment, PaymentStatus,
    ProductVariant, PurchaseHistory,
    UserRole,
)
from services.notification_service import (
    notify_admins_new_order,
    send_notification_email as _original_send_email,
)

from conftest import create_user, create_product, create_order_with_items

BASE = "/api/admin/orders"


# =====================================================================
# HELPERS
# =====================================================================

def as_user(user) -> None:
    app.dependency_overrides[get_current_user] = lambda: user


def make_variant(db, product, stock=5, price=Decimal("60.00")) -> ProductVariant:
    variant = ProductVariant(
        product_id = product.id,
        size       = "M",
        color      = "Rojo",
        sku        = f"SKU-{uuid.uuid4().hex[:6]}",
        price      = price,
        stock      = stock,
    )
    db.add(variant)
    product.has_variants = True
    db.flush()
    return variant


def make_rejected_order(db, client, product, status=OrderStatus.cancelado) -> Order:
    """Orden cuyo pago fue rechazado (como las que crea el checkout al fallar)."""
    order   = create_order_with_items(db, client, product, quantity=1, status=status)
    payment = db.query(Payment).filter(Payment.order_id == order.id).first()
    payment.status = PaymentStatus.rechazado
    db.flush()
    return order


def notifs_for(db, user, order, ntype=None):
    q = db.query(Notification).filter(
        Notification.user_id == user.id,
        Notification.reference_id == order.id,
    )
    if ntype:
        q = q.filter(Notification.type == ntype)
    return q.all()


def patch_status(api_client, order, status, **extra):
    return api_client.patch(f"{BASE}/{order.id}/status", json={"status": status, **extra})


@pytest.fixture
def admin(db_session):
    return create_user(db_session, role=UserRole.admin)


@pytest.fixture
def customer(db_session):
    return create_user(db_session, role=UserRole.client)


@pytest.fixture
def product(db_session):
    return create_product(db_session, stock=10, price=Decimal("50.00"))


# =====================================================================
# A. AUTORIZACIÓN
# =====================================================================

def test_01_client_gets_403(api_client, customer):
    as_user(customer)
    assert api_client.get(BASE).status_code == 403
    assert api_client.get(f"{BASE}/stats").status_code == 403


def test_02_no_token_gets_401(api_client):
    assert api_client.get(BASE).status_code == 401
    assert api_client.get(f"{BASE}/stats").status_code == 401


def test_03_inactive_admin_gets_403(api_client, db_session):
    inactive = create_user(db_session, role=UserRole.admin, is_active=False)
    as_user(inactive)
    assert api_client.get(BASE).status_code == 403


# =====================================================================
# B. LISTADO
# =====================================================================

def test_04_list_only_approved_payments_by_default(api_client, db_session, admin, customer, product):
    ok       = create_order_with_items(db_session, customer, product, status=OrderStatus.pendiente)
    rejected = make_rejected_order(db_session, customer, product)
    as_user(admin)

    res = api_client.get(BASE, params={"search": customer.email})
    assert res.status_code == 200
    ids = {r["id"] for r in res.json()["results"]}
    assert str(ok.id) in ids
    assert str(rejected.id) not in ids

    res = api_client.get(BASE, params={"search": customer.email, "include_unpaid": True})
    ids = {r["id"] for r in res.json()["results"]}
    assert {str(ok.id), str(rejected.id)} <= ids


def test_05_list_item_fields(api_client, db_session, admin, customer, product):
    order = create_order_with_items(db_session, customer, product, quantity=3, status=OrderStatus.pendiente)
    as_user(admin)

    item = api_client.get(BASE, params={"search": customer.email}).json()["results"][0]
    assert item["id"] == str(order.id)
    assert item["short_id"] == str(order.id)[:8].upper()
    assert item["customer"]["email"] == customer.email
    assert item["status"] == "pendiente"
    assert item["items_count"] == 1
    assert item["payment_status"] == "aprobado"
    assert Decimal(item["total_amount"]) == Decimal("150.00")


def test_06_list_filters_status_search_and_dates(api_client, db_session, admin, customer, product):
    pend = create_order_with_items(db_session, customer, product, status=OrderStatus.pendiente)
    conf = create_order_with_items(db_session, customer, product, status=OrderStatus.confirmado)
    as_user(admin)

    # status
    res = api_client.get(BASE, params={"search": customer.email, "status": "confirmado"})
    assert [r["id"] for r in res.json()["results"]] == [str(conf.id)]

    # search por id corto
    res = api_client.get(BASE, params={"search": str(pend.id)[:8]})
    assert str(pend.id) in {r["id"] for r in res.json()["results"]}

    # search por teléfono y DNI
    customer.phone, customer.dni = "955111222", "87654321"
    db_session.flush()
    res = api_client.get(BASE, params={"search": "955111222"})
    assert res.json()["total"] >= 2
    res = api_client.get(BASE, params={"search": "87654321"})
    assert res.json()["total"] >= 2

    # fechas (margen de ±1 día para evitar problemas de zona horaria)
    today     = datetime.now(timezone.utc).date()
    yesterday = today - timedelta(days=1)
    tomorrow  = today + timedelta(days=1)

    res = api_client.get(BASE, params={
        "search"   : customer.email,
        "date_from": yesterday.isoformat(),
        "date_to"  : tomorrow.isoformat(),
    })
    assert res.json()["total"] == 2

    res = api_client.get(BASE, params={"search": customer.email, "date_from": tomorrow.isoformat()})
    assert res.json()["total"] == 0


def test_07_list_pagination(api_client, db_session, admin, customer, product):
    for _ in range(3):
        create_order_with_items(db_session, customer, product, status=OrderStatus.pendiente)
    as_user(admin)

    res  = api_client.get(BASE, params={"search": customer.email, "limit": 2, "page": 1})
    data = res.json()
    assert data["total"] == 3 and data["pages"] == 2 and len(data["results"]) == 2

    res = api_client.get(BASE, params={"search": customer.email, "limit": 2, "page": 2})
    assert len(res.json()["results"]) == 1

    # límite máximo 50
    assert api_client.get(BASE, params={"limit": 51}).status_code == 422


# =====================================================================
# C. STATS
# =====================================================================

def test_08_stats_counts_and_pending_count(api_client, db_session, admin, customer, product):
    as_user(admin)
    before = api_client.get(f"{BASE}/stats").json()

    create_order_with_items(db_session, customer, product, status=OrderStatus.pendiente)
    create_order_with_items(db_session, customer, product, status=OrderStatus.pendiente)
    create_order_with_items(db_session, customer, product, status=OrderStatus.listo)
    make_rejected_order(db_session, customer, product)  # no cuenta (pago rechazado)

    after = api_client.get(f"{BASE}/stats").json()
    assert after["pending_count"]   - before["pending_count"]   == 2
    assert after["ready_count"]     - before["ready_count"]     == 1
    assert after["cancelled_count"] - before["cancelled_count"] == 0
    assert after["total_count"]     - before["total_count"]     == 3


# =====================================================================
# D. DETALLE
# =====================================================================

def test_09_detail_with_items_variant_customer_and_payment(api_client, db_session, admin, customer, product):
    product.image_url = "https://example.com/img.jpg"
    variant = make_variant(db_session, product)
    customer.phone, customer.dni = "987654321", "12345678"
    order = create_order_with_items(
        db_session, customer, product, quantity=2,
        status=OrderStatus.pendiente, variant=variant,
    )
    as_user(admin)

    res = api_client.get(f"{BASE}/{order.id}")
    assert res.status_code == 200
    data = res.json()

    assert data["customer"]["dni"]   == "12345678"
    assert data["customer"]["phone"] == "987654321"
    assert data["payment"]["status"] == "aprobado"
    assert data["payment"]["payment_method"] == "visa"

    item = data["items"][0]
    assert item["image_url"] == "https://example.com/img.jpg"
    assert item["size"] == "M" and item["color"] == "Rojo" and item["sku"] == variant.sku
    assert item["quantity"] == 2
    assert Decimal(item["subtotal"]) == Decimal(item["unit_price"]) * 2


def test_10_detail_404(api_client, admin):
    as_user(admin)
    assert api_client.get(f"{BASE}/{uuid.uuid4()}").status_code == 404


# =====================================================================
# E. TRANSICIONES
# =====================================================================

def test_11_full_flow_with_timestamps_notifications_and_email(
    api_client, db_session, mock_smtp, admin, customer, product
):
    order = create_order_with_items(db_session, customer, product, status=OrderStatus.pendiente)
    as_user(admin)

    steps = [
        ("confirmado", "confirmed_at", NotificationType.pedido_confirmado),
        ("listo",      "ready_at",     NotificationType.pedido_listo),
        ("entregado",  "delivered_at", NotificationType.pedido_entregado),
    ]
    for i, (status, field, ntype) in enumerate(steps, start=1):
        res = patch_status(api_client, order, status, admin_notes="nota interna")
        assert res.status_code == 200, res.text

        body = res.json()
        assert body["order"]["status"] == status
        assert body["order"][field] is not None
        assert body["order"]["admin_notes"] == "nota interna"
        assert body["refund_notice"] is None

        # notificación al cliente: exactamente una por tipo
        assert len(notifs_for(db_session, customer, order, ntype)) == 1

        # correo: uno por cambio, con el tipo correcto
        assert mock_smtp.call_count == i
        assert mock_smtp.call_args.args[0]["ntype"] == ntype.value
        assert mock_smtp.call_args.args[0]["email"] == customer.email

    # total de notificaciones al cliente: 3, sin duplicados
    assert len(notifs_for(db_session, customer, order)) == 3

    # PurchaseHistory: una fila por item al entregar
    rows = db_session.query(PurchaseHistory).filter(PurchaseHistory.user_id == customer.id).all()
    assert len(rows) == 1
    assert rows[0].product_id == product.id
    assert rows[0].quantity == 2
    assert rows[0].category_id == product.category_id


def test_12_invalid_transitions_return_400(api_client, db_session, admin, customer, product):
    as_user(admin)

    order = create_order_with_items(db_session, customer, product, status=OrderStatus.pendiente)
    assert patch_status(api_client, order, "listo").status_code == 400
    assert patch_status(api_client, order, "entregado").status_code == 400

    confirmed = create_order_with_items(db_session, customer, product, status=OrderStatus.confirmado)
    assert patch_status(api_client, confirmed, "entregado").status_code == 400
    assert patch_status(api_client, confirmed, "pendiente").status_code == 400

    done = create_order_with_items(db_session, customer, product, status=OrderStatus.entregado)
    assert patch_status(api_client, done, "cancelado", cancel_reason="x").status_code == 400
    assert patch_status(api_client, done, "listo").status_code == 400

    cancelled = create_order_with_items(db_session, customer, product, status=OrderStatus.cancelado)
    assert patch_status(api_client, cancelled, "confirmado").status_code == 400


def test_13_same_status_returns_409_without_duplicates(
    api_client, db_session, mock_smtp, admin, customer, product
):
    order = create_order_with_items(db_session, customer, product, status=OrderStatus.confirmado)
    as_user(admin)

    res = patch_status(api_client, order, "confirmado")
    assert res.status_code == 409
    assert mock_smtp.call_count == 0
    assert notifs_for(db_session, customer, order) == []


def test_14_unknown_order_returns_404(api_client, admin):
    as_user(admin)
    res = api_client.patch(f"{BASE}/{uuid.uuid4()}/status", json={"status": "confirmado"})
    assert res.status_code == 404


def test_15_invalid_status_value_returns_422(api_client, db_session, admin, customer, product):
    order = create_order_with_items(db_session, customer, product, status=OrderStatus.pendiente)
    as_user(admin)
    assert patch_status(api_client, order, "volando").status_code == 422


# =====================================================================
# F. CANCELACIÓN
# =====================================================================

def test_16_cancel_requires_reason(api_client, db_session, mock_smtp, admin, customer, product):
    order = create_order_with_items(db_session, customer, product, status=OrderStatus.pendiente)
    as_user(admin)

    # El validador de Pydantic responde 422
    assert patch_status(api_client, order, "cancelado").status_code == 422
    assert patch_status(api_client, order, "cancelado", cancel_reason="   ").status_code == 422

    # Nada cambió
    db_session.refresh(order)
    assert order.status == OrderStatus.pendiente
    assert mock_smtp.call_count == 0


def test_17_cancel_returns_stock_notifies_and_warns_refund(
    api_client, db_session, mock_smtp, admin, customer, product
):
    variant = make_variant(db_session, product, stock=5)
    o_prod  = create_order_with_items(db_session, customer, product, quantity=2, status=OrderStatus.confirmado)
    o_var   = create_order_with_items(
        db_session, customer, product, quantity=3, status=OrderStatus.pendiente, variant=variant
    )
    as_user(admin)

    # Producto sin variante: stock 10 -> 12
    res = patch_status(api_client, o_prod, "cancelado", cancel_reason="Sin stock real")
    assert res.status_code == 200, res.text
    assert "Mercado Pago" in res.json()["refund_notice"]
    assert res.json()["order"]["cancel_reason"] == "Sin stock real"
    assert res.json()["order"]["cancelled_at"] is not None

    db_session.refresh(product)
    assert product.stock == 12

    notif = notifs_for(db_session, customer, o_prod, NotificationType.pedido_cancelado)
    assert len(notif) == 1
    assert "Sin stock real" in notif[0].message

    assert mock_smtp.call_count == 1
    payload = mock_smtp.call_args.args[0]
    assert payload["ntype"] == "pedido_cancelado"
    assert payload["cancel_reason"] == "Sin stock real"

    # Con variante: stock de variante 5 -> 8, el producto no cambia
    res = patch_status(api_client, o_var, "cancelado", cancel_reason="Error de precio")
    assert res.status_code == 200, res.text
    assert res.json()["refund_notice"] is not None

    db_session.refresh(variant)
    db_session.refresh(product)
    assert variant.stock == 8
    assert product.stock == 12
    assert mock_smtp.call_count == 2


def test_18_cancel_from_listo_is_allowed(api_client, db_session, admin, customer, product):
    order = create_order_with_items(db_session, customer, product, quantity=1, status=OrderStatus.listo)
    as_user(admin)

    res = patch_status(api_client, order, "cancelado", cancel_reason="Cliente no recogió")
    assert res.status_code == 200, res.text
    db_session.refresh(product)
    assert product.stock == 11


def test_19_rejected_payment_order_does_not_return_stock(
    api_client, db_session, mock_smtp, admin, customer, product
):
    as_user(admin)

    # Ya cancelada por pago rechazado: no se puede cancelar de nuevo ni devuelve stock
    cancelled = make_rejected_order(db_session, customer, product, status=OrderStatus.cancelado)
    res = patch_status(api_client, cancelled, "cancelado", cancel_reason="otra vez")
    assert res.status_code == 409
    db_session.refresh(product)
    assert product.stock == 10

    # Si por alguna razón estuviera pendiente con pago rechazado: cancela sin devolver stock ni aviso
    odd = make_rejected_order(db_session, customer, product, status=OrderStatus.pendiente)
    res = patch_status(api_client, odd, "cancelado", cancel_reason="Pago rechazado")
    assert res.status_code == 200, res.text
    assert res.json()["refund_notice"] is None
    db_session.refresh(product)
    assert product.stock == 10


# =====================================================================
# G. NOTIFICACIONES DE ADMIN (pedido_pendiente -> leídas)
# =====================================================================

@pytest.mark.parametrize("target, extra", [
    ("confirmado", {}),
    ("cancelado",  {"cancel_reason": "Motivo de prueba"}),
])
def test_20_leaving_pending_marks_pedido_pendiente_read_for_all_admins(
    api_client, db_session, require_migration, admin, customer, product, target, extra
):
    admin2 = create_user(db_session, role=UserRole.admin)
    admin3 = create_user(db_session, role=UserRole.admin)
    test_admins = [admin, admin2, admin3]

    order = create_order_with_items(db_session, customer, product, status=OrderStatus.pendiente)
    notify_admins_new_order(db=db_session, order=order)

    for a in test_admins:
        pend = notifs_for(db_session, a, order, NotificationType.pedido_pendiente)
        assert len(pend) == 1 and pend[0].is_read is False

    as_user(admin)
    res = patch_status(api_client, order, target, **extra)
    assert res.status_code == 200, res.text

    for a in test_admins:
        pend = notifs_for(db_session, a, order, NotificationType.pedido_pendiente)
        assert len(pend) == 1
        assert pend[0].is_read is True
        assert pend[0].read_at is not None


def test_21_confirmed_to_listo_does_not_touch_admin_notifications(
    api_client, db_session, require_migration, admin, customer, product
):
    order = create_order_with_items(db_session, customer, product, status=OrderStatus.confirmado)
    # pendiente sin leer (caso artificial): solo debe marcarse al salir de 'pendiente'
    notify_admins_new_order(db=db_session, order=order)
    as_user(admin)

    res = patch_status(api_client, order, "listo")
    assert res.status_code == 200, res.text

    pend = notifs_for(db_session, admin, order, NotificationType.pedido_pendiente)
    assert len(pend) == 1 and pend[0].is_read is False


# =====================================================================
# H. CORREO: FALLOS Y SMTP NO CONFIGURADO
# =====================================================================

def test_22_smtp_failure_still_saves_change_and_returns_200(
    api_client, db_session, monkeypatch, admin, customer, product
):
    order = create_order_with_items(db_session, customer, product, status=OrderStatus.pendiente)
    as_user(admin)

    monkeypatch.setenv("SMTP_HOST", "smtp.test.com")
    monkeypatch.setenv("SMTP_PORT", "587")
    monkeypatch.setenv("SMTP_USER", "test@diajosac.com")
    monkeypatch.setenv("SMTP_PASSWORD", "testpass123")

    # Restaura la función real para ejercitar el bloque SMTP
    monkeypatch.setattr("services.notification_service.send_notification_email", _original_send_email)
    smtp_mock = MagicMock(side_effect=smtplib.SMTPException("Fallo SMTP simulado"))
    monkeypatch.setattr("smtplib.SMTP", smtp_mock)

    res = patch_status(api_client, order, "confirmado")
    assert res.status_code == 200, res.text
    assert smtp_mock.called

    db_session.refresh(order)
    assert order.status == OrderStatus.confirmado
    assert len(notifs_for(db_session, customer, order, NotificationType.pedido_confirmado)) == 1


def test_23_smtp_not_configured_still_saves_change_and_returns_200(
    api_client, db_session, monkeypatch, admin, customer, product
):
    order = create_order_with_items(db_session, customer, product, status=OrderStatus.pendiente)
    as_user(admin)

    for var in ("SMTP_HOST", "SMTP_USER", "SMTP_PASSWORD"):
        monkeypatch.delenv(var, raising=False)

    monkeypatch.setattr("services.notification_service.send_notification_email", _original_send_email)
    smtp_mock = MagicMock()
    monkeypatch.setattr("smtplib.SMTP", smtp_mock)

    res = patch_status(api_client, order, "confirmado")
    assert res.status_code == 200, res.text
    assert not smtp_mock.called

    db_session.refresh(order)
    assert order.status == OrderStatus.confirmado


# =====================================================================
# I. COMPROBANTE
# =====================================================================

def test_24_admin_downloads_receipt_of_any_order(api_client, db_session, admin, customer, product):
    order = create_order_with_items(db_session, customer, product, status=OrderStatus.confirmado)
    as_user(admin)

    fake_pdf = b"%PDF-1.4 contenido de prueba"
    with patch("routes.admin.admin_orders.generar_comprobante_pdf", return_value=fake_pdf) as gen:
        res = api_client.get(f"{BASE}/{order.id}/comprobante")

    assert res.status_code == 200
    assert res.headers["content-type"] == "application/pdf"
    assert res.content == fake_pdf
    assert "comprobante-" in res.headers["content-disposition"]
    # Se generó con el pedido de OTRO usuario (sin validación de dueño)
    assert gen.call_args.args[0].id == order.id


def test_25_receipt_404_and_403(api_client, db_session, admin, customer, product):
    order = create_order_with_items(db_session, customer, product, status=OrderStatus.confirmado)

    as_user(admin)
    assert api_client.get(f"{BASE}/{uuid.uuid4()}/comprobante").status_code == 404

    as_user(customer)
    assert api_client.get(f"{BASE}/{order.id}/comprobante").status_code == 403


# =====================================================================
# J. CHECKOUT: aprobado -> pendiente, rechazado -> cancelado
# =====================================================================

def _setup_checkout(db):
    client_user = create_user(db, role=UserRole.client)
    product     = create_product(db, stock=10, price=Decimal("75.00"))
    cart        = Cart(user_id=client_user.id)
    db.add(cart)
    db.flush()
    db.add(CartItem(cart_id=cart.id, product_id=product.id, quantity=2))
    db.flush()
    return client_user, product


def test_26_checkout_approved_creates_pending_order(
    api_client, db_session, mock_smtp, require_migration, admin
):
    client_user, product = _setup_checkout(db_session)
    as_user(client_user)

    mp_ok = {
        "status"            : "approved",
        "status_detail"     : "accredited",
        "id"                : 123456789,
        "payment_method_id" : "visa",
    }
    with patch("services.mercadopago_service.charge_card", return_value=mp_ok):
        res = api_client.post("/api/checkout/", json={"mp_token": "TEST_CARD_TOKEN"})

    assert res.status_code == 201, res.text
    order_id = uuid.UUID(res.json()["order_id"])

    order = db_session.query(Order).filter(Order.id == order_id).first()
    assert order.status == OrderStatus.pendiente
    assert order.confirmed_at is None
    assert order.cancelled_at is None

    # Notificación al cliente y al admin del test
    assert len(notifs_for(db_session, client_user, order, NotificationType.pedido_nuevo)) == 1
    assert len(notifs_for(db_session, admin, order, NotificationType.pedido_pendiente)) == 1

    # Un solo correo (pedido_nuevo), agendado después del commit
    assert mock_smtp.call_count == 1
    assert mock_smtp.call_args.args[0]["ntype"] == "pedido_nuevo"

    # Stock descontado
    db_session.refresh(product)
    assert product.stock == 8


def test_27_checkout_rejected_creates_cancelled_order(api_client, db_session, mock_smtp):
    client_user, product = _setup_checkout(db_session)
    as_user(client_user)

    mp_rejected = {
        "status"            : "rejected",
        "status_detail"     : "cc_rejected_insufficient_amount",
        "id"                : 987654321,
        "payment_method_id" : "visa",
    }
    with patch("services.mercadopago_service.charge_card", return_value=mp_rejected):
        res = api_client.post("/api/checkout/", json={"mp_token": "TEST_CARD_TOKEN"})

    assert res.status_code == 402
    order_id = uuid.UUID(res.json()["detail"]["order_id"])

    order = db_session.query(Order).filter(Order.id == order_id).first()
    assert order.status == OrderStatus.cancelado
    assert order.cancelled_at is not None
    assert "Pago rechazado" in order.cancel_reason

    payment = db_session.query(Payment).filter(Payment.order_id == order_id).first()
    assert payment.status == PaymentStatus.rechazado

    assert mock_smtp.call_count == 0
    db_session.refresh(product)
    assert product.stock == 10