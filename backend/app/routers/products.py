"""
Products router for product and sales management.
"""
from fastapi import APIRouter, HTTPException, Depends
from datetime import datetime
from typing import List

from ..database import db
from ..dependencies import get_current_user, require_manager, get_hotel_id
from ..models.user import User
from ..models.product import Product, ProductCreate, ProductUpdate, Sale, SaleCreate

router = APIRouter(prefix="/products", tags=["Products"])


@router.get("", response_model=List[Product])
async def get_products(
    current_user: User = Depends(get_current_user),
    hotel_id: str = Depends(get_hotel_id)
):
    """Get all products for current hotel."""
    products = await db.products.find({"hotel_id": hotel_id}, {"_id": 0}).to_list(1000)
    for product in products:
        if isinstance(product.get('created_at'), str):
            product['created_at'] = datetime.fromisoformat(product['created_at'])
    return products


@router.post("", response_model=Product)
async def create_product(
    product_data: ProductCreate,
    current_user: User = Depends(require_manager),
    hotel_id: str = Depends(get_hotel_id)
):
    """Create a new product (manager only)."""
    product = Product(hotel_id=hotel_id, **product_data.model_dump())
    doc = product.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.products.insert_one(doc)
    return product


@router.patch("/{product_id}", response_model=Product)
async def update_product(
    product_id: str,
    product_data: ProductUpdate,
    current_user: User = Depends(require_manager),
    hotel_id: str = Depends(get_hotel_id)
):
    """Update product information (manager only)."""
    product = await db.products.find_one(
        {"id": product_id, "hotel_id": hotel_id}, {"_id": 0}
    )
    if not product:
        raise HTTPException(status_code=404, detail="Produto não encontrado")
    
    update_data = {k: v for k, v in product_data.model_dump().items() if v is not None}
    if update_data:
        await db.products.update_one(
            {"id": product_id, "hotel_id": hotel_id},
            {"$set": update_data}
        )
        product.update(update_data)
    
    if isinstance(product.get('created_at'), str):
        product['created_at'] = datetime.fromisoformat(product['created_at'])
    return Product(**product)


@router.delete("/{product_id}")
async def delete_product(
    product_id: str,
    current_user: User = Depends(require_manager),
    hotel_id: str = Depends(get_hotel_id)
):
    """Delete a product (manager only)."""
    result = await db.products.delete_one({"id": product_id, "hotel_id": hotel_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Produto não encontrado")
    return {"message": "Produto excluído"}


# Sales endpoints
@router.get("/sales", response_model=List[Sale])
async def get_sales(
    current_user: User = Depends(get_current_user),
    hotel_id: str = Depends(get_hotel_id)
):
    """Get all sales for current hotel."""
    sales = await db.sales.find(
        {"hotel_id": hotel_id}, {"_id": 0}
    ).sort("timestamp", -1).to_list(1000)
    
    for sale in sales:
        if isinstance(sale.get('timestamp'), str):
            sale['timestamp'] = datetime.fromisoformat(sale['timestamp'])
    return sales


@router.post("/sales", response_model=Sale)
async def create_sale(
    sale_data: SaleCreate,
    current_user: User = Depends(get_current_user),
    hotel_id: str = Depends(get_hotel_id)
):
    """Create a new sale."""
    product = await db.products.find_one(
        {"id": sale_data.product_id, "hotel_id": hotel_id}, {"_id": 0}
    )
    if not product:
        raise HTTPException(status_code=404, detail="Produto não encontrado")
    
    if product['stock'] < sale_data.quantity:
        raise HTTPException(status_code=400, detail="Estoque insuficiente")
    
    total = product['price'] * sale_data.quantity
    sale = Sale(
        hotel_id=hotel_id,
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
        {"id": sale_data.product_id, "hotel_id": hotel_id},
        {"$inc": {"stock": -sale_data.quantity}}
    )
    
    return sale
