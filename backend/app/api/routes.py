
import json

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from redis.exceptions import RedisError

from app.core.database import get_db
from app.core.redis import get_redis

from app.models.transaction import Transaction
from app.models.account import Account
from app.models.card import Card

from app.schemas.transaction import (
    TransactionResponse,
    TransactionCreate,
    TransactionUpdate
)
from app.schemas.account import AccountResponse, AccountCreate, AccountUpdate
from app.schemas.card import CardResponse, CardCreate, CardUpdate

router = APIRouter()


# ==========================================
# GET TRANSACTIONS API
# ==========================================

@router.get(
    "/transactions",
    response_model=list[TransactionResponse]
)
def get_transactions(db: Session = Depends(get_db)):

    redis_client = get_redis()
    cache_key = "fincore:transactions"

    try:
        cached_data = redis_client.get(cache_key)

        if cached_data:
            return json.loads(cached_data)

    except (RedisError, ValueError):
        pass

    transactions = (
        db.query(Transaction)
        .order_by(Transaction.created_at.desc())
        .all()
    )

    response_data = [
        TransactionResponse.model_validate(item).model_dump(mode="json")
        for item in transactions
    ]

    try:
        redis_client.setex(cache_key, 60, json.dumps(response_data))
    except RedisError:
        pass


    return response_data



# ==========================================
# POST CREATE TRANSACTION API
# ==========================================

@router.post(
    "/transactions",
    response_model=TransactionResponse,
    status_code=201
)
def create_transaction(
    transaction: TransactionCreate,
    db: Session = Depends(get_db)
):

    # Step 1: Create transaction object
    new_transaction = Transaction(
        name=transaction.name,
        category=transaction.category,
        amount=transaction.amount,
        type=transaction.type,
        status=transaction.status
    )

    # Step 2: Save transaction in PostgreSQL
    db.add(new_transaction)
    db.commit()
    db.refresh(new_transaction)

    # Step 3: Invalidate Redis cache
    try:
        redis_client = get_redis()

        redis_client.delete(
            "fincore:transactions",
            "fincore:dashboard:stats"
        )

    except RedisError:
        pass

    # Step 4: Return created transaction
    return new_transaction




# ==========================================
# PUT UPDATE TRANSACTION API
# ==========================================

@router.put(
    "/transactions/{transaction_id}",
    response_model=TransactionResponse
)
def update_transaction(
    transaction_id: int,
    transaction: TransactionUpdate,
    db: Session = Depends(get_db)
):

    # Step 1: Find transaction
    existing_transaction = (
        db.query(Transaction)
        .filter(Transaction.id == transaction_id)
        .first()
    )

    if existing_transaction is None:
        raise HTTPException(
            status_code=404,
            detail="Transaction not found"
        )

    # Step 2: Get provided fields
    update_data = transaction.model_dump(
        exclude_unset=True,
        exclude_none=True
    )

    if not update_data:
        raise HTTPException(
            status_code=400,
            detail="No fields provided for update"
        )

    # Step 3: Update fields
    for field, value in update_data.items():
        setattr(existing_transaction, field, value)

    # Step 4: Save changes
    db.commit()
    db.refresh(existing_transaction)

    # Step 5: Invalidate Redis cache
    try:
        redis_client = get_redis()

        redis_client.delete(
            "fincore:transactions",
            "fincore:dashboard:stats"
        )

    except RedisError:
        pass

    return existing_transaction



@router.put(
    "/cards/{card_id}",
    response_model=CardResponse
)
def update_card(
    card_id: int,
    card: CardUpdate,
    db: Session = Depends(get_db)
):
    existing_card = (
        db.query(Card)
        .filter(Card.id == card_id)
        .first()
    )

    if existing_card is None:
        raise HTTPException(
            status_code=404,
            detail="Card not found"
        )

    update_data = card.model_dump(
        exclude_unset=True,
        exclude_none=True
    )

    if not update_data:
        raise HTTPException(
            status_code=400,
            detail="No fields provided for update"
        )

    for field, value in update_data.items():
        setattr(existing_card, field, value)

    try:
        db.commit()
        db.refresh(existing_card)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Card number already exists"
        )

    try:
        redis_client = get_redis()
        redis_client.delete("fincore:cards")
    except RedisError:
        pass

    return existing_card

# ==========================================
# DELETE TRANSACTION API
# ==========================================

@router.delete("/transactions/{transaction_id}")
def delete_transaction(
    transaction_id: int,
    db: Session = Depends(get_db)
):

    # Step 1: Find transaction
    existing_transaction = (
        db.query(Transaction)
        .filter(Transaction.id == transaction_id)
        .first()
    )

    # Step 2: Check transaction exists
    if existing_transaction is None:
        raise HTTPException(
            status_code=404,
            detail="Transaction not found"
        )

    # Step 3: Delete transaction
    db.delete(existing_transaction)
    db.commit()

    # Step 4: Invalidate Redis cache
    try:
        redis_client = get_redis()

        redis_client.delete(
            "fincore:transactions",
            "fincore:dashboard:stats"
        )

    except RedisError:
        pass

    # Step 5: Return response
    return {
        "message": "Transaction deleted successfully",
        "transaction_id": transaction_id
    }


# ==========================================
# GET ACCOUNTS API
# ==========================================

