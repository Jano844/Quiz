# ---------- Stage 1: build the React frontend ----------
FROM node:22-alpine AS frontend
WORKDIR /front
COPY front/quiz/package.json front/quiz/package-lock.json ./
RUN npm ci
COPY front/quiz/ ./
RUN npm run build


# ---------- Stage 2: Python backend serving API + frontend ----------
FROM python:3.12-slim
COPY --from=ghcr.io/astral-sh/uv:0.9 /uv /usr/local/bin/uv

ENV PYTHONUNBUFFERED=1 \
    UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    UV_PYTHON_DOWNLOADS=never \
    UV_PYTHON=/usr/local/bin/python3 \
    PATH="/app/.venv/bin:$PATH"

WORKDIR /app

# Install dependencies first (cached unless pyproject/uv.lock change)
COPY back/pyproject.toml back/uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project

COPY back/main.py ./
COPY back/srcs ./srcs
COPY --from=frontend /front/dist ./static

# Non-root user; /data is the persistent volume (database + uploads)
RUN useradd --create-home --uid 1000 quiz \
 && mkdir -p /data/uploads \
 && chown -R quiz:quiz /data
USER quiz

ENV APP_ENV=production \
    STATIC_DIR=/app/static \
    DATABASE_URL=sqlite:////data/quiz.db \
    UPLOAD_DIR=/data/uploads

VOLUME /data
EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/api/health', timeout=4)"

# Exactly ONE worker: live WebSocket connections are kept in memory.
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "1", \
     "--proxy-headers", "--forwarded-allow-ips", "*"]
