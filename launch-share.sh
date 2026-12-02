#!/usr/bin/env bash
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
"$DIR/start-workout-app.sh" --tunnel --reload
echo ""
read -p "Press Enter to close..."
