#!/usr/bin/env bash
# Starts the Workout App API (port 8000) and the Expo web app (port 8081) on Linux or macOS,
# waits until the app is built, then opens the browser and prints the address.
#
#   ./start-workout-app.sh            loopback only (127.0.0.1:8000 and localhost:8081)
#   ./start-workout-app.sh --reload   restart the API when a .py file in apps/api, Plan templates
#                                     or Exercise library is saved
#   ./start-workout-app.sh --lan      development-only access from a phone on the same Wi-Fi
#                                     (never expose this to the public internet)
#
# Both servers run in this terminal, and their output goes to logs/api.log and logs/web.log.
# Press Ctrl+C to stop both.
#
# Python: uses python3.14 to make .venv314. If python3.14 isn't installed, set WORKOUT_APP_PYTHON,
# for example:  WORKOUT_APP_PYTHON=python3.13 ./start-workout-app.sh   (3.13 passed every test on 27 Nov 2026)
set -euo pipefail

RELOAD=0
LAN=0
for arg in "$@"; do
  case "$arg" in
    --reload) RELOAD=1 ;;
    --lan) LAN=1 ;;
    -h|--help) sed -n '2,16p' "$0"; exit 0 ;;
    *) echo "Unknown option: $arg (use --reload, --lan or --help)" >&2; exit 2 ;;
  esac
done

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
VENV="$ROOT/.venv314"
API_PY="$VENV/bin/python"
WEB_DIR="$ROOT/apps/web"
LOG_DIR="$ROOT/logs"
API_PORT=8000
WEB_PORT=8081
mkdir -p "$LOG_DIR"

need() { command -v "$1" >/dev/null 2>&1 || { echo "Missing: $1. $2" >&2; exit 1; }; }
need node "Install Node.js 22 LTS (22.13 or newer) or 24 LTS."
need npm "It comes with Node.js."
need curl "Install it with your package manager (for example: sudo apt install curl)."

port_busy() { (echo >"/dev/tcp/127.0.0.1/$1") >/dev/null 2>&1; }
api_ok() { curl -fsS --max-time 3 "$1/" 2>/dev/null | grep -q '"status":"online"'; }

# 1. The Python environment
if [ ! -x "$API_PY" ]; then
  PY="${WORKOUT_APP_PYTHON:-python3.14}"
  need "$PY" "Install Python 3.14, or set WORKOUT_APP_PYTHON (see the top of this file)."
  echo "Making the Python environment ($PY -> .venv314)..."
  "$PY" -m venv "$VENV"
fi
if ! "$API_PY" -c "import fastapi, uvicorn, jose, slowapi, structlog" >/dev/null 2>&1; then
  echo "Installing API dependencies..."
  "$API_PY" -m pip install -r "$ROOT/apps/api/requirements.txt"
fi

# 2. The app's packages
if [ ! -d "$WEB_DIR/node_modules" ]; then
  echo "Installing web app dependencies (npm ci)..."
  (cd "$WEB_DIR" && npm ci)
fi

# 3. Addresses
LAN_IP=""
API_HOST="127.0.0.1"
API_URL="http://127.0.0.1:$API_PORT"
EXPO_HOST_FLAG="--localhost"
if [ "$LAN" = 1 ]; then
  LAN_IP="$(ip -4 route get 1.1.1.1 2>/dev/null | awk '{for (i = 1; i < NF; i++) if ($i == "src") print $(i + 1)}' | head -n1 || true)"
  [ -n "$LAN_IP" ] || LAN_IP="$(hostname -I 2>/dev/null | awk '{print $1}' || true)"
  [ -n "$LAN_IP" ] || { echo "Couldn't find this computer's Wi-Fi address. Is it connected?" >&2; exit 1; }
  API_HOST="0.0.0.0"
  API_URL="http://$LAN_IP:$API_PORT"
  EXPO_HOST_FLAG="--lan"
  export REACT_NATIVE_PACKAGER_HOSTNAME="$LAN_IP"
  origins="http://$LAN_IP:$WEB_PORT,http://localhost:$WEB_PORT,http://127.0.0.1:$WEB_PORT,http://localhost:19006,exp://localhost:19000,exp://$LAN_IP:$WEB_PORT"
  [ -n "${ALLOWED_ORIGINS:-}" ] && origins="$origins,$ALLOWED_ORIGINS"
  export ALLOWED_ORIGINS="$origins"
  echo "  LAN API URL : $API_URL"
  echo "  LAN web URL : http://$LAN_IP:$WEB_PORT/"
fi

PIDS=()
cleanup() {
  for pid in "${PIDS[@]:-}"; do [ -n "$pid" ] && kill "$pid" 2>/dev/null || true; done
}
trap cleanup EXIT INT TERM

# 4. The API (run from the project folder: main.py is loaded as apps.api.main)
if api_ok "http://127.0.0.1:$API_PORT"; then
  echo "The API is already running on port $API_PORT: reusing it."
elif port_busy "$API_PORT"; then
  echo "Port $API_PORT is in use by something that isn't the Workout App API. Stop it first." >&2
  exit 1
