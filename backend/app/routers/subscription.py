"""
Router for subscription and billing management.
"""
from fastapi import APIRouter, Depends, HTTPException, status, Request
from typing import List, Optional
from pydantic import BaseModel

from app.dependencies import get_current_active_user, get_current_user
from app.models.user import User
from app.models.plan import Plan, PLANS, get_plan
from app.services.billing import billing_service
from app.database import db
from datetime import datetime, timezone, timedelta

router = APIRouter(
    prefix="/subscription",
    tags=["subscription"]
)

class CheckoutSessionRequest(BaseModel):
    price_id: str
    success_url: str
    cancel_url: str

class PortalSessionRequest(BaseModel):
    return_url: str

@router.get("/plans", response_model=List[Plan])
async def list_plans():
    """List all available subscription plans."""
    return list(PLANS.values())

@router.post("/checkout-session")
async def create_checkout_session(
    checkout_req: CheckoutSessionRequest,
    current_user: User = Depends(get_current_active_user)
):
    """Create a Stripe checkout session for subscription."""
    hotel = await db.hotels.find_one({"id": current_user.hotel_id})
    if not hotel:
        raise HTTPException(status_code=404, detail="Hotel not found")
    
    # Check if already has customer_id, if not create one
    customer_id = hotel.get("stripe_customer_id")
    if not customer_id:
        customer_id = await billing_service.create_customer(hotel["email"], hotel["name"])
        await db.hotels.update_one(
            {"id": current_user.hotel_id},
            {"$set": {"stripe_customer_id": customer_id}}
        )
        
    # Get plan details to verify
    # In mock mode, we assume price_id from request is actually plan_id or stripe_price_id
    # Ideally we trace back to our internal plan ID
    selected_plan = next((p for p in PLANS.values() if p.stripe_price_id == checkout_req.price_id or p.id == checkout_req.price_id), None)
    
    if not selected_plan:
        raise HTTPException(status_code=400, detail="Invalid plan selected")
        
    # Create session
    session_url = await billing_service.create_checkout_session(
        customer_id=customer_id,
        price_id=checkout_req.price_id,
        success_url=checkout_req.success_url,
        cancel_url=checkout_req.cancel_url
    )
    
    # MOCK ONLY: If mock, we might want to simulate immediate subscription activation here for ease of testing
    if billing_service.is_mock:
        # Auto-activate subscription for mock
        sub_data = await billing_service.create_subscription(customer_id, checkout_req.price_id)
        await db.hotels.update_one(
            {"id": current_user.hotel_id},
            {"$set": {
                "stripe_subscription_id": sub_data["id"],
                "subscription_status": "active",
                "plan": selected_plan.id,
                "current_period_end": sub_data["current_period_end"]
            }}
        )
            
    return {"url": session_url}

@router.post("/portal-session")
async def create_portal_session(
    portal_req: PortalSessionRequest,
    current_user: User = Depends(get_current_active_user)
):
    """Create a Stripe customer portal session."""
    hotel = await db.hotels.find_one({"id": current_user.hotel_id})
    if not hotel or not hotel.get("stripe_customer_id"):
        raise HTTPException(status_code=400, detail="No billing account found")
        
    session_url = await billing_service.create_portal_session(
        customer_id=hotel["stripe_customer_id"],
        return_url=portal_req.return_url
    )
    
    return {"url": session_url}
