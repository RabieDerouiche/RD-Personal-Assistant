#!/usr/bin/env bash
# JARVIS OS (19/12/2026) — pose les mises à jour d'agents faites par le serveur (root, depuis /root/rd, relançable) :
#   sudo bash /root/rd/jarvis-os/agents/agents-maj-installer.sh           pose (ou met à jour) la commande et son minuteur
#   sudo bash /root/rd/jarvis-os/agents/agents-maj-installer.sh etat      ce qui est posé, le dernier résultat
#   sudo bash /root/rd/jarvis-os/agents/agents-maj-installer.sh retirer   retire la commande et son minuteur (les résultats restent)
# Ce que fait la commande et ses garde-fous : l'en-tête de jarvis-os/agents/agents-maj ; doc : docs/jarvis-os-reprise.md, « Mises à jour des agents ».
set -euo pipefail
ICI="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"; R="${MAJ_RACINE:-}"
dire() { printf '[agents-maj] %s\n' "$*"; }
[ -n "$R" ] || [ "$(id -u)" = 0 ] || { dire "à lancer par root."; exit 1; }
case "$ICI" in /opt/rd/*) dire "les kits se lancent depuis /root/rd, jamais depuis /opt/rd."; exit 1 ;; esac
lancer() { if [ -n "$R" ]; then printf 'SIMULÉ : %s\n' "$*"; else "$@"; fi; }
case "${1:-poser}" in
  poser)
    [ -n "$R" ] || git -C /root/rd rev-parse --git-dir >/dev/null 2>&1 || { dire "/root/rd n'est pas un clone git."; exit 1; }
    install -d -m 0755 "$R/var/lib/jarvis-agents-maj" "$R/usr/local/sbin" "$R/etc/systemd/system"
    install -m 0755 "$ICI/agents-maj" "$R/usr/local/sbin/agents-maj"
    install -m 0644 "$ICI/agents-maj.service" "$ICI/agents-maj.timer" "$R/etc/systemd/system/"
    lancer systemctl daemon-reload; lancer systemctl enable --now agents-maj.timer
    dire "Posé : toutes les 15 minutes, une demande « prête » dans JARVIS est installée (OpenBot, Nod ; version seule)." ;;
  etat)
    dire "commande : $( [ -x "$R/usr/local/sbin/agents-maj" ] && echo posée || echo absente ) ; minuteur : $(systemctl is-active agents-maj.timer 2>/dev/null || echo inconnu)"
    [ -f "$R/var/lib/jarvis-agents-maj/resultats.json" ] && cat "$R/var/lib/jarvis-agents-maj/resultats.json" || dire "aucun résultat écrit." ;;
  retirer)
    lancer systemctl disable --now agents-maj.timer || true
    rm -f "$R/usr/local/sbin/agents-maj" "$R/etc/systemd/system/agents-maj.service" "$R/etc/systemd/system/agents-maj.timer"
    lancer systemctl daemon-reload; dire "Retiré (les résultats restent dans /var/lib/jarvis-agents-maj)." ;;
  *) dire "usage : agents-maj-installer.sh [poser|etat|retirer]"; exit 2 ;;
esac
