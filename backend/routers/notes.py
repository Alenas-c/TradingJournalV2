from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime
import os
import uuid

from database import get_db
from auth import get_current_user
from schemas import (
    TradeNoteCreate, TradeNoteUpdate, TradeNoteResponse,
    PsychologyNoteCreate, PsychologyNoteUpdate, PsychologyNoteResponse
)
from services import NoteService
from models import User, TradeNote, PsychologyNote

router = APIRouter(prefix="/notes", tags=["notes"])

# Trade Notes
@router.post("/trades", response_model=TradeNoteResponse)
async def create_trade_note(
    note_data: TradeNoteCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create a note for a trade"""
    note = NoteService.create_trade_note(
        db, current_user.id, note_data.trade_id, note_data.note, note_data.tags
    )
    return note

@router.put("/trades/{note_id}", response_model=TradeNoteResponse)
async def update_trade_note(
    note_id: int,
    note_data: TradeNoteUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update a trade note"""
    note = NoteService.update_trade_note(
        db, note_id, current_user.id, note_data.note, note_data.tags
    )
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")
    return note

@router.delete("/trades/{note_id}")
async def delete_trade_note(
    note_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Delete a trade note"""
    note = db.query(TradeNote).filter(
        TradeNote.id == note_id,
        TradeNote.user_id == current_user.id
    ).first()
    
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")
    
    db.delete(note)
    db.commit()
    return {"message": "Note deleted successfully"}

@router.post("/trades/{note_id}/screenshot")
async def upload_screenshot(
    note_id: int,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Upload screenshot for trade note"""
    note = db.query(TradeNote).filter(
        TradeNote.id == note_id,
        TradeNote.user_id == current_user.id
    ).first()
    
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")
    
    # Validate file type
    if not file.content_type.startswith('image/'):
        raise HTTPException(status_code=400, detail="File must be an image")
    
    # Create uploads directory if it doesn't exist
    os.makedirs("uploads", exist_ok=True)
    
    # Generate unique filename
    file_extension = file.filename.split('.')[-1]
    filename = f"{uuid.uuid4()}.{file_extension}"
    file_path = f"uploads/{filename}"
    
    # Save file
    with open(file_path, "wb") as buffer:
        content = await file.read()
        buffer.write(content)
    
    # Update note with file path
    note.screenshot_path = file_path
    db.commit()
    
    return {"message": "Screenshot uploaded successfully", "path": file_path}

# Psychology Notes
@router.post("/psychology", response_model=PsychologyNoteResponse)
async def create_psychology_note(
    note_data: PsychologyNoteCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create a psychology note"""
    note = NoteService.create_psychology_note(
        db, current_user.id, note_data.date, note_data.mood, 
        note_data.note, note_data.market_conditions
    )
    return note

@router.get("/psychology", response_model=List[PsychologyNoteResponse])
async def get_psychology_notes(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None
):
    """Get psychology notes"""
    query = db.query(PsychologyNote).filter(PsychologyNote.user_id == current_user.id)
    
    if start_date:
        query = query.filter(PsychologyNote.date >= start_date)
    if end_date:
        query = query.filter(PsychologyNote.date <= end_date)
    
    notes = query.order_by(PsychologyNote.date.desc()).all()
    return notes

@router.put("/psychology/{note_id}", response_model=PsychologyNoteResponse)
async def update_psychology_note(
    note_id: int,
    note_data: PsychologyNoteUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update a psychology note"""
    note = db.query(PsychologyNote).filter(
        PsychologyNote.id == note_id,
        PsychologyNote.user_id == current_user.id
    ).first()
    
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")
    
    if note_data.mood is not None:
        note.mood = note_data.mood
    if note_data.note is not None:
        note.note = note_data.note
    if note_data.market_conditions is not None:
        note.market_conditions = note_data.market_conditions
    
    db.commit()
    db.refresh(note)
    return note

@router.delete("/psychology/{note_id}")
async def delete_psychology_note(
    note_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Delete a psychology note"""
    note = db.query(PsychologyNote).filter(
        PsychologyNote.id == note_id,
        PsychologyNote.user_id == current_user.id
    ).first()
    
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")
    
    db.delete(note)
    db.commit()
    return {"message": "Psychology note deleted successfully"}
