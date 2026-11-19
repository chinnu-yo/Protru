"""
Protru — SQLAlchemy models for Users, Transactions, and Contracts.
"""

import enum
from datetime import datetime, timezone

from sqlalchemy import (
    Column,
    Integer,
    String,
    Float,
    Text,
    DateTime,
    Enum,
    ForeignKey,
    JSON,
)
from sqlalchemy.orm import relationship

from database import Base


# ---------------------------------------------------------------------------
# Contract status enum — mirrors the state machine in project.md
# ---------------------------------------------------------------------------
class ContractStatus(str, enum.Enum):
    PENDING_ACCEPTANCE = "PENDING_ACCEPTANCE"
    IN_PROGRESS = "IN_PROGRESS"
    REJECTED = "REJECTED"
    RELEASE_REQUESTED = "RELEASE_REQUESTED"
    COMPLETED = "COMPLETED"
    DISPUTED = "DISPUTED"
    RESOLVED_FREELANCER = "RESOLVED_FREELANCER"
    RESOLVED_BUYER = "RESOLVED_BUYER"


# ---------------------------------------------------------------------------
# User
# ---------------------------------------------------------------------------
class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    username = Column(String(50), unique=True, nullable=False, index=True)
    email = Column(String(120), unique=True, nullable=False, index=True)
    hashed_password = Column(String(255), nullable=False)
    available_balance = Column(Float, default=0.0, nullable=False)
    escrow_locked = Column(Float, default=0.0, nullable=False)
    total_earned = Column(Float, default=0.0, nullable=False)
    created_at = Column(
        DateTime, default=lambda: datetime.now(timezone.utc), nullable=False
    )

    # Relationships
    contracts_as_buyer = relationship(
        "Contract",
        back_populates="buyer",
        foreign_keys="Contract.buyer_id",
    )
    contracts_as_freelancer = relationship(
        "Contract",
        back_populates="freelancer",
        foreign_keys="Contract.freelancer_id",
    )
    transactions = relationship("Transaction", back_populates="user")


# ---------------------------------------------------------------------------
# Transaction (wallet top-ups & ledger entries)
# ---------------------------------------------------------------------------
class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    type = Column(String(30), nullable=False)  # topup, escrow_lock, release, refund, demo_topup
    amount = Column(Float, nullable=False)
    razorpay_order_id = Column(String(100), nullable=True)
    razorpay_payment_id = Column(String(100), nullable=True)
    created_at = Column(
        DateTime, default=lambda: datetime.now(timezone.utc), nullable=False
    )

    user = relationship("User", back_populates="transactions")


# ---------------------------------------------------------------------------
# Contract (escrow agreement between buyer & freelancer)
# ---------------------------------------------------------------------------
class Contract(Base):
    __tablename__ = "contracts"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    buyer_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    freelancer_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    title = Column(String(200), nullable=False)
    scope_summary = Column(Text, nullable=False)
    deliverables = Column(JSON, nullable=False, default=list)
    deadline = Column(String(100), nullable=True)
    amount_inr = Column(Float, nullable=False)
    status = Column(
        Enum(ContractStatus),
        default=ContractStatus.PENDING_ACCEPTANCE,
        nullable=False,
    )
    dispute_reason = Column(Text, nullable=True)
    created_at = Column(
        DateTime, default=lambda: datetime.now(timezone.utc), nullable=False
    )
    updated_at = Column(
        DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    buyer = relationship(
        "User", back_populates="contracts_as_buyer", foreign_keys=[buyer_id]
    )
    freelancer = relationship(
        "User",
        back_populates="contracts_as_freelancer",
        foreign_keys=[freelancer_id],
    )
