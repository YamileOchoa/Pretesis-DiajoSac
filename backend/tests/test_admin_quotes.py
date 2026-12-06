import os
from decimal import Decimal
from uuid import uuid4

import pytest
from dotenv import load_dotenv
from fastapi.testclient import TestClient
from main import app

load_dotenv()
client = TestClient(app)

# ── CONFIG (desde el .env) ────────────────────────────────
ADMIN_EMAIL     = os.getenv("TEST_ADMIN_EMAIL")
ADMIN_PASSWORD  = os.getenv("TEST_ADMIN_PASSWORD")
CLIENT_EMAIL    = os.getenv("TEST_CLIENT_EMAIL")
CLIENT_PASSWORD = os.getenv("TEST_CLIENT_PASSWORD")
QUOTE_ID        = os.getenv("TEST_QUOTE_ID", "")      

BASE = "/api/admin/quotes"
_cache = {}


# ── HELPERS ───────────────────────────────────────────────
def login(email, password):
    if not email or not password:
        pytest.skip("Faltan credenciales TEST_* en el .env")
    if email not in _cache:
        response = client.post("/api/auth/login", data={
            "username": email,
            "password": password
        })
        assert response.status_code == 200, f"Login falló para {email}: {response.text}"
        _cache[email] = response.json()["access_token"]
    return _cache[email]

def auth_headers():
    return {"Authorization": f"Bearer {login(ADMIN_EMAIL, ADMIN_PASSWORD)}"}

def client_headers():
    return {"Authorization": f"Bearer {login(CLIENT_EMAIL, CLIENT_PASSWORD)}"}

def get_quote_id():
    """Id de la cotización de prueba (QUOTE_ID o la primera pendiente/en_proceso)."""
    if QUOTE_ID:
        return QUOTE_ID
    if "quote_id" not in _cache:
        for estado in ("pendiente", "en_proceso"):
            response = client.get(BASE, params={"status": estado, "page_size": 1},
                                  headers=auth_headers())
            assert response.status_code == 200
            if response.json()["items"]:
                _cache["quote_id"] = response.json()["items"][0]["id"]
                break
        else:
            pytest.skip("No hay cotizaciones pendientes/en_proceso para probar")
    return _cache["quote_id"]

def url(path=""):
    return f"{BASE}/{get_quote_id()}{path}"

def get_detail():
    response = client.get(url(), headers=auth_headers())
    assert response.status_code == 200
    return response.json()


# ── TESTS SIN TOKEN ───────────────────────────────────────
def test_listar_cotizaciones_sin_token():
    response = client.get(BASE)
    assert response.status_code == 401

def test_crear_pdf_sin_token():
    response = client.post(f"{BASE}/{uuid4()}/pdf")
    assert response.status_code == 401

def test_enviar_sin_token():
    response = client.post(f"{BASE}/{uuid4()}/send")
    assert response.status_code == 401


# ── TESTS CON TOKEN DE CLIENTE (no admin) ─────────────────
def test_listar_cotizaciones_como_cliente():
    response = client.get(BASE, headers=client_headers())
    assert response.status_code in (401, 403)

def test_crear_pdf_como_cliente():
    response = client.post(f"{BASE}/{uuid4()}/pdf", headers=client_headers())
    assert response.status_code in (401, 403)

def test_enviar_como_cliente():
    response = client.post(f"{BASE}/{uuid4()}/send", headers=client_headers())
    assert response.status_code in (401, 403)


# ── TESTS DE LECTURA ──────────────────────────────────────
def test_listar_cotizaciones():
    response = client.get(BASE, headers=auth_headers())
    assert response.status_code == 200
    data = response.json()
    assert "items" in data and "total" in data and "pages" in data

def test_listar_estado_invalido():
    response = client.get(BASE, params={"status": "inventado"}, headers=auth_headers())
    assert response.status_code == 400

def test_detalle_cotizacion_inexistente():
    response = client.get(f"{BASE}/{uuid4()}", headers=auth_headers())
    assert response.status_code == 404

def test_detalle_cotizacion():
    detail = get_detail()
    assert detail["id"] == get_quote_id()
    assert "items" in detail and "contact" in detail and "has_pdf" in detail


# ── TESTS DEL BORRADOR ────────────────────────────────────
def test_descargar_pdf_antes_de_generarlo():
    # Solo aplica si la cotización todavía no tiene PDF
    if get_detail()["has_pdf"]:
        pytest.skip("La cotización ya tiene PDF")
    response = client.get(url("/pdf"), headers=auth_headers())
    assert response.status_code == 404

def test_crear_pdf_sin_items_o_sin_precio_no_se_genera():
    # Una cotización sin ítems (aún sin borrador) no puede generar PDF
    detail = get_detail()
    if detail["items"]:
        pytest.skip("La cotización ya tiene ítems")
    response = client.post(url("/pdf"), headers=auth_headers())
    assert response.status_code == 400

def test_generar_borrador():
    # Con ítems del cliente los precia desde el catálogo; sin ítems usa Gemini
    response = client.post(url("/generate"), headers=auth_headers())
    assert response.status_code == 200, response.text
    data = response.json()
    assert data["status"] == "en_proceso"
    assert data["source"] in ("client_items", "ai_extraction")
    assert "items" in data

