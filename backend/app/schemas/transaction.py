
from datetime import datetime
from decimal import Decimal
from typing import Optional, Literal

from pydantic import BaseModel, ConfigDict, Field


TransactionType = Literal["credit", "debit"]


# CREATE TRANSACTION
class TransactionCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    category: str = Field(min_length=2, max_length=100)
    amount: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    type: TransactionType
    status: str = Field(default="Completed", max_length=30)


# UPDATE TRANSACTION
class TransactionUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    category: Optional[str] = Field(default=None, min_length=2, max_length=100)
    amount: Optional[Decimal] = Field(default=None, gt=0, max_digits=12, decimal_places=2)
    type: Optional[TransactionType] = None
    status: Optional[str] = Field(default=None, max_length=30)


# TRANSACTION RESPONSE
class TransactionResponse(BaseModel):
    id: int
    name: str
    category: str
    amount: Decimal
    type: str
    status: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
