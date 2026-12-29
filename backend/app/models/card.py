
from sqlalchemy import Column, Integer, String, Numeric, DateTime
from sqlalchemy.sql import func

from app.core.database import Base


class Card(Base):
    __tablename__ = "cards"

    id = Column(Integer, primary_key=True, index=True)

    cardholder_name = Column(String(100), nullable=False)

    card_number = Column(String(30), unique=True, nullable=False)

    card_type = Column(String(30), nullable=False)

    card_network = Column(String(30), nullable=False)

    expiry_month = Column(Integer, nullable=False)

    expiry_year = Column(Integer, nullable=False)

    available_balance = Column(
        Numeric(12, 2),
        nullable=False,
        default=0
    )

    status = Column(
        String(20),
        nullable=False,
        default="Active"
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )
