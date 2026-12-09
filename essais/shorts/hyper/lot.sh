#!/bin/sh
# Passe une même étape sur plusieurs Shorts, une ligne de résultat par film, sans rien demander :
#   ./lot.sh <voix|controle|vues|ecoute|rendre> <id> [<id>…]     (ids omis : tous les scripts sauf la planche des mascottes)
#   vues   : images fixes calculées depuis le minutage (0, chaque scène + 1 s, les deux dernières secondes) ;
#   ecoute : relit la voix par transcription et la compare au texte dit (demande CALER, un python avec faster-whisper).
# Fait pour tourner en arrière-plan : la session ne relit que les lignes « id : … » à la fin, pas chaque sortie.
# Mêmes variables que film.sh (SORTIE, PIPER, VOIX, CALER, HYPERFRAMES_BROWSER_PATH).
cd "$(dirname "$0")"
: "${SORTIE:?SORTIE=<dossier de sortie>}"
quoi="$1"; shift
[ $# -eq 0 ] && set -- $(ls scripts | sed 's/\.json$//' | grep -v '^mascottes$')
for id in "$@"; do
  debut=$(date +%s)
  case "$quoi" in
    vues)
      t=$(node -e 'const m=require(process.argv[1]);const t=[0,...m.scenes.slice(1).map(s=>s.t0+1),m.duree-2,m.duree-0.1];console.log(t.map(x=>Math.max(0,x).toFixed(1)).join(","))' "$SORTIE/$id/assets/minutage.json" 2>/dev/null) \
        || { echo "$id : pas de minutage (passer « voix » d'abord)"; continue; }
      r=$(./film.sh "$id" vues "$t" 2>&1 | tail -3 | tr '\n' ' ') ;;
    ecoute)
      : "${CALER:?CALER=<python avec faster-whisper>}"
      r=$("$CALER" ecouter.py "scripts/$id.json" "$SORTIE/$id/assets" 2>&1 | tail -6 | tr '\n' ' ') ;;
    voix|controle|rendre) r=$(./film.sh "$id" "$quoi" 2>&1 | tail -4 | tr '\n' ' ') ;;
    *) echo "étape inconnue : $quoi"; exit 2 ;;
  esac
  echo "$id : $quoi en $(( $(date +%s) - debut )) s · $r"
done
