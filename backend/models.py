"""
Protru — SQLAlchemy models for Users, Transactions, Contracts, and Milestones.
Paytm SafePay x ProTru — AI-Verified Milestone Escrow.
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
# Enums — Contract & Milestone State Machines
# ---------------------------------------------------------------------------
class ContractStatus(str, enum.Enum):
    PENDING_ACCEPTANCE = "PENDING_ACCEPTANCE"
    ACTIVE = "ACTIVE"
    IN_PROGRESS = "IN_PROGRESS"
    RELEASE_REQUESTED = "RELEASE_REQUESTED"
    COMPLETED = "COMPLETED"
    DECLINED = "DECLINED"
    REJECTED = "REJECTED"
    DISPUTED = "DISPUTED"
    RESOLVED = "RESOLVED"
    RESOLVED_FREELANCER = "RESOLVED_FREELANCER"
    RESOLVED_BUYER = "RESOLVED_BUYER"


class MilestoneStatus(str, enum.Enum):
    LOCKED = "LOCKED"
    AI_AUDITING = "AI_AUDITING"
    AI_FLAGGED = "AI_FLAGGED"
    AWAITING_BUYER = "AWAITING_BUYER"
    OVERDUE = "OVERDUE"
    RELEASED = "RELEASED"
    DISPUTED = "DISPUTED"
    RESOLVED = "RESOLVED"
    REFUNDED = "REFUNDED"


# ---------------------------------------------------------------------------
# User (Dual-Role Paytm Wallet & Reserve Pay Account)
# ---------------------------------------------------------------------------
class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    username = Column(String(50), unique=True, nullable=False, index=True)
    email = Column(String(120), unique=True, nullable=False, index=True)
    hashed_password = Column(String(255), nullable=False)
    role = Column(String(20), default="user", nullable=False)
    available_balance = Column(Float, default=0.0, nullable=False)
    escrow_locked = Column(Float, default=0.0, nullable=False)
    total_earned = Column(Float, default=0.0, nullable=False)
    created_at = Column(
        DateTime, default=lambda: datetime.now(timezone.utc), nullable=False
    )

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
# Transaction (Simulated Paytm Wallet & UPI Reserve Pay Ledger)
# ---------------------------------------------------------------------------
class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    type = Column(String(40), nullable=False)
    amount = Column(Float, nullable=False)
    paytm_ref_id = Column(String(100), nullable=True)
    description = Column(String(255), nullable=True)
    created_at = Column(
        DateTime, default=lambda: datetime.now(timezone.utc), nullable=False
    )

    user = relationship("User", back_populates="transactions")


# ---------------------------------------------------------------------------
# Contract (Parent AI-Scoped Agreement locked via Paytm Reserve Pay)
# ---------------------------------------------------------------------------
class Contract(Base):
    __tablename__ = "contracts"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    buyer_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    freelancer_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    title = Column(String(200), nullable=False)
    scope_summary = Column(Text, nullable=False)
    revision_limit = Column(Integer, default=2, nullable=False)
    deliverables = Column(JSON, nullable=False, default=list)
    deadline = Column(String(100), nullable=True)
    amount_inr = Column(Float, nullable=False)
    paytm_ref_id = Column(String(100), nullable=True)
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
    milestones = relationship(
        "Milestone",
        back_populates="contract",
        order_by="Milestone.order_index",
        cascade="all, delete-orphan",
    )


# ---------------------------------------------------------------------------
# Milestone (Individual AI-Audited Escrow Tranche)
# ---------------------------------------------------------------------------
class Milestone(Base):
    __tablename__ = "milestones"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    contract_id = Column(Integer, ForeignKey("contracts.id"), nullable=False)
    order_index = Column(Integer, nullable=False, default=1)
    title = Column(String(200), nullable=False)
    deliverable_type = Column(String(80), nullable=False, default="URL")
    deliverable_description = Column(Text, nullable=False)
    acceptance_criteria = Column(JSON, nullable=False, default=list)
    amount_percent = Column(Float, nullable=False)
    amount_inr = Column(Float, nullable=False)
    deadline_days = Column(Integer, nullable=False, default=7)
    due_at = Column(DateTime, nullable=True)
    review_window_hours = Column(Integer, nullable=False, default=48)
    status = Column(
        Enum(MilestoneStatus),
        default=MilestoneStatus.LOCKED,
        nullable=False,
    )

    # Freelancer deliverable submission fields
    submission_url = Column(String(500), nullable=True)
    submission_file_name = Column(String(255), nullable=True)
    submission_file_path = Column(String(500), nullable=True)
    submission_file_size = Column(Integer, nullable=True)
    submission_content_preview = Column(Text, nullable=True)
    submission_notes = Column(Text, nullable=True)
    submitted_at = Column(DateTime, nullable=True)

    # AI Audit report & countdown fields
    ai_audit_report = Column(JSON, nullable=True)
    ai_score = Column(Integer, nullable=True)
    auto_release_at = Column(DateTime, nullable=True)
    released_at = Column(DateTime, nullable=True)

    # Dispute & AI Co-Judge arbitration fields
    buyer_complaint = Column(Text, nullable=True)
    freelancer_response = Column(Text, nullable=True)
    ai_arbitration = Column(JSON, nullable=True)
    final_freelancer_pct = Column(Integer, nullable=True)
    final_buyer_pct = Column(Integer, nullable=True)
    resolved_at = Column(DateTime, nullable=True)

    created_at = Column(
        DateTime, default=lambda: datetime.now(timezone.utc), nullable=False
    )
    updated_at = Column(
        DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    contract = relationship("Contract", back_populates="milestones")
