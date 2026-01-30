"""
Hotels router for hotel/tenant management.
"""
from fastapi import APIRouter, HTTPException, Depends
from datetime import datetime, timezone
from typing import List

from ..database import db
from ..dependencies import get_current_user, require_manager, get_hotel_id
from ..models.user import User
from ..models.hotel import Hotel, HotelUpdate, OnboardingComplete

router = APIRouter(prefix="/hotels", tags=["Hotels"])


@router.get("/me", response_model=Hotel)
async def get_my_hotel(current_user: User = Depends(get_current_user)):
    """Get current user's hotel information."""
    hotel = await db.hotels.find_one({"id": current_user.hotel_id}, {"_id": 0})
    if not hotel:
        raise HTTPException(status_code=404, detail="Hotel não encontrado")
    
    # Convert datetime strings
    for field in ['created_at', 'updated_at', 'trial_ends_at', 'current_period_end']:
        if hotel.get(field) and isinstance(hotel[field], str):
            hotel[field] = datetime.fromisoformat(hotel[field])
    
    return Hotel(**hotel)


@router.patch("/me", response_model=Hotel)
async def update_my_hotel(
    hotel_data: HotelUpdate,
    current_user: User = Depends(require_manager)
):
    """Update current user's hotel information (manager only)."""
    hotel = await db.hotels.find_one({"id": current_user.hotel_id}, {"_id": 0})
    if not hotel:
        raise HTTPException(status_code=404, detail="Hotel não encontrado")
    
    update_data = {k: v for k, v in hotel_data.model_dump().items() if v is not None}
    if update_data:
        update_data['updated_at'] = datetime.now(timezone.utc).isoformat()
        await db.hotels.update_one(
            {"id": current_user.hotel_id},
            {"$set": update_data}
        )
        hotel.update(update_data)
    
    # Convert datetime strings
    for field in ['created_at', 'updated_at', 'trial_ends_at', 'current_period_end']:
        if hotel.get(field) and isinstance(hotel[field], str):
            hotel[field] = datetime.fromisoformat(hotel[field])
    
    return Hotel(**hotel)


@router.post("/onboarding", response_model=Hotel)
async def complete_onboarding(
    onboarding_data: OnboardingComplete,
    current_user: User = Depends(require_manager)
):
    """Complete hotel onboarding process."""
    hotel = await db.hotels.find_one({"id": current_user.hotel_id}, {"_id": 0})
    if not hotel:
        raise HTTPException(status_code=404, detail="Hotel não encontrado")
    
    update_data = {k: v for k, v in onboarding_data.model_dump().items() if v is not None}
    update_data['onboarding_completed'] = True
    update_data['updated_at'] = datetime.now(timezone.utc).isoformat()
    
    await db.hotels.update_one(
        {"id": current_user.hotel_id},
        {"$set": update_data}
    )
    hotel.update(update_data)
    
    # Convert datetime strings
    for field in ['created_at', 'updated_at', 'trial_ends_at', 'current_period_end']:
        if hotel.get(field) and isinstance(hotel[field], str):
            hotel[field] = datetime.fromisoformat(hotel[field])
    
    return Hotel(**hotel)
