from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from config.db import get_session
from config.dependencies import get_current_user
from config.security import verify_password, hash_password
from models.models import User, AuthProvider
from schemas.profile import ProfileResponse, ProfileUpdate, PasswordChange, AvatarUpdate

profile_router = APIRouter(prefix="/profile", tags=["Profile"])

#  GET /api/profile — Ver perfil
@profile_router.get("", response_model=ProfileResponse, summary="Ver perfil del cliente")
def get_profile(
    session: Session = Depends(get_session),
    user   : User    = Depends(get_current_user),
):
    return user

#  PATCH /api/profile — Editar nombre, apellido y teléfono
@profile_router.patch("", response_model=ProfileResponse, summary="Editar perfil")
def update_profile(
    body   : ProfileUpdate,
    session: Session = Depends(get_session),
    user   : User    = Depends(get_current_user),
):
    if body.first_name is not None:
        user.first_name = body.first_name
    if body.last_name is not None:
        user.last_name = body.last_name
    if body.phone is not None:
        user.phone = body.phone
    if body.dni is not None:          
        user.dni = body.dni 

    session.commit()
    session.refresh(user)
    return user

#  PATCH /api/profile/password — Cambiar contraseña
@profile_router.patch("/password", summary="Cambiar contraseña")
def change_password(
    body   : PasswordChange,
    session: Session = Depends(get_session),
    user   : User    = Depends(get_current_user),
):
    if user.auth_provider == AuthProvider.google:
        raise HTTPException(
            status_code=400,
            detail="Tu cuenta está vinculada con Google. No puedes cambiar la contraseña desde aquí."
        )

    if not verify_password(body.current_password, user.hashed_password):
        raise HTTPException(status_code=400, detail="La contraseña actual es incorrecta")

    user.hashed_password = hash_password(body.new_password)
    session.commit()

    return {"message": "Contraseña actualizada correctamente"}


#  PATCH /api/profile/avatar — Cambiar avatar por URL
@profile_router.patch("/avatar", response_model=ProfileResponse, summary="Actualizar avatar")
def update_avatar(
    body   : AvatarUpdate,
    session: Session = Depends(get_session),
    user   : User    = Depends(get_current_user),
):
    user.avatar_url = body.avatar_url
    session.commit()
    session.refresh(user)
    return user