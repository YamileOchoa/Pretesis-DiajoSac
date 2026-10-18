"""
Suite de pruebas pytest completa y autocontenida para el flujo de notificaciones
a administradores (rama feature/backend-admin-notifications).

Aislamiento:
- Cada test corre dentro de una transacción con Savepoint y Rollback garantizado.
- Ningún dato de prueba persiste en la base de datos tras la ejecución.
- Si 'pedido_pendiente' no existe en PostgreSQL, los tests fallan con el mensaje:
  "falta aplicar: ALTER TYPE notification_type ADD VALUE IF NOT EXISTS 'pedido_pendiente'".
"""

import uuid
import smtplib
from decimal import Decimal
from unittest.mock import MagicMock, patch

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text, func
from sqlalchemy.orm import Session

from main import app
from config.db import engine, get_session
from config.auth import get_current_user
from models.models import (
    User, UserRole, AuthProvider,
    Category, Product,
    Cart, CartItem,
    Order, OrderStatus,
    Payment, PaymentStatus,
    Notification, NotificationType,
)
from schemas.notification import UnreadCountOut
from services.notification_service import (
    NOTIFICATION_COPY,
    create_notification,
    notify_admins_new_order,
    send_notification_email as _original_send_notification_email,
)


# =====================================================================
# FIXTURES DE AISLAMIENTO Y BASE DE DATOS
# =====================================================================

@pytest.fixture(scope="session")
def db_engine():
    return engine


@pytest.fixture(scope="session")
def is_enum_migrated(db_engine):
    """Verifica si el valor 'pedido_pendiente' existe en el tipo enum de PostgreSQL."""
    with db_engine.connect() as conn:
        udt_name = conn.execute(text("""
            SELECT udt_name
            FROM information_schema.columns
            WHERE table_name = 'notifications' AND column_name = 'type';
        """)).scalar()

        if not udt_name:
            return False

        res = conn.execute(text("""
            SELECT e.enumlabel
            FROM pg_type t
            JOIN pg_enum e ON t.oid = e.enumtypid
            WHERE t.typname = :udt AND e.enumlabel = 'pedido_pendiente';
        """), {"udt": udt_name}).scalar()
        return bool(res)


@pytest.fixture
def require_migration(is_enum_migrated):
    """Falla el test si la migración de base de datos no ha sido ejecutada."""
    if not is_enum_migrated:
        pytest.fail("falta aplicar: ALTER TYPE notification_type ADD VALUE IF NOT EXISTS 'pedido_pendiente'")


@pytest.fixture
def db_session(db_engine):
    """
    Sesión aislada por test usando transacción externa con savepoint.
    Cualquier session.commit() del código de aplicación confirma un savepoint interno,
    y al finalizar el test trans.rollback() revierte la totalidad de los cambios.
    """
    connection = db_engine.connect()
    trans = connection.begin()
    session = Session(bind=connection, join_transaction_mode="create_savepoint")

    yield session

    session.close()
    trans.rollback()
    connection.close()


@pytest.fixture(autouse=True)
def mock_smtp(monkeypatch):
    """Evita cualquier envío real de correo durante los tests."""
    mock_send = MagicMock()
    monkeypatch.setattr("services.notification_service.send_notification_email", mock_send)
    return mock_send


@pytest.fixture
def api_client(db_session):
    """TestClient de FastAPI con dependencia get_session sobreescrita con la sesión transaccional."""
    app.dependency_overrides[get_session] = lambda: db_session
    with TestClient(app) as client:
        yield client
    app.dependency_overrides.clear()


# =====================================================================
# HELPERS PARA CREACIÓN DE DATOS DE PRUEBA ÚNICOS
# =====================================================================

