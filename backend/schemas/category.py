from pydantic import BaseModel
from typing import List, Optional

# =====================
# Esquemas para Categoría (Category)
# =====================

class CategoryBase(BaseModel):
    name: str
    image_url: str

class CategoryCreate(CategoryBase):
    pass

class Category(CategoryBase):
    id: int

    class Config:
        from_attributes = True  

class CategoryFilter(BaseModel):
    name: Optional[str] = None

    class Config:
        from_attributes = True  

class CategorySimple(BaseModel):
    id: int
    name: str
    class Config:
        from_attributes = True  
