import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import httpx
import pytest
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

# ── Config ────────────────────────────────────────────────────
MP_PUBLIC_KEY      = os.getenv("MP_PUBLIC_KEY")
MP_API_BASE        = "https://api.mercadopago.com"
TEST_USER_EMAIL    = "test@prueba.com"
TEST_USER_PASSWORD = "Test1234!"
PRODUCT_ID         = 13  # producto con stock suficiente
PRODUCT_ID_REJECT  = 13  # rechazos no consumen stock

MASTERCARD = {"card_number": "5031 7557 3453 0604", "expiration_month": 11, "expiration_year": 2030, "security_code": "123"}
VISA       = {"card_number": "4009 1753 3280 6176", "expiration_month": 11, "expiration_year": 2030, "security_code": "123"}
AMEX       = {"card_number": "3711 803032 57522",   "expiration_month": 11, "expiration_year": 2030, "security_code": "1234"}

# ── Helpers ───────────────────────────────────────────────────
def get_token():
    r = client.post("/api/auth/login", data={"username": TEST_USER_EMAIL, "password": TEST_USER_PASSWORD})
    assert r.status_code == 200, f"Login falló: {r.text}"
    return r.json()["access_token"]

def auth_headers():
    return {"Authorization": f"Bearer {get_token()}"}

def preparar_carrito(headers, product_id=PRODUCT_ID, quantity=1):
    client.delete("/api/cart/", headers=headers)
    r = client.post("/api/cart/items", json={"product_id": product_id, "quantity": quantity}, headers=headers)
    if r.status_code != 201:
        pytest.skip(f"Sin stock (product_id={product_id}): {r.text}")

def mp_token(card, nombre, dni="123456789"):
    assert MP_PUBLIC_KEY, "MP_PUBLIC_KEY no está en el .env"
    payload = {
        "card_number":      card["card_number"].replace(" ", ""),
        "expiration_month": card["expiration_month"],
        "expiration_year":  card["expiration_year"],
        "security_code":    card["security_code"],
        "cardholder": {
            "name": nombre,
            "identification": {"type": "DNI", "number": dni},
        },
    }
    r = httpx.post(f"{MP_API_BASE}/v1/card_tokens", params={"public_key": MP_PUBLIC_KEY}, json=payload, timeout=30.0)
    assert r.status_code in (200, 201), f"Error tokenizando: {r.text}"
    return r.json()["id"]

# ── 1. Autenticación ──────────────────────────────────────────
def test_sin_token():
    assert client.post("/api/checkout/", json={"mp_token": "x"}).status_code == 401

def test_jwt_invalido():
    r = client.post("/api/checkout/", json={"mp_token": "x"}, headers={"Authorization": "Bearer basura"})
    assert r.status_code == 401

# ── 2. Validación de payload ──────────────────────────────────
def test_sin_body():
    assert client.post("/api/checkout/", headers=auth_headers()).status_code == 422

def test_sin_mp_token():
    assert client.post("/api/checkout/", json={"notes": "x"}, headers=auth_headers()).status_code == 400

def test_mp_token_vacio():
    assert client.post("/api/checkout/", json={"mp_token": ""}, headers=auth_headers()).status_code in (400, 402, 422)

# ── 3. Carrito vacío ──────────────────────────────────────────
def test_carrito_vacio():
    h = auth_headers()
    client.delete("/api/cart/", headers=h)
    r = client.post("/api/checkout/", json={"mp_token": "x"}, headers=h)
    assert r.status_code == 400
    assert "vacío" in r.json()["detail"].lower()

# ── 4. Pagos aprobados ────────────────────────────────────────
def test_aprobado_mastercard():
    h = auth_headers()
    preparar_carrito(h)
    r = client.post("/api/checkout/", json={"mp_token": mp_token(MASTERCARD, "APRO")}, headers=h)
    assert r.status_code == 201
    data = r.json()
    assert data["status"] == "aprobado"
    assert data["mp_status"] == "approved"
    assert data["order_id"] and data["payment_id"]
    assert float(data["total_amount"]) > 0

def test_aprobado_visa():
    h = auth_headers()
    preparar_carrito(h)
    r = client.post("/api/checkout/", json={"mp_token": mp_token(VISA, "APRO")}, headers=h)
    assert r.status_code == 201
    assert r.json()["status"] == "aprobado"

