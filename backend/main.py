from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os

from database import engine
from models import Base
from routers import auth, accounts, trades, stats, notes

# Create database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Trading Journal API",
    description="Automatic Trading Journal with MyFxBook Integration",
    version="1.0.0"
)

# CORS middleware - must be added early
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all origins for development
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"],
)

# Static files for uploaded screenshots
if os.path.exists("uploads"):
    app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

# Include routers
app.include_router(auth.router)
app.include_router(accounts.router)
app.include_router(trades.router)
app.include_router(stats.router)
app.include_router(notes.router)

@app.get("/")
async def root():
    return {"message": "Trading Journal API", "version": "1.0.0"}

@app.get("/health")
async def health_check():
    return {"status": "healthy"}

# Handle CORS preflight requests
@app.options("/{path:path}")
async def options_handler(path: str):
    return {"message": "OK"}
