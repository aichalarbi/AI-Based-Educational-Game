"""Player progress, calculated from the saved attempts.

Nothing extra is stored: progress is always "replayed" from the attempts table, so it can
never get out of sync with what the player really answered.
A challenge is *solved* once it was answered correctly. A mission (island) is *completed*
when all of its challenges are solved.

XP rules (change them here, the whole game uses these numbers):
- solved on the first try: XP_FIRST_TRY, solved after a mistake: XP_AFTER_MISTAKE
- answering an already solved challenge again: 0 XP
- completing a mission: XP_MISSION_BONUS
- every XP_PER_LEVEL XP is one level (level 1 starts at 0 XP)
"""

from dataclasses import dataclass, field
from typing import Dict, List, Set, Tuple

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..models import Attempt, Challenge, Mission

XP_FIRST_TRY = 10
XP_AFTER_MISTAKE = 5
XP_MISSION_BONUS = 20
XP_PER_LEVEL = 50


def level_for_xp(xp: int) -> Tuple[int, int, int]:
    """Return (level, XP where this level starts, XP needed for the next level)."""
    level = xp // XP_PER_LEVEL + 1
    start = (level - 1) * XP_PER_LEVEL
    return level, start, start + XP_PER_LEVEL


@dataclass
class MissionProgress:
    mission_id: str
    title: str
    total_challenges: int
    solved_challenge_ids: List[str] = field(default_factory=list)
    attempts: int = 0
    correct_attempts: int = 0
    challenge_xp: int = 0

    @property
    def completed(self) -> bool:
        return self.total_challenges > 0 and len(self.solved_challenge_ids) == self.total_challenges

    @property
    def xp(self) -> int:
        return self.challenge_xp + (XP_MISSION_BONUS if self.completed else 0)


@dataclass
class PlayerProgress:
    missions: List[MissionProgress]

    @property
    def completed_missions(self) -> int:
        return sum(1 for mission in self.missions if mission.completed)

    @property
    def solved_challenges(self) -> int:
        return sum(len(mission.solved_challenge_ids) for mission in self.missions)

    @property
    def xp(self) -> int:
        return sum(mission.xp for mission in self.missions)

    @property
    def level(self) -> int:
        return level_for_xp(self.xp)[0]


def player_progress(db: Session, player_id: str) -> PlayerProgress:
    return progress_for_players(db, [player_id])[player_id]


def progress_for_players(db: Session, player_ids: List[str]) -> Dict[str, PlayerProgress]:
    """Progress of many players with two database queries (used by the leaderboard)."""
    missions = db.scalars(select(Mission).order_by(Mission.id)).all()
    totals = [(mission.id, mission.title, len(mission.challenges)) for mission in missions]
    rows: Dict[str, list] = {player_id: [] for player_id in player_ids}
    if player_ids:
        attempts = db.execute(
            select(Attempt.player_id, Attempt.challenge_id, Attempt.is_correct, Challenge.mission_id)
            .join(Challenge)
            .where(Attempt.player_id.in_(player_ids))
            .order_by(Attempt.id)
        )
        for player_id, challenge_id, is_correct, mission_id in attempts:
            rows[player_id].append((challenge_id, is_correct, mission_id))
    return {player_id: _replay(totals, rows[player_id]) for player_id in player_ids}


def _replay(totals, attempts) -> PlayerProgress:
    """Go through one player's attempts in order and add up progress and XP."""
    by_mission: Dict[str, MissionProgress] = {
        mission_id: MissionProgress(mission_id=mission_id, title=title, total_challenges=count)
        for mission_id, title, count in totals
    }
    solved: Set[str] = set()
    had_mistake: Set[str] = set()
    for challenge_id, is_correct, mission_id in attempts:
        progress = by_mission[mission_id]
        progress.attempts += 1
        if is_correct:
            progress.correct_attempts += 1
            if challenge_id not in solved:
                solved.add(challenge_id)
                progress.solved_challenge_ids.append(challenge_id)
                progress.challenge_xp += (
                    XP_AFTER_MISTAKE if challenge_id in had_mistake else XP_FIRST_TRY
                )
        elif challenge_id not in solved:
            had_mistake.add(challenge_id)
    return PlayerProgress(missions=list(by_mission.values()))
