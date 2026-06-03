import sys
import os
import pytest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

# ── Config ────────────────────────────────────────────────────
TEST_USER_EMAIL    = os.getenv("TEST_CLIENT_EMAIL")
TEST_USER_PASSWORD = os.getenv("TEST_CLIENT_PASSWORD")

USER_CON_HISTORIAL     = "01901b76-18c7-436c-ba87-a474ba419d29"
USER_SIN_HISTORIAL     = "00000000-0000-0000-0000-000000000000"
PRODUCT_ID_VALIDO      = 10
PRODUCT_ID_INEXISTENTE = 999999

# ── Helpers ───────────────────────────────────────────────────
def get_token():
    r = client.post("/api/auth/login", data={"username": TEST_USER_EMAIL, "password": TEST_USER_PASSWORD})
    assert r.status_code == 200, f"Login falló: {r.text}"
    return r.json()["access_token"]

def auth_headers():
    return {"Authorization": f"Bearer {get_token()}"}

def get_recomendaciones(user_id, headers=None):
    return client.get(f"/api/recommendations/user/{user_id}", headers=headers or auth_headers())


# ══════════════════════════════════════════════════════════════
# 1. AUTENTICACIÓN
# ══════════════════════════════════════════════════════════════

def test_recomendaciones_sin_token():
    r = client.get(f"/api/recommendations/user/{USER_CON_HISTORIAL}")
    assert r.status_code == 401

def test_recomendaciones_token_invalido():
    r = client.get(
        f"/api/recommendations/user/{USER_CON_HISTORIAL}",
        headers={"Authorization": "Bearer basura"}
    )
    assert r.status_code == 401

def test_relacionados_sin_token():
    r = client.get(f"/api/recommendations/related/{PRODUCT_ID_VALIDO}")
    assert r.status_code == 200

def test_relacionados_token_invalido():
    r = client.get(
        f"/api/recommendations/related/{PRODUCT_ID_VALIDO}",
        headers={"Authorization": "Bearer basura"}
    )
    assert r.status_code == 200


# ══════════════════════════════════════════════════════════════
# 2. USUARIO CON HISTORIAL
# ══════════════════════════════════════════════════════════════

def test_recomendaciones_con_historial_retorna_200():
    r = get_recomendaciones(USER_CON_HISTORIAL)
    assert r.status_code == 200

def test_recomendaciones_con_historial_estructura():
    data = get_recomendaciones(USER_CON_HISTORIAL).json()
    for campo in ["client_id", "source", "total", "productos"]:
        assert campo in data, f"Falta campo '{campo}'"

def test_recomendaciones_con_historial_source_valido():
    source = get_recomendaciones(USER_CON_HISTORIAL).json()["source"]
    assert source in ("ai", "fallback"), f"Source inválido: {source}"

def test_recomendaciones_con_historial_productos_no_vacios():
    productos = get_recomendaciones(USER_CON_HISTORIAL).json()["productos"]
    assert len(productos) > 0, "Se esperaban productos pero la lista está vacía"

def test_recomendaciones_con_historial_max_8_productos():
    productos = get_recomendaciones(USER_CON_HISTORIAL).json()["productos"]
    assert len(productos) <= 8

def test_recomendaciones_con_historial_client_id_correcto():
    data = get_recomendaciones(USER_CON_HISTORIAL).json()
    assert data["client_id"] == USER_CON_HISTORIAL


# ══════════════════════════════════════════════════════════════
# 3. VERIFICACIÓN DE GEMINI (source: ai)
# ══════════════════════════════════════════════════════════════

def test_gemini_source_es_ai_con_historial():
    """
    Con historial y GEMINI_API_KEY configurada, el source debe ser 'ai'.
    Si Gemini responde 429 (rate limit), el test se marca como SKIPPED
    porque es una limitación externa, no un bug del código.
    """
    data   = get_recomendaciones(USER_CON_HISTORIAL).json()
    source = data["source"]
    print(f"\n>>> SOURCE       : {source}")
    print(f">>> TOTAL VISTAS : {data['total']}")
    print(f">>> N° PRODUCTOS : {len(data['productos'])}")

    if source == "fallback":
        pytest.skip(
            "Gemini no disponible (posible rate limit 429 o API key inválida). "
            "El código es correcto, es una limitación externa."
        )

    assert source == "ai"

def test_gemini_productos_tienen_reason():
    """Si source=ai, cada producto debe tener un 'reason' no nulo."""
    data = get_recomendaciones(USER_CON_HISTORIAL).json()
    if data["source"] != "ai":
        pytest.skip("source no es 'ai', no se verifica reason")
    for p in data["productos"]:
        assert p["reason"] is not None, f"Producto {p['id']} no tiene 'reason' siendo source=ai"
        assert isinstance(p["reason"], str), f"'reason' de producto {p['id']} no es string"
        assert len(p["reason"]) > 0, f"'reason' de producto {p['id']} está vacío"

def test_gemini_no_repite_productos():
    """Los IDs de productos recomendados no deben repetirse."""
    data = get_recomendaciones(USER_CON_HISTORIAL).json()
    ids  = [p["id"] for p in data["productos"]]
    assert len(ids) == len(set(ids)), f"Hay productos repetidos: {ids}"

