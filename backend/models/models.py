from sqlalchemy import Column, Integer, String, Text, ForeignKey, DateTime, Boolean, Numeric
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from sqlalchemy.types import JSON
import uuid
import enum
from sqlalchemy.dialects.postgresql import UUID, ARRAY
from sqlalchemy import Enum as SAEnum

Base = declarative_base()

# =====================
# CATEGORÍAS
# =====================
class Category(Base):
    __tablename__ = 'categories'
    id         = Column(Integer, primary_key=True, index=True)
    name       = Column(String(500), nullable=False, index=True)
    image_url  = Column(String(500), nullable=False)
    is_active  = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    products = relationship("Product", back_populates="category")

# =====================
# MARCAS
# =====================
class Brand(Base):
    __tablename__ = 'brands'
    id         = Column(Integer, primary_key=True, index=True)
    name       = Column(String(500), nullable=False, index=True)
    image_url  = Column(String(500), nullable=False)
    is_active  = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    products = relationship("Product", back_populates="brand")

# =====================
# PRODUCTOS
# =====================
class Product(Base):
    __tablename__ = 'products'
    id                   = Column(Integer, primary_key=True, index=True)
    name                 = Column(String(500), nullable=False, index=True)
    description          = Column(Text, nullable=False)
    technical_sheet_name = Column(String(255), nullable=True)
    image_url            = Column(String(255), nullable=True)
    characteristics      = Column(JSON, default={})
    price                = Column(Numeric(10, 2), nullable=True)
    stock                = Column(Integer, default=0, nullable=False)
    has_variants         = Column(Boolean, default=False, nullable=False)
    is_available_online  = Column(Boolean, default=False, nullable=False)
    max_units_per_order  = Column(Integer, default=10, nullable=False)
    category_id          = Column(Integer, ForeignKey('categories.id'), nullable=False, index=True)
    brand_id             = Column(Integer, ForeignKey('brands.id'), nullable=True)
    is_active            = Column(Boolean, default=True, nullable=False)
    created_at           = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at           = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    category = relationship("Category", back_populates="products")
    brand    = relationship("Brand", back_populates="products")
    variants = relationship("ProductVariant", back_populates="product", cascade="all, delete-orphan")
    views    = relationship("ProductView", back_populates="product", cascade="all, delete-orphan")

# =====================
# VARIANTES DE PRODUCTO
# =====================
class ProductVariant(Base):
    __tablename__ = 'product_variants'
    id         = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey('products.id'), nullable=False, index=True)
    size       = Column(String(20), nullable=True)
    color      = Column(String(50), nullable=True)
    sku        = Column(String(100), nullable=True)
    price      = Column(Numeric(10, 2), nullable=True)
    stock      = Column(Integer, default=0, nullable=False)
    is_active  = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    product = relationship("Product", back_populates="variants")

# =====================
# VISTAS DE PRODUCTO
# =====================
class ProductView(Base):
    __tablename__ = 'product_views'
    id         = Column(Integer, primary_key=True, index=True)
    user_id    = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    viewed_at  = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    user    = relationship("User", back_populates="product_views")
    product = relationship("Product", back_populates="views")

# =====================
# FORMULARIO DE CONTACTO
# =====================
class ContactMessage(Base):
    __tablename__ = 'contact_forms'
    id                = Column(Integer, primary_key=True, index=True)
    sender_first_name = Column(String(255), nullable=False)
    sender_last_name  = Column(String(255), nullable=False)
    sender_email      = Column(String(255), nullable=False)
    sender_phone      = Column(String(15), nullable=False)
    sender_company    = Column(String(255), nullable=False)
    message           = Column(Text, nullable=False)
    is_responded      = Column(Boolean, default=False, nullable=False)
    created_at        = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

# =====================
# GUÍAS
# =====================
class Guide(Base):
    __tablename__ = 'guides'
    id          = Column(Integer, primary_key=True, index=True)
    title       = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    image_url   = Column(String(255), nullable=False)
    file_name   = Column(String(255), nullable=False)
    created_at  = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

# =====================
# VIDEOS
# =====================
class VideoCategory(Base):
    __tablename__ = 'video_categories'
    id         = Column(Integer, primary_key=True, index=True)
    name       = Column(String(255), nullable=False, index=True)
    is_active  = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    videos = relationship("TrainingVideo", back_populates="category", cascade="all, delete-orphan")

