"""
Cleaning schedule model for housekeeping.
"""
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional
from datetime import datetime, timezone
import uuid


class CleaningSchedule(BaseModel):
    """Cleaning schedule model with multi-tenancy support."""
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    hotel_id: str  # Multi-tenancy
    room_id: str
    room_number: str
    scheduled_date: datetime
    status: str = "PENDENTE"  # PENDENTE, CONCLUÍDO
    cleaning_type: str = "CHECKOUT"  # CHECKOUT, OCCUPIED, MANUAL
    assigned_to: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class CleaningScheduleCreate(BaseModel):
    """Schema for creating a new cleaning schedule."""
    room_id: str
    scheduled_date: datetime
    cleaning_type: str = "MANUAL"
    assigned_to: Optional[str] = None


class CleaningStatusUpdate(BaseModel):
    """Schema for updating cleaning schedule status."""
    status: str
