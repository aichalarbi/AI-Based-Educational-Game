import secrets

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import Player
from ..schemas import AuthOut, Credentials, PlayerOut
from ..services.auth import (
    bearer_token,
    create_session,
    delete_session,
    get_current_player,
    hash_password,
    verify_password,
)

router = APIRouter(prefix="/auth", tags=["auth"])

_LOGIN_FAILED = "Wrong username or password."


def _auth_out(player: Player, token: str) -> AuthOut:
    return AuthOut(token=token, player=PlayerOut.model_validate(player))


@router.post("/register", response_model=AuthOut, status_code=201)
def register(body: Credentials, db: Session = Depends(get_db)) -> AuthOut:
    """Create an account and log in right away."""
    key = body.username.lower()
    if db.scalar(select(Player).where(Player.username_key == key)) is not None:
        raise HTTPException(status_code=409, detail="This username is already taken.")
    player = Player(
        id=secrets.token_hex(16),
        username=body.username,
        username_key=key,
        password_hash=hash_password(body.password),
    )
    db.add(player)
    try:
        db.commit()
    except IntegrityError:  # two registrations with the same name at the same moment
        db.rollback()
        raise HTTPException(status_code=409, detail="This username is already taken.")
    return _auth_out(player, create_session(db, player))


@router.post("/login", response_model=AuthOut)
def login(body: Credentials, db: Session = Depends(get_db)) -> AuthOut:
    player = db.scalar(select(Player).where(Player.username_key == body.username.lower()))
    # Same message for "unknown user" and "wrong password", so nobody can test usernames.
    if player is None or not verify_password(body.password, player.password_hash):
        raise HTTPException(status_code=401, detail=_LOGIN_FAILED)
    return _auth_out(player, create_session(db, player))


@router.post("/logout", status_code=204)
def logout(token: str = Depends(bearer_token), db: Session = Depends(get_db)) -> Response:
    delete_session(db, token)
    return Response(status_code=204)


@router.get("/me", response_model=PlayerOut)
def me(player: Player = Depends(get_current_player)) -> Player:
    return player
