#!/usr/bin/env bash
# Restores a backup made by backup.sh. OVERWRITES the current database and uploads.
# Usage: ./deploy/restore.sh backups/quiz-2026-12-11_0400.tar.gz
set -euo pipefail

archive="${1:?Usage: $0 backups/quiz-....tar.gz}"
cd "$(dirname "$0")/.."
[ -f "$archive" ] || { echo "Not found: $archive"; exit 1; }

read -r -p "This replaces the current database and uploads. Continue? [y/N] " ok
[ "$ok" = "y" ] || exit 1

docker compose stop app
# Run a throwaway container with the same volume to replace the data
docker compose run --rm -T --no-deps --entrypoint sh app -c '
  set -e
  rm -rf /tmp/restore && mkdir /tmp/restore && tar -xzf - -C /tmp/restore
  rm -f /data/quiz.db /data/quiz.db-wal /data/quiz.db-shm
  cp /tmp/restore/quiz.db /data/quiz.db
  rm -rf /data/uploads && cp -r /tmp/restore/uploads /data/uploads
' < "$archive"
docker compose start app
echo "Restored $archive"
