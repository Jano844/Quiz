#!/usr/bin/env bash
# Starts the app in dev mode: FastAPI backend (auto-reload) + Vite frontend (hot reload).
#   ./dev.sh        -> open http://localhost:5173
# Ctrl+C stops both. If one of them crashes, the other is stopped too.
#
# Uses back/quiz.db and back/uploads/ (local dev data, not the production volume).
# Settings like CONTACT_MAIL are read from .env in the project root, if present.
set -euo pipefail
cd "$(dirname "$0")"

for tool in uv npm; do
  command -v "$tool" >/dev/null || { echo "Error: '$tool' is not installed." >&2; exit 1; }
done

# Load .env from the project root (e.g. CONTACT_MAIL) if it exists
if [ -f .env ]; then set -a; . ./.env; set +a; fi

# Install dependencies when needed (fast no-op if everything is up to date)
(cd back && uv sync --quiet)
if [ ! -d front/quiz/node_modules ] || [ front/quiz/package-lock.json -nt front/quiz/node_modules/.package-lock.json ]; then
  echo "Installing frontend dependencies..."
  (cd front/quiz && npm install --no-audit --no-fund)
fi

# Stop everything started by this script on exit / Ctrl+C
trap 'trap - INT TERM EXIT; kill 0 2>/dev/null' INT TERM EXIT

(cd back && exec uv run uvicorn main:app --reload --port 8000) &
(cd front/quiz && exec npm run dev -- --port 5173 --strictPort) &

echo
echo "  Backend:  http://localhost:8000/docs"
echo "  Frontend: http://localhost:5173   (Ctrl+C to stop)"
echo

wait -n
