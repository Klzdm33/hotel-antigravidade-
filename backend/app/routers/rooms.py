"""
Rooms router for room management.
"""
from fastapi import APIRouter, HTTPException, Depends
from datetime import datetime
from typing import List

from ..database import db
from ..dependencies import get_current_user, require_manager, get_hotel_id
from ..models.user import User
from ..models.room import Room, RoomCreate, RoomStatusUpdate, RoomUpdate

router = APIRouter(prefix="/rooms", tags=["Rooms"])


@router.get("", response_model=List[Room])
async def get_rooms(
    current_user: User = Depends(get_current_user),
    hotel_id: str = Depends(get_hotel_id)
):
    """Get all rooms for current hotel."""
    rooms = await db.rooms.find({"hotel_id": hotel_id}, {"_id": 0}).to_list(1000)
    for room in rooms:
        if isinstance(room.get('created_at'), str):
            room['created_at'] = datetime.fromisoformat(room['created_at'])
    return rooms


@router.post("", response_model=Room)
async def create_room(
    room_data: RoomCreate,
    current_user: User = Depends(require_manager),
    hotel_id: str = Depends(get_hotel_id)
):
    """Create a new room (manager only)."""
    # Check for duplicate room number in this hotel
    existing = await db.rooms.find_one({
        "hotel_id": hotel_id,
        "number": room_data.number
    })
    if existing:
        raise HTTPException(status_code=400, detail="Número de quarto já existe")
    
    room = Room(hotel_id=hotel_id, **room_data.model_dump())
    doc = room.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.rooms.insert_one(doc)
    return room


@router.patch("/{room_id}/status", response_model=Room)
async def update_room_status(
    room_id: str,
    status_data: RoomStatusUpdate,
    current_user: User = Depends(get_current_user),
    hotel_id: str = Depends(get_hotel_id)
):
    """Update room status."""
    room = await db.rooms.find_one({"id": room_id, "hotel_id": hotel_id}, {"_id": 0})
    if not room:
        raise HTTPException(status_code=404, detail="Quarto não encontrado")
    
    await db.rooms.update_one(
        {"id": room_id, "hotel_id": hotel_id},
        {"$set": {"status": status_data.status}}
    )
    room['status'] = status_data.status
    if isinstance(room.get('created_at'), str):
        room['created_at'] = datetime.fromisoformat(room['created_at'])
    return Room(**room)


@router.patch("/{room_id}", response_model=Room)
async def update_room(
    room_id: str,
    room_data: RoomUpdate,
    current_user: User = Depends(require_manager),
    hotel_id: str = Depends(get_hotel_id)
):
    """Update room details (manager only)."""
    room = await db.rooms.find_one({"id": room_id, "hotel_id": hotel_id}, {"_id": 0})
    if not room:
        raise HTTPException(status_code=404, detail="Quarto não encontrado")
    
    update_data = {k: v for k, v in room_data.model_dump().items() if v is not None}
    if update_data:
        await db.rooms.update_one(
            {"id": room_id, "hotel_id": hotel_id},
            {"$set": update_data}
        )
        room.update(update_data)
    
    if isinstance(room.get('created_at'), str):
        room['created_at'] = datetime.fromisoformat(room['created_at'])
    return Room(**room)


@router.delete("/{room_id}")
async def delete_room(
    room_id: str,
    current_user: User = Depends(require_manager),
    hotel_id: str = Depends(get_hotel_id)
):
    """Delete a room (manager only)."""
    # Check if room has active bookings
    active_booking = await db.bookings.find_one({
        "room_id": room_id,
        "hotel_id": hotel_id,
        "status": "ATIVO"
    })
    if active_booking:
        raise HTTPException(status_code=400, detail="Não é possível excluir quarto com reserva ativa")
    
    result = await db.rooms.delete_one({"id": room_id, "hotel_id": hotel_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Quarto não encontrado")
    return {"message": "Quarto excluído"}
