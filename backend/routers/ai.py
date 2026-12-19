"""
Protru — AI Router.

Exposes POST /api/ai/generate-contract.
"""

import logging
import os
from typing import Optional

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


class ContractPromptRequest(BaseModel):
    """Body for POST /api/ai/generate-contract."""

    raw_prompt: str = Field(
        ...,
        min_length=5,
        max_length=3000,
        description="Plain-text English or Hinglish project brief from the buyer",
    )
    budget_inr: Optional[int] = Field(
        default=None,
        ge=100,
        description="Optional explicit total budget in INR",
    )


@router.post(
    "/generate-contract",
    response_model=GeneratedContract,
    summary="AI Agreement & Milestone Generator",
    description=(
        "Converts a rough English/Hinglish project brief and optional INR budget "
        "into a structured multi-milestone escrow agreement with binary acceptance criteria."
    ),
)
async def generate_contract(body: ContractPromptRequest) -> GeneratedContract:
    try:
        return await generate_contract_from_prompt(
            body.raw_prompt, budget_inr=body.budget_inr
        )
    except Exception as exc:
        logger.exception("Unexpected error in generate_contract endpoint")
        raise HTTPException(
            status_code=500,
            detail=f"Contract generation failed: {str(exc)}",
        ) from exc
