"""
Protru — Milestones router:
- Submit deliverable (URL + File + Notes) -> Pre-AI File Gate -> AI_AUDITING (Gemini 2.5 Flash)
- Anti-Theft Protected Watermarked Image Preview & Gated Original Download
- Buyer Approve / Simulate 48h Expiry / Deadline-Miss Simulation (+ Extend / Close & Refund)
- Raise Dispute (+ AI Co-Judge)
"""

import io
import os
import re
import uuid
from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, Response, UploadFile
from fastapi.responses import FileResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session

from database import get_db
from models import ContractStatus, Milestone, MilestoneStatus, Transaction, User
from routers.auth import get_current_user
from routers.contracts import (
    MilestoneOut,
    milestone_to_out,
    release_milestone_funds,
    sync_parent_contract_status,
)
from services.ai_auditor import (
    DeliverableExtractionError,
    GeminiAuditUnavailableError,
    arbitrate_milestone_dispute,
    audit_milestone_deliverable,
    extract_file_evidence,
    fetch_url_text,
    validate_deliverable_file_type,
)

UPLOAD_DIR = os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "uploads"
)
os.makedirs(UPLOAD_DIR, exist_ok=True)

router = APIRouter(prefix="/api/milestones", tags=["Milestones"])


# ---------------------------------------------------------------------------
# Schemas
# ---------------------------------------------------------------------------
class DisputeMilestoneRequest(BaseModel):
    reason: str
    freelancer_response: Optional[str] = None


class FreelancerResponseRequest(BaseModel):
    response: str


class ExtendDeadlineRequest(BaseModel):
    extra_days: int = 3


class CloseOverdueRequest(BaseModel):
    action: str = "refund"  # "refund" or "dispute"
    reason: Optional[str] = None


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
def _get_milestone_or_404(db: Session, milestone_id: int) -> Milestone:
    milestone = db.query(Milestone).filter(Milestone.id == milestone_id).first()
    if not milestone:
        raise HTTPException(404, "Milestone not found")
    return milestone


