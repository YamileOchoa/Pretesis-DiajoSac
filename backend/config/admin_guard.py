from fastapi import Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from jose import JWTError

from config.security import decode_token
from config.db import get_session
from models.models import AdminUser

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")

async def get_current_admin(
    token: str = Depends(oauth2_scheme),
    session: Session = Depends(get_session)
):
    try:
        payload = decode_token(token)
        username: str = payload.get("sub")

        if not username:
            raise HTTPException(status_code=401, detail="Token inválido")

    except JWTError:
        raise HTTPException(status_code=401, detail="Token inválido o expirado")

    admin = session.query(AdminUser).filter(
        AdminUser.username == username,
        AdminUser.is_active == 1
    ).first()

    if not admin:
        raise HTTPException(status_code=403, detail="Sin permisos de administrador")

    return admin