"""
Protru — FastAPI Application Entry Point.
Paytm SafePay x ProTru — AI-Verified Milestone Escrow.
"""

import logging
import os
from contextlib import asynccontextmanager

from dotenv import load_dotenv

_env_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env")
if os.path.exists(_env_path):
    load_dotenv(dotenv_path=_env_path, override=True)
else:
    load_dotenv(override=True)

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from sqlalchemy import text
from database import Base, SessionLocal, engine
from models import Contract, Milestone, Transaction, User  # noqa: F401
from routers.admin import router as admin_router
from routers.ai import router as ai_router
from routers.auth import _hash_password, router as auth_router, users_router
from routers.contracts import agreements_router, router as contracts_router
from routers.milestones import router as milestones_router
from routers.wallet import router as wallet_router

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("protru")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Create database tables, ensure schema columns, and seed default accounts on startup."""
    logger.info("Initializing SQLite database tables …")
    Base.metadata.create_all(bind=engine)

    # Lightweight migration: ensure new columns exist on existing SQLite DBs
    with engine.begin() as conn:
        cols = [row[1] for row in conn.execute(text("PRAGMA table_info(users)")).fetchall()]
        if cols and "role" not in cols:
            conn.execute(text("ALTER TABLE users ADD COLUMN role VARCHAR(20) NOT NULL DEFAULT 'user'"))
            logger.info("Migrated users table: added role column")

        m_cols = [row[1] for row in conn.execute(text("PRAGMA table_info(milestones)")).fetchall()]
        if m_cols:
            if "deadline_days" not in m_cols:
                conn.execute(text("ALTER TABLE milestones ADD COLUMN deadline_days INTEGER NOT NULL DEFAULT 7"))
            if "due_at" not in m_cols:
                conn.execute(text("ALTER TABLE milestones ADD COLUMN due_at DATETIME"))
            if "submission_file_size" not in m_cols:
                conn.execute(text("ALTER TABLE milestones ADD COLUMN submission_file_size INTEGER"))

    db = SessionLocal()
    try:
        if not db.query(User).filter(User.username == "alex").first():
            db.add(
                User(
                    username="alex",
                    email="alex@protru.in",
                    hashed_password=_hash_password("123456"),
                    role="user",
                    available_balance=2500.0,
                    escrow_locked=0.0,
                    total_earned=0.0,
                )
            )
            logger.info("Seeded default freelancer: alex / alex@protru.in / 123456")

        if not db.query(User).filter(User.username == "demo_creator").first():
            db.add(
                User(
                    username="demo_creator",
                    email="demo@protru.in",
                    hashed_password=_hash_password("password123"),
                    role="user",
                    available_balance=45000.0,
                    escrow_locked=0.0,
                    total_earned=0.0,
                )
            )
            logger.info("Seeded default buyer: demo_creator / demo@protru.in / password123")

        if not db.query(User).filter(User.email == "admin@protru.in").first():
            db.add(
                User(
                    username="protru_admin",
                    email="admin@protru.in",
                    hashed_password=_hash_password("admin123"),
                    role="admin",
                    available_balance=0.0,
                    escrow_locked=0.0,
                    total_earned=0.0,
                )
            )
            logger.info("Seeded Dispute Desk admin: protru_admin / admin@protru.in / admin123")

        db.commit()
    except Exception as exc:
        logger.error("Startup seed error: %s", exc)
        db.rollback()
    finally:
        db.close()

    yield


app = FastAPI(
    title="Paytm SafePay × ProTru — AI-Verified Milestone Escrow",
    description="Native Paytm Wallet (PPI) & UPI Reserve Pay milestone escrow protocol with Gemini AI verification.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(users_router)
app.include_router(wallet_router)
app.include_router(contracts_router)
app.include_router(agreements_router)
app.include_router(milestones_router)
app.include_router(admin_router)
app.include_router(ai_router, prefix="/api/ai")


@app.get("/")
def root():
    return {"status": "ok", "app": "Paytm SafePay × ProTru"}


@app.get("/api/health")
def health():
    return {"status": "healthy"}
