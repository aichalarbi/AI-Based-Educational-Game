from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import Attempt, Challenge, Mission, Player
from ..schemas import AttemptOut, MissionOut, MissionSummary
from ..services.auth import get_optional_player
from .attempts import resolve_player_id, to_attempt_out

router = APIRouter(prefix="/missions", tags=["missions"])


def _get_mission_or_404(db: Session, mission_id: str) -> Mission:
    mission = db.get(Mission, mission_id)
    if mission is None:
        raise HTTPException(status_code=404, detail=f"Mission '{mission_id}' not found")
    return mission


@router.get("", response_model=List[MissionSummary])
def list_missions(db: Session = Depends(get_db)) -> List[MissionSummary]:
    """All missions (islands), without their challenges."""
    return [
        MissionSummary(
            id=mission.id,
            title=mission.title,
            description=mission.description,
            challenge_count=len(mission.challenges),
        )
        for mission in db.scalars(select(Mission).order_by(Mission.id))
    ]


@router.get("/{mission_id}", response_model=MissionOut)
def get_mission(mission_id: str, db: Session = Depends(get_db)) -> Mission:
    # MissionOut/ChallengeOut only declare student-safe fields; the rubric is never serialised.
    return _get_mission_or_404(db, mission_id)


@router.get("/{mission_id}/attempts", response_model=List[AttemptOut])
def list_mission_attempts(
    mission_id: str,
    player_id: Optional[str] = Query(default=None, alias="playerId"),
    db: Session = Depends(get_db),
    player: Optional[Player] = Depends(get_optional_player),
) -> List[AttemptOut]:
    _get_mission_or_404(db, mission_id)
    # Logged in: only your own attempts. Registered players' attempts need their login.
    if player is not None or player_id is not None:
        player_id = resolve_player_id(db, player, player_id)
    query = (
        select(Attempt)
        .join(Challenge)
        .where(Challenge.mission_id == mission_id)
        .order_by(Attempt.id)
    )
    if player_id is not None:
        query = query.where(Attempt.player_id == player_id)
    else:  # guest view: hide the attempts of registered players
        query = query.where(
            or_(Attempt.player_id.is_(None), Attempt.player_id.not_in(select(Player.id)))
        )
    return [to_attempt_out(attempt) for attempt in db.scalars(query)]