@router.get(
    "/accounts",
    response_model=list[AccountResponse]
)
def get_accounts(db: Session = Depends(get_db)):

    redis_client = get_redis()
    cache_key = "fincore:accounts"

    try:
        cached_data = redis_client.get(cache_key)

        if cached_data:
            return json.loads(cached_data)

    except (RedisError, ValueError):
        pass

    accounts = (
        db.query(Account)
        .order_by(Account.id.asc())
        .all()
    )

    response_data = [
        AccountResponse.model_validate(item).model_dump(mode="json")
        for item in accounts
    ]

    try:
        redis_client.setex(cache_key, 60, json.dumps(response_data))
    except RedisError:
        pass

    return response_data


# ==========================================
# POST ACCOUNT API
# ==========================================

@router.post(
    "/accounts",
    response_model=AccountResponse,
    status_code=201
)
def create_account(
    account: AccountCreate,
    db: Session = Depends(get_db)
):

    new_account = Account(
        account_name=account.account_name,
        account_type=account.account_type,
        account_number=account.account_number,
        balance=account.balance,
        status=account.status
    )

    db.add(new_account)

    try:
        db.commit()
        db.refresh(new_account)

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Account number already exists"
        )

    # Invalidate affected Redis caches
    try:
        redis_client = get_redis()

        redis_client.delete(
            "fincore:accounts",
            "fincore:dashboard:stats"
        )

    except RedisError:
        pass

    return new_account



# ==========================================
# PUT UPDATE ACCOUNT API
# ==========================================

@router.put(
    "/accounts/{account_id}",
    response_model=AccountResponse
)
def update_account(
    account_id: int,
    account: AccountUpdate,
    db: Session = Depends(get_db)
):

    # Step 1: Find account in PostgreSQL
    existing_account = (
        db.query(Account)
        .filter(Account.id == account_id)
        .first()
    )

    if existing_account is None:
        raise HTTPException(
            status_code=404,
            detail="Account not found"
        )

    # Step 2: Get only fields provided by the user
    update_data = account.model_dump(exclude_unset=True)

    if not update_data:
        raise HTTPException(
            status_code=400,
            detail="No fields provided for update"
        )

    # Step 3: Update account fields
    for field, value in update_data.items():
        setattr(existing_account, field, value)

    # Step 4: Save changes in PostgreSQL
    db.commit()
    db.refresh(existing_account)

    # Step 5: Invalidate affected Redis caches
    try:
        redis_client = get_redis()

        redis_client.delete(
            "fincore:accounts",
            "fincore:dashboard:stats"
        )

    except RedisError:
        pass

    return existing_account


@router.delete("/cards/{card_id}")
def delete_card(
    card_id: int,
    db: Session = Depends(get_db)
):
    existing_card = (
        db.query(Card)
        .filter(Card.id == card_id)
        .first()
    )

    if existing_card is None:
        raise HTTPException(
            status_code=404,
            detail="Card not found"
        )

    db.delete(existing_card)
    db.commit()

    try:
        redis_client = get_redis()
        redis_client.delete("fincore:cards")
    except RedisError:
        pass

    return {
        "message": "Card deleted successfully",
        "card_id": card_id
    }



# ==========================================
# DELETE ACCOUNT API
# ==========================================

@router.delete("/accounts/{account_id}")
def delete_account(
    account_id: int,
    db: Session = Depends(get_db)
):

    # Step 1: Find account in PostgreSQL
    existing_account = (
        db.query(Account)
        .filter(Account.id == account_id)
        .first()
    )

    # Step 2: Check whether account exists
    if existing_account is None:
        raise HTTPException(
            status_code=404,
            detail="Account not found"
        )

    # Step 3: Delete account
    db.delete(existing_account)
    db.commit()

    # Step 4: Invalidate Redis cache
    try:
        redis_client = get_redis()

        redis_client.delete(
            "fincore:accounts",
            "fincore:dashboard:stats"
        )

    except RedisError:
        pass

    # Step 5: Return success response
    return {
        "message": "Account deleted successfully",
        "account_id": account_id
    }

# ==========================================
# GET CARDS API
# ==========================================

@router.get(
    "/cards",
    response_model=list[CardResponse]
)
def get_cards(db: Session = Depends(get_db)):

    redis_client = get_redis()
    cache_key = "fincore:cards"

    try:
        cached_data = redis_client.get(cache_key)

        if cached_data:
            return json.loads(cached_data)

    except (RedisError, ValueError):
        pass

    cards = (
        db.query(Card)
        .order_by(Card.id.asc())
        .all()
    )

    response_data = [
        CardResponse.model_validate(item).model_dump(mode="json")
        for item in cards
    ]

    try:
        redis_client.setex(cache_key, 60, json.dumps(response_data))
    except RedisError:
        pass

    return response_data


@router.post(
    "/cards",
    response_model=CardResponse,
    status_code=201
)
def create_card(
    card: CardCreate,
    db: Session = Depends(get_db)
):
    new_card = Card(
        cardholder_name=card.cardholder_name,
        card_number=card.card_number,
        card_type=card.card_type,
        card_network=card.card_network,
        expiry_month=card.expiry_month,
        expiry_year=card.expiry_year,
        available_balance=card.available_balance,
        status=card.status
    )

    db.add(new_card)

    try:
        db.commit()
        db.refresh(new_card)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Card number already exists"
        )

    try:
        redis_client = get_redis()
        redis_client.delete("fincore:cards")
    except RedisError:
        pass

    return new_card
