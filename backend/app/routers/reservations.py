"""
Reservations router for future booking management.
"""
from fastapi import APIRouter, HTTPException, Depends
from datetime import datetime
from typing import List

from ..database import db
from ..dependencies import get_current_user, get_hotel_id
from ..models.user import User
from ..models.reservation import Reservation, ReservationCreate, ReservationCancel

router = APIRouter(prefix="/reservations", tags=["Reservations"])


@router.get("", response_model=List[Reservation])
async def get_reservations(
    current_user: User = Depends(get_current_user),
    hotel_id: str = Depends(get_hotel_id)
):
    """Get all reservations for current hotel."""
    reservations = await db.reservations.find(
        {"hotel_id": hotel_id}, {"_id": 0}
    ).sort("reservation_date", 1).to_list(1000)
    
    for res in reservations:
        if isinstance(res.get('created_at'), str):
            res['created_at'] = datetime.fromisoformat(res['created_at'])
        if isinstance(res.get('reservation_date'), str):
            res['reservation_date'] = datetime.fromisoformat(res['reservation_date'])
    return reservations


@router.post("", response_model=Reservation)
async def create_reservation(
    reservation_data: ReservationCreate,
    current_user: User = Depends(get_current_user),
    hotel_id: str = Depends(get_hotel_id)
):
    """Create a new reservation."""
    guest = await db.guests.find_one(
        {"id": reservation_data.guest_id, "hotel_id": hotel_id}, {"_id": 0}
    )
    if not guest:
        raise HTTPException(status_code=404, detail="Cliente não encontrado")
    
    room = await db.rooms.find_one(
        {"id": reservation_data.room_id, "hotel_id": hotel_id}, {"_id": 0}
    )
    if not room:
        raise HTTPException(status_code=404, detail="Quarto não encontrado")
    
    # Check for existing reservation on same date for same room
    res_date = reservation_data.reservation_date
    existing = await db.reservations.find_one({
        "hotel_id": hotel_id,
        "room_id": reservation_data.room_id,
        "reservation_date": res_date.isoformat(),
        "status": {"$in": ["ATIVA", "CONFIRMADA"]}
    })
    if existing:
        raise HTTPException(status_code=400, detail="Já existe reserva para este quarto nesta data")
    
    reservation = Reservation(
        hotel_id=hotel_id,
        guest_id=reservation_data.guest_id,
        guest_name=guest['name'],
        room_id=reservation_data.room_id,
        room_number=room['number'],
        reservation_date=reservation_data.reservation_date,
        reservation_date_formatted=reservation_data.reservation_date.strftime("%d/%m/%Y"),
        estimated_arrival_time=reservation_data.estimated_arrival_time,
        notes=reservation_data.notes
    )
    
    doc = reservation.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['reservation_date'] = doc['reservation_date'].isoformat()
    
    await db.reservations.insert_one(doc)
    return reservation


@router.post("/cancel")
async def cancel_reservation(
    cancel_data: ReservationCancel,
    current_user: User = Depends(get_current_user),
    hotel_id: str = Depends(get_hotel_id)
):
    """Cancel a reservation."""
    reservation = await db.reservations.find_one(
        {"id": cancel_data.reservation_id, "hotel_id": hotel_id}, {"_id": 0}
    )
    if not reservation:
        raise HTTPException(status_code=404, detail="Reserva não encontrada")
    
    if reservation['status'] == "CANCELADA":
        raise HTTPException(status_code=400, detail="Reserva já cancelada")
    
    await db.reservations.update_one(
        {"id": cancel_data.reservation_id, "hotel_id": hotel_id},
        {"$set": {"status": "CANCELADA"}}
    )
    
    return {"message": "Reserva cancelada com sucesso"}


@router.patch("/{reservation_id}/confirm")
async def confirm_reservation(
    reservation_id: str,
    current_user: User = Depends(get_current_user),
    hotel_id: str = Depends(get_hotel_id)
):
    """Confirm a reservation."""
    reservation = await db.reservations.find_one(
        {"id": reservation_id, "hotel_id": hotel_id}, {"_id": 0}
    )
    if not reservation:
        raise HTTPException(status_code=404, detail="Reserva não encontrada")
    
    await db.reservations.update_one(
        {"id": reservation_id, "hotel_id": hotel_id},
        {"$set": {"status": "CONFIRMADA"}}
    )
    
    return {"message": "Reserva confirmada com sucesso"}