def test_aprobado_amex():
    h = auth_headers()
    preparar_carrito(h)
    r = client.post("/api/checkout/", json={"mp_token": mp_token(AMEX, "APRO")}, headers=h)
    assert r.status_code == 201
    assert r.json()["status"] == "aprobado"

def test_carrito_vacio_tras_pago_aprobado():
    h = auth_headers()
    preparar_carrito(h)
    r = client.post("/api/checkout/", json={"mp_token": mp_token(VISA, "APRO")}, headers=h)
    if r.status_code != 201:
        pytest.skip("Sin stock")
    assert len(client.get("/api/cart/", headers=h).json().get("items", [])) == 0

# ── 5. Pagos rechazados ───────────────────────────────────────
def _assert_rechazado(r):
    assert r.status_code == 402
    detail = r.json()["detail"]
    assert detail["status"] == "rechazado"
    assert detail["mp_status"] == "rejected"

def test_rechazado_fondos():
    h = auth_headers()
    preparar_carrito(h, PRODUCT_ID_REJECT)
    _assert_rechazado(client.post("/api/checkout/", json={"mp_token": mp_token(MASTERCARD, "FUND")}, headers=h))

def test_rechazado_error_general():
    h = auth_headers()
    preparar_carrito(h, PRODUCT_ID_REJECT)
    _assert_rechazado(client.post("/api/checkout/", json={"mp_token": mp_token(VISA, "OTHE")}, headers=h))

def test_rechazado_codigo_seguridad():
    h = auth_headers()
    preparar_carrito(h, PRODUCT_ID_REJECT)
    _assert_rechazado(client.post("/api/checkout/", json={"mp_token": mp_token(MASTERCARD, "SECU")}, headers=h))

def test_rechazado_vencimiento():
    h = auth_headers()
    preparar_carrito(h, PRODUCT_ID_REJECT)
    _assert_rechazado(client.post("/api/checkout/", json={"mp_token": mp_token(VISA, "EXPI")}, headers=h))

def test_rechazado_llamar_banco():
    h = auth_headers()
    preparar_carrito(h, PRODUCT_ID_REJECT)
    r = client.post("/api/checkout/", json={"mp_token": mp_token(MASTERCARD, "CALL")}, headers=h)
    assert r.status_code == 402
    assert r.json()["detail"]["status"] == "rechazado"

def test_rechazado_error_formulario():
    h = auth_headers()
    preparar_carrito(h, PRODUCT_ID_REJECT)
    r = client.post("/api/checkout/", json={"mp_token": mp_token(VISA, "FORM")}, headers=h)
    assert r.status_code == 402
    assert r.json()["detail"]["status"] == "rechazado"

def test_carrito_intacto_tras_rechazo():
    h = auth_headers()
    preparar_carrito(h, PRODUCT_ID_REJECT)
    client.post("/api/checkout/", json={"mp_token": mp_token(MASTERCARD, "FUND")}, headers=h)
    assert len(client.get("/api/cart/", headers=h).json().get("items", [])) > 0

# ── 6. Token MP inválido ──────────────────────────────────────
def test_token_mp_invalido():
    h = auth_headers()
    preparar_carrito(h, PRODUCT_ID_REJECT)
    r = client.post("/api/checkout/", json={"mp_token": "token_falso_123"}, headers=h)
    assert r.status_code == 402
    assert r.json()["detail"]["status"] == "rechazado"

# ── 7. Estructura de respuesta ────────────────────────────────
def test_campos_respuesta_aprobado():
    h = auth_headers()
    preparar_carrito(h)
    r = client.post("/api/checkout/", json={"mp_token": mp_token(MASTERCARD, "APRO")}, headers=h)
    if r.status_code != 201:
        pytest.skip("Sin stock")
    for campo in ["status", "order_id", "payment_id", "message", "mp_status", "mp_status_detail", "total_amount"]:
        assert campo in r.json(), f"Falta '{campo}' en respuesta aprobada"

def test_campos_respuesta_rechazado():
    h = auth_headers()
    preparar_carrito(h, PRODUCT_ID_REJECT)
    r = client.post("/api/checkout/", json={"mp_token": mp_token(MASTERCARD, "FUND")}, headers=h)
    assert r.status_code == 402
    for campo in ["status", "order_id", "payment_id", "message", "mp_status", "mp_status_detail"]:
        assert campo in r.json()["detail"], f"Falta '{campo}' en respuesta rechazada"