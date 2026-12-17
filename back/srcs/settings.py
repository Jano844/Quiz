import os
from pathlib import Path


def _number(name: str, default: float) -> float:
    return float(os.getenv(name, default))


UPLOAD_DIR = Path(os.getenv("UPLOAD_DIR", "uploads"))
# Built frontend (vite build output). Only set in production; in dev Vite serves the frontend.
STATIC_DIR = Path(os.environ["STATIC_DIR"]) if os.getenv("STATIC_DIR") else None
# Shown on the home page; empty = no contact link
CONTACT_MAIL = os.getenv("CONTACT_MAIL", "").strip()

MAX_UPLOAD_MB = _number("MAX_UPLOAD_MB", 10)  # per file
USER_STORAGE_LIMIT_MB = _number("USER_STORAGE_LIMIT_MB", 2000)  # all files of one user

# Sessions without any host activity for this long are deleted (finished or not)
SESSION_TTL_HOURS = _number("SESSION_TTL_HOURS", 24)
# Uploaded files that no game uses are deleted after this time
# (the delay gives users time to upload first and save the game later)
UPLOAD_GRACE_HOURS = _number("UPLOAD_GRACE_HOURS", 24)
CLEANUP_INTERVAL_MINUTES = _number("CLEANUP_INTERVAL_MINUTES", 60)
