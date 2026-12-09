from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

CATEGORIES_PER_BOARD = 5
QUESTIONS_PER_CATEGORY = 5
BASE_POINTS = [100, 200, 300, 400, 500]

# Media must be a file uploaded through /api/uploads
MEDIA_URL_PATTERN = r"^/api/media/[0-9a-f]{32}\.[a-z0-9]{2,5}$"


class Content(BaseModel):
    text: str = Field(default="", max_length=2000)
    image: str | None = Field(default=None, pattern=MEDIA_URL_PATTERN)
    audio: str | None = Field(default=None, pattern=MEDIA_URL_PATTERN)


class Question(BaseModel):
    points: int
    question: Content = Content()
    answer: Content = Content()


class Category(BaseModel):
    name: str = Field(default="", max_length=40)
    questions: list[Question] = Field(
        min_length=QUESTIONS_PER_CATEGORY, max_length=QUESTIONS_PER_CATEGORY
    )


class Board(BaseModel):
    categories: list[Category] = Field(
        min_length=CATEGORIES_PER_BOARD, max_length=CATEGORIES_PER_BOARD
    )


class GameIn(BaseModel):
    name: str = Field(min_length=1, max_length=12)
    board_count: Literal[1, 2]
    scoring_mode: Literal["with_deduction", "without_deduction"]
    boards: list[Board]

    @field_validator("name")
    @classmethod
    def strip_name(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Game name must not be empty")
        return v

    @model_validator(mode="after")
    def check_boards(self):
        if len(self.boards) != self.board_count:
            raise ValueError("Number of boards does not match board_count")
        # Point values are fixed: board 1 = 100..500, board 2 = 200..1000
        for b, board in enumerate(self.boards):
            for category in board.categories:
                for q, question in enumerate(category.questions):
                    question.points = BASE_POINTS[q] * (b + 1)
        return self


class GameOut(GameIn):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime
    updated_at: datetime


class GameSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    board_count: int
    scoring_mode: str
    updated_at: datetime


class LibraryGame(BaseModel):
    id: int
    name: str
    board_count: int
    scoring_mode: str
    author: str
    question_count: int
    created_at: datetime


class LibraryPage(BaseModel):
    items: list[LibraryGame]
    has_more: bool
