from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session, selectinload
from sqlalchemy.future import select
from config.db import get_session
from models.models import Product as ProductModel
from schemas.product import ProductCreate, ProductDetail

admin_products = APIRouter(
    prefix="/products",
    tags=["Admin - Products"]
)

# Listar todos los productos
@admin_products.get("/", response_model=list[ProductDetail])
async def get_products(session: Session = Depends(get_session)):
    query = (
        select(ProductModel)
        .options(
            selectinload(ProductModel.category),
            selectinload(ProductModel.brand)
        )
    )
    products = session.execute(query).scalars().all()
    if not products:
        raise HTTPException(status_code=404, detail="No se encontraron productos")
    return products

# Obtener producto por ID
@admin_products.get("/{id}", response_model=ProductDetail)
async def get_product(id: int, session: Session = Depends(get_session)):
    query = (
        select(ProductModel)
        .where(ProductModel.id == id)
        .options(
            selectinload(ProductModel.category),
            selectinload(ProductModel.brand)
        )
    )
    product = session.execute(query).scalars().first()
    if not product:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    return product

# Crear producto
@admin_products.post("/", response_model=ProductDetail)
async def create_product(
    product_data: ProductCreate,
    session: Session = Depends(get_session)
):
    new_product = ProductModel(**product_data.model_dump())
    session.add(new_product)
    session.commit()
    session.refresh(new_product)

    # Recargar con relaciones
    query = (
        select(ProductModel)
        .where(ProductModel.id == new_product.id)
        .options(
            selectinload(ProductModel.category),
            selectinload(ProductModel.brand)
        )
    )
    return session.execute(query).scalars().first()

# Editar producto
@admin_products.put("/{id}", response_model=ProductDetail)
async def update_product(
    id: int,
    product_data: ProductCreate,
    session: Session = Depends(get_session)
):
    product = session.query(ProductModel).filter(ProductModel.id == id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Producto no encontrado")

    for key, value in product_data.model_dump().items():
        setattr(product, key, value)

    session.commit()
    session.refresh(product)

    # Recargar con relaciones
    query = (
        select(ProductModel)
        .where(ProductModel.id == product.id)
        .options(
            selectinload(ProductModel.category),
            selectinload(ProductModel.brand)
        )
    )
    return session.execute(query).scalars().first()

# Eliminar producto
@admin_products.delete("/{id}")
async def delete_product(
    id: int,
    session: Session = Depends(get_session)
):
    product = session.query(ProductModel).filter(ProductModel.id == id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Producto no encontrado")

    session.delete(product)
    session.commit()
    return {"message": "Producto eliminado exitosamente"}