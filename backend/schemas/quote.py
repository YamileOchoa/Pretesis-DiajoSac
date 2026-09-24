from typing import List, Optional
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field, field_validator, model_validator


class QuoteItemIn(BaseModel):
    product_id: int = Field(..., gt=0)
    quantity:   int = Field(..., ge=1, le=100000)


class QuoteRequestIn(BaseModel):
    sender_first_name: str      = Field(..., min_length=1, max_length=255)
    sender_last_name:  str      = Field(..., min_length=1, max_length=255)
    sender_email:      EmailStr
    sender_phone:      str      = Field(..., min_length=6, max_length=15)
    sender_company:    str      = Field(..., min_length=1, max_length=255)
    message:           str      = Field("", max_length=5000)
    items:             List[QuoteItemIn] = Field(default_factory=list, max_length=50)

    @field_validator(
        "sender_first_name", "sender_last_name", "sender_phone",
        "sender_company", "message",
        mode="before",
    )
    @classmethod
    def strip_strings(cls, v):
        return v.strip() if isinstance(v, str) else v

    @model_validator(mode="after")
    def message_or_items(self):
        if not self.items and not self.message:
            raise ValueError("Escribe tu consulta o agrega productos al carrito")
        return self


class QuoteCreatedOut(BaseModel):
    id:          UUID
    status:      str
    items_count: int
    detail:      str