def create_user(
    db: Session,
    role: UserRole = UserRole.client,
    is_active: bool = True,
    email: str | None = None,
) -> User:
    uid = uuid.uuid4()
    user = User(
        id              = uid,
        first_name      = "Test",
        last_name       = "User",
        email           = email or f"user_{uid.hex[:8]}@example.com",
        hashed_password = "fake_test_password_hash_123",
        role            = role,
        auth_provider   = AuthProvider.local,
        is_active       = is_active,
    )
    db.add(user)
    db.flush()
    return user


def create_product(
    db: Session,
    stock: int = 10,
    price: Decimal = Decimal("50.00"),
) -> Product:
    cat = Category(
        name      = f"Cat_{uuid.uuid4().hex[:6]}",
        image_url = "https://example.com/cat.jpg",
        is_active = True,
    )
    db.add(cat)
    db.flush()

    prod = Product(
        name                 = f"Producto_{uuid.uuid4().hex[:6]}",
        description          = "Descripcion de prueba",
        price                = price,
        stock                = stock,
        category_id          = cat.id,
        is_active            = True,
        is_available_online  = True,
    )
    db.add(prod)
    db.flush()
    return prod


def create_order(
    db: Session,
    client: User,
    total: Decimal = Decimal("100.00"),
    status: OrderStatus = OrderStatus.confirmado,
) -> Order:
    order = Order(
        id           = uuid.uuid4(),
        client_id    = client.id,
        status       = status,
        total_amount = total,
    )
    db.add(order)
    db.flush()
    return order


# =====================================================================
# A. ENUM Y TEXTOS
# =====================================================================

def test_01_enum_exists_in_postgres_and_notification_type(db_session, is_enum_migrated):
    """1. El valor pedido_pendiente existe en NotificationType y en pg_enum."""
    assert hasattr(NotificationType, "pedido_pendiente")
    assert NotificationType.pedido_pendiente.value == "pedido_pendiente"

    assert is_enum_migrated, "falta aplicar: ALTER TYPE notification_type ADD VALUE IF NOT EXISTS 'pedido_pendiente'"


def test_02_notification_copy_structure_and_short_id():
    """2. NOTIFICATION_COPY tiene entrada para todos los tipos y short_id es str(order.id)[:8].upper()."""
    order_id = uuid.UUID("a1b2c3d4-e5f6-7890-abcd-ef1234567890")
    short_id = str(order_id)[:8].upper()
    assert short_id == "A1B2C3D4"

    required_types = [
        NotificationType.pedido_nuevo,
        NotificationType.pedido_pendiente,
        NotificationType.pedido_confirmado,
        NotificationType.pedido_listo,
        NotificationType.pedido_entregado,
        NotificationType.pedido_cancelado,
    ]
    for ntype in required_types:
        assert ntype in NOTIFICATION_COPY
        assert "title" in NOTIFICATION_COPY[ntype]
        assert "message" in NOTIFICATION_COPY[ntype]
        title = NOTIFICATION_COPY[ntype]["title"](short_id)
        msg   = NOTIFICATION_COPY[ntype]["message"](short_id)
        assert isinstance(title, str) and len(title) > 0
        assert isinstance(msg, str) and len(msg) > 0

    assert NOTIFICATION_COPY[NotificationType.pedido_pendiente]["title"](short_id) == "Pedido pendiente #A1B2C3D4"
    assert NOTIFICATION_COPY[NotificationType.pedido_pendiente]["message"](short_id) == "Hay un nuevo pedido pagado esperando tu confirmación."
    assert NOTIFICATION_COPY[NotificationType.pedido_nuevo]["title"](short_id) == "Pedido #A1B2C3D4 recibido"
    assert NOTIFICATION_COPY[NotificationType.pedido_nuevo]["message"](short_id) == "Recibimos tu pedido y tu pago. Te avisaremos cuando sea confirmado."


