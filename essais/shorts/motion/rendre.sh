#!/usr/bin/env bash
# Rend un ou plusieurs Shorts en pleine taille, puis tire la planche de contrôle de chaque vidéo rendue.
#   ./rendre.sh <dossier de sortie> <id> [<id>…]      (les voix doivent être passées avant : voix.mjs)
set -euo pipefail
cd "$(dirname "$0")"
SORTIE="$1"; shift
NAV="${NAVIGATEUR:-/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell}"
mkdir -p "$SORTIE" out
for id in "$@"; do
  debut=$(date +%s)
  npx remotion render src/index.jsx "$id" "$SORTIE/$id.mp4" --browser-executable="$NAV" --codec=h264 --crf=18 --concurrency=4 --log=error
  VIDEO="$SORTIE/$id.mp4" node planche.mjs "$id" 1.5 >/dev/null
  echo "$id : rendu en $(( $(date +%s) - debut )) s → $SORTIE/$id.mp4 ; planche out/$id-planche.jpg"
done
