#!/usr/bin/env bash
# Backs up the database (consistent SQLite snapshot) and all uploads to
# backups/quiz-YYYY-MM-DD_HHMM.tar.gz and keeps the newest $KEEP backups.
#
# Run from anywhere:  ./deploy/backup.sh
# Daily via cron:     crontab -e  ->  0 4 * * * /home/ubuntu/Quiz/deploy/backup.sh >> /home/ubuntu/Quiz/backups/backup.log 2>&1
set -euo pipefail

KEEP="${KEEP:-14}"
cd "$(dirname "$0")/.."
mkdir -p backups
target="backups/quiz-$(date +%F_%H%M).tar.gz"

# SQLite online backup -> safe even while the app is writing
docker compose exec -T app python -c "
import sqlite3
src = sqlite3.connect('/data/quiz.db')
dst = sqlite3.connect('/tmp/quiz.db')
src.backup(dst)
dst.close(); src.close()
"
docker compose exec -T app tar -czf - -C /tmp quiz.db -C /data uploads > "$target.part"
docker compose exec -T app rm -f /tmp/quiz.db
mv "$target.part" "$target"
echo "$(date '+%F %T') backup written: $target ($(du -h "$target" | cut -f1))"

# Delete old backups, keep the newest $KEEP
ls -1t backups/quiz-*.tar.gz | tail -n +"$((KEEP + 1))" | xargs -r rm --