def test_03_create_notification_stores_friendly_text(db_session, require_migration):
    """3. create_notification guarda title/message en español, no el valor crudo del enum."""
    client_user = create_user(db_session, role=UserRole.client)
    order = create_order(db_session, client=client_user)
    short_id = str(order.id)[:8].upper()

    # Probar pedido_nuevo
    notif_nuevo = create_notification(
        db       = db_session,
        user_id  = client_user.id,
        ntype    = NotificationType.pedido_nuevo,
        order_id = order.id,
    )
    assert notif_nuevo.title == f"Pedido #{short_id} recibido"
    assert notif_nuevo.message == "Recibimos tu pedido y tu pago. Te avisaremos cuando sea confirmado."
    assert notif_nuevo.title != NotificationType.pedido_nuevo.value
    assert notif_nuevo.message != NotificationType.pedido_nuevo.value

    # Probar pedido_pendiente
    notif_pend = create_notification(
        db       = db_session,
        user_id  = client_user.id,
        ntype    = NotificationType.pedido_pendiente,
        order_id = order.id,
    )
    assert notif_pend.title == f"Pedido pendiente #{short_id}"
    assert notif_pend.message == "Hay un nuevo pedido pagado esperando tu confirmación."
    assert notif_pend.title != NotificationType.pedido_pendiente.value


# =====================================================================
# B. NOTIFY_ADMINS_NEW_ORDER
# =====================================================================

def test_04_notify_admins_creates_one_notification_per_active_admin(db_session, require_migration):
    """4. Crea exactamente 1 notificación pedido_pendiente por cada admin activo del test."""
    admin1 = create_user(db_session, role=UserRole.admin, is_active=True)
    admin2 = create_user(db_session, role=UserRole.admin, is_active=True)
    client_user = create_user(db_session, role=UserRole.client)
    order = create_order(db_session, client=client_user)

    notify_admins_new_order(db=db_session, order=order)

    # Filtrar estrictamente por los admins creados en este test y por esta orden
    notifs = (
        db_session.query(Notification)
        .filter(
            Notification.reference_id == order.id,
            Notification.user_id.in_([admin1.id, admin2.id]),
        )
        .all()
    )
    assert len(notifs) == 2
    for n in notifs:
        assert n.type == NotificationType.pedido_pendiente
        assert n.reference_id == order.id
        assert n.reference_type == "order"
        assert n.is_read is False


def test_05_notify_admins_does_not_create_for_clients(db_session, require_migration):
    """5. No crea notificaciones para clientes."""
    client_user = create_user(db_session, role=UserRole.client, is_active=True)
    order = create_order(db_session, client=client_user)

    notify_admins_new_order(db=db_session, order=order)

    client_notifs = (
        db_session.query(Notification)
        .filter(
            Notification.reference_id == order.id,
            Notification.user_id == client_user.id,
        )
        .all()
    )
    assert len(client_notifs) == 0


def test_06_notify_admins_does_not_create_for_inactive_admins(db_session, require_migration):
    """6. No crea notificaciones para admins con is_active = False."""
    admin_inactivo = create_user(db_session, role=UserRole.admin, is_active=False)
    client_user = create_user(db_session, role=UserRole.client)
    order = create_order(db_session, client=client_user)

    notify_admins_new_order(db=db_session, order=order)

    notifs = (
        db_session.query(Notification)
        .filter(
            Notification.reference_id == order.id,
            Notification.user_id == admin_inactivo.id,
        )
        .all()
    )
    assert len(notifs) == 0


def test_07_notify_admins_is_idempotent(db_session, require_migration):
    """7. Idempotencia: llamarla dos veces para la misma orden no duplica."""
    admin = create_user(db_session, role=UserRole.admin, is_active=True)
    client_user = create_user(db_session, role=UserRole.client)
    order = create_order(db_session, client=client_user)

    notify_admins_new_order(db=db_session, order=order)
    notify_admins_new_order(db=db_session, order=order)

    notifs = (
        db_session.query(Notification)
        .filter(
            Notification.reference_id == order.id,
            Notification.user_id == admin.id,
        )
        .all()
    )
    assert len(notifs) == 1