def test_editar_borrador():
    detail = get_detail()
    if not detail["items"]:
        pytest.skip("El borrador no tiene ítems (la IA no identificó productos)")
    # unit_price se envía CON IGV; si algún producto no tenía precio, le ponemos uno
    items = [{
        "product_id": it["product_id"],
        "quantity":   it["quantity"],
        "unit_price": it["unit_price"] or "10.00",
    } for it in detail["items"]]

    response = client.put(url(), json={
        "items": items,
        "admin_notes": "Entrega en 48 horas. Prueba automática."
    }, headers=auth_headers())

    assert response.status_code == 200, response.text
    assert response.json()["total_estimated"] is not None
    assert response.json()["admin_notes"] == "Entrega en 48 horas. Prueba automática."

def test_editar_borrador_sin_items():
    response = client.put(url(), json={"items": []}, headers=auth_headers())
    assert response.status_code == 422

def test_editar_borrador_producto_inexistente():
    response = client.put(url(), json={
        "items": [{"product_id": 99999999, "quantity": 1}]
    }, headers=auth_headers())
    assert response.status_code == 400

def test_totales_con_igv_incluido():
    detail = get_detail()
    if not detail["items"] or detail["total"] is None:
        pytest.skip("Sin ítems con precio")
    total    = Decimal(str(detail["total"]))
    subtotal = Decimal(str(detail["subtotal"]))
    igv      = Decimal(str(detail["igv"]))
    suma     = sum(Decimal(str(it["subtotal"])) for it in detail["items"])

    assert total == suma                     # total = Σ precio_con_igv × cantidad
    assert subtotal + igv == total           # el desglose cuadra al céntimo
    assert subtotal == (total / Decimal("1.18")).quantize(Decimal("0.01"))


# ── TESTS DEL PDF ─────────────────────────────────────────
def test_crear_pdf():
    detail = get_detail()
    if not detail["items"]:
        pytest.skip("El borrador no tiene ítems")
    response = client.post(url("/pdf"), headers=auth_headers())
    assert response.status_code == 200, response.text
    assert response.json()["has_pdf"] is True
    assert get_detail()["has_pdf"] is True

def test_descargar_pdf():
    if not get_detail()["has_pdf"]:
        pytest.skip("La cotización no tiene PDF")
    response = client.get(url("/pdf"), headers=auth_headers())
    assert response.status_code == 200
    assert response.headers["content-type"].startswith("application/pdf")
    assert "inline" in response.headers["content-disposition"]
    assert response.content[:5] == b"%PDF-"
    assert len(response.content) > 1000

    # Para revisar el diseño a ojo, descomenta estas líneas:
    # with open("cotizacion_prueba.pdf", "wb") as f:
    #     f.write(response.content)

def test_descargar_pdf_sin_token():
    response = client.get(url("/pdf"))
    assert response.status_code == 401

def test_editar_invalida_el_pdf():
    detail = get_detail()
    if not detail["has_pdf"] or not detail["items"]:
        pytest.skip("La cotización no tiene PDF")
    items = [{"product_id": it["product_id"], "quantity": it["quantity"],
              "unit_price": it["unit_price"]} for it in detail["items"]]

    response = client.put(url(), json={"items": items}, headers=auth_headers())
    assert response.status_code == 200

    assert get_detail()["has_pdf"] is False                              # PDF invalidado
    assert client.get(url("/pdf"), headers=auth_headers()).status_code == 404

    # Se vuelve a generar para poder probar el envío
    assert client.post(url("/pdf"), headers=auth_headers()).status_code == 200
    assert get_detail()["has_pdf"] is True

def test_enviar_sin_pdf():
    # Si no hay PDF vigente no debe enviar
    if get_detail()["has_pdf"]:
        pytest.skip("La cotización ya tiene PDF")
    response = client.post(url("/send"), headers=auth_headers())
    assert response.status_code == 400


# ── TEST DE ENVÍO (correo REAL, desactivado por defecto) ──
@pytest.mark.skipif(os.getenv("RUN_SEND_TEST") != "1",
                    reason="Envía un correo REAL. Ejecuta con RUN_SEND_TEST=1")
def test_enviar_cotizacion():
    assert get_detail()["has_pdf"] is True, "Genera el PDF antes (test_crear_pdf)"

    response = client.post(url("/send"), headers=auth_headers())
    assert response.status_code == 200, response.text
    data = response.json()
    assert data["status"] == "enviada"
    assert data["sent_at"]
    assert get_detail()["sent_at"]

    # Ya enviada: no se puede reenviar, editar ni regenerar el PDF
    assert client.post(url("/send"), headers=auth_headers()).status_code == 409
    assert client.post(url("/pdf"), headers=auth_headers()).status_code == 409
    assert client.put(url(), json={
        "items": [{"product_id": 1, "quantity": 1}]
    }, headers=auth_headers()).status_code == 409

    # El admin la marca como aceptada
    response = client.patch(url("/status"), json={"status": "aceptada"}, headers=auth_headers())
    assert response.status_code == 200
    assert response.json()["status"] == "aceptada"

    # Ya cerrada: no se puede cambiar de nuevo
    response = client.patch(url("/status"), json={"status": "rechazada"}, headers=auth_headers())
    assert response.status_code == 409

def test_marcar_aceptada_si_no_fue_enviada():
    detail = get_detail()
    if detail["status"] == "enviada" or detail["status"] in ("aceptada", "rechazada"):
        pytest.skip("La cotización ya fue enviada")
    response = client.patch(url("/status"), json={"status": "aceptada"}, headers=auth_headers())
    assert response.status_code == 409