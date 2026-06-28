from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.database import get_db
from app.models.category import Category
from app.models.user import User
from app.routers.auth import get_current_user
from pydantic import BaseModel
from uuid import UUID

router = APIRouter(prefix="/categories", tags=["Categories"])

class CategoryCreate(BaseModel):
    category_name: str
    color_hex: str = "#6B7280"
    parent_category_id: UUID | None = None

class CategoryResponse(BaseModel):
    category_id: UUID
    category_name: str
    color_hex: str
    model_config = {"from_attributes": True}

@router.get("/", response_model=list[CategoryResponse])
async def get_categories(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Category).where(Category.user_id == current_user.user_id)
    )
    return result.scalars().all()

@router.post("/", response_model=CategoryResponse, status_code=201)
async def create_category(
    data: CategoryCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    cat = Category(user_id=current_user.user_id, **data.model_dump())
    db.add(cat)
    await db.flush()
    return cat