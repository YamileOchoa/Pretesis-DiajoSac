from pydantic import BaseModel
from typing import List, Optional
from decimal import Decimal
from schemas.category import CategorySimple
from schemas.brand import BrandSimple

# =====================
# VARIANTES
# =====================
class ProductVariantDetail(BaseModel):
    id:        int
    size:      Optional[str]     = None
    color:     Optional[str]     = None
    sku:       Optional[str]     = None
    price:     Optional[Decimal] = None
    stock:     int
    is_active: bool

    class Config:
        from_attributes = True

# =====================
# PRODUCTO BASE
# =====================
class ProductBase(BaseModel):
    name:                str
    description:         str
    technical_sheet_name:Optional[str]  = None
    image_url:           Optional[str]  = None
    characteristics:     Optional[List[str]] = None
    price:               Optional[Decimal] = None
    stock:               int = 0
    has_variants:        bool = False
    is_available_online: bool = False
    max_units_per_order: int = 10
    category_id:         int
    brand_id:            Optional[int] = None

class ProductCreate(ProductBase):
    pass

class Product(ProductBase):
    id: int

    class Config:
        from_attributes = True

class ProductFilter(BaseModel):
    name:       Optional[str] = None
    category_id:Optional[int] = None
    brand_id:   Optional[int] = None
    precio_min: Optional[Decimal] = None
    precio_max: Optional[Decimal] = None

    class Config:
        from_attributes = True

# =====================
# PRODUCTO LISTADO (con relaciones)
# =====================
class ProductDetail(BaseModel):
    id:                  int
    name:                str
    description:         str
    technical_sheet_name:Optional[str]     = None
    image_url:           Optional[str]     = None
    characteristics:     Optional[List[str]] = None
    price:               Optional[Decimal] = None
    stock:               int
    has_variants:        bool
    is_available_online: bool
    max_units_per_order: int
    is_active:           bool
    category:            CategorySimple
    brand:               Optional[BrandSimple] = None

    class Config:
        from_attributes = True

# =====================
# PRODUCTO DETALLE INDIVIDUAL (con variantes)
# =====================
class ProductFullDetail(BaseModel):
    id:                  int
    name:                str
    description:         str
    technical_sheet_name:Optional[str]     = None
    image_url:           Optional[str]     = None
    characteristics:     Optional[List[str]] = None
    price:               Optional[Decimal] = None
    stock:               int
    has_variants:        bool
    is_available_online: bool
    max_units_per_order: int
    is_active:           bool
    category:            CategorySimple
    brand:               Optional[BrandSimple] = None
    variants:            List[ProductVariantDetail] = []

    class Config:
        from_attributes = True