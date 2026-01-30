"""
Billing service for handling Stripe interactions.
Includes mock implementation for development.
"""
from typing import Optional, Dict, Any
from datetime import datetime, timedelta, timezone
import uuid
from app.config import settings

class BillingService:
    def __init__(self):
        self.is_mock = "mock" in settings.STRIPE_SECRET_KEY

    async def create_customer(self, email: str, name: str) -> str:
        """Create a Stripe customer."""
        if self.is_mock:
            return f"cus_mock_{uuid.uuid4().hex[:8]}"
        
        # Real implementation would be:
        # return stripe.Customer.create(email=email, name=name).id
        raise NotImplementedError("Real Stripe integration not configured")

    async def create_subscription(self, customer_id: str, price_id: str) -> Dict[str, Any]:
        """Create a subscription for a customer."""
        if self.is_mock:
            return {
                "id": f"sub_mock_{uuid.uuid4().hex[:8]}",
                "status": "active",
                "current_period_end": datetime.now(timezone.utc) + timedelta(days=30),
                "client_secret": f"seti_mock_{uuid.uuid4().hex[:8]}_secret_{uuid.uuid4().hex[:8]}"  # For setup intent
            }
        
        # Real implementation would call stripe.Subscription.create
        raise NotImplementedError("Real Stripe integration not configured")

    async def create_checkout_session(self, customer_id: str, price_id: str, success_url: str, cancel_url: str) -> str:
        """Create a checkout session for subscription."""
        if self.is_mock:
            # Return a mock URL that would "simulate" a successful payment redirect
            # In a real app, this redirects to Stripe.
            # For mock, we can just redirect directly to success_url? 
            # Or better, return a URL to a local mock abstract page if we had one.
            # For now, let's assume the frontend handles the "mock" checkout by calling a special endpoint
            # or we just return the success_url directly to simulate instant success.
            return success_url 
            
        # Real implementation: stripe.checkout.Session.create(...).url
        raise NotImplementedError("Real Stripe integration not configured")

    async def create_portal_session(self, customer_id: str, return_url: str) -> str:
        """Create a customer portal session."""
        if self.is_mock:
            return return_url  # Just redirect back
            
        # Real implementation: stripe.billing_portal.Session.create(...).url
        raise NotImplementedError("Real Stripe integration not configured")

    async def cancel_subscription(self, subscription_id: str) -> Dict[str, Any]:
        """Cancel a subscription at the end of the period."""
        if self.is_mock:
            return {
                "id": subscription_id,
                "status": "active",
                "cancel_at_period_end": True
            }
            
        # Real implementation: stripe.Subscription.modify(subscription_id, cancel_at_period_end=True)
        raise NotImplementedError("Real Stripe integration not configured")

billing_service = BillingService()
