from fastapi import APIRouter, Depends, HTTPException, Query, File, UploadFile
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime
import logging
import os
import uuid

from database import get_db
from auth import get_current_user
from schemas import TradeResponse
from services import TradeService, AccountService
from models import User, Trade
from myfxbook_client import myfxbook_client

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/trades", tags=["trades"])

@router.get("/{account_id}", response_model=List[TradeResponse])
async def get_trades(
    account_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    limit: int = Query(100, le=1000),
    offset: int = Query(0, ge=0),
    symbol: Optional[str] = Query(None),
    start_date: Optional[datetime] = Query(None),
    end_date: Optional[datetime] = Query(None)
):
    """Get trades for specific account"""
    # Verify user owns this account
    accounts = AccountService.get_user_accounts(db, current_user.id)
    account = next((acc for acc in accounts if acc.id == account_id), None)
    
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")
    
    trades = TradeService.get_account_trades(
        db, account_id, limit, offset, symbol, start_date, end_date
    )
    return trades

@router.post("/{account_id}/sync", response_model=List[TradeResponse])
async def sync_trades(
    account_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Sync trades from MyFxBook"""
    if not current_user.myfxbook_session:
        raise HTTPException(status_code=401, detail="MyFxBook session not found")
    
    # Verify user owns this account
    accounts = AccountService.get_user_accounts(db, current_user.id)
    account = next((acc for acc in accounts if acc.id == account_id), None)
    
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")
    
    trades = await TradeService.sync_trades(db, account, current_user)
    return trades

@router.get("/{account_id}/debug-myfxbook")
async def debug_myfxbook_data(
    account_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Debug endpoint to see raw MyFxBook API responses"""
    if not current_user.myfxbook_session:
        raise HTTPException(status_code=401, detail="MyFxBook session not found")
    
    # Verify user owns this account
    accounts = AccountService.get_user_accounts(db, current_user.id)
    account = next((acc for acc in accounts if acc.id == account_id), None)
    
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")
    
    # Get raw data from MyFxBook API
    try:
        # Get daily gain data (this might contain the equity curve!)
        from datetime import datetime, timedelta
        end_date = datetime.now().strftime("%Y-%m-%d")
        # Go back 2 years to capture all historical data
        start_date = (datetime.now() - timedelta(days=730)).strftime("%Y-%m-%d")
        
        history_result = await myfxbook_client.get_account_history(
            current_user.myfxbook_session, account.myfxbook_account_id, start_date, end_date
        )
        
        open_trades_result = await myfxbook_client.get_open_trades(
            current_user.myfxbook_session, account.myfxbook_account_id
        )
        
        account_stats_result = await myfxbook_client.get_account_stats(
            current_user.myfxbook_session, account.myfxbook_account_id
        )
        
        daily_gain_result = await myfxbook_client.get_daily_gain(
            current_user.myfxbook_session, account.myfxbook_account_id, start_date, end_date
        )
        
        return {
            "account_id": account_id,
            "myfxbook_account_id": account.myfxbook_account_id,
            "history_response": history_result,
            "open_trades_response": open_trades_result,
            "account_stats_response": account_stats_result,
            "daily_gain_response": daily_gain_result
        }
        
    except Exception as e:
        logger.error(f"Debug MyFxBook error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Debug error: {str(e)}")

@router.post("/{trade_id}/screenshot")
async def upload_screenshot(
    trade_id: int,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Upload screenshot for a trade"""
    # Verify trade exists and belongs to user
    trade = db.query(Trade).filter(Trade.id == trade_id).first()
    if not trade:
        raise HTTPException(status_code=404, detail="Trade not found")
    
    # Verify user owns the account that this trade belongs to
    accounts = AccountService.get_user_accounts(db, current_user.id)
    user_account_ids = [acc.id for acc in accounts]
    
    if trade.account_id not in user_account_ids:
        raise HTTPException(status_code=403, detail="Access denied")
    
    # Validate file type
    if not file.content_type or not file.content_type.startswith('image/'):
        raise HTTPException(status_code=400, detail="File must be an image")
    
    # Create upload directory if it doesn't exist
    upload_dir = "uploads/trade_screenshots"
    os.makedirs(upload_dir, exist_ok=True)
    
    # Generate unique filename
    file_extension = file.filename.split('.')[-1] if file.filename and '.' in file.filename else 'jpg'
    filename = f"{uuid.uuid4()}.{file_extension}"
    file_path = os.path.join(upload_dir, filename)
    
    # Save file
    try:
        with open(file_path, "wb") as buffer:
            content = await file.read()
            buffer.write(content)
    except Exception as e:
        logger.error(f"Error saving file: {str(e)}")
        raise HTTPException(status_code=500, detail="Error saving file")
    
    # Update trade with screenshot path
    trade.screenshot_path = file_path
    db.commit()
    
    return {"message": "Screenshot uploaded successfully", "path": file_path}

@router.delete("/{trade_id}/screenshot")
async def delete_screenshot(
    trade_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Delete screenshot for a trade"""
    # Verify trade exists and belongs to user
    trade = db.query(Trade).filter(Trade.id == trade_id).first()
    if not trade:
        raise HTTPException(status_code=404, detail="Trade not found")
    
    # Verify user owns the account that this trade belongs to
    accounts = AccountService.get_user_accounts(db, current_user.id)
    user_account_ids = [acc.id for acc in accounts]
    
    if trade.account_id not in user_account_ids:
        raise HTTPException(status_code=403, detail="Access denied")
    
    # Delete file if it exists
    if trade.screenshot_path and os.path.exists(trade.screenshot_path):
        try:
            os.remove(trade.screenshot_path)
        except Exception as e:
            logger.warning(f"Could not delete file {trade.screenshot_path}: {str(e)}")
    
    # Remove screenshot path from trade
    trade.screenshot_path = None
    db.commit()
    
    return {"message": "Screenshot deleted successfully"}

