from sqlalchemy import Column, Integer, String, Text, ForeignKey, DateTime, Boolean
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from sqlalchemy.types import JSON

Base = declarative_base()

# =====================
# Modelos de Base de Datos (SQLAlchemy)
# =====================

class Category(Base):
    __tablename__ = 'categories'
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False, index=True)
    image_url = Column(String(255), nullable=False)
    
    products = relationship("Product", back_populates="category", cascade="all, delete-orphan")

class Brand(Base):
    __tablename__ = 'brands'
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False, index=True)
    image_url = Column(String(255), nullable=False)
    
    products = relationship("Product", back_populates="brand", cascade="all, delete-orphan")

class Product(Base):
    __tablename__ = 'products'
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False, index=True)
    description = Column(Text, nullable=False)
    technical_sheet_name = Column(String(255), nullable=False)
    image_url = Column(String(255), nullable=False)
    characteristics = Column(JSON, nullable=False)
    category_id = Column(Integer, ForeignKey('categories.id'), nullable=False, index=True)
    brand_id = Column(Integer, ForeignKey('brands.id'), nullable=False, index=True)

    category = relationship("Category", back_populates="products")
    brand = relationship("Brand", back_populates="products")



class ContactMessage(Base):
    __tablename__ = 'contact_forms'
    id = Column(Integer, primary_key=True, index=True)
    sender_first_name = Column(String(255), nullable=False)
    sender_last_name = Column(String(255), nullable=False)
    sender_email = Column(String(255), nullable=False)
    sender_phone = Column(String(9), nullable=False)
    sender_company = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    created_at = Column(DateTime, default=func.now(), nullable=False)
    is_responded = Column(Boolean, default=False, nullable=False)

class Guide(Base):
    __tablename__ = 'guides'
    
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    image_url = Column(String(255), nullable=False)
    file_name = Column(String(255), nullable=False)
    created_at = Column(DateTime, default=func.now(), nullable=False)

# =====================
# CAPACITACIONES / VIDEOS
# =====================

class VideoCategory(Base):
    __tablename__ = 'video_categories'

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False, index=True)

    is_active = Column(Integer, default=1)
    created_at = Column(DateTime, default=func.now(), nullable=False)

    videos = relationship(
        "TrainingVideo",
        back_populates="category",
        cascade="all, delete-orphan"
    )


class TrainingVideo(Base):
    __tablename__ = 'training_videos'
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    youtube_url = Column(String(255), nullable=False)
    youtube_id = Column(String(50), nullable=False)
    thumbnail_url = Column(String(255), nullable=False)
    duration = Column(String(20), nullable=False)  
    is_featured = Column(Integer, default=0)
    is_new = Column(Integer, default=1)
    is_active = Column(Integer, default=1)
    category_id = Column(Integer, ForeignKey('video_categories.id'), nullable=False)
    created_at = Column(DateTime, default=func.now(), nullable=False)
    
    category = relationship("VideoCategory", back_populates="videos")


# =====================
# WEBINARS
# =====================

class Webinar(Base):
    __tablename__ = 'webinars'

    id = Column(Integer, primary_key=True, index=True)

    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)

    event_date = Column(DateTime, nullable=False)
    start_time = Column(String(10), nullable=False)
    end_time = Column(String(10), nullable=False)

    is_active = Column(Integer, default=1)
    created_at = Column(DateTime, default=func.now(), nullable=False)

    registrations = relationship(
        "WebinarRegistration",
        back_populates="webinar",
        cascade="all, delete-orphan"
    )


class WebinarRegistration(Base):
    __tablename__ = 'webinar_registrations'

    id = Column(Integer, primary_key=True, index=True)

    webinar_id = Column(Integer, ForeignKey('webinars.id'), nullable=False)

    first_name = Column(String(255), nullable=False)
    last_name = Column(String(255), nullable=False)

    email = Column(String(255), nullable=False)
    phone = Column(String(20), nullable=False)
    company = Column(String(255), nullable=False)

    message = Column(Text, nullable=True)

    created_at = Column(DateTime, default=func.now(), nullable=False)
    is_responded = Column(Boolean, default=False, nullable=False)

    webinar = relationship("Webinar", back_populates="registrations")

# =====================
# ADMIN
# =====================
class AdminUser(Base):
    __tablename__ = 'admin_users'
    id              = Column(Integer, primary_key=True, index=True)
    username        = Column(String(100), unique=True, nullable=False)
    email           = Column(String(255), unique=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    is_active       = Column(Integer, default=1)
    created_at      = Column(DateTime, default=func.now(), nullable=False)