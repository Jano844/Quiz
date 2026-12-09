import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, UploadFile, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .auth import get_current_user
from .database import get_db
from .models import MediaFile, User
from .settings import MAX_UPLOAD_MB, UPLOAD_DIR, USER_STORAGE_LIMIT_MB

MB = 1024 * 1024
MAX_UPLOAD_BYTES = int(MAX_UPLOAD_MB * MB)
USER_STORAGE_LIMIT_BYTES = int(USER_STORAGE_LIMIT_MB * MB)

# Only these types are accepted (no SVG/HTML, which could contain scripts)
ALLOWED_TYPES = {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/gif": "gif",
    "image/webp": "webp",
    "audio/mpeg": "mp3",
    "audio/mp3": "mp3",
    "audio/wav": "wav",
    "audio/x-wav": "wav",
    "audio/wave": "wav",
    "audio/ogg": "ogg",
    "audio/webm": "webm",
    "audio/mp4": "m4a",
    "audio/x-m4a": "m4a",
    "audio/aac": "aac",
}

router = APIRouter(prefix="/api/uploads", tags=["uploads"])


@router.post("", status_code=status.HTTP_201_CREATED)
async def upload_media(
    file: UploadFile,
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    ext = ALLOWED_TYPES.get(file.content_type or "")
    if ext is None:
        raise HTTPException(
            status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            "Only images (PNG, JPG, GIF, WebP) and audio (MP3, WAV, OGG, M4A, AAC, WebM) are allowed",
        )

    used = db.scalar(select(func.coalesce(func.sum(MediaFile.size), 0)).where(MediaFile.owner_id == user.id))
    allowed = min(MAX_UPLOAD_BYTES, USER_STORAGE_LIMIT_BYTES - used)
    if allowed <= 0:
        raise HTTPException(
            status.HTTP_413_CONTENT_TOO_LARGE,
            f"Your storage is full ({USER_STORAGE_LIMIT_MB:g} MB). Remove images or audio from your games "
            "and try again later.",
        )

    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    filename = f"{uuid.uuid4().hex}.{ext}"
    path = UPLOAD_DIR / filename

    size = 0
    try:
        with path.open("wb") as out:
            while chunk := await file.read(1024 * 1024):
                size += len(chunk)
                if size > MAX_UPLOAD_BYTES:
                    raise HTTPException(
                        status.HTTP_413_CONTENT_TOO_LARGE, f"File is too large (max {MAX_UPLOAD_MB:g} MB)"
                    )
                if size > allowed:
                    raise HTTPException(
                        status.HTTP_413_CONTENT_TOO_LARGE,
                        f"Not enough storage left ({(USER_STORAGE_LIMIT_BYTES - used) / MB:.1f} MB "
                        f"of {USER_STORAGE_LIMIT_MB:g} MB free)",
                    )
                out.write(chunk)
    except HTTPException:
        path.unlink(missing_ok=True)
        raise

    db.add(MediaFile(filename=filename, owner_id=user.id, size=size))
    db.commit()

    kind = "image" if file.content_type.startswith("image/") else "audio"
    return {"url": f"/api/media/{filename}", "kind": kind}
