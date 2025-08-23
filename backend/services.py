from typing import List, Dict, Optional
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from sqlalchemy import func, desc, and_
import pandas as pd
import numpy as np

from models import User, Account, Trade, TradeNote, PsychologyNote, PerformanceSnapshot, AccountTransaction
from schemas import TradingStats, PerformanceMetrics, CalendarDay, TradingCalendar, SpiderChartData
from myfxbook_client import myfxbook_client

class UserService:
    @staticmethod
    def get_or_create_user(db: Session, email: str) -> User:
        user = db.query(User).filter(User.email == email).first()
        if not user:
            user = User(email=email)
            db.add(user)
            db.commit()
            db.refresh(user)
        return user
    
    @staticmethod
    def update_session(db: Session, user: User, session: str):
        user.myfxbook_session = session
        db.commit()
        db.refresh(user)
        return user

class AccountService:
    @staticmethod
    async def sync_accounts(db: Session, user: User) -> List[Account]:
        """Sync user accounts from MyFxBook"""
        print(f"SERVICE DEBUG: sync_accounts called for user {user.id}")
        if not user.myfxbook_session:
            print("SERVICE DEBUG: No session, returning empty")
            return []
        
        print(f"SERVICE DEBUG: Calling MyFxBook API...")
        result = await myfxbook_client.get_my_accounts(user.myfxbook_session)
        print(f"SERVICE DEBUG: MyFxBook result: success={result.get('success')}, accounts={len(result.get('accounts', []))}")
        if not result["success"]:
            print(f"SERVICE DEBUG: MyFxBook failed: {result}")
            return []
        
        accounts = []
        for mfx_account in result["accounts"]:
            # Check if account exists
            account = db.query(Account).filter(
                and_(
                    Account.user_id == user.id,
                    Account.myfxbook_account_id == mfx_account["id"]
                )
            ).first()
            
            if not account:
                # Handle server field - it might be a dict or string
                server = mfx_account.get("server", "")
                if isinstance(server, dict):
                    server = server.get("name", "")
                
                account = Account(
                    user_id=user.id,
                    myfxbook_account_id=mfx_account["id"],
                    name=mfx_account.get("name", ""),
                    broker=mfx_account.get("broker", ""),
                    server=server,
                    currency=mfx_account.get("currency", "USD"),
                    leverage=mfx_account.get("leverage", 1)
                )
                db.add(account)
            
            # Update account data
            account.balance = float(mfx_account.get("balance", 0))
            account.equity = float(mfx_account.get("equity", 0))
            account.margin = float(mfx_account.get("margin", 0))
            account.free_margin = float(mfx_account.get("freeMargin", 0))
            account.growth = float(mfx_account.get("growth", 0))
            account.drawdown = float(mfx_account.get("drawdown", 0))
            account.profit = float(mfx_account.get("profit", 0))
            account.deposits = float(mfx_account.get("deposits", 0))
            account.withdrawals = float(mfx_account.get("withdrawals", 0))
            
            accounts.append(account)
        
        db.commit()
        return accounts
    
    @staticmethod
    def get_user_accounts(db: Session, user_id: int) -> List[Account]:
        return db.query(Account).filter(Account.user_id == user_id).all()

