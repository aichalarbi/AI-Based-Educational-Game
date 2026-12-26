import logging
from datetime import timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import Attempt, Challenge, Player
from ..schemas import AttemptIn, AttemptOut, AttemptResultOut
from ..services.auth import get_optional_player
from ..services.evaluation import InvalidOption, InvalidRubric, evaluate_answer
from ..services.progression import player_progress
from .players import level_out

router = APIRouter(prefix="/attempts", tags=["attempts"])
logger = logging.getLogger(__name__)


def to_attempt_out(attempt: Attempt) -> AttemptOut:
    messages = attempt.challenge.feedback_messages or {}
    created_at = attempt.created_at
    if created_at.tzinfo is None:  # SQLite drops the timezone; values are stored as UTC
        created_at = created_at.replace(tzinfo=timezone.utc)
    return AttemptOut(
        id=attempt.id,
        challenge_id=attempt.challenge_id,
        player_id=attempt.player_id,
        selected_option_id=attempt.selected_option_id,
        is_correct=attempt.is_correct,
        feedback_code=attempt.feedback_code,
        feedback_message=messages.get(attempt.feedback_code, ""),
        next_action=attempt.next_action,
        created_at=created_at,
    )


def resolve_player_id(db: Session, player: Optional[Player], requested: Optional[str]) -> Optional[str]:
    """Which player an attempt belongs to.

    - Logged in (token sent): always the logged-in player.
    - Not logged in: the free-text playerId from the body (old behaviour, for guests),
      but never the id of a registered account - that needs the account's login.
    """
    if player is not None:
        if requested is not None and requested != player.id:
            raise HTTPException(status_code=403, detail="playerId does not match the logged-in player")
        return player.id
    if requested is not None and db.get(Player, requested) is not None:
        raise HTTPException(status_code=401, detail="Please log in to play as this player.")
    return requested


@router.post("", response_model=AttemptResultOut, status_code=201)
def create_attempt(
    body: AttemptIn,
    db: Session = Depends(get_db),
    player: Optional[Player] = Depends(get_optional_player),
) -> AttemptResultOut:
    player_id = resolve_player_id(db, player, body.player_id)
    challenge = db.get(Challenge, body.challenge_id)
    if challenge is None:
        raise HTTPException(status_code=404, detail=f"Challenge '{body.challenge_id}' not found")

    try:
        result = evaluate_answer(body.selected_option_id, challenge.rubric)
    except InvalidOption:
        raise HTTPException(
            status_code=422,
            detail=f"Option '{body.selected_option_id}' is not available for this challenge",
        )
    except InvalidRubric:
        logger.exception("Broken rubric for challenge %s", challenge.id)
        raise HTTPException(status_code=500, detail="Challenge content is misconfigured")

    attempt = Attempt(
        challenge=challenge,
        player_id=player_id,
        selected_option_id=body.selected_option_id,
        is_correct=result["is_correct"],
        feedback_code=result["feedback_code"],
        next_action=result["next_action"],
    )
    xp_before = player_progress(db, player.id).xp if player is not None else 0
    db.add(attempt)
    db.commit()

    base = to_attempt_out(attempt).model_dump()
    if player is None:  # guests get feedback, but no XP
        return AttemptResultOut(**base, xp_earned=0, level_up=False, stats=None)
    stats = level_out(player_progress(db, player.id).xp)
    return AttemptResultOut(
        **base,
        xp_earned=stats.xp - xp_before,
        level_up=stats.level > level_out(xp_before).level,
        stats=stats,
    )
