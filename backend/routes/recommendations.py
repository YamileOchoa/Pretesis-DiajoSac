from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from config.db import get_session
from config.dependencies import get_current_user
from schemas.recommendations import RecommendationResponse, RelatedProductResponse
from services.recommendation_service import get_recommendations, get_related_products

router = APIRouter(
    prefix="/recommendations",
    tags=["Recommendations"]
)

# =====================
# RECOMENDACIONES PERSONALIZADAS POR USUARIO (requiere login)
# =====================
@router.get(
    "/user/{user_id}",
    response_model=RecommendationResponse,
    summary="Recomendaciones personalizadas para un cliente"
)
async def recommendations_by_user(
    user_id: str,
    db: Session = Depends(get_session),
    current_user = Depends(get_current_user)
):
    """
    Retorna hasta 8 productos recomendados para el cliente.
    - Si tiene historial → usa Gemini (IA) o fallback a más vendidos.
    - Si no tiene historial → retorna los más vendidos directamente.

    El campo `source` indica el origen: `"ai"` o `"fallback"`.
    """
    result = await get_recommendations(db, user_id)
    return result


# =====================
# PRODUCTOS RELACIONADOS A UN PRODUCTO (público, no requiere login)
# =====================
@router.get(
    "/related/{product_id}",
    response_model=RelatedProductResponse,
    summary="Productos relacionados a un producto específico"
)
def related_products(
    product_id: int,
    db: Session = Depends(get_session)
):
    """
    Retorna hasta 8 productos de la misma categoría,
    excluyendo el producto actual y sin stock.
    """
    result = get_related_products(db, product_id)

    if result["total"] == 0 and not result["productos"]:
        raise HTTPException(
            status_code=404,
            detail=f"Producto {product_id} no encontrado o sin relacionados disponibles."
        )

    return result