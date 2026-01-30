"""
Authentication router for login, signup, and token management.
"""
from fastapi import APIRouter, HTTPException, Depends, status
from datetime import datetime, timezone
import uuid
import re

from ..database import db
from ..dependencies import (
    hash_password, verify_password, create_access_token, create_refresh_token,
    verify_token, get_current_user, require_manager
)
from ..models.user import (
    User, UserCreate, UserUpdate, LoginRequest, LoginResponse,
    SignupRequest, RefreshTokenRequest
)
from ..models.hotel import Hotel

router = APIRouter(prefix="/auth", tags=["Authentication"])


def generate_slug(name: str) -> str:
    """Generate a URL-safe slug from hotel name."""
    slug = name.lower().strip()
    slug = re.sub(r'[^\w\s-]', '', slug)
    slug = re.sub(r'[\s_-]+', '-', slug)
    return slug


@router.post("/signup", response_model=LoginResponse)
async def signup(signup_data: SignupRequest):
    """Create a new hotel and manager account."""
    # Check if email already exists
    existing_user = await db.users.find_one({"email": signup_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email já cadastrado")
    
    # Generate unique slug
    base_slug = generate_slug(signup_data.hotel_name)
    slug = base_slug
    counter = 1
    while await db.hotels.find_one({"slug": slug}):
        slug = f"{base_slug}-{counter}"
        counter += 1
    
    # Create hotel
    hotel = Hotel(
        name=signup_data.hotel_name,
        slug=slug,
        email=signup_data.email
    )
    hotel_doc = hotel.model_dump()
    hotel_doc['created_at'] = hotel_doc['created_at'].isoformat()
    hotel_doc['updated_at'] = hotel_doc['updated_at'].isoformat()
    if hotel_doc.get('trial_ends_at'):
        hotel_doc['trial_ends_at'] = hotel_doc['trial_ends_at'].isoformat()
    
    await db.hotels.insert_one(hotel_doc)
    
    # Create manager user
    user = User(
        email=signup_data.email,
        name=signup_data.name,
        role="manager",
        hotel_id=hotel.id
    )
    user_doc = user.model_dump()
    user_doc['password_hash'] = hash_password(signup_data.password)
    user_doc['created_at'] = user_doc['created_at'].isoformat()
    
    await db.users.insert_one(user_doc)
    
    # Generate tokens
    token_data = {"user_id": user.id, "email": user.email, "role": user.role}
    access_token = create_access_token(token_data)
    refresh_token = create_refresh_token(token_data)
    
    return LoginResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        user=user
    )


@router.post("/login", response_model=LoginResponse)
async def login(login_data: LoginRequest):
    """Authenticate user and return tokens."""
    user_doc = await db.users.find_one({"email": login_data.email}, {"_id": 0})
    if not user_doc or not verify_password(login_data.password, user_doc.get('password_hash', '')):
        raise HTTPException(status_code=401, detail="Email ou senha inválidos")
    
    if not user_doc.get('is_active', True):
        raise HTTPException(status_code=403, detail="Usuário inativo")
    
    user_doc.pop('password_hash', None)
    if isinstance(user_doc.get('created_at'), str):
        user_doc['created_at'] = datetime.fromisoformat(user_doc['created_at'])
    
    user = User(**user_doc)
    token_data = {"user_id": user.id, "email": user.email, "role": user.role}
    access_token = create_access_token(token_data)
    refresh_token = create_refresh_token(token_data)
    
    return LoginResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        user=user
    )


@router.post("/refresh", response_model=LoginResponse)
async def refresh_token(request: RefreshTokenRequest):
    """Refresh access token using refresh token."""
    try:
        payload = verify_token(type("Credentials", (), {"credentials": request.refresh_token})())
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=401, detail="Token inválido")
        
        user_doc = await db.users.find_one({"id": payload.get("user_id")}, {"_id": 0})
        if not user_doc:
            raise HTTPException(status_code=401, detail="Usuário não encontrado")
        
        user_doc.pop('password_hash', None)
        if isinstance(user_doc.get('created_at'), str):
            user_doc['created_at'] = datetime.fromisoformat(user_doc['created_at'])
        
        user = User(**user_doc)
        token_data = {"user_id": user.id, "email": user.email, "role": user.role}
        new_access_token = create_access_token(token_data)
        new_refresh_token = create_refresh_token(token_data)
        
        return LoginResponse(
            access_token=new_access_token,
            refresh_token=new_refresh_token,
            user=user
        )
    except Exception as e:
        raise HTTPException(status_code=401, detail="Token inválido ou expirado")


@router.post("/register", response_model=User)
async def register(user_data: UserCreate, current_user: User = Depends(require_manager)):
    """Create a new user (manager only)."""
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
    doc['password_hash'] = hash_password(user_data.password)
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.users.insert_one(doc)
    return user


@router.get("/me", response_model=User)
async def get_me(current_user: User = Depends(get_current_user)):
    """Get current authenticated user."""
    return current_user
