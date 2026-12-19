#!/usr/bin/env bash

# Starts the Workout App API (port 8000) and the Expo web app (port 8081) on Linux or macOS,
# waits until the app is built, then opens the browser and prints the address.
#
#   ./start-workout-app.sh            loopback only (127.0.0.1:8000 and localhost:8081)
#   ./start-workout-app.sh --reload   restart the API when a .py file in apps/api, Plan templates
#                                     or Exercise library is saved
#   ./start-workout-app.sh --lan      development-only access from a phone on the same Wi-Fi
#                                     (never expose this to the public internet)
#   ./start-workout-app.sh --tunnel   development-only public access from any network (mobile data,
#                                     shared Wi-Fi that blocks devices from seeing each other).
#                                     Both the web app and the API get temporary PUBLIC https addresses
#                                     through Cloudflare quick tunnels (needs cloudflared). Open the
#                                     printed web address in the phone's browser. (Expo Go's own tunnel
#                                     is not used: it is unreliable and kills the web app when it times out.)
#
# Both servers run in this terminal, and their output goes to logs/api.log and logs/web.log.
# Press Ctrl+C to stop both.
#
# Python: uses python3.14 to make .venv314. If python3.14 isn't installed, set WORKOUT_APP_PYTHON,
# for example:  WORKOUT_APP_PYTHON=python3.13 ./start-workout-app.sh   (3.13 passed every test on 27 Nov 2026)
set -euo pipefail

RELOAD=0
LAN=0
TUNNEL=0
for arg in "$@"; do
  case "$arg" in
    --reload) RELOAD=1 ;;
    --lan) LAN=1 ;;
    --tunnel) TUNNEL=1 ;;
    -h|--help) sed -n '2,20p' "$0"; exit 0 ;;
    *) echo "Unknown option: $arg (use --reload, --lan, --tunnel or --help)" >&2; exit 2 ;;
  esac
done

if [ "$LAN" = 1 ] && [ "$TUNNEL" = 1 ]; then
  echo "Use --lan or --tunnel, not both." >&2; exit 2
fi

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
VENV="$ROOT/.venv314"
API_PY="$VENV/bin/python"
WEB_DIR="$ROOT/apps/web"
ADMIN_DIR="$ROOT/apps/admin"
LOG_DIR="$ROOT/logs"
API_PORT=8000
WEB_PORT=8081
ADMIN_PORT=8082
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
# Installed again whenever the list changes, so a package with a security fix is never left behind.
if ! cmp -s "$ROOT/apps/api/requirements.txt" "$VENV/installed-requirements.txt"; then
  echo "Installing API dependencies..."
  "$API_PY" -m pip install -r "$ROOT/apps/api/requirements.txt"
  cp "$ROOT/apps/api/requirements.txt" "$VENV/installed-requirements.txt"
fi

# 2. The app's packages
# npm notes what it installed in node_modules/.package-lock.json; an older note than the list means "install".
if [ ! -d "$WEB_DIR/node_modules" ] || [ "$WEB_DIR/package-lock.json" -nt "$WEB_DIR/node_modules/.package-lock.json" ]; then
  echo "Installing web app dependencies (npm ci)..."
  (cd "$WEB_DIR" && npm ci)
fi
if [ -d "$ADMIN_DIR" ] && { [ ! -d "$ADMIN_DIR/node_modules" ] || [ "$ADMIN_DIR/package-lock.json" -nt "$ADMIN_DIR/node_modules/.package-lock.json" ]; }; then
  echo "Installing admin site dependencies..."
  (cd "$ADMIN_DIR" && npm ci)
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

# 3b. Tunnels (--tunnel): public https addresses through Cloudflare quick tunnels.
# Starts one tunnel for a local port, waits for its address, and sets the named variable.
start_cf_tunnel() { # $1=port  $2=log file  $3=variable to receive the https URL
  local port="$1" log="$2" out="$3" url=""
  : >"$log"
  cloudflared tunnel --no-autoupdate --url "http://127.0.0.1:$port" >"$log" 2>&1 &
  PIDS+=("$!")
  for _ in $(seq 1 45); do
    url="$(grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' "$log" 2>/dev/null | head -n1 || true)"
    [ -n "$url" ] && break
    sleep 1
  done
  printf -v "$out" '%s' "$url"
}

