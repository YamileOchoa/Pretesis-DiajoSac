from fastapi import Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from jose import JWTError

from config.security import decode_token
from config.db import get_session
from models.models import User, UserRole

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")

# Cualquier usuario autenticado (admin o client)
async def get_current_user(
    token: str = Depends(oauth2_scheme),
    session: Session = Depends(get_session)
):
    try:
        payload = decode_token(token)
        email: str = payload.get("sub")  # antes era username, ahora es email

        if not email:
            raise HTTPException(status_code=401, detail="Token inválido")

    except JWTError:
        raise HTTPException(status_code=401, detail="Token inválido o expirado")

    user = session.query(User).filter(
        User.email == email,
        User.is_active == True
    ).first()

    if not user:
        raise HTTPException(status_code=401, detail="Usuario no encontrado")

    return user


# Solo admins
async def get_current_admin(
    current_user: User = Depends(get_current_user)
):
    if current_user.role != UserRole.admin:
        raise HTTPException(status_code=403, detail="Sin permisos de administrador")
    return current_user