def test_08_notify_admins_multiple_orders(db_session, require_migration):
    """8. Con 2 órdenes distintas, cada admin recibe 1 notificación por orden."""
    admin = create_user(db_session, role=UserRole.admin, is_active=True)
    client_user = create_user(db_session, role=UserRole.client)
    order1 = create_order(db_session, client=client_user)
    order2 = create_order(db_session, client=client_user)

    notify_admins_new_order(db=db_session, order=order1)
    notify_admins_new_order(db=db_session, order=order2)

    notifs_order1 = (
        db_session.query(Notification)
        .filter(Notification.reference_id == order1.id, Notification.user_id == admin.id)
        .all()
    )
    notifs_order2 = (
        db_session.query(Notification)
        .filter(Notification.reference_id == order2.id, Notification.user_id == admin.id)
        .all()
    )
    assert len(notifs_order1) == 1
    assert len(notifs_order2) == 1


def test_09_notify_admins_incremental_admin_addition(db_session, require_migration):
    """9. Si el admin ya tenía la notificación y se agrega un admin nuevo, una 2da llamada solo crea la del nuevo."""
    admin1 = create_user(db_session, role=UserRole.admin, is_active=True)
    client_user = create_user(db_session, role=UserRole.client)
    order = create_order(db_session, client=client_user)

    notify_admins_new_order(db=db_session, order=order)

    # Añadir un segundo admin después
    admin2 = create_user(db_session, role=UserRole.admin, is_active=True)
    notify_admins_new_order(db=db_session, order=order)

    notifs_admin1 = (
        db_session.query(Notification)
        .filter(Notification.reference_id == order.id, Notification.user_id == admin1.id)
        .all()
    )
    notifs_admin2 = (
        db_session.query(Notification)
        .filter(Notification.reference_id == order.id, Notification.user_id == admin2.id)
        .all()
    )
    assert len(notifs_admin1) == 1
    assert len(notifs_admin2) == 1


def test_10_notify_admins_no_email_and_no_commit(db_session, mock_smtp, require_migration):
    """10. No envía correo (mock de SMTP no llamado) y no hace commit directo (solo flush)."""
    admin = create_user(db_session, role=UserRole.admin, is_active=True)
    client_user = create_user(db_session, role=UserRole.client)
    order = create_order(db_session, client=client_user)

    with patch.object(db_session, "commit") as spy_commit:
        notify_admins_new_order(db=db_session, order=order)
        # No debe haber hecho commit dentro del service
        assert spy_commit.call_count == 0

    # No debe haber intentado enviar correos
    assert mock_smtp.call_count == 0


def test_11_notify_admins_without_active_admins_no_exception(db_session, require_migration):
    """11. Sin admins activos no lanza excepción."""
    client_user = create_user(db_session, role=UserRole.client)
    order = create_order(db_session, client=client_user)

    # Simular que no hay admins activos
    with patch("services.notification_service.User") as mock_user_model:
        # Mocking query to return empty list
        with patch.object(db_session, "query") as mock_query:
            mock_query.return_value.filter.return_value.all.return_value = []
            try:
                notify_admins_new_order(db=db_session, order=order)
            except Exception as exc:
                pytest.fail(f"notify_admins_new_order falló cuando no hay admins: {exc}")


# =====================================================================
# C. CHECKOUT END-TO-END (POST /api/checkout/)
# =====================================================================

def setup_checkout_env(db_session: Session):
    """Helper que crea admin, cliente, producto con stock y carrito con items."""
    admin = create_user(db_session, role=UserRole.admin, is_active=True)
    client_user = create_user(db_session, role=UserRole.client, is_active=True)
    product = create_product(db_session, stock=10, price=Decimal("75.00"))

    cart = Cart(user_id=client_user.id)
    db_session.add(cart)
    db_session.flush()

    cart_item = CartItem(
        cart_id    = cart.id,
        product_id = product.id,
        quantity   = 2,
    )
    db_session.add(cart_item)
    db_session.flush()

    return admin, client_user, product, cart


