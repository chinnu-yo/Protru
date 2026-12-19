"""
Protru — Contracts & Agreements router:
Multi-milestone Paytm Reserve Pay creation, Accept/Decline flow, and Anti-Theft buyer view.
"""

import os
from datetime import datetime, timedelta, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from database import get_db
from models import (
    Contract,
    ContractStatus,
    Milestone,
    MilestoneStatus,
    Transaction,
    User,
)
from routers.auth import get_current_user
from services.ai_auditor import build_protected_preview

router = APIRouter(prefix="/api/contracts", tags=["Contracts"])
agreements_router = APIRouter(prefix="/api/agreements", tags=["Agreements"])


# ---------------------------------------------------------------------------
# Schemas
# ---------------------------------------------------------------------------
class MilestoneCreateInput(BaseModel):
    title: str
    deliverable_type: str = "URL"
    deliverable_description: str = ""
    acceptance_criteria: List[str] = Field(default_factory=list)
    amount_percent: float = 100
    amount_inr: Optional[float] = None
    deadline_days: int = 7
    review_window_hours: int = 48


class CreateContractRequest(BaseModel):
    freelancer_username: str
    title: str
    scope_summary: str
    revision_limit: int = 2
    deliverables: List[str] = Field(default_factory=list)
    deadline: Optional[str] = None
    amount_inr: float
    milestones: List[MilestoneCreateInput] = Field(default_factory=list)


class MilestoneOut(BaseModel):
    id: int
    contract_id: int
    order_index: int
    title: str
    deliverable_type: str
    deliverable_description: str
    acceptance_criteria: List[str]
    amount_percent: float
    amount_inr: float
    deadline_days: int = 7
    due_at: Optional[str] = None
    review_window_hours: int
    status: str
    submission_url: Optional[str] = None
    submission_file_name: Optional[str] = None
    deliverable_filename: Optional[str] = None
    submission_file_size: Optional[int] = None
    submission_content_preview: Optional[str] = None
    submission_notes: Optional[str] = None
    submitted_at: Optional[str] = None
    ai_audit_report: Optional[dict] = None
    audit_json: Optional[dict] = None
    ai_score: Optional[int] = None
    auto_release_at: Optional[str] = None
    released_at: Optional[str] = None
    buyer_complaint: Optional[str] = None
    freelancer_response: Optional[str] = None
    ai_arbitration: Optional[dict] = None
    final_freelancer_pct: Optional[int] = None
    final_buyer_pct: Optional[int] = None
    resolved_at: Optional[str] = None
    can_download: bool = False
    download_url: Optional[str] = None
    protected_preview: Optional[dict] = None


class ContractOut(BaseModel):
    id: int
    buyer_id: int
    freelancer_id: int
    buyer_username: Optional[str] = None
    freelancer_username: Optional[str] = None
    title: str
    scope_summary: str
    revision_limit: int
    deliverables: list
    deadline: Optional[str]
    amount_inr: float
    paytm_ref_id: Optional[str] = None
    status: str
    dispute_reason: Optional[str] = None
    milestones: List[MilestoneOut] = Field(default_factory=list)
    created_at: str
    updated_at: str


class ContractsListResponse(BaseModel):
    as_buyer: List[ContractOut]
    as_freelancer: List[ContractOut]


# ---------------------------------------------------------------------------
# Serialization & Ledger Helpers (shared by contracts, milestones & admin)
# ---------------------------------------------------------------------------
def _dt_iso(dt: Optional[datetime]) -> Optional[str]:
    if not dt:
        return None
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.isoformat()


