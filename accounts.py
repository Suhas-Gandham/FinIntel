from sqlalchemy import String, Numeric, ForeignKey, Date, Boolean, Text, DateTime, func, CheckConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID
import uuid
from app.database import Base

class Transaction(Base):
    __tablename__ = "transactions"
    __table_args__ = (
        CheckConstraint("transaction_type IN ('expense','income','transfer')"),
        CheckConstraint("amount <> 0"),
    )

    transaction_id:   Mapped[uuid.UUID]    = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    account_id:       Mapped[uuid.UUID]    = mapped_column(UUID(as_uuid=True), ForeignKey("accounts.account_id", ondelete="CASCADE"))
    category_id:      Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("categories.category_id", ondelete="SET NULL"), nullable=True)
    amount:           Mapped[float]        = mapped_column(Numeric(15, 2), nullable=False)
    transaction_date: Mapped[Date]         = mapped_column(Date, nullable=False)
    merchant_name:    Mapped[str | None]   = mapped_column(String(200))
    description:      Mapped[str | None]   = mapped_column(Text)
    transaction_type: Mapped[str]          = mapped_column(String(20), default="expense")
    is_anomaly:       Mapped[bool]         = mapped_column(Boolean, default=False)
    transfer_pair_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), nullable=True)
    created_at:       Mapped[DateTime]     = mapped_column(DateTime(timezone=True), server_default=func.now())

    account:  Mapped["Account"]           = relationship(back_populates="transactions")
    category: Mapped["Category | None"]   = relationship(back_populates="transactions")