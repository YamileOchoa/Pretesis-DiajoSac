from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from datetime import datetime, timedelta, timezone
import secrets
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import os

from config.db import get_session
from config.security import hash_password
from models.models import User, PasswordResetToken
from schemas.password_reset import ForgotPasswordSchema, ResetPasswordSchema

password_reset = APIRouter(prefix="/auth", tags=["Password Reset"])

def send_reset_email(email: str, token: str, nombre: str):
    frontend_url = os.getenv("FRONTEND_URL")
    reset_link   = f"{frontend_url}/reset-password?token={token}"
    smtp_host    = os.getenv("SMTP_HOST")
    smtp_port    = int(os.getenv("SMTP_PORT", 587))
    smtp_user    = os.getenv("SMTP_USER")
    smtp_pass    = os.getenv("SMTP_PASSWORD")

    # Leer template
    base_dir      = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    template_path = os.path.join(base_dir, "templates", "password_reset.html")
    with open(template_path, "r", encoding="utf-8") as f:
        html = f.read()

    html = html.replace("$nombre",     nombre)
    html = html.replace("$reset_link", reset_link)

    msg = MIMEMultipart("alternative")
    msg["Subject"] = "Recuperación de contraseña - DIAJO SAC"
    msg["From"]    = smtp_user
    msg["To"]      = email

    msg.attach(MIMEText(html, "html"))

    with smtplib.SMTP(smtp_host, smtp_port) as server:
        server.starttls()
        server.login(smtp_user, smtp_pass)
        server.sendmail(smtp_user, email, msg.as_string())

# ── FORGOT PASSWORD ───────────────────────────────────────
@password_reset.post("/forgot-password")
async def forgot_password(
    body:    ForgotPasswordSchema,
    session: Session = Depends(get_session)
):
    user = session.query(User).filter(User.email == body.email).first()

    # Siempre respondemos lo mismo para no revelar si el email existe
    if not user or user.auth_provider.value != "local":
        return {"message": "Si el correo está registrado, recibirás un enlace en tu bandeja de entrada"}

    # Invalidar tokens anteriores
    session.query(PasswordResetToken).filter(
        PasswordResetToken.user_id == user.id,
        PasswordResetToken.used == False
    ).update({"used": True})
    session.commit()

    # Generar token único
    token      = secrets.token_urlsafe(32)
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=30)

    reset_token = PasswordResetToken(
        user_id    = user.id,
        token      = token,
        expires_at = expires_at
    )
    session.add(reset_token)
    session.commit()

    # Enviar correo
    try:
        send_reset_email(user.email, token, user.first_name)
    except Exception as e:
        raise HTTPException(status_code=500, detail="Error al enviar el correo")

    return {"message": "Si el correo está registrado, recibirás un enlace en tu bandeja de entrada"}


# ── RESET PASSWORD ────────────────────────────────────────
@password_reset.post("/reset-password")
async def reset_password(
    body:    ResetPasswordSchema,
    session: Session = Depends(get_session)
):
    reset_token = session.query(PasswordResetToken).filter(
        PasswordResetToken.token == body.token,
        PasswordResetToken.used  == False
    ).first()

    if not reset_token:
        raise HTTPException(status_code=400, detail="Token inválido o ya utilizado")

    if reset_token.expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="El enlace ha expirado, solicita uno nuevo")

    # Actualizar contraseña
    user = reset_token.user
    user.hashed_password = hash_password(body.new_password)

    # Marcar token como usado
    reset_token.used = True

    session.commit()

    return {"message": "Contraseña actualizada correctamente"}