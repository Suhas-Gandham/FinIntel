from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import text
from uuid import UUID

async def run_anomaly_detection(db: AsyncSession, user_id: UUID):
    """Call the Postgres stored function to detect duplicate transactions."""
    result = await db.execute(
        text("SELECT * FROM fn_detect_anomalies(:uid)"),
        {"uid": str(user_id)}
    )
    await db.commit()
    return result.mappings().all()

async def perform_transfer(db: AsyncSession, from_account_id: UUID,
                           to_account_id: UUID, amount: float, description: str):
    """Call the ACID-safe Postgres transfer function."""
    result = await db.execute(
        text("SELECT fn_transfer_between_accounts(:from_id, :to_id, :amt, :desc)"),
        {
            "from_id": str(from_account_id),
            "to_id":   str(to_account_id),
            "amt":     amount,
            "desc":    description,
        }
    )
    await db.commit()
    return result.scalar()

async def refresh_net_worth(db: AsyncSession):
    """Refresh the materialized view after significant changes."""
    await db.execute(text("REFRESH MATERIALIZED VIEW CONCURRENTLY mat_vw_user_net_worth"))
    await db.commit()