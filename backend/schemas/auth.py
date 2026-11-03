from pydantic import BaseModel, EmailStr, field_validator
import re

class RegisterSchema(BaseModel):
    first_name: str
    last_name:  str
    email:      EmailStr
    password:   str

    @field_validator('first_name', 'last_name')
    @classmethod
    def no_vacio(cls, v, info):
        if not v or not v.strip():
            raise ValueError(f'{info.field_name} no puede estar vacío')
        return v.strip()

    @field_validator('password')
    @classmethod
    def password_segura(cls, v):
        if len(v) < 8:
            raise ValueError('La contraseña debe tener al menos 8 caracteres')
        if not re.search(r'[A-Z]', v):
            raise ValueError('La contraseña debe tener al menos una mayúscula')
        if not re.search(r'[0-9]', v):
            raise ValueError('La contraseña debe tener al menos un número')
        return v


class LoginResponseSchema(BaseModel):
    access_token: str
    token_type:   str
    role:         str


class GoogleExchangeSchema(BaseModel):
    code: str