
import json
from decimal import Decimal

from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import func
from redis.exceptions import RedisError

from app.api.auth import router as auth_router
from app.api.routes import router
from app.core.database import get_db
from app.core.redis import get_redis
from app.models.transaction import Transaction
from app.models.account import Account


app = FastAPI(
    title="FinCore API",
    description="Financial Transaction Management System",
    version="1.0.0"
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def home():
    return {
        "message": "Welcome to FinCore API",
        "status": "Running"
    }


@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "application": "FinCore",
        "service": "Backend API"
    }


@app.get("/api/dashboard/stats")
def dashboard_stats(db: Session = Depends(get_db)):

    redis_client = get_redis()
    cache_key = "fincore:dashboard:stats"

    # Step 1: Check Redis cache
    try:
        cached_data = redis_client.get(cache_key)

        if cached_data:
            return json.loads(cached_data)

    except (RedisError, ValueError):
        pass

    # Step 2: Cache miss - fetch data from PostgreSQL

    total_income = (
        db.query(func.sum(Transaction.amount))
        .filter(
            Transaction.type == "credit",
            Transaction.status == "Completed"
        )
        .scalar()
    )

    total_expenses = (
        db.query(func.sum(Transaction.amount))
        .filter(
            Transaction.type == "debit",
            Transaction.status == "Completed"
        )
        .scalar()
    )

    total_balance = (
        db.query(func.sum(Account.balance))
        .filter(Account.status == "Active")
        .scalar()
    )

    active_accounts = (
        db.query(func.count(Account.id))
        .filter(Account.status == "Active")
        .scalar()
    )

    total_income = total_income or Decimal("0.00")
    total_expenses = total_expenses or Decimal("0.00")
    total_balance = total_balance or Decimal("0.00")

    savings = total_income - total_expenses

    response_data = {
        "total_balance": float(total_balance),
        "total_income": float(total_income),
        "total_expenses": float(total_expenses),
        "savings": float(savings),
        "active_accounts": active_accounts or 0
    }

    # Step 3: Store result in Redis for 60 seconds
    try:
        redis_client.setex(
            cache_key,
            60,
            json.dumps(response_data)
        )

    except RedisError:
        pass

    return response_data


app.include_router(router, prefix="/api")
app.include_router(auth_router, prefix="/api")
