from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from config.db import get_session
from config.security import verify_password, create_access_token
from models.models import AdminUser

auth = APIRouter(
    prefix="/auth",
    tags=["Auth"]
)

@auth.post("/login")
async def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    session: Session = Depends(get_session)
):
    # 1. Buscar el admin por username
    admin = session.query(AdminUser).filter(
        AdminUser.username == form_data.username
    ).first()

    # 2. Verificar que exista y que la contraseña sea correcta
    if not admin or not verify_password(form_data.password, admin.hashed_password):
        raise HTTPException(status_code=401, detail="Credenciales incorrectas")

    # 3. Verificar que la cuenta esté activa
    if not admin.is_active:
        raise HTTPException(status_code=403, detail="Cuenta desactivada")

    # 4. Generar y devolver el token
    token = create_access_token(data={"sub": admin.username})

    return {
        "access_token": token,
        "token_type": "bearer"
    }