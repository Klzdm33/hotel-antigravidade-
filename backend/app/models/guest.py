"""
Guest model for hotel guests.
"""
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional
from datetime import datetime, timezone
import uuid


class Guest(BaseModel):
    """Guest model with multi-tenancy support."""
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    hotel_id: str  # Multi-tenancy
    name: str
    phone: str
    cpf: str
    email: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class GuestCreate(BaseModel):
    """Schema for creating a new guest."""
    name: str
    phone: str
    cpf: str
    email: Optional[str] = None


class GuestUpdate(BaseModel):
    """Schema for updating guest information."""
    name: Optional[str] = None
    phone: Optional[str] = None
    cpf: Optional[str] = None
    email: Optional[str] = None
