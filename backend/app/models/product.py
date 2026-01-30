"""
Product and Sale models for hotel store/minibar.
"""
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional
from datetime import datetime, timezone
import uuid


class Product(BaseModel):
    """Product model with multi-tenancy support."""
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    hotel_id: str  # Multi-tenancy
    name: str
    price: float
    category: str
    stock: int
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class ProductCreate(BaseModel):
    """Schema for creating a new product."""
    name: str
    price: float
    category: str
    stock: int


class ProductUpdate(BaseModel):
    """Schema for updating product information."""
    name: Optional[str] = None
    price: Optional[float] = None
    category: Optional[str] = None
    stock: Optional[int] = None


class Sale(BaseModel):
    """Sale model with multi-tenancy support."""
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    hotel_id: str  # Multi-tenancy
    product_id: str
    product_name: str
    quantity: int
    unit_price: float
    total: float
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class SaleCreate(BaseModel):
    """Schema for creating a new sale."""
    product_id: str
    quantity: int
