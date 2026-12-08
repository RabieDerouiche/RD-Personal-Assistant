#!/bin/sh
# Fabrique un Short avec HyperFrames : ./film.sh <id> [vues|rendre] [instants séparés par des virgules]
#   sans second mot : monte le projet et passe le contrôle (lint, exécution, mise en page, contraste) ;
#   vues   : en plus, des images fixes aux instants donnés, rangées sur des planches ($SORTIE/<id>-vues/) ;
#   rendre : capture la première image, la pose en fondu à la fin (boucle), contrôle, puis rend $SORTIE/<id>.mp4.
# Demande : SORTIE (dossier hors du dépôt), et la voix déjà passée : DEST=$SORTIE/<id>/assets node ../motion/voix.mjs scripts/<id>.json
# Rien ne part chez HeyGen : télémétrie coupée, jamais `share`, `publish`, `cloud`, `feedback` ni `events`.
set -e
cd "$(dirname "$0")"
: "${SORTIE:?SORTIE=<dossier de sortie>}"
export SORTIE HYPERFRAMES_NO_TELEMETRY=1 DO_NOT_TRACK=1 HYPERFRAMES_NO_UPDATE_CHECK=1 HYPERFRAMES_NO_AUTO_INSTALL=1 HYPERFRAMES_SKIP_SKILLS=1
ICI="$(pwd)"; HF="$ICI/node_modules/.bin/hyperframes"; id="$1"; quoi="${2:-controle}"
controle() { (cd "$SORTIE/$id" && "$HF" check --json 2>/dev/null) | node "$ICI/lire-controle.mjs"; }
node monter.mjs "$id"
case "$quoi" in
  vues) controle || true; rm -rf "$SORTIE/$id-vues"; (cd "$SORTIE/$id" && "$HF" snapshot --at "$3" --no-end -o "$SORTIE/$id-vues" >/dev/null 2>&1); ls "$SORTIE/$id-vues" | grep contact ;;
  rendre)
    (cd "$SORTIE/$id" && "$HF" snapshot --at 0 --no-end -o "$SORTIE/$id-zero" >/dev/null 2>&1) && cp "$SORTIE/$id-zero/frame-00-at-0s.png" "$SORTIE/$id/assets/boucle.png"
    node monter.mjs "$id" --boucle; controle
    debut=$(date +%s); (cd "$SORTIE/$id" && "$HF" render --quality delivery -o "$SORTIE/$id.mp4" >"$SORTIE/$id-rendu.log" 2>&1)
    echo "$id : rendu en $(( $(date +%s) - debut )) s → $SORTIE/$id.mp4" ;;
  *) controle ;;
esac
