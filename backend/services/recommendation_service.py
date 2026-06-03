from sqlalchemy.orm import Session
import os
from sqlalchemy import func, desc
from models.models import (
    Product, ProductView, PurchaseHistory,
    ProductVariant, Order, OrderItem
)
from services.gemini_service import ask_gemini, build_recommendation_prompt, can_use_gemini
import json
from sqlalchemy.orm import selectinload

RECOMMENDATIONS_LIMIT = 8

# =====================
# VERIFICAR SI PRODUCTO TIENE STOCK
# =====================
def product_has_stock(product: Product) -> bool:
    if not product.is_available_online:
        return True
    if product.has_variants:
        return any(
            v.is_active and v.stock > 0
            for v in product.variants
        )
    return product.stock > 0

# =====================
# HELPER para formatear producto
# =====================
def _format_product(product: Product, reason=None) -> dict:
    return {
        "id"                 : product.id,
        "name"               : product.name,
        "price"              : float(product.price) if product.price else None,
        "image_url"          : product.image_url,
        "category_id"        : product.category_id,
        "is_available_online": product.is_available_online,
        "reason"             : reason,
        "brand": {
            "id"  : product.brand.id if product.brand else None,
            "name": product.brand.name if product.brand else "Sin marca"
        }
    }

# =====================
# FALLBACK: PRODUCTOS MÁS VENDIDOS
# =====================
def get_best_sellers(db: Session, limit: int = RECOMMENDATIONS_LIMIT) -> list[dict]:
    results = (
        db.query(
            Product,
            func.sum(OrderItem.quantity).label("total_vendido")
        )
        .options(selectinload(Product.brand))
        .join(OrderItem, OrderItem.product_id == Product.id)
        .join(Order, Order.id == OrderItem.order_id)
        .filter(
            Product.is_active == True,
            Order.status.in_(["confirmado", "entregado"])
        )
        .group_by(Product.id)
        .order_by(desc("total_vendido"))
        .limit(limit * 2)
        .all()
    )

    productos = []
    for product, _ in results:
        if not product_has_stock(product):
            continue
        productos.append(_format_product(product, reason=None))
        if len(productos) >= limit:
            break

    if not productos:
        fallback_products = (
            db.query(Product)
            .options(selectinload(Product.brand))
            .filter(Product.is_active == True)
            .limit(limit * 2)
            .all()
        )
        for product in fallback_products:
            if not product_has_stock(product):
                continue
            productos.append(_format_product(product, reason=None))
            if len(productos) >= limit:
                break

    return productos

# =====================
# OBTENER CONTEXTO DEL CLIENTE PARA GEMINI
# =====================
def get_client_context(db: Session, user_id: str) -> dict:
    categorias_vistas = (
        db.query(
            Product.category_id,
            func.count(ProductView.id).label("total_vistas")
        )
        .join(Product, Product.id == ProductView.product_id)
        .filter(ProductView.user_id == user_id)
        .group_by(Product.category_id)
        .order_by(desc("total_vistas"))
        .limit(5)
        .all()
    )

    marcas_compradas = (
        db.query(
            PurchaseHistory.brand_id,
            func.sum(PurchaseHistory.quantity).label("total_comprado")
        )
        .filter(
            PurchaseHistory.user_id == user_id,
            PurchaseHistory.brand_id != None
        )
        .group_by(PurchaseHistory.brand_id)
        .order_by(desc("total_comprado"))
        .limit(5)
        .all()
    )

    productos_vistos = (
        db.query(ProductView.product_id)
        .filter(ProductView.user_id == user_id)
        .distinct()
        .all()
    )
    productos_comprados = (
        db.query(PurchaseHistory.product_id)
        .filter(PurchaseHistory.user_id == user_id)
        .distinct()
        .all()
    )

    ids_excluir = set(
        [p.product_id for p in productos_vistos] +
        [p.product_id for p in productos_comprados]
    )

    return {
        "categorias_vistas" : [{"category_id": c.category_id, "vistas": c.total_vistas} for c in categorias_vistas],
        "marcas_compradas"  : [{"brand_id": m.brand_id, "cantidad": m.total_comprado} for m in marcas_compradas],
        "ids_excluir"       : ids_excluir
    }

