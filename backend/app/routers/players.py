from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import Player
from ..schemas import LevelOut, MissionProgressOut, PlayerOut, ProgressOut
from ..services.auth import get_current_player
from ..services.progression import level_for_xp, player_progress

router = APIRouter(prefix="/players", tags=["players"])


def level_out(xp: int) -> LevelOut:
    level, start, next_level = level_for_xp(xp)
    return LevelOut(xp=xp, level=level, level_start_xp=start, next_level_xp=next_level)


@router.get("/me/progress", response_model=ProgressOut)
def my_progress(
    player: Player = Depends(get_current_player), db: Session = Depends(get_db)
) -> ProgressOut:
    """Progress of the logged-in player, calculated from their saved attempts."""
    progress = player_progress(db, player.id)
    return ProgressOut(
        player=PlayerOut.model_validate(player),
        stats=level_out(progress.xp),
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
                xp=mission.xp,
            )
            for mission in progress.missions
        ],
    )
