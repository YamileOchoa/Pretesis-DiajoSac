import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import uuid
import pytest
from fastapi.testclient import TestClient
from main import app
from config.db import get_session
from models.models import (
    BulkQuoteItem,
    BulkQuoteRequest,
    ContactMessage,
    Notification,
    Product,
)

client = TestClient(app)
URL = "/api/quotes/request"


# ── HELPERS ───────────────────────────────────────────────
def payload(**overrides):
    """Body válido base; cada test sobreescribe lo que necesite."""
    data = {
        "sender_first_name": "Test",
        "sender_last_name":  "Cotizador",
        "sender_email":      "test.b2b@empresa.com",
        "sender_phone":      "999999999",
        "sender_company":    "Empresa Test SAC",
        "message":           "Consulta de prueba automatizada",
        "items":             [],
    }
    data.update(overrides)
    return data


def _producto_activo():
    """ID de cualquier producto activo (ya no importa si tiene variantes)."""
    session = next(get_session())
    try:
        p = session.query(Product).filter(Product.is_active.is_(True)).first()
        return p.id if p else None
    finally:
        session.close()


def _items_de_cotizacion(quote_id):
    session = next(get_session())
    try:
        items = session.query(BulkQuoteItem).filter(
            BulkQuoteItem.quote_id == uuid.UUID(quote_id)
        ).all()
        return [
            {"product_id": i.product_id, "quantity": i.quantity}
            for i in items
        ]
    finally:
        session.close()


def _mensaje_de_cotizacion(quote_id):
    session = next(get_session())
    try:
        quote = session.get(BulkQuoteRequest, uuid.UUID(quote_id))
        return session.get(ContactMessage, quote.contact_form_id).message
    finally:
        session.close()


@pytest.fixture
def cotizaciones_creadas():
    """Guarda los IDs creados por el test y los borra al terminar."""
    ids = []
    yield ids

    session = next(get_session())
    try:
        for qid in ids:
            quote_id = uuid.UUID(qid)
            quote = session.get(BulkQuoteRequest, quote_id)
            if not quote:
                continue
            contact_id = quote.contact_form_id
            session.query(Notification).filter(
                Notification.reference_id == quote_id
            ).delete()
            session.delete(quote)          # los items caen por cascade
            session.flush()
            contact = session.get(ContactMessage, contact_id)
            if contact:
                session.delete(contact)
        session.commit()
    finally:
        session.close()


# ── VALIDACIÓN DE DATOS (422) ─────────────────────────────
def test_sin_mensaje_ni_items():
    response = client.post(URL, json=payload(message="", items=[]))
    assert response.status_code == 422

def test_email_invalido():
    response = client.post(URL, json=payload(sender_email="no-es-un-email"))
    assert response.status_code == 422

def test_telefono_muy_largo():
    response = client.post(URL, json=payload(sender_phone="9" * 16))
    assert response.status_code == 422

def test_falta_empresa():
    body = payload()
    del body["sender_company"]
    response = client.post(URL, json=body)
    assert response.status_code == 422

def test_cantidad_cero():
    response = client.post(URL, json=payload(
        items=[{"product_id": 1, "quantity": 0}]
    ))
    assert response.status_code == 422

def test_cantidad_negativa():
    response = client.post(URL, json=payload(
        items=[{"product_id": 1, "quantity": -5}]
    ))
    assert response.status_code == 422

def test_mas_de_50_items():
    items = [{"product_id": 1, "quantity": 1}] * 51
    response = client.post(URL, json=payload(items=items))
    assert response.status_code == 422


# ── VALIDACIÓN CONTRA LA BD (400) ─────────────────────────
def test_producto_inexistente():
    response = client.post(URL, json=payload(
        items=[{"product_id": 99999, "quantity": 1}]
    ))
    assert response.status_code == 400
    assert "no disponibles" in response.json()["detail"]


# ── CREACIÓN EXITOSA (201) ────────────────────────────────
def test_solo_consulta_sin_productos(cotizaciones_creadas):
    response = client.post(URL, json=payload(items=[]))
    assert response.status_code == 201
    data = response.json()
    cotizaciones_creadas.append(data["id"])

    assert data["status"] == "pendiente"
    assert data["items_count"] == 0
    assert _items_de_cotizacion(data["id"]) == []

def test_cotizacion_con_producto(cotizaciones_creadas):
    product_id = _producto_activo()
    if not product_id:
        pytest.skip("No hay productos activos en la BD")

    response = client.post(URL, json=payload(
        items=[{"product_id": product_id, "quantity": 50}]
    ))
    assert response.status_code == 201
    data = response.json()
    cotizaciones_creadas.append(data["id"])

    assert data["status"] == "pendiente"
    assert data["items_count"] == 1
    assert _items_de_cotizacion(data["id"]) == [
        {"product_id": product_id, "quantity": 50}
    ]

def test_mensaje_incluye_detalle_de_productos(cotizaciones_creadas):
    product_id = _producto_activo()
    if not product_id:
        pytest.skip("No hay productos activos en la BD")

    response = client.post(URL, json=payload(
        message="Necesito entrega en 15 días",
        items=[{"product_id": product_id, "quantity": 20}],
    ))
    assert response.status_code == 201
    data = response.json()
    cotizaciones_creadas.append(data["id"])

    mensaje = _mensaje_de_cotizacion(data["id"])
    assert "Necesito entrega en 15 días" in mensaje
    assert "Productos solicitados" in mensaje
    assert "x 20" in mensaje

def test_solo_productos_sin_mensaje(cotizaciones_creadas):
    product_id = _producto_activo()
    if not product_id:
        pytest.skip("No hay productos activos en la BD")

    response = client.post(URL, json=payload(
        message="",
        items=[{"product_id": product_id, "quantity": 5}],
    ))
    assert response.status_code == 201
    cotizaciones_creadas.append(response.json()["id"])

def test_items_duplicados_se_suman(cotizaciones_creadas):
    product_id = _producto_activo()
    if not product_id:
        pytest.skip("No hay productos activos en la BD")

    response = client.post(URL, json=payload(items=[
        {"product_id": product_id, "quantity": 10},
        {"product_id": product_id, "quantity": 20},
    ]))
    assert response.status_code == 201
    data = response.json()
    cotizaciones_creadas.append(data["id"])

    assert data["items_count"] == 1
    items = _items_de_cotizacion(data["id"])
    assert len(items) == 1
    assert items[0]["quantity"] == 30

def test_endpoint_es_publico(cotizaciones_creadas):
    # Sin header Authorization: el B2B no inicia sesión
    response = client.post(URL, json=payload(items=[]))
    assert response.status_code == 201
    cotizaciones_creadas.append(response.json()["id"])