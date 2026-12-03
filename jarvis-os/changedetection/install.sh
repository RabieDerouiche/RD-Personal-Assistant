#!/bin/bash
# JARVIS OS — les pages surveillées (0.152.0, docs/pages-surveillees.md) : changedetection.io dans un conteneur lié à 127.0.0.1:5055, qui lit
# les pages SANS navigateur ; JARVIS (pages.mjs) lui confie les pages et lit ce qui change. Lancé par root DEPUIS /root/rd (jamais /opt/rd) :
#   bash /root/rd/jarvis-os/changedetection/install.sh installer | etat | essai | desinstaller
# Garde-fous : port sur 127.0.0.1 seulement ; 384 Mo au plus ; 2 lectures de front ; pas de nouveaux privilèges ; journaux bornés.
# La clé d'API (créée par changedetection.io au premier démarrage) est recopiée dans /etc/jarvis-changedetection/jarvis.env (root 600),
# lue par systemd pour JARVIS (jarvis.service.d/changedetection.conf, sans secret) ; jamais affichée, jamais dans le dépôt.
# Les pages d'exemple que changedetection.io crée au premier démarrage sont retirées (une seule fois).
set -euo pipefail
ICI="$(cd "$(dirname "$0")" && pwd)"
. "$ICI/versions.conf"
E=/etc/jarvis-changedetection
N=jarvis-changedetection
D=/etc/systemd/system/jarvis.service.d/changedetection.conf
cle() { docker exec "$N" python3 -c "import json;print(json.load(open('/datastore/changedetection.json'))['settings']['application']['api_access_token'])"; }
essai() {
  local k; k=$(cle 2>/dev/null) || { echo "changedetection.io ne tourne pas." >&2; return 1; }
  local n; n=$(curl -fsS --max-time 10 -H "x-api-key: $k" "http://127.0.0.1:$CD_PORT/api/v1/watch" | python3 -c 'import json,sys; print(len(json.load(sys.stdin)))') \
    || { echo "L'API de changedetection.io ne répond pas." >&2; return 1; }
  echo "changedetection.io répond : $n page(s) surveillée(s)."
}
case "${1:-etat}" in
  installer)
    [ "$(id -u)" = 0 ] || { echo "À lancer par root." >&2; exit 1; }
    case "$ICI" in /opt/rd/*) echo "Lance ce kit depuis /root/rd, pas depuis /opt/rd." >&2; exit 1;; esac
    command -v docker >/dev/null || { echo "Docker absent (installé avec Nod) : rien fait." >&2; exit 1; }
    install -d -m 700 "$E"
    docker pull -q "$CD_IMAGE" >/dev/null
    docker rm -f "$N" >/dev/null 2>&1 || true
    docker run -d --name "$N" --restart unless-stopped -p "127.0.0.1:$CD_PORT:5000" --memory 384m --memory-swap 384m \
      --security-opt no-new-privileges -e FETCH_WORKERS=2 -e LOGGER_LEVEL=WARNING -v jarvis-changedetection:/datastore \
      --log-driver local --log-opt max-size=2m --log-opt max-file=2 "$CD_IMAGE" >/dev/null
    for i in $(seq 1 45); do curl -fsS -o /dev/null --max-time 3 "http://127.0.0.1:$CD_PORT/" 2>/dev/null && cle >/dev/null 2>&1 && break; sleep 2; done
    K=$(cle)
    [ ${#K} -ge 20 ] || { echo "Clé d'API introuvable dans changedetection.io." >&2; exit 1; }
    if [ ! -f "$E/exemples-retires" ]; then
      for u in $(curl -fsS -H "x-api-key: $K" "http://127.0.0.1:$CD_PORT/api/v1/watch" | python3 -c 'import json,sys; print(" ".join(json.load(sys.stdin).keys()))'); do
        curl -fsS -o /dev/null -X DELETE -H "x-api-key: $K" "http://127.0.0.1:$CD_PORT/api/v1/watch/$u"; done
      touch "$E/exemples-retires"
    fi
    umask 077; printf 'JARVIS_CD_URL=http://127.0.0.1:%s\nJARVIS_CD_TOKEN=%s\n' "$CD_PORT" "$K" > "$E/jarvis.env.tmp"; mv "$E/jarvis.env.tmp" "$E/jarvis.env"; chmod 600 "$E/jarvis.env"
    if [ -d /etc/systemd/system/jarvis.service.d ] || [ -f /etc/systemd/system/jarvis.service ]; then
      install -d -m 755 /etc/systemd/system/jarvis.service.d
      printf '[Service]\n# 0.152.0 : les pages surveillées (changedetection.io) ; la clé est dans ce fichier root 600\nEnvironmentFile=-%s/jarvis.env\n' "$E" > "$D"; chmod 644 "$D"
      systemctl daemon-reload; echo "JARVIS lira la clé à son prochain redémarrage (systemctl restart jarvis)."
    fi
    essai ;;
  etat)
    docker ps -a --filter "name=^$N\$" --format '{{.Names}} {{.Status}} {{.Image}}' || true
    docker stats --no-stream --format '{{.Name}} {{.MemUsage}}' "$N" 2>/dev/null || true
    [ -f "$D" ] && echo "Drop-in : $D" || echo "Drop-in absent" ;;
  essai) essai ;;
  desinstaller)
    [ "$(id -u)" = 0 ] || { echo "À lancer par root." >&2; exit 1; }
    docker rm -f "$N" >/dev/null 2>&1 || true
    docker volume rm jarvis-changedetection >/dev/null 2>&1 || true
    docker image rm "$CD_IMAGE" >/dev/null 2>&1 || true
    rm -rf "$E"; rm -f "$D"; systemctl daemon-reload 2>/dev/null || true
    echo "changedetection.io retiré ; redémarrer jarvis pour qu'il l'oublie (l'écran dira « pas installé »)." ;;
  *) echo "Usage : $0 installer | etat | essai | desinstaller" >&2; exit 1 ;;
esac
