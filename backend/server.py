from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import jwt
from passlib.context import CryptContext
from fastapi.responses import StreamingResponse
import io
import csv

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Security
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()
SECRET_KEY = os.environ.get('SECRET_KEY', 'hotelflow-secret-key-change-in-production')
ALGORITHM = "HS256"

app = FastAPI()
api_router = APIRouter(prefix="/api")

# Models
class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    name: str
    role: str  # manager or receptionist
    hotel_id: str = "default_hotel"
    created_by: Optional[str] = None
    is_active: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserCreate(BaseModel):
    email: EmailStr
    name: str
    password: str
    role: str
    hotel_id: Optional[str] = None

class UserUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    is_active: Optional[bool] = None

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class LoginResponse(BaseModel):
    token: str
    user: User

class Room(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    number: str
    type: str  # SOLTEIRO or CASAL
    has_ac: bool
    beds: int
    has_fridge: bool
    price: float
    status: str = "DISPONÍVEL"  # DISPONÍVEL, OCUPADO, EM LIMPEZA, MANUTENÇÃO
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class RoomCreate(BaseModel):
    number: str
    type: str
    has_ac: bool
    beds: int
    has_fridge: bool
    price: float

class RoomStatusUpdate(BaseModel):
    status: str

class Guest(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    phone: str
    cpf: str
    email: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class GuestCreate(BaseModel):
    name: str
    phone: str
    cpf: str
    email: Optional[str] = None

class Booking(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    guest_id: str
    guest_name: str
    room_id: str
    room_number: str
    check_in: datetime
    check_in_time: str = ""
    check_in_by: Optional[str] = None  # User who did check-in
    check_in_by_name: Optional[str] = None
    check_out: Optional[datetime] = None
    check_out_time: Optional[str] = None
    check_out_by: Optional[str] = None  # User who did check-out
    check_out_by_name: Optional[str] = None
    payment_method: str
    total_amount: float
    days_stayed: int = 1
    extra_day_charge: float = 0.0
    status: str = "ATIVO"  # ATIVO, FINALIZADO
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CheckInRequest(BaseModel):
    guest_id: str
    room_id: str
    payment_method: str

class CheckOutRequest(BaseModel):
    booking_id: str

class Reservation(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    guest_id: str
    guest_name: str
    room_id: str
    room_number: str
    reservation_date: datetime
    reservation_date_formatted: str = ""
    estimated_arrival_time: Optional[str] = "14:00"
    notes: Optional[str] = None
    status: str = "ATIVA"  # ATIVA, CONFIRMADA, CANCELADA
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ReservationCreate(BaseModel):
    guest_id: str
    room_id: str
    reservation_date: datetime
    estimated_arrival_time: Optional[str] = "14:00"
    notes: Optional[str] = None

class GuestUpdate(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None
    cpf: Optional[str] = None
    email: Optional[str] = None

class ReservationCancel(BaseModel):
    reservation_id: str

class Product(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    price: float
    category: str
    stock: int
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ProductCreate(BaseModel):
    name: str
    price: float
    category: str
    stock: int

class ProductUpdate(BaseModel):
    name: Optional[str] = None
    price: Optional[float] = None
    category: Optional[str] = None
    stock: Optional[int] = None

class Sale(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    product_id: str
    product_name: str
    quantity: int
    unit_price: float
    total: float
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class SaleCreate(BaseModel):
    product_id: str
    quantity: int

class CleaningSchedule(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    room_id: str
    room_number: str
    scheduled_date: datetime
    status: str = "PENDENTE"  # PENDENTE, CONCLUÍDO
    cleaning_type: str = "CHECKOUT"  # CHECKOUT, OCCUPIED, MANUAL
    assigned_to: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CleaningScheduleCreate(BaseModel):
    room_id: str
    scheduled_date: datetime
    cleaning_type: str = "MANUAL"
    assigned_to: Optional[str] = None

class CleaningStatusUpdate(BaseModel):
    status: str

class DashboardStats(BaseModel):
    total_rooms: int
    occupied_rooms: int
    available_rooms: int
    cleaning_rooms: int
    maintenance_rooms: int
    today_sales: float
    today_bookings: int
    upcoming_checkouts: int

class DailyReport(BaseModel):
    date: str
    total_guests: int
    room_revenue: float
    sales_revenue: float
    total_revenue: float
    occupancy_rate: float

class MonthlyReport(BaseModel):
    month: str
    total_guests: int
    room_revenue: float
    sales_revenue: float
    total_revenue: float
    average_occupancy: float
    total_bookings: int

class HotelSettings(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = "hotel_settings"
    name: str = "Hotel"
    address: str = ""
    phone: str = ""
    email: str = ""
    cnpj: str = ""
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class HotelSettingsUpdate(BaseModel):
    name: Optional[str] = None
    address: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    cnpj: Optional[str] = None

# Auth helpers
def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(days=7)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def verify_token(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token expirado")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token inválido")

async def get_current_user(payload: dict = Depends(verify_token)):
    user = await db.users.find_one({"id": payload.get("user_id")}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Usuário não encontrado")
    return User(**user)

# Auth routes
@api_router.post("/auth/register", response_model=User)
async def register(user_data: UserCreate, current_user: User = Depends(get_current_user)):
    if current_user.role != "manager":
        raise HTTPException(status_code=403, detail="Apenas gerentes podem criar usuários")
    
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email já cadastrado")
    
    user = User(
        email=user_data.email,
        name=user_data.name,
        role=user_data.role,
        hotel_id=user_data.hotel_id or current_user.hotel_id,
        created_by=current_user.id
    )
    
    doc = user.model_dump()
    doc['password_hash'] = pwd_context.hash(user_data.password)
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.users.insert_one(doc)
    return user

@api_router.get("/users", response_model=List[User])
async def get_users(current_user: User = Depends(get_current_user)):
    if current_user.role != "manager":
        raise HTTPException(status_code=403, detail="Apenas gerentes podem listar usuários")
    
    users = await db.users.find({"hotel_id": current_user.hotel_id}, {"_id": 0, "password_hash": 0}).to_list(1000)
    for user in users:
        if isinstance(user['created_at'], str):
            user['created_at'] = datetime.fromisoformat(user['created_at'])
    return users

@api_router.patch("/users/{user_id}", response_model=User)
async def update_user(user_id: str, user_data: UserUpdate, current_user: User = Depends(get_current_user)):
    if current_user.role != "manager":
        raise HTTPException(status_code=403, detail="Apenas gerentes podem editar usuários")
    
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not user or user.get('hotel_id') != current_user.hotel_id:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    
    update_data = {k: v for k, v in user_data.model_dump().items() if v is not None}
    if update_data:
        await db.users.update_one({"id": user_id}, {"$set": update_data})
        user.update(update_data)
    
    user.pop('password_hash', None)
    if isinstance(user['created_at'], str):
        user['created_at'] = datetime.fromisoformat(user['created_at'])
    return User(**user)

@api_router.delete("/users/{user_id}")
async def delete_user(user_id: str, current_user: User = Depends(get_current_user)):
    if current_user.role != "manager":
        raise HTTPException(status_code=403, detail="Apenas gerentes podem excluir usuários")
    
    if user_id == current_user.id:
        raise HTTPException(status_code=400, detail="Não é possível excluir seu próprio usuário")
    
    user = await db.users.find_one({"id": user_id})
    if not user or user.get('hotel_id') != current_user.hotel_id:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    
    await db.users.delete_one({"id": user_id})
    return {"message": "Usuário excluído com sucesso"}

@api_router.post("/auth/login", response_model=LoginResponse)
async def login(login_data: LoginRequest):
    user_doc = await db.users.find_one({"email": login_data.email}, {"_id": 0})
    if not user_doc or not pwd_context.verify(login_data.password, user_doc['password_hash']):
        raise HTTPException(status_code=401, detail="Email ou senha inválidos")
    
    user_doc.pop('password_hash', None)
    if isinstance(user_doc['created_at'], str):
        user_doc['created_at'] = datetime.fromisoformat(user_doc['created_at'])
    
    user = User(**user_doc)
    token = create_access_token({"user_id": user.id, "email": user.email, "role": user.role})
    
    return LoginResponse(token=token, user=user)

@api_router.get("/auth/me", response_model=User)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user

# Room routes
@api_router.get("/rooms", response_model=List[Room])
async def get_rooms(current_user: User = Depends(get_current_user)):
    rooms = await db.rooms.find({}, {"_id": 0}).to_list(1000)
    for room in rooms:
        if isinstance(room['created_at'], str):
            room['created_at'] = datetime.fromisoformat(room['created_at'])
    return rooms

@api_router.post("/rooms", response_model=Room)
async def create_room(room_data: RoomCreate, current_user: User = Depends(get_current_user)):
    if current_user.role != "manager":
        raise HTTPException(status_code=403, detail="Apenas gerentes podem criar quartos")
    
    room = Room(**room_data.model_dump())
    doc = room.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.rooms.insert_one(doc)
    return room

@api_router.patch("/rooms/{room_id}/status", response_model=Room)
async def update_room_status(room_id: str, status_data: RoomStatusUpdate, current_user: User = Depends(get_current_user)):
    room = await db.rooms.find_one({"id": room_id}, {"_id": 0})
    if not room:
        raise HTTPException(status_code=404, detail="Quarto não encontrado")
    
    await db.rooms.update_one({"id": room_id}, {"$set": {"status": status_data.status}})
    room['status'] = status_data.status
    if isinstance(room['created_at'], str):
        room['created_at'] = datetime.fromisoformat(room['created_at'])
    return Room(**room)

@api_router.delete("/rooms/{room_id}")
async def delete_room(room_id: str, current_user: User = Depends(get_current_user)):
    if current_user.role != "manager":
        raise HTTPException(status_code=403, detail="Apenas gerentes podem excluir quartos")
    
    result = await db.rooms.delete_one({"id": room_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Quarto não encontrado")
    return {"message": "Quarto excluído"}

# Guest routes
@api_router.get("/guests", response_model=List[Guest])
async def get_guests(current_user: User = Depends(get_current_user)):
    guests = await db.guests.find({}, {"_id": 0}).to_list(1000)
    for guest in guests:
        if isinstance(guest['created_at'], str):
            guest['created_at'] = datetime.fromisoformat(guest['created_at'])
    return guests

@api_router.post("/guests", response_model=Guest)
async def create_guest(guest_data: GuestCreate, current_user: User = Depends(get_current_user)):
    guest = Guest(**guest_data.model_dump())
    doc = guest.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.guests.insert_one(doc)
    return guest

@api_router.get("/guests/{guest_id}", response_model=Guest)
async def get_guest(guest_id: str, current_user: User = Depends(get_current_user)):
    guest = await db.guests.find_one({"id": guest_id}, {"_id": 0})
    if not guest:
        raise HTTPException(status_code=404, detail="Cliente não encontrado")
    if isinstance(guest['created_at'], str):
        guest['created_at'] = datetime.fromisoformat(guest['created_at'])
    return Guest(**guest)

@api_router.patch("/guests/{guest_id}", response_model=Guest)
async def update_guest(guest_id: str, guest_data: GuestUpdate, current_user: User = Depends(get_current_user)):
    if current_user.role != "manager":
        raise HTTPException(status_code=403, detail="Apenas gerentes podem editar clientes")
    
    guest = await db.guests.find_one({"id": guest_id}, {"_id": 0})
    if not guest:
        raise HTTPException(status_code=404, detail="Cliente não encontrado")
    
    update_data = {k: v for k, v in guest_data.model_dump().items() if v is not None}
    if update_data:
        await db.guests.update_one({"id": guest_id}, {"$set": update_data})
        guest.update(update_data)
    
    if isinstance(guest['created_at'], str):
        guest['created_at'] = datetime.fromisoformat(guest['created_at'])
    return Guest(**guest)

@api_router.delete("/guests/{guest_id}")
async def delete_guest(guest_id: str, current_user: User = Depends(get_current_user)):
    if current_user.role != "manager":
        raise HTTPException(status_code=403, detail="Apenas gerentes podem excluir clientes")
    
    # Check if guest has active bookings
    active_booking = await db.bookings.find_one({"guest_id": guest_id, "status": "ATIVO"})
    if active_booking:
        raise HTTPException(status_code=400, detail="Não é possível excluir cliente com reserva ativa")
    
    result = await db.guests.delete_one({"id": guest_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Cliente não encontrado")
    
    return {"message": "Cliente excluído com sucesso"}

# Booking routes
@api_router.get("/bookings", response_model=List[Booking])
async def get_bookings(current_user: User = Depends(get_current_user)):
    bookings = await db.bookings.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    for booking in bookings:
        if isinstance(booking['created_at'], str):
            booking['created_at'] = datetime.fromisoformat(booking['created_at'])
        if isinstance(booking['check_in'], str):
            booking['check_in'] = datetime.fromisoformat(booking['check_in'])
        if booking.get('check_out') and isinstance(booking['check_out'], str):
            booking['check_out'] = datetime.fromisoformat(booking['check_out'])
    return bookings

@api_router.post("/bookings/checkin", response_model=Booking)
async def check_in(checkin_data: CheckInRequest, current_user: User = Depends(get_current_user)):
    guest = await db.guests.find_one({"id": checkin_data.guest_id}, {"_id": 0})
    if not guest:
        raise HTTPException(status_code=404, detail="Cliente não encontrado")
    
    room = await db.rooms.find_one({"id": checkin_data.room_id}, {"_id": 0})
    if not room:
        raise HTTPException(status_code=404, detail="Quarto não encontrado")
    
    if room['status'] != "DISPONÍVEL":
        raise HTTPException(status_code=400, detail="Quarto não está disponível")
    
    check_in_datetime = datetime.now(timezone.utc)
    booking = Booking(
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
    await db.rooms.update_one({"id": checkin_data.room_id}, {"$set": {"status": "OCUPADO"}})
    
    return booking

@api_router.post("/bookings/checkout")
async def check_out(checkout_data: CheckOutRequest, current_user: User = Depends(get_current_user)):
    booking = await db.bookings.find_one({"id": checkout_data.booking_id}, {"_id": 0})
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
        room = await db.rooms.find_one({"id": booking['room_id']}, {"_id": 0})
        if room:
            extra_day_charge = room['price']
    
    total_amount = booking.get('total_amount', 0) + extra_day_charge
    
    # Update booking status
    await db.bookings.update_one(
        {"id": checkout_data.booking_id},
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
    await db.rooms.update_one({"id": booking['room_id']}, {"$set": {"status": "EM LIMPEZA"}})
    
    # Automatically create cleaning schedule
    room = await db.rooms.find_one({"id": booking['room_id']}, {"_id": 0})
    if room:
        cleaning_schedule = CleaningSchedule(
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

# Product routes
@api_router.get("/products", response_model=List[Product])
async def get_products(current_user: User = Depends(get_current_user)):
    products = await db.products.find({}, {"_id": 0}).to_list(1000)
    for product in products:
        if isinstance(product['created_at'], str):
            product['created_at'] = datetime.fromisoformat(product['created_at'])
    return products

@api_router.post("/products", response_model=Product)
async def create_product(product_data: ProductCreate, current_user: User = Depends(get_current_user)):
    if current_user.role != "manager":
        raise HTTPException(status_code=403, detail="Apenas gerentes podem criar produtos")
    
    product = Product(**product_data.model_dump())
    doc = product.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.products.insert_one(doc)
    return product

@api_router.patch("/products/{product_id}", response_model=Product)
async def update_product(product_id: str, product_data: ProductUpdate, current_user: User = Depends(get_current_user)):
    if current_user.role != "manager":
        raise HTTPException(status_code=403, detail="Apenas gerentes podem editar produtos")
    
    product = await db.products.find_one({"id": product_id}, {"_id": 0})
    if not product:
        raise HTTPException(status_code=404, detail="Produto não encontrado")
    
    update_data = {k: v for k, v in product_data.model_dump().items() if v is not None}
    if update_data:
        await db.products.update_one({"id": product_id}, {"$set": update_data})
        product.update(update_data)
    
    if isinstance(product['created_at'], str):
        product['created_at'] = datetime.fromisoformat(product['created_at'])
    return Product(**product)

@api_router.delete("/products/{product_id}")
async def delete_product(product_id: str, current_user: User = Depends(get_current_user)):
    if current_user.role != "manager":
        raise HTTPException(status_code=403, detail="Apenas gerentes podem excluir produtos")
    
    result = await db.products.delete_one({"id": product_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Produto não encontrado")
    return {"message": "Produto excluído"}

# Sales routes
@api_router.get("/sales", response_model=List[Sale])
async def get_sales(current_user: User = Depends(get_current_user)):
    sales = await db.sales.find({}, {"_id": 0}).sort("timestamp", -1).to_list(1000)
    for sale in sales:
        if isinstance(sale['timestamp'], str):
            sale['timestamp'] = datetime.fromisoformat(sale['timestamp'])
    return sales

@api_router.post("/sales", response_model=Sale)
async def create_sale(sale_data: SaleCreate, current_user: User = Depends(get_current_user)):
    product = await db.products.find_one({"id": sale_data.product_id}, {"_id": 0})
    if not product:
        raise HTTPException(status_code=404, detail="Produto não encontrado")
    
    if product['stock'] < sale_data.quantity:
        raise HTTPException(status_code=400, detail="Estoque insuficiente")
    
    total = product['price'] * sale_data.quantity
    sale = Sale(
        product_id=sale_data.product_id,
        product_name=product['name'],
        quantity=sale_data.quantity,
        unit_price=product['price'],
        total=total
    )
    
    doc = sale.model_dump()
    doc['timestamp'] = doc['timestamp'].isoformat()
    
    await db.sales.insert_one(doc)
    await db.products.update_one(
        {"id": sale_data.product_id},
        {"$inc": {"stock": -sale_data.quantity}}
    )
    
    return sale

# Cleaning routes
@api_router.get("/cleaning", response_model=List[CleaningSchedule])
async def get_cleaning_schedule(current_user: User = Depends(get_current_user)):
    schedules = await db.cleaning.find({}, {"_id": 0}).sort("scheduled_date", 1).to_list(1000)
    for schedule in schedules:
        if isinstance(schedule['created_at'], str):
            schedule['created_at'] = datetime.fromisoformat(schedule['created_at'])
        if isinstance(schedule['scheduled_date'], str):
            schedule['scheduled_date'] = datetime.fromisoformat(schedule['scheduled_date'])
    return schedules

@api_router.post("/cleaning", response_model=CleaningSchedule)
async def create_cleaning_schedule(schedule_data: CleaningScheduleCreate, current_user: User = Depends(get_current_user)):
    room = await db.rooms.find_one({"id": schedule_data.room_id}, {"_id": 0})
    if not room:
        raise HTTPException(status_code=404, detail="Quarto não encontrado")
    
    # Check if room is occupied - if yes, mark as OCCUPIED cleaning
    active_booking = await db.bookings.find_one({"room_id": schedule_data.room_id, "status": "ATIVO"})
    cleaning_type = "OCCUPIED" if active_booking else schedule_data.cleaning_type
    
    schedule = CleaningSchedule(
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

@api_router.patch("/cleaning/{schedule_id}", response_model=CleaningSchedule)
async def update_cleaning_status(schedule_id: str, status_data: CleaningStatusUpdate, current_user: User = Depends(get_current_user)):
    schedule = await db.cleaning.find_one({"id": schedule_id}, {"_id": 0})
    if not schedule:
        raise HTTPException(status_code=404, detail="Agendamento não encontrado")
    
    await db.cleaning.update_one({"id": schedule_id}, {"$set": {"status": status_data.status}})
    
    if status_data.status == "CONCLUÍDO":
        room = await db.rooms.find_one({"id": schedule['room_id']})
        if room and room['status'] == "EM LIMPEZA":
            await db.rooms.update_one({"id": schedule['room_id']}, {"$set": {"status": "DISPONÍVEL"}})
    
    schedule['status'] = status_data.status
    if isinstance(schedule['created_at'], str):
        schedule['created_at'] = datetime.fromisoformat(schedule['created_at'])
    if isinstance(schedule['scheduled_date'], str):
        schedule['scheduled_date'] = datetime.fromisoformat(schedule['scheduled_date'])
    return CleaningSchedule(**schedule)

# Dashboard & Reports
@api_router.get("/dashboard/stats")
async def get_dashboard_stats(current_user: User = Depends(get_current_user)):
    rooms = await db.rooms.find({}, {"_id": 0}).to_list(1000)
    
    total_rooms = len(rooms)
    occupied_rooms = len([r for r in rooms if r['status'] == "OCUPADO"])
    available_rooms = len([r for r in rooms if r['status'] == "DISPONÍVEL"])
    cleaning_rooms = len([r for r in rooms if r['status'] == "EM LIMPEZA"])
    maintenance_rooms = len([r for r in rooms if r['status'] == "MANUTENÇÃO"])
    
    today_start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    today_sales = await db.sales.find({"timestamp": {"$gte": today_start.isoformat()}}, {"_id": 0}).to_list(1000)
    today_sales_total = sum([s['total'] for s in today_sales])
    
    today_bookings = await db.bookings.count_documents({"check_in": {"$gte": today_start.isoformat()}})
    
    active_bookings = await db.bookings.find({"status": "ATIVO"}, {"_id": 0}).to_list(1000)
    upcoming_checkouts = len(active_bookings)
    
    # Get hotel settings
    hotel_settings = await db.hotel_settings.find_one({"id": "hotel_settings"}, {"_id": 0})
    
    # Get tomorrow's reservations
    tomorrow = datetime.now(timezone.utc).date() + timedelta(days=1)
    tomorrow_reservations = []
    all_reservations = await db.reservations.find({"status": "ATIVA"}, {"_id": 0}).to_list(100)
    for res in all_reservations:
        res_date = datetime.fromisoformat(res['reservation_date']) if isinstance(res['reservation_date'], str) else res['reservation_date']
        if res_date.date() == tomorrow:
            tomorrow_reservations.append(res)
    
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
        "hotel_info": hotel_settings
    }

@api_router.get("/reports/daily", response_model=DailyReport)
async def get_daily_report(date: Optional[str] = None, current_user: User = Depends(get_current_user)):
    if date:
        target_date = datetime.fromisoformat(date)
    else:
        target_date = datetime.now(timezone.utc)
    
    day_start = target_date.replace(hour=0, minute=0, second=0, microsecond=0)
    day_end = day_start + timedelta(days=1)
    
    bookings = await db.bookings.find({
        "check_in": {"$gte": day_start.isoformat(), "$lt": day_end.isoformat()}
    }, {"_id": 0}).to_list(1000)
    
    sales = await db.sales.find({
        "timestamp": {"$gte": day_start.isoformat(), "$lt": day_end.isoformat()}
    }, {"_id": 0}).to_list(1000)
    
    room_revenue = sum([b['total_amount'] for b in bookings])
    sales_revenue = sum([s['total'] for s in sales])
    total_revenue = room_revenue + sales_revenue
    
    total_rooms = await db.rooms.count_documents({})
    occupancy_rate = (len(bookings) / total_rooms * 100) if total_rooms > 0 else 0
    
    return DailyReport(
        date=day_start.date().isoformat(),
        total_guests=len(bookings),
        room_revenue=room_revenue,
        sales_revenue=sales_revenue,
        total_revenue=total_revenue,
        occupancy_rate=round(occupancy_rate, 2)
    )

@api_router.get("/reports/monthly", response_model=MonthlyReport)
async def get_monthly_report(year: int, month: int, current_user: User = Depends(get_current_user)):
    month_start = datetime(year, month, 1, tzinfo=timezone.utc)
    if month == 12:
        month_end = datetime(year + 1, 1, 1, tzinfo=timezone.utc)
    else:
        month_end = datetime(year, month + 1, 1, tzinfo=timezone.utc)
    
    bookings = await db.bookings.find({
        "check_in": {"$gte": month_start.isoformat(), "$lt": month_end.isoformat()}
    }, {"_id": 0}).to_list(1000)
    
    sales = await db.sales.find({
        "timestamp": {"$gte": month_start.isoformat(), "$lt": month_end.isoformat()}
    }, {"_id": 0}).to_list(1000)
    
    room_revenue = sum([b['total_amount'] for b in bookings])
    sales_revenue = sum([s['total'] for s in sales])
    total_revenue = room_revenue + sales_revenue
    
    total_rooms = await db.rooms.count_documents({})
    days_in_month = (month_end - month_start).days
    total_room_days = total_rooms * days_in_month
    occupied_room_days = len(bookings)
    average_occupancy = (occupied_room_days / total_room_days * 100) if total_room_days > 0 else 0
    
    return MonthlyReport(
        month=month_start.strftime("%Y-%m"),
        total_guests=len(bookings),
        room_revenue=room_revenue,
        sales_revenue=sales_revenue,
        total_revenue=total_revenue,
        average_occupancy=round(average_occupancy, 2),
        total_bookings=len(bookings)
    )

@api_router.get("/reports/export")
async def export_report(report_type: str, current_user: User = Depends(get_current_user)):
    if report_type == "bookings":
        data = await db.bookings.find({}, {"_id": 0}).to_list(1000)
        fieldnames = ["id", "guest_name", "room_number", "check_in_time", "check_out_time", "payment_method", "total_amount", "status"]
    elif report_type == "sales":
        data = await db.sales.find({}, {"_id": 0}).to_list(1000)
        fieldnames = ["id", "product_name", "quantity", "unit_price", "total", "timestamp"]
    else:
        raise HTTPException(status_code=400, detail="Tipo de relatório inválido")
    
    output = io.StringIO()
    writer = csv.DictWriter(output, fieldnames=fieldnames, extrasaction='ignore')
    writer.writeheader()
    writer.writerows(data)
    
    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={report_type}_report.csv"}
    )

# Reservation routes
@api_router.get("/reservations", response_model=List[Reservation])
async def get_reservations(current_user: User = Depends(get_current_user)):
    reservations = await db.reservations.find({}, {"_id": 0}).sort("reservation_date", 1).to_list(1000)
    for reservation in reservations:
        if isinstance(reservation['created_at'], str):
            reservation['created_at'] = datetime.fromisoformat(reservation['created_at'])
        if isinstance(reservation['reservation_date'], str):
            reservation['reservation_date'] = datetime.fromisoformat(reservation['reservation_date'])
    return reservations

@api_router.post("/reservations", response_model=Reservation)
async def create_reservation(reservation_data: ReservationCreate, current_user: User = Depends(get_current_user)):
    guest = await db.guests.find_one({"id": reservation_data.guest_id}, {"_id": 0})
    if not guest:
        raise HTTPException(status_code=404, detail="Cliente não encontrado")
    
    room = await db.rooms.find_one({"id": reservation_data.room_id}, {"_id": 0})
    if not room:
        raise HTTPException(status_code=404, detail="Quarto não encontrado")
    
    # Check if room already has a reservation for this date
    reservation_date_str = reservation_data.reservation_date.date().isoformat()
    existing_reservation = await db.reservations.find_one({
        "room_id": reservation_data.room_id,
        "status": "ATIVA"
    })
    
    if existing_reservation:
        existing_date = datetime.fromisoformat(existing_reservation['reservation_date']) if isinstance(existing_reservation['reservation_date'], str) else existing_reservation['reservation_date']
        if existing_date.date().isoformat() == reservation_date_str:
            raise HTTPException(status_code=400, detail="Este quarto já possui reserva para esta data")
    
    reservation = Reservation(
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

@api_router.patch("/reservations/{reservation_id}/cancel")
async def cancel_reservation(reservation_id: str, current_user: User = Depends(get_current_user)):
    reservation = await db.reservations.find_one({"id": reservation_id}, {"_id": 0})
    if not reservation:
        raise HTTPException(status_code=404, detail="Reserva não encontrada")
    
    await db.reservations.update_one(
        {"id": reservation_id},
        {"$set": {"status": "CANCELADA"}}
    )
    
    return {"message": "Reserva cancelada com sucesso"}

@api_router.get("/reservations/check-room/{room_id}")
async def check_room_reservations(room_id: str, current_user: User = Depends(get_current_user)):
    """Check if room has reservations for today or tomorrow"""
    today = datetime.now(timezone.utc).date()
    tomorrow = today + timedelta(days=1)
    
    reservations = await db.reservations.find({
        "room_id": room_id,
        "status": "ATIVA"
    }, {"_id": 0}).to_list(100)
    
    today_reservation = None
    tomorrow_reservation = None
    
    for reservation in reservations:
        res_date = datetime.fromisoformat(reservation['reservation_date']) if isinstance(reservation['reservation_date'], str) else reservation['reservation_date']
        res_date = res_date.date()
        
        if res_date == today:
            today_reservation = reservation
        elif res_date == tomorrow:
            tomorrow_reservation = reservation
    
    return {
        "has_today": today_reservation is not None,
        "today_reservation": today_reservation,
        "has_tomorrow": tomorrow_reservation is not None,
        "tomorrow_reservation": tomorrow_reservation
    }

# Hotel Settings routes
@api_router.get("/settings/hotel", response_model=HotelSettings)
async def get_hotel_settings(current_user: User = Depends(get_current_user)):
    settings = await db.hotel_settings.find_one({"id": "hotel_settings"}, {"_id": 0})
    if not settings:
        default_settings = HotelSettings()
        doc = default_settings.model_dump()
        doc['updated_at'] = doc['updated_at'].isoformat()
        await db.hotel_settings.insert_one(doc)
        return default_settings
    
    if isinstance(settings['updated_at'], str):
        settings['updated_at'] = datetime.fromisoformat(settings['updated_at'])
    return HotelSettings(**settings)

@api_router.patch("/settings/hotel", response_model=HotelSettings)
async def update_hotel_settings(settings_data: HotelSettingsUpdate, current_user: User = Depends(get_current_user)):
    if current_user.role != "manager":
        raise HTTPException(status_code=403, detail="Apenas gerentes podem alterar configurações")
    
    settings = await db.hotel_settings.find_one({"id": "hotel_settings"}, {"_id": 0})
    if not settings:
        settings = HotelSettings().model_dump()
        settings['updated_at'] = settings['updated_at'].isoformat()
        await db.hotel_settings.insert_one(settings)
    
    update_data = {k: v for k, v in settings_data.model_dump().items() if v is not None}
    if update_data:
        update_data['updated_at'] = datetime.now(timezone.utc).isoformat()
        await db.hotel_settings.update_one({"id": "hotel_settings"}, {"$set": update_data})
        settings.update(update_data)
    
    if isinstance(settings['updated_at'], str):
        settings['updated_at'] = datetime.fromisoformat(settings['updated_at'])
    return HotelSettings(**settings)

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

# Initialize default data
@app.on_event("startup")
async def initialize_data():
    users_count = await db.users.count_documents({})
    if users_count == 0:
        admin = {
            "id": str(uuid.uuid4()),
            "email": "admin@hotel.com",
            "name": "Administrador",
            "role": "manager",
            "hotel_id": "default_hotel",
            "is_active": True,
            "password_hash": pwd_context.hash("admin123"),
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        recepcao = {
            "id": str(uuid.uuid4()),
            "email": "recepcao@hotel.com",
            "name": "Recepcionista",
            "role": "receptionist",
            "hotel_id": "default_hotel",
            "is_active": True,
            "password_hash": pwd_context.hash("recepcao123"),
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.users.insert_many([admin, recepcao])
    
    rooms_count = await db.rooms.count_documents({})
    if rooms_count == 0:
        rooms = [
            {
                "id": str(uuid.uuid4()),
                "number": "101",
                "type": "SOLTEIRO",
                "has_ac": True,
                "beds": 1,
                "has_fridge": True,
                "price": 120.0,
                "status": "DISPONÍVEL",
                "created_at": datetime.now(timezone.utc).isoformat()
            },
            {
                "id": str(uuid.uuid4()),
                "number": "102",
                "type": "CASAL",
                "has_ac": False,
                "beds": 2,
                "has_fridge": False,
                "price": 150.0,
                "status": "DISPONÍVEL",
                "created_at": datetime.now(timezone.utc).isoformat()
            },
            {
                "id": str(uuid.uuid4()),
                "number": "103",
                "type": "CASAL",
                "has_ac": True,
                "beds": 2,
                "has_fridge": True,
                "price": 200.0,
                "status": "DISPONÍVEL",
                "created_at": datetime.now(timezone.utc).isoformat()
            }
        ]
        await db.rooms.insert_many(rooms)
    
    products_count = await db.products.count_documents({})
    if products_count == 0:
        products = [
            {"id": str(uuid.uuid4()), "name": "Refrigerante 350ml", "price": 5.0, "category": "Bebidas", "stock": 50, "created_at": datetime.now(timezone.utc).isoformat()},
            {"id": str(uuid.uuid4()), "name": "Água Mineral 500ml", "price": 3.0, "category": "Bebidas", "stock": 100, "created_at": datetime.now(timezone.utc).isoformat()},
            {"id": str(uuid.uuid4()), "name": "Café Expresso", "price": 4.0, "category": "Bebidas", "stock": 30, "created_at": datetime.now(timezone.utc).isoformat()},
            {"id": str(uuid.uuid4()), "name": "Salgadinho 100g", "price": 6.0, "category": "Snacks", "stock": 40, "created_at": datetime.now(timezone.utc).isoformat()}
        ]
        await db.products.insert_many(products)
    
    logger.info("Dados iniciais configurados")