# =====================
# OBTENER PRODUCTOS CANDIDATOS PARA GEMINI
# =====================
def get_candidate_products(
    db          : Session,
    category_ids: list[int],
    ids_excluir : set,
    limit       : int = 30
) -> list[dict]:
    productos = (
        db.query(Product).options(selectinload(Product.brand))
        .filter(
            Product.is_active == True,
            Product.category_id.in_(category_ids),
            Product.id.notin_(ids_excluir)
        )
        .limit(limit)
        .all()
    )

    result = [_format_product(p) for p in productos if product_has_stock(p)]

    if not result:
        productos = (
            db.query(Product).options(selectinload(Product.brand))
            .filter(
                Product.is_active == True,
                Product.category_id.in_(category_ids),
            )
            .limit(limit)
            .all()
        )
        result = [_format_product(p) for p in productos if product_has_stock(p)]

    return result

# =====================
# LÓGICA PRINCIPAL DE RECOMENDACIONES
# =====================
async def get_recommendations(db: Session, user_id: str) -> dict:
    total_vistas = (
        db.query(func.count(ProductView.id))
        .filter(ProductView.user_id == user_id)
        .scalar()
    )

    if total_vistas == 0:
        return {
            "client_id": user_id,
            "source"   : "fallback",
            "total"    : 0,
            "productos": get_best_sellers(db)
        }

    contexto = get_client_context(db, user_id)

    if not contexto["categorias_vistas"]:
        return {
            "client_id": user_id,
            "source"   : "fallback",
            "total"    : total_vistas,
            "productos": get_best_sellers(db)
        }

    category_ids = [c["category_id"] for c in contexto["categorias_vistas"]]
    candidatos   = get_candidate_products(db, category_ids, contexto["ids_excluir"])

    if not candidatos:
        return {
            "client_id": user_id,
            "source"   : "fallback",
            "total"    : total_vistas,
            "productos": get_best_sellers(db)
        }

    if can_use_gemini(db):
        prompt   = build_recommendation_prompt(
            contexto["categorias_vistas"],
            contexto["marcas_compradas"],
            candidatos
        )
        response = await ask_gemini(prompt, db)

        if response["success"]:
            try:
                text = response["text"].strip()
                if text.startswith("```json"):
                    text = text[7:]
                if text.endswith("```"):
                    text = text[:-3]
                text = text.strip()

                data            = json.loads(text)
                recomendaciones = data.get("recomendaciones", [])

                candidatos_map    = {c["id"]: c for c in candidatos}
                productos_finales = []

                for rec in recomendaciones:
                    pid = rec.get("product_id")
                    if pid in candidatos_map:
                        producto = candidatos_map[pid].copy()
                        producto["reason"] = rec.get("reason")
                        productos_finales.append(producto)

                if productos_finales:
                    return {
                        "client_id": user_id,
                        "source"   : "ai",
                        "total"    : total_vistas,
                        "productos": productos_finales
                    }
            except (json.JSONDecodeError, KeyError):
                pass

    # fallback final
    return {
        "client_id": user_id,
        "source"   : "fallback",
        "total"    : total_vistas,
        "productos": get_best_sellers(db)
    }

# =====================
# PRODUCTOS RELACIONADOS
# =====================
def get_related_products(db: Session, product_id: int, limit: int = 8) -> dict:
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        return {"product_id": product_id, "total": 0, "productos": []}

    candidatos = (
        db.query(Product).options(selectinload(Product.brand))
        .filter(
            Product.category_id == product.category_id,
            Product.is_active   == True,
            Product.id          != product_id
        )
        .limit(limit * 2)
        .all()
    )

    productos = []
    for p in candidatos:
        if not product_has_stock(p):
            continue
        productos.append(_format_product(p, reason=None))
        if len(productos) >= limit:
            break

    return {
        "product_id": product_id,
        "total"     : len(productos),
        "productos" : productos
    }