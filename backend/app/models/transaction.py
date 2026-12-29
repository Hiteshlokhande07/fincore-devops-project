from sqlalchemy import Column, Integer, String, Numeric, DateTime
from sqlalchemy.sql import func

from app.core.database import Base


class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)

    name = Column(String(100), nullable=False)

    category = Column(String(100), nullable=False)

    amount = Column(Numeric(12, 2), nullable=False)

    type = Column(String(20), nullable=False)

    status = Column(String(30), default="Completed")

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )
