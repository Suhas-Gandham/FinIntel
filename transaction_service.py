from pydantic import BaseModel, field_validator
from uuid import UUID
from typing import Literal

class AccountCreate(BaseModel):
    account_name: str
    account_type: Literal["checking","savings","credit_card","cash","investment"] = "checking"
    currency: str = "USD"

class AccountResponse(BaseModel):
    account_id: UUID
    account_name: str
    account_type: str
    current_balance: float
    currency: str

    model_config = {"from_attributes": True}

class TransferRequest(BaseModel):
    from_account_id: UUID
    to_account_id: UUID
    amount: float
    description: str = "Account transfer"

    @field_validator("amount")
    @classmethod
    def amount_must_be_positive(cls, v):
        if v <= 0:
            raise ValueError("Transfer amount must be positive")
        return v