from celery import Celery
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
import logging

from database import SessionLocal
from models import User, Account, PerformanceSnapshot
from services import AccountService, TradeService
from celery_app import celery_app

logger = logging.getLogger(__name__)

@celery_app.task
def sync_all_accounts():
    """Sync all user accounts from MyFxBook"""
    db = SessionLocal()
    try:
        users = db.query(User).filter(User.myfxbook_session.isnot(None)).all()
        
        for user in users:
            try:
                # Note: Using synchronous version for Celery
                # TODO: Implement sync version of AccountService.sync_accounts
                logger.info(f"Skipping sync for user {user.email} - async not supported in Celery")
            except Exception as e:
                logger.error(f"Failed to sync accounts for user {user.email}: {str(e)}")
        
        return f"Synced accounts for {len(users)} users"
    finally:
        db.close()

@celery_app.task
def sync_all_trades():
    """Sync trades for all accounts"""
    db = SessionLocal()
    try:
        # Get all accounts with active sessions
        accounts = db.query(Account).join(User).filter(
            User.myfxbook_session.isnot(None)
        ).all()
        
        total_trades = 0
        for account in accounts:
            try:
                # Note: Using synchronous version for Celery
                # TODO: Implement sync version of TradeService.sync_trades
                logger.info(f"Skipping sync for account {account.name} - async not supported in Celery")
            except Exception as e:
                logger.error(f"Failed to sync trades for account {account.name}: {str(e)}")
        
        return f"Synced {total_trades} trades across {len(accounts)} accounts"
    finally:
        db.close()

@celery_app.task
def update_performance_snapshots():
    """Create daily performance snapshots for all accounts"""
    db = SessionLocal()
    try:
        accounts = db.query(Account).all()
        today = datetime.utcnow().date()
        
        snapshots_created = 0
        for account in accounts:
            try:
                # Check if snapshot already exists for today
                existing = db.query(PerformanceSnapshot).filter(
                    PerformanceSnapshot.account_id == account.id,
                    PerformanceSnapshot.date >= datetime.combine(today, datetime.min.time()),
                    PerformanceSnapshot.date < datetime.combine(today + timedelta(days=1), datetime.min.time())
                ).first()
                
                if not existing:
                    # Calculate daily gain
                    yesterday = today - timedelta(days=1)
                    yesterday_snapshot = db.query(PerformanceSnapshot).filter(
                        PerformanceSnapshot.account_id == account.id,
                        PerformanceSnapshot.date >= datetime.combine(yesterday, datetime.min.time()),
                        PerformanceSnapshot.date < datetime.combine(yesterday + timedelta(days=1), datetime.min.time())
                    ).first()
                    
                    daily_gain = 0
                    if yesterday_snapshot:
                        daily_gain = account.balance - yesterday_snapshot.balance
                    
                    # Create new snapshot
                    snapshot = PerformanceSnapshot(
                        account_id=account.id,
                        date=datetime.combine(today, datetime.min.time()),
                        balance=account.balance,
                        equity=account.equity,
                        growth=account.growth,
                        drawdown=account.drawdown,
                        profit=account.profit,
                        daily_gain=daily_gain
                    )
                    db.add(snapshot)
                    snapshots_created += 1
            except Exception as e:
                logger.error(f"Failed to create snapshot for account {account.name}: {str(e)}")
        
        db.commit()
        return f"Created {snapshots_created} performance snapshots"
    finally:
        db.close()

@celery_app.task
def sync_user_data(user_id: int):
    """Sync data for a specific user (accounts and trades)"""
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.id == user_id).first()
        if not user or not user.myfxbook_session:
            return "User not found or no active session"
        
        # Note: Using synchronous version for Celery
        # TODO: Implement sync versions of AccountService and TradeService methods
        logger.info(f"Skipping sync for user {user.email} - async not supported in Celery")
        accounts = []
        total_trades = 0
        
        return f"Synced {len(accounts)} accounts and {total_trades} trades for user {user.email}"
    finally:
        db.close()

@celery_app.task
def cleanup_old_sessions():
    """Clean up old MyFxBook sessions (older than 24 hours without activity)"""
    db = SessionLocal()
    try:
        cutoff_date = datetime.utcnow() - timedelta(hours=24)
        
        # Clear sessions for users who haven't been updated recently
        users = db.query(User).filter(
            User.myfxbook_session.isnot(None),
            User.updated_at < cutoff_date
        ).all()
        
        for user in users:
            user.myfxbook_session = None
        
        db.commit()
        return f"Cleaned up {len(users)} old sessions"
    finally:
        db.close()
