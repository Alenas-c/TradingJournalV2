from pydantic_settings import BaseSettings
from typing import Optional

class Settings(BaseSettings):
    database_url: str = "postgresql://postgres:password@localhost:5432/trading_journal"
    secret_key: str = "your-super-secret-jwt-key-change-this"
    myfxbook_api_base: str = "https://www.myfxbook.com/api"
    redis_url: str = "redis://localhost:6379/0"
    environment: str = "development"
    
    class Config:
        env_file = ".env"

settings = Settings()
