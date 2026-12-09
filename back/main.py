import asyncio
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from srcs.database import Base, engine
from srcs import games, sessions, uploads
from srcs.cleanup import cleanup_loop
from srcs.settings import UPLOAD_DIR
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


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", reload=True)