def test_12_checkout_payment_approved(api_client, db_session, require_migration):
    """12. Pago aprobado: responde 201, orden confirmada, notificaciones a cliente y admin, stock descontado y carrito vacío."""
    admin, client_user, product, cart = setup_checkout_env(db_session)

    app.dependency_overrides[get_current_user] = lambda: client_user

    mock_mp_response = {
        "status"            : "approved",
        "status_detail"     : "accredited",
        "id"                : 9988776655,
        "payment_method_id" : "master",
    }

    with patch("services.mercadopago_service.charge_card", return_value=mock_mp_response):
        response = api_client.post(
            "/api/checkout/",
            json={"mp_token": "TEST_CARD_TOKEN", "notes": "Notas del test"},
        )

    assert response.status_code == 201, f"Checkout falló: {response.text}"
    data = response.json()
    assert data["status"] == "aprobado"
    order_id = uuid.UUID(data["order_id"])

    # 1. Verificar orden y pago en BD
    order = db_session.query(Order).filter(Order.id == order_id).first()
    assert order is not None
    assert order.status == OrderStatus.confirmado

    payment = db_session.query(Payment).filter(Payment.order_id == order_id).first()
    assert payment is not None
    assert payment.status == PaymentStatus.aprobado

    # 2. Notificación al cliente
    short_id = str(order.id)[:8].upper()
    client_notif = (
        db_session.query(Notification)
        .filter(Notification.user_id == client_user.id, Notification.reference_id == order.id)
        .first()
    )
    assert client_notif is not None
    assert client_notif.type == NotificationType.pedido_nuevo
    assert client_notif.title == f"Pedido #{short_id} recibido"

    # 3. Notificación al admin
    admin_notif = (
        db_session.query(Notification)
        .filter(Notification.user_id == admin.id, Notification.reference_id == order.id)
        .first()
    )
    assert admin_notif is not None
    assert admin_notif.type == NotificationType.pedido_pendiente
    assert admin_notif.title == f"Pedido pendiente #{short_id}"
    assert admin_notif.message == "Hay un nuevo pedido pagado esperando tu confirmación."

    # 4. Stock descontado (10 - 2 = 8)
    db_session.refresh(product)
    assert product.stock == 8

    # 5. Carrito vaciado
    cart_items = db_session.query(CartItem).filter(CartItem.cart_id == cart.id).all()
    assert len(cart_items) == 0


def test_13_checkout_payment_rejected(api_client, db_session, require_migration):
    """13. Pago rechazado: NO se crea ninguna notificación pedido_pendiente ni pedido_nuevo."""
    admin, client_user, product, cart = setup_checkout_env(db_session)
    app.dependency_overrides[get_current_user] = lambda: client_user

    mock_mp_rejected = {
        "status"            : "rejected",
        "status_detail"     : "cc_rejected_insufficient_amount",
        "id"                : 11223344,
        "payment_method_id" : "master",
    }

    with patch("services.mercadopago_service.charge_card", return_value=mock_mp_rejected):
        response = api_client.post(
            "/api/checkout/",
            json={"mp_token": "TEST_CARD_TOKEN"},
        )

    assert response.status_code == 402
    data = response.json()["detail"]
    order_id = uuid.UUID(data["order_id"])

    # Verificar que NO se crearon notificaciones para esta orden
    notifs = db_session.query(Notification).filter(Notification.reference_id == order_id).all()
    assert len(notifs) == 0


