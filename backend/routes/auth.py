from fastapi import APIRouter, HTTPException, Depends, Request
from fastapi.responses import RedirectResponse
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
import httpx
import os
import secrets
import time
from config.db import get_session
from config.security import verify_password, hash_password, create_access_token
from models.models import User, UserRole, AuthProvider
from schemas.auth import RegisterSchema, GoogleExchangeSchema

auth = APIRouter(prefix="/auth", tags=["Auth"])

GOOGLE_AUTH_URL     = "https://accounts.google.com/o/oauth2/v2/auth"
GOOGLE_TOKEN_URL    = "https://oauth2.googleapis.com/token"
GOOGLE_USERINFO_URL = "https://www.googleapis.com/oauth2/v3/userinfo"

# En local con http puedes poner COOKIE_SECURE=false en tu .env
COOKIE_SECURE = os.getenv("COOKIE_SECURE", "true").lower() == "true"

# Códigos temporales de un solo uso para el login con Google (en memoria)
GOOGLE_CODES: dict[str, dict] = {}
CODE_TTL = 60  # segundos


def _cleanup_codes():
    now = time.time()
    for k in [k for k, v in GOOGLE_CODES.items() if v["expires"] < now]:
        GOOGLE_CODES.pop(k, None)


# ── LOGIN ─────────────────────────────────────────────────
@auth.post("/login")
async def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    session:   Session = Depends(get_session)
):
    user = session.query(User).filter(
        User.email == form_data.username
    ).first()

    if not user or not user.hashed_password:
        raise HTTPException(status_code=401, detail="Credenciales incorrectas")
    if not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Credenciales incorrectas")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Cuenta desactivada")

    token = create_access_token(data={"sub": user.email, "role": user.role.value})
    return {
        "access_token": token,
        "token_type":   "bearer",
        "role":         user.role
    }


# ── REGISTER ──────────────────────────────────────────────
@auth.post("/register", status_code=201)
async def register(
    body:    RegisterSchema,
    session: Session = Depends(get_session)
):
    existing = session.query(User).filter(User.email == body.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="El email ya está registrado")

    new_user = User(
        first_name      = body.first_name,
        last_name       = body.last_name,
        email           = body.email,
        hashed_password = hash_password(body.password),
        role            = UserRole.client,
        auth_provider   = AuthProvider.local,
        is_active       = True,
        email_verified  = False
    )
    session.add(new_user)
    session.commit()
    session.refresh(new_user)

    token = create_access_token(data={"sub": new_user.email, "role": new_user.role.value})
    return {
        "access_token": token,
        "token_type":   "bearer",
        "role":         new_user.role
    }


# ── GOOGLE LOGIN ──────────────────────────────────────────
@auth.get("/google")
async def google_login():
    client_id    = os.getenv("GOOGLE_CLIENT_ID")
    redirect_uri = os.getenv("GOOGLE_REDIRECT_URI")
    state        = secrets.token_urlsafe(32)

    url = (
        f"{GOOGLE_AUTH_URL}"
        f"?client_id={client_id}"
        f"&redirect_uri={redirect_uri}"
        f"&response_type=code"
        f"&scope=openid email profile"
        f"&access_type=offline"
        f"&state={state}"
    )
    response = RedirectResponse(url)
    response.set_cookie(
        key      = "oauth_state",
        value    = state,
        max_age  = 300,          # 5 minutos para completar el login en Google
        httponly = True,
        secure   = COOKIE_SECURE,
        samesite = "lax",
        path     = "/"
    )
    return response


# ── GOOGLE CALLBACK ───────────────────────────────────────
@auth.get("/google/callback")
async def google_callback(
    request: Request,
    code:    str,
    state:   str,
    session: Session = Depends(get_session)
):
    # 0. Validar state (anti login-CSRF)
    cookie_state = request.cookies.get("oauth_state")
    if not cookie_state or not secrets.compare_digest(cookie_state, state):
        raise HTTPException(status_code=400, detail="Estado OAuth inválido")

    client_id     = os.getenv("GOOGLE_CLIENT_ID")
    client_secret = os.getenv("GOOGLE_CLIENT_SECRET")
    redirect_uri  = os.getenv("GOOGLE_REDIRECT_URI")

    # 1. Intercambiar code por token
    async with httpx.AsyncClient() as client:
        token_response = await client.post(GOOGLE_TOKEN_URL, data={
            "code":          code,
            "client_id":     client_id,
            "client_secret": client_secret,
            "redirect_uri":  redirect_uri,
            "grant_type":    "authorization_code"
        })
        token_data = token_response.json()

    if "error" in token_data:
        raise HTTPException(status_code=400, detail="Error al obtener token de Google")

    # 2. Obtener info del usuario
    async with httpx.AsyncClient() as client:
        userinfo_response = await client.get(
            GOOGLE_USERINFO_URL,
            headers={"Authorization": f"Bearer {token_data['access_token']}"}
        )
        user_info = userinfo_response.json()

    email      = user_info.get("email")
    google_id  = user_info.get("sub")
    first_name = user_info.get("given_name") or user_info.get("name", "Usuario")
    last_name  = user_info.get("family_name")
    avatar     = user_info.get("picture")

    if not email:
        raise HTTPException(status_code=400, detail="No se pudo obtener el email de Google")
    if not user_info.get("email_verified"):
        raise HTTPException(status_code=400, detail="El email de Google no está verificado")

    # 3. Buscar o crear usuario
    user = session.query(User).filter(User.email == email).first()
    if not user:
        user = User(
            first_name     = first_name,
            last_name      = last_name,
            email          = email,
            google_id      = google_id,
            avatar_url     = avatar,
            role           = UserRole.client,
            auth_provider  = AuthProvider.google,
            is_active      = True,
            email_verified = True
        )
        session.add(user)
        session.commit()
        session.refresh(user)
    elif not user.google_id:
        user.google_id      = google_id
        user.avatar_url     = avatar
        user.email_verified = True
        session.commit()

    if not user.is_active:
        raise HTTPException(status_code=403, detail="Cuenta desactivada")

    # 4. Generar código de un solo uso y redirigir al frontend
    _cleanup_codes()
    one_time_code = secrets.token_urlsafe(32)
    GOOGLE_CODES[one_time_code] = {
        "email":   user.email,
        "role":    user.role.value,
        "expires": time.time() + CODE_TTL,
    }

    frontend_url = os.getenv("FRONTEND_URL")
    response = RedirectResponse(
        url=f"{frontend_url}/auth/google/callback?code={one_time_code}"
    )
    response.delete_cookie("oauth_state", path="/")
    return response


# ── GOOGLE EXCHANGE ───────────────────────────────────────
@auth.post("/google/exchange")
async def google_exchange(body: GoogleExchangeSchema):
    data = GOOGLE_CODES.pop(body.code, None)  # pop = de un solo uso
    if not data or data["expires"] < time.time():
        raise HTTPException(status_code=400, detail="Código inválido o expirado")

    token = create_access_token(data={"sub": data["email"], "role": data["role"]})
    return {
        "access_token": token,
        "token_type":   "bearer",
        "role":         data["role"],
    }