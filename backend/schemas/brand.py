from pydantic import BaseModel
from typing import List, Optional

# =====================
# Esquemas para Marca (Brand)
# =====================

class BrandBase(BaseModel):
    name: str
    image_url: str

class BrandCreate(BrandBase):
    pass

class Brand(BrandBase):
    id: int

    class Config:
        from_attributes = True

class BrandFilter(BaseModel):
    name: Optional[str] = None

    class Config:
        from_attributes = True

class BrandSimple(BaseModel):
    id: int
    name: str
    class Config:
        from_attributes = True  