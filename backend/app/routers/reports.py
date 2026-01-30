"""
Reports router for dashboard stats and reports.
"""
from fastapi import APIRouter, HTTPException, Depends
from fastapi.responses import StreamingResponse
from datetime import datetime, timezone, timedelta
from typing import Optional
import io
import csv

from ..database import db
from ..dependencies import get_current_user, get_hotel_id
from ..models.user import User
from ..models.reports import DashboardStats, DailyReport, MonthlyReport

router = APIRouter(prefix="/reports", tags=["Reports"])


@router.get("/dashboard/stats")
async def get_dashboard_stats(
    current_user: User = Depends(get_current_user),
    hotel_id: str = Depends(get_hotel_id)
):
    """Get dashboard statistics for current hotel."""
    rooms = await db.rooms.find({"hotel_id": hotel_id}, {"_id": 0}).to_list(1000)
    
    total_rooms = len(rooms)
    occupied_rooms = len([r for r in rooms if r['status'] == "OCUPADO"])
    available_rooms = len([r for r in rooms if r['status'] == "DISPONÍVEL"])
    cleaning_rooms = len([r for r in rooms if r['status'] == "EM LIMPEZA"])
    maintenance_rooms = len([r for r in rooms if r['status'] == "MANUTENÇÃO"])
    
    today_start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    today_sales = await db.sales.find({
        "hotel_id": hotel_id,
        "timestamp": {"$gte": today_start.isoformat()}
    }, {"_id": 0}).to_list(1000)
    today_sales_total = sum([s['total'] for s in today_sales])
    
    today_bookings = await db.bookings.count_documents({
        "hotel_id": hotel_id,
        "check_in": {"$gte": today_start.isoformat()}
    })
    
    active_bookings = await db.bookings.find({
        "hotel_id": hotel_id,
        "status": "ATIVO"
    }, {"_id": 0}).to_list(1000)
    upcoming_checkouts = len(active_bookings)
    
    # Get hotel info
    hotel_info = await db.hotels.find_one({"id": hotel_id}, {"_id": 0})
    
    # Get tomorrow's reservations
    tomorrow = datetime.now(timezone.utc).date() + timedelta(days=1)
    tomorrow_reservations = []
    all_reservations = await db.reservations.find({
        "hotel_id": hotel_id,
        "status": "ATIVA"
    }, {"_id": 0}).to_list(100)
    for res in all_reservations:
        res_date = datetime.fromisoformat(res['reservation_date']) if isinstance(res['reservation_date'], str) else res['reservation_date']
        if res_date.date() == tomorrow:
            tomorrow_reservations.append(res)
    
    today = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    
    # Chart Data (Last 7 Days Revenue)
    chart_data = []
    seven_days_ago = today - timedelta(days=6)
    
    recent_sales = await db.sales.find({
        "hotel_id": hotel_id,
        "timestamp": {"$gte": seven_days_ago.isoformat()}
    }, {"_id": 0}).to_list(1000)
    
    recent_bookings = await db.bookings.find({
        "hotel_id": hotel_id,
        "created_at": {"$gte": seven_days_ago.isoformat()} # Using created_at for simple revenue tracking approx
    }, {"_id": 0}).to_list(1000)

    for i in range(7):
        day = seven_days_ago + timedelta(days=i)
        day_str = day.strftime("%Y-%m-%d")
        day_label = day.strftime("%d/%m")
        
        # Calculate daily revenue
        day_sales = sum([s['total'] for s in recent_sales if s['timestamp'].startswith(day_str)])
        
        chart_data.append({
            "name": day_label,
            "receita": day_sales
        })

    return {
        "total_rooms": total_rooms,
        "occupied_rooms": occupied_rooms,
        "available_rooms": available_rooms,
        "cleaning_rooms": cleaning_rooms,
        "maintenance_rooms": maintenance_rooms,
        "today_sales": today_sales_total,
        "today_bookings": today_bookings,
        "upcoming_checkouts": upcoming_checkouts,
        "tomorrow_reservations": len(tomorrow_reservations),
        "hotel_info": hotel_info,
        "chart_data": chart_data
    }