if [ "$TUNNEL" = 1 ]; then
  if ! command -v cloudflared >/dev/null 2>&1; then
    echo "Missing: cloudflared (it gives the app and API temporary public addresses)." >&2
    echo "Install it once on Ubuntu:" >&2
    echo "  curl -L -o /tmp/cloudflared.deb https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb" >&2
    echo "  sudo dpkg -i /tmp/cloudflared.deb" >&2
    exit 1
  fi
  echo "Opening a tunnel for the API (log: logs/tunnel.log)..."
  TUNNEL_API=""
  start_cf_tunnel "$API_PORT" "$LOG_DIR/tunnel.log" TUNNEL_API
  if [ -z "$TUNNEL_API" ]; then
    echo "The API tunnel didn't start. See logs/tunnel.log:" >&2
    tail -n 20 "$LOG_DIR/tunnel.log" >&2
    exit 1
  fi
  API_URL="$TUNNEL_API"
  EXPO_HOST_FLAG="--localhost"
  echo "  Public API URL : $API_URL  (temporary; it stops when you press Ctrl+C)"
fi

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
  WEB_PID="$!"
  PIDS+=("$WEB_PID")
  for _ in $(seq 1 120); do
    port_busy "$WEB_PORT" && break
    if ! kill -0 "$WEB_PID" 2>/dev/null; then
      echo "The web app stopped while starting. The end of logs/web.log:" >&2
      tail -n 15 "$LOG_DIR/web.log" >&2
      exit 1
    fi
    sleep 1
  done
fi

URL="http://localhost:$WEB_PORT/"
[ "$LAN" = 1 ] && URL="http://$LAN_IP:$WEB_PORT/"

# The address Expo Go needs on the same Wi-Fi (--lan).
PHONE_URL=""
[ "$LAN" = 1 ] && PHONE_URL="exp://$LAN_IP:$WEB_PORT"

# 5b. The admin site (laptop, staff only, port 8082)
if [ -d "$ADMIN_DIR" ]; then
  if port_busy "$ADMIN_PORT"; then
    echo "Something is already on port $ADMIN_PORT: reusing it."
  else
    echo "Starting the admin site on port $ADMIN_PORT (log: logs/admin.log)..."
    (cd "$ADMIN_DIR" && VITE_API_URL="$API_URL" exec npm run dev -- --host 127.0.0.1 --port "$ADMIN_PORT") >"$LOG_DIR/admin.log" 2>&1 &
    PIDS+=("$!")
  fi
fi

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

# With --tunnel, expose the built web app itself so it opens in the phone's browser on any network.
if [ "$TUNNEL" = 1 ]; then
  echo "Opening a tunnel for the web app (log: logs/web-tunnel.log)..."
  PUBLIC_WEB_URL=""
  start_cf_tunnel "$WEB_PORT" "$LOG_DIR/web-tunnel.log" PUBLIC_WEB_URL
  if [ -z "$PUBLIC_WEB_URL" ]; then
    echo "The web tunnel didn't start. See logs/web-tunnel.log:" >&2
    tail -n 20 "$LOG_DIR/web-tunnel.log" >&2
  else
    URL="$PUBLIC_WEB_URL"
  fi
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
echo "  Grove is ready:  $URL"
echo "  Grove admin:     http://localhost:$ADMIN_PORT/  (staff only)"
if [ "$opened" = 1 ]; then
  echo "  It has been opened in your browser."
else
  echo "  Open that address in your browser (it couldn't be opened for you)."
fi
if [ "$TUNNEL" = 1 ]; then
  echo
  echo "  On your phone (any network), open this in the browser:"
  echo "      $URL"
  echo "  The app uses the API at $API_URL"
  echo "  Both addresses are public while this runs. Press Ctrl+C when you're done."
  echo "  (For the Expo Go app on the same Wi-Fi instead, use: ./start-workout-app.sh --lan)"
elif [ "$LAN" = 1 ]; then
  echo
  echo "  On your phone (same Wi-Fi), in Expo Go: Enter URL manually ->"
  echo "      $PHONE_URL"
  echo "  If the phone can't connect and you use ufw:"
  LAN_NET="${LAN_IP%.*}.0/24"
  echo "      sudo ufw allow from $LAN_NET to any port $API_PORT proto tcp"
  echo "      sudo ufw allow from $LAN_NET to any port $WEB_PORT proto tcp"
else
  echo
  echo "  For your phone, stop this (Ctrl+C) and run:  ./start-workout-app.sh --lan"
  echo "  (or --tunnel if the phone and this computer can't be on the same network)"
fi
echo "================================================================"
echo

if [ "${#PIDS[@]}" -gt 0 ]; then
  echo "Running. Press Ctrl+C to stop."
  wait
fi
