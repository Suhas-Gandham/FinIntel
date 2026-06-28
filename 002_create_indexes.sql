from pydantic import BaseModel, field_validator
from uuid import UUID
from datetime import date
from typing import Literal

class TransactionCreate(BaseModel):
    account_id: UUID
    category_id: UUID | None = None
    amount: float
    transaction_date: date
    merchant_name: str | None = None
    description: str | None = None
    transaction_type: Literal["expense","income","transfer"] = "expense"

    @field_validator("amount")
    @classmethod
    def amount_not_zero(cls, v):
        if v == 0:
            raise ValueError("Amount cannot be zero")
        return v

class TransactionResponse(BaseModel):
    transaction_id: UUID
    account_id: UUID
    category_id: UUID | None
    amount: float
    transaction_date: date
    merchant_name: str | None
    description: str | None
    transaction_type: str
    is_anomaly: bool

    model_config = {"from_attributes": True}