def test_14_checkout_notify_admins_failure_does_not_break_checkout(api_client, db_session, require_migration):
    """14. Falla en notify_admins_new_order: checkout responde 201, orden guardada y cliente recibe pedido_nuevo."""
    admin, client_user, product, cart = setup_checkout_env(db_session)
    app.dependency_overrides[get_current_user] = lambda: client_user

    mock_mp_approved = {
        "status"            : "approved",
        "status_detail"     : "accredited",
        "id"                : 5544332211,
        "payment_method_id" : "visa",
    }

    with patch("services.mercadopago_service.charge_card", return_value=mock_mp_approved):
        with patch("routes.checkout.notify_admins_new_order", side_effect=RuntimeError("Fallo simulado en admins")):
            response = api_client.post(
                "/api/checkout/",
                json={"mp_token": "TEST_CARD_TOKEN"},
            )

    # Debe responder 201 exitoso
    assert response.status_code == 201
    order_id = uuid.UUID(response.json()["order_id"])

    # La orden y pago quedan guardados
    order = db_session.query(Order).filter(Order.id == order_id).first()
    assert order is not None
    assert order.status == OrderStatus.confirmado

    # Notificación al cliente sí existe
    client_notif = (
        db_session.query(Notification)
        .filter(Notification.user_id == client_user.id, Notification.reference_id == order_id)
        .first()
    )
    assert client_notif is not None
    assert client_notif.type == NotificationType.pedido_nuevo


def test_15_checkout_email_sent_once_and_smtp_failure_does_not_break_checkout(
    api_client, db_session, monkeypatch, require_migration
):
    """15. Falla de SMTP no rompe checkout (parchando smtplib.SMTP con side_effect)."""
    admin, client_user, product, cart = setup_checkout_env(db_session)
    app.dependency_overrides[get_current_user] = lambda: client_user

    # Setear variables de entorno SMTP vía monkeypatch
    monkeypatch.setenv("SMTP_HOST", "smtp.test.com")
    monkeypatch.setenv("SMTP_PORT", "587")
    monkeypatch.setenv("SMTP_USER", "test@diajosac.com")
    monkeypatch.setenv("SMTP_PASSWORD", "testpass123")

    # Restaurar la función real send_notification_email para probar el bloque SMTP
    monkeypatch.setattr(
        "services.notification_service.send_notification_email",
        _original_send_notification_email,
    )

    # Parchar smtplib.SMTP con side_effect
    mock_smtp_class = MagicMock(side_effect=smtplib.SMTPException("Error de conexion SMTP simulado"))
    monkeypatch.setattr("smtplib.SMTP", mock_smtp_class)

    mock_mp_approved = {
        "status"            : "approved",
        "status_detail"     : "accredited",
        "id"                : 7788990011,
        "payment_method_id" : "visa",
    }

    with patch("services.mercadopago_service.charge_card", return_value=mock_mp_approved):
        response = api_client.post(
            "/api/checkout/",
            json={"mp_token": "TEST_CARD_TOKEN"},
        )

    assert response.status_code == 201
    assert mock_smtp_class.called


# =====================================================================
# D. ENDPOINTS DE NOTIFICACIONES (TestClient)
# =====================================================================

def test_16_get_unread_count(api_client, db_session, require_migration):
    """16. GET /api/notifications/unread-count devuelve conteo correcto para admin y cliente, y baja al leer."""
    admin = create_user(db_session, role=UserRole.admin)
    client_user = create_user(db_session, role=UserRole.client)
    order = create_order(db_session, client=client_user)

    # 2 notificaciones para admin
    n1 = create_notification(db_session, admin.id, NotificationType.pedido_pendiente, order.id)
    n2 = create_notification(db_session, admin.id, NotificationType.pedido_pendiente, order.id)
    # 1 notificación para cliente
    create_notification(db_session, client_user.id, NotificationType.pedido_nuevo, order.id)

    # Como Admin
    app.dependency_overrides[get_current_user] = lambda: admin
    res_admin = api_client.get("/api/notifications/unread-count")
    assert res_admin.status_code == 200
    assert res_admin.json()["unread_count"] == 2

    # Marcar una como leída
    n1.is_read = True
    db_session.flush()

    res_admin_despues = api_client.get("/api/notifications/unread-count")
    assert res_admin_despues.status_code == 200
    assert res_admin_despues.json()["unread_count"] == 1

    # Como Cliente
    app.dependency_overrides[get_current_user] = lambda: client_user
    res_client = api_client.get("/api/notifications/unread-count")
    assert res_client.status_code == 200
    assert res_client.json()["unread_count"] == 1


