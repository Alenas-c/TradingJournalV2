import httpx
import json
from typing import Dict, List, Optional
from datetime import datetime
from config import settings

class MyFxBookClient:
    def __init__(self):
        self.base_url = settings.myfxbook_api_base
        self.session_token = None
    
    async def login(self, email: str, password: str) -> Dict:
        """Login to MyFxBook and get session token"""
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{self.base_url}/login.json",
                params={
                    "email": email,
                    "password": password
                }
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get("error") is False:
                    self.session_token = data.get("session")
                    return {
                        "success": True,
                        "session": self.session_token,
                        "message": "Login successful"
                    }
                else:
                    return {
                        "success": False,
                        "message": data.get("message", "Login failed")
                    }
            else:
                return {
                    "success": False,
                    "message": "Failed to connect to MyFxBook API"
                }
    
    async def logout(self, session: str) -> Dict:
        """Logout from MyFxBook"""
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{self.base_url}/logout.json",
                params={"session": session}
            )
            
            if response.status_code == 200:
                data = response.json()
                return {
                    "success": data.get("error") is False,
                    "message": data.get("message", "Logout completed")
                }
            else:
                return {
                    "success": False,
                    "message": "Failed to logout"
                }
    
    async def get_my_accounts(self, session: str) -> Dict:
        """Get user's MyFxBook accounts"""
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{self.base_url}/get-my-accounts.json",
                params={"session": session}
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get("error") is False:
                    return {
                        "success": True,
                        "accounts": data.get("accounts", [])
                    }
                else:
                    return {
                        "success": False,
                        "message": data.get("message", "Failed to get accounts")
                    }
            else:
                return {
                    "success": False,
                    "message": "Failed to fetch accounts"
                }
    
    async def get_account_history(self, session: str, account_id: int, start_date: str = None, end_date: str = None) -> Dict:
        """Get account trading history"""
        params = {
            "session": session,
            "id": account_id
        }
        
        # Add date parameters if provided
        if start_date:
            params["start"] = start_date
        if end_date:
            params["end"] = end_date
            
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{self.base_url}/get-history.json",
                params=params
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get("error") is False:
                    return {
                        "success": True,
                        "history": data.get("history", [])
                    }
                else:
                    return {
                        "success": False,
                        "message": data.get("message", "Failed to get history")
                    }
            else:
                return {
                    "success": False,
                    "message": "Failed to fetch history"
                }
    
    async def get_open_trades(self, session: str, account_id: int) -> Dict:
        """Get account open trades"""
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{self.base_url}/get-open-trades.json",
                params={
                    "session": session,
                    "id": account_id
                }
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get("error") is False:
                    return {
                        "success": True,
                        "openTrades": data.get("openTrades", [])
                    }
                else:
                    return {
                        "success": False,
                        "message": data.get("message", "Failed to get open trades")
                    }
            else:
                return {
                    "success": False,
                    "message": "Failed to fetch open trades"
                }
    
    async def get_account_stats(self, session: str, account_id: int) -> Dict:
        """Get account statistics"""
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{self.base_url}/get-account.json",
                params={
                    "session": session,
                    "id": account_id
                }
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get("error") is False:
                    return {
                        "success": True,
                        "account": data.get("account", {})
                    }
                else:
                    return {
                        "success": False,
                        "message": data.get("message", "Failed to get account stats")
                    }
            else:
                return {
                    "success": False,
                    "message": "Failed to fetch account stats"
                }
    
    async def get_daily_gain(self, session: str, account_id: int, start: str, end: str) -> Dict:
        """Get daily gain data for charts"""
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{self.base_url}/get-daily-gain.json",
                params={
                    "session": session,
                    "id": account_id,
                    "start": start,
                    "end": end
                }
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get("error") is False:
                    return {
                        "success": True,
                        "dailyGain": data.get("dailyGain", [])
                    }
                else:
                    return {
                        "success": False,
                        "message": data.get("message", "Failed to get daily gain")
                    }
            else:
                return {
                    "success": False,
                    "message": "Failed to fetch daily gain"
                }

# Singleton instance
myfxbook_client = MyFxBookClient()
