
from datetime import datetime
from decimal import Decimal
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class CardCreate(BaseModel):
    cardholder_name: str = Field(min_length=2, max_length=100)

    card_number: str = Field(min_length=4, max_length=30)

    card_type: str = Field(min_length=2, max_length=30)

    card_network: str = Field(min_length=2, max_length=30)

    expiry_month: int = Field(ge=1, le=12)

    expiry_year: int = Field(ge=2026, le=2100)

    available_balance: Decimal = Field(
        default=Decimal("0.00"),
        ge=0,
        max_digits=12,
        decimal_places=2
    )

    status: str = Field(default="Active", max_length=20)


class CardUpdate(BaseModel):
    cardholder_name: Optional[str] = Field(
        default=None, min_length=2, max_length=100
    )

    card_number: Optional[str] = Field(
        default=None, min_length=4, max_length=30
    )

    card_type: Optional[str] = Field(
        default=None, min_length=2, max_length=30
    )

    card_network: Optional[str] = Field(
        default=None, min_length=2, max_length=30
    )

    expiry_month: Optional[int] = Field(
        default=None, ge=1, le=12
    )

    expiry_year: Optional[int] = Field(
        default=None, ge=2026, le=2100
    )

    available_balance: Optional[Decimal] = Field(
        default=None,
        ge=0,
        max_digits=12,
        decimal_places=2
    )

    status: Optional[str] = Field(
        default=None, max_length=20
    )


class CardResponse(BaseModel):
    id: int
    cardholder_name: str
    card_number: str
    card_type: str
    card_network: str
    expiry_month: int
    expiry_year: int
    available_balance: Decimal
    status: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
