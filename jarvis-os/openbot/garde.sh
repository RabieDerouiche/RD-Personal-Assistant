#!/bin/bash
# JARVIS OS 0.161.0 — le garde des routines d'OpenBot (garde.py) : installé en root, il lit la base d'OpenBot en lecture seule toutes
# les 10 minutes et dépose un avis que JARVIS pousse une fois (routine, routine de canal ou flux nouveau ou changé, pas par JARVIS).
# Usage (depuis /root/rd, jamais /opt/rd) :
#   sudo bash jarvis-os/openbot/garde.sh installer   copie le garde, pose la minuterie, premier passage = référence (aucun avis)
#   sudo bash jarvis-os/openbot/garde.sh etat        les routines et flux vus, la minuterie, le dernier passage
#   sudo bash jarvis-os/openbot/garde.sh passer      un passage tout de suite (avis s'il y a du nouveau ; relevé d'usage réécrit)
#   sudo bash jarvis-os/openbot/garde.sh usage       le relevé d'usage (des nombres par jour et par agent), affiché sans rien écrire
#   sudo bash jarvis-os/openbot/garde.sh retirer     retour arrière : minuterie, service, garde et référence retirés
# Banc : essais/openbot/kit.test.sh (OPENBOT_BANC=1 : rien de systemd, chemins du banc).
set -euo pipefail
ICI=$(cd "$(dirname "$0")" && pwd)
LIB=${OPENBOT_GARDE_LIB:-/usr/local/lib/openbot-garde}
UNIT=${OPENBOT_GARDE_UNIT:-/etc/systemd/system}
ETAT_DIR=${OPENBOT_GARDE_DIR:-/var/lib/openbot-garde}
USAGE_DIR=${OPENBOT_USAGE_DIR:-/var/lib/openbot-usage}   # 0.183.0 : le relevé d'usage (des nombres), lu par JARVIS
BANC=${OPENBOT_BANC:-}
[ -n "$BANC" ] || [ "$(id -u)" = 0 ] || { echo "À lancer en root (sudo)."; exit 1; }
case "$ICI" in /opt/rd/*) echo "Lance le kit depuis /root/rd, jamais depuis /opt/rd."; exit 1 ;; esac

installer() {
  command -v python3 >/dev/null || { echo "python3 manque."; exit 1; }
  if [ -n "$BANC" ]; then install -d -m 0755 "$LIB"; else install -d -o root -g root -m 0755 "$LIB"; fi   # au banc (CI sans root) : pas de propriétaire imposé
  install -o root -g root -m 0755 "$ICI/garde.py" "$LIB/garde.py" 2>/dev/null || install -m 0755 "$ICI/garde.py" "$LIB/garde.py"
  if [ -z "$BANC" ]; then
    printf '[Unit]\nDescription=JARVIS OS : garde des routines d OpenBot (lecture seule)\n\n[Service]\nType=oneshot\nExecStart=/usr/bin/python3 -I %s/garde.py passer\nNoNewPrivileges=yes\nProtectSystem=strict\nReadWritePaths=%s %s /var/lib/hermes-relance-avis\nReadOnlyPaths=/var/lib/openbot\nPrivateTmp=yes\nPrivateNetwork=yes\n' "$LIB" "$ETAT_DIR" "$USAGE_DIR" > "$UNIT/openbot-garde.service"
    printf '[Unit]\nDescription=JARVIS OS : garde des routines d OpenBot, toutes les 10 minutes\n\n[Timer]\nOnBootSec=5min\nOnUnitActiveSec=10min\n\n[Install]\nWantedBy=timers.target\n' > "$UNIT/openbot-garde.timer"
    install -d -o root -g root -m 0700 "$ETAT_DIR"
    if id jarvis >/dev/null 2>&1; then install -d -o root -g "$(id -gn jarvis)" -m 0750 "$USAGE_DIR"; else install -d -o root -g root -m 0750 "$USAGE_DIR"; fi
    if id jarvis >/dev/null 2>&1; then install -d -o root -g "$(id -gn jarvis)" -m 0750 /var/lib/hermes-relance-avis; else install -d -o root -g root -m 0750 /var/lib/hermes-relance-avis; fi
    systemctl daemon-reload
  fi
  python3 -I "$LIB/garde.py" passer
  [ -n "$BANC" ] || systemctl enable --now openbot-garde.timer
  echo "Garde installé. Retour arrière : sudo bash $ICI/garde.sh retirer"
}

case "${1:-}" in
installer) installer ;;
passer) python3 -I "$LIB/garde.py" passer ;;
usage) python3 -I "$LIB/garde.py" usage ;;
etat)
  if [ -f "$LIB/garde.py" ]; then python3 -I "$LIB/garde.py" etat; else echo "Garde pas installé."; fi
  [ -n "$BANC" ] || { systemctl is-active openbot-garde.timer 2>/dev/null | sed 's/^/minuterie : /'; systemctl show openbot-garde.service -p ExecMainExitTimestamp,Result 2>/dev/null; } ;;
retirer)
  [ -n "$BANC" ] || { systemctl disable --now openbot-garde.timer 2>/dev/null || true; rm -f "$UNIT/openbot-garde.service" "$UNIT/openbot-garde.timer"; systemctl daemon-reload; }
  rm -rf "$LIB" "$ETAT_DIR" "$USAGE_DIR"
  echo "Garde retiré (OpenBot et les avis déjà déposés ne sont pas touchés)." ;;
*) echo "Usage : sudo bash $0 installer|etat|passer|usage|retirer"; exit 1 ;;
esac
