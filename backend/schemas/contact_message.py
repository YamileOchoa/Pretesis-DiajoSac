from pydantic import BaseModel, EmailStr, field_validator
from datetime import datetime
from typing import Optional
from uuid import UUID
import re

# =====================
# Esquemas para Mensajes de Contacto (ContactMessage)
# =====================

class ContactMessageBase(BaseModel):
    sender_first_name: str
    sender_last_name: str
    sender_email: EmailStr
    sender_phone: str  # Usamos string, ya que la validación es manual
    sender_company: str
    message: str

    @field_validator('sender_phone')
    def validate_phone(cls, v):
        if not re.match(r'^(9\d{8})$|(^\d{1,2}\d{6,7})$', v):
            raise ValueError('El número de teléfono debe tener entre 7 y 9 dígitos.')
        return v

class ContactMessageCreate(ContactMessageBase):
    pass

class ContactMessage(ContactMessageBase):
    id: int
    created_at: datetime
    is_responded: bool = False
    
    # Solo se llenan en el admin cuando el mensaje vino del formulario de cotización
    quote_id: Optional[UUID] = None
    quote_status: Optional[str] = None

    class Config:
        from_attributes = True  
