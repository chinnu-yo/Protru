"""
Protru — Wallet router: Simulated Paytm Wallet (PPI) & UPI Reserve Pay ledger.
"""

import uuid
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from database import get_db
from models import User, Transaction
from routers.auth import get_current_user

router = APIRouter(prefix="/api/wallet", tags=["Paytm Wallet"])


# ---------------------------------------------------------------------------
# Schemas
# ---------------------------------------------------------------------------
class PaytmTopupRequest(BaseModel):
    amount_inr: float = Field(..., gt=0, description="Amount in INR to load into simulated Paytm Wallet")
    payment_method: Optional[str] = Field(
        default="UPI Reserve Pay",
        description="Simulated funding rail: Paytm Wallet (PPI) or UPI Reserve Pay",
    )


class PaytmTopupResponse(BaseModel):
    status: str
    new_balance: float
    paytm_ref_id: str
    channel: str


class TransactionOut(BaseModel):
    id: int
    type: str
    amount: float
    paytm_ref_id: Optional[str] = None
    description: Optional[str] = None
    created_at: str


# ---------------------------------------------------------------------------
# Shared helper
# ---------------------------------------------------------------------------
def _credit_paytm_wallet(
    user: User, amount_inr: float, payment_method: str, db: Session
) -> PaytmTopupResponse:
    if amount_inr <= 0:
        raise HTTPException(400, "Amount must be greater than zero")

    ref_id = f"PTM_WLT_{uuid.uuid4().hex[:8].upper()}"
    user.available_balance = round(user.available_balance + amount_inr, 2)

    txn = Transaction(
        user_id=user.id,
        type="paytm_topup",
        amount=amount_inr,
        paytm_ref_id=ref_id,
        description=f"Loaded ₹{amount_inr:,.2f} via {payment_method}",
    )
    db.add(txn)
    db.commit()
    db.refresh(user)

    return PaytmTopupResponse(
        status="credited",
        new_balance=user.available_balance,
        paytm_ref_id=ref_id,
        channel=payment_method,
    )


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------
@router.post("/paytm-topup", response_model=PaytmTopupResponse)
def paytm_topup(
    body: PaytmTopupRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Simulate loading funds into Paytm Wallet / UPI Reserve Pay ledger."""
    return _credit_paytm_wallet(
        current_user, body.amount_inr, body.payment_method or "UPI Reserve Pay", db
    )


@router.post("/demo-topup", response_model=PaytmTopupResponse)
def demo_topup(
    body: PaytmTopupRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Instant simulated Paytm Wallet load."""
    return _credit_paytm_wallet(
        current_user, body.amount_inr, body.payment_method or "Paytm Wallet (PPI)", db
    )


@router.get("/transactions", response_model=List[TransactionOut])
def list_transactions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return recent Paytm Wallet & Escrow Reserve ledger entries for the user."""
    txns = (
        db.query(Transaction)
        .filter(Transaction.user_id == current_user.id)
        .order_by(Transaction.created_at.desc())
        .limit(30)
        .all()
    )
    return [
        TransactionOut(
            id=t.id,
            type=t.type,
            amount=t.amount,
            paytm_ref_id=t.paytm_ref_id,
            description=t.description,
            created_at=t.created_at.isoformat() if t.created_at else "",
        )
        for t in txns
    ]