def milestone_to_out(m: Milestone, viewer_is_buyer: bool = False) -> MilestoneOut:
    """
    Serialize Milestone while enforcing Anti-Theft rules:
    Buyers cannot receive download_url, raw submission_url, or unredacted
    submission_content_preview until milestone.status == RELEASED.
    """
    status_val = m.status.value if isinstance(m.status, MilestoneStatus) else m.status
    is_released = status_val == MilestoneStatus.RELEASED.value
    has_saved_file = bool(m.submission_file_path and os.path.exists(m.submission_file_path))

    if viewer_is_buyer and not is_released:
        can_download = False
        download_url = None
        exposed_url = None
        exposed_preview = None
        protected_preview = build_protected_preview(m)
    else:
        can_download = has_saved_file
        download_url = f"/api/milestones/{m.id}/download" if can_download else None
        exposed_url = m.submission_url
        exposed_preview = m.submission_content_preview
        protected_preview = None

    return MilestoneOut(
        id=m.id,
        contract_id=m.contract_id,
        order_index=m.order_index,
        title=m.title,
        deliverable_type=m.deliverable_type,
        deliverable_description=m.deliverable_description,
        acceptance_criteria=m.acceptance_criteria or [],
        amount_percent=m.amount_percent,
        amount_inr=m.amount_inr,
        deadline_days=m.deadline_days or 7,
        due_at=_dt_iso(m.due_at),
        review_window_hours=m.review_window_hours,
        status=status_val,
        submission_url=exposed_url,
        submission_file_name=m.submission_file_name,
        deliverable_filename=m.submission_file_name,
        submission_file_size=m.submission_file_size,
        submission_content_preview=exposed_preview,
        submission_notes=m.submission_notes,
        submitted_at=_dt_iso(m.submitted_at),
        ai_audit_report=m.ai_audit_report,
        audit_json=m.ai_audit_report,
        ai_score=m.ai_score,
        auto_release_at=_dt_iso(m.auto_release_at),
        released_at=_dt_iso(m.released_at),
        buyer_complaint=m.buyer_complaint,
        freelancer_response=m.freelancer_response,
        ai_arbitration=m.ai_arbitration,
        final_freelancer_pct=m.final_freelancer_pct,
        final_buyer_pct=m.final_buyer_pct,
        resolved_at=_dt_iso(m.resolved_at),
        can_download=can_download,
        download_url=download_url,
        protected_preview=protected_preview,
    )


def contract_to_out(c: Contract, viewer_is_buyer: bool = False) -> ContractOut:
    return ContractOut(
        id=c.id,
        buyer_id=c.buyer_id,
        freelancer_id=c.freelancer_id,
        buyer_username=c.buyer.username if c.buyer else None,
        freelancer_username=c.freelancer.username if c.freelancer else None,
        title=c.title,
        scope_summary=c.scope_summary,
        revision_limit=c.revision_limit,
        deliverables=c.deliverables or [],
        deadline=c.deadline,
        amount_inr=c.amount_inr,
        paytm_ref_id=c.paytm_ref_id,
        status=c.status.value if isinstance(c.status, ContractStatus) else c.status,
        dispute_reason=c.dispute_reason,
        milestones=[
            milestone_to_out(m, viewer_is_buyer=viewer_is_buyer)
            for m in (c.milestones or [])
        ],
        created_at=_dt_iso(c.created_at) or "",
        updated_at=_dt_iso(c.updated_at) or "",
    )


def sync_parent_contract_status(db: Session, contract: Contract) -> None:
    """Recompute parent contract status from its child milestones."""
    if contract.status == ContractStatus.PENDING_ACCEPTANCE:
        return

    milestones = contract.milestones or []
    if not milestones:
        return

    statuses = {m.status for m in milestones}
    if MilestoneStatus.DISPUTED in statuses:
        contract.status = ContractStatus.DISPUTED
        return

    terminal = {
        MilestoneStatus.RELEASED,
        MilestoneStatus.RESOLVED,
        MilestoneStatus.REFUNDED,
    }
    if statuses.issubset(terminal):
        if MilestoneStatus.RESOLVED in statuses:
            contract.status = ContractStatus.RESOLVED
        elif statuses == {MilestoneStatus.REFUNDED}:
            contract.status = ContractStatus.DECLINED
        else:
            contract.status = ContractStatus.COMPLETED
    else:
        contract.status = ContractStatus.ACTIVE


def release_milestone_funds(db: Session, milestone: Milestone) -> Milestone:
    """
    Atomically transfer milestone.amount_inr from buyer.escrow_locked
    to freelancer.available_balance & total_earned, marking status=RELEASED.
    """
    contract = milestone.contract
    buyer = db.query(User).filter(User.id == contract.buyer_id).first()
    freelancer = db.query(User).filter(User.id == contract.freelancer_id).first()

    amount = round(float(milestone.amount_inr), 2)
    buyer.escrow_locked = max(0.0, round(buyer.escrow_locked - amount, 2))
    freelancer.available_balance = round(freelancer.available_balance + amount, 2)
    freelancer.total_earned = round(freelancer.total_earned + amount, 2)

    now = datetime.now(timezone.utc)
    milestone.status = MilestoneStatus.RELEASED
    milestone.released_at = now

    ref_id = f"PTM_REL_{milestone.id}"
    txn = Transaction(
        user_id=freelancer.id,
        type="milestone_release",
        amount=amount,
        paytm_ref_id=ref_id,
        description=f"Released {milestone.title} ({contract.title})",
    )
    db.add(txn)
    sync_parent_contract_status(db, contract)
    return milestone


