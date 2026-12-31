#!/bin/bash
# JARVIS OS (31/12/2026) — la place sur le disque avant et après une installation de Nod (docs/nod.md, « La place sur le disque »).
# Chaque version construit trois images (environ 6 Go en tout) et rien ne les effaçait : le disque s'est rempli le 31/12/2026.
#
#   menage-images.sh menage <version à garder> [version à garder…]   efface les images nod-*:x.y.z des autres versions
#   menage-images.sh place <Mo>                                      refuse (code 1) si le disque a moins que cela de libre
#
# Bornes : seulement nod-server, nod-browser et nod-workspace, étiquette x.y.z ; jamais de force (Docker refuse une image en service) ;
# jamais un volume, un conteneur ni une image d'un autre outil. Une image effacée se reconstruit depuis la source épinglée.
set -uo pipefail
case "${1:-}" in
  menage)
    shift; garder=" "
    for v in "$@"; do [[ "$v" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] && garder+="$v "; done
    [ "$garder" != " " ] || { echo "Ménage : aucune version à garder, rien n'est effacé."; exit 0; }
    docker images --format '{{.Repository}}:{{.Tag}}' | while IFS= read -r i; do
      [[ "$i" =~ ^nod-(server|browser|workspace):([0-9]+\.[0-9]+\.[0-9]+)$ ]] || continue
      [[ "$garder" == *" ${BASH_REMATCH[2]} "* ]] && continue
      if docker rmi "$i" >/dev/null 2>&1 </dev/null; then echo "  effacée : $i"; else echo "  gardée (en service ?) : $i"; fi
    done
    exit 0 ;;
  place)
    [[ "${2:-}" =~ ^[0-9]+$ ]] || { echo "Usage : $0 place <Mo>"; exit 2; }
    d=/var/lib; [ -d /var/lib/containerd ] && d=/var/lib/containerd
    libre=$(df -Pm "$d" | awk 'NR == 2 {print $4}')
    [ "${libre:-0}" -ge "$2" ] || { echo "Disque : ${libre:-?} Mo libres, il en faut $2 pour construire Nod. Rien n'a été installé."; exit 1; }
    echo "  disque : $libre Mo libres" ;;
  *) echo "Usage : $0 menage <version>… | place <Mo>"; exit 2 ;;
esac
