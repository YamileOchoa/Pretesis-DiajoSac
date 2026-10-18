"""
Configuración compartida de tests para el proyecto DIAJO SAC.

"""

import sys
import os
import uuid
from decimal import Decimal
from unittest.mock import MagicMock

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text
from sqlalchemy.orm import Session

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from main import app
from config.db import engine, get_session
from config.auth import get_current_user
from models.models import (
    User, UserRole, AuthProvider,
    Category, Product, ProductVariant,
    Cart, CartItem,
    Order, OrderItem, OrderStatus,
    Payment, PaymentStatus,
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


def create_order_with_items(
    db: Session,
    client: User,
    product: Product,
    quantity: int = 2,
    status: OrderStatus = OrderStatus.confirmado,
    variant: ProductVariant | None = None,
) -> Order:
    """Crea una orden con items y pago aprobado, lista para tests de cambio de estado."""
    order = Order(
        id           = uuid.uuid4(),
        client_id    = client.id,
        status       = status,
        total_amount = product.price * quantity,
    )
    db.add(order)
    db.flush()

    oi = OrderItem(
        order_id   = order.id,
        product_id = product.id,
        variant_id = variant.id if variant else None,
        quantity   = quantity,
        unit_price = variant.price if variant and variant.price else product.price,
    )
    db.add(oi)

    payment = Payment(
        order_id      = order.id,
        mp_payment_id = "test_mp_123",
        amount        = order.total_amount,
        currency      = "PEN",
        status        = PaymentStatus.aprobado,
        payment_method= "visa",
    )
    db.add(payment)
    db.flush()

    return order