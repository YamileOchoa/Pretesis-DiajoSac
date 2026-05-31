from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session, selectinload
from sqlalchemy.future import select
from config.db import get_session
from config.auth import get_current_user
from models.models import Cart, CartItem, Product, ProductVariant, User
from schemas.cart import CartItemAdd, CartItemUpdate, CartDetail

cart_router = APIRouter(prefix="/cart", tags=["Cart"])

MAX_UNITS_TOTAL = 10

def get_or_create_cart(user: User, session: Session) -> Cart:
    cart = session.query(Cart).filter(Cart.user_id == user.id).first()
    if not cart:
        cart = Cart(user_id=user.id)
        session.add(cart)
        session.commit()
        session.refresh(cart)
    return cart

def get_total_units(cart_id: int, session: Session, exclude_item_id: int = None) -> int:
    items = session.query(CartItem).filter(CartItem.cart_id == cart_id).all()
    return sum(
        item.quantity for item in items
        if exclude_item_id is None or item.id != exclude_item_id
    )

# ── GET CARRITO ───────────────────────────────────────────
@cart_router.get("/", response_model=CartDetail)
async def get_cart(
    session: Session = Depends(get_session),
    user:    User    = Depends(get_current_user)
):
    cart = session.query(Cart).filter(Cart.user_id == user.id).options(
        selectinload(Cart.items).selectinload(CartItem.product).selectinload(Product.category),
        selectinload(Cart.items).selectinload(CartItem.product).selectinload(Product.brand),
        selectinload(Cart.items).selectinload(CartItem.variant)
    ).first()
    if not cart:
        cart = get_or_create_cart(user, session)
    return cart

# ── AGREGAR ITEM ──────────────────────────────────────────
@cart_router.post("/items", status_code=201)
async def add_item(
    body:    CartItemAdd,
    session: Session = Depends(get_session),
    user:    User    = Depends(get_current_user)
):
    cart = get_or_create_cart(user, session)

    product = session.query(Product).filter(
        Product.id == body.product_id,
        Product.is_active == True
    ).first()
    if not product:
        raise HTTPException(status_code=404, detail="Producto no encontrado")

    if body.variant_id:
        variant = session.query(ProductVariant).filter(
            ProductVariant.id == body.variant_id,
            ProductVariant.product_id == body.product_id,
            ProductVariant.is_active == True
        ).first()
        if not variant:
            raise HTTPException(status_code=404, detail="Variante no encontrada")
        if variant.stock < body.quantity:
            raise HTTPException(status_code=400, detail=f"Stock insuficiente, disponible: {variant.stock}")
    else:
        if product.stock < body.quantity:
            raise HTTPException(status_code=400, detail=f"Stock insuficiente, disponible: {product.stock}")

    if body.quantity > product.max_units_per_order:
        raise HTTPException(status_code=400, detail=f"Máximo {product.max_units_per_order} unidades por pedido")

    existing = session.query(CartItem).filter(
        CartItem.cart_id    == cart.id,
        CartItem.product_id == body.product_id,
        CartItem.variant_id == body.variant_id
    ).first()

    # Validar límite total del carrito
    total_actual  = get_total_units(cart.id, session)
    unidades_nuevas = body.quantity if not existing else body.quantity
    if total_actual + unidades_nuevas > MAX_UNITS_TOTAL:
        disponible = MAX_UNITS_TOTAL - total_actual
        raise HTTPException(
            status_code=400,
            detail=f"Límite del carrito: máximo {MAX_UNITS_TOTAL} unidades en total. "
                   f"Puedes agregar {disponible} unidad(es) más."
        )

    if existing:
        nueva_cantidad = existing.quantity + body.quantity
        if nueva_cantidad > product.max_units_per_order:
            raise HTTPException(status_code=400, detail=f"Máximo {product.max_units_per_order} unidades por pedido")
        existing.quantity = nueva_cantidad
    else:
        item = CartItem(
            cart_id    = cart.id,
            product_id = body.product_id,
            variant_id = body.variant_id,
            quantity   = body.quantity
        )
        session.add(item)

    session.commit()
    return {"message": "Producto agregado al carrito"}

# ── ACTUALIZAR CANTIDAD ───────────────────────────────────
@cart_router.put("/items/{item_id}")
async def update_item(
    item_id: int,
    body:    CartItemUpdate,
    session: Session = Depends(get_session),
    user:    User    = Depends(get_current_user)
):
    cart = session.query(Cart).filter(Cart.user_id == user.id).first()
    if not cart:
        raise HTTPException(status_code=404, detail="Carrito no encontrado")

    item = session.query(CartItem).filter(
        CartItem.id      == item_id,
        CartItem.cart_id == cart.id
    ).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item no encontrado")

    if item.variant_id:
        variant = session.query(ProductVariant).filter(ProductVariant.id == item.variant_id).first()
        if variant.stock < body.quantity:
            raise HTTPException(status_code=400, detail=f"Stock insuficiente, disponible: {variant.stock}")
    else:
        product = session.query(Product).filter(Product.id == item.product_id).first()
        if product.stock < body.quantity:
            raise HTTPException(status_code=400, detail=f"Stock insuficiente, disponible: {product.stock}")
        if body.quantity > product.max_units_per_order:
            raise HTTPException(status_code=400, detail=f"Máximo {product.max_units_per_order} unidades por pedido")

    # Validar límite total del carrito
    total_sin_item = get_total_units(cart.id, session, exclude_item_id=item_id)
    if total_sin_item + body.quantity > MAX_UNITS_TOTAL:
        disponible = MAX_UNITS_TOTAL - total_sin_item
        raise HTTPException(
            status_code=400,
            detail=f"Límite del carrito: máximo {MAX_UNITS_TOTAL} unidades en total. "
                   f"Puedes tener {disponible} unidad(es) de este producto."
        )

    item.quantity = body.quantity
    session.commit()
    return {"message": "Cantidad actualizada"}

# ── ELIMINAR ITEM ─────────────────────────────────────────
@cart_router.delete("/items/{item_id}")
async def delete_item(
    item_id: int,
    session: Session = Depends(get_session),
    user:    User    = Depends(get_current_user)
):
    cart = session.query(Cart).filter(Cart.user_id == user.id).first()
    if not cart:
        raise HTTPException(status_code=404, detail="Carrito no encontrado")

    item = session.query(CartItem).filter(
        CartItem.id      == item_id,
        CartItem.cart_id == cart.id
    ).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item no encontrado")

    session.delete(item)
    session.commit()
    return {"message": "Item eliminado del carrito"}

# ── VACIAR CARRITO ────────────────────────────────────────
@cart_router.delete("/")
async def clear_cart(
    session: Session = Depends(get_session),
    user:    User    = Depends(get_current_user)
):
    cart = session.query(Cart).filter(Cart.user_id == user.id).first()
    if not cart:
        raise HTTPException(status_code=404, detail="Carrito no encontrado")

    session.query(CartItem).filter(CartItem.cart_id == cart.id).delete()
    session.commit()
    return {"message": "Carrito vaciado"}