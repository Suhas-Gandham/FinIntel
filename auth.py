from sqlalchemy import String, DateTime, func
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID
import uuid
from app.database import Base

class User(Base):
    __tablename__ = "users"

    user_id:       Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email:         Mapped[str]       = mapped_column(String(255), unique=True, nullable=False)
    password_hash: Mapped[str]       = mapped_column(String, nullable=False)
    full_name:     Mapped[str | None]= mapped_column(String(100))
    created_at:    Mapped[DateTime]  = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at:    Mapped[DateTime]  = mapped_column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    # Relationships
    accounts:    Mapped[list["Account"]]   = relationship(back_populates="user", cascade="all, delete")  # type: ignore
    categories:  Mapped[list["Category"]]  = relationship(back_populates="user", cascade="all, delete")  # type: ignore
    budgets:     Mapped[list["Budget"]]    = relationship(back_populates="user", cascade="all, delete")  # type: ignore