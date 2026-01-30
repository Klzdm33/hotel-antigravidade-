"""
MongoDB database connection module.
"""
from motor.motor_asyncio import AsyncIOMotorClient
from .config import settings

# MongoDB client and database
client = AsyncIOMotorClient(settings.MONGO_URL)
db = client[settings.DB_NAME]

# Collection references for convenience
users_collection = db.users
hotels_collection = db.hotels
rooms_collection = db.rooms
guests_collection = db.guests
bookings_collection = db.bookings
reservations_collection = db.reservations
products_collection = db.products
sales_collection = db.sales
cleaning_collection = db.cleaning
hotel_settings_collection = db.hotel_settings


async def init_db():
    """Initialize database indexes."""
    # Users indexes
    await users_collection.create_index("email", unique=True)
    await users_collection.create_index("hotel_id")
    
    # Hotels indexes
    await hotels_collection.create_index("slug", unique=True)
    
    # Rooms indexes
    await rooms_collection.create_index("hotel_id")
    await rooms_collection.create_index([("hotel_id", 1), ("number", 1)], unique=True)
    
    # Guests indexes
    await guests_collection.create_index("hotel_id")
    await guests_collection.create_index([("hotel_id", 1), ("cpf", 1)], unique=True)
    
    # Bookings indexes
    await bookings_collection.create_index("hotel_id")
    await bookings_collection.create_index([("hotel_id", 1), ("status", 1)])
    
    # Reservations indexes
    await reservations_collection.create_index("hotel_id")
    await reservations_collection.create_index([("hotel_id", 1), ("status", 1)])
    
    # Products indexes
    await products_collection.create_index("hotel_id")
    
    # Sales indexes
    await sales_collection.create_index("hotel_id")
    await sales_collection.create_index([("hotel_id", 1), ("timestamp", -1)])
    
    # Cleaning indexes
    await cleaning_collection.create_index("hotel_id")
    await cleaning_collection.create_index([("hotel_id", 1), ("status", 1)])
