"""
Protru — Contracts router: CRUD + full escrow state machine.
"""

from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from database import get_db
from models import User, Contract, ContractStatus, Transaction
from routers.auth import get_current_user

router = APIRouter(prefix="/api/contracts", tags=["Contracts"])


# ---------------------------------------------------------------------------
# Schemas
# ---------------------------------------------------------------------------
class CreateContractRequest(BaseModel):
    freelancer_username: str
    title: str
    scope_summary: str
    deliverables: List[str]
    deadline: Optional[str] = None
    amount_inr: float


class ContractOut(BaseModel):
    id: int
    buyer_id: int
    freelancer_id: int
    buyer_username: Optional[str] = None
    freelancer_username: Optional[str] = None
    title: str
    scope_summary: str
    deliverables: list
    deadline: Optional[str]
    amount_inr: float
    status: str
    dispute_reason: Optional[str] = None
    created_at: str
    updated_at: str

    class Config:
        from_attributes = True


class ContractsListResponse(BaseModel):
    as_buyer: List[ContractOut]
    as_freelancer: List[ContractOut]


class DisputeRequest(BaseModel):
    reason: str


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
def _contract_to_out(c: Contract) -> ContractOut:
    return ContractOut(
        id=c.id,
        buyer_id=c.buyer_id,
        freelancer_id=c.freelancer_id,
        buyer_username=c.buyer.username if c.buyer else None,
        freelancer_username=c.freelancer.username if c.freelancer else None,
        title=c.title,
        scope_summary=c.scope_summary,
        deliverables=c.deliverables or [],
        deadline=c.deadline,
        amount_inr=c.amount_inr,
        status=c.status.value if isinstance(c.status, ContractStatus) else c.status,
        dispute_reason=c.dispute_reason,
        created_at=str(c.created_at),
        updated_at=str(c.updated_at),
    )


