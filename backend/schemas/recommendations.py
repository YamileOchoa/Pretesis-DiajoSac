from pydantic import BaseModel
from typing import Optional

# =====================
# SCHEMA DE PRODUCTO RECOMENDADO
# =====================
class BrandRecommended(BaseModel):
    id: Optional[int]
    name: str

class ProductRecommended(BaseModel):
    id                  : int
    name                : str
    price               : Optional[float] = None
    image_url           : Optional[str]   = None
    category_id         : int
    brand               : Optional[BrandRecommended] = None
    is_available_online : bool
    reason              : Optional[str]   = None  
    class Config:
        from_attributes = True

# =====================
# SCHEMA DE RESPUESTA DE RECOMENDACIONES
# =====================
class RecommendationResponse(BaseModel):
    client_id   : str
    source      : str  
    total       : int
    productos   : list[ProductRecommended]

# =====================
# SCHEMA DE PRODUCTOS RELACIONADOS
# =====================
class RelatedProductResponse(BaseModel):
    product_id : int
    total      : int
    productos  : list[ProductRecommended]