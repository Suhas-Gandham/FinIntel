from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, text
from uuid import UUID

from app.database import get_db
from app.models.budget import Budget
from app.models.user import User
from app.schemas.budget import BudgetCreate, BudgetResponse
from app.routers.auth import get_current_user

router = APIRouter(prefix="/budgets", tags=["Budgets"])

@router.get("/", response_model=list[BudgetResponse])
async def get_budgets(current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Budget).where(Budget.user_id == current_user.user_id))
    return result.scalars().all()

@router.post("/", response_model=BudgetResponse, status_code=201)
async def create_budget(data: BudgetCreate, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    budget = Budget(user_id=current_user.user_id, **data.model_dump())
    db.add(budget)
    await db.flush()
    return budget

@router.get("/status")
async def get_budget_status(current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        text("SELECT * FROM vw_budget_status WHERE user_id = :uid"),
        {"uid": str(current_user.user_id)}
    )
    return result.mappings().all()

@router.post("/rollover")
async def rollover_budget(month: int, year: int, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        text("SELECT fn_rollover_budget(:uid, :month, :year)"),
        {"uid": str(current_user.user_id), "month": month, "year": year}
    )
    count = result.scalar()
    await db.commit()
    return {"status": "success", "categories_rolled_over": count}