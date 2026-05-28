import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import httpx
import pytest
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

# ── Config ────────────────────────────────────────────────────
MP_PUBLIC_KEY       = os.getenv("MP_PUBLIC_KEY")
MP_API_BASE         = "https://api.mercadopago.com"

CLIENT_EMAIL    = os.getenv("TEST_CLIENT_EMAIL")
CLIENT_PASSWORD = os.getenv("TEST_CLIENT_PASSWORD")
ADMIN_EMAIL     = os.getenv("TEST_ADMIN_EMAIL")
ADMIN_PASSWORD  = os.getenv("TEST_ADMIN_PASSWORD")
PRODUCT_ID          = 3
PRODUCT_ID_REJECT  = 3

MASTERCARD = {
    "card_number"      : "5031 7557 3453 0604",
    "expiration_month" : 11,
    "expiration_year"  : 2030,
    "security_code"    : "123"
}


# ── Helpers ───────────────────────────────────────────────────
def get_token(email: str, password: str):
    r = client.post("/api/auth/login", data={"username": email, "password": password})
    assert r.status_code == 200, f"Login falló: {r.text}"
    return r.json()["access_token"]

def auth_headers():
    return {"Authorization": f"Bearer {get_token(CLIENT_EMAIL, CLIENT_PASSWORD)}"}

def admin_headers():
    return {"Authorization": f"Bearer {get_token(ADMIN_EMAIL, ADMIN_PASSWORD)}"}

def mp_token(card, nombre, dni="123456789"):
    assert MP_PUBLIC_KEY, "MP_PUBLIC_KEY no está en el .env"
    payload = {
        "card_number"      : card["card_number"].replace(" ", ""),
        "expiration_month" : card["expiration_month"],
        "expiration_year"  : card["expiration_year"],
        "security_code"    : card["security_code"],
        "cardholder": {
            "name"          : nombre,
            "identification": {"type": "DNI", "number": dni},
        },
    }
    r = httpx.post(
        f"{MP_API_BASE}/v1/card_tokens",
        params={"public_key": MP_PUBLIC_KEY},
        json=payload,
        timeout=30.0
    )
    assert r.status_code in (200, 201), f"Error tokenizando: {r.text}"
    return r.json()["id"]

def preparar_carrito(headers, product_id=PRODUCT_ID, quantity=1):
    client.delete("/api/cart/", headers=headers)
    r = client.post("/api/cart/items", json={"product_id": product_id, "quantity": quantity}, headers=headers)
    if r.status_code != 201:
        pytest.skip(f"Sin stock (product_id={product_id}): {r.text}")

def crear_orden_aprobada() -> str:
    """Crea una orden real aprobada con MP y retorna el order_id."""
    h = auth_headers()
    preparar_carrito(h)
    r = client.post(
        "/api/checkout/",
        json={"mp_token": mp_token(MASTERCARD, "APRO")},
        headers=h
    )
    assert r.status_code == 201, f"Checkout falló: {r.text}"
    return r.json()["order_id"]


# ── TESTS SIN TOKEN ───────────────────────────────────────────
def test_get_notifications_sin_token():
    response = client.get("/api/notifications/")
    assert response.status_code == 401

def test_mark_as_read_sin_token():
    response = client.patch("/api/notifications/00000000-0000-0000-0000-000000000000/read")
    assert response.status_code == 401

def test_clear_notifications_sin_token():
    response = client.delete("/api/notifications/clear")
    assert response.status_code == 401


# ── TESTS BANDEJA ─────────────────────────────────────────────
def test_get_notifications():
    response = client.get("/api/notifications/", headers=auth_headers())
    assert response.status_code == 200
    data = response.json()
    assert "total"         in data
    assert "unread_count"  in data
    assert "notifications" in data
    assert isinstance(data["notifications"], list)

def test_unread_count_es_correcto():
    response = client.get("/api/notifications/", headers=auth_headers())
    assert response.status_code == 200
    data          = response.json()
    unread_manual = sum(1 for n in data["notifications"] if not n["is_read"])
    assert data["unread_count"] == unread_manual

def test_mark_as_read_inexistente():
    response = client.patch(
        "/api/notifications/00000000-0000-0000-0000-000000000000/read",
        headers=auth_headers()
    )
    assert response.status_code == 404


# ── FLUJO COMPLETO ────────────────────────────────────────────
def test_flujo_pedido_confirmado():
    order_id = crear_orden_aprobada()

    # Admin cambia a confirmado
    response = client.patch(
        f"/api/admin/orders/{order_id}/status",
        json={"status": "confirmado"},
        headers=admin_headers()
    )
    assert response.status_code == 200

    # Verificar notificación en bandeja
    notifs = client.get("/api/notifications/", headers=auth_headers()).json()
    tipos  = [n["type"] for n in notifs["notifications"]]
    assert "pedido_confirmado" in tipos

def test_flujo_pedido_listo_con_email():
    """Cambia a listo → dispara notificación + email a yamile.ochoa@tecsup.edu.pe"""
    order_id = crear_orden_aprobada()

    # Admin cambia a confirmado primero
    client.patch(
        f"/api/admin/orders/{order_id}/status",
        json={"status": "confirmado"},
        headers=admin_headers()
    )

    # Admin cambia a listo → dispara email
    response = client.patch(
        f"/api/admin/orders/{order_id}/status",
        json={"status": "listo"},
        headers=admin_headers()
    )
    assert response.status_code == 200

    # Verificar notificación en bandeja
    notifs = client.get("/api/notifications/", headers=auth_headers()).json()
    tipos  = [n["type"] for n in notifs["notifications"]]
    assert "pedido_listo" in tipos

    print(f"\n[EMAIL] Revisa el correo de {CLIENT_EMAIL} — debería haber llegado el email de pedido listo")


# ── MARK AS READ Y CLEAR ──────────────────────────────────────
def test_mark_as_read():
    notifs = client.get("/api/notifications/", headers=auth_headers()).json()
    unread = [n for n in notifs["notifications"] if not n["is_read"]]

    if not unread:
        pytest.skip("No hay notificaciones no leídas")

    notif_id = unread[0]["id"]
    response = client.patch(f"/api/notifications/{notif_id}/read", headers=auth_headers())
    assert response.status_code == 200
    assert response.json()["is_read"] == True
    assert response.json()["read_at"] is not None

def test_mark_as_read_idempotente():
    notifs = client.get("/api/notifications/", headers=auth_headers()).json()
    read   = [n for n in notifs["notifications"] if n["is_read"]]

    if not read:
        pytest.skip("No hay notificaciones leídas")

    notif_id = read[0]["id"]
    response = client.patch(f"/api/notifications/{notif_id}/read", headers=auth_headers())
    assert response.status_code == 200
    assert response.json()["is_read"] == True

def test_clear_notifications():
    response = client.delete("/api/notifications/clear", headers=auth_headers())
    assert response.status_code == 200
    assert "eliminadas" in response.json()["message"]

def test_clear_y_verificar():
    client.delete("/api/notifications/clear", headers=auth_headers())
    response = client.get("/api/notifications/", headers=auth_headers())
    assert response.status_code == 200
    data = response.json()
    assert all(not n["is_read"] for n in data["notifications"])