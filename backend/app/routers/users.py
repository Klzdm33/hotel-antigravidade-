"""
Users router for user management.
"""
from fastapi import APIRouter, HTTPException, Depends
from datetime import datetime
from typing import List

from ..database import db
from ..dependencies import get_current_user, require_manager, get_hotel_id
from ..models.user import User, UserUpdate

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("", response_model=List[User])
async def get_users(
    current_user: User = Depends(require_manager),
    hotel_id: str = Depends(get_hotel_id)
):
    """Get all users for current hotel (manager only)."""
    users = await db.users.find(
        {"hotel_id": hotel_id}, {"_id": 0, "password_hash": 0}
    ).to_list(1000)
    
    for user in users:
        if isinstance(user.get('created_at'), str):
            user['created_at'] = datetime.fromisoformat(user['created_at'])
    return users


@router.patch("/{user_id}", response_model=User)
async def update_user(
    user_id: str,
    user_data: UserUpdate,
    current_user: User = Depends(require_manager),
    hotel_id: str = Depends(get_hotel_id)
):
    """Update user information (manager only)."""
    user = await db.users.find_one(
        {"id": user_id, "hotel_id": hotel_id}, {"_id": 0}
    )
    if not user:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    
    update_data = {k: v for k, v in user_data.model_dump().items() if v is not None}
    if update_data:
        await db.users.update_one(
            {"id": user_id, "hotel_id": hotel_id},
            {"$set": update_data}
        )
        user.update(update_data)
    
    user.pop('password_hash', None)
    if isinstance(user.get('created_at'), str):
        user['created_at'] = datetime.fromisoformat(user['created_at'])
    return User(**user)


@router.delete("/{user_id}")
async def delete_user(
    user_id: str,
    current_user: User = Depends(require_manager),
    hotel_id: str = Depends(get_hotel_id)
):
    """Delete a user (manager only)."""
    if user_id == current_user.id:
        raise HTTPException(status_code=400, detail="Não é possível excluir seu próprio usuário")
    
    user = await db.users.find_one({"id": user_id, "hotel_id": hotel_id})
    if not user:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    
    await db.users.delete_one({"id": user_id, "hotel_id": hotel_id})
    return {"message": "Usuário excluído com sucesso"}
