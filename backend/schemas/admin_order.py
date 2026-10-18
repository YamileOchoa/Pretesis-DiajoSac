from datetime import datetime
from decimal import Decimal
from typing import List, Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, model_validator

from models.models import OrderStatus


class AdminCustomerOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id         : UUID
    first_name : Optional[str] = None
    last_name  : Optional[str] = None
    email      : str
    phone      : Optional[str] = None
    dni        : Optional[str] = None


class AdminOrderItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    product_id   : int
    product_name : str
    image_url    : Optional[str] = None
    variant_id   : Optional[int] = None
    size         : Optional[str] = None
    color        : Optional[str] = None
    sku          : Optional[str] = None
    quantity     : int
    unit_price   : Decimal
    subtotal     : Decimal


class AdminPaymentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    payment_method : Optional[str] = None
    amount         : Decimal
    status         : str
    paid_at        : Optional[datetime] = None


class AdminOrderSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id             : UUID
    short_id       : str
    customer       : AdminCustomerOut
    status         : str
    total_amount   : Decimal
    items_count    : int
    payment_status : Optional[str] = None
    created_at     : datetime


class AdminOrderListResponse(BaseModel):
    total   : int
    page    : int
    pages   : int
    limit   : int
    results : List[AdminOrderSummary]


class AdminOrderDetail(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id            : UUID
    short_id      : str
    customer      : AdminCustomerOut
    status        : str
    total_amount  : Decimal
    notes         : Optional[str] = None
    admin_notes   : Optional[str] = None
    created_at    : datetime
    confirmed_at  : Optional[datetime] = None
    ready_at      : Optional[datetime] = None
    delivered_at  : Optional[datetime] = None
    cancelled_at  : Optional[datetime] = None
    cancel_reason : Optional[str] = None
    items         : List[AdminOrderItemOut] = []
    payment       : Optional[AdminPaymentOut] = None


class OrderStatsOut(BaseModel):
    total_count     : int = 0
    pending_count   : int = 0
    confirmed_count : int = 0
    ready_count     : int = 0
    delivered_count : int = 0
    cancelled_count : int = 0


class OrderStatusUpdate(BaseModel):
    status        : OrderStatus
    admin_notes   : Optional[str] = None
    cancel_reason : Optional[str] = None

    @model_validator(mode="after")
    def validar_motivo(self):
        if self.status == OrderStatus.cancelado and not (self.cancel_reason or "").strip():
            raise ValueError("Se requiere un motivo para cancelar el pedido")
        return self


class AdminOrderStatusResponse(BaseModel):
    order         : AdminOrderDetail
    refund_notice : Optional[str] = None