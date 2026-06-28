from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, text
from uuid import UUID

from app.database import get_db
from app.models.account import Account
from app.models.user import User
from app.schemas.account import AccountCreate, AccountResponse, TransferRequest
from app.routers.auth import get_current_user
from app.services.transaction_service import perform_transfer, refresh_net_worth

router = APIRouter(prefix="/accounts", tags=["Accounts"])

@router.get("/", response_model=list[AccountResponse])
async def get_accounts(current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Account).where(Account.user_id == current_user.user_id))
    return result.scalars().all()

@router.post("/", response_model=AccountResponse, status_code=201)
async def create_account(data: AccountCreate, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    account = Account(user_id=current_user.user_id, **data.model_dump())
    db.add(account)
    await db.flush()
    await refresh_net_worth(db)
    return account

@router.post("/transfer")
async def transfer(data: TransferRequest, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    # Verify both accounts belong to this user
    for acc_id in [data.from_account_id, data.to_account_id]:
        result = await db.execute(select(Account).where(Account.account_id == acc_id, Account.user_id == current_user.user_id))
        if not result.scalar_one_or_none():
            raise HTTPException(status_code=404, detail=f"Account {acc_id} not found")

    pair_id = await perform_transfer(db, data.from_account_id, data.to_account_id, data.amount, data.description)
    await refresh_net_worth(db)
    return {"status": "success", "transfer_pair_id": str(pair_id), "message": f"Transferred ${data.amount:.2f} successfully"}

@router.get("/net-worth")
async def get_net_worth(current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        text("SELECT * FROM mat_vw_user_net_worth WHERE user_id = :uid"),
        {"uid": str(current_user.user_id)}
    )
    row = result.mappings().first()
    if not row:
        return {"net_worth": 0, "total_assets": 0, "total_liabilities": 0}
    return dict(row)