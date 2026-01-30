"""
Plan model for subscription tiers.
"""
from pydantic import BaseModel
from typing import List, Optional

class Plan(BaseModel):
    id: str
    name: str
    description: str
    price: float
    currency: str = "BRL"
    interval: str = "month"  # month, year
    features: List[str]
    max_rooms: int
    max_users: int
    stripe_price_id: Optional[str] = None

# Static definition of plans
PLANS = {
    "trial": Plan(
        id="trial",
        name="Teste Grátis",
        description="Ideal para conhecer a plataforma",
        price=0,
        features=["10 quartos", "1 usuário", "Relatórios básicos", "Suporte por email"],
        max_rooms=10,
        max_users=1
    ),
    "basic": Plan(
        id="basic",
        name="Básico",
        description="Para pequenas pousadas",
        price=99.00,
        features=["20 quartos", "2 usuários", "Relatórios básicos", "Suporte por email"],
        max_rooms=20,
        max_users=2,
        stripe_price_id="price_mock_basic_monthly"
    ),
    "pro": Plan(
        id="pro",
        name="Profissional",
        description="Para hotéis em crescimento",
        price=199.00,
        features=["Quartos ilimitados", "5 usuários", "Relatórios avançados", "Suporte prioritário", "Gestão de estoque"],
        max_rooms=9999,
        max_users=5,
        stripe_price_id="price_mock_pro_monthly"
    )
}

def get_plan(plan_id: str) -> Plan:
    return PLANS.get(plan_id, PLANS["trial"])
