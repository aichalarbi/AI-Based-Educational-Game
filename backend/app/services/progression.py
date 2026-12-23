"""Player progress, calculated from the saved attempts.

Nothing extra is stored: progress is always "replayed" from the attempts table, so it can
never get out of sync with what the player really answered.
A challenge is *solved* once it was answered correctly. A mission (island) is *completed*
when all of its challenges are solved.
"""

from dataclasses import dataclass, field
from typing import Dict, List, Set

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..models import Attempt, Challenge, Mission


@dataclass
class MissionProgress:
    mission_id: str
    title: str
    total_challenges: int
    solved_challenge_ids: List[str] = field(default_factory=list)
    attempts: int = 0
    correct_attempts: int = 0

    @property
    def completed(self) -> bool:
        return self.total_challenges > 0 and len(self.solved_challenge_ids) == self.total_challenges


@dataclass
class PlayerProgress:
    missions: List[MissionProgress]

    @property
    def completed_missions(self) -> int:
        return sum(1 for mission in self.missions if mission.completed)

    @property
    def solved_challenges(self) -> int:
        return sum(len(mission.solved_challenge_ids) for mission in self.missions)


def player_progress(db: Session, player_id: str) -> PlayerProgress:
    missions = db.scalars(select(Mission).order_by(Mission.id)).all()
    by_mission: Dict[str, MissionProgress] = {
        mission.id: MissionProgress(
            mission_id=mission.id, title=mission.title, total_challenges=len(mission.challenges)
        )
        for mission in missions
    }
    solved: Set[str] = set()
    attempts = db.execute(
        select(Attempt.challenge_id, Attempt.is_correct, Challenge.mission_id)
        .join(Challenge)
        .where(Attempt.player_id == player_id)
        .order_by(Attempt.id)
    )
    for challenge_id, is_correct, mission_id in attempts:
        progress = by_mission[mission_id]
        progress.attempts += 1
        if is_correct:
            progress.correct_attempts += 1
            if challenge_id not in solved:
                solved.add(challenge_id)
                progress.solved_challenge_ids.append(challenge_id)
    return PlayerProgress(missions=list(by_mission.values()))
