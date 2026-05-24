from pydantic import BaseModel
from typing import Optional, List
from uuid import UUID
from decimal import Decimal
from datetime import datetime
from schemas.payment import PaymentDetail


# =====================
# ORDER ITEM DETAIL
# =====================
class OrderItemDetail(BaseModel):
    id:          int
    product_id:  int
    variant_id:  Optional[int]     = None
    quantity:    int
    unit_price:  Decimal
    product_name: Optional[str]    = None   
    variant_info: Optional[str]    = None   

    class Config:
        from_attributes = True


# =====================
# ORDER DETAIL (cliente)
# =====================
class OrderDetail(BaseModel):
    id:           UUID
    status:       str
    total_amount: Decimal
    notes:        Optional[str]            = None
    created_at:   datetime
    items:        List[OrderItemDetail]    = []
    payments:     List[PaymentDetail]      = []

    class Config:
        from_attributes = True


# =====================
# ORDER LIST (admin)
# =====================
class OrderListItem(BaseModel):
    id:           UUID
    client_email: Optional[str]   = None
    client_name:  Optional[str]   = None
    status:       str
    total_amount: Decimal
    notes:        Optional[str]   = None
    created_at:   datetime

    class Config:
        from_attributes = True


# =====================
# ORDER STATUS UPDATE (admin)
# =====================
class OrderStatusUpdate(BaseModel):
    status:       str
    admin_notes:  Optional[str] = None
    cancel_reason: Optional[str] = None
