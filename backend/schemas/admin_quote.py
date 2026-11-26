from __future__ import annotations

from decimal import Decimal
from typing import List, Optional
from uuid import UUID

from pydantic import BaseModel, Field, model_validator


class AdminQuoteItemIn(BaseModel):
    product_id: int      = Field(..., gt=0)
    quantity:   int      = Field(..., ge=1, le=100_000)
    unit_price: Optional[Decimal] = Field(
        None, ge=0,
        description="Precio unitario en S/ CON IGV incluido (igual que el catálogo y "
                    "lo que paga el cliente). No ingresar precio neto.",
    )


class AdminQuoteItemOut(BaseModel):
    id:           int
    product_id:   int
    product_name: str
    quantity:     int
    unit_price:   Optional[Decimal] = Field(
        None, description="Precio unitario en S/ CON IGV incluido.")
    subtotal:     Optional[Decimal] = Field(
        None, description="unit_price × quantity en S/ CON IGV incluido; "
                          "None si no hay precio.")

    model_config = {"from_attributes": True}


class ContactOut(BaseModel):
    id:               int
    sender_first_name: str
    sender_last_name:  str
    sender_email:      str
    sender_phone:      str
    sender_company:    str
    message:           str

    model_config = {"from_attributes": True}

class AdminQuoteListItem(BaseModel):
    id:               UUID
    status:           str
    sender_company:   str
    sender_name:      str           # first + last
    sender_email:     str
    items_count:      int
    total_estimated:  Optional[Decimal] = Field(
        None, description="Total en S/ CON IGV incluido.")
    has_pdf:          bool
    created_at:       str           # ISO 8601

    model_config = {"from_attributes": True}


class AdminQuoteListOut(BaseModel):
    items:   List[AdminQuoteListItem]
    total:   int
    page:    int
    pages:   int

class AdminQuoteDetailOut(BaseModel):
    id:              UUID
    status:          str
    contact:         ContactOut
    items:           List[AdminQuoteItemOut]
    total:           Optional[Decimal] = Field(
        None, description="Σ (unit_price × quantity), en S/ CON IGV incluido.")
    subtotal:        Optional[Decimal] = Field(
        None, description="Base imponible neta en S/ SIN IGV: total / 1.18.")
    igv:             Optional[Decimal] = Field(
        None, description="IGV en S/: total − subtotal (subtotal + igv == total).")
    ai_notes:        Optional[str]
    admin_notes:     Optional[str]
    has_pdf:         bool
    sent_at:         Optional[str]
    assigned_admin_id: Optional[UUID]

    model_config = {"from_attributes": True}

class GenerateQuoteOut(BaseModel):
    id:          UUID
    status:      str
    items:       List[AdminQuoteItemOut]
    ai_notes:    Optional[str]
    source:      str    # "client_items" | "ai_extraction"
    tokens_used: Optional[int]

    model_config = {"from_attributes": True}

class AdminQuoteUpdateIn(BaseModel):
    items:       List[AdminQuoteItemIn] = Field(..., min_length=1, max_length=200)
    admin_notes: Optional[str]          = Field(None, max_length=5000)

    @model_validator(mode="after")
    def no_empty_items(self):
        if not self.items:
            raise ValueError("Debe haber al menos un ítem")
        return self


class AdminQuoteUpdateOut(BaseModel):
    id:          UUID
    status:      str
    items:       List[AdminQuoteItemOut]
    admin_notes: Optional[str]
    total_estimated: Optional[Decimal] = Field(
        None, description="Total en S/ CON IGV incluido.")

    model_config = {"from_attributes": True}

class CreatePdfOut(BaseModel):
    id:       UUID
    has_pdf:  bool
    pdf_path: str

class SendQuoteOut(BaseModel):
    id:      UUID
    status:  str
    sent_at: str


class UpdateStatusIn(BaseModel):
    status: str = Field(..., pattern="^(aceptada|rechazada)$")


class UpdateStatusOut(BaseModel):
    id:     UUID
    status: str