def test_17_get_unread_count_no_route_collision(api_client, db_session, require_migration):
    """17. GET /api/notifications/unread-count NO choca con rutas de path param (responde 200, no 422)."""
    admin = create_user(db_session, role=UserRole.admin)
    app.dependency_overrides[get_current_user] = lambda: admin

    response = api_client.get("/api/notifications/unread-count")
    assert response.status_code == 200
    assert "unread_count" in response.json()


def test_18_get_admin_notifications_includes_pedido_pendiente(api_client, db_session, require_migration):
    """18. GET /api/notifications/ del admin incluye pedido_pendiente con campos completos."""
    admin = create_user(db_session, role=UserRole.admin)
    client_user = create_user(db_session, role=UserRole.client)
    order = create_order(db_session, client=client_user)
    short_id = str(order.id)[:8].upper()

    create_notification(db_session, admin.id, NotificationType.pedido_pendiente, order.id)

    app.dependency_overrides[get_current_user] = lambda: admin
    response = api_client.get("/api/notifications/")
    assert response.status_code == 200
    data = response.json()

    notif_match = next((n for n in data["notifications"] if n["reference_id"] == str(order.id)), None)
    assert notif_match is not None
    assert notif_match["type"] == "pedido_pendiente"
    assert notif_match["title"] == f"Pedido pendiente #{short_id}"
    assert notif_match["message"] == "Hay un nuevo pedido pagado esperando tu confirmación."
    assert notif_match["reference_id"] == str(order.id)
    assert notif_match["reference_type"] == "order"
    assert notif_match["is_read"] is False


def test_19_patch_mark_as_read(api_client, db_session, require_migration):
    """19. PATCH /api/notifications/{id}/read marca como leída y setea read_at."""
    admin = create_user(db_session, role=UserRole.admin)
    client_user = create_user(db_session, role=UserRole.client)
    order = create_order(db_session, client=client_user)

    notif = create_notification(db_session, admin.id, NotificationType.pedido_pendiente, order.id)

    app.dependency_overrides[get_current_user] = lambda: admin
    response = api_client.patch(f"/api/notifications/{notif.id}/read")
    assert response.status_code == 200
    res_data = response.json()
    assert res_data["is_read"] is True
    assert res_data["read_at"] is not None


def test_20_cannot_read_other_user_notification(api_client, db_session, require_migration):
    """20. Un usuario/admin no puede marcar notificaciones de otro usuario (retorna 404)."""
    user_a = create_user(db_session, role=UserRole.admin)
    user_b = create_user(db_session, role=UserRole.client)
    order = create_order(db_session, client=user_b)

    notif_b = create_notification(db_session, user_b.id, NotificationType.pedido_nuevo, order.id)

    # user_a intenta leer la de user_b
    app.dependency_overrides[get_current_user] = lambda: user_a
    response = api_client.patch(f"/api/notifications/{notif_b.id}/read")
    assert response.status_code == 404
    assert "no encontrada" in response.json()["detail"].lower()


def test_21_endpoints_without_token_return_401(api_client):
    """21. Sin token, los endpoints responden 401 Unauthorized."""
    # Sin sobreescribir get_current_user
    res_list   = api_client.get("/api/notifications/")
    res_unread = api_client.get("/api/notifications/unread-count")
    res_patch  = api_client.patch(f"/api/notifications/{uuid.uuid4()}/read")
    res_clear  = api_client.delete("/api/notifications/clear")

    assert res_list.status_code == 401
    assert res_unread.status_code == 401
    assert res_patch.status_code == 401
    assert res_clear.status_code == 401
