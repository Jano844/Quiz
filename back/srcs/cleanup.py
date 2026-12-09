"""Periodic housekeeping: expire old game sessions and delete unused uploads."""

import asyncio
import logging
import time
from datetime import datetime, timedelta, timezone

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from .database import SessionLocal
from .live import manager
from .models import Game, GameSession, MediaFile
from .settings import CLEANUP_INTERVAL_MINUTES, SESSION_TTL_HOURS, UPLOAD_DIR, UPLOAD_GRACE_HOURS

log = logging.getLogger("uvicorn.error")


def expire_sessions(db: Session) -> list[str]:
    """Delete sessions without host activity for SESSION_TTL_HOURS. Returns their codes."""
    cutoff = datetime.now(timezone.utc) - timedelta(hours=SESSION_TTL_HOURS)
    codes = list(db.scalars(select(GameSession.code).where(GameSession.updated_at < cutoff)))
    if codes:
        db.execute(delete(GameSession).where(GameSession.code.in_(codes)))
        db.commit()
    return codes


def _referenced_files(db: Session) -> set[str]:
    """File names of all images/audio used by any game."""
    names = set()
    for boards in db.scalars(select(Game.boards)):
        for board in boards:
            for category in board["categories"]:
                for q in category["questions"]:
                    for content in (q["question"], q["answer"]):
                        for url in (content.get("image"), content.get("audio")):
                            if url:
                                names.add(url.rsplit("/", 1)[-1])
    return names


def delete_unused_uploads(db: Session) -> int:
    """Delete files no game uses that are older than UPLOAD_GRACE_HOURS."""
    if not UPLOAD_DIR.exists():
        return 0
    used = _referenced_files(db)
    cutoff = time.time() - UPLOAD_GRACE_HOURS * 3600
    removed = []
    for path in UPLOAD_DIR.iterdir():
        if path.is_file() and path.name not in used and path.stat().st_mtime < cutoff:
            path.unlink(missing_ok=True)
            removed.append(path.name)
    # Drop records of removed files and of files that no longer exist on disk
    on_disk = {p.name for p in UPLOAD_DIR.iterdir() if p.is_file()}
    stale = [f for f in db.scalars(select(MediaFile.filename)) if f not in on_disk]
    if stale:
        db.execute(delete(MediaFile).where(MediaFile.filename.in_(stale)))
        db.commit()
    return len(removed)


def run_cleanup() -> list[str]:
    with SessionLocal() as db:
        codes = expire_sessions(db)
        files = delete_unused_uploads(db)
    if codes or files:
        log.info("Cleanup: %d expired session(s), %d unused file(s) deleted", len(codes), files)
    return codes


async def cleanup_loop():
    """Runs forever in the background (started in main.py)."""
    while True:
        try:
            codes = await asyncio.to_thread(run_cleanup)
            for code in codes:
                await manager.close_room(code)
        except Exception:
            log.exception("Cleanup failed")
        await asyncio.sleep(CLEANUP_INTERVAL_MINUTES * 60)