# ---------------------------------------------------------------------------
# 1. Submit / Audit Deliverable & Run Pre-AI Gate + Live Gemini Audit
# ---------------------------------------------------------------------------
@router.post("/{milestone_id}/submit", response_model=MilestoneOut)
@router.post("/{milestone_id}/audit", response_model=MilestoneOut)
async def submit_milestone_deliverable(
    milestone_id: int,
    submission_url: Optional[str] = Form(default=None),
    submission_notes: Optional[str] = Form(default=None),
    file: Optional[UploadFile] = File(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    milestone = _get_milestone_or_404(db, milestone_id)
    contract = milestone.contract

    if contract.freelancer_id != current_user.id:
        raise HTTPException(403, "Only the assigned freelancer can submit deliverables")

    if contract.status == ContractStatus.PENDING_ACCEPTANCE:
        raise HTTPException(
            400,
            "Please accept the project first before submitting deliverables.",
        )

    if milestone.status not in (MilestoneStatus.LOCKED, MilestoneStatus.AI_FLAGGED):
        raise HTTPException(
            400,
            f"Milestone cannot be submitted in current state ({milestone.status.value})",
        )

    clean_url = submission_url.strip() if submission_url and submission_url.strip() else None
    clean_notes = submission_notes.strip() if submission_notes and submission_notes.strip() else None
    has_file = bool(file and file.filename)

    if not clean_url and not has_file and not clean_notes:
        raise HTTPException(
            400,
            "Please provide a deliverable URL, upload a file, or enter detailed submission notes.",
        )

    previous_status = milestone.status

    raw_bytes: Optional[bytes] = None
    saved_filename: Optional[str] = None
    saved_filepath: Optional[str] = None

    if has_file and file is not None:
        raw_bytes = await file.read()
        saved_filename = file.filename

        gate_failure = validate_deliverable_file_type(
            deliverable_type=milestone.deliverable_type,
            filename=saved_filename or "",
            acceptance_criteria=milestone.acceptance_criteria or [],
            milestone_title=milestone.title,
            deliverable_description=milestone.deliverable_description,
        )
        if gate_failure is not None:
            milestone.submission_url = clean_url
            milestone.submission_file_name = saved_filename
            milestone.submission_file_size = len(raw_bytes)
            milestone.submission_notes = clean_notes
            milestone.submission_content_preview = gate_failure.verdict_summary
            milestone.submitted_at = datetime.now(timezone.utc)
            milestone.ai_audit_report = gate_failure.model_dump()
            milestone.ai_score = 0
            milestone.status = MilestoneStatus.AI_FLAGGED
            milestone.auto_release_at = None
            sync_parent_contract_status(db, contract)
            db.commit()
            db.refresh(milestone)
            return milestone_to_out(milestone, viewer_is_buyer=False)

    url_text: Optional[str] = None
    if clean_url:
        try:
            url_text = await fetch_url_text(clean_url)
        except DeliverableExtractionError as exc:
            raise HTTPException(400, str(exc)) from exc

    file_text: Optional[str] = None
    media_payload: Optional[tuple[bytes, str]] = None

    if has_file and raw_bytes is not None and saved_filename:
        try:
            file_text, media_payload = extract_file_evidence(raw_bytes, saved_filename)
        except DeliverableExtractionError as exc:
            raise HTTPException(400, str(exc)) from exc

        safe_name = re.sub(r"[^a-zA-Z0-9._-]", "_", saved_filename)
        saved_filepath = os.path.join(
            UPLOAD_DIR, f"m{milestone.id}_{uuid.uuid4().hex[:6]}_{safe_name}"
        )
        with open(saved_filepath, "wb") as f_out:
            f_out.write(raw_bytes)

    preview_parts = []
    if url_text:
        preview_parts.append(url_text[:3000])
    if file_text:
        preview_parts.append(file_text[:3000])
    if clean_notes:
        preview_parts.append(f"Notes: {clean_notes}")
    content_preview = "\n\n".join(preview_parts)[:5000] if preview_parts else None

    milestone.submission_url = clean_url
    if saved_filename:
        milestone.submission_file_name = saved_filename
        milestone.submission_file_path = saved_filepath
        milestone.submission_file_size = len(raw_bytes) if raw_bytes else None
    if content_preview:
        milestone.submission_content_preview = content_preview
    milestone.submission_notes = clean_notes
    milestone.submitted_at = datetime.now(timezone.utc)
    milestone.status = MilestoneStatus.AI_AUDITING
    db.commit()

    try:
        report = await audit_milestone_deliverable(
            milestone_id=milestone.id,
            contract_title=contract.title,
            scope_summary=contract.scope_summary,
            milestone_title=milestone.title,
            deliverable_type=milestone.deliverable_type,
            deliverable_description=milestone.deliverable_description,
            acceptance_criteria=milestone.acceptance_criteria or [],
            submission_url=clean_url,
            url_text=url_text,
            file_name=saved_filename,
            file_text=file_text,
            media_payload=media_payload,
            submission_notes=clean_notes,
        )
    except GeminiAuditUnavailableError as exc:
        milestone.status = previous_status
        db.commit()
        raise HTTPException(status_code=503, detail=str(exc)) from exc

    milestone.ai_audit_report = report.model_dump()
    milestone.ai_score = report.score

    if report.passed:
        milestone.status = MilestoneStatus.AWAITING_BUYER
        window_hours = milestone.review_window_hours or 48
        milestone.auto_release_at = datetime.now(timezone.utc) + timedelta(hours=window_hours)
    else:
        milestone.status = MilestoneStatus.AI_FLAGGED
        milestone.auto_release_at = None

    sync_parent_contract_status(db, contract)
    db.commit()
    db.refresh(milestone)
    return milestone_to_out(milestone, viewer_is_buyer=False)


# ---------------------------------------------------------------------------
# 2. Anti-Theft Watermarked Preview & Gated Original File Download
# ---------------------------------------------------------------------------
@router.get("/{milestone_id}/preview-image")
def preview_watermarked_image(
    milestone_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Serve a low-resolution JPEG preview with a diagonal tiled watermark
    ("PAYTM SAFEPAY • ESCROW PREVIEW") so buyers can verify visual deliverables
    without downloading the clean original prior to RELEASED.
    """
    milestone = _get_milestone_or_404(db, milestone_id)
    contract = milestone.contract

    if (
        current_user.id not in (contract.buyer_id, contract.freelancer_id)
        and getattr(current_user, "role", "user") != "admin"
    ):
        raise HTTPException(403, "Not authorized to preview this milestone")

    if not milestone.submission_file_path or not os.path.exists(milestone.submission_file_path):
        raise HTTPException(404, "No uploaded image file found for preview")

    try:
        from PIL import Image, ImageDraw

        with Image.open(milestone.submission_file_path) as img:
            img = img.convert("RGBA")
            max_w = 480
            if img.width > max_w:
                ratio = max_w / float(img.width)
                img = img.resize((max_w, max(1, int(img.height * ratio))), Image.Resampling.LANCZOS)

            overlay = Image.new("RGBA", img.size, (255, 255, 255, 0))
            draw = ImageDraw.Draw(overlay)
            label = "PAYTM SAFEPAY • ESCROW PREVIEW"

            # Tile diagonal-like grid across the preview
            for y in range(15, img.height, 60):
                offset = 0 if (y // 60) % 2 == 0 else 90
                for x in range(-40 + offset, img.width, 220):
                    draw.text((x, y), label, fill=(0, 41, 112, 130))
                    draw.text((x + 1, y + 1), label, fill=(0, 186, 242, 95))

            watermarked = Image.alpha_composite(img, overlay).convert("RGB")
            buf = io.BytesIO()
            watermarked.save(buf, format="JPEG", quality=55)
            return Response(
                content=buf.getvalue(),
                media_type="image/jpeg",
                headers={
                    "Cache-Control": "no-store",
                    "Content-Disposition": "inline",
                },
            )
    except Exception as exc:
        raise HTTPException(400, f"Could not render watermarked image preview: {exc}") from exc


@router.get("/{milestone_id}/download")
def download_original_deliverable(
    milestone_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Download original deliverable file.
    HARD RULE: Buyers are strictly blocked (403) until milestone status is RELEASED.
    """
    milestone = _get_milestone_or_404(db, milestone_id)
    contract = milestone.contract

    is_admin = getattr(current_user, "role", "user") == "admin"
    if current_user.id not in (contract.buyer_id, contract.freelancer_id) and not is_admin:
        raise HTTPException(403, "Not authorized to access this deliverable")

    if current_user.id == contract.buyer_id and milestone.status != MilestoneStatus.RELEASED:
        raise HTTPException(
            403,
            "Anti-theft lock: original deliverable downloads are locked until milestone funds are RELEASED.",
        )

    if not milestone.submission_file_path or not os.path.exists(milestone.submission_file_path):
        raise HTTPException(404, "Original deliverable file not found")

    return FileResponse(
        path=milestone.submission_file_path,
        filename=milestone.submission_file_name or "deliverable",
    )


# ---------------------------------------------------------------------------
# 3. Buyer Approves & Releases Milestone Funds
# ---------------------------------------------------------------------------
@router.post("/{milestone_id}/approve", response_model=MilestoneOut)
def approve_milestone(
    milestone_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    milestone = _get_milestone_or_404(db, milestone_id)
    contract = milestone.contract

    if contract.buyer_id != current_user.id:
        raise HTTPException(403, "Only the client/buyer can approve and release milestone funds")

    if milestone.status not in (
        MilestoneStatus.AWAITING_BUYER,
        MilestoneStatus.AI_FLAGGED,
        MilestoneStatus.LOCKED,
    ):
        raise HTTPException(
            400,
            f"Milestone cannot be approved from state ({milestone.status.value})",
        )

    release_milestone_funds(db, milestone)
    db.commit()
    db.refresh(milestone)
    return milestone_to_out(milestone, viewer_is_buyer=True)


# ---------------------------------------------------------------------------
# 4. Demo Helper: Simulate 48h Auto-Release Expiry
# ---------------------------------------------------------------------------
@router.post("/{milestone_id}/simulate-expiry", response_model=MilestoneOut)
def simulate_48h_expiry(
    milestone_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    milestone = _get_milestone_or_404(db, milestone_id)
    contract = milestone.contract

    if current_user.id not in (contract.buyer_id, contract.freelancer_id):
        raise HTTPException(403, "Only contract participants can trigger this demo simulation")

    if milestone.status != MilestoneStatus.AWAITING_BUYER:
        raise HTTPException(
            400,
            f"48h expiry simulation is only available in AWAITING_BUYER state (current: {milestone.status.value})",
        )

    release_milestone_funds(db, milestone)
    db.commit()
    db.refresh(milestone)
    return milestone_to_out(milestone, viewer_is_buyer=(current_user.id == contract.buyer_id))


# ---------------------------------------------------------------------------
# 5. Deadline-Miss Simulation & Buyer Overdue Controls
# ---------------------------------------------------------------------------
@router.post("/{milestone_id}/simulate-missed-deadline", response_model=MilestoneOut)
def simulate_missed_deadline(
    milestone_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Demo Helper: Shifts due_at into the past by milestone.deadline_days
    and flips status to OVERDUE.
    """
    milestone = _get_milestone_or_404(db, milestone_id)
    contract = milestone.contract

    if current_user.id not in (contract.buyer_id, contract.freelancer_id):
        raise HTTPException(403, "Only contract participants can simulate missed deadline")

    if contract.status == ContractStatus.PENDING_ACCEPTANCE:
        raise HTTPException(400, "Project must be accepted by freelancer first")

    if milestone.status not in (MilestoneStatus.LOCKED, MilestoneStatus.AI_FLAGGED):
        raise HTTPException(
            400,
            f"Missed deadline simulation applies to LOCKED / AI_FLAGGED milestones (current: {milestone.status.value})",
        )

    days = max(1, int(milestone.deadline_days or 7))
    milestone.due_at = datetime.now(timezone.utc) - timedelta(days=days)
    milestone.status = MilestoneStatus.OVERDUE
    sync_parent_contract_status(db, contract)
    db.commit()
    db.refresh(milestone)
    return milestone_to_out(milestone, viewer_is_buyer=(current_user.id == contract.buyer_id))


@router.post("/{milestone_id}/extend-deadline", response_model=MilestoneOut)
def extend_milestone_deadline(
    milestone_id: int,
    body: ExtendDeadlineRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Buyer extends an OVERDUE milestone's deadline (+3/+7 days) and restores it to LOCKED."""
    milestone = _get_milestone_or_404(db, milestone_id)
    contract = milestone.contract

    if contract.buyer_id != current_user.id:
        raise HTTPException(403, "Only the client/buyer can extend a milestone deadline")
    if milestone.status != MilestoneStatus.OVERDUE:
        raise HTTPException(400, f"Milestone is not OVERDUE (current: {milestone.status.value})")
    if body.extra_days <= 0 or body.extra_days > 90:
        raise HTTPException(400, "extra_days must be between 1 and 90")

    milestone.due_at = datetime.now(timezone.utc) + timedelta(days=body.extra_days)
    milestone.status = MilestoneStatus.LOCKED
    sync_parent_contract_status(db, contract)
    db.commit()
    db.refresh(milestone)
    return milestone_to_out(milestone, viewer_is_buyer=True)


@router.post("/{milestone_id}/close-overdue", response_model=MilestoneOut)
async def close_overdue_milestone(
    milestone_id: int,
    body: Optional[CloseOverdueRequest] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Buyer closes an OVERDUE milestone:
    - action='refund' (default): atomically refunds locked Paytm Wallet balance back to buyer.
    - action='dispute': if partial work was submitted, escalates to Dispute Desk + AI Co-Judge.
    """
    milestone = _get_milestone_or_404(db, milestone_id)
    contract = milestone.contract

    if contract.buyer_id != current_user.id:
        raise HTTPException(403, "Only the client/buyer can close an overdue milestone")
    if milestone.status != MilestoneStatus.OVERDUE:
        raise HTTPException(400, f"Milestone is not OVERDUE (current: {milestone.status.value})")

    action = (body.action if body else "refund").lower()
    if action == "dispute":
        reason = (
            body.reason.strip()
            if body and body.reason and body.reason.strip()
            else "Milestone missed deadline with partial/unapproved submission."
        )
        milestone.status = MilestoneStatus.DISPUTED
        milestone.buyer_complaint = reason
        contract.dispute_reason = reason
        contract.status = ContractStatus.DISPUTED
        arbitration = await arbitrate_milestone_dispute(
            contract_title=contract.title,
            scope_summary=contract.scope_summary,
            milestone_title=milestone.title,
            deliverable_description=milestone.deliverable_description,
            acceptance_criteria=milestone.acceptance_criteria or [],
            amount_inr=milestone.amount_inr,
            submission_url=milestone.submission_url,
            submission_file_name=milestone.submission_file_name,
            submission_content_preview=milestone.submission_content_preview,
            submission_notes=milestone.submission_notes,
            ai_audit_report=milestone.ai_audit_report,
            buyer_complaint=reason,
            freelancer_response=milestone.freelancer_response,
        )
        milestone.ai_arbitration = arbitration.model_dump()
        db.commit()
        db.refresh(milestone)
        return milestone_to_out(milestone, viewer_is_buyer=True)

    # Atomic refund to buyer's Paytm Wallet
    buyer = db.query(User).filter(User.id == contract.buyer_id).first()
    amount = round(float(milestone.amount_inr), 2)
    buyer.escrow_locked = max(0.0, round(buyer.escrow_locked - amount, 2))
    buyer.available_balance = round(buyer.available_balance + amount, 2)

    milestone.status = MilestoneStatus.REFUNDED
    db.add(
        Transaction(
            user_id=buyer.id,
            type="milestone_refund",
            amount=amount,
            paytm_ref_id=f"PTM_REF_M{milestone.id}",
            description=f"Overdue milestone closed & refunded: {milestone.title}",
        )
    )
    sync_parent_contract_status(db, contract)
    db.commit()
    db.refresh(milestone)
    return milestone_to_out(milestone, viewer_is_buyer=True)


# ---------------------------------------------------------------------------
# 6. Raise Dispute & Automatically Invoke AI Arbitration Co-Judge
# ---------------------------------------------------------------------------
@router.post("/{milestone_id}/dispute", response_model=MilestoneOut)
async def dispute_milestone(
    milestone_id: int,
    body: DisputeMilestoneRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    milestone = _get_milestone_or_404(db, milestone_id)
    contract = milestone.contract

    if current_user.id not in (contract.buyer_id, contract.freelancer_id):
        raise HTTPException(403, "Only contract participants can raise a dispute")

    if milestone.status not in (
        MilestoneStatus.AWAITING_BUYER,
        MilestoneStatus.AI_FLAGGED,
        MilestoneStatus.LOCKED,
        MilestoneStatus.OVERDUE,
    ):
        raise HTTPException(
            400,
            f"Cannot dispute milestone in state ({milestone.status.value})",
        )

    if not body.reason or not body.reason.strip():
        raise HTTPException(400, "Please provide a clear dispute reason.")

    milestone.status = MilestoneStatus.DISPUTED
    milestone.buyer_complaint = body.reason.strip()
    if body.freelancer_response and body.freelancer_response.strip():
        milestone.freelancer_response = body.freelancer_response.strip()

    contract.dispute_reason = body.reason.strip()
    contract.status = ContractStatus.DISPUTED

    arbitration = await arbitrate_milestone_dispute(
        contract_title=contract.title,
        scope_summary=contract.scope_summary,
        milestone_title=milestone.title,
        deliverable_description=milestone.deliverable_description,
        acceptance_criteria=milestone.acceptance_criteria or [],
        amount_inr=milestone.amount_inr,
        submission_url=milestone.submission_url,
        submission_file_name=milestone.submission_file_name,
        submission_content_preview=milestone.submission_content_preview,
        submission_notes=milestone.submission_notes,
        ai_audit_report=milestone.ai_audit_report,
        buyer_complaint=milestone.buyer_complaint,
        freelancer_response=milestone.freelancer_response,
    )
    milestone.ai_arbitration = arbitration.model_dump()

    db.commit()
    db.refresh(milestone)
    return milestone_to_out(milestone, viewer_is_buyer=(current_user.id == contract.buyer_id))


@router.post("/{milestone_id}/respond-dispute", response_model=MilestoneOut)
async def respond_to_dispute(
    milestone_id: int,
    body: FreelancerResponseRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    milestone = _get_milestone_or_404(db, milestone_id)
    contract = milestone.contract

    if contract.freelancer_id != current_user.id:
        raise HTTPException(403, "Only the freelancer can submit a counter-statement")
    if milestone.status != MilestoneStatus.DISPUTED:
        raise HTTPException(400, "Milestone is not in DISPUTED state")
    if not body.response.strip():
        raise HTTPException(400, "Response text cannot be empty")

    milestone.freelancer_response = body.response.strip()

    arbitration = await arbitrate_milestone_dispute(
        contract_title=contract.title,
        scope_summary=contract.scope_summary,
        milestone_title=milestone.title,
        deliverable_description=milestone.deliverable_description,
        acceptance_criteria=milestone.acceptance_criteria or [],
        amount_inr=milestone.amount_inr,
        submission_url=milestone.submission_url,
        submission_file_name=milestone.submission_file_name,
        submission_content_preview=milestone.submission_content_preview,
        submission_notes=milestone.submission_notes,
        ai_audit_report=milestone.ai_audit_report,
        buyer_complaint=milestone.buyer_complaint or "",
        freelancer_response=milestone.freelancer_response,
    )
    milestone.ai_arbitration = arbitration.model_dump()

    db.commit()
    db.refresh(milestone)
    return milestone_to_out(milestone, viewer_is_buyer=False)
