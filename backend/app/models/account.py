from sqlalchemy import Column, Integer, String, Numeric, DateTime
from sqlalchemy.sql import func

from app.core.database import Base


class Account(Base):
    __tablename__ = "accounts"

    id = Column(Integer, primary_key=True, index=True)

    account_name = Column(String(100), nullable=False)

    account_type = Column(String(50), nullable=False)

    account_number = Column(String(30), unique=True, nullable=False)

    balance = Column(Numeric(12, 2), nullable=False, default=0)

    status = Column(String(20), nullable=False, default="Active")

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )
