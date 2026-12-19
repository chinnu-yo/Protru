"""
Protru — Admin Dispute Resolution Desk router.
100% SQLite-backed live DISPUTED milestones + AI Co-Judge + Human 0-100% Final Split.
"""

from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from database import get_db
from models import (
    Milestone,
    MilestoneStatus,
    Transaction,
    User,
)
from routers.auth import (
    AuthResponse,
    LoginRequest,
    UserOut,
    _create_token,
    _verify_password,
    require_admin,
)
from routers.contracts import sync_parent_contract_status
from services.ai_auditor import arbitrate_milestone_dispute

router = APIRouter(prefix="/api/admin", tags=["Admin Dispute Desk"])


# ---------------------------------------------------------------------------
# Schemas
# ---------------------------------------------------------------------------
class DisputeMilestoneOut(BaseModel):
    id: int  # milestone id
    milestone_id: int
    contract_id: int
    contract_title: str
    scope_summary: str
    paytm_ref_id: Optional[str] = None
    milestone_title: str
    order_index: int
    deliverable_type: str
    deliverable_description: str
    acceptance_criteria: List[str]
    amount_inr: float
    buyer_username: str
    freelancer_username: str
    submission_url: Optional[str] = None
    submission_file_name: Optional[str] = None
    submission_content_preview: Optional[str] = None
    submission_notes: Optional[str] = None
    ai_audit_report: Optional[dict] = None
    ai_score: Optional[int] = None
    buyer_complaint: Optional[str] = None
    freelancer_response: Optional[str] = None
    ai_arbitration: Optional[dict] = None
    status: str


class ResolveDisputeRequest(BaseModel):
    freelancer_pct: Optional[int] = None  # 0 to 100
    winner: Optional[str] = None  # Legacy fallback: "freelancer" or "buyer"


class ResolveDisputeResponse(BaseModel):
    milestone_id: int
    contract_id: int
    status: str
    freelancer_pct: int
    buyer_pct: int
    freelancer_payout_inr: float
    buyer_refund_inr: float
    message: str


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------
@router.post("/login", response_model=AuthResponse)
def admin_login(body: LoginRequest, db: Session = Depends(get_db)):
    """Dedicated Dispute Desk Admin login (enforces role == 'admin')."""
    user = db.query(User).filter(User.email == body.email).first()
    if not user or not _verify_password(body.password, user.hashed_password):
        raise HTTPException(401, "Invalid admin email or password")
    if getattr(user, "role", "user") != "admin":
        raise HTTPException(
            403,
            "Access Denied: This account does not have Dispute Desk Admin privileges.",
        )
    return AuthResponse(
        token=_create_token(user.id, user.role),
        user=UserOut.model_validate(user),
    )


@router.get("/disputes", response_model=List[DisputeMilestoneOut])
async def list_disputes(
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """
    Query and return ONLY real milestones in SQLite with status == DISPUTED,
    complete with agreement context, audit report, complaint, and AI Co-Judge split.
    """
    disputed_milestones = (
        db.query(Milestone)
        .filter(Milestone.status == MilestoneStatus.DISPUTED)
        .order_by(Milestone.updated_at.desc())
        .all()
    )

    results: List[DisputeMilestoneOut] = []
    dirty = False

    for m in disputed_milestones:
        contract = m.contract
        if not m.ai_arbitration:
            suggestion = await arbitrate_milestone_dispute(
                contract_title=contract.title,
                scope_summary=contract.scope_summary,
                milestone_title=m.title,
                deliverable_description=m.deliverable_description,
                acceptance_criteria=m.acceptance_criteria or [],
                amount_inr=m.amount_inr,
                submission_url=m.submission_url,
                submission_file_name=m.submission_file_name,
                submission_content_preview=m.submission_content_preview,
                submission_notes=m.submission_notes,
                ai_audit_report=m.ai_audit_report,
                buyer_complaint=m.buyer_complaint or "Buyer disputed deliverable quality.",
                freelancer_response=m.freelancer_response,
            )
            m.ai_arbitration = suggestion.model_dump()
            dirty = True

        results.append(
            DisputeMilestoneOut(
                id=m.id,
                milestone_id=m.id,
                contract_id=contract.id,
                contract_title=contract.title,
                scope_summary=contract.scope_summary,
                paytm_ref_id=contract.paytm_ref_id,
                milestone_title=m.title,
                order_index=m.order_index,
                deliverable_type=m.deliverable_type,
                deliverable_description=m.deliverable_description,
                acceptance_criteria=m.acceptance_criteria or [],
                amount_inr=m.amount_inr,
                buyer_username=contract.buyer.username if contract.buyer else "buyer",
                freelancer_username=contract.freelancer.username if contract.freelancer else "freelancer",
                submission_url=m.submission_url,
                submission_file_name=m.submission_file_name,
                submission_content_preview=m.submission_content_preview,
                submission_notes=m.submission_notes,
                ai_audit_report=m.ai_audit_report,
                ai_score=m.ai_score,
                buyer_complaint=m.buyer_complaint,
                freelancer_response=m.freelancer_response,
                ai_arbitration=m.ai_arbitration,
                status=m.status.value,
            )
        )

    if dirty:
        db.commit()

    return results


@router.post("/disputes/{milestone_id}/resolve", response_model=ResolveDisputeResponse)
def resolve_dispute(
    milestone_id: int,
    body: ResolveDisputeRequest,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """
    Human Admin Final Decision:
    Accepts freelancer_pct (0..100), atomically splits locked escrow funds between
    freelancer and buyer Paytm Wallets in SQLite, and marks milestone RESOLVED.
    """
    milestone = db.query(Milestone).filter(Milestone.id == milestone_id).first()
    if not milestone:
        raise HTTPException(404, "Disputed milestone not found")
    if milestone.status != MilestoneStatus.DISPUTED:
        raise HTTPException(
            400,
            f"Milestone #{milestone_id} is not in DISPUTED state (current: {milestone.status.value})",
        )

    if body.freelancer_pct is not None:
        freelancer_pct = body.freelancer_pct
    elif body.winner == "freelancer":
        freelancer_pct = 100
    elif body.winner == "buyer":
        freelancer_pct = 0
    else:
        raise HTTPException(400, "Provide freelancer_pct (0-100)")

    if freelancer_pct < 0 or freelancer_pct > 100:
        raise HTTPException(400, "freelancer_pct must be between 0 and 100")

    buyer_pct = 100 - freelancer_pct
    contract = milestone.contract
    buyer = db.query(User).filter(User.id == contract.buyer_id).first()
    freelancer = db.query(User).filter(User.id == contract.freelancer_id).first()

    total = round(float(milestone.amount_inr), 2)
    freelancer_payout = round(total * freelancer_pct / 100.0, 2)
    buyer_refund = round(total - freelancer_payout, 2)

    # Atomic Paytm Wallet ledger update
    buyer.escrow_locked = max(0.0, round(buyer.escrow_locked - total, 2))

    if freelancer_payout > 0:
        freelancer.available_balance = round(freelancer.available_balance + freelancer_payout, 2)
        freelancer.total_earned = round(freelancer.total_earned + freelancer_payout, 2)
        db.add(
            Transaction(
                user_id=freelancer.id,
                type="dispute_split_payout",
                amount=freelancer_payout,
                paytm_ref_id=f"PTM_RES_F_{milestone.id}",
                description=f"Arbitration award ({freelancer_pct}%) for {milestone.title}",
            )
        )

    if buyer_refund > 0:
        buyer.available_balance = round(buyer.available_balance + buyer_refund, 2)
        db.add(
            Transaction(
                user_id=buyer.id,
                type="dispute_split_refund",
                amount=buyer_refund,
                paytm_ref_id=f"PTM_RES_B_{milestone.id}",
                description=f"Arbitration refund ({buyer_pct}%) for {milestone.title}",
            )
        )

    milestone.status = MilestoneStatus.RESOLVED
    milestone.final_freelancer_pct = freelancer_pct
    milestone.final_buyer_pct = buyer_pct
    milestone.resolved_at = datetime.now(timezone.utc)

    sync_parent_contract_status(db, contract)
    db.commit()
    db.refresh(milestone)

    return ResolveDisputeResponse(
        milestone_id=milestone.id,
        contract_id=contract.id,
        status=milestone.status.value,
        freelancer_pct=freelancer_pct,
        buyer_pct=buyer_pct,
        freelancer_payout_inr=freelancer_payout,
        buyer_refund_inr=buyer_refund,
        message=(
            f"Resolved #{milestone.id}: ₹{freelancer_payout:,.2f} ({freelancer_pct}%) to @{freelancer.username}, "
            f"₹{buyer_refund:,.2f} ({buyer_pct}%) refunded to @{buyer.username}"
        ),
    )
