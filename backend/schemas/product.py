from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime
from .category import CategorySimple
from .brand import BrandSimple

# =====================
# Esquemas para Producto (Product)
# =====================

class ProductBase(BaseModel):
    name: str
    description: str
    technical_sheet_name: str
    image_url: str
    characteristics: List[str]  # Cambiado a una lista de cadenas de texto
    category_id: int
    brand_id: int

class ProductCreate(ProductBase):
    pass

class Product(ProductBase):
    id: int

    class Config:
        from_attributes = True  # Usamos from_attributes en lugar de orm_mode

class ProductFilter(BaseModel):
    name: Optional[str] = None
    category_id: Optional[int] = None
    brand_id: Optional[int] = None

    class Config:
        from_attributes = True  # Usamos from_attributes en lugar de orm_mode

class ProductDetail(BaseModel):
    id: int
    name: str
    description: str
    technical_sheet_name: str
    image_url: str
    characteristics: List[str]  # Cambiado a una lista de cadenas de texto
    category: CategorySimple
    brand: BrandSimple

    class Config:
        from_attributes = True  # Usamos from_attributes en lugar de orm_mode
