import logging
from fastapi import APIRouter, HTTPException, Query, Depends
from fastapi.security import OAuth2PasswordBearer
from fastapi_pagination import Page, Params, add_pagination
from fastapi_pagination.ext.sqlalchemy import paginate
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, selectinload
from sqlalchemy.future import select
from typing import List, Optional
from decimal import Decimal
from config.auth import get_current_user_optional
from models.models import Product, ProductView
from schemas.product import ProductDetail, ProductFullDetail
from config.db import get_session
from config.security import decode_token
from jose import JWTError

logger = logging.getLogger(__name__)

product = APIRouter(prefix="/products", tags=["products"])
add_pagination(product)


# =====================
# LISTADO DE PRODUCTOS (con filtros y paginación)
# =====================
@product.get("/", response_model=Page[ProductDetail])
async def get_products(
    brand:      Optional[List[int]] = Query(None, alias="brand_id"),
    category:   Optional[List[int]] = Query(None, alias="category_id"),
    name:       Optional[str]       = Query(None),
    precio_min: Optional[Decimal]   = Query(None),
    precio_max: Optional[Decimal]   = Query(None),
    params:     Params              = Depends(),
    session:    Session             = Depends(get_session),
):
    query = (
        select(Product)
        .where(Product.is_active == True)
        .where(Product.is_available_online == True)
        .options(
            selectinload(Product.category),
            selectinload(Product.brand),
        )
    )

    if brand:
        query = query.where(Product.brand_id.in_(brand))

    if category:
        query = query.where(Product.category_id.in_(category))

    if name:
        cleaned_name = name.strip()
        if cleaned_name:
            query = query.where(Product.name.ilike(f"%{cleaned_name}%"))

    if precio_min is not None:
        query = query.where(Product.price >= precio_min)

    if precio_max is not None:
        query = query.where(Product.price <= precio_max)

    return paginate(session, query, params)


# =====================
# DETALLE DE PRODUCTO + REGISTRO DE VISTA
# =====================
@product.get("/{id}", response_model=ProductFullDetail)
async def get_product(
    id:           int,
    session:      Session = Depends(get_session),
    current_user          = Depends(get_current_user_optional)
):
    query = (
        select(Product)
        .where(Product.id == id)
        .where(Product.is_active == True)
        .options(
            selectinload(Product.category),
            selectinload(Product.brand),
            selectinload(Product.variants),
        )
    )

    result      = session.execute(query)
    product_row = result.scalars().first()

    if product_row is None:
        raise HTTPException(status_code=404, detail="Producto no encontrado")

    # registrar vista solo si el usuario está autenticado
    if current_user:
        try:
            vista = ProductView(
                user_id    = current_user.id,
                product_id = id
            )
            session.add(vista)
            session.commit()
        except SQLAlchemyError:
            session.rollback()
            logger.warning("No se pudo registrar vista del producto %s", id, exc_info=True)

    return product_row