class TradeService:
    @staticmethod
    def _extract_volume(sizing) -> float:
        """Extract volume from MyFxBook sizing structure"""
        if isinstance(sizing, dict):
            value = sizing.get("value", "0")
            try:
                return float(value) if value else 0.0
            except (ValueError, TypeError):
                return 0.0
        return TradeService._safe_float(sizing)
    
    @staticmethod
    def _safe_float(value, default=0.0) -> float:
        """Safely convert value to float"""
        if value is None or value == "":
            return default
        try:
            return float(value)
        except (ValueError, TypeError):
            return default

    @staticmethod
    def _parse_datetime(date_str: str) -> datetime:
        """Parse datetime from various formats"""
        if not date_str:
            return datetime.utcnow()
        
        try:
            # Try MyFxBook format: MM/DD/YYYY HH:MM
            return datetime.strptime(date_str, "%m/%d/%Y %H:%M")
        except ValueError:
            try:
                # Try ISO format with Z
                if date_str.endswith("Z"):
                    return datetime.fromisoformat(date_str.replace("Z", "+00:00"))
                # Try ISO format
                return datetime.fromisoformat(date_str)
            except ValueError:
                try:
                    # Try other common formats
                    return datetime.strptime(date_str, "%Y-%m-%d %H:%M:%S")
                except ValueError:
                    logger.warning(f"Could not parse datetime: {date_str}")
                    return datetime.utcnow()

    @staticmethod
    async def sync_trades(db: Session, account: Account, user: User) -> List[Trade]:
        """Sync trades from MyFxBook"""
        if not user.myfxbook_session:
            return []
        
        result = await myfxbook_client.get_account_history(
            user.myfxbook_session, 
            account.myfxbook_account_id
        )
        
        if not result["success"]:
            return []
        
        trades = []
        # First, let's collect deposits and withdrawals for equity curve calculation
        deposits_withdrawals = []
        
        for i, mfx_trade in enumerate(result["history"]):
            # Collect deposits and withdrawals separately
            if mfx_trade.get("action") in ["Deposit", "Withdrawal"]:
                deposits_withdrawals.append({
                    "action": mfx_trade.get("action"),
                    "amount": TradeService._safe_float(mfx_trade.get("profit", 0)),
                    "date": TradeService._parse_datetime(mfx_trade.get("openTime", "")),
                    "comment": mfx_trade.get("comment", "")
                })
                continue
                
            # Skip trades without symbols (deposits/withdrawals)
            if not mfx_trade.get("symbol"):
                continue
            
            # Create unique ID from openTime + symbol + action since MyFxBook doesn't provide IDs
            open_time_str = mfx_trade.get("openTime", "")
            symbol = mfx_trade.get("symbol", "")
            action = mfx_trade.get("action", "")
            trade_id = f"{open_time_str}_{symbol}_{action}_{i}"
            
            # Check if trade exists
            trade = db.query(Trade).filter(
                and_(
                    Trade.account_id == account.id,
                    Trade.myfxbook_trade_id == trade_id
                )
            ).first()
            
            if not trade:
                trade = Trade(
                    account_id=account.id,
                    myfxbook_trade_id=trade_id,
                    symbol=mfx_trade.get("symbol", ""),
                    action=mfx_trade.get("action", "").lower(),
                    order_type="market",  # MyFxBook doesn't seem to provide this
                    opening_price=TradeService._safe_float(mfx_trade.get("openPrice")),
                    closing_price=TradeService._safe_float(mfx_trade.get("closePrice")),
                    stop_loss=TradeService._safe_float(mfx_trade.get("sl")) if mfx_trade.get("sl") else None,
                    take_profit=TradeService._safe_float(mfx_trade.get("tp")) if mfx_trade.get("tp") else None,
                    volume=TradeService._extract_volume(mfx_trade.get("sizing")),
                    open_time=TradeService._parse_datetime(mfx_trade.get("openTime")),
                    close_time=TradeService._parse_datetime(mfx_trade.get("closeTime")) if mfx_trade.get("closeTime") else None,
                    pips=TradeService._safe_float(mfx_trade.get("pips")),
                    profit=TradeService._safe_float(mfx_trade.get("profit")),
                    swap=TradeService._safe_float(mfx_trade.get("interest")),  # MyFxBook uses "interest" not "swap"
                    commission=TradeService._safe_float(mfx_trade.get("commission")),
                    comment=mfx_trade.get("comment", "")
                )
                db.add(trade)
                trades.append(trade)
        
        # Save deposits and withdrawals
        if deposits_withdrawals:
            # Clear existing transactions for this account to avoid duplicates
            db.query(AccountTransaction).filter(AccountTransaction.account_id == account.id).delete()
            
            for dw in deposits_withdrawals:
                transaction = AccountTransaction(
                    account_id=account.id,
                    transaction_type=dw["action"],
                    amount=dw["amount"],
                    date=dw["date"],
                    comment=dw["comment"]
                )
                db.add(transaction)
        
        db.commit()
        return trades
    
    @staticmethod
    def get_account_trades(
        db: Session, 
        account_id: int, 
        limit: int = 100, 
        offset: int = 0,
        symbol: Optional[str] = None,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None
    ) -> List[Trade]:
        query = db.query(Trade).filter(Trade.account_id == account_id)
        
        if symbol:
            query = query.filter(Trade.symbol.ilike(f"%{symbol}%"))
        if start_date:
            query = query.filter(Trade.open_time >= start_date)
        if end_date:
            query = query.filter(Trade.open_time <= end_date)
        
        return query.order_by(desc(Trade.open_time)).offset(offset).limit(limit).all()