class TrainingVideo(Base):
    __tablename__ = 'training_videos'
    id            = Column(Integer, primary_key=True, index=True)
    title         = Column(String(255), nullable=False)
    description   = Column(Text, nullable=True)
    youtube_url   = Column(String(255), nullable=False)
    youtube_id    = Column(String(50), nullable=False)
    thumbnail_url = Column(String(255), nullable=False)
    duration      = Column(String(20), nullable=False)
    is_featured   = Column(Boolean, default=False, nullable=False)
    is_new        = Column(Boolean, default=True, nullable=False)
    is_active     = Column(Boolean, default=True, nullable=False)
    category_id   = Column(Integer, ForeignKey('video_categories.id'), nullable=False)
    created_at    = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    category = relationship("VideoCategory", back_populates="videos")

# =====================
# WEBINARS
# =====================
class Webinar(Base):
    __tablename__ = 'webinars'
    id          = Column(Integer, primary_key=True, index=True)
    title       = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    event_date  = Column(DateTime(timezone=True), nullable=False)
    start_time  = Column(String(10), nullable=False)
    end_time    = Column(String(10), nullable=False)
    is_active   = Column(Boolean, default=True, nullable=False)
    created_at  = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    registrations = relationship("WebinarRegistration", back_populates="webinar", cascade="all, delete-orphan")

class WebinarRegistration(Base):
    __tablename__ = 'webinar_registrations'
    id           = Column(Integer, primary_key=True, index=True)
    webinar_id   = Column(Integer, ForeignKey('webinars.id'), nullable=False)
    first_name   = Column(String(255), nullable=False)
    last_name    = Column(String(255), nullable=False)
    email        = Column(String(255), nullable=False)
    phone        = Column(String(20), nullable=False)
    company      = Column(String(255), nullable=False)
    message      = Column(Text, nullable=True)
    is_responded = Column(Boolean, default=False, nullable=False)
    created_at   = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    webinar = relationship("Webinar", back_populates="registrations")

# =====================
# ENUMS DE USUARIOS
# =====================
class UserRole(str, enum.Enum):
    admin  = "admin"
    client = "client"

class AuthProvider(str, enum.Enum):
    local  = "local"
    google = "google"

# =====================
# USUARIOS
# =====================
class User(Base):
    __tablename__ = 'users'
    id              = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    first_name      = Column(String(100), nullable=True)
    last_name       = Column(String(100), nullable=True)
    email           = Column(String(255), unique=True, nullable=False)
    hashed_password = Column(String(255), nullable=True)
    role            = Column(SAEnum(UserRole), nullable=False, default=UserRole.client)
    auth_provider   = Column(SAEnum(AuthProvider), nullable=False, default=AuthProvider.local)
    google_id       = Column(String(255), unique=True, nullable=True)
    avatar_url      = Column(String(500), nullable=True)
    phone           = Column(String(15), nullable=True)
    dni             = Column(String(20), nullable=True)
    is_active       = Column(Boolean, default=True, nullable=False)
    email_verified  = Column(Boolean, default=False, nullable=False)
    created_at      = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at      = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    reset_tokens  = relationship("PasswordResetToken", back_populates="user")
    orders        = relationship("Order", back_populates="client")
    notifications = relationship("Notification", back_populates="user")
    product_views = relationship("ProductView", back_populates="user")
    cart          = relationship("Cart", back_populates="user", uselist=False)

# =====================
# TOKENS DE RECUPERACIÓN
# =====================
class PasswordResetToken(Base):
    __tablename__ = 'password_reset_tokens'
    id         = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id    = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    token      = Column(String(255), unique=True, nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=False)
    used       = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    user = relationship("User", back_populates="reset_tokens")

# =====================
# ENUMS DE ÓRDENES Y PAGOS
# =====================
class OrderStatus(str, enum.Enum):
    pendiente  = "pendiente"
    confirmado = "confirmado"
    listo      = "listo"
    entregado  = "entregado"
    cancelado  = "cancelado"

class PaymentStatus(str, enum.Enum):
    pendiente   = "pendiente"
    aprobado    = "aprobado"
    rechazado   = "rechazado"
    reembolsado = "reembolsado"

