from sqlalchemy import String, Numeric, ForeignKey, DateTime, func, CheckConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID
import uuid
from app.database import Base

class Account(Base):
    __tablename__ = "accounts"
    __table_args__ = (
        CheckConstraint("account_type IN ('checking','savings','credit_card','cash','investment')"),
    )

    account_id:      Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id:         Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.user_id", ondelete="CASCADE"))
    account_name:    Mapped[str]       = mapped_column(String(100), nullable=False)
    account_type:    Mapped[str]       = mapped_column(String(50), default="checking")
    current_balance: Mapped[float]     = mapped_column(Numeric(15, 2), default=0.00)
    currency:        Mapped[str]       = mapped_column(String(3), default="USD")
    created_at:      Mapped[DateTime]  = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at:      Mapped[DateTime]  = mapped_column(DateTime(timezone=True), server_default=func.now())

    user:         Mapped["User"]            = relationship(back_populates="accounts")
    transactions: Mapped[list["Transaction"]] = relationship(back_populates="account", cascade="all, delete")