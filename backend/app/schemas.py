"""Pydantic request/response models (the public API contract, see contracts/api.md).

JSON field names are camelCase; Python attributes are snake_case.
"""

from datetime import datetime
from typing import Dict, List, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel


class ApiModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, from_attributes=True)


class HealthResponse(BaseModel):
    status: str


# --- Student-facing (never contains rubric / correct answer) ---------------------------

class OptionOut(ApiModel):
    id: str
    text: str


class ChallengeOut(ApiModel):
    id: str
    concept_id: str
    title: str
    prompt: str
    options: List[OptionOut]


class MissionOut(ApiModel):
    id: str
    title: str
    description: str
    challenges: List[ChallengeOut]


class AttemptIn(ApiModel):
    model_config = ConfigDict(extra="forbid")

    challenge_id: str = Field(min_length=1)
    selected_option_id: str = Field(min_length=1)
    player_id: Optional[str] = Field(default=None, min_length=1, max_length=100)


class AttemptOut(ApiModel):
    id: int
    challenge_id: str
    player_id: Optional[str]
    selected_option_id: str
    is_correct: bool
    feedback_code: str
    feedback_message: str
    next_action: Literal["continue", "review"]
    created_at: datetime


# --- Player accounts ---------------------------------------------------------------------

class Credentials(ApiModel):
    model_config = ConfigDict(extra="forbid")

    # Letters, digits, "_" and "-" only. Case-insensitively unique.
    username: str = Field(min_length=3, max_length=30, pattern=r"^[A-Za-z0-9_-]+$")
    password: str = Field(min_length=8, max_length=128)


class PlayerOut(ApiModel):
    id: str
    username: str
    created_at: datetime


class AuthOut(ApiModel):
    token: str
    player: PlayerOut


# --- Progress ------------------------------------------------------------------------------

class MissionSummary(ApiModel):
    id: str
    title: str
    description: str
    challenge_count: int


class LevelOut(ApiModel):
    xp: int
    level: int
    level_start_xp: int  # XP where the current level started
    next_level_xp: int  # XP needed for the next level


class MissionProgressOut(ApiModel):
    mission_id: str
    title: str
    total_challenges: int
    solved_challenge_ids: List[str]
    attempts: int
    correct_attempts: int
    completed: bool
    xp: int


class ProgressOut(ApiModel):
    player: PlayerOut
    stats: LevelOut
    completed_missions: int
    solved_challenges: int
    missions: List[MissionProgressOut]


class AttemptResultOut(AttemptOut):
    """Response of POST /api/attempts: the attempt plus what it changed for the player."""

    xp_earned: int  # 0 for guests and for already solved challenges
    level_up: bool
    stats: Optional[LevelOut]  # null for guests (not logged in)


class LeaderboardEntry(ApiModel):
    rank: int  # players with the same XP and completed missions share a rank
    username: str
    xp: int
    level: int
    completed_missions: int


class LeaderboardOut(ApiModel):
    entries: List[LeaderboardEntry]  # the top players
    me: Optional[LeaderboardEntry]  # your own entry when logged in, else null
    total_players: int


# --- Content import format (authored by P4, contains the answer key) -------------------

class RubricIn(ApiModel):
    model_config = ConfigDict(extra="forbid")

    correct_option_id: str
    correct_feedback_code: str = "CORRECT"
    incorrect_feedback_code: str = "REVIEW_CONCEPT"


class ChallengeIn(ApiModel):
    id: str = Field(min_length=1)
    concept_id: str = Field(min_length=1)
    title: str
    prompt: str
    options: List[OptionOut] = Field(min_length=2)
    rubric: RubricIn
    feedback_messages: Dict[str, str] = {}


class MissionIn(ApiModel):
    id: str = Field(min_length=1)
    title: str
    description: str = ""
    challenges: List[ChallengeIn]


class ContentFile(ApiModel):
    missions: List[MissionIn]
