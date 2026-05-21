from fastapi import APIRouter, HTTPException, Depends
from fastapi.responses import RedirectResponse
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
import httpx
import os
from config.db import get_session
from config.security import verify_password, hash_password, create_access_token
from models.models import User, UserRole, AuthProvider
from schemas.auth import RegisterSchema

auth = APIRouter(prefix="/auth", tags=["Auth"])

GOOGLE_AUTH_URL     = "https://accounts.google.com/o/oauth2/v2/auth"
GOOGLE_TOKEN_URL    = "https://oauth2.googleapis.com/token"
GOOGLE_USERINFO_URL = "https://www.googleapis.com/oauth2/v3/userinfo"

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
    url = (
        f"{GOOGLE_AUTH_URL}"
        f"?client_id={client_id}"
        f"&redirect_uri={redirect_uri}"
        f"&response_type=code"
        f"&scope=openid email profile"
        f"&access_type=offline"
    )
    return RedirectResponse(url)

# ── GOOGLE CALLBACK ───────────────────────────────────────
@auth.get("/google/callback")
async def google_callback(
    code:    str,
    session: Session = Depends(get_session)
):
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

    # 4. Generar JWT y redirigir con cookie temporal (60s) en vez de URL
    token_jwt    = create_access_token(data={"sub": user.email, "role": user.role.value})
    frontend_url = os.getenv("FRONTEND_URL")

    response = RedirectResponse(url=f"{frontend_url}/auth/google/callback")
    response.set_cookie(
        key      = "auth_token_temp",
        value    = token_jwt,
        max_age  = 60,       # Solo 60 segundos, es el puente hacia el frontend
        secure   = True,     # Solo HTTPS
        samesite = "lax",
        path     = "/"
    )
    return response
