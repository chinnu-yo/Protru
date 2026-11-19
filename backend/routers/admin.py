"""
Protru — Admin router: dispute listing & resolution.
"""

from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from database import get_db
from models import User, Contract, ContractStatus, Transaction

router = APIRouter(prefix="/api/admin", tags=["Admin"])


# ---------------------------------------------------------------------------
# Schemas
# ---------------------------------------------------------------------------
class DisputeOut(BaseModel):
    id: int
    title: str
    buyer_username: Optional[str] = None
    freelancer_username: Optional[str] = None
    amount_inr: float
    dispute_reason: Optional[str] = None
    status: str

    class Config:
        from_attributes = True


class ResolveRequest(BaseModel):
    winner: str  # "freelancer" or "buyer"


class ResolveResponse(BaseModel):
    id: int
    status: str
    message: str


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------
@router.get("/disputes", response_model=List[DisputeOut])
def list_disputes(db: Session = Depends(get_db)):
    """List all DISPUTED contracts for admin review."""
    disputes = (
        db.query(Contract)
        .filter(Contract.status == ContractStatus.DISPUTED)
        .all()
    )
    return [
        DisputeOut(
            id=c.id,
            title=c.title,
            buyer_username=c.buyer.username if c.buyer else None,
            freelancer_username=c.freelancer.username if c.freelancer else None,
            amount_inr=c.amount_inr,
            dispute_reason=c.dispute_reason,
            status=c.status.value if isinstance(c.status, ContractStatus) else c.status,
        )
        for c in disputes
    ]


@router.post("/disputes/{dispute_id}/resolve", response_model=ResolveResponse)
def resolve_dispute(
    dispute_id: int,
    body: ResolveRequest,
    db: Session = Depends(get_db),
):
    """
    Admin resolves a dispute.
    winner = "freelancer" → funds go to freelancer.
    winner = "buyer"      → funds refunded to buyer.
    """
    contract = db.query(Contract).filter(Contract.id == dispute_id).first()
    if not contract:
        raise HTTPException(404, "Contract not found")
    if contract.status != ContractStatus.DISPUTED:
        raise HTTPException(400, f"Contract is not in DISPUTED state (current: {contract.status.value})")

    buyer = db.query(User).filter(User.id == contract.buyer_id).first()
    freelancer = db.query(User).filter(User.id == contract.freelancer_id).first()

    if body.winner == "freelancer":
        buyer.escrow_locked -= contract.amount_inr
        freelancer.available_balance += contract.amount_inr
        freelancer.total_earned += contract.amount_inr
        contract.status = ContractStatus.RESOLVED_FREELANCER

        txn = Transaction(
            user_id=freelancer.id, type="release", amount=contract.amount_inr
        )
        db.add(txn)
        message = f"Dispute resolved: ₹{contract.amount_inr} released to @{freelancer.username}"

    elif body.winner == "buyer":
        buyer.escrow_locked -= contract.amount_inr
        buyer.available_balance += contract.amount_inr
        contract.status = ContractStatus.RESOLVED_BUYER

        txn = Transaction(
            user_id=buyer.id, type="refund", amount=contract.amount_inr
        )
        db.add(txn)
        message = f"Dispute resolved: ₹{contract.amount_inr} refunded to @{buyer.username}"

    else:
        raise HTTPException(400, 'winner must be "freelancer" or "buyer"')

    db.commit()
    db.refresh(contract)

    return ResolveResponse(
        id=contract.id,
        status=contract.status.value,
        message=message,
    )
