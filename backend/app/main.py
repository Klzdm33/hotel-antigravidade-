"""
HotelFlow SaaS - Main Application Entry Point

Multi-tenant hotel management system.
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from .config import settings
from .database import init_db
from .routers import (
    auth, hotels, rooms, guests, bookings, 
    reservations, products, cleaning, reports, subscription
)
from .routers.users import router as users_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan manager."""
    # Startup
    await init_db()
    yield
    # Shutdown
    pass


app = FastAPI(
    title="HotelFlow SaaS",
    description="Multi-tenant hotel management system",
    version="2.0.0",
    lifespan=lifespan
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers under /api prefix
app.include_router(auth.router, prefix="/api")
app.include_router(hotels.router, prefix="/api")
app.include_router(rooms.router, prefix="/api")
app.include_router(guests.router, prefix="/api")
app.include_router(bookings.router, prefix="/api")
app.include_router(reservations.router, prefix="/api")
app.include_router(products.router, prefix="/api")
app.include_router(cleaning.router, prefix="/api")
app.include_router(reports.router, prefix="/api")
app.include_router(users_router, prefix="/api")
app.include_router(subscription.router, prefix="/api") # Added subscription router

# Dashboard stats route (for backwards compatibility)
@app.get("/api/dashboard/stats")
async def dashboard_stats_redirect():
    """Redirect to reports dashboard endpoint."""
    from fastapi import Request
    from fastapi.responses import RedirectResponse
    return RedirectResponse(url="/api/reports/dashboard/stats")


# Health check
@app.get("/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "version": "2.0.0"}


@app.get("/")
async def root():
    """Root endpoint."""
    return {
        "name": "HotelFlow SaaS",
        "version": "2.0.0",
        "docs": "/docs"
    }
