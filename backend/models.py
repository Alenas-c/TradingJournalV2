from sqlalchemy import Column, Integer, String, Float, DateTime, Boolean, Text, ForeignKey, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base

class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    myfxbook_session = Column(String, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    accounts = relationship("Account", back_populates="user")
    notes = relationship("TradeNote", back_populates="user")
    psychology_notes = relationship("PsychologyNote", back_populates="user")

class Account(Base):
    __tablename__ = "accounts"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    myfxbook_account_id = Column(Integer, nullable=False)
    name = Column(String, nullable=False)
    broker = Column(String)
    server = Column(String)
    currency = Column(String)
    leverage = Column(Integer)
    balance = Column(Float)
    equity = Column(Float)
    margin = Column(Float)
    free_margin = Column(Float)
    growth = Column(Float)
    drawdown = Column(Float)
    profit = Column(Float)
    deposits = Column(Float)
    withdrawals = Column(Float)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    user = relationship("User", back_populates="accounts")
    trades = relationship("Trade", back_populates="account")

class Trade(Base):
    __tablename__ = "trades"
    
    id = Column(Integer, primary_key=True, index=True)
    account_id = Column(Integer, ForeignKey("accounts.id"))
    myfxbook_trade_id = Column(String, nullable=False)
    symbol = Column(String, nullable=False)
    action = Column(String, nullable=False)  # buy/sell
    order_type = Column(String)  # market/pending
    opening_price = Column(Float)
    closing_price = Column(Float)
    stop_loss = Column(Float)
    take_profit = Column(Float)
    volume = Column(Float)  # lots
    open_time = Column(DateTime(timezone=True))
    close_time = Column(DateTime(timezone=True))
    pips = Column(Float)
    profit = Column(Float)
    swap = Column(Float)
    commission = Column(Float)
    comment = Column(String)
    screenshot_path = Column(String, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # Relationships
    account = relationship("Account", back_populates="trades")
    notes = relationship("TradeNote", back_populates="trade")

class TradeNote(Base):
    __tablename__ = "trade_notes"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    trade_id = Column(Integer, ForeignKey("trades.id"))
    note = Column(Text)
    tags = Column(JSON)  # Array of tags
    screenshot_path = Column(String)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    user = relationship("User", back_populates="notes")
    trade = relationship("Trade", back_populates="notes")

class PsychologyNote(Base):
    __tablename__ = "psychology_notes"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    date = Column(DateTime(timezone=True), nullable=False)
    mood = Column(String)  # confident, anxious, greedy, fearful, etc.
    note = Column(Text)
    market_conditions = Column(String)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    user = relationship("User", back_populates="psychology_notes")

class PerformanceSnapshot(Base):
    __tablename__ = "performance_snapshots"
    
    id = Column(Integer, primary_key=True, index=True)
    account_id = Column(Integer, ForeignKey("accounts.id"))
    date = Column(DateTime(timezone=True), nullable=False)
    balance = Column(Float)
    equity = Column(Float)
    growth = Column(Float)
    drawdown = Column(Float)
    profit = Column(Float)
    daily_gain = Column(Float)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class AccountTransaction(Base):
    __tablename__ = "account_transactions"
    
    id = Column(Integer, primary_key=True, index=True)
    account_id = Column(Integer, ForeignKey("accounts.id"))
    transaction_type = Column(String, nullable=False)  # "Deposit" or "Withdrawal"
    amount = Column(Float, nullable=False)
    date = Column(DateTime(timezone=True), nullable=False)
    comment = Column(String)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
