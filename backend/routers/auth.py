from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPBearer
from sqlalchemy.orm import Session
from datetime import timedelta

from database import get_db
from schemas import LoginRequest, LoginResponse
from auth import create_access_token, ACCESS_TOKEN_EXPIRE_MINUTES
from services import UserService
from myfxbook_client import myfxbook_client

router = APIRouter(prefix="/auth", tags=["authentication"])
security = HTTPBearer()

@router.post("/login", response_model=LoginResponse)
async def login(login_data: LoginRequest, db: Session = Depends(get_db)):
    """Login with MyFxBook credentials"""
    
    # Authenticate with MyFxBook
    mfx_result = await myfxbook_client.login(login_data.email, login_data.password)
    
    # Debug logging
    print(f"DEBUG: MyFxBook login result: {mfx_result}")
    
    if not mfx_result["success"]:
        print(f"DEBUG: MyFxBook login failed: {mfx_result['message']}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=mfx_result["message"]
        )
    
    # Get or create user
    user = UserService.get_or_create_user(db, login_data.email)
    
    # Update user session
    UserService.update_session(db, user, mfx_result["session"])
    
    # Create JWT token
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.email}, expires_delta=access_token_expires
    )
    
    return LoginResponse(
        access_token=access_token,
        token_type="bearer",
        user={
            "id": user.id,
            "email": user.email,
            "created_at": user.created_at
        }
    )

# Import here to avoid circular imports
from auth import get_current_user

@router.post("/logout")
async def logout(db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    """Logout from MyFxBook and clear session"""
    
    if current_user.myfxbook_session:
        await myfxbook_client.logout(current_user.myfxbook_session)
        current_user.myfxbook_session = None
        db.commit()
    
    return {"message": "Successfully logged out"}
