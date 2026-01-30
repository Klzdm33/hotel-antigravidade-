"""
Bookings router for check-in/check-out management.
"""
from fastapi import APIRouter, HTTPException, Depends
from datetime import datetime, timezone
from typing import List

from ..database import db
from ..dependencies import get_current_user, get_hotel_id
from ..models.user import User
from ..models.booking import Booking, CheckInRequest, CheckOutRequest
from ..models.cleaning import CleaningSchedule

router = APIRouter(prefix="/bookings", tags=["Bookings"])


@router.get("", response_model=List[Booking])
async def get_bookings(
    current_user: User = Depends(get_current_user),
    hotel_id: str = Depends(get_hotel_id)
):
    """Get all bookings for current hotel."""
    bookings = await db.bookings.find(
        {"hotel_id": hotel_id}, {"_id": 0}
    ).sort("created_at", -1).to_list(1000)
    
    for booking in bookings:
        if isinstance(booking.get('created_at'), str):
            booking['created_at'] = datetime.fromisoformat(booking['created_at'])
        if isinstance(booking.get('check_in'), str):
            booking['check_in'] = datetime.fromisoformat(booking['check_in'])
        if booking.get('check_out') and isinstance(booking['check_out'], str):
            booking['check_out'] = datetime.fromisoformat(booking['check_out'])
    return bookings


@router.post("/checkin", response_model=Booking)
async def check_in(
    checkin_data: CheckInRequest,
    current_user: User = Depends(get_current_user),
    hotel_id: str = Depends(get_hotel_id)
):
    """Perform check-in for a guest."""
    guest = await db.guests.find_one(
        {"id": checkin_data.guest_id, "hotel_id": hotel_id}, {"_id": 0}
    )
    if not guest:
        raise HTTPException(status_code=404, detail="Cliente não encontrado")
    
    room = await db.rooms.find_one(
        {"id": checkin_data.room_id, "hotel_id": hotel_id}, {"_id": 0}
    )
    if not room:
        raise HTTPException(status_code=404, detail="Quarto não encontrado")
    
    if room['status'] != "DISPONÍVEL":
        raise HTTPException(status_code=400, detail="Quarto não está disponível")
    
    check_in_datetime = datetime.now(timezone.utc)
    booking = Booking(
        hotel_id=hotel_id,
        guest_id=checkin_data.guest_id,
        guest_name=guest['name'],
        room_id=checkin_data.room_id,
        room_number=room['number'],
        check_in=check_in_datetime,
        check_in_time=check_in_datetime.strftime("%d/%m/%Y às %H:%M"),
        check_in_by=current_user.id,
        check_in_by_name=current_user.name,
        payment_method=checkin_data.payment_method,
        total_amount=room['price']
    )
    
    doc = booking.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['check_in'] = doc['check_in'].isoformat()
    
    await db.bookings.insert_one(doc)
    await db.rooms.update_one(
        {"id": checkin_data.room_id, "hotel_id": hotel_id},
        {"$set": {"status": "OCUPADO"}}
    )
    
    return booking


@router.post("/checkout")
async def check_out(
    checkout_data: CheckOutRequest,
    current_user: User = Depends(get_current_user),
    hotel_id: str = Depends(get_hotel_id)
):
    """Perform check-out for a booking."""
    booking = await db.bookings.find_one(
        {"id": checkout_data.booking_id, "hotel_id": hotel_id}, {"_id": 0}
    )
    if not booking:
        raise HTTPException(status_code=404, detail="Reserva não encontrada")
    
    if booking['status'] == "FINALIZADO":
        raise HTTPException(status_code=400, detail="Reserva já finalizada")
    
    checkout_datetime = datetime.now(timezone.utc)
    checkout_time = checkout_datetime.isoformat()
    checkout_time_formatted = checkout_datetime.strftime("%d/%m/%Y às %H:%M")
    
    # Calculate extra days if checkout after 12:00 PM
    check_in_dt = datetime.fromisoformat(booking['check_in']) if isinstance(booking['check_in'], str) else booking['check_in']
    days_stayed = (checkout_datetime - check_in_dt).days
    
    # Check if checkout is after 12:00 PM (noon)
    extra_day_charge = 0.0
    if checkout_datetime.hour >= 12:
        days_stayed += 1
        room = await db.rooms.find_one(
            {"id": booking['room_id'], "hotel_id": hotel_id}, {"_id": 0}
        )
        if room:
            extra_day_charge = room['price']
    
    total_amount = booking.get('total_amount', 0) + extra_day_charge
    
    # Update booking status
    await db.bookings.update_one(
        {"id": checkout_data.booking_id, "hotel_id": hotel_id},
        {"$set": {
            "status": "FINALIZADO",
            "check_out": checkout_time,
            "check_out_time": checkout_time_formatted,
            "check_out_by": current_user.id,
            "check_out_by_name": current_user.name,
            "days_stayed": days_stayed,
            "extra_day_charge": extra_day_charge,
            "total_amount": total_amount
        }}
    )
    
    # Update room status to cleaning
    await db.rooms.update_one(
        {"id": booking['room_id'], "hotel_id": hotel_id},
        {"$set": {"status": "EM LIMPEZA"}}
    )
    
    # Automatically create cleaning schedule
    room = await db.rooms.find_one(
        {"id": booking['room_id'], "hotel_id": hotel_id}, {"_id": 0}
    )
    if room:
        cleaning_schedule = CleaningSchedule(
            hotel_id=hotel_id,
            room_id=booking['room_id'],
            room_number=room['number'],
            scheduled_date=checkout_datetime,
            cleaning_type="CHECKOUT",
            status="PENDENTE"
        )
        doc = cleaning_schedule.model_dump()
        doc['created_at'] = doc['created_at'].isoformat()
        doc['scheduled_date'] = doc['scheduled_date'].isoformat()
        await db.cleaning.insert_one(doc)
    
    return {"message": "Check-out realizado com sucesso", "checkout_time": checkout_time_formatted}
