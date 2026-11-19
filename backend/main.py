"""
Protru — FastAPI Application Entry Point.

Configures CORS, mounts all routers, creates tables, and seeds a demo user.
"""

import os
import logging
from contextlib import asynccontextmanager

from dotenv import load_dotenv

load_dotenv()  # Load .env before anything else

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from database import Base, engine, SessionLocal
from models import User  # noqa: F401 — ensures models are registered with Base
from routers.auth import router as auth_router, users_router, _hash_password
from routers.wallet import router as wallet_router
from routers.contracts import router as contracts_router
from routers.admin import router as admin_router
from routers.ai import router as ai_router

# ---------------------------------------------------------------------------
# Logging
# ---------------------------------------------------------------------------
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("protru")


# ---------------------------------------------------------------------------
# Lifespan — create tables + seed demo user
# ---------------------------------------------------------------------------
@asynccontextmanager
async def lifespan(app: FastAPI):
    """Create all tables and seed default test users on boot."""
    logger.info("Creating database tables …")
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        # Seed test freelancer: alex
        if not db.query(User).filter(User.username == "alex").first():
            alex = User(
                username="alex",
                email="alex@protru.in",
                hashed_password=_hash_password("123456"),
                available_balance=0.0,
                escrow_locked=0.0,
                total_earned=0.0,
            )
            db.add(alex)
            logger.info("Seeded test user: alex / alex@protru.in / 123456")

        # Seed the demo_creator user from agent_instructions.md
        if not db.query(User).filter(User.username == "demo_creator").first():
            demo = User(
                username="demo_creator",
                email="demo@protru.in",
                hashed_password=_hash_password("password123"),
                available_balance=0.0,
                escrow_locked=0.0,
                total_earned=0.0,
            )
            db.add(demo)
            logger.info("Seeded test user: demo_creator / demo@protru.in / password123")

        db.commit()
    except Exception as e:
        logger.error(f"Seed error: {e}")
        db.rollback()
    finally:
        db.close()

    yield


# ---------------------------------------------------------------------------
# App
# ---------------------------------------------------------------------------
app = FastAPI(
    title="Protru — Protocol for Trust",
    description="Peer-to-peer escrow platform with AI-powered contract scoping.",
    version="0.1.0",
    lifespan=lifespan,
)

# ---------------------------------------------------------------------------
# CORS — allow the Next.js frontend on :3000
# ---------------------------------------------------------------------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Mount routers
# ---------------------------------------------------------------------------
app.include_router(auth_router)
app.include_router(users_router)
app.include_router(wallet_router)
app.include_router(contracts_router)
app.include_router(admin_router)
app.include_router(ai_router, prefix="/api/ai")

# ---------------------------------------------------------------------------
# Health check
# ---------------------------------------------------------------------------
@app.get("/")
def root():
    return {"status": "ok", "app": "Protru — Protocol for Trust"}


@app.get("/api/health")
def health():
    return {"status": "healthy"}
