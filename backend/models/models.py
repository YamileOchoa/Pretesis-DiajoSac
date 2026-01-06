from sqlalchemy import Column, Integer, String, Text, ForeignKey, DateTime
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


class Guide(Base):
    __tablename__ = 'guides'
    
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    image_url = Column(String(255), nullable=False)
    file_name = Column(String(255), nullable=False)
    created_at = Column(DateTime, default=func.now(), nullable=False)