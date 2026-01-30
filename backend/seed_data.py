"""
Script to seed initial data for development.
"""
import asyncio
import os
from datetime import datetime, timezone, timedelta
from app.database import db, init_db
from app.dependencies import hash_password
from app.models.hotel import Hotel
from app.models.user import User

async def seed_data():
    print("Initializing database...")
    await init_db()
    
    print("Cleaning up existing test data...")
    try:
        await db.hotels.delete_many({"email": "admin@hotel.com"})
        await db.users.delete_many({"email": {"$in": ["admin@hotel.com", "recepcao@hotel.com"]}})
    except Exception as e:
        print(f"Cleanup warning: {e}")

    print("Creating test hotel...")
    hotel = Hotel(

        name="HotelFlow Demo",
        slug="hotelflow-demo",
        email="admin@hotel.com",
        plan="pro",
        trial_ends_at=datetime.now(timezone.utc) + timedelta(days=30),
        onboarding_completed=True
    )
    hotel_doc = hotel.model_dump()
    hotel_doc['created_at'] = hotel_doc['created_at'].isoformat()
    hotel_doc['updated_at'] = hotel_doc['updated_at'].isoformat()
    hotel_doc['trial_ends_at'] = hotel_doc['trial_ends_at'].isoformat()
    
    await db.hotels.insert_one(hotel_doc)
    
    print("Creating test users...")
    # Manager
    manager = User(
        email="admin@hotel.com",
        name="Administrador",
        role="manager",
        hotel_id=hotel.id
    )
    manager_doc = manager.model_dump()
    manager_doc['password_hash'] = hash_password("admin123")
    manager_doc['created_at'] = manager_doc['created_at'].isoformat()
    await db.users.insert_one(manager_doc)
    
    # Receptionist
    receptionist = User(
        email="recepcao@hotel.com",
        name="Recepcionista",
        role="receptionist",
        hotel_id=hotel.id
    )
    receptionist_doc = receptionist.model_dump()
    receptionist_doc['password_hash'] = hash_password("recepcao123")
    receptionist_doc['created_at'] = receptionist_doc['created_at'].isoformat()
    await db.users.insert_one(receptionist_doc)
    
    print("✅ Seed completed!")
    print(f"Manager: admin@hotel.com / admin123")
    print(f"Receptionist: recepcao@hotel.com / recepcao123")

if __name__ == "__main__":
    asyncio.run(seed_data())
