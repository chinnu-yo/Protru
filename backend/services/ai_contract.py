"""
Protru — AI Contract & Milestone Generation Service (Gemini 2.5 Flash).

Generates dynamic 1-to-4 milestone escrow agreements with accurate
deliverable_type labels (CSV, JSON, PDF, DOCX, TXT, UI_IMAGE, CODE_ZIP, URL, VIDEO)
from plain-text English or Hinglish project briefs.
"""

import asyncio
import json
import logging
import os
import re
from typing import Optional

from dotenv import load_dotenv
from pydantic import BaseModel, Field

_env_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".env"))
if os.path.exists(_env_path):
    load_dotenv(dotenv_path=_env_path, override=True)
else:
    load_dotenv(override=True)

logger = logging.getLogger("protru.ai")


def get_gemini_client():
    """Return an initialized google.genai.Client if GEMINI_API_KEY is configured."""
    if os.path.exists(_env_path):
        load_dotenv(dotenv_path=_env_path, override=True)
    else:
        load_dotenv(override=True)

    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key or api_key.startswith("your_"):
        return None

    try:
        from google import genai
        return genai.Client(api_key=api_key)
    except Exception as exc:
        logger.warning("Could not initialize Gemini client: %s", exc)
        return None


# ---------------------------------------------------------------------------
# Pydantic Schemas — Structured Agreement & Dynamic Milestones (1–4)
# ---------------------------------------------------------------------------
class GeneratedMilestone(BaseModel):
    """Single escrow milestone with objective binary acceptance criteria."""

    title: str = Field(..., description="Milestone title, e.g. 'Milestone 1: Lead Dataset CSV Export'")
    deliverable_type: str = Field(
        ...,
        description=(
            "Accurate format type matching the requested deliverable: "
            "CSV, JSON, PDF, DOCX, TXT, UI_IMAGE, CODE_ZIP, URL, VIDEO, etc."
        ),
    )
    deliverable_description: str = Field(
        ..., description="Specific description of the deliverable artifact"
    )
    acceptance_criteria: list[str] = Field(
        ...,
        description="3 to 4 objective, binary pass/fail criteria verifiable by an AI auditor",
    )
    amount_percent: int = Field(
        ..., description="Percentage of total budget for this milestone (all must sum to 100)"
    )
    amount_inr: int = Field(
        default=0, description="Computed INR amount for this milestone"
    )
    deadline_days: int = Field(
        default=7, description="Number of days from freelancer acceptance to complete this milestone"
    )
    review_window_hours: int = Field(
        default=48, description="Buyer review window before auto-release (default 48)"
    )


class _GeminiContractPayload(BaseModel):
    """Internal schema sent to Gemini response_schema."""

    project_title: str = Field(..., description="Clear, professional project title (max 100 chars)")
    scope_summary: str = Field(
        ..., description="2-3 sentence summary of project scope and expectations"
    )
    revision_limit: int = Field(
        ..., description="Number of included revision rounds (typically 2 or 3)"
    )
    deadline: str = Field(
        ..., description="Human-readable overall deadline"
    )
    amount_inr: int = Field(
        ..., description="Total agreed budget in INR (integer)"
    )
    milestones: list[GeneratedMilestone] = Field(
        ...,
        description=(
            "1 to 4 sequential milestones whose amount_percent values sum to exactly 100. "
            "Use 1 milestone (100%) for single-deliverable tasks."
        ),
    )


class GeneratedContract(BaseModel):
    """Normalized contract output returned to the API and frontend."""

    project_title: str
    title: str
    scope_summary: str
    revision_limit: int = 2
    deliverables: list[str]
    deadline: str
    amount_inr: int
    milestones: list[GeneratedMilestone]


