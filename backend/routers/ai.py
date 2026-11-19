"""
Protru — AI Router.

Exposes POST /generate-contract.
Mounted by main.py at prefix "/api/ai".
"""

import logging
import os

from dotenv import load_dotenv

_env_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".env"))
if os.path.exists(_env_path):
    load_dotenv(dotenv_path=_env_path, override=True)
else:
    load_dotenv(override=True)

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from services.ai_contract import GeneratedContract, generate_contract_from_prompt

logger = logging.getLogger("protru.ai.router")

router = APIRouter()


# ---------------------------------------------------------------------------
# Request schema
# ---------------------------------------------------------------------------
class ContractPromptRequest(BaseModel):
    """Body for POST /api/ai/generate-contract."""

    raw_prompt: str = Field(
        ...,
        min_length=10,
        max_length=2000,
        description="Plain-text project description from the buyer",
        examples=[
            "Need a 60s promo video edited with captions by Friday for 2500 rupees"
        ],
    )


# ---------------------------------------------------------------------------
# POST /generate-contract
# ---------------------------------------------------------------------------
@router.post(
    "/generate-contract",
    response_model=GeneratedContract,
    summary="AI Contract Generator",
    description=(
        "Accepts a raw project description and returns a structured contract "
        "with title, scope_summary, deliverables, deadline, and amount_inr. "
        "Uses Gemini AI when available; falls back to deterministic parsing."
    ),
)
async def generate_contract(body: ContractPromptRequest) -> GeneratedContract:
    """
    Convert a buyer's raw project description into a professional
    escrow contract using Gemini AI with structured output.
    """
    try:
        contract = await generate_contract_from_prompt(body.raw_prompt)
        return contract

    except Exception as exc:
        logger.exception("Unexpected error in generate_contract endpoint")
        raise HTTPException(
            status_code=500,
            detail=f"Contract generation failed: {str(exc)}",
        ) from exc
