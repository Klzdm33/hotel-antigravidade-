"""
Booking model for hotel bookings (check-in/check-out).
"""
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional
from datetime import datetime, timezone
import uuid


class Booking(BaseModel):
    """Booking model with multi-tenancy support."""
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    hotel_id: str  # Multi-tenancy
    guest_id: str
    guest_name: str
    room_id: str
    room_number: str
    check_in: datetime
    check_in_time: str = ""
    check_in_by: Optional[str] = None  # User who did check-in
    check_in_by_name: Optional[str] = None
    check_out: Optional[datetime] = None
    check_out_time: Optional[str] = None
    check_out_by: Optional[str] = None  # User who did check-out
    check_out_by_name: Optional[str] = None
    payment_method: str
    total_amount: float
    days_stayed: int = 1
    extra_day_charge: float = 0.0
    status: str = "ATIVO"  # ATIVO, FINALIZADO
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class CheckInRequest(BaseModel):
    """Schema for check-in request."""
    guest_id: str
    room_id: str
    payment_method: str


class CheckOutRequest(BaseModel):
    """Schema for check-out request."""
    booking_id: str
