"""
Reservation model for future bookings.
"""
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional
from datetime import datetime, timezone
import uuid


class Reservation(BaseModel):
    """Reservation model with multi-tenancy support."""
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    hotel_id: str  # Multi-tenancy
    guest_id: str
    guest_name: str
    room_id: str
    room_number: str
    reservation_date: datetime
    reservation_date_formatted: str = ""
    estimated_arrival_time: Optional[str] = "14:00"
    notes: Optional[str] = None
    status: str = "ATIVA"  # ATIVA, CONFIRMADA, CANCELADA
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class ReservationCreate(BaseModel):
    """Schema for creating a new reservation."""
    guest_id: str
    room_id: str
    reservation_date: datetime
    estimated_arrival_time: Optional[str] = "14:00"
    notes: Optional[str] = None


class ReservationCancel(BaseModel):
    """Schema for canceling a reservation."""
    reservation_id: str
