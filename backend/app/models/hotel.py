"""
Hotel/Tenant model for multi-tenancy.
"""
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import Optional
from datetime import datetime, timezone, timedelta
import uuid


class Hotel(BaseModel):
    """Hotel/Tenant model."""
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    slug: str  # For subdomain/URL identification
    cnpj: str = ""
    email: str = ""
    phone: str = ""
    address: str = ""
    
    # Subscription
    plan: str = "trial"  # trial, basic, pro, enterprise
    trial_ends_at: Optional[datetime] = Field(default_factory=lambda: datetime.now(timezone.utc) + timedelta(days=14))
    
    # Billing / Stripe
    stripe_customer_id: Optional[str] = None
    stripe_subscription_id: Optional[str] = None
    subscription_status: str = "active"  # active, past_due, canceled, trialing, incomplete
    current_period_end: Optional[datetime] = None
    cancel_at_period_end: bool = False
    
    # Status
    is_active: bool = True
    onboarding_completed: bool = False
    
    # Timestamps
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class HotelCreate(BaseModel):
    """Schema for creating a new hotel."""
    name: str
    slug: str
    email: Optional[str] = None
    phone: Optional[str] = None


class HotelUpdate(BaseModel):
    """Schema for updating hotel information."""
    name: Optional[str] = None
    cnpj: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None


class OnboardingComplete(BaseModel):
    """Schema for completing onboarding."""
    cnpj: Optional[str] = None
    address: Optional[str] = None
    phone: Optional[str] = None
