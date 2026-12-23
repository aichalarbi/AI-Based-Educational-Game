from typing import List, Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import Player
from ..schemas import LeaderboardEntry, LeaderboardOut
from ..services.auth import get_optional_player
from ..services.progression import progress_for_players

router = APIRouter(tags=["leaderboard"])


@router.get("/leaderboard", response_model=LeaderboardOut)
def leaderboard(
    limit: int = Query(default=10, ge=1, le=100),
    db: Session = Depends(get_db),
    me: Optional[Player] = Depends(get_optional_player),
) -> LeaderboardOut:
    """Registered players sorted by XP, then completed missions. No login needed."""
    players = db.scalars(select(Player).order_by(Player.created_at, Player.id)).all()
    progress = progress_for_players(db, [player.id for player in players])
    # Stable sort: with equal scores, the player who registered first stays first.
    ranked = sorted(
        players,
        key=lambda p: (progress[p.id].xp, progress[p.id].completed_missions),
        reverse=True,
    )

    entries: List[LeaderboardEntry] = []
    my_entry = None
    previous_score = None
    rank = 0
    for position, player in enumerate(ranked, start=1):
        stats = progress[player.id]
        score = (stats.xp, stats.completed_missions)
        if score != previous_score:
            rank, previous_score = position, score
        entry = LeaderboardEntry(
            rank=rank,
            username=player.username,
            xp=stats.xp,
            level=stats.level,
            completed_missions=stats.completed_missions,
        )
        if position <= limit:
            entries.append(entry)
        if me is not None and player.id == me.id:
            my_entry = entry
    return LeaderboardOut(entries=entries, me=my_entry, total_players=len(players))
