from sqlalchemy import String, ForeignKey, DateTime, func
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID
import uuid
from app.database import Base

class Category(Base):
    __tablename__ = "categories"

    category_id:        Mapped[uuid.UUID]      = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id:            Mapped[uuid.UUID]      = mapped_column(UUID(as_uuid=True), ForeignKey("users.user_id", ondelete="CASCADE"))
    category_name:      Mapped[str]            = mapped_column(String(100), nullable=False)
    parent_category_id: Mapped[uuid.UUID|None] = mapped_column(UUID(as_uuid=True), ForeignKey("categories.category_id", ondelete="SET NULL"), nullable=True)
    color_hex:          Mapped[str]            = mapped_column(String(7), default="#6B7280")
    created_at:         Mapped[DateTime]       = mapped_column(DateTime(timezone=True), server_default=func.now())

    user:         Mapped["User"]              = relationship(back_populates="categories")
    transactions: Mapped[list["Transaction"]] = relationship(back_populates="category")
    budgets:      Mapped[list["Budget"]]      = relationship(back_populates="category")
    children:     Mapped[list["Category"]]    = relationship(back_populates="parent")
    parent:       Mapped["Category | None"]   = relationship(back_populates="children", remote_side="Category.category_id")