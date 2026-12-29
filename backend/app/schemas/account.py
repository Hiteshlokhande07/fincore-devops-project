


from datetime import datetime
from decimal import Decimal
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


# Schema for creating an account
class AccountCreate(BaseModel):
    account_name: str = Field(min_length=2, max_length=100)
    account_type: str = Field(min_length=2, max_length=50)
    account_number: str = Field(min_length=5, max_length=30)
    balance: Decimal = Field(default=Decimal("0.00"), ge=0)
    status: str = "Active"


# Schema for updating an existing account
class AccountUpdate(BaseModel):
    account_name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    account_type: Optional[str] = Field(default=None, min_length=2, max_length=50)
    balance: Optional[Decimal] = Field(default=None, ge=0)
    status: Optional[str] = None


# Schema for API response
class AccountResponse(BaseModel):
    id: int
    account_name: str
    account_type: str
    account_number: str
    balance: Decimal
    status: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
