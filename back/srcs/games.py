from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from .auth import get_current_user
from .database import get_db
from .game_schemas import GameIn, GameOut, GameSummary, LibraryGame, LibraryPage
from .live import manager
from .models import Game, GameSession, User

router = APIRouter(prefix="/api/games", tags=["games"])

DB = Annotated[Session, Depends(get_db)]
CurrentUser = Annotated[User, Depends(get_current_user)]


def _get_own_game(db: Session, game_id: int, user: User) -> Game:
    game = db.get(Game, game_id)
    if game is None or game.owner_id != user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Game not found")
    return game


@router.get("", response_model=list[GameSummary])
def list_my_games(db: DB, user: CurrentUser):
    return db.scalars(
        select(Game).where(Game.owner_id == user.id).order_by(Game.updated_at.desc())
    ).all()


def _count_questions(boards: list) -> int:
    """Questions that have any content (text, image or audio)."""
    return sum(
        1
        for board in boards
        for category in board["categories"]
        for q in category["questions"]
        if q["question"]["text"].strip() or q["question"]["image"] or q["question"]["audio"]
    )


@router.get("/library", response_model=LibraryPage)
def list_all_games(
    db: DB,
    user: CurrentUser,
    q: Annotated[str, Query(max_length=50)] = "",
    offset: Annotated[int, Query(ge=0)] = 0,
    limit: Annotated[int, Query(ge=1, le=50)] = 10,
):
    """All games of all users, newest first. Searchable by game name or author."""
    stmt = select(Game).join(Game.owner).order_by(Game.created_at.desc(), Game.id.desc())
    if q.strip():
        pattern = "%" + q.strip().replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%"
        stmt = stmt.where(
            or_(Game.name.ilike(pattern, escape="\\"), User.username.ilike(pattern, escape="\\"))
        )
    games = db.scalars(stmt.offset(offset).limit(limit + 1)).all()
    return LibraryPage(
        has_more=len(games) > limit,
        items=[
            LibraryGame(
                id=g.id,
                name=g.name,
                board_count=g.board_count,
                scoring_mode=g.scoring_mode,
                author=g.owner.username,
                question_count=_count_questions(g.boards),
                created_at=g.created_at,
            )
            for g in games[:limit]
        ],
    )


@router.post("", response_model=GameOut, status_code=status.HTTP_201_CREATED)
def create_game(data: GameIn, db: DB, user: CurrentUser):
    game = Game(owner_id=user.id, **data.model_dump())
    db.add(game)
    db.commit()
    db.refresh(game)
    return game


@router.get("/{game_id}", response_model=GameOut)
def get_game(game_id: int, db: DB, user: CurrentUser):
    return _get_own_game(db, game_id, user)


@router.put("/{game_id}", response_model=GameOut)
def update_game(game_id: int, data: GameIn, db: DB, user: CurrentUser):
    game = _get_own_game(db, game_id, user)
    for key, value in data.model_dump().items():
        setattr(game, key, value)
    db.commit()
    db.refresh(game)
    return game


@router.delete("/{game_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_game(game_id: int, db: DB, user: CurrentUser, background: BackgroundTasks):
    game = _get_own_game(db, game_id, user)
    # Its sessions are removed by the database (ON DELETE CASCADE); disconnect their players
    for code in db.scalars(select(GameSession.code).where(GameSession.game_id == game.id)):
        background.add_task(manager.close_room, code)
    db.delete(game)
    db.commit()
