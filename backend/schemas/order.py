from pydantic import BaseModel
from typing import Optional, List
from uuid import UUID
from decimal import Decimal
from datetime import datetime

# =====================
# PRODUCTO EN EL ITEM
# =====================
class OrderItemProductDetail(BaseModel):
    id        : int
    name      : str
    image_url : Optional[str] = None

    class Config:
        from_attributes = True


# =====================
# VARIANTE EN EL ITEM
# =====================
class OrderItemVariantDetail(BaseModel):
    id    : int
    size  : Optional[str] = None
    color : Optional[str] = None

    class Config:
        from_attributes = True


# =====================
# ORDER ITEM DETAIL
# =====================
class OrderItemDetail(BaseModel):
    id           : int
    product_id   : int
    variant_id   : Optional[int]              = None
    quantity     : int
    unit_price   : Decimal
    product_name : Optional[str]              = None
    variant_info : Optional[str]              = None
    product      : Optional[OrderItemProductDetail] = None
    variant      : Optional[OrderItemVariantDetail] = None

    class Config:
        from_attributes = True


# =====================
# PAGO EN LA ORDEN
# =====================
class OrderPaymentDetail(BaseModel):
    id             : UUID
    status         : str
    payment_method : Optional[str] = None
    amount         : Decimal
    paid_at        : Optional[datetime] = None

    class Config:
        from_attributes = True


# =====================
# ORDER DETAIL (cliente)
# =====================
class OrderDetail(BaseModel):
    id            : UUID
    status        : str
    total_amount  : Decimal
    notes         : Optional[str]             = None
    created_at    : datetime
    confirmed_at  : Optional[datetime]        = None
    ready_at      : Optional[datetime]        = None
    delivered_at  : Optional[datetime]        = None
    cancelled_at  : Optional[datetime]        = None
    cancel_reason : Optional[str]             = None
    items         : List[OrderItemDetail]     = []
    payment       : Optional[OrderPaymentDetail] = None

    class Config:
        from_attributes = True

# =====================
# RESUMEN
# =====================
class OrderSummary(BaseModel):
    id           : UUID
    status       : str
    total_amount : Decimal
    created_at   : datetime
    confirmed_at : Optional[datetime]        = None
    cancelled_at : Optional[datetime]        = None
    items_count  : int
    payment      : Optional[OrderPaymentDetail] = None

    class Config:
        from_attributes = True


# =====================
# RESPUESTA PAGINADA
# =====================
class OrderListResponse(BaseModel):
    total   : int
    page    : int
    pages   : int
    limit   : int
    results : List[OrderSummary]
