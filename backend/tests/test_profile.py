from fastapi.testclient import TestClient
from main import app

client = TestClient(app)


# ── HELPERS ───────────────────────────────────────────────
def get_token():
    response = client.post("/api/auth/login", data={
        "username": "test@prueba.com",
        "password": "Test1234!"
    })
    return response.json()["access_token"]

def auth_headers():
    return {"Authorization": f"Bearer {get_token()}"}


# ── TESTS SIN TOKEN ───────────────────────────────────────
def test_get_profile_sin_token():
    response = client.get("/api/profile")
    assert response.status_code == 401

def test_update_profile_sin_token():
    response = client.patch("/api/profile", json={"first_name": "Test"})
    assert response.status_code == 401

def test_change_password_sin_token():
    response = client.patch("/api/profile/password", json={
        "current_password": "Test1234!",
        "new_password":     "NuevoPass123!"
    })
    assert response.status_code == 401

def test_update_avatar_sin_token():
    response = client.patch("/api/profile/avatar", json={
        "avatar_url": "https://ejemplo.com/foto.jpg"
    })
    assert response.status_code == 401


# ── TESTS CON TOKEN ───────────────────────────────────────
def test_get_profile():
    response = client.get("/api/profile", headers=auth_headers())
    assert response.status_code == 200
    data = response.json()
    assert "email" in data
    assert "first_name" in data
    assert "auth_provider" in data
    assert "dni" in data 

def test_update_profile():
    response = client.patch("/api/profile", headers=auth_headers(), json={
        "first_name": "NuevoNombre",
        "last_name":  "NuevoApellido",
        "phone":      "999888777",
        "dni":        "12345678"
    })
    assert response.status_code == 200
    data = response.json()
    assert data["first_name"] == "NuevoNombre"
    assert data["last_name"]  == "NuevoApellido"
    assert data["phone"]      == "999888777"
    assert data["dni"]        == "12345678"

def test_update_profile_parcial():
    response = client.patch("/api/profile", headers=auth_headers(), json={
        "phone": "111222333"
    })
    assert response.status_code == 200
    assert response.json()["phone"] == "111222333"

def test_update_profile_parcial():
    response = client.patch("/api/profile", headers=auth_headers(), json={
        "dni": "87654321"  
    })
    assert response.status_code == 200
    assert response.json()["dni"] == "87654321"

def test_update_avatar():
    response = client.patch("/api/profile/avatar", headers=auth_headers(), json={
        "avatar_url": "https://ejemplo.com/foto.jpg"
    })
    assert response.status_code == 200
    assert response.json()["avatar_url"] == "https://ejemplo.com/foto.jpg"

def test_update_avatar_url_vacia():
    response = client.patch("/api/profile/avatar", headers=auth_headers(), json={
        "avatar_url": ""
    })
    assert response.status_code == 200


# ── TESTS CAMBIO DE CONTRASEÑA ────────────────────────────
def test_change_password_actual_incorrecta():
    response = client.patch("/api/profile/password", headers=auth_headers(), json={
        "current_password": "ContraseñaMAL123!",
        "new_password":     "NuevoPass123!"
    })
    assert response.status_code == 400

def test_change_password_sin_mayuscula():
    response = client.patch("/api/profile/password", headers=auth_headers(), json={
        "current_password": "Test1234!",
        "new_password":     "sinmayuscula1"
    })
    assert response.status_code == 422

def test_change_password_sin_numero():
    response = client.patch("/api/profile/password", headers=auth_headers(), json={
        "current_password": "Test1234!",
        "new_password":     "SinNumeroAqui"
    })
    assert response.status_code == 422

def test_change_password_muy_corta():
    response = client.patch("/api/profile/password", headers=auth_headers(), json={
        "current_password": "Test1234!",
        "new_password":     "Abc1"
    })
    assert response.status_code == 422

def test_change_password_exitoso():
    # Cambia la contraseña
    response = client.patch("/api/profile/password", headers=auth_headers(), json={
        "current_password": "Test1234!",
        "new_password":     "NuevoPass123!"
    })
    assert response.status_code == 200
    assert response.json()["message"] == "Contraseña actualizada correctamente"

    # Verifica que el login funciona con la nueva contraseña
    login = client.post("/api/auth/login", data={
        "username": "test@prueba.com",
        "password": "NuevoPass123!"
    })
    assert login.status_code == 200

    # Vuelve a dejar la contraseña original para no romper otros tests
    client.patch("/api/profile/password",
        headers={"Authorization": f"Bearer {login.json()['access_token']}"},
        json={
            "current_password": "NuevoPass123!",
            "new_password":     "Test1234!"
        }
    )