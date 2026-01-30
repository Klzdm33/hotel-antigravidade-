"""
HotelFlow Backend Server - Wrapper for backwards compatibility.

This file provides backwards compatibility with the original server.py structure.
All actual implementation is now in the app/ module.

Run with: uvicorn server:app --reload
Or: uvicorn app.main:app --reload
"""
from app.main import app

# For backwards compatibility with existing deployment scripts
if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)