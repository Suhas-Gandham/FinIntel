from sqlalchemy import Numeric, ForeignKey, SmallInteger, DateTime, func, UniqueConstraint, CheckConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID
import uuid
from app.database import Base

class Budget(Base):
    __tablename__ = "budgets"
    __table_args__ = (
        UniqueConstraint("user_id", "category_id", "month", "year"),
        CheckConstraint("month BETWEEN 1 AND 12"),
        CheckConstraint("allocated_amount > 0"),
    )

    budget_id:        Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id:          Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.user_id", ondelete="CASCADE"))
    category_id:      Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("categories.category_id", ondelete="CASCADE"))
    month:            Mapped[int]       = mapped_column(SmallInteger, nullable=False)
    year:             Mapped[int]       = mapped_column(SmallInteger, nullable=False)
    allocated_amount: Mapped[float]     = mapped_column(Numeric(15, 2), nullable=False)
    spent_amount:     Mapped[float]     = mapped_column(Numeric(15, 2), default=0.00)
    rollover_amount:  Mapped[float]     = mapped_column(Numeric(15, 2), default=0.00)
    created_at:       Mapped[DateTime]  = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at:       Mapped[DateTime]  = mapped_column(DateTime(timezone=True), server_default=func.now())

    user:     Mapped["User"]     = relationship(back_populates="budgets")
    category: Mapped["Category"] = relationship(back_populates="budgets")