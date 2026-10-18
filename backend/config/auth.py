from fastapi import Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from jose import JWTError
from config.db import get_session
from config.security import decode_token
from models.models import User, UserRole

oauth2_scheme          = OAuth2PasswordBearer(tokenUrl="/api/auth/login")
oauth2_scheme_optional = OAuth2PasswordBearer(tokenUrl="/api/auth/login", auto_error=False)


def get_current_user(
    token  : str     = Depends(oauth2_scheme),
    session: Session = Depends(get_session)
):
    try:
        payload = decode_token(token)
        email   = payload.get("sub")
        if not email:
            raise HTTPException(status_code=401, detail="Token inválido")
    except JWTError:
        raise HTTPException(status_code=401, detail="Token inválido o expirado")

    user = session.query(User).filter(User.email == email).first()
    if not user:
        raise HTTPException(status_code=401, detail="Usuario no encontrado")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Cuenta desactivada")

    return user


def get_current_admin(
    current_user: User = Depends(get_current_user)
):
    if current_user.role != UserRole.admin or not current_user.is_active:
        raise HTTPException(status_code=403, detail="Sin permisos de administrador")
    return current_user


def get_current_user_optional(
    token  : str     = Depends(oauth2_scheme_optional),
    session: Session = Depends(get_session)
):
    if not token:
        return None
    try:
        payload = decode_token(token)
        email   = payload.get("sub")
        if not email:
            return None
        user = session.query(User).filter(User.email == email).first()
        if not user or not user.is_active:
            return None
        return user
    except JWTError:
        return None