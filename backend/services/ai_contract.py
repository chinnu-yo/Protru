"""
Protru — AI Contract Generation Service (Gemini 2.5 Flash).

Uses the official google-genai SDK with Pydantic response_schema
to guarantee structured JSON output from Gemini.  Includes graceful
fallback when GEMINI_API_KEY is missing or the API is rate-limited.
"""

import json
import logging
import os
import re
from typing import Optional

from dotenv import load_dotenv

_env_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".env"))
if os.path.exists(_env_path):
    load_dotenv(dotenv_path=_env_path, override=True)
else:
    load_dotenv(override=True)

from pydantic import BaseModel, Field

logger = logging.getLogger("protru.ai")


# ---------------------------------------------------------------------------
# Pydantic schema — the contract structure Gemini must return
# ---------------------------------------------------------------------------
class GeneratedContract(BaseModel):
    """Structured contract output returned by the AI engine."""

    title: str = Field(..., description="Short professional title for the project")
    scope_summary: str = Field(
        ..., description="1-3 sentence summary of the project scope"
    )
    deliverables: list[str] = Field(
        ..., description="Concrete list of deliverable items"
    )
    deadline: str = Field(
        ..., description="Human-readable deadline extracted from the prompt"
    )
    amount_inr: int = Field(
        ..., description="Total agreed amount in Indian Rupees (integer)"
    )


# ---------------------------------------------------------------------------
# System prompt — instructs Gemini on how to behave
# ---------------------------------------------------------------------------
SYSTEM_PROMPT = """\
You are a professional freelance contract drafting assistant for the Protru \
escrow platform. A buyer will describe a project in informal, plain-text \
language. Your job is to convert that into a clean, professional contract \
with exactly the following fields:

• title          — A concise, professional project title (max 100 chars).
• scope_summary  — 1-3 sentence scope description covering what will be done.
• deliverables   — A JSON list of 2-5 concrete deliverable strings.
• deadline       — A human-readable deadline (e.g. "Friday, 6:00 PM" or \
"7 days from acceptance"). If no deadline is mentioned, default to \
"7 business days from acceptance".
• amount_inr     — The agreed amount in INR as an integer. If no amount is \
mentioned, estimate a fair market rate and note it.

Always return valid JSON matching the schema provided. Never add extra keys. \
Be concise and professional."""


# ---------------------------------------------------------------------------
# Fallback generator — produces a reasonable contract when AI is unavailable
# ---------------------------------------------------------------------------
def _extract_amount(raw_prompt: str) -> int:
    """Try to pull a rupee amount from the user's raw text."""
    # Patterns: "2500 rupees", "₹2500", "Rs 2500", "INR 2500", "2500 rs"
    patterns = [
        r"(?:₹|rs\.?|inr|rupees?)\s*([\d,]+)",
        r"([\d,]+)\s*(?:₹|rs\.?|inr|rupees?)",
    ]
    for pattern in patterns:
        match = re.search(pattern, raw_prompt, re.IGNORECASE)
        if match:
            return int(match.group(1).replace(",", ""))
    return 5000  # Sensible default


def _extract_deadline(raw_prompt: str) -> str:
    """Try to pull a deadline from the user's raw text."""
    day_pattern = r"\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b"
    match = re.search(day_pattern, raw_prompt, re.IGNORECASE)
    if match:
        return f"{match.group(1).capitalize()}, 6:00 PM"

    duration_pattern = r"(\d+)\s*(days?|weeks?|hours?)"
    match = re.search(duration_pattern, raw_prompt, re.IGNORECASE)
    if match:
        return f"{match.group(1)} {match.group(2)} from acceptance"

    return "7 business days from acceptance"


def generate_fallback_contract(raw_prompt: str) -> GeneratedContract:
    """
    Deterministic fallback when Gemini is unavailable.
    Extracts what it can from the raw prompt, fills sensible defaults.
    """
    amount = _extract_amount(raw_prompt)
    deadline = _extract_deadline(raw_prompt)

    # Build a simple title from the first ~60 chars
    title_text = raw_prompt.strip()[:60].rstrip(".")
    title = title_text.capitalize() if title_text else "Freelance Project"

    return GeneratedContract(
        title=title,
        scope_summary=f"Complete the following project as described: {raw_prompt.strip()[:200]}",
        deliverables=[
            "Final deliverable as described in scope",
            "Up to 2 rounds of revisions",
            "Source files where applicable",
        ],
        deadline=deadline,
        amount_inr=amount,
    )


# ---------------------------------------------------------------------------
# Primary AI generation function
# ---------------------------------------------------------------------------
async def generate_contract_from_prompt(
    raw_prompt: str,
) -> GeneratedContract:
    """
    Call Gemini to convert a raw user prompt into a structured contract.

    Falls back to deterministic extraction if:
    - GEMINI_API_KEY is not set
    - The API call fails (rate limit, network, etc.)

    Returns a validated GeneratedContract in all cases.
    """
    if os.path.exists(_env_path):
        load_dotenv(dotenv_path=_env_path, override=True)
    else:
        load_dotenv(override=True)
    api_key = os.getenv("GEMINI_API_KEY", "").strip()

    # ── Guard: no key or placeholder key ──────────────────────────────────
    if not api_key or api_key.startswith("your_"):
        logger.warning(
            "GEMINI_API_KEY is missing or is a placeholder — "
            "using fallback contract generator."
        )
        return generate_fallback_contract(raw_prompt)

    # ── Attempt Gemini call ───────────────────────────────────────────────
    try:
        from google import genai

        client = genai.Client(api_key=api_key)

        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=f"Convert this project description into a professional "
            f"escrow contract:\n\n{raw_prompt}",
            config=genai.types.GenerateContentConfig(
                system_instruction=SYSTEM_PROMPT,
                response_mime_type="application/json",
                response_schema=GeneratedContract,
                temperature=0.4,
            ),
        )

        # Parse and validate via Pydantic
        raw_text = response.text
        if not raw_text:
            logger.warning("Gemini returned empty response — using fallback.")
            return generate_fallback_contract(raw_prompt)

        parsed = json.loads(raw_text)
        contract = GeneratedContract.model_validate(parsed)

        # Sanity: amount_inr must be positive
        if contract.amount_inr <= 0:
            contract.amount_inr = _extract_amount(raw_prompt)

        logger.info("Contract generated successfully via Gemini.")
        return contract

    except ImportError:
        logger.error(
            "google-genai SDK not installed. "
            "Run: pip install google-genai"
        )
        return generate_fallback_contract(raw_prompt)

    except json.JSONDecodeError as exc:
        logger.warning("Gemini response was not valid JSON: %s", exc)
        return generate_fallback_contract(raw_prompt)

    except Exception as exc:
        # Catch-all: rate limits, network errors, auth failures, etc.
        logger.warning(
            "Gemini API call failed (%s: %s) — using fallback.",
            type(exc).__name__,
            exc,
        )
        return generate_fallback_contract(raw_prompt)
