"""
Room model for hotel rooms management.
"""
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional
from datetime import datetime, timezone
import uuid


class Room(BaseModel):
    """Room model with multi-tenancy support."""
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    hotel_id: str  # Multi-tenancy
    number: str
    type: str  # SOLTEIRO or CASAL
    has_ac: bool
    beds: int
    has_fridge: bool
    price: float
    status: str = "DISPONÍVEL"  # DISPONÍVEL, OCUPADO, EM LIMPEZA, MANUTENÇÃO
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class RoomCreate(BaseModel):
    """Schema for creating a new room."""
    number: str
    type: str
    has_ac: bool
    beds: int
    has_fridge: bool
    price: float


class RoomStatusUpdate(BaseModel):
    """Schema for updating room status."""
    status: str


class RoomUpdate(BaseModel):
    """Schema for updating room details."""
    number: Optional[str] = None
    type: Optional[str] = None
    has_ac: Optional[bool] = None
    beds: Optional[int] = None
    has_fridge: Optional[bool] = None
    price: Optional[float] = None
