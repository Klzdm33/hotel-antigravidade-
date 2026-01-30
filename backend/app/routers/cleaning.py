"""
Cleaning router for housekeeping schedule management.
"""
from fastapi import APIRouter, HTTPException, Depends
from datetime import datetime
from typing import List

from ..database import db
from ..dependencies import get_current_user, get_hotel_id
from ..models.user import User
from ..models.cleaning import CleaningSchedule, CleaningScheduleCreate, CleaningStatusUpdate

router = APIRouter(prefix="/cleaning", tags=["Cleaning"])


@router.get("", response_model=List[CleaningSchedule])
async def get_cleaning_schedule(
    current_user: User = Depends(get_current_user),
    hotel_id: str = Depends(get_hotel_id)
):
    """Get all cleaning schedules for current hotel."""
    schedules = await db.cleaning.find(
        {"hotel_id": hotel_id}, {"_id": 0}
    ).sort("scheduled_date", 1).to_list(1000)
    
    for schedule in schedules:
        if isinstance(schedule.get('created_at'), str):
            schedule['created_at'] = datetime.fromisoformat(schedule['created_at'])
        if isinstance(schedule.get('scheduled_date'), str):
            schedule['scheduled_date'] = datetime.fromisoformat(schedule['scheduled_date'])
    return schedules


@router.post("", response_model=CleaningSchedule)
async def create_cleaning_schedule(
    schedule_data: CleaningScheduleCreate,
    current_user: User = Depends(get_current_user),
    hotel_id: str = Depends(get_hotel_id)
):
    """Create a new cleaning schedule."""
    room = await db.rooms.find_one(
        {"id": schedule_data.room_id, "hotel_id": hotel_id}, {"_id": 0}
    )
    if not room:
        raise HTTPException(status_code=404, detail="Quarto não encontrado")
    
    # Check if room is occupied - if yes, mark as OCCUPIED cleaning
    active_booking = await db.bookings.find_one({
        "room_id": schedule_data.room_id,
        "hotel_id": hotel_id,
        "status": "ATIVO"
    })
    cleaning_type = "OCCUPIED" if active_booking else schedule_data.cleaning_type
    
    schedule = CleaningSchedule(
        hotel_id=hotel_id,
        room_id=schedule_data.room_id,
        room_number=room['number'],
        scheduled_date=schedule_data.scheduled_date,
        cleaning_type=cleaning_type,
        assigned_to=schedule_data.assigned_to
    )
    
    doc = schedule.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['scheduled_date'] = doc['scheduled_date'].isoformat()
    
    await db.cleaning.insert_one(doc)
    return schedule


@router.patch("/{schedule_id}", response_model=CleaningSchedule)
async def update_cleaning_status(
    schedule_id: str,
    status_data: CleaningStatusUpdate,
    current_user: User = Depends(get_current_user),
    hotel_id: str = Depends(get_hotel_id)
):
    """Update cleaning schedule status."""
    schedule = await db.cleaning.find_one(
        {"id": schedule_id, "hotel_id": hotel_id}, {"_id": 0}
    )
    if not schedule:
        raise HTTPException(status_code=404, detail="Agendamento não encontrado")
    
    await db.cleaning.update_one(
        {"id": schedule_id, "hotel_id": hotel_id},
        {"$set": {"status": status_data.status}}
    )
    
    # If completed, update room status to available
    if status_data.status == "CONCLUÍDO":
        room = await db.rooms.find_one(
            {"id": schedule['room_id'], "hotel_id": hotel_id}
        )
        if room and room.get('status') == "EM LIMPEZA":
            await db.rooms.update_one(
                {"id": schedule['room_id'], "hotel_id": hotel_id},
                {"$set": {"status": "DISPONÍVEL"}}
            )
    
    schedule['status'] = status_data.status
    if isinstance(schedule.get('created_at'), str):
        schedule['created_at'] = datetime.fromisoformat(schedule['created_at'])
    if isinstance(schedule.get('scheduled_date'), str):
        schedule['scheduled_date'] = datetime.fromisoformat(schedule['scheduled_date'])
    return CleaningSchedule(**schedule)


@router.delete("/{schedule_id}")
async def delete_cleaning_schedule(
    schedule_id: str,
    current_user: User = Depends(get_current_user),
    hotel_id: str = Depends(get_hotel_id)
):
    """Delete a cleaning schedule."""
    result = await db.cleaning.delete_one(
        {"id": schedule_id, "hotel_id": hotel_id}
    )
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Agendamento não encontrado")
    return {"message": "Agendamento excluído"}
