"""Player accounts: password hashing, login tokens and the "current player" dependency.

Only the Python standard library is used:
- Passwords are stored as salted PBKDF2-SHA256 hashes, never in plain text.
- A login returns a random token. The database stores only its SHA-256 hash,
  so a leaked database file does not contain usable tokens.
"""

import hashlib
import hmac
import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import LoginSession, Player

PBKDF2_ITERATIONS = 600_000
SESSION_LIFETIME = timedelta(days=30)

_bearer = HTTPBearer(auto_error=False)


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, PBKDF2_ITERATIONS)
    return f"pbkdf2_sha256${PBKDF2_ITERATIONS}${salt.hex()}${digest.hex()}"


def verify_password(password: str, stored: str) -> bool:
    try:
        algorithm, iterations, salt_hex, digest_hex = stored.split("$")
    except ValueError:
        return False
    if algorithm != "pbkdf2_sha256":
        return False
    digest = hashlib.pbkdf2_hmac(
        "sha256", password.encode(), bytes.fromhex(salt_hex), int(iterations)
    )
    return hmac.compare_digest(digest.hex(), digest_hex)


def _hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def _as_utc(value: datetime) -> datetime:
    # SQLite drops the timezone; all values are stored as UTC.
    return value if value.tzinfo else value.replace(tzinfo=timezone.utc)


def create_session(db: Session, player: Player) -> str:
    """Log the player in and return the new token (shown to the client once)."""
    token = secrets.token_urlsafe(32)
    db.add(
        LoginSession(
            token_hash=_hash_token(token),
            player_id=player.id,
            expires_at=datetime.now(timezone.utc) + SESSION_LIFETIME,
        )
    )
    db.commit()
    return token


def delete_session(db: Session, token: str) -> None:
    session = db.get(LoginSession, _hash_token(token))
    if session is not None:
        db.delete(session)
        db.commit()


def _player_for_token(db: Session, token: str) -> Optional[Player]:
    session = db.get(LoginSession, _hash_token(token))
    if session is None:
        return None
    if _as_utc(session.expires_at) <= datetime.now(timezone.utc):
        db.delete(session)
        db.commit()
        return None
    return session.player


def get_optional_player(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(_bearer),
    db: Session = Depends(get_db),
) -> Optional[Player]:
    """The logged-in player, or None when no token is sent. A wrong token is an error (401)."""
    if credentials is None:
        return None
    player = _player_for_token(db, credentials.credentials)
    if player is None:
        raise HTTPException(
            status_code=401,
            detail="Login expired or invalid. Please log in again.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return player


def get_current_player(player: Optional[Player] = Depends(get_optional_player)) -> Player:
    """Like get_optional_player, but login is required."""
    if player is None:
        raise HTTPException(
            status_code=401,
            detail="Please log in first.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return player


def bearer_token(credentials: Optional[HTTPAuthorizationCredentials] = Depends(_bearer)) -> str:
    if credentials is None:
        raise HTTPException(status_code=401, detail="Please log in first.")
    return credentials.credentials