class StatsService:
    @staticmethod
    def calculate_trading_stats(db: Session, account_id: int) -> TradingStats:
        trades = db.query(Trade).filter(
            and_(
                Trade.account_id == account_id,
                Trade.close_time.isnot(None)
            )
        ).all()
        
        if not trades:
            # Create empty spider chart data for no trades
            empty_spider_chart = SpiderChartData(
                win_rate=0, risk_reward_ratio=0, profit_factor=0,
                avg_trade_duration=0, instrument_diversification=0,
                drawdown_control=0, trade_frequency=0, expectancy=0
            )
            
            return TradingStats(
                total_trades=0, winning_trades=0, losing_trades=0,
                win_rate=0, avg_win=0, avg_loss=0, profit_factor=0,
                expectancy=0, largest_win=0, largest_loss=0,
                consecutive_wins=0, consecutive_losses=0, risk_reward_ratio=0,
                avg_r_trade=0, monthly_return=0, spider_chart=empty_spider_chart
            )
        
        profits = [t.profit for t in trades if t.profit is not None]
        winning_trades = [p for p in profits if p > 0]
        losing_trades = [p for p in profits if p < 0]
        
        total_trades = len(trades)
        win_count = len(winning_trades)
        loss_count = len(losing_trades)
        win_rate = (win_count / total_trades) * 100 if total_trades > 0 else 0
        
        avg_win = sum(winning_trades) / len(winning_trades) if winning_trades else 0
        avg_loss = abs(sum(losing_trades) / len(losing_trades)) if losing_trades else 0
        
        gross_profit = sum(winning_trades) if winning_trades else 0
        gross_loss = abs(sum(losing_trades)) if losing_trades else 0
        profit_factor = gross_profit / gross_loss if gross_loss > 0 else 0
        
        expectancy = (win_rate / 100 * avg_win) - ((100 - win_rate) / 100 * avg_loss)
        
        largest_win = max(profits) if profits else 0
        largest_loss = min(profits) if profits else 0
        
        # Calculate consecutive wins/losses
        consecutive_wins = consecutive_losses = 0
        current_wins = current_losses = 0
        
        for profit in profits:
            if profit > 0:
                current_wins += 1
                current_losses = 0
                consecutive_wins = max(consecutive_wins, current_wins)
            elif profit < 0:
                current_losses += 1
                current_wins = 0
                consecutive_losses = max(consecutive_losses, current_losses)
        
        risk_reward_ratio = avg_win / avg_loss if avg_loss > 0 else 0
        
        # Calculate TRUE AVG R/TRADE
        # For now, use risk_reward_ratio as approximation since we don't have individual trade risk data
        # This gives us the average reward-to-risk ratio per trade
        avg_r_trade = risk_reward_ratio
        
        # Calculate MONTHLY RETURN (current month)
        monthly_return = 0.0
        from datetime import timezone
        current_date = datetime.now(timezone.utc)
        month_start = datetime(current_date.year, current_date.month, 1, tzinfo=timezone.utc)
        
        # Get account to check current equity/balance
        account = db.query(Account).filter(Account.id == account_id).first()
        if account and account.balance and account.balance > 0:
            # Get trades from this month
            month_trades = [t for t in trades if t.close_time and t.close_time >= month_start]
            month_profit = sum(t.profit for t in month_trades)
            
            # Calculate monthly return as percentage of starting balance
            starting_balance = account.balance - month_profit
            if starting_balance > 0:
                monthly_return = (month_profit / starting_balance) * 100
        
        # Calculate spider chart data
        spider_chart_data = StatsService._calculate_spider_chart_data(
            trades, win_rate, profit_factor, risk_reward_ratio, expectancy
        )

        return TradingStats(
            total_trades=total_trades,
            winning_trades=win_count,
            losing_trades=loss_count,
            win_rate=win_rate,
            avg_win=avg_win,
            avg_loss=avg_loss,
            profit_factor=profit_factor,
            expectancy=expectancy,
            largest_win=largest_win,
            largest_loss=largest_loss,
            consecutive_wins=consecutive_wins,
            consecutive_losses=consecutive_losses,
            risk_reward_ratio=risk_reward_ratio,
            avg_r_trade=avg_r_trade,
            monthly_return=monthly_return,
            spider_chart=spider_chart_data
        )
    
    @staticmethod
    def get_trading_calendar(db: Session, account_id: int, year: int, month: int) -> TradingCalendar:
        start_date = datetime(year, month, 1)
        if month == 12:
            end_date = datetime(year + 1, 1, 1)
        else:
            end_date = datetime(year, month + 1, 1)
        
        trades = db.query(Trade).filter(
            and_(
                Trade.account_id == account_id,
                Trade.close_time >= start_date,
                Trade.close_time < end_date,
                Trade.close_time.isnot(None)
            )
        ).all()
        
        # Group trades by day
        daily_data = {}
        for trade in trades:
            date_key = trade.close_time.date().isoformat()
            if date_key not in daily_data:
                daily_data[date_key] = {
                    "trades": [],
                    "total_pnl": 0,
                    "winning_trades": 0,
                    "losing_trades": 0
                }
            
            daily_data[date_key]["trades"].append(trade)
            daily_data[date_key]["total_pnl"] += trade.profit
            
            if trade.profit > 0:
                daily_data[date_key]["winning_trades"] += 1
            elif trade.profit < 0:
                daily_data[date_key]["losing_trades"] += 1
        
        # Get account balance for percentage calculation
        account = db.query(Account).filter(Account.id == account_id).first()
        balance = account.balance if account else 1000  # Default balance
        
        calendar_days = []
        for date_str, data in daily_data.items():
            pnl_percent = (data["total_pnl"] / balance) * 100 if balance > 0 else 0
            calendar_days.append(CalendarDay(
                date=date_str,
                daily_pnl=data["total_pnl"],
                daily_pnl_percent=pnl_percent,
                trades_count=len(data["trades"]),
                winning_trades=data["winning_trades"],
                losing_trades=data["losing_trades"]
            ))
        
        return TradingCalendar(days=calendar_days)
    
    @staticmethod
    def get_day_of_week_stats(db: Session, account_id: int):
        """Get trading performance by day of week"""
        trades = db.query(Trade).filter(
            and_(
                Trade.account_id == account_id,
                Trade.close_time.isnot(None)
            )
        ).all()
        
        if not trades:
            return []
        
        # Group by day of week (0=Monday, 6=Sunday)
        day_stats = {}
        day_names = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
        
        for trade in trades:
            day_of_week = trade.close_time.weekday()  # 0=Monday
            day_name = day_names[day_of_week]
            
            if day_name not in day_stats:
                day_stats[day_name] = {'day': day_name, 'trades': 0, 'profit': 0.0}
            
            day_stats[day_name]['trades'] += 1
            day_stats[day_name]['profit'] += trade.profit
        
        # Return in weekday order
        result = []
        for day_name in day_names:
            if day_name in day_stats:
                result.append(day_stats[day_name])
        
        return result
    
    @staticmethod
    def get_instrument_stats(db: Session, account_id: int):
        """Get trading performance by instrument"""
        trades = db.query(Trade).filter(
            and_(
                Trade.account_id == account_id,
                Trade.close_time.isnot(None)
            )
        ).all()
        
        if not trades:
            return []
        
        # Group by symbol
        instrument_stats = {}
        total_trades = len(trades)
        
        for trade in trades:
            symbol = trade.symbol
            
            if symbol not in instrument_stats:
                instrument_stats[symbol] = {
                    'name': symbol,
                    'trades': 0,
                    'profit': 0.0,
                    'value': 0  # percentage of total trades
                }
            
            instrument_stats[symbol]['trades'] += 1
            instrument_stats[symbol]['profit'] += trade.profit
        
        # Calculate percentages and sort by trade count
        result = []
        for symbol, stats in instrument_stats.items():
            stats['value'] = (stats['trades'] / total_trades) * 100
            result.append(stats)
        
        # Sort by number of trades (descending)
        result.sort(key=lambda x: x['trades'], reverse=True)
        
        return result
    
    @staticmethod
    def _calculate_spider_chart_data(
        trades: List[Trade], 
        win_rate: float, 
        profit_factor: float, 
        risk_reward_ratio: float, 
        expectancy: float
    ) -> SpiderChartData:
        """Calculate normalized spider chart data (0-100 scale)"""
        
        if not trades:
            return SpiderChartData(
                win_rate=0, risk_reward_ratio=0, profit_factor=0,
                avg_trade_duration=0, instrument_diversification=0,
                drawdown_control=0, trade_frequency=0, expectancy=0
            )
        
        # 1. Win Rate (already 0-100)
        normalized_win_rate = min(100, max(0, win_rate))
        
        # 2. Risk-Reward Ratio (scaling: 1:0-0.99 = 0-49%, 1:1 = 50%, 1:1.1-5 = 51-100%)
        if risk_reward_ratio < 1:
            normalized_risk_reward = risk_reward_ratio * 50  # 0-0.99 maps to 0-49%
        elif risk_reward_ratio == 1:
            normalized_risk_reward = 50  # Exactly 1:1 = 50%
        else:
            # 1.1 to 5 maps to 51-100% (capped at 5:1 for 100%)
            normalized_risk_reward = min(100, 50 + ((risk_reward_ratio - 1) / 4) * 50)
        
        # 3. Profit Factor (better scaling: 1.0 = 0%, 1.5 = 50%, 2.0+ = 100%)
        if profit_factor <= 1:
            normalized_profit_factor = 0  # Loss
        elif profit_factor <= 1.5:
            normalized_profit_factor = (profit_factor - 1) * 100  # 1.0-1.5 maps to 0-50%
        else:
            normalized_profit_factor = min(100, 50 + (profit_factor - 1.5) * 100)  # 1.5+ maps to 50-100%
        
        # 4. Average Trade Duration (calculate from trades)
        durations = []
        for trade in trades:
            if trade.open_time and trade.close_time:
                duration_hours = (trade.close_time - trade.open_time).total_seconds() / 3600
                durations.append(duration_hours)
        
        if durations:
            avg_duration_hours = sum(durations) / len(durations)
            # Normalize: 0-24 hours = 0-100 (day trading = higher score)
            normalized_duration = min(100, max(0, 100 - (avg_duration_hours / 24.0) * 100))
        else:
            normalized_duration = 50  # Default middle value
        
        # 5. Instrument Diversification (based on number of unique symbols)
        unique_symbols = set(trade.symbol for trade in trades if trade.symbol)
        symbol_count = len(unique_symbols)
        # Normalize: 1 symbol = 0, 10+ symbols = 100
        normalized_diversification = min(100, max(0, (symbol_count - 1) / 9.0 * 100))
        
        # 6. Drawdown Control (based on consecutive losses - inverted)
        consecutive_losses = 0
        max_consecutive_losses = 0
        current_losses = 0
        
        for trade in trades:
            if trade.profit and trade.profit < 0:
                current_losses += 1
                max_consecutive_losses = max(max_consecutive_losses, current_losses)
            else:
                current_losses = 0
        
        # Normalize: 0 consecutive losses = 100, 10+ = 0 (inverted)
        normalized_drawdown_control = min(100, max(0, 100 - (max_consecutive_losses / 10.0) * 100))
        
        # 7. Trade Frequency (trades per month)
        if trades:
            first_trade = min(trades, key=lambda t: t.open_time if t.open_time else datetime.min)
            last_trade = max(trades, key=lambda t: t.open_time if t.open_time else datetime.min)
            
            if first_trade.open_time and last_trade.open_time:
                months_diff = max(1, (last_trade.open_time - first_trade.open_time).days / 30.44)
                trades_per_month = len(trades) / months_diff
                # Normalize: 0-50 trades/month = 0-100
                normalized_frequency = min(100, max(0, (trades_per_month / 50.0) * 100))
            else:
                normalized_frequency = 50
        else:
            normalized_frequency = 0
        
        # 8. Expectancy (better scaling: negative = 0-30%, zero = 30%, positive = 30-100%)
        if expectancy < 0:
            # Negative expectancy: scale -5 to 0 as 0-30%
            normalized_expectancy = max(0, 30 + (expectancy / 5.0) * 30)
        elif expectancy == 0:
            normalized_expectancy = 30  # Breakeven
        else:
            # Positive expectancy: scale 0-5 to 30-100%
            normalized_expectancy = min(100, 30 + (expectancy / 5.0) * 70)
        
        return SpiderChartData(
            win_rate=round(normalized_win_rate, 1),
            risk_reward_ratio=round(normalized_risk_reward, 1),
            profit_factor=round(normalized_profit_factor, 1),
            avg_trade_duration=round(normalized_duration, 1),
            instrument_diversification=round(normalized_diversification, 1),
            drawdown_control=round(normalized_drawdown_control, 1),
            trade_frequency=round(normalized_frequency, 1),
            expectancy=round(normalized_expectancy, 1)
        )