@router.get("/daily", response_model=DailyReport)
async def get_daily_report(
    date: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    hotel_id: str = Depends(get_hotel_id)
):
    """Get daily report for a specific date."""
    if date:
        target_date = datetime.fromisoformat(date)
    else:
        target_date = datetime.now(timezone.utc)
    
    day_start = target_date.replace(hour=0, minute=0, second=0, microsecond=0)
    day_end = day_start + timedelta(days=1)
    
    bookings = await db.bookings.find({
        "hotel_id": hotel_id,
        "check_in": {"$gte": day_start.isoformat(), "$lt": day_end.isoformat()}
    }, {"_id": 0}).to_list(1000)
    
    sales = await db.sales.find({
        "hotel_id": hotel_id,
        "timestamp": {"$gte": day_start.isoformat(), "$lt": day_end.isoformat()}
    }, {"_id": 0}).to_list(1000)
    
    room_revenue = sum([b['total_amount'] for b in bookings])
    sales_revenue = sum([s['total'] for s in sales])
    total_revenue = room_revenue + sales_revenue
    
    total_rooms = await db.rooms.count_documents({"hotel_id": hotel_id})
    occupancy_rate = (len(bookings) / total_rooms * 100) if total_rooms > 0 else 0
    
    return DailyReport(
        date=day_start.strftime("%Y-%m-%d"),
        total_guests=len(bookings),
        room_revenue=room_revenue,
        sales_revenue=sales_revenue,
        total_revenue=total_revenue,
        occupancy_rate=round(occupancy_rate, 2)
    )


@router.get("/monthly", response_model=MonthlyReport)
async def get_monthly_report(
    year: int,
    month: int,
    current_user: User = Depends(get_current_user),
    hotel_id: str = Depends(get_hotel_id)
):
    """Get monthly report for a specific month."""
    month_start = datetime(year, month, 1, tzinfo=timezone.utc)
    if month == 12:
        month_end = datetime(year + 1, 1, 1, tzinfo=timezone.utc)
    else:
        month_end = datetime(year, month + 1, 1, tzinfo=timezone.utc)
    
    bookings = await db.bookings.find({
        "hotel_id": hotel_id,
        "check_in": {"$gte": month_start.isoformat(), "$lt": month_end.isoformat()}
    }, {"_id": 0}).to_list(10000)
    
    sales = await db.sales.find({
        "hotel_id": hotel_id,
        "timestamp": {"$gte": month_start.isoformat(), "$lt": month_end.isoformat()}
    }, {"_id": 0}).to_list(10000)
    
    room_revenue = sum([b['total_amount'] for b in bookings])
    sales_revenue = sum([s['total'] for s in sales])
    total_revenue = room_revenue + sales_revenue
    
    total_rooms = await db.rooms.count_documents({"hotel_id": hotel_id})
    days_in_month = (month_end - month_start).days
    average_occupancy = (len(bookings) / (total_rooms * days_in_month) * 100) if total_rooms > 0 and days_in_month > 0 else 0
    
    return MonthlyReport(
        month=month_start.strftime("%Y-%m"),
        total_guests=len(set([b['guest_id'] for b in bookings])),
        room_revenue=room_revenue,
        sales_revenue=sales_revenue,
        total_revenue=total_revenue,
        average_occupancy=round(average_occupancy, 2),
        total_bookings=len(bookings)
    )


@router.get("/export")
async def export_report(
    report_type: str,
    current_user: User = Depends(get_current_user),
    hotel_id: str = Depends(get_hotel_id)
):
    """Export data as CSV."""
    output = io.StringIO()
    
    if report_type == "bookings":
        bookings = await db.bookings.find(
            {"hotel_id": hotel_id}, {"_id": 0}
        ).sort("created_at", -1).to_list(10000)
        
        writer = csv.writer(output)
        writer.writerow([
            "ID", "Hóspede", "Quarto", "Check-in", "Check-out", 
            "Método Pagamento", "Total", "Status"
        ])
        for b in bookings:
            writer.writerow([
                b.get('id'), b.get('guest_name'), b.get('room_number'),
                b.get('check_in_time'), b.get('check_out_time'),
                b.get('payment_method'), b.get('total_amount'), b.get('status')
            ])
    
    elif report_type == "sales":
        sales = await db.sales.find(
            {"hotel_id": hotel_id}, {"_id": 0}
        ).sort("timestamp", -1).to_list(10000)
        
        writer = csv.writer(output)
        writer.writerow(["ID", "Produto", "Quantidade", "Preço Unitário", "Total", "Data/Hora"])
        for s in sales:
            writer.writerow([
                s.get('id'), s.get('product_name'), s.get('quantity'),
                s.get('unit_price'), s.get('total'), s.get('timestamp')
            ])
    
    elif report_type == "guests":
        guests = await db.guests.find(
            {"hotel_id": hotel_id}, {"_id": 0}
        ).to_list(10000)
        
        writer = csv.writer(output)
        writer.writerow(["ID", "Nome", "CPF", "Telefone", "Email", "Cadastrado em"])
        for g in guests:
            writer.writerow([
                g.get('id'), g.get('name'), g.get('cpf'),
                g.get('phone'), g.get('email'), g.get('created_at')
            ])
    
    else:
        raise HTTPException(status_code=400, detail="Tipo de relatório inválido")
    
    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={report_type}_export.csv"}
    )
