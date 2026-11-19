"""
Protru — Wallet router: Razorpay order creation, payment verification, demo top-up.
"""

import os
import hmac
import hashlib

from dotenv import load_dotenv

# Load from default cwd or backend/.env
_env_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".env"))
if os.path.exists(_env_path):
    load_dotenv(dotenv_path=_env_path, override=True)
else:
    load_dotenv(override=True)

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from database import get_db
from models import User, Transaction
from routers.auth import get_current_user

try:
    import razorpay

    _rzp_available = True
except Exception as _e:
    import logging
    logging.getLogger("protru.wallet").warning(f"Failed to import razorpay: {_e}")
    _rzp_available = False


def _get_razorpay_client(key_id: str, key_secret: str):
    import logging
    logger = logging.getLogger("protru.wallet")
    logger.info(f"_get_razorpay_client: rzp_available={_rzp_available}, key_id={bool(key_id)}, key_secret={bool(key_secret)}")
    if not _rzp_available or not key_id or not key_secret:
        return None
    try:
        return razorpay.Client(auth=(key_id, key_secret))
    except Exception as e:
        logger.error(f"Error initializing razorpay.Client: {e}")
        return None


router = APIRouter(prefix="/api/wallet", tags=["Wallet"])


# ---------------------------------------------------------------------------
# Schemas
# ---------------------------------------------------------------------------
class CreateOrderRequest(BaseModel):
    amount_inr: float


class CreateOrderResponse(BaseModel):
    order_id: str
    amount: int  # paise
    currency: str
    key_id: str


class VerifyPaymentRequest(BaseModel):
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str
    amount_inr: float


class VerifyPaymentResponse(BaseModel):
    status: str
    new_balance: float


class DemoTopupRequest(BaseModel):
    amount_inr: float


class DemoTopupResponse(BaseModel):
    status: str
    new_balance: float


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------
@router.post("/create-order", response_model=CreateOrderResponse)
def create_order(
    body: CreateOrderRequest,
    current_user: User = Depends(get_current_user),
):
    """Create a Razorpay order for wallet top-up."""
    if body.amount_inr <= 0:
        raise HTTPException(400, "Amount must be positive")

    if os.path.exists(_env_path):
        load_dotenv(dotenv_path=_env_path, override=True)
    else:
        load_dotenv(override=True)
    key_id = os.getenv("RAZORPAY_KEY_ID", "").strip()
    key_secret = os.getenv("RAZORPAY_KEY_SECRET", "").strip()

    if not key_id or not key_secret or key_id.startswith("rzp_test_your"):
        raise HTTPException(
            503,
            "Razorpay not configured. Use /api/wallet/demo-topup as fallback.",
        )

    client = _get_razorpay_client(key_id, key_secret)
    if not client:
        raise HTTPException(
            503,
            "Razorpay SDK not available. Use /api/wallet/demo-topup as fallback.",
        )

    amount_paise = int(body.amount_inr * 100)
    order = client.order.create(
        data={
            "amount": amount_paise,
            "currency": "INR",
            "receipt": f"protru_user_{current_user.id}",
        }
    )

    return CreateOrderResponse(
        order_id=order["id"],
        amount=amount_paise,
        currency="INR",
        key_id=key_id,
    )


@router.post("/verify-payment", response_model=VerifyPaymentResponse)
def verify_payment(
    body: VerifyPaymentRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Verify Razorpay payment signature and credit the wallet."""
    if os.path.exists(_env_path):
        load_dotenv(dotenv_path=_env_path, override=True)
    else:
        load_dotenv(override=True)
    key_secret = os.getenv("RAZORPAY_KEY_SECRET", "").strip()
    if not key_secret:
        raise HTTPException(500, "Razorpay secret key not configured on server")

    # Verify signature using HMAC-SHA256
    message = f"{body.razorpay_order_id}|{body.razorpay_payment_id}"
    expected_signature = hmac.new(
        key_secret.encode(),
        message.encode(),
        hashlib.sha256,
    ).hexdigest()

    if not hmac.compare_digest(expected_signature, body.razorpay_signature):
        raise HTTPException(400, "Payment verification failed — invalid signature")

    # Credit user wallet
    current_user.available_balance += body.amount_inr

    # Record transaction
    txn = Transaction(
        user_id=current_user.id,
        type="topup",
        amount=body.amount_inr,
        razorpay_order_id=body.razorpay_order_id,
        razorpay_payment_id=body.razorpay_payment_id,
    )
    db.add(txn)
    db.commit()
    db.refresh(current_user)

    return VerifyPaymentResponse(
        status="verified", new_balance=current_user.available_balance
    )


@router.post("/demo-topup", response_model=DemoTopupResponse)
def demo_topup(
    body: DemoTopupRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Fallback: instantly credit wallet without Razorpay (for live demo)."""
    if body.amount_inr <= 0:
        raise HTTPException(400, "Amount must be positive")

    current_user.available_balance += body.amount_inr

    txn = Transaction(
        user_id=current_user.id,
        type="demo_topup",
        amount=body.amount_inr,
    )
    db.add(txn)
    db.commit()
    db.refresh(current_user)

    return DemoTopupResponse(
        status="credited", new_balance=current_user.available_balance
    )