# ---------------------------------------------------------------------------
# System Prompt — Dynamic 1–4 Milestones & Accurate Deliverable Types
# ---------------------------------------------------------------------------
SYSTEM_PROMPT = """\
You are a senior fintech contract architect for Paytm SafePay x ProTru — an AI-Verified Milestone Escrow platform in India.

A client will enter a rough natural-language project brief (in English, Hinglish, or Indian freelance shorthand) and optionally an explicit budget in INR.
Convert this into an unambiguous milestone escrow agreement with:

1. project_title: Concise, professional project title (max 100 chars).
2. scope_summary: Clear 2-3 sentence summary defining boundaries and quality standards.
3. revision_limit: Reasonable integer revision limit (default 2).
4. deadline: Realistic human-readable deadline (if unspecified, use "7 days from acceptance").
5. amount_inr: Total budget in INR (integer). Honor explicit budgets (e.g. "12k", "25,000", "2500 rupees").
6. milestones:
   - DYNAMIC COUNT (1 to 4):
     * Use **1 milestone (amount_percent: 100)** for simple, single-deliverable tasks (e.g. delivering a CSV file/dataset, a logo PNG, a single JSON file, a single PDF report, or a single setup). Do NOT artificially split a single deliverable into 2 milestones!
     * Use **2 to 4 milestones** ONLY when the scope naturally has multiple distinct stages (e.g. Wireframe + Full Build + Handover).
   - For EACH milestone:
     * title: Clear milestone name.
     * deliverable_type: Choose the EXACT accurate type: "CSV", "JSON", "PDF", "DOCX", "TXT", "UI_IMAGE", "CODE_ZIP", "URL", or "VIDEO". NEVER label a CSV task as PDF or a PNG task as PDF!
     * deliverable_description: Concrete explanation of what the freelancer submits.
     * acceptance_criteria: EXACTLY 3 or 4 objective, binary (pass/fail) checks verifiable from the submitted artifact.
     * amount_percent: Integer percentage. The sum of amount_percent across ALL milestones MUST equal exactly 100.
     * deadline_days: Positive integer days for this milestone (e.g. 3, 5, 7).
     * review_window_hours: Always 48.

Return strictly valid JSON matching the schema."""


# ---------------------------------------------------------------------------
# Helpers — Budget, Deadline & Deliverable Type Inference
# ---------------------------------------------------------------------------
def _extract_amount(raw_prompt: str) -> int:
    k_match = re.search(r"(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*k\b", raw_prompt, re.IGNORECASE)
    if k_match:
        return max(500, int(float(k_match.group(1)) * 1000))

    patterns = [
        r"(?:₹|rs\.?|inr|rupees?)\s*([\d,]+)",
        r"([\d,]+)\s*(?:₹|rs\.?|inr|rupees?)",
    ]
    for pattern in patterns:
        match = re.search(pattern, raw_prompt, re.IGNORECASE)
        if match:
            val = int(match.group(1).replace(",", ""))
            if val >= 100:
                return val
    return 10000


def _extract_deadline_days(raw_prompt: str) -> tuple[str, int]:
    duration_pattern = r"(\d+)\s*(days?|weeks?|hours?)"
    match = re.search(duration_pattern, raw_prompt, re.IGNORECASE)
    if match:
        qty = int(match.group(1))
        unit = match.group(2).lower()
        days = qty * 7 if "week" in unit else (1 if "hour" in unit else max(1, qty))
        return f"{qty} {match.group(2)} from acceptance", days

    day_pattern = r"\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b"
    match = re.search(day_pattern, raw_prompt, re.IGNORECASE)
    if match:
        return f"{match.group(1).capitalize()}, 6:00 PM", 5

    return "7 days from acceptance", 7


def _infer_deliverable_type(raw_prompt: str) -> str:
    lower = raw_prompt.lower()
    if re.search(r"\b(csv|spreadsheet|leads? list|dataset|excel)\b", lower):
        return "CSV"
    if re.search(r"\b(json|api schema|payload)\b", lower):
        return "JSON"
    if re.search(r"\b(png|jpg|jpeg|webp|logo|banner|thumbnail|ui image|mockup|poster)\b", lower):
        return "UI_IMAGE"
    if re.search(r"\b(zip|source code|repo archive|codebase)\b", lower):
        return "CODE_ZIP"
    if re.search(r"\b(docx|word doc|article|blog|copywriting|copy)\b", lower):
        return "DOCX"
    if re.search(r"\b(txt|markdown|readme)\b", lower):
        return "TXT"
    if re.search(r"\b(pdf|report|deck|brochure|whitepaper)\b", lower):
        return "PDF"
    if re.search(r"\b(video|reel|shorts|edit)\b", lower):
        return "VIDEO"
    return "URL"