def process_expired_auto_releases(db: Session) -> None:
    """Auto-release any AWAITING_BUYER milestones whose 48h timer has elapsed."""
    now = datetime.now(timezone.utc)
    candidates = (
        db.query(Milestone)
        .filter(
            Milestone.status == MilestoneStatus.AWAITING_BUYER,
            Milestone.auto_release_at.isnot(None),
        )
        .all()
    )
    changed = False
    for m in candidates:
        due = m.auto_release_at
        if due.tzinfo is None:
            due = due.replace(tzinfo=timezone.utc)
        if now >= due:
            release_milestone_funds(db, m)
            changed = True
    if changed:
        db.commit()


# ---------------------------------------------------------------------------
# Routes (Mounted on both /api/contracts and /api/agreements)
# ---------------------------------------------------------------------------
@router.post("", status_code=status.HTTP_201_CREATED, response_model=ContractOut)
@agreements_router.post("", status_code=status.HTTP_201_CREATED, response_model=ContractOut)
def create_contract(
    body: CreateContractRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Lock total agreement funds in simulated Paytm Wallet / UPI Reserve Pay
    and create the agreement in PENDING_ACCEPTANCE until the freelancer accepts.
    """
    clean_handle = body.freelancer_username.strip().lower().lstrip("@")
    freelancer = db.query(User).filter(User.username == clean_handle).first()
    if not freelancer:
        raise HTTPException(404, f"Freelancer @{clean_handle} not found")
    if freelancer.id == current_user.id:
        raise HTTPException(400, "You cannot create an escrow contract with yourself")
    if body.amount_inr <= 0:
        raise HTTPException(400, "Escrow amount must be greater than zero")

    total_amount = round(float(body.amount_inr), 2)
    if current_user.available_balance < total_amount:
        raise HTTPException(
            400,
            f"Insufficient Paytm Wallet balance. Available: ₹{current_user.available_balance:,.2f}, Required: ₹{total_amount:,.2f}",
        )

    milestone_inputs = list(body.milestones or [])
    if not milestone_inputs:
        milestone_inputs = [
            MilestoneCreateInput(
                title=body.title,
                deliverable_type="URL",
                deliverable_description=body.scope_summary,
                acceptance_criteria=body.deliverables
                or ["Deliverable matches contract scope", "Zero placeholder content", "Ready for production use"],
                amount_percent=100,
                amount_inr=total_amount,
                deadline_days=7,
                review_window_hours=48,
            )
        ]

    raw_pcts = [max(1.0, float(m.amount_percent or 0)) for m in milestone_inputs]
    pct_sum = sum(raw_pcts)
    pcts = [round(p * 100 / pct_sum, 2) for p in raw_pcts]
    pcts[-1] = round(100.0 - sum(pcts[:-1]), 2)

    inr_amounts: List[float] = []
    running = 0.0
    for idx, pct in enumerate(pcts):
        if idx == len(pcts) - 1:
            inr_amounts.append(round(total_amount - running, 2))
        else:
            tranche = round(total_amount * pct / 100.0, 2)
            inr_amounts.append(tranche)
            running += tranche

    current_user.available_balance = round(current_user.available_balance - total_amount, 2)
    current_user.escrow_locked = round(current_user.escrow_locked + total_amount, 2)

    deliverable_summaries = body.deliverables or [
        f"{m.title} ({pcts[i]}% · ₹{inr_amounts[i]:,.0f})"
        for i, m in enumerate(milestone_inputs)
    ]

    contract = Contract(
        buyer_id=current_user.id,
        freelancer_id=freelancer.id,
        title=body.title.strip(),
        scope_summary=body.scope_summary.strip(),
        revision_limit=max(1, body.revision_limit or 2),
        deliverables=deliverable_summaries,
        deadline=body.deadline,
        amount_inr=total_amount,
        status=ContractStatus.PENDING_ACCEPTANCE,
    )
    db.add(contract)
    db.flush()

    contract.paytm_ref_id = f"PTM_ESC_{contract.id}"

    for idx, m_in in enumerate(milestone_inputs):
        criteria = [c.strip() for c in (m_in.acceptance_criteria or []) if c and c.strip()]
        if not criteria:
            criteria = ["Deliverable satisfies milestone description and scope"]
        milestone = Milestone(
            contract_id=contract.id,
            order_index=idx + 1,
            title=m_in.title.strip() or f"Milestone {idx + 1}",
            deliverable_type=(m_in.deliverable_type or "URL").strip(),
            deliverable_description=(m_in.deliverable_description or m_in.title).strip(),
            acceptance_criteria=criteria,
            amount_percent=pcts[idx],
            amount_inr=inr_amounts[idx],
            deadline_days=max(1, int(m_in.deadline_days or 7)),
            due_at=None,
            review_window_hours=m_in.review_window_hours or 48,
            status=MilestoneStatus.LOCKED,
        )
        db.add(milestone)

    txn = Transaction(
        user_id=current_user.id,
        type="paytm_reserve_lock",
        amount=total_amount,
        paytm_ref_id=contract.paytm_ref_id,
        description=f"Locked ₹{total_amount:,.2f} in Paytm UPI Reserve Pay for {contract.title}",
    )
    db.add(txn)

    db.commit()
    db.refresh(contract)
    return contract_to_out(contract, viewer_is_buyer=True)


@router.get("", response_model=ContractsListResponse)
@agreements_router.get("", response_model=ContractsListResponse)
def list_contracts(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return live SQLite contracts + milestones with Anti-Theft buyer filtering."""
    process_expired_auto_releases(db)

    as_buyer = (
        db.query(Contract)
        .filter(Contract.buyer_id == current_user.id)
        .order_by(Contract.created_at.desc())
        .all()
    )
    as_freelancer = (
        db.query(Contract)
        .filter(Contract.freelancer_id == current_user.id)
        .order_by(Contract.created_at.desc())
        .all()
    )
    return ContractsListResponse(
        as_buyer=[contract_to_out(c, viewer_is_buyer=True) for c in as_buyer],
        as_freelancer=[contract_to_out(c, viewer_is_buyer=False) for c in as_freelancer],
    )


@router.post("/{contract_id}/accept", response_model=ContractOut)
@agreements_router.post("/{contract_id}/accept", response_model=ContractOut)
def accept_contract(
    contract_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Freelancer accepts a PENDING_ACCEPTANCE agreement:
    transitions to ACTIVE, computes due_at from deadline_days on each milestone,
    and unlocks deliverable submission.
    """
    contract = db.query(Contract).filter(Contract.id == contract_id).first()
    if not contract:
        raise HTTPException(404, "Agreement not found")
    if contract.freelancer_id != current_user.id:
        raise HTTPException(403, "Only the assigned freelancer can accept this project")
    if contract.status != ContractStatus.PENDING_ACCEPTANCE:
        raise HTTPException(
            400, f"Agreement cannot be accepted in state ({contract.status.value})"
        )

    now = datetime.now(timezone.utc)
    contract.status = ContractStatus.ACTIVE
    for m in contract.milestones:
        days = max(1, int(m.deadline_days or 7))
        m.due_at = now + timedelta(days=days)
        m.status = MilestoneStatus.LOCKED

    db.commit()
    db.refresh(contract)
    return contract_to_out(contract, viewer_is_buyer=False)


@router.post("/{contract_id}/decline", response_model=ContractOut)
@router.post("/{contract_id}/reject", response_model=ContractOut)
@agreements_router.post("/{contract_id}/decline", response_model=ContractOut)
def decline_contract(
    contract_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Freelancer declines a PENDING_ACCEPTANCE agreement -> transitions to DECLINED
    and atomically refunds locked Paytm Wallet balance back to the client in SQLite.
    """
    contract = db.query(Contract).filter(Contract.id == contract_id).first()
    if not contract:
        raise HTTPException(404, "Agreement not found")
    if contract.freelancer_id != current_user.id:
        raise HTTPException(403, "Only the assigned freelancer can decline")

    if contract.status != ContractStatus.PENDING_ACCEPTANCE and any(
        m.status != MilestoneStatus.LOCKED for m in contract.milestones
    ):
        raise HTTPException(400, "Cannot decline after milestone work or audits have started")

    buyer = db.query(User).filter(User.id == contract.buyer_id).first()
    buyer.escrow_locked = max(0.0, round(buyer.escrow_locked - contract.amount_inr, 2))
    buyer.available_balance = round(buyer.available_balance + contract.amount_inr, 2)

    for m in contract.milestones:
        m.status = MilestoneStatus.REFUNDED

    contract.status = ContractStatus.DECLINED
    db.add(
        Transaction(
            user_id=buyer.id,
            type="milestone_refund",
            amount=contract.amount_inr,
            paytm_ref_id=f"PTM_REF_{contract.id}",
            description=f"Refunded declined agreement: {contract.title}",
        )
    )
    db.commit()
    db.refresh(contract)
    return contract_to_out(contract, viewer_is_buyer=False)
