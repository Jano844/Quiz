import asyncio
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from srcs.database import Base, engine
from srcs import games, sessions, uploads
from srcs.cleanup import cleanup_loop
from srcs.settings import STATIC_DIR, UPLOAD_DIR
from srcs.endpoints import router


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)  # creates quiz.db + tables on first start
    cleanup = asyncio.create_task(cleanup_loop())  # expire sessions, delete unused files
    yield
    cleanup.cancel()


app = FastAPI(title="Quiz API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:5173").split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router)
app.include_router(games.router)
app.include_router(sessions.router)
app.include_router(uploads.router)

# Serve uploaded images/audio
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/api/media", StaticFiles(directory=UPLOAD_DIR), name="media")


# Production: serve the built frontend from the same server.
# Must come after all /api routes, because the catch-all below matches every path.
if STATIC_DIR is not None:
    static_root = STATIC_DIR.resolve()
    index_html = static_root / "index.html"

    @app.get("/{path:path}", include_in_schema=False)
    def frontend(path: str):
        if path == "api" or path.startswith("api/"):
            raise HTTPException(status_code=404, detail="Not Found")
        file = (static_root / path).resolve()
        if path and file.is_relative_to(static_root) and file.is_file():
            return FileResponse(file)
        # Client-side routes (e.g. /play/ABC123) are handled by React Router
        return FileResponse(index_html, headers={"Cache-Control": "no-cache"})


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", reload=True)
