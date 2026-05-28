from pydantic import BaseModel, field_validator
from typing import Optional
import re
from uuid import UUID
from datetime import datetime


# =====================
# VER PERFIL
# =====================
class ProfileResponse(BaseModel):
    id            : UUID
    first_name    : Optional[str] = None
    last_name     : Optional[str] = None
    email         : str
    phone         : Optional[str] = None
    dni           : Optional[str] = None
    avatar_url    : Optional[str] = None
    auth_provider : str
    email_verified: bool
    created_at    : datetime

    class Config:
        from_attributes = True


# =====================
# EDITAR PERFIL
# =====================
class ProfileUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name : Optional[str] = None
    phone     : Optional[str] = None
    dni       : Optional[str] = None 


# =====================
# CAMBIAR CONTRASEÑA
# =====================
class PasswordChange(BaseModel):
    current_password: str
    new_password    : str

    @field_validator('new_password')
    @classmethod
    def password_segura(cls, v):
        if len(v) < 8:
            raise ValueError('La contraseña debe tener al menos 8 caracteres')
        if not re.search(r'[A-Z]', v):
            raise ValueError('La contraseña debe tener al menos una mayúscula')
        if not re.search(r'[0-9]', v):
            raise ValueError('La contraseña debe tener al menos un número')
        return v


# =====================
# CAMBIAR AVATAR
# =====================
class AvatarUpdate(BaseModel):
    avatar_url: str