# =====================
# ÓRDENES
# =====================
class Order(Base):
    __tablename__ = 'orders'
    id            = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    client_id     = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    status        = Column(SAEnum(OrderStatus), default=OrderStatus.pendiente, nullable=False)
    total_amount  = Column(Numeric(10, 2), nullable=False)
    notes         = Column(Text, nullable=True)
    admin_notes   = Column(Text, nullable=True)
    confirmed_at  = Column(DateTime(timezone=True), nullable=True)
    ready_at      = Column(DateTime(timezone=True), nullable=True)
    delivered_at  = Column(DateTime(timezone=True), nullable=True)
    cancelled_at  = Column(DateTime(timezone=True), nullable=True)
    cancel_reason = Column(Text, nullable=True)
    created_at    = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at    = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    client   = relationship("User", back_populates="orders")
    items    = relationship("OrderItem", back_populates="order", cascade="all, delete-orphan")
    payments = relationship("Payment", back_populates="order")

# =====================
# ITEMS DE ORDEN
# =====================
class OrderItem(Base):
    __tablename__ = 'order_items'
    id         = Column(Integer, primary_key=True, index=True)
    order_id   = Column(UUID(as_uuid=True), ForeignKey("orders.id"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    variant_id = Column(Integer, ForeignKey("product_variants.id"), nullable=True)
    quantity   = Column(Integer, nullable=False)
    unit_price = Column(Numeric(10, 2), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    order   = relationship("Order", back_populates="items")
    product = relationship("Product")
    variant = relationship("ProductVariant")

# =====================
# PAGOS
# =====================
class Payment(Base):
    __tablename__ = 'payments'
    id              = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    order_id        = Column(UUID(as_uuid=True), ForeignKey("orders.id"), nullable=False)
    mp_payment_id   = Column(String(255), nullable=True)
    mp_token        = Column(String(255), nullable=True)
    amount          = Column(Numeric(10, 2), nullable=False)
    currency        = Column(String(3), default="PEN", nullable=False)
    status          = Column(SAEnum(PaymentStatus), default=PaymentStatus.pendiente, nullable=False)
    payment_method  = Column(String(50), nullable=True)
    error_message   = Column(Text, nullable=True)
    paid_at         = Column(DateTime(timezone=True), nullable=True)
    created_at      = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    order = relationship("Order", back_populates="payments")

# =====================
# NOTIFICACIONES
# =====================
class NotificationType(str, enum.Enum):
    pedido_nuevo      = "pedido_nuevo"
    pedido_pendiente  = "pedido_pendiente"
    pedido_confirmado = "pedido_confirmado"
    pedido_listo      = "pedido_listo"
    pedido_entregado  = "pedido_entregado"
    pedido_cancelado  = "pedido_cancelado"
    cotizacion_nueva  = "cotizacion_nueva"

class Notification(Base):
    __tablename__ = 'notifications'
    id             = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id        = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    type           = Column(SAEnum(NotificationType), nullable=False)
    title          = Column(String(255), nullable=False)
    message        = Column(Text, nullable=False)
    reference_id   = Column(UUID(as_uuid=True), nullable=True)
    reference_type = Column(String(50), nullable=True)
    is_read        = Column(Boolean, default=False, nullable=False)
    read_at        = Column(DateTime(timezone=True), nullable=True)
    created_at     = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    user = relationship("User", back_populates="notifications")

# =====================
# PUBLICACIONES SOCIALES
# =====================
class PostStatus(str, enum.Enum):
    borrador  = "borrador"
    publicado = "publicado"
    error     = "error"

class SocialPost(Base):
    __tablename__ = 'social_posts'
    id                   = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    product_id           = Column(Integer, ForeignKey("products.id"), nullable=True)
    created_by           = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    ai_title             = Column(Text, nullable=True)
    ai_description       = Column(Text, nullable=True)
    ai_hashtags          = Column(ARRAY(String), nullable=True)
    image_url            = Column(String(500), nullable=True)
    status               = Column(SAEnum(PostStatus), default=PostStatus.borrador, nullable=False)
    meta_post_id         = Column(String(255), nullable=True)
    facebook_published   = Column(Boolean, default=False, nullable=False)
    instagram_published  = Column(Boolean, default=False, nullable=False)
    published_at         = Column(DateTime(timezone=True), nullable=True)
    error_message        = Column(Text, nullable=True)
    created_at           = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at           = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    product    = relationship("Product")
    created_by_user = relationship("User")

# =====================
# COTIZACIONES B2B
# =====================
class QuoteStatus(str, enum.Enum):
    pendiente   = "pendiente"
    en_proceso  = "en_proceso"
    enviada     = "enviada"
    aceptada    = "aceptada"
    rechazada   = "rechazada"

class BulkQuoteRequest(Base):
    __tablename__ = 'bulk_quote_requests'
    id                 = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    contact_form_id    = Column(Integer, ForeignKey("contact_forms.id"), nullable=False)
    assigned_admin_id  = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=True)
    status             = Column(SAEnum(QuoteStatus), default=QuoteStatus.pendiente, nullable=False)
    ai_generated_pdf   = Column(String(500), nullable=True)
    ai_notes           = Column(Text, nullable=True)
    admin_notes        = Column(Text, nullable=True)
    total_estimated    = Column(Numeric(10, 2), nullable=True)
    sent_at            = Column(DateTime(timezone=True), nullable=True)
    created_at         = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at         = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    contact_form   = relationship("ContactMessage")
    assigned_admin = relationship("User")
    items          = relationship("BulkQuoteItem", back_populates="quote", cascade="all, delete-orphan")
    
# =====================
# ITEMS DE COTIZACIÓN B2B
# =====================
class BulkQuoteItem(Base):
    __tablename__ = 'bulk_quote_items'
    id            = Column(Integer, primary_key=True, index=True)
    quote_id      = Column(UUID(as_uuid=True), ForeignKey("bulk_quote_requests.id", ondelete="CASCADE"), nullable=False, index=True)
    product_id    = Column(Integer, ForeignKey("products.id"), nullable=False, index=True)
    product_name  = Column(String(500), nullable=False)
    quantity      = Column(Integer, nullable=False)
    unit_price    = Column(Numeric(10, 2), nullable=True)   # precio neto congelado (sin IGV)
    created_at    = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    quote   = relationship("BulkQuoteRequest", back_populates="items")
    product = relationship("Product")

# =====================
# CARRITO
# =====================
class Cart(Base):
    __tablename__ = 'carts'
    id         = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id    = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False, unique=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    user  = relationship("User", back_populates="cart")
    items = relationship("CartItem", back_populates="cart", cascade="all, delete-orphan")

class CartItem(Base):
    __tablename__ = 'cart_items'
    id         = Column(Integer, primary_key=True, index=True)
    cart_id    = Column(UUID(as_uuid=True), ForeignKey("carts.id"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    variant_id = Column(Integer, ForeignKey("product_variants.id"), nullable=True)
    quantity   = Column(Integer, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    cart    = relationship("Cart", back_populates="items")
    product = relationship("Product")
    variant = relationship("ProductVariant")

# =====================
# HISTORIAL DE COMPRAS (desnormalizado para recomendaciones)
# =====================
class PurchaseHistory(Base):
    __tablename__ = 'purchase_history'
    id           = Column(Integer, primary_key=True, index=True)
    user_id      = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False, index=True)
    product_id   = Column(Integer, ForeignKey("products.id"), nullable=False, index=True)
    category_id  = Column(Integer, ForeignKey("categories.id"), nullable=False, index=True)
    brand_id     = Column(Integer, ForeignKey("brands.id"), nullable=True, index=True)
    quantity     = Column(Integer, nullable=False)
    purchased_at = Column(DateTime(timezone=True), nullable=False)

    user     = relationship("User")
    product  = relationship("Product")
    category = relationship("Category")
    brand    = relationship("Brand")

# =====================
# CONTROL DE TOKENS GEMINI
# =====================
class GeminiTokenUsage(Base):
    __tablename__ = 'gemini_token_usage'
    id           = Column(Integer, primary_key=True, index=True)
    date         = Column(DateTime(timezone=True), server_default=func.now(), nullable=False, index=True)
    tokens_used  = Column(Integer, default=0, nullable=False)
    request_type = Column(String(50), nullable=True)