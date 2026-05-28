import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import pytest
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

# ── Config (mismas vars que tus otros tests) ──────────────────
CLIENT_EMAIL    = os.getenv("TEST_CLIENT_EMAIL")
CLIENT_PASSWORD = os.getenv("TEST_CLIENT_PASSWORD")
ADMIN_EMAIL     = os.getenv("TEST_ADMIN_EMAIL")
ADMIN_PASSWORD  = os.getenv("TEST_ADMIN_PASSWORD")


# ── Helpers (igual que los tuyos) ─────────────────────────────
def get_token(email: str, password: str):
    r = client.post("/api/auth/login", data={"username": email, "password": password})
    assert r.status_code == 200, f"Login falló: {r.text}"
    return r.json()["access_token"]

def auth_headers():
    return {"Authorization": f"Bearer {get_token(CLIENT_EMAIL, CLIENT_PASSWORD)}"}

def admin_headers():
    return {"Authorization": f"Bearer {get_token(ADMIN_EMAIL, ADMIN_PASSWORD)}"}

def get_order_id_existente():
    """Obtiene el primer order_id del historial del cliente."""
    r = client.get("/api/orders", headers=auth_headers())
    assert r.status_code == 200, f"No se pudo obtener órdenes: {r.text}"
    results = r.json().get("results", [])
    if not results:
        pytest.skip("El cliente no tiene órdenes — crea una primero")
    return str(results[0]["id"])


# ── SIN TOKEN ─────────────────────────────────────────────────
def test_comprobante_sin_token():
    """Debe rechazar sin autenticación."""
    r = client.get("/api/orders/00000000-0000-0000-0000-000000000000/comprobante")
    assert r.status_code == 401


# ── ORDER ID INVÁLIDO ─────────────────────────────────────────
def test_comprobante_order_inexistente():
    """UUID válido pero que no existe en la DB → 404."""
    r = client.get(
        "/api/orders/00000000-0000-0000-0000-000000000000/comprobante",
        headers=auth_headers(),
    )
    assert r.status_code == 404


# ── ORDER DE OTRO USUARIO ─────────────────────────────────────
def test_comprobante_order_de_otro_usuario():
    """El admin intenta bajar el comprobante de un cliente → 403."""
    order_id = get_order_id_existente()
    r = client.get(f"/api/orders/{order_id}/comprobante", headers=admin_headers())
    # El admin no es el dueño de la orden del cliente → 403
    assert r.status_code == 403


# ── HAPPY PATH ────────────────────────────────────────────────
def test_comprobante_descarga_correctamente():
    """Debe devolver un PDF válido con los headers correctos."""
    order_id = get_order_id_existente()
    r = client.get(f"/api/orders/{order_id}/comprobante", headers=auth_headers())

    assert r.status_code == 200, f"Falló: {r.text}"

    # Verifica que sea un PDF real (magic bytes %PDF)
    assert r.content[:4] == b"%PDF", "La respuesta no es un PDF válido"

    # Verifica Content-Type
    assert "application/pdf" in r.headers["content-type"]

    # Verifica que el nombre del archivo esté en el header
    disposition = r.headers.get("content-disposition", "")
    assert "comprobante-" in disposition
    assert ".pdf" in disposition

    print(f"\n[OK] PDF generado — {len(r.content):,} bytes")
    print(f"[OK] Content-Disposition: {disposition}")


def test_comprobante_tiene_contenido():
    """El PDF no debe estar vacío (mínimo 1 KB)."""
    order_id = get_order_id_existente()
    r = client.get(f"/api/orders/{order_id}/comprobante", headers=auth_headers())

    assert r.status_code == 200
    assert len(r.content) > 1_000, f"PDF sospechosamente pequeño: {len(r.content)} bytes"