def _get_contract_or_404(db: Session, contract_id: int) -> Contract:
    contract = db.query(Contract).filter(Contract.id == contract_id).first()
    if not contract:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Contract not found")
    return contract


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------
@router.post("", status_code=status.HTTP_201_CREATED, response_model=ContractOut)
def create_contract(
    body: CreateContractRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Buyer creates a contract and locks funds immediately.
    Deducts amount_inr from buyer.available_balance → buyer.escrow_locked.
    """
    # Resolve freelancer
    freelancer = (
        db.query(User).filter(User.username == body.freelancer_username).first()
    )
    if not freelancer:
        raise HTTPException(404, f"Freelancer @{body.freelancer_username} not found")
    if freelancer.id == current_user.id:
        raise HTTPException(400, "You cannot create a contract with yourself")

    # Check balance
    if current_user.available_balance < body.amount_inr:
        raise HTTPException(
            400,
            f"Insufficient balance. Available: ₹{current_user.available_balance}, Required: ₹{body.amount_inr}",
        )

    # Lock funds
    current_user.available_balance -= body.amount_inr
    current_user.escrow_locked += body.amount_inr

    # Record escrow lock transaction
    txn = Transaction(
        user_id=current_user.id,
        type="escrow_lock",
        amount=body.amount_inr,
    )
    db.add(txn)

    # Create contract
    contract = Contract(
        buyer_id=current_user.id,
        freelancer_id=freelancer.id,
        title=body.title,
        scope_summary=body.scope_summary,
        deliverables=body.deliverables,
        deadline=body.deadline,
        amount_inr=body.amount_inr,
        status=ContractStatus.PENDING_ACCEPTANCE,
    )
    db.add(contract)
    db.commit()
    db.refresh(contract)

    return _contract_to_out(contract)


@router.get("", response_model=ContractsListResponse)
def list_contracts(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return all contracts where the user is buyer or freelancer."""
    as_buyer = (
        db.query(Contract).filter(Contract.buyer_id == current_user.id).all()
    )
    as_freelancer = (
        db.query(Contract).filter(Contract.freelancer_id == current_user.id).all()
    )
    return ContractsListResponse(
        as_buyer=[_contract_to_out(c) for c in as_buyer],
        as_freelancer=[_contract_to_out(c) for c in as_freelancer],
    )


@router.post("/{contract_id}/accept", response_model=ContractOut)
def accept_contract(
    contract_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Freelancer accepts → IN_PROGRESS."""
    contract = _get_contract_or_404(db, contract_id)

    if contract.freelancer_id != current_user.id:
        raise HTTPException(403, "Only the assigned freelancer can accept")
    if contract.status != ContractStatus.PENDING_ACCEPTANCE:
        raise HTTPException(400, f"Cannot accept — current status: {contract.status.value}")

    contract.status = ContractStatus.IN_PROGRESS
    db.commit()
    db.refresh(contract)
    return _contract_to_out(contract)


@router.post("/{contract_id}/reject", response_model=ContractOut)
def reject_contract(
    contract_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Freelancer rejects → REJECTED, funds returned to buyer."""
    contract = _get_contract_or_404(db, contract_id)

    if contract.freelancer_id != current_user.id:
        raise HTTPException(403, "Only the assigned freelancer can reject")
    if contract.status != ContractStatus.PENDING_ACCEPTANCE:
        raise HTTPException(400, f"Cannot reject — current status: {contract.status.value}")

    # Refund buyer
    buyer = db.query(User).filter(User.id == contract.buyer_id).first()
    buyer.escrow_locked -= contract.amount_inr
    buyer.available_balance += contract.amount_inr

    # Record refund transaction
    txn = Transaction(user_id=buyer.id, type="refund", amount=contract.amount_inr)
    db.add(txn)

    contract.status = ContractStatus.REJECTED
    db.commit()
    db.refresh(contract)
    return _contract_to_out(contract)


@router.post("/{contract_id}/request-release", response_model=ContractOut)
def request_release(
    contract_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Freelancer requests fund release → RELEASE_REQUESTED."""
    contract = _get_contract_or_404(db, contract_id)

    if contract.freelancer_id != current_user.id:
        raise HTTPException(403, "Only the freelancer can request release")
    if contract.status != ContractStatus.IN_PROGRESS:
        raise HTTPException(400, f"Cannot request release — current status: {contract.status.value}")

    contract.status = ContractStatus.RELEASE_REQUESTED
    db.commit()
    db.refresh(contract)
    return _contract_to_out(contract)


@router.post("/{contract_id}/approve-release", response_model=ContractOut)
def approve_release(
    contract_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Buyer approves release → COMPLETED.
    Transfers amount from buyer.escrow_locked → freelancer.available_balance.
    """
    contract = _get_contract_or_404(db, contract_id)

    if contract.buyer_id != current_user.id:
        raise HTTPException(403, "Only the buyer can approve release")
    if contract.status != ContractStatus.RELEASE_REQUESTED:
        raise HTTPException(400, f"Cannot approve — current status: {contract.status.value}")

    # Transfer funds
    buyer = db.query(User).filter(User.id == contract.buyer_id).first()
    freelancer = db.query(User).filter(User.id == contract.freelancer_id).first()

    buyer.escrow_locked -= contract.amount_inr
    freelancer.available_balance += contract.amount_inr
    freelancer.total_earned += contract.amount_inr

    # Record release transaction
    txn = Transaction(
        user_id=freelancer.id, type="release", amount=contract.amount_inr
    )
    db.add(txn)

    contract.status = ContractStatus.COMPLETED
    db.commit()
    db.refresh(contract)
    return _contract_to_out(contract)


@router.post("/{contract_id}/dispute", response_model=ContractOut)
def dispute_contract(
    contract_id: int,
    body: DisputeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Buyer raises a dispute → DISPUTED."""
    contract = _get_contract_or_404(db, contract_id)

    if contract.buyer_id != current_user.id:
        raise HTTPException(403, "Only the buyer can raise a dispute")
    if contract.status not in (
        ContractStatus.RELEASE_REQUESTED,
        ContractStatus.IN_PROGRESS,
    ):
        raise HTTPException(400, f"Cannot dispute — current status: {contract.status.value}")

    contract.status = ContractStatus.DISPUTED
    contract.dispute_reason = body.reason
    db.commit()
    db.refresh(contract)
    return _contract_to_out(contract)
