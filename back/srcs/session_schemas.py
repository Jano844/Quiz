from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

from .game_schemas import GameOut

MIN_TEAMS = 2
MAX_TEAMS = 10

Status = Literal["setup", "playing", "finished"]


class Team(BaseModel):
    name: str = Field(max_length=30)
    color: str = Field(pattern=r"^#[0-9a-fA-F]{6}$")
    score: int = 0


class Delta(BaseModel):
    team: int = Field(ge=0)
    delta: int


class CurrentQuestion(BaseModel):
    """The question the host has open right now (shown to all players)."""

    board: int = Field(ge=0, le=1)
    c: int = Field(ge=0, le=4)
    q: int = Field(ge=0, le=4)
    # ask: first team answers | steal: first team was wrong, host may pick another team
    # steal-answer: another team answers | done: result is shown
    phase: Literal["ask", "steal", "steal-answer", "done"] = "ask"
    deltas: list[Delta] = Field(default_factory=list, max_length=2)
    stealer: int | None = Field(default=None, ge=0)


class SessionState(BaseModel):
    teams: list[Team] = Field(default_factory=list, max_length=MAX_TEAMS)
    turn: int = Field(default=0, ge=0)  # index of the team whose turn it is
    board: int = Field(default=0, ge=0, le=1)  # board currently shown
    # Answered questions as "board-category-question", e.g. "0-2-4"
    answered: list[str] = Field(default_factory=list, max_length=50)
    current: CurrentQuestion | None = None

    @model_validator(mode="after")
    def check(self):
        if self.current:
            used = [d.team for d in self.current.deltas] + [self.current.stealer or 0]
            if any(t >= len(self.teams) for t in used):
                raise ValueError("current question refers to a team that does not exist")
        for key in self.answered:
            parts = key.split("-")
            if len(parts) != 3 or not all(p.isdigit() and int(p) < 5 for p in parts):
                raise ValueError(f"Invalid answered key: {key}")
        if self.teams and self.turn >= len(self.teams):
            raise ValueError("turn must point to an existing team")
        return self


class SessionCreate(BaseModel):
    game_id: int


class SessionUpdate(BaseModel):
    status: Status
    state: SessionState

    @model_validator(mode="after")
    def check(self):
        if self.status != "setup" and not (MIN_TEAMS <= len(self.state.teams) <= MAX_TEAMS):
            raise ValueError(f"A game needs between {MIN_TEAMS} and {MAX_TEAMS} teams")
        return self


class SessionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    code: str
    status: Status
    state: SessionState
    game: GameOut
    created_at: datetime