class NoteService:
    @staticmethod
    def create_trade_note(db: Session, user_id: int, trade_id: int, note: str, tags: List[str] = None) -> TradeNote:
        trade_note = TradeNote(
            user_id=user_id,
            trade_id=trade_id,
            note=note,
            tags=tags or []
        )
        db.add(trade_note)
        db.commit()
        db.refresh(trade_note)
        return trade_note
    
    @staticmethod
    def update_trade_note(db: Session, note_id: int, user_id: int, note: str = None, tags: List[str] = None) -> Optional[TradeNote]:
        trade_note = db.query(TradeNote).filter(
            and_(TradeNote.id == note_id, TradeNote.user_id == user_id)
        ).first()
        
        if trade_note:
            if note is not None:
                trade_note.note = note
            if tags is not None:
                trade_note.tags = tags
            db.commit()
            db.refresh(trade_note)
        
        return trade_note
    
    @staticmethod
    def create_psychology_note(
        db: Session, 
        user_id: int, 
        date: datetime, 
        mood: str = None, 
        note: str = None, 
        market_conditions: str = None
    ) -> PsychologyNote:
        psych_note = PsychologyNote(
            user_id=user_id,
            date=date,
            mood=mood,
            note=note,
            market_conditions=market_conditions
        )
        db.add(psych_note)
        db.commit()
        db.refresh(psych_note)
        return psych_note
