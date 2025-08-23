from pydantic import BaseModel, EmailStr
from typing import Optional, List, Dict, Any
from datetime import datetime

# Auth Schemas
class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class LoginResponse(BaseModel):
    access_token: str
    token_type: str
    user: Dict[str, Any]

class UserResponse(BaseModel):
    id: int
    email: str
    created_at: datetime
    
    class Config:
        from_attributes = True

# Account Schemas
class AccountBase(BaseModel):
    name: str
    broker: Optional[str] = None
    server: Optional[str] = None
    currency: Optional[str] = None
    leverage: Optional[int] = None

class AccountCreate(AccountBase):
    myfxbook_account_id: int

class AccountResponse(AccountBase):
    id: int
    myfxbook_account_id: int
    balance: Optional[float] = None
    equity: Optional[float] = None
    margin: Optional[float] = None
    free_margin: Optional[float] = None
    growth: Optional[float] = None
    drawdown: Optional[float] = None
    profit: Optional[float] = None
    deposits: Optional[float] = None
    withdrawals: Optional[float] = None
    created_at: datetime
    updated_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True

# Trade Schemas
class TradeBase(BaseModel):
    symbol: str
    action: str
    order_type: Optional[str] = None
    opening_price: Optional[float] = None
    closing_price: Optional[float] = None
    stop_loss: Optional[float] = None
    take_profit: Optional[float] = None
    volume: Optional[float] = None
    open_time: Optional[datetime] = None
    close_time: Optional[datetime] = None
    pips: Optional[float] = None
    profit: Optional[float] = None
    swap: Optional[float] = None
    commission: Optional[float] = None
    comment: Optional[str] = None
    screenshot_path: Optional[str] = None

class TradeCreate(TradeBase):
    myfxbook_trade_id: str

class TradeResponse(TradeBase):
    id: int
    myfxbook_trade_id: str
    account_id: int
    created_at: datetime
    
    class Config:
        from_attributes = True

# Note Schemas
class TradeNoteBase(BaseModel):
    note: Optional[str] = None
    tags: Optional[List[str]] = None

class TradeNoteCreate(TradeNoteBase):
    trade_id: int

class TradeNoteUpdate(TradeNoteBase):
    pass

class TradeNoteResponse(TradeNoteBase):
    id: int
    trade_id: int
    user_id: int
    screenshot_path: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True

class PsychologyNoteBase(BaseModel):
    date: datetime
    mood: Optional[str] = None
    note: Optional[str] = None
    market_conditions: Optional[str] = None

class PsychologyNoteCreate(PsychologyNoteBase):
    pass

class PsychologyNoteUpdate(BaseModel):
    mood: Optional[str] = None
    note: Optional[str] = None
    market_conditions: Optional[str] = None

class PsychologyNoteResponse(PsychologyNoteBase):
    id: int
    user_id: int
    created_at: datetime
    updated_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True

# Statistics Schemas
class SpiderChartData(BaseModel):
    win_rate: float  # 0-100 scale
    risk_reward_ratio: float  # 0-100 scale
    profit_factor: float  # 0-100 scale
    avg_trade_duration: float  # 0-100 scale
    instrument_diversification: float  # 0-100 scale
    drawdown_control: float  # 0-100 scale
    trade_frequency: float  # 0-100 scale
    expectancy: float  # 0-100 scale

class TradingStats(BaseModel):
    total_trades: int
    winning_trades: int
    losing_trades: int
    win_rate: float
    avg_win: float
    avg_loss: float
    profit_factor: float
    expectancy: float
    largest_win: float
    largest_loss: float
    consecutive_wins: int
    consecutive_losses: int
    risk_reward_ratio: float
    avg_r_trade: float  # True R multiple calculation
    monthly_return: float  # Actual monthly return percentage
    sharpe_ratio: Optional[float] = None
    spider_chart: SpiderChartData

class PerformanceMetrics(BaseModel):
    balance: float
    equity: float
    growth: float
    drawdown: float
    profit: float
    deposits: float
    withdrawals: float
    daily_gain: float
    weekly_gain: float
    monthly_gain: float

class CalendarDay(BaseModel):
    date: str
    daily_pnl: float
    daily_pnl_percent: float
    trades_count: int
    winning_trades: int
    losing_trades: int

class TradingCalendar(BaseModel):
    days: List[CalendarDay]
