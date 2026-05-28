import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

# ── Config ────────────────────────────────────────────────────
TEST_USER_EMAIL    = "test@prueba.com"
TEST_USER_PASSWORD = "Test1234!"

# Un user_id que SÍ tenga historial de vistas en la DB de prueba
USER_CON_HISTORIAL    = "a3856158-5e68-4974-96dc-6e328ed20568"
# Un user_id que NO tenga ninguna vista
USER_SIN_HISTORIAL    = "00000000-0000-0000-0000-000000000000"
# Un product_id que exista y tenga productos en su categoría
PRODUCT_ID_VALIDO     = 10
# Un product_id que no existe
PRODUCT_ID_INEXISTENTE = 999999

# ── Helpers ───────────────────────────────────────────────────
def get_token():
    r = client.post("/api/auth/login", data={"username": TEST_USER_EMAIL, "password": TEST_USER_PASSWORD})
    assert r.status_code == 200, f"Login falló: {r.text}"
    return r.json()["access_token"]

def auth_headers():
    return {"Authorization": f"Bearer {get_token()}"}


# ── 1. Autenticación ──────────────────────────────────────────
# Recomendaciones por IA → solo usuarios logueados
def test_recomendaciones_sin_token():
    r = client.get(f"/api/recommendations/user/{USER_CON_HISTORIAL}")
    assert r.status_code == 401

def test_recomendaciones_token_invalido():
    r = client.get(
        f"/api/recommendations/user/{USER_CON_HISTORIAL}",
        headers={"Authorization": "Bearer basura"}
    )
    assert r.status_code == 401

# Productos relacionados → público, no requiere login
def test_relacionados_sin_token():
    r = client.get(f"/api/recommendations/related/{PRODUCT_ID_VALIDO}")
    assert r.status_code == 200

def test_relacionados_token_invalido():
    r = client.get(
        f"/api/recommendations/related/{PRODUCT_ID_VALIDO}",
        headers={"Authorization": "Bearer basura"}
    )
    assert r.status_code == 200


# ── 2. Recomendaciones con historial (source: ai o fallback) ──
def test_recomendaciones_con_historial_retorna_200():
    r = client.get(
        f"/api/recommendations/user/{USER_CON_HISTORIAL}",
        headers=auth_headers()
    )
    assert r.status_code == 200

def test_recomendaciones_con_historial_estructura():
    r = client.get(
        f"/api/recommendations/user/{USER_CON_HISTORIAL}",
        headers=auth_headers()
    )
    data = r.json()
    for campo in ["client_id", "source", "total", "productos"]:
        assert campo in data, f"Falta campo '{campo}' en respuesta"

def test_recomendaciones_con_historial_source_valido():
    r = client.get(
        f"/api/recommendations/user/{USER_CON_HISTORIAL}",
        headers=auth_headers()
    )
    assert r.json()["source"] in ("ai", "fallback")

def test_recomendaciones_con_historial_productos_no_vacios():
    r = client.get(
        f"/api/recommendations/user/{USER_CON_HISTORIAL}",
        headers=auth_headers()
    )
    assert len(r.json()["productos"]) > 0

def test_recomendaciones_con_historial_max_8_productos():
    r = client.get(
        f"/api/recommendations/user/{USER_CON_HISTORIAL}",
        headers=auth_headers()
    )
    assert len(r.json()["productos"]) <= 8

def test_recomendaciones_con_historial_client_id_correcto():
    r = client.get(
        f"/api/recommendations/user/{USER_CON_HISTORIAL}",
        headers=auth_headers()
    )
    assert r.json()["client_id"] == USER_CON_HISTORIAL


# ── 3. Recomendaciones sin historial (fallback directo) ───────
def test_recomendaciones_sin_historial_retorna_200():
    r = client.get(
        f"/api/recommendations/user/{USER_SIN_HISTORIAL}",
        headers=auth_headers()
    )
    assert r.status_code == 200

