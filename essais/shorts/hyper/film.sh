#!/bin/sh
# Fabrique un Short avec HyperFrames : ./film.sh <id> [vues|rendre] [instants séparés par des virgules]
#   sans second mot : monte le projet et passe le contrôle (lint, exécution, mise en page, contraste) ;
#   vues   : en plus, des images fixes aux instants donnés, rangées sur des planches ($SORTIE/<id>-vues/) ;
#   rendre : capture la première image, la pose en fondu à la fin (boucle), contrôle, puis rend $SORTIE/<id>.mp4 ;
#   niveau : ramène le son de $SORTIE/<id>.mp4 à -16 LUFS sans dépasser -1 dB en crête (fait aussi à la fin de « rendre »).
#   voix   : dit le script (Piper : PIPER, VOIX) puis cale chaque mot sur la voix réelle (CALER = un python qui a faster-whisper) ;
#            sans CALER, les mots restent répartis au nombre de lettres (0,2 s d'écart en moyenne, jusqu'à 1 s : mesuré).
# Demande : SORTIE (dossier hors du dépôt), et la voix passée avant le montage (« voix »).
# Rien ne part chez HeyGen : télémétrie coupée, jamais `share`, `publish`, `cloud`, `feedback` ni `events`.
set -e
cd "$(dirname "$0")"
: "${SORTIE:?SORTIE=<dossier de sortie>}"
export SORTIE HYPERFRAMES_NO_TELEMETRY=1 DO_NOT_TRACK=1 HYPERFRAMES_NO_UPDATE_CHECK=1 HYPERFRAMES_NO_AUTO_INSTALL=1 HYPERFRAMES_SKIP_SKILLS=1
ICI="$(pwd)"; HF="$ICI/node_modules/.bin/hyperframes"; id="$1"; quoi="${2:-controle}"
controle() { (cd "$SORTIE/$id" && "$HF" check --json 2>/dev/null) | node "$ICI/lire-controle.mjs"; }
niveau() {
  m=$(ffmpeg -hide_banner -i "$SORTIE/$id.mp4" -vn -af ebur128=peak=true -f null - 2>&1 | tail -12)
  i=$(echo "$m" | grep -o 'I: *[-0-9.]* LUFS' | grep -o '[-0-9.]*' | head -1); p=$(echo "$m" | grep -o 'Peak: *[-0-9.]* dBFS' | grep -o '[-0-9.]*' | head -1)
  g=$(node -e "console.log(Math.min(-16 - ($i), -1 - ($p)).toFixed(1))")
  ffmpeg -v error -y -i "$SORTIE/$id.mp4" -c:v copy -af "volume=${g}dB" -c:a aac -b:a 192k -movflags +faststart "$SORTIE/$id-niveau.mp4" && mv "$SORTIE/$id-niveau.mp4" "$SORTIE/$id.mp4"
  echo "$id : son à $i LUFS, crête $p dB, gain $g dB"
}
[ "$quoi" = niveau ] && { niveau; exit 0; }
if [ "$quoi" = voix ]; then
  (cd ../motion && DEST="$SORTIE/$id/assets" node voix.mjs "$ICI/scripts/$id.json")
  if [ -n "$CALER" ]; then "$CALER" "$ICI/caler.py" "$SORTIE/$id/assets"; else echo "$id : mots non calés sur la voix (CALER absent)"; fi
  exit 0
fi
node monter.mjs "$id"
case "$quoi" in
  vues) controle || true; rm -rf "$SORTIE/$id-vues"; (cd "$SORTIE/$id" && "$HF" snapshot --at "$3" --no-end -o "$SORTIE/$id-vues" >/dev/null 2>&1); ls "$SORTIE/$id-vues" | grep contact ;;
  rendre)
    (cd "$SORTIE/$id" && "$HF" snapshot --at 0 --no-end -o "$SORTIE/$id-zero" >/dev/null 2>&1) && cp "$SORTIE/$id-zero/frame-00-at-0s.png" "$SORTIE/$id/assets/boucle.png"
    node monter.mjs "$id" --boucle; controle
    debut=$(date +%s); (cd "$SORTIE/$id" && "$HF" render --quality delivery -o "$SORTIE/$id.mp4" >"$SORTIE/$id-rendu.log" 2>&1)
    niveau; echo "$id : rendu en $(( $(date +%s) - debut )) s → $SORTIE/$id.mp4" ;;
  *) controle ;;
esac
