#!/usr/bin/env bash
# JARVIS OS 0.201.0 — pose la bascule d'IA de l'écosystème (root, depuis /root/rd, relançable) :
#   sudo bash /root/rd/jarvis-os/agents/ia-installer.sh           pose (ou met à jour) la commande, ses unités et /var/lib/jarvis-ia
#   sudo bash /root/rd/jarvis-os/agents/ia-installer.sh etat      ce qui est posé, le dernier état écrit
#   sudo bash /root/rd/jarvis-os/agents/ia-installer.sh retirer   retire la commande et ses unités (le dossier et le choix restent)
set -euo pipefail
ICI="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"; R="${IA_RACINE:-}"
dire() { printf '[ia] %s\n' "$*"; }
[ -n "$R" ] || [ "$(id -u)" = 0 ] || { dire "à lancer par root."; exit 1; }
case "$ICI" in /opt/rd/*) dire "les kits se lancent depuis /root/rd, jamais depuis /opt/rd."; exit 1 ;; esac
lancer() { if [ -n "$R" ]; then printf 'SIMULÉ : %s\n' "$*"; else "$@"; fi; }
case "${1:-poser}" in
  poser)
    id jarvis >/dev/null 2>&1 || [ -n "$R" ] || { dire "l'utilisateur jarvis n'existe pas."; exit 1; }
    install -d -m 0755 "$R/var/lib/jarvis-ia" "$R/usr/local/sbin" "$R/etc/systemd/system"
    [ -n "$R" ] || chown jarvis:jarvis /var/lib/jarvis-ia
    install -m 0755 "$ICI/ia-basculer" "$R/usr/local/sbin/ia-basculer"
    install -m 0644 "$ICI/ia-basculer.path" "$ICI/ia-basculer.service" "$R/etc/systemd/system/"
    lancer systemctl daemon-reload; lancer systemctl enable --now ia-basculer.path
    dire "Posé. JARVIS écrit son choix dans /var/lib/jarvis-ia/ecosysteme.json au prochain redémarrage (systemctl restart jarvis), puis à chaque choix." ;;
  etat)
    dire "commande : $( [ -x "$R/usr/local/sbin/ia-basculer" ] && echo posée || echo absente ) ; surveillance : $(systemctl is-active ia-basculer.path 2>/dev/null || echo inconnue)"
    [ -f "$R/var/lib/jarvis-ia/etat.json" ] && cat "$R/var/lib/jarvis-ia/etat.json" || dire "aucun état écrit." ;;
  retirer)
    lancer systemctl disable --now ia-basculer.path || true
    rm -f "$R/usr/local/sbin/ia-basculer" "$R/etc/systemd/system/ia-basculer.path" "$R/etc/systemd/system/ia-basculer.service"
    lancer systemctl daemon-reload; dire "Retiré (le dossier /var/lib/jarvis-ia et le dernier choix restent)." ;;
  *) dire "usage : ia-installer.sh [poser|etat|retirer]"; exit 2 ;;
esac
