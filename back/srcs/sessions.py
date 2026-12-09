import secrets
from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, WebSocket, WebSocketDisconnect, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from .auth import get_current_user
from .database import SessionLocal, get_db
from .live import SESSION_NOT_FOUND, manager, public_view
from .models import Game, GameSession, User
from .session_schemas import SessionCreate, SessionOut, SessionState, SessionUpdate

router = APIRouter(prefix="/api/sessions", tags=["sessions"])

DB = Annotated[Session, Depends(get_db)]
CurrentUser = Annotated[User, Depends(get_current_user)]

# No 0/O, 1/I/L to avoid confusion when typing the code
CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"
CODE_LENGTH = 6


def _new_code(db: Session) -> str:
    while True:
        code = "".join(secrets.choice(CODE_ALPHABET) for _ in range(CODE_LENGTH))
        if db.scalar(select(GameSession.id).where(GameSession.code == code)) is None:
            return code


def _find_session(db: Session, code: str) -> GameSession | None:
    return db.scalar(select(GameSession).where(GameSession.code == code.upper()))


def _get_hosted_session(db: Session, code: str, user: User) -> GameSession:
    session = _find_session(db, code)
    if session is None or session.host_id != user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Game session not found")
    return session


@router.post("", response_model=SessionOut, status_code=status.HTTP_201_CREATED)
def create_session(data: SessionCreate, db: DB, user: CurrentUser, background: BackgroundTasks):
    """Start hosting a game: the current user becomes the host."""
    if db.get(Game, data.game_id) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Game not found")

    # The host's other sessions that were never started are abandoned - remove them
    abandoned = db.scalars(
        select(GameSession).where(GameSession.host_id == user.id, GameSession.status == "setup")
    ).all()
    for old in abandoned:
        background.add_task(manager.close_room, old.code)
        db.delete(old)
    session = GameSession(
        code=_new_code(db),
        game_id=data.game_id,
        host_id=user.id,
        status="setup",
        state=SessionState().model_dump(),
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


@router.get("/{code}", response_model=SessionOut)
def get_session(code: str, db: DB, user: CurrentUser):
    """Full session incl. answers - host only."""
    return _get_hosted_session(db, code, user)


@router.put("/{code}", response_model=SessionOut)
def update_session(
    code: str, data: SessionUpdate, db: DB, user: CurrentUser, background: BackgroundTasks
):
    """Only the host can change teams, scores and progress."""
    session = _get_hosted_session(db, code, user)
    if session.status == "finished" and data.status != "finished":
        raise HTTPException(status.HTTP_409_CONFLICT, "This game is already finished")
    if data.state.board >= session.game.board_count:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "Board does not exist")
    if data.state.current and data.state.current.board >= session.game.board_count:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "Board does not exist")
    session.status = data.status
    session.state = data.state.model_dump()
    db.commit()
    db.refresh(session)
    # Push the new state to all connected players
    background.add_task(manager.broadcast, session.code, {"type": "state", "data": public_view(session)})
    return session


@router.get("/{code}/public")
def get_public_session(code: str, db: DB):
    """Player view of a session (no login needed, no answers)."""
    session = _find_session(db, code)
    if session is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "No game with this code")
    return public_view(session)


@router.websocket("/{code}/ws")
async def session_live(websocket: WebSocket, code: str):
    """Players connect here and receive every change the host makes."""
    await websocket.accept()
    code = code.upper()
    # Register first so no update between loading and registering gets lost
    await manager.connect(code, websocket)
    try:
        with SessionLocal() as db:
            session = _find_session(db, code)
            view = public_view(session) if session else None
        if view is None:
            await websocket.close(code=SESSION_NOT_FOUND, reason="No game with this code")
            return
        await websocket.send_json({"type": "state", "data": view})
        while True:
            await websocket.receive_text()  # players can't send commands; just keep the line open
    except WebSocketDisconnect:
        pass
    finally:
        manager.disconnect(code, websocket)