def _normalize_milestones(
    raw_milestones: list[GeneratedMilestone], total_amount: int
) -> list[GeneratedMilestone]:
    """Ensure milestone percentages sum to 100 and INR amounts sum exactly to total_amount."""
    if not raw_milestones:
        raw_milestones = [
            GeneratedMilestone(
                title="Milestone 1: Final Deliverable",
                deliverable_type="URL",
                deliverable_description="Submit the completed project deliverable matching the brief.",
                acceptance_criteria=[
                    "Covers all core requirements stated in the project scope",
                    "Contains zero placeholder or dummy data",
                    "Ready for immediate client review and use",
                ],
                amount_percent=100,
                amount_inr=total_amount,
                deadline_days=7,
                review_window_hours=48,
            )
        ]

    # Clamp percentages to positive ints and normalize sum to 100
    pcts = [max(1, int(m.amount_percent or 0)) for m in raw_milestones]
    pct_sum = sum(pcts)
    if pct_sum != 100:
        scaled = [max(1, round(p * 100 / pct_sum)) for p in pcts]
        diff = 100 - sum(scaled)
        scaled[-1] = max(1, scaled[-1] + diff)
        pcts = scaled

    # Compute exact integer INR tranches whose sum == total_amount
    inr_amounts: list[int] = []
    running = 0
    for idx, pct in enumerate(pcts):
        if idx == len(pcts) - 1:
            inr_amounts.append(max(1, total_amount - running))
        else:
            tranche = round(total_amount * pct / 100)
            inr_amounts.append(max(1, tranche))
            running += inr_amounts[-1]

    normalized: list[GeneratedMilestone] = []
    for idx, m in enumerate(raw_milestones):
        criteria = [c.strip() for c in (m.acceptance_criteria or []) if c and c.strip()]
        if len(criteria) < 3:
            defaults = [
                "Matches the deliverable description and scope requirements",
                "Free of placeholder text, broken links, or incomplete sections",
                "Formatted cleanly for immediate client review",
            ]
            for d in defaults:
                if len(criteria) >= 3:
                    break
                if d not in criteria:
                    criteria.append(d)

        # Preserve exact deliverable_type without coercing to PDF
        dtype = (m.deliverable_type or "URL").strip()

        normalized.append(
            GeneratedMilestone(
                title=m.title.strip() or f"Milestone {idx + 1}",
                deliverable_type=dtype,
                deliverable_description=(m.deliverable_description or m.title).strip(),
                acceptance_criteria=criteria[:4],
                amount_percent=pcts[idx],
                amount_inr=inr_amounts[idx],
                deadline_days=max(1, int(getattr(m, "deadline_days", 7) or 7)),
                review_window_hours=m.review_window_hours or 48,
            )
        )

    return normalized


def _finalize_contract(
    payload: _GeminiContractPayload, explicit_budget: Optional[int] = None
) -> GeneratedContract:
    total = int(explicit_budget) if explicit_budget and explicit_budget > 0 else int(payload.amount_inr or 0)
    if total <= 0:
        total = 10000

    milestones = _normalize_milestones(payload.milestones, total)
    deliverable_summaries = [
        f"{m.title} [{m.deliverable_type}] ({m.amount_percent}% · ₹{m.amount_inr:,})"
        for m in milestones
    ]
    clean_title = payload.project_title.strip()[:120] or "Scoped Escrow Project"

    return GeneratedContract(
        project_title=clean_title,
        title=clean_title,
        scope_summary=payload.scope_summary.strip(),
        revision_limit=max(1, min(5, int(payload.revision_limit or 2))),
        deliverables=deliverable_summaries,
        deadline=payload.deadline.strip() or "7 days from acceptance",
        amount_inr=total,
        milestones=milestones,
    )


