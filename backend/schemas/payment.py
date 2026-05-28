from pydantic import BaseModel
from typing import Optional
from uuid import UUID
from decimal import Decimal
from datetime import datetime

# =====================
# CARD DATA (tokenización en backend)
# =====================
class CardData(BaseModel):
    card_number:      str
    expiration_month: int
    expiration_year:  int
    security_code:    str
    cardholder_name:  str
    cardholder_dni:   str
 
 
# =====================
# CHECKOUT REQUEST
# =====================
class CheckoutRequest(BaseModel):
    card_data: Optional[CardData] = None  # ← Optional
    mp_token:  Optional[str]      = None  # ← Optional, NO requerido
    notes:     Optional[str]      = None

# =====================
# PAYMENT RESPONSE
# =====================
class PaymentResponse(BaseModel):
    status:           str              
    order_id:         Optional[UUID]   = None
    payment_id:       Optional[UUID]   = None
    message:          str
    mp_status:        Optional[str]    = None   
    mp_status_detail: Optional[str]   = None   
    total_amount:     Optional[Decimal] = None


# =====================
# PAYMENT DETAIL (para consultas)
# =====================
class PaymentDetail(BaseModel):
    id:               UUID
    order_id:         UUID
    mp_payment_id:    Optional[str]     = None
    amount:           Decimal
    currency:         str
    status:           str
    payment_method:   Optional[str]     = None
    error_message:    Optional[str]     = None
    paid_at:          Optional[datetime] = None
    created_at:       datetime

    class Config:
        from_attributes = True
