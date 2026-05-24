from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

# ── HELPERS ───────────────────────────────────────────────
def get_token():
    response = client.post("/api/auth/login", data={
        "username": "yamile.ochoa@tecsup.edu.pe",
        "password": "NuevaPass123!"
    })
    return response.json()["access_token"]

def auth_headers():
    return {"Authorization": f"Bearer {get_token()}"}

# ── TESTS SIN TOKEN ───────────────────────────────────────
def test_get_cart_sin_token():
    response = client.get("/api/cart/")
    assert response.status_code == 401

def test_agregar_item_sin_token():
    response = client.post("/api/cart/items", json={
        "product_id": 1,
        "quantity":   1
    })
    assert response.status_code == 401

# ── TESTS CON TOKEN ───────────────────────────────────────
def test_get_cart():
    response = client.get("/api/cart/", headers=auth_headers())
    assert response.status_code == 200
    assert "items" in response.json()

def test_agregar_item():
    response = client.post("/api/cart/items", json={
        "product_id": 1,
        "quantity":   2
    }, headers=auth_headers())
    assert response.status_code == 201
    assert response.json()["message"] == "Producto agregado al carrito"

def test_agregar_item_stock_insuficiente():
    response = client.post("/api/cart/items", json={
        "product_id": 1,
        "quantity":   9999
    }, headers=auth_headers())
    assert response.status_code == 400

def test_agregar_item_producto_inexistente():
    response = client.post("/api/cart/items", json={
        "product_id": 99999,
        "quantity":   1
    }, headers=auth_headers())
    assert response.status_code == 404

def test_actualizar_cantidad():
    # Primero obtenemos el carrito para sacar el item_id
    cart = client.get("/api/cart/", headers=auth_headers()).json()
    if cart["items"]:
        item_id = cart["items"][0]["id"]
        response = client.put(f"/api/cart/items/{item_id}", json={
            "quantity": 3
        }, headers=auth_headers())
        assert response.status_code == 200
        assert response.json()["message"] == "Cantidad actualizada"

def test_eliminar_item():
    cart = client.get("/api/cart/", headers=auth_headers()).json()
    if cart["items"]:
        item_id = cart["items"][0]["id"]
        response = client.delete(f"/api/cart/items/{item_id}", headers=auth_headers())
        assert response.status_code == 200
        assert response.json()["message"] == "Item eliminado del carrito"

def test_vaciar_carrito():
    response = client.delete("/api/cart/", headers=auth_headers())
    assert response.status_code == 200
    assert response.json()["message"] == "Carrito vaciado"