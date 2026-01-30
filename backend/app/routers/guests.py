"""
Guests router for guest management.
"""
from fastapi import APIRouter, HTTPException, Depends
from datetime import datetime
from typing import List

from ..database import db
from ..dependencies import get_current_user, require_manager, get_hotel_id
from ..models.user import User
from ..models.guest import Guest, GuestCreate, GuestUpdate

router = APIRouter(prefix="/guests", tags=["Guests"])


@router.get("", response_model=List[Guest])
async def get_guests(
    current_user: User = Depends(get_current_user),
    hotel_id: str = Depends(get_hotel_id)
):
    """Get all guests for current hotel."""
    guests = await db.guests.find({"hotel_id": hotel_id}, {"_id": 0}).to_list(1000)
    for guest in guests:
        if isinstance(guest.get('created_at'), str):
            guest['created_at'] = datetime.fromisoformat(guest['created_at'])
    return guests


@router.post("", response_model=Guest)
async def create_guest(
    guest_data: GuestCreate,
    current_user: User = Depends(get_current_user),
    hotel_id: str = Depends(get_hotel_id)
):
    """Create a new guest."""
    guest = Guest(hotel_id=hotel_id, **guest_data.model_dump())
    doc = guest.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.guests.insert_one(doc)
    return guest


@router.get("/{guest_id}", response_model=Guest)
async def get_guest(
    guest_id: str,
    current_user: User = Depends(get_current_user),
    hotel_id: str = Depends(get_hotel_id)
):
    """Get a specific guest."""
    guest = await db.guests.find_one({"id": guest_id, "hotel_id": hotel_id}, {"_id": 0})
    if not guest:
        raise HTTPException(status_code=404, detail="Cliente não encontrado")
    if isinstance(guest.get('created_at'), str):
        guest['created_at'] = datetime.fromisoformat(guest['created_at'])
    return Guest(**guest)


@router.patch("/{guest_id}", response_model=Guest)
async def update_guest(
    guest_id: str,
    guest_data: GuestUpdate,
    current_user: User = Depends(require_manager),
    hotel_id: str = Depends(get_hotel_id)
):
    """Update guest information (manager only)."""
    guest = await db.guests.find_one({"id": guest_id, "hotel_id": hotel_id}, {"_id": 0})
    if not guest:
        raise HTTPException(status_code=404, detail="Cliente não encontrado")
    
    update_data = {k: v for k, v in guest_data.model_dump().items() if v is not None}
    if update_data:
        await db.guests.update_one(
            {"id": guest_id, "hotel_id": hotel_id},
            {"$set": update_data}
        )
        guest.update(update_data)
    
    if isinstance(guest.get('created_at'), str):
        guest['created_at'] = datetime.fromisoformat(guest['created_at'])
    return Guest(**guest)


@router.delete("/{guest_id}")
async def delete_guest(
    guest_id: str,
    current_user: User = Depends(require_manager),
    hotel_id: str = Depends(get_hotel_id)
):
    """Delete a guest (manager only)."""
    # Check if guest has active bookings
    active_booking = await db.bookings.find_one({
        "guest_id": guest_id,
        "hotel_id": hotel_id,
        "status": "ATIVO"
    })
    if active_booking:
        raise HTTPException(status_code=400, detail="Não é possível excluir cliente com reserva ativa")
    
    result = await db.guests.delete_one({"id": guest_id, "hotel_id": hotel_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Cliente não encontrado")
    
    return {"message": "Cliente excluído com sucesso"}
