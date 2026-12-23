from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import Player
from ..schemas import MissionProgressOut, PlayerOut, ProgressOut
from ..services.auth import get_current_player
from ..services.progression import player_progress

router = APIRouter(prefix="/players", tags=["players"])


@router.get("/me/progress", response_model=ProgressOut)
def my_progress(
    player: Player = Depends(get_current_player), db: Session = Depends(get_db)
) -> ProgressOut:
    """Progress of the logged-in player, calculated from their saved attempts."""
    progress = player_progress(db, player.id)
    return ProgressOut(
        player=PlayerOut.model_validate(player),
        completed_missions=progress.completed_missions,
        solved_challenges=progress.solved_challenges,
        missions=[
            MissionProgressOut(
                mission_id=mission.mission_id,
                title=mission.title,
                total_challenges=mission.total_challenges,
                solved_challenge_ids=mission.solved_challenge_ids,
                attempts=mission.attempts,
                correct_attempts=mission.correct_attempts,
                completed=mission.completed,
            )
            for mission in progress.missions
        ],
    )
