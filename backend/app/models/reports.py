"""
Report models for dashboard and analytics.
"""
from pydantic import BaseModel


class DashboardStats(BaseModel):
    """Dashboard statistics."""
    total_rooms: int
    occupied_rooms: int
    available_rooms: int
    cleaning_rooms: int
    maintenance_rooms: int
    today_sales: float
    today_bookings: int
    upcoming_checkouts: int
    tomorrow_reservations: int = 0


class DailyReport(BaseModel):
    """Daily report data."""
    date: str
    total_guests: int
    room_revenue: float
    sales_revenue: float
    total_revenue: float
    occupancy_rate: float


class MonthlyReport(BaseModel):
    """Monthly report data."""
    month: str
    total_guests: int
    room_revenue: float
    sales_revenue: float
    total_revenue: float
    average_occupancy: float
    total_bookings: int