# ---------------------------------------------------------------------------
# Structured Fallback Generator (supports single & multi-milestone briefs)
# ---------------------------------------------------------------------------
def generate_fallback_contract(
    raw_prompt: str, budget_inr: Optional[int] = None
) -> GeneratedContract:
    total = int(budget_inr) if budget_inr and budget_inr > 0 else _extract_amount(raw_prompt)
    deadline_str, days = _extract_deadline_days(raw_prompt)
    clean_prompt = raw_prompt.strip()
    short_title = (
        clean_prompt[:64].rstrip("., ") + ("..." if len(clean_prompt) > 64 else "")
    ).capitalize() or "Custom Freelance Escrow Agreement"

    inferred_type = _infer_deliverable_type(clean_prompt)
    is_multi_stage = bool(
        re.search(
            r"\b(and|plus|website|app|full[\s-]?stack|branding kit|landing page|phase|stage|milestones?)\b",
            clean_prompt,
            re.IGNORECASE,
        )
    ) and inferred_type not in {"CSV", "JSON", "TXT"}

    if not is_multi_stage:
        milestones = [
            GeneratedMilestone(
                title=f"Milestone 1: {short_title[:50]}",
                deliverable_type=inferred_type,
                deliverable_description=f"Deliver {inferred_type} artifact fulfilling: {clean_prompt[:200]}",
                acceptance_criteria=[
                    f"Delivered as a valid {inferred_type} matching the client brief",
                    "Contains complete, accurate data/content with zero dummy placeholders",
                    "Verified ready for immediate production or business use",
                ],
                amount_percent=100,
                amount_inr=total,
                deadline_days=days,
                review_window_hours=48,
            )
        ]
    else:
        milestones = [
            GeneratedMilestone(
                title="Milestone 1: Architecture, Draft & Core Copy",
                deliverable_type="DOCX",
                deliverable_description="Structured first-pass architecture, copy, or wireframe specification.",
                acceptance_criteria=[
                    "Explicitly addresses all requirements in the client brief",
                    "Contains structured sections with zero placeholder text",
                    "Defines visual hierarchy or implementation plan clearly",
                ],
                amount_percent=35,
                amount_inr=0,
                deadline_days=max(2, days // 2),
                review_window_hours=48,
            ),
            GeneratedMilestone(
                title="Milestone 2: Core Build & Final Delivery",
                deliverable_type=inferred_type,
                deliverable_description=f"Final production deliverable ({inferred_type}) meeting all specs.",
                acceptance_criteria=[
                    "All functional requirements from the brief are demonstrable",
                    "Clean formatting and zero critical errors verified",
                    "Final production artifact submitted for review",
                ],
                amount_percent=65,
                amount_inr=0,
                deadline_days=days,
                review_window_hours=48,
            ),
        ]

    payload = _GeminiContractPayload(
        project_title=short_title,
        scope_summary=(
            f"Execute the requested deliverable: {clean_prompt[:220]}. "
            "Requires strict Gemini AI verification (>=80/100) prior to 48-hour client review."
        ),
        revision_limit=2,
        deadline=deadline_str,
        amount_inr=total,
        milestones=milestones,
    )
    return _finalize_contract(payload, explicit_budget=total)


# ---------------------------------------------------------------------------
# Primary AI Generation Function
# ---------------------------------------------------------------------------
async def generate_contract_from_prompt(
    raw_prompt: str, budget_inr: Optional[int] = None
) -> GeneratedContract:
    """
    Call Gemini 2.5 Flash to convert a plain-text (English/Hinglish) brief
    into a structured 1-to-4 milestone escrow agreement.
    """
    client = get_gemini_client()
    if not client:
        logger.warning("GEMINI_API_KEY missing/placeholder — using structured fallback.")
        return generate_fallback_contract(raw_prompt, budget_inr=budget_inr)

    budget_hint = (
        f"\nExplicit Total Budget Provided by Client: ₹{int(budget_inr)} INR. Use this exact amount_inr."
        if budget_inr and budget_inr > 0
        else ""
    )

    try:
        from google import genai
        from google.genai.errors import ServerError

        response = None
        for attempt in range(3):
            try:
                response = client.models.generate_content(
                    model="gemini-2.5-flash",
                    contents=(
                        f"Generate a Paytm SafePay x ProTru milestone escrow contract from this project brief:\n\n"
                        f"Brief: {raw_prompt}{budget_hint}"
                    ),
                    config=genai.types.GenerateContentConfig(
                        system_instruction=SYSTEM_PROMPT,
                        response_mime_type="application/json",
                        response_schema=_GeminiContractPayload,
                        temperature=0.25,
                    ),
                )
                break
            except ServerError as srv_exc:
                if attempt < 2:
                    await asyncio.sleep(1.5)
                    continue
                raise srv_exc

        raw_text = response.text if response else None
        if not raw_text:
            logger.warning("Gemini returned empty response — using fallback.")
            return generate_fallback_contract(raw_prompt, budget_inr=budget_inr)

        parsed = json.loads(raw_text)
        payload = _GeminiContractPayload.model_validate(parsed)

        if payload.amount_inr <= 0 and not budget_inr:
            payload.amount_inr = _extract_amount(raw_prompt)

        contract = _finalize_contract(payload, explicit_budget=budget_inr)
        logger.info(
            "Generated structured milestone contract '%s' (%d milestones, types=%s, ₹%d).",
            contract.project_title,
            len(contract.milestones),
            [m.deliverable_type for m in contract.milestones],
            contract.amount_inr,
        )
        return contract

    except Exception as exc:
        logger.warning(
            "Gemini contract generation failed (%s: %s) — using structured fallback.",
            type(exc).__name__,
            exc,
        )
        return generate_fallback_contract(raw_prompt, budget_inr=budget_inr)
