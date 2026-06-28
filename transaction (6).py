from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, text
from uuid import UUID
from datetime import date

from app.database import get_db
from app.models.transaction import Transaction
from app.models.account import Account
from app.models.user import User
from app.schemas.transaction import TransactionCreate, TransactionResponse
from app.routers.auth import get_current_user
from app.services.transaction_service import run_anomaly_detection

router = APIRouter(prefix="/transactions", tags=["Transactions"])

@router.get("/", response_model=list[TransactionResponse])
async def get_transactions(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    limit: int = Query(50, le=200),
    offset: int = Query(0),
):
    result = await db.execute(
        select(Transaction)
        .join(Account, Transaction.account_id == Account.account_id)
        .where(Account.user_id == current_user.user_id)
        .order_by(Transaction.transaction_date.desc())
        .limit(limit).offset(offset)
    )
    return result.scalars().all()

@router.post("/", response_model=TransactionResponse, status_code=201)
async def create_transaction(
    data: TransactionCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    tx = Transaction(**data.model_dump())
    db.add(tx)
    await db.flush()
    # Run anomaly detection after every new transaction
    await run_anomaly_detection(db, current_user.user_id)
    # Also refresh net worth materialized view
    await db.execute(text("REFRESH MATERIALIZED VIEW CONCURRENTLY mat_vw_user_net_worth"))
    await db.commit()
    return tx

@router.get("/anomalies")
async def get_anomalies(current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        text("SELECT * FROM vw_anomalies WHERE user_id = :uid"),
        {"uid": str(current_user.user_id)}
    )
    return result.mappings().all()

@router.get("/monthly-summary")
async def get_monthly_summary(current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        text("SELECT * FROM vw_monthly_summary WHERE user_id = :uid ORDER BY year DESC, month DESC"),
        {"uid": str(current_user.user_id)}
    )
    return result.mappings().all()

@router.get("/ledger/{account_id}")
async def get_ledger(account_id: UUID, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        text("SELECT * FROM vw_account_ledger WHERE account_id = :aid AND user_id = :uid ORDER BY transaction_date DESC"),
        {"aid": str(account_id), "uid": str(current_user.user_id)}
    )
    return result.mappings().all()