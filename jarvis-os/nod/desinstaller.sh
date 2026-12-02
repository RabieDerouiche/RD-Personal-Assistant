#!/bin/bash
# JARVIS OS — retirer Nod du serveur (docs/nod.md). Hermes, JARVIS et le reste ne changent pas.
#   sudo bash /root/rd/jarvis-os/nod/desinstaller.sh          arrête Nod et le pont, garde les données (volumes)
#   sudo bash /root/rd/jarvis-os/nod/desinstaller.sh --tout   efface aussi les données de Nod, le pont et Docker
set -uo pipefail
[ "$(id -u)" = 0 ] || { echo "À lancer en root : sudo bash $0"; exit 1; }
ICI=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
SH=/opt/nod/src/deployment/self-host
DC=(docker compose --project-directory "$SH" --file "$SH/compose.yaml" --file "$ICI/compose.jarvis.yaml" --env-file "$SH/.env")
systemctl disable -q --now nod-ocp 2>/dev/null || true
if [ "${1:-}" = --tout ]; then
  [ -f "$SH/.env" ] && "${DC[@]}" down --volumes --remove-orphans 2>/dev/null || true
  systemctl disable -q nod-ocp-nft 2>/dev/null; nft delete table inet nod_ocp 2>/dev/null
  rm -f /etc/systemd/system/nod-ocp.service /etc/systemd/system/nod-ocp-nft.service; systemctl daemon-reload
  ufw delete allow in on br-nod-ocp to 172.31.250.1 port 3456 proto tcp >/dev/null 2>&1 || true
  rm -rf /opt/nod /etc/nod
  id nod-ocp >/dev/null 2>&1 && userdel -r nod-ocp 2>/dev/null
  echo "Nod effacé. Docker reste installé (apt-get purge docker.io docker-compose-v2 docker-buildx pour l'enlever)."
else
  [ -f "$SH/.env" ] && "${DC[@]}" down 2>/dev/null || true
  echo "Nod arrêté ; ses données restent (relancer : install.sh)."
fi
