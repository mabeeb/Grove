#!/usr/bin/env bash

# Opens Grove in practice mode: 400 made-up people, no emails, and your real accounts are never opened.
#
#   bash practice.sh        go on with the same practice accounts (made the first time)
#   bash practice.sh new    throw the practice accounts away and start again
#
# Your real account is not in here. In the app, tap "Create account": the 6-digit code is shown on
# the screen ("Local test code"), because practice mode sends no emails. Press Ctrl+C to stop.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"

case "${1:-}" in
  ""|new) ;;
  *) echo "Unknown option: $1 (use: bash practice.sh, or: bash practice.sh new)" >&2; exit 2 ;;
esac

# A Grove that is already open could be the real one, and it would be used again without saying so.
for port in 8000 8081 8082; do
  if (echo >"/dev/tcp/127.0.0.1/$port") >/dev/null 2>&1; then
    echo "Grove is already open (port $port). Press Ctrl+C in the terminal where it runs, then run this again." >&2
    exit 1
  fi
done

PRACTICE="$PWD/apps/api/data/practice"
export WORKOUT_APP_DB_PATH="$PWD/apps/api/data/demo.sqlite3"
export WORKOUT_APP_PROFILE_PICTURES_DIR="$PRACTICE/profile_pictures"
export WORKOUT_APP_PHOTOS_DIR="$PRACTICE/progress_photos"
export GROVE_BACKUP_DIR="$PRACTICE/backups"
export WORKOUT_APP_ENV=development
export WORKOUT_APP_DEV_CODES=true
export GROVE_EMAIL_ENABLED=0
mkdir -p "$PRACTICE"

if [ "${1:-}" = new ] || [ ! -f "$WORKOUT_APP_DB_PATH" ]; then
  if [ ! -x .venv314/bin/python ]; then
    echo "Run ./start-workout-app.sh once first: it installs what Grove needs." >&2
    exit 1
  fi
  echo "Making new practice accounts (about a minute)..."
  .venv314/bin/python -m apps.api.make_demo_data
fi

echo
echo "PRACTICE MODE. Your real account is not in here: tap \"Create account\" in the app."
echo "The 6-digit code shows on the screen. No email is sent."
echo
bash ./start-workout-app.sh
