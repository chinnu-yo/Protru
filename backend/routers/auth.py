"""
Protru — Auth router: register, login, /users/me, /users/search.
"""

from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Header, Query, status
from pydantic import BaseModel, EmailStr
from sqlalchemy.orm import Session
from jose import JWTError, jwt
import bcrypt
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

from database import get_db
from models import User

# ---------------------------------------------------------------------------
# Config
# ---------------------------------------------------------------------------
JWT_SECRET_KEY = "protru-dev-secret-key-change-in-production"
JWT_ALGORITHM = "HS256"
JWT_EXPIRE_HOURS = 48

security = HTTPBearer(auto_error=False)

router = APIRouter(prefix="/api/auth", tags=["Auth"])
users_router = APIRouter(prefix="/api/users", tags=["Users"])


# ---------------------------------------------------------------------------
# Schemas
# ---------------------------------------------------------------------------
class RegisterRequest(BaseModel):
    username: str
    email: EmailStr
    password: str


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: int
    username: str
    email: str
    role: str = "user"
    available_balance: float
    escrow_locked: float
    total_earned: float

    class Config:
        from_attributes = True


class AuthResponse(BaseModel):
    token: str
    user: UserOut


class UserSearchResponse(BaseModel):
    exists: bool
    id: Optional[int] = None
    username: Optional[str] = None


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
def _hash_password(password: str) -> str:
    pwd_bytes = password.encode("utf-8")[:72]
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(pwd_bytes, salt).decode("utf-8")


def _verify_password(plain: str, hashed: str) -> bool:
    try:
        plain_bytes = plain.encode("utf-8")[:72]
        hashed_bytes = hashed.encode("utf-8")
        return bcrypt.checkpw(plain_bytes, hashed_bytes)
    except Exception:
        return False


def _create_token(user_id: int, role: str = "user") -> str:
    expire = datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRE_HOURS)
    payload = {"sub": str(user_id), "role": role, "exp": expire}
    return jwt.encode(payload, JWT_SECRET_KEY, algorithm=JWT_ALGORITHM)


def get_current_user(
    creds: Optional[HTTPAuthorizationCredentials] = Depends(security),
    x_user_id: Optional[str] = Header(None, alias="X-User-Id"),
    token: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
) -> User:
    """
    Resolve the current user from:
      - Authorization: Bearer <jwt>
      - ?token=<jwt> query param (for protected image/download URLs)
      - X-User-Id header fallback (rapid local testing)
    """
    raw_jwt = (creds.credentials if creds and creds.credentials else None) or token
    if raw_jwt:
        try:
            payload = jwt.decode(
                raw_jwt, JWT_SECRET_KEY, algorithms=[JWT_ALGORITHM]
            )
            user_id = int(payload.get("sub", 0))
            user = db.query(User).filter(User.id == user_id).first()
            if user:
                return user
        except (JWTError, ValueError):
            pass

    # 2. Attempt X-User-Id fallback
    if x_user_id:
        try:
            uid = int(x_user_id)
            user = db.query(User).filter(User.id == uid).first()
            if user:
                return user
        except ValueError:
            pass

    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or missing authentication token",
    )


def require_admin(current_user: User = Depends(get_current_user)) -> User:
    """Enforce role == 'admin' for Dispute Desk endpoints."""
    if getattr(current_user, "role", "user") != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="403 Forbidden — Admin Dispute Desk privileges required.",
        )
    return current_user


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------
@router.post("/register", response_model=AuthResponse)
def register(body: RegisterRequest, db: Session = Depends(get_db)):
    """Create a new user account."""
    if db.query(User).filter(User.email == body.email).first():
        raise HTTPException(400, "Email already registered")
    if db.query(User).filter(User.username == body.username).first():
        raise HTTPException(400, "Username already taken")

    user = User(
        username=body.username,
        email=body.email,
        hashed_password=_hash_password(body.password),
        role="user",
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    return AuthResponse(
        token=_create_token(user.id, user.role), user=UserOut.model_validate(user)
    )


@router.post("/login", response_model=AuthResponse)
def login(body: LoginRequest, db: Session = Depends(get_db)):
    """Login with email + password."""
    user = db.query(User).filter(User.email == body.email).first()
    if not user or not _verify_password(body.password, user.hashed_password):
        raise HTTPException(401, "Invalid email or password")

    return AuthResponse(
        token=_create_token(user.id, user.role), user=UserOut.model_validate(user)
    )


@users_router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    """Return the authenticated user's profile + balances."""
    return UserOut.model_validate(current_user)


@users_router.get("/search", response_model=UserSearchResponse)
def search_user(username: str, db: Session = Depends(get_db)):
    """Check if a username exists (used by contract creation flow)."""
    user = db.query(User).filter(User.username == username).first()
    if user:
        return UserSearchResponse(exists=True, id=user.id, username=user.username)
    return UserSearchResponse(exists=False)
