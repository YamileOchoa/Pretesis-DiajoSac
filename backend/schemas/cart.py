from pydantic import BaseModel
from typing import Optional, List
from uuid import UUID
from schemas.product import ProductDetail, ProductVariantDetail

# =====================
# CART ITEM
# =====================
class CartItemAdd(BaseModel):
    product_id: int
    variant_id: Optional[int] = None
    quantity:   int

class CartItemUpdate(BaseModel):
    quantity: int

class CartItemDetail(BaseModel):
    id:         int
    product_id: int
    variant_id: Optional[int]                 = None
    quantity:   int
    product:    ProductDetail
    variant:    Optional[ProductVariantDetail] = None

    class Config:
        from_attributes = True

# =====================
# CART
# =====================
class CartDetail(BaseModel):
    id:    UUID          
    items: List[CartItemDetail] = []

    class Config:
        from_attributes = True