def test_recomendaciones_sin_historial_source_es_fallback():
    r = client.get(
        f"/api/recommendations/user/{USER_SIN_HISTORIAL}",
        headers=auth_headers()
    )
    assert r.json()["source"] == "fallback"

def test_recomendaciones_sin_historial_total_es_cero():
    r = client.get(
        f"/api/recommendations/user/{USER_SIN_HISTORIAL}",
        headers=auth_headers()
    )
    assert r.json()["total"] == 0

def test_recomendaciones_sin_historial_igual_retorna_productos():
    r = client.get(
        f"/api/recommendations/user/{USER_SIN_HISTORIAL}",
        headers=auth_headers()
    )
    # fallback = más vendidos, debe haber productos
    assert len(r.json()["productos"]) > 0


# ── 4. Estructura de cada producto recomendado ────────────────
def test_estructura_producto_recomendado():
    r = client.get(
        f"/api/recommendations/user/{USER_CON_HISTORIAL}",
        headers=auth_headers()
    )
    producto = r.json()["productos"][0]
    for campo in ["id", "name", "price", "image_url", "category_id", "brand_id", "is_available_online", "reason"]:
        assert campo in producto, f"Falta campo '{campo}' en producto recomendado"

def test_producto_recomendado_is_available_online_es_bool():
    r = client.get(
        f"/api/recommendations/user/{USER_CON_HISTORIAL}",
        headers=auth_headers()
    )
    for p in r.json()["productos"]:
        assert isinstance(p["is_available_online"], bool)

def test_producto_fallback_reason_es_none():
    r = client.get(
        f"/api/recommendations/user/{USER_SIN_HISTORIAL}",
        headers=auth_headers()
    )
    # en fallback reason siempre es None
    for p in r.json()["productos"]:
        assert p["reason"] is None


# ── 5. Productos relacionados ─────────────────────────────────
def test_relacionados_producto_valido_retorna_200():
    r = client.get(
        f"/api/recommendations/related/{PRODUCT_ID_VALIDO}",
        headers=auth_headers()
    )
    assert r.status_code == 200

def test_relacionados_estructura():
    r = client.get(
        f"/api/recommendations/related/{PRODUCT_ID_VALIDO}",
        headers=auth_headers()
    )
    data = r.json()
    for campo in ["product_id", "total", "productos"]:
        assert campo in data, f"Falta campo '{campo}'"

def test_relacionados_product_id_correcto():
    r = client.get(
        f"/api/recommendations/related/{PRODUCT_ID_VALIDO}",
        headers=auth_headers()
    )
    assert r.json()["product_id"] == PRODUCT_ID_VALIDO

def test_relacionados_max_8_productos():
    r = client.get(
        f"/api/recommendations/related/{PRODUCT_ID_VALIDO}",
        headers=auth_headers()
    )
    assert len(r.json()["productos"]) <= 8

def test_relacionados_total_coincide_con_lista():
    r = client.get(
        f"/api/recommendations/related/{PRODUCT_ID_VALIDO}",
        headers=auth_headers()
    )
    data = r.json()
    assert data["total"] == len(data["productos"])

def test_relacionados_no_incluye_el_producto_actual():
    r = client.get(
        f"/api/recommendations/related/{PRODUCT_ID_VALIDO}",
        headers=auth_headers()
    )
    ids = [p["id"] for p in r.json()["productos"]]
    assert PRODUCT_ID_VALIDO not in ids

def test_relacionados_estructura_cada_producto():
    r = client.get(
        f"/api/recommendations/related/{PRODUCT_ID_VALIDO}",
        headers=auth_headers()
    )
    for producto in r.json()["productos"]:
        for campo in ["id", "name", "price", "image_url", "category_id", "brand_id", "is_available_online"]:
            assert campo in producto, f"Falta campo '{campo}' en producto relacionado"


# ── 6. Producto inexistente ───────────────────────────────────
def test_relacionados_producto_inexistente_retorna_404():
    r = client.get(
        f"/api/recommendations/related/{PRODUCT_ID_INEXISTENTE}",
        headers=auth_headers()
    )
    assert r.status_code == 404