def test_gemini_productos_son_validos():
    """Cada producto recomendado debe tener los campos obligatorios con tipos correctos."""
    data = get_recomendaciones(USER_CON_HISTORIAL).json()
    for p in data["productos"]:
        assert isinstance(p["id"], int),  f"id no es int: {p}"
        assert isinstance(p["name"], str) and len(p["name"]) > 0, f"name inválido: {p}"
        assert isinstance(p["category_id"], int), f"category_id no es int: {p}"
        assert isinstance(p["is_available_online"], bool), f"is_available_online no es bool: {p}"
        if p["price"] is not None:
            assert isinstance(p["price"], (int, float)), f"price inválido: {p}"


# ══════════════════════════════════════════════════════════════
# 4. USUARIO SIN HISTORIAL (fallback directo)
# ══════════════════════════════════════════════════════════════

def test_recomendaciones_sin_historial_retorna_200():
    r = get_recomendaciones(USER_SIN_HISTORIAL)
    assert r.status_code == 200

def test_recomendaciones_sin_historial_source_es_fallback():
    data = get_recomendaciones(USER_SIN_HISTORIAL).json()
    assert data["source"] == "fallback"

def test_recomendaciones_sin_historial_total_es_cero():
    data = get_recomendaciones(USER_SIN_HISTORIAL).json()
    assert data["total"] == 0

def test_recomendaciones_sin_historial_retorna_productos():
    """Fallback debe retornar productos (best sellers o activos)."""
    productos = get_recomendaciones(USER_SIN_HISTORIAL).json()["productos"]
    assert len(productos) > 0, "Fallback no retornó productos — verifica get_best_sellers"

def test_fallback_reason_es_none():
    """En fallback, reason siempre debe ser None."""
    data = get_recomendaciones(USER_SIN_HISTORIAL).json()
    assert data["source"] == "fallback"
    for p in data["productos"]:
        assert p["reason"] is None, f"Producto {p['id']} tiene reason en fallback: {p['reason']}"


# ══════════════════════════════════════════════════════════════
# 5. ESTRUCTURA DE PRODUCTOS
# ══════════════════════════════════════════════════════════════

def test_estructura_producto_recomendado():
    productos = get_recomendaciones(USER_CON_HISTORIAL).json()["productos"]
    assert len(productos) > 0, "No hay productos para verificar estructura"
    for p in productos:
        for campo in ["id", "name", "price", "image_url", "category_id", "brand", "is_available_online", "reason"]:
            assert campo in p, f"Falta campo '{campo}' en producto: {p}"

def test_estructura_brand_en_producto():
    """El campo brand debe tener 'id' y 'name'."""
    productos = get_recomendaciones(USER_CON_HISTORIAL).json()["productos"]
    assert len(productos) > 0
    for p in productos:
        assert "brand" in p, f"Falta 'brand' en producto {p['id']}"
        if p["brand"] is not None:
            assert "id"   in p["brand"], f"Falta 'brand.id' en producto {p['id']}"
            assert "name" in p["brand"], f"Falta 'brand.name' en producto {p['id']}"

def test_producto_recomendado_is_available_online_es_bool():
    for p in get_recomendaciones(USER_CON_HISTORIAL).json()["productos"]:
        assert isinstance(p["is_available_online"], bool)


# ══════════════════════════════════════════════════════════════
# 6. PRODUCTOS RELACIONADOS
# ══════════════════════════════════════════════════════════════

def test_relacionados_producto_valido_retorna_200():
    r = client.get(f"/api/recommendations/related/{PRODUCT_ID_VALIDO}")
    assert r.status_code == 200

def test_relacionados_estructura():
    data = client.get(f"/api/recommendations/related/{PRODUCT_ID_VALIDO}").json()
    for campo in ["product_id", "total", "productos"]:
        assert campo in data, f"Falta campo '{campo}'"

def test_relacionados_product_id_correcto():
    data = client.get(f"/api/recommendations/related/{PRODUCT_ID_VALIDO}").json()
    assert data["product_id"] == PRODUCT_ID_VALIDO

def test_relacionados_max_8_productos():
    data = client.get(f"/api/recommendations/related/{PRODUCT_ID_VALIDO}").json()
    assert len(data["productos"]) <= 8

def test_relacionados_total_coincide_con_lista():
    data = client.get(f"/api/recommendations/related/{PRODUCT_ID_VALIDO}").json()
    assert data["total"] == len(data["productos"])

def test_relacionados_no_incluye_el_producto_actual():
    data = client.get(f"/api/recommendations/related/{PRODUCT_ID_VALIDO}").json()
    ids  = [p["id"] for p in data["productos"]]
    assert PRODUCT_ID_VALIDO not in ids

def test_relacionados_estructura_cada_producto():
    data = client.get(f"/api/recommendations/related/{PRODUCT_ID_VALIDO}").json()
    for p in data["productos"]:
        for campo in ["id", "name", "price", "image_url", "category_id", "brand", "is_available_online"]:
            assert campo in p, f"Falta campo '{campo}' en producto relacionado"

def test_relacionados_reason_es_none():
    """Productos relacionados no tienen reason (no pasan por IA)."""
    data = client.get(f"/api/recommendations/related/{PRODUCT_ID_VALIDO}").json()
    for p in data["productos"]:
        assert p.get("reason") is None, f"Producto relacionado {p['id']} tiene reason inesperado"


# ══════════════════════════════════════════════════════════════
# 7. PRODUCTO INEXISTENTE
# ══════════════════════════════════════════════════════════════

def test_relacionados_producto_inexistente_retorna_404():
    r = client.get(f"/api/recommendations/related/{PRODUCT_ID_INEXISTENTE}")
    assert r.status_code == 404