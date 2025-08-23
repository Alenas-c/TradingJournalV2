from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import and_
from myfxbook_client import myfxbook_client
from typing import Optional, List
from datetime import datetime, timedelta

from database import get_db
from auth import get_current_user
from schemas import TradingStats, TradingCalendar
from services import StatsService, AccountService
from models import User, PerformanceSnapshot, Trade

router = APIRouter(prefix="/stats", tags=["statistics"])

@router.get("/{account_id}/trading", response_model=TradingStats)
async def get_trading_stats(
    account_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get trading statistics for account"""
    try:
        # Verify user owns this account
        accounts = AccountService.get_user_accounts(db, current_user.id)
        account = next((acc for acc in accounts if acc.id == account_id), None)
        
        if not account:
            raise HTTPException(status_code=404, detail="Account not found")
        
        stats = StatsService.calculate_trading_stats(db, account_id)
        return stats
    except Exception as e:
        print(f"Error calculating trading stats for account {account_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error calculating trading stats: {str(e)}")

@router.get("/{account_id}/calendar", response_model=TradingCalendar)
async def get_trading_calendar(
    account_id: int,
    year: int = Query(...),
    month: int = Query(..., ge=1, le=12),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get trading calendar for specific month"""
    # Verify user owns this account
    accounts = AccountService.get_user_accounts(db, current_user.id)
    account = next((acc for acc in accounts if acc.id == account_id), None)
    
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")
    
    calendar = StatsService.get_trading_calendar(db, account_id, year, month)
    return calendar

@router.get("/{account_id}/monthly-return")
async def get_monthly_return(
    account_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get current month return percentage"""
    # Verify user owns this account
    accounts = AccountService.get_user_accounts(db, current_user.id)
    account = next((acc for acc in accounts if acc.id == account_id), None)
    
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")
    
    # Calculate monthly return
    from datetime import timezone
    current_date = datetime.now(timezone.utc)
    month_start = datetime(current_date.year, current_date.month, 1, tzinfo=timezone.utc)
    
    # Also check all trades to see what months we have data for
    all_trades = db.query(Trade).filter(
        and_(
            Trade.account_id == account_id,
            Trade.close_time.isnot(None)
        )
    ).order_by(Trade.close_time.desc()).limit(10).all()
    
    print(f"DEBUG: Current date = {current_date}")
    print(f"DEBUG: Recent trades dates:")
    for trade in all_trades:
        print(f"  {trade.symbol}: {trade.close_time} profit={trade.profit}")
    
    # Get trades from this month
    trades = db.query(Trade).filter(
        and_(
            Trade.account_id == account_id,
            Trade.close_time.isnot(None),
            Trade.close_time >= month_start
        )
    ).all()
    
    print(f"DEBUG Monthly Return: Found {len(trades)} trades for month {current_date.strftime('%B %Y')}")
    print(f"DEBUG Monthly Return: Month start = {month_start}")
    print(f"DEBUG Monthly Return: Account balance = {account.balance}")
    
    if not trades:
        print("DEBUG Monthly Return: No trades found for this month")
        return {"monthly_return": 0.0, "month_profit": 0.0, "trades_count": 0, "month": current_date.strftime("%B %Y")}
    
    if not account.balance or account.balance <= 0:
        print("DEBUG Monthly Return: No account balance")
        return {"monthly_return": 0.0, "month_profit": 0.0, "trades_count": len(trades), "month": current_date.strftime("%B %Y")}
    
    # SIMPLE: Calculate monthly return using real trade history
    print("DEBUG Monthly Return: Using simple approach - build from trade history")
    
    # Get initial balance from REAL MyFxBook data - NO HARDCODING!
    # Deposits are stored in AccountTransaction table, not Trade table
    from models import AccountTransaction
    initial_deposit = db.query(AccountTransaction).filter(
        and_(
            AccountTransaction.account_id == account_id,
            AccountTransaction.transaction_type == "Deposit"
        )
    ).order_by(AccountTransaction.date.asc()).first()
    
    if initial_deposit:
        initial_balance = abs(initial_deposit.amount)  # Use the REAL deposit amount
        print(f"DEBUG Monthly Return: Using REAL initial deposit: ${initial_balance}")
    else:
        # Fallback to account balance if no deposit found
        initial_balance = account.balance if account.balance else 0
        print(f"DEBUG Monthly Return: No deposit found, using account balance: ${initial_balance}")
    
    # Get ALL trades in chronological order
    all_trades = db.query(Trade).filter(
        and_(
            Trade.account_id == account_id,
            Trade.close_time.isnot(None)
        )
    ).order_by(Trade.close_time.asc()).all()
    
    print(f"DEBUG Monthly Return: Found {len(all_trades)} total trades")
    
    # Calculate what the balance was at the start of this month
    running_balance = initial_balance
    month_start_balance = None
    
    for trade in all_trades:
        trade_date = trade.close_time.date()
        
        # If this trade is before the current month, add its profit to running balance
        if trade_date < month_start.date():
            running_balance += trade.profit
            print(f"DEBUG Monthly Return: Pre-month trade {trade_date}: {trade.symbol} profit=${trade.profit} → balance=${running_balance}")
        else:
            # We've reached the current month, this is our starting balance
            month_start_balance = running_balance
            print(f"DEBUG Monthly Return: Month start balance = ${month_start_balance} (from trade on {trade_date})")
            break
    
    # If no trades before this month, use initial balance
    if month_start_balance is None:
        month_start_balance = initial_balance
        print(f"DEBUG Monthly Return: No trades before this month, using initial balance: ${month_start_balance}")
    
    starting_balance = month_start_balance
    
    # Calculate monthly profit as change in balance (current balance - starting balance)
    # NOT as sum of individual trades
    month_profit = (account.balance or 0) - starting_balance
    
    print(f"DEBUG Monthly Return: Month profit = {month_profit}")
    print(f"DEBUG Monthly Return: Starting balance = {starting_balance}")
    
    monthly_return = None
    if starting_balance and starting_balance > 0:
        monthly_return = (month_profit / starting_balance) * 100
        print(f"DEBUG Monthly Return: Calculated return = {monthly_return}%")
    else:
        print("DEBUG Monthly Return: Cannot calculate monthly return - no valid starting balance")
    
    return {
        "monthly_return": monthly_return,
        "month_profit": month_profit,
        "trades_count": len(trades),
        "month": current_date.strftime("%B %Y")
    }

@router.get("/{account_id}/all-time-return")
async def get_all_time_return(
    account_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get all time return percentage based on initial deposit"""
    # Verify user owns this account
    accounts = AccountService.get_user_accounts(db, current_user.id)
    account = next((acc for acc in accounts if acc.id == account_id), None)
    
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")
    
    # Get initial deposit balance from MyFxBook history
    initial_balance = None
    
    try:
        history_result = await myfxbook_client.get_account_history(
            current_user.myfxbook_session, account.myfxbook_account_id
        )
        
        if history_result["success"] and history_result["history"]:
            # Find the first deposit (this is our initial balance)
            for entry in reversed(history_result["history"]):  # Go backwards to find earliest
                if entry["action"] == "Deposit" and entry["profit"] > 0:
                    initial_balance = entry["profit"]
                    print(f"DEBUG All Time Return: Found initial balance from deposit: ${initial_balance}")
                    break
            
            if not initial_balance:
                print("DEBUG All Time Return: No deposit found in history")
                return {"all_time_return": None, "total_profit": 0.0, "initial_balance": None}
    except Exception as e:
        print(f"DEBUG All Time Return: Failed to get history: {e}")
        return {"all_time_return": None, "total_profit": 0.0, "initial_balance": None}
    
    # Calculate total profit (current balance - initial balance)
    current_balance = account.balance or 0
    total_profit = current_balance - initial_balance
    
    # Calculate all time return percentage
    all_time_return = None
    if initial_balance > 0:
        all_time_return = (total_profit / initial_balance) * 100
        print(f"DEBUG All Time Return: Calculated return: {all_time_return}%")
    
    print(f"DEBUG All Time Return: Initial balance = ${initial_balance}")
    print(f"DEBUG All Time Return: Current balance = ${current_balance}")
    print(f"DEBUG All Time Return: Total profit = ${total_profit}")
    
    return {
        "all_time_return": all_time_return,
        "total_profit": total_profit,
        "initial_balance": initial_balance,
        "current_balance": current_balance
    }

@router.get("/{account_id}/best-streak")
async def get_best_streak(
    account_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get best winning streak information"""
    # Verify user owns this account
    accounts = AccountService.get_user_accounts(db, current_user.id)
    account = next((acc for acc in accounts if acc.id == account_id), None)
    
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")
    
    # Get recent closed trades (last 30 days for streak calculation)
    from datetime import timezone
    thirty_days_ago = datetime.now(timezone.utc) - timedelta(days=30)
    
    trades = db.query(Trade).filter(
        and_(
            Trade.account_id == account_id,
            Trade.close_time.isnot(None),
            Trade.close_time >= thirty_days_ago
        )
    ).order_by(Trade.close_time.asc()).all()
    
    print(f"DEBUG Best Streak: Found {len(trades)} total trades")
    for i, trade in enumerate(trades[:10]):  # Show first 10 trades
        print(f"  Trade {i+1}: {trade.symbol} profit={trade.profit} time={trade.close_time}")
    
    if not trades:
        print("DEBUG Best Streak: No trades found")
        return {
            "consecutive_wins": 0,
            "consecutive_losses": 0,
            "current_streak": 0,
            "current_streak_type": "none",
            "best_streak_profit": 0.0
        }
    
    # Calculate streaks
    consecutive_wins = consecutive_losses = 0
    current_wins = current_losses = 0
    best_streak_profit = 0.0
    current_streak_profit = 0.0
    
    for i, trade in enumerate(trades):
        if trade.profit > 0:
            current_wins += 1
            current_losses = 0
            current_streak_profit += trade.profit
            consecutive_wins = max(consecutive_wins, current_wins)
            if current_wins >= consecutive_wins:
                best_streak_profit = current_streak_profit
            print(f"  Win #{i+1}: current_wins={current_wins}, best_consecutive={consecutive_wins}")
        elif trade.profit < 0:
            current_losses += 1
            current_wins = 0
            current_streak_profit = 0
            consecutive_losses = max(consecutive_losses, current_losses)
            print(f"DEBUG Monthly Return: Loss #{i+1}: current_losses={current_losses}, best_consecutive={consecutive_losses}")
        else:
            print(f"DEBUG Monthly Return: Breakeven #{i+1}: profit={trade.profit}")
    
    # Determine current streak
    last_trade = trades[-1] if trades else None
    if last_trade and last_trade.profit > 0:
        current_streak_type = "wins"
        current_streak = current_wins
    elif last_trade and last_trade.profit < 0:
        current_streak_type = "losses" 
        current_streak = current_losses
    else:
        current_streak_type = "none"
        current_streak = 0
    
    print(f"DEBUG Best Streak: Final results:")
    print(f"  consecutive_wins = {consecutive_wins}")
    print(f"  consecutive_losses = {consecutive_losses}")
    print(f"  current_streak = {current_streak} ({current_streak_type})")
    print(f"  best_streak_profit = {best_streak_profit}")
    
    return {
        "consecutive_wins": consecutive_wins,
        "consecutive_losses": consecutive_losses,
        "current_streak": current_streak,
        "current_streak_type": current_streak_type,
        "best_streak_profit": best_streak_profit
    }

@router.get("/{account_id}/equity-curve")
async def get_equity_curve(
    account_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    days: int = Query(90, ge=7, le=365)
):
    """Get equity curve data for the last N days"""
    # Verify user owns this account
    accounts = AccountService.get_user_accounts(db, current_user.id)
    account = next((acc for acc in accounts if acc.id == account_id), None)
    
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")
    
    # Get performance snapshots from the last N days
    end_date = datetime.utcnow()
    if days >= 9999:  # "All Time" option
        start_date = datetime(2020, 1, 1)  # Go back to 2020 for all time
    else:
        start_date = end_date - timedelta(days=days)
    
    snapshots = db.query(PerformanceSnapshot).filter(
        PerformanceSnapshot.account_id == account_id,
        PerformanceSnapshot.date >= start_date,
        PerformanceSnapshot.date <= end_date
    ).order_by(PerformanceSnapshot.date.asc()).all()
    
    # If we have snapshots, use them
    if snapshots:
        equity_curve = []
        for snapshot in snapshots:
            equity_curve.append({
                "date": snapshot.date.strftime("%Y-%m-%d"),
                "value": snapshot.equity or snapshot.balance,
                "balance": snapshot.balance,
                "equity": snapshot.equity
            })
        return equity_curve
    
    # If no snapshots, build equity curve from trade history
    trades = db.query(Trade).filter(
        and_(
            Trade.account_id == account_id,
            Trade.close_time.isnot(None),
            Trade.close_time >= start_date,
            Trade.close_time <= end_date
        )
    ).order_by(Trade.close_time.asc()).all()
    
    print(f"DEBUG: Found {len(trades)} trades for equity curve")
    for trade in trades[:5]:  # Show first 5 trades
        print(f"  Trade: {trade.symbol} {trade.action} on {trade.close_time} profit: {trade.profit}")
    
    if not trades:
        # No trades, just return current account value
        return [{
            "date": end_date.strftime("%Y-%m-%d"),
            "value": account.equity or account.balance,
            "balance": account.balance,
            "equity": account.equity or account.balance
        }]
    
    # SIMPLE: Get initial balance and apply trades chronologically
    print("DEBUG: Building simple equity curve from trade history")
    
    # Get initial balance from REAL MyFxBook data - NO HARDCODING!
    # Deposits are stored in AccountTransaction table, not Trade table
    from models import AccountTransaction
    initial_deposit = db.query(AccountTransaction).filter(
        and_(
            AccountTransaction.account_id == account_id,
            AccountTransaction.transaction_type == "Deposit"
        )
    ).order_by(AccountTransaction.date.asc()).first()
    
    if initial_deposit:
        initial_balance = abs(initial_deposit.amount)  # Use the REAL deposit amount
        print(f"DEBUG: Using REAL initial deposit: ${initial_balance}")
    else:
        # Fallback to account balance if no deposit found
        initial_balance = account.balance if account.balance else 0
        print(f"DEBUG: No deposit found, using account balance: ${initial_balance}")
    
    # Get ONLY actual trades (not deposits/withdrawals) in chronological order
    actual_trades = db.query(Trade).filter(
        and_(
            Trade.account_id == account_id,
            Trade.close_time.isnot(None),
            Trade.symbol != ""  # Exclude deposits/withdrawals which have empty symbol
        )
    ).order_by(Trade.close_time.asc()).all()
    
    print(f"DEBUG: Found {len(actual_trades)} actual trades")
    
    # Build equity curve: start with initial deposit, then add each trade's profit/loss
    equity_curve = []
    running_balance = initial_balance
    
    # Add starting point from deposit date (if we found the deposit)
    if initial_deposit:
        start_date = initial_deposit.date.date()
        print(f"DEBUG: Starting from deposit date: {start_date}")
    elif actual_trades:
        start_date = actual_trades[0].close_time.date()
        print(f"DEBUG: Starting from first trade date: {start_date}")
    else:
        start_date = datetime.now().date()
        print(f"DEBUG: Starting from today: {start_date}")
    
    equity_curve.append({
        "date": start_date.strftime("%Y-%m-%d"),
        "value": running_balance,
        "balance": running_balance,
        "equity": running_balance
    })
    print(f"DEBUG: Start: {start_date} = ${running_balance}")
    
    # Apply each ACTUAL trade chronologically
    for trade in actual_trades:
        running_balance += trade.profit
        trade_date = trade.close_time.date()
        
        equity_curve.append({
            "date": trade_date.strftime("%Y-%m-%d"),
            "value": running_balance,
            "balance": running_balance,
            "equity": running_balance
        })
        print(f"DEBUG: {trade_date}: {trade.symbol} {trade.action} profit=${trade.profit} → balance=${running_balance}")
    
    # Add current balance as final point
    current_balance = account.balance or running_balance
    if equity_curve and equity_curve[-1]["value"] != current_balance:
        today = datetime.now().strftime("%Y-%m-%d")
        equity_curve.append({
            "date": today,
            "value": current_balance,
            "balance": current_balance,
            "equity": current_balance
        })
        print(f"DEBUG: Today: {today} = ${current_balance}")
    
    print(f"DEBUG: Final equity curve: {len(equity_curve)} points, ends at ${equity_curve[-1]['value'] if equity_curve else 0}")
    
    return equity_curve

@router.get("/{account_id}/day-of-week")
async def get_day_of_week_stats(
    account_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get trading performance by day of week"""
    # Verify user owns this account
    accounts = AccountService.get_user_accounts(db, current_user.id)
    account = next((acc for acc in accounts if acc.id == account_id), None)
    
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")
    
    day_stats = StatsService.get_day_of_week_stats(db, account_id)
    return day_stats

@router.get("/{account_id}/instruments")
async def get_instrument_stats(
    account_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get trading performance by instrument"""
    # Verify user owns this account
    accounts = AccountService.get_user_accounts(db, current_user.id)
    account = next((acc for acc in accounts if acc.id == account_id), None)
    
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")
    
    instrument_stats = StatsService.get_instrument_stats(db, account_id)
    return instrument_stats

@router.get("/{account_id}/trading-equity-curve")
async def get_trading_equity_curve(
    account_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    days: int = Query(90, ge=7, le=365)
):
    """Get trading-only equity curve data (excluding deposits/withdrawals)"""
    # Verify user owns this account
    accounts = AccountService.get_user_accounts(db, current_user.id)
    account = next((acc for acc in accounts if acc.id == account_id), None)
    
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")
    
    # Get all trades (actual trading activity only)
    end_date = datetime.utcnow()
    if days >= 9999:  # "All Time" option
        start_date = datetime(2020, 1, 1)
    else:
        start_date = end_date - timedelta(days=days)
    
    trades = db.query(Trade).filter(
        and_(
            Trade.account_id == account_id,
            Trade.close_time.isnot(None),
            Trade.close_time >= start_date,
            Trade.close_time <= end_date
        )
    ).order_by(Trade.close_time.asc()).all()
    
    if not trades:
        return []
    
    # Build cumulative trading profit curve
    trading_curve = []
    cumulative_profit = 0
    
    # Get starting balance (we'll assume starting point is 0 for trading curve)
    starting_balance = account.balance - sum(t.profit for t in trades if t.profit) if account.balance else 1000
    
    for trade in trades:
        if trade.profit is not None:
            cumulative_profit += trade.profit
            trading_curve.append({
                "date": trade.close_time.strftime("%Y-%m-%d"),
                "value": starting_balance + cumulative_profit,
                "trading_profit": cumulative_profit
            })
    
    return trading_curve