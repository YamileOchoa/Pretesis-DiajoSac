from fastapi import APIRouter, HTTPException, Query, Depends
from fastapi_pagination import Page, Params, add_pagination
from fastapi_pagination.ext.sqlalchemy import paginate
from sqlalchemy.orm import Session, selectinload
from sqlalchemy.future import select

from typing import List, Optional
from models.models import Product
from schemas.product import ProductDetail
from config.db import get_session

# Definimos el router con el prefijo `/api`
product = APIRouter(prefix="/products", tags=["products"])

# Añadimos soporte para paginación
add_pagination(product)

@product.get("/", response_model=Page[ProductDetail])
async def get_products(
    brand: Optional[List[int]] = Query(None, alias="brand_id"),
    category: Optional[List[int]] = Query(None, alias="category_id"),
    name: Optional[str] = Query(None), 
    params: Params = Depends(),
    session: Session = Depends(get_session),
):
    """
    Devuelve una lista paginada de productos filtrados por marca, categoría o nombre.

    Returns:
        Page[ProductDetail]: Una lista paginada de productos.

    Raises:
        HTTPException: Si no se encuentran productos.
    """
    query = select(Product)  # Inicia la consulta sobre la tabla de productos

    if brand:
        query = query.where(Product.brand_id.in_(brand))

    if category:
        query = query.where(Product.category_id.in_(category))

    if name:
        # ✅ strip() elimina espacios al inicio/final antes de buscar
        cleaned_name = name.strip()
        if cleaned_name:  # ✅ Solo filtra si queda algo después del strip
            query = query.where(Product.name.ilike(f"%{cleaned_name}%"))

    return paginate(session, query, params)  # Paginación con el helper de fastapi_pagination
@product.get("/{id}", response_model=ProductDetail)
async def get_product(id: int, session: Session = Depends(get_session)):
    """
    Devuelve un producto por su ID, incluyendo las relaciones de categoría y marca.

    Parameters:
        id: El ID del producto que se desea obtener.

    Returns:
        ProductDetail: El objeto de producto con el ID especificado.

    Raises:
        HTTPException: Si no se encuentra el producto.
    """
    # Consulta para obtener el producto con sus relaciones (marca y categoría)
    query = (
        select(Product)
        .where(Product.id == id)
        .options(
            selectinload(Product.category),  # Carga la categoría
            selectinload(Product.brand),     # Carga la marca
        )
    )

    result = session.execute(query)
    product_row = result.scalars().first()

    if product_row is None:
        raise HTTPException(status_code=404, detail="Product not found")

    return product_row
