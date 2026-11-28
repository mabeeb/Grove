#!/usr/bin/env bash
# Makes the offline copy of the design screens on Linux or macOS (added 27 Nov 2026; the Linux twin
# of refresh_download.ps1 and shots.ps1, which are Windows-only).
#
#   "Design source/tools/refresh_download.sh"
#
# It runs export.py, takes a screenshot of every screen with headless Chrome or Chromium, prints the
# PDF, and writes "Workout App UI UX (<date>).zip" (open its index.html) and "Workout App UI UX
# (<date>).pdf" to the project folder. Git ignores both. Needs: python3, zip, and google-chrome,
# chromium or chromium-browser (or set CHROME=/path/to/chrome).
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT="$(cd "$HERE/../.." && pwd)"
EXPORT="${WORKOUT_APP_EXPORT_DIR:-$PROJECT/build/ui-export}"
ROOT="$EXPORT/Workout App UI UX"
DATE="${WORKOUT_APP_EXPORT_DATE:-$(date '+%-d %b %Y')}"
LANES="${LANES:-6}"

CHROME="${CHROME:-}"
if [ -z "$CHROME" ]; then
  for c in google-chrome chromium chromium-browser google-chrome-stable; do
    if command -v "$c" >/dev/null 2>&1; then CHROME="$c"; break; fi
  done
fi
[ -n "$CHROME" ] || { echo "Install Google Chrome or Chromium, or set CHROME=/path/to/chrome." >&2; exit 1; }
command -v zip >/dev/null 2>&1 || { echo "Install zip (for example: sudo apt install zip)." >&2; exit 1; }

echo "1/4 Exporting the pages..."
WORKOUT_APP_EXPORT_DIR="$EXPORT" WORKOUT_APP_EXPORT_DATE="$DATE" python3 -I "$HERE/export.py" >/dev/null

echo "2/4 Taking screenshots with $CHROME ($LANES at a time)..."
mkdir -p "$ROOT/images"
shot() {
  local name="$1" w="$2" h="$3"
  local prof
  prof="$(mktemp -d)"
  "$CHROME" --headless=new --no-sandbox --disable-gpu --hide-scrollbars --no-first-run \
    --no-default-browser-check --user-data-dir="$prof" --window-size="$w,$h" \
    --virtual-time-budget=4000 --screenshot="$ROOT/images/$name.png" \
    "file://$ROOT/screens/$name.html?shot=1" >/dev/null 2>&1 || true
  rm -rf "$prof"
}
export -f shot
export CHROME ROOT
tr '|' ' ' <"$EXPORT/shots.txt" | xargs -P "$LANES" -n 3 bash -c 'shot "$@"' _
total="$(grep -c '' "$EXPORT/shots.txt")"
made="$(find "$ROOT/images" -name '*.png' | wc -l)"
echo "    $made of $total screenshots made."

echo "3/4 Printing the PDF..."
cp "$EXPORT/print.html" "$ROOT/print.html"
PDF="$ROOT/Workout App UI UX.pdf"
prof="$(mktemp -d)"
"$CHROME" --headless=new --no-sandbox --disable-gpu --no-first-run --user-data-dir="$prof" \
  --no-pdf-header-footer --virtual-time-budget=20000 --print-to-pdf="$PDF" \
  "file://$ROOT/print.html" >/dev/null 2>&1 || true
rm -rf "$prof" "$ROOT/print.html"
[ -s "$PDF" ] || { echo "The PDF wasn't made." >&2; exit 1; }

echo "4/4 Zipping..."
ZIP="$PROJECT/Workout App UI UX ($DATE).zip"
rm -f "$ZIP"
(cd "$EXPORT" && zip -qr "$ZIP" "Workout App UI UX")
cp "$PDF" "$PROJECT/Workout App UI UX ($DATE).pdf"
echo "Done: $(du -h "$ZIP" | cut -f1) zip and $(du -h "$PROJECT/Workout App UI UX ($DATE).pdf" | cut -f1) PDF in the project folder."
[ "$made" = "$total" ] || { echo "Warning: $((total - made)) screenshots are missing." >&2; exit 1; }
