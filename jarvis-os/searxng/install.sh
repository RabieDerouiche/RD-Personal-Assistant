#!/bin/bash
# JARVIS OS — la recherche web privée (0.149.0, docs/searxng.md) : SearXNG dans un conteneur lié à 127.0.0.1:8890, que seul JARVIS
# interroge (outil MCP web_rechercher, au veilleur seulement). Lancé par root DEPUIS /root/rd (jamais /opt/rd) :
#   bash /root/rd/jarvis-os/searxng/install.sh installer | etat | essai | desinstaller
# granian (le serveur web de SearXNG) écoute en IPv6 par défaut : le réseau Docker par défaut n'en a pas (vu le 3/12, redémarrages en boucle) ;
# GRANIAN_HOST=0.0.0.0 dans le conteneur. Garde-fous : port publié sur 127.0.0.1 seulement ; 384 Mo de mémoire au plus ; pas de nouveaux privilèges ; journaux Docker bornés ;
# clé secrète tirée au sort ici, gardée dans /etc/jarvis-searxng/env (root 600), jamais dans le dépôt ni dans une sortie.
set -euo pipefail
ICI="$(cd "$(dirname "$0")" && pwd)"
. "$ICI/versions.conf"
E=/etc/jarvis-searxng
N=jarvis-searxng
essai() {
  local r; r=$(curl -fsS --max-time 20 "http://127.0.0.1:$SEARXNG_PORT/search?q=wikipedia&format=json&language=fr" 2>&1 || true)
  printf '%s' "$r" | python3 -c 'import json,sys; d=json.load(sys.stdin); n=len(d.get("results",[])); print("SearXNG répond :", n, "résultats"); sys.exit(0 if n else 1)' 2>/dev/null \
    || { echo "SearXNG ne répond pas comme attendu : $(printf '%s' "$r" | head -c 200)" >&2; return 1; }
}
case "${1:-etat}" in
  installer)
    [ "$(id -u)" = 0 ] || { echo "À lancer par root." >&2; exit 1; }
    case "$ICI" in /opt/rd/*) echo "Lance ce kit depuis /root/rd, pas depuis /opt/rd." >&2; exit 1;; esac
    command -v docker >/dev/null || { echo "Docker absent (installé avec Nod) : rien fait." >&2; exit 1; }
    install -d -m 755 "$E"
    install -m 644 "$ICI/settings.yml" "$E/settings.yml"
    if [ ! -s "$E/env" ]; then umask 077; printf 'SEARXNG_SECRET=%s\n' "$(openssl rand -hex 32)" > "$E/env"; fi
    chmod 600 "$E/env"
    docker pull -q "$SEARXNG_IMAGE" >/dev/null
    docker rm -f "$N" >/dev/null 2>&1 || true
    docker run -d --name "$N" --restart unless-stopped -p "127.0.0.1:$SEARXNG_PORT:8080" --memory 384m --memory-swap 384m \
      --security-opt no-new-privileges -e GRANIAN_HOST=0.0.0.0 --env-file "$E/env" -v "$E/settings.yml:/etc/searxng/settings.yml:ro" \
      --log-driver local --log-opt max-size=2m --log-opt max-file=2 "$SEARXNG_IMAGE" >/dev/null
    for i in $(seq 1 30); do essai >/dev/null 2>&1 && break; sleep 2; done
    essai
    ss -ltn "( sport = :$SEARXNG_PORT )" | grep -q "127.0.0.1:$SEARXNG_PORT" && echo "Port $SEARXNG_PORT sur 127.0.0.1 seulement." ;;
  etat)
    docker ps -a --filter "name=^$N\$" --format '{{.Names}} {{.Status}} {{.Image}}' || true
    docker stats --no-stream --format '{{.Name}} {{.MemUsage}}' "$N" 2>/dev/null || true
    ss -ltn "( sport = :$SEARXNG_PORT )" 2>/dev/null | tail -n +2 || true ;;
  essai) essai ;;
  desinstaller)
    [ "$(id -u)" = 0 ] || { echo "À lancer par root." >&2; exit 1; }
    docker rm -f "$N" >/dev/null 2>&1 || true
    docker image rm "$SEARXNG_IMAGE" >/dev/null 2>&1 || true
    rm -rf "$E"
    echo "SearXNG retiré (JARVIS rend « pas installée » à web_rechercher)." ;;
  *) echo "Usage : $0 installer | etat | essai | desinstaller" >&2; exit 1 ;;
esac