else
  reload_args=()
  if [ "$RELOAD" = 1 ]; then
    reload_args=(--reload --reload-dir apps/api --reload-dir "Plan templates" --reload-dir "Exercise library")
  fi
  echo "Starting the API on $API_HOST:$API_PORT (log: logs/api.log)..."
  (cd "$ROOT" && WORKOUT_APP_DRAFTS=0 exec "$API_PY" -m uvicorn apps.api.main:app "${reload_args[@]}" \
      --host "$API_HOST" --port "$API_PORT") >"$LOG_DIR/api.log" 2>&1 &
  PIDS+=("$!")
  for _ in $(seq 1 60); do api_ok "http://127.0.0.1:$API_PORT" && break; sleep 1; done
  api_ok "http://127.0.0.1:$API_PORT" || { echo "The API didn't start. See logs/api.log:" >&2; tail -n 20 "$LOG_DIR/api.log" >&2; exit 1; }
  echo "The API is up."
fi

# 5. The web app
if port_busy "$WEB_PORT"; then
  echo "Something is already on port $WEB_PORT: reusing it (if it isn't the app, stop it and run this again)."
else
  free_kb="$(awk '/MemAvailable/ {print $2}' /proc/meminfo 2>/dev/null || echo 0)"
  if [ "${free_kb:-0}" -gt 0 ] && [ "$free_kb" -lt 1572864 ]; then
    echo "Warning: less than 1.5 GB of memory is free. Close apps you don't need before the web app builds."
  fi
  echo "Starting the web app on port $WEB_PORT (EXPO_PUBLIC_API_URL=$API_URL, log: logs/web.log)..."
  (cd "$WEB_DIR" && CI=1 EXPO_PUBLIC_API_URL="$API_URL" exec npm run web -- "$EXPO_HOST_FLAG" \
      --port "$WEB_PORT" --max-workers 2) >"$LOG_DIR/web.log" 2>&1 &
  PIDS+=("$!")
  for _ in $(seq 1 120); do port_busy "$WEB_PORT" && break; sleep 1; done
fi

URL="http://localhost:$WEB_PORT/"
[ "$LAN" = 1 ] && URL="http://$LAN_IP:$WEB_PORT/"

# 6. Wait until the app is really ready: the page answers, and its JavaScript bundle is built.
#    Metro opens the port long before the bundle exists, so opening the browser right away
#    used to show an empty or unreachable page. The first build can take a few minutes.
echo "Building the app (the first time can take a few minutes; log: logs/web.log)..."
page_ok=0
for _ in $(seq 1 180); do
  if curl -fsS --max-time 5 "http://127.0.0.1:$WEB_PORT/" -o "$LOG_DIR/index.html" 2>/dev/null; then page_ok=1; break; fi
  sleep 1
done
if [ "$page_ok" = 1 ]; then
  bundle="$(grep -o 'src="/[^"]*\.bundle[^"]*"' "$LOG_DIR/index.html" | head -n1 | sed 's/^src="//; s/"$//; s/&amp;/\&/g')"
  if [ -n "$bundle" ] && curl -fsS --max-time 600 "http://127.0.0.1:$WEB_PORT$bundle" -o /dev/null 2>/dev/null; then
    echo "The app is built."
  else
    echo "The page answers, but the app didn't finish building. See the end of logs/web.log." >&2
  fi
else
  echo "The web app didn't answer on port $WEB_PORT after 3 minutes. See the end of logs/web.log:" >&2
  tail -n 20 "$LOG_DIR/web.log" >&2
fi

opened=0
if [ -n "${DISPLAY:-}${WAYLAND_DISPLAY:-}" ]; then
  for opener in xdg-open gio sensible-browser open; do
    command -v "$opener" >/dev/null 2>&1 || continue
    if [ "$opener" = gio ]; then gio open "$URL" >/dev/null 2>&1 && opened=1
    else "$opener" "$URL" >/dev/null 2>&1 && opened=1
    fi
    [ "$opened" = 1 ] && break
  done
fi

echo
echo "================================================================"
echo "  The Workout App is ready:  $URL"
if [ "$opened" = 1 ]; then
  echo "  It has been opened in your browser."
else
  echo "  Open that address in your browser (it couldn't be opened for you)."
fi
if [ "$LAN" = 1 ]; then
  echo
  echo "  On your phone (same Wi-Fi), in Expo Go: Enter URL manually ->"
  echo "      exp://$LAN_IP:$WEB_PORT"
  echo "  If the phone can't connect and you use ufw:"
  echo "      sudo ufw allow from 192.168.0.0/16 to any port $API_PORT proto tcp"
  echo "      sudo ufw allow from 192.168.0.0/16 to any port $WEB_PORT proto tcp"
else
  echo
  echo "  For your phone, stop this (Ctrl+C) and run:  ./start-workout-app.sh --lan"
fi
echo "================================================================"
echo

if [ "${#PIDS[@]}" -gt 0 ]; then
  echo "Running. Press Ctrl+C to stop."
  wait
fi
