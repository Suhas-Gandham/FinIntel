from pydantic import BaseModel, field_validator
from uuid import UUID

class BudgetCreate(BaseModel):
    category_id: UUID
    month: int
    year: int
    allocated_amount: float

    @field_validator("month")
    @classmethod
    def valid_month(cls, v):
        if not 1 <= v <= 12:
            raise ValueError("Month must be between 1 and 12")
        return v

    @field_validator("allocated_amount")
    @classmethod
    def positive_amount(cls, v):
        if v <= 0:
            raise ValueError("Budget must be positive")
        return v

class BudgetResponse(BaseModel):
    budget_id: UUID
    category_id: UUID
    month: int
    year: int
    allocated_amount: float
    spent_amount: float
    rollover_amount: float

    model_config = {"from_attributes": True}