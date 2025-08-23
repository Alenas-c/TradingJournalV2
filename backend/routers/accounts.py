from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from database import get_db
from auth import get_current_user
from schemas import AccountResponse
from services import AccountService
from models import User

router = APIRouter(prefix="/accounts", tags=["accounts"])

@router.get("/", response_model=List[AccountResponse])
async def get_accounts(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get user's trading accounts"""
    accounts = AccountService.get_user_accounts(db, current_user.id)
    return accounts

@router.post("/sync", response_model=List[AccountResponse])
async def sync_accounts(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Sync accounts from MyFxBook"""
    print(f"SYNC DEBUG: User {current_user.id} with session {current_user.myfxbook_session[:10]}...")
    if not current_user.myfxbook_session:
        print("SYNC DEBUG: No MyFxBook session!")
        raise HTTPException(status_code=401, detail="MyFxBook session not found")
    
    accounts = await AccountService.sync_accounts(db, current_user)
    print(f"SYNC DEBUG: Got {len(accounts)} accounts from MyFxBook")
    return accounts

@router.get("/{account_id}", response_model=AccountResponse)
async def get_account(
    account_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get specific account details"""
    accounts = AccountService.get_user_accounts(db, current_user.id)
    account = next((acc for acc in accounts if acc.id == account_id), None)
    
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")
    
    return account
