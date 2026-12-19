#!/bin/bash
# JARVIS OS — « Serveur Codex » : le pendant de « Serveur JARVIS » (service jarvis-rc, Claude Code en Remote Control) pour Codex.
# Codex tourne ICI, en root, dans /root/serveur ; « codex remote-control » le signale au compte ChatGPT de root, et le serveur
# apparaît dans l'espace Codex de l'app ChatGPT (iPhone), comme « Serveur JARVIS » dans l'app Claude. Aucun Mac ni PC en relais.
#
#   sudo bash /root/rd/jarvis-os/codex-serveur/install.sh installer      (après la connexion de root, voir plus bas)
#   sudo bash /root/rd/jarvis-os/codex-serveur/install.sh etat           (lecture seule)
#   sudo bash /root/rd/jarvis-os/codex-serveur/install.sh retirer --oui  (retour arrière ; garde /root/.codex, AGENTS.md, le journal)
#
# Prérequis : root connecté à SON abonnement ChatGPT, une fois : « codex login --device-auth » (lien et code d'appareil,
# autorisés d'abord dans les réglages de sécurité de ChatGPT) ; jamais de clé d'API (OPENAI_API_KEY, CODEX_API_KEY retirées).
# Cette connexion est à root seul : ce n'est pas celle que JARVIS partage aux outils (ia-partager), et rien ne la copie ailleurs.
# Deux administrateurs : un verrou (/root/serveur/VERROU) et un journal signé (/root/serveur/journal-admin.md), décrits dans
# AGENTS.md. Le kit ne remplace jamais un AGENTS.md déjà là (celui du dossier de transmission, demande nᵒ 30, prime).
#
# Banc : bash essais/codex-serveur/kit.test.sh (CX_RACINE et CX_SIMULER : rien de réel n'est touché).
# Pas vérifié avant le premier passage réel : que l'app ChatGPT montre un hôte Linux lancé par la CLI (la doc d'OpenAI ne cite
# que l'app de bureau macOS et Windows ; la CLI 0.178.0 a pourtant « remote-control start | stop | pair ») ; le mode d'accord
# (chaque commande demandée sur le téléphone, comme --permission-mode default chez Claude).
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive

KIT=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
ICI=${CX_ICI:-$KIT}
R=${CX_RACINE:-}; SIMU=${CX_SIMULER:-}
CODEX=${CX_CODEX:-/usr/bin/codex}
DOS=$R/root/serveur
UNITE=$R/etc/systemd/system/codex-rc.service

dire() { printf '\n== %s\n' "$*"; }
lancer() { if [ -n "$SIMU" ]; then printf '%s\n' "$*" >> "$R/lance.log"; else "$@"; fi; }
cx() { env -u OPENAI_API_KEY -u CODEX_API_KEY CODEX_HOME="$R/root/.codex" "$CODEX" "$@"; }

case "$ICI" in /opt/rd|/opt/rd/*) echo "Refus : lance ce kit depuis /root/rd (jamais depuis /opt/rd, qui appartient à jarvis)."; exit 1;; esac
[ -n "$SIMU" ] || [ "$(id -u)" = 0 ] || { echo "Refus : à lancer en root (sudo)."; exit 1; }

etat() {
  dire "Codex"; if [ -x "$CODEX" ]; then cx --version 2>/dev/null | grep -v WARNING || true; else echo "absent ($CODEX)"; fi
  dire "Connexion de root"; cx login status 2>&1 | grep -v WARNING | sed -E 's/(sk-|ey)[A-Za-z0-9._-]{8,}/[masqué]/g' || true
  dire "Service codex-rc"
  if [ -n "$SIMU" ]; then [ -f "$UNITE" ] && echo "unité posée" || echo "pas d'unité"
  else systemctl is-active codex-rc 2>/dev/null || true
    cx app-server daemon version 2>/dev/null | grep -o '"status":"[a-z]*"' || echo "démon de Codex : pas de réponse"
    [ -S "$(readlink -f /root/.codex/app-server-control/app-server-control.sock 2>/dev/null)" ] && echo "socket de contrôle : présente" || echo "socket de contrôle : absente (« pair » échouera)"
    journalctl -u codex-rc -n 8 --no-pager 2>/dev/null | sed -E 's/(sk-|ey)[A-Za-z0-9._-]{8,}/[masqué]/g' || true; fi
  dire "Deux administrateurs"
  [ -f "$DOS/AGENTS.md" ] && echo "AGENTS.md : présent" || echo "AGENTS.md : absent"
  [ -f "$DOS/VERROU" ] && echo "verrou : PRIS ($(head -c 200 "$DOS/VERROU"))" || echo "verrou : libre"
  [ -f "$DOS/journal-admin.md" ] && echo "journal : $(grep -c '^- ' "$DOS/journal-admin.md" || true) ligne(s)" || echo "journal : absent"
}

installer() {
  dire "Contrôles"
  [ -x "$CODEX" ] || { echo "Codex absent ($CODEX) : il s'installe par la demande nᵒ 26 (npm install -g @openai/codex)."; exit 1; }
  cx remote-control --help >/dev/null 2>&1 || { echo "Cette version de Codex n'a pas « remote-control » : rien n'est posé."; exit 1; }
  st=$(cx login status 2>&1 | grep -v WARNING || true)
  if printf '%s' "$st" | grep -qi 'api key'; then echo "Root est connecté par une clé d'API (facturée) : refus, seulement l'abonnement."; exit 1; fi
  if ! printf '%s' "$st" | grep -q 'Logged in using ChatGPT'; then
    echo "Root n'est pas connecté à son abonnement ChatGPT : d'abord « codex login --device-auth » (en root). Rien n'est posé."; exit 1
  fi

  dire "Bac à sable de Codex (bubblewrap)"
  if [ -n "$SIMU" ] || ! command -v bwrap >/dev/null; then lancer apt-get install -y bubblewrap; fi

  dire "Dossier partagé des deux administrateurs : /root/serveur"
  mkdir -p "$DOS"; chmod 700 "$DOS"
  if [ ! -f "$DOS/AGENTS.md" ]; then install -m 600 "$KIT/AGENTS.md" "$DOS/AGENTS.md"; echo "AGENTS.md posé (provisoire)"; else echo "AGENTS.md déjà là : gardé"; fi
  if [ -f "$DOS/CLAUDE.md" ] && ! grep -q 'codex-serveur : verrou' "$DOS/CLAUDE.md"; then
    printf '\n## Deux administrateurs (codex-serveur : verrou)\n- Codex administre aussi ce serveur (service codex-rc, règles : AGENTS.md). Avant toute modification : lire VERROU ; s il existe, lecture seule ; sinon l écrire (« Claude | date heure | tâche ») et l effacer à la fin. Après : une ligne dans journal-admin.md (« - date heure | Claude | fait | contrôle »).\n' >> "$DOS/CLAUDE.md"
    echo "CLAUDE.md : règle du verrou ajoutée (Claude la suit aussi)"
  fi
  [ -f "$DOS/journal-admin.md" ] || { printf '# Journal des administrateurs (Claude, Codex)\n\n' > "$DOS/journal-admin.md"; chmod 600 "$DOS/journal-admin.md"; }

  dire "Service codex-rc"
  mkdir -p "$(dirname "$UNITE")"
  cat > "$UNITE" <<'UNIT'
[Unit]
Description=JARVIS OS : Remote Control de Codex (second administrateur du serveur)
After=network-online.target
Wants=network-online.target
[Service]
User=root
WorkingDirectory=/root/serveur
Environment=CODEX_HOME=/root/.codex
UnsetEnvironment=OPENAI_API_KEY CODEX_API_KEY OPENAI_BASE_URL
Type=oneshot
RemainAfterExit=yes
ExecStart=/usr/bin/codex remote-control start
ExecStop=/usr/bin/codex remote-control stop
KillMode=control-group
TimeoutStartSec=120
[Install]
WantedBy=multi-user.target
UNIT
  lancer systemctl daemon-reload
  # Le service peut tourner encore dans l'ancien mode (--no-daemon, sans socket de contrôle, où « pair » échoue) : on le relance.
  if [ -z "$SIMU" ] && systemctl is-active -q codex-rc 2>/dev/null; then lancer systemctl stop codex-rc; fi
  lancer systemctl enable --now codex-rc
  [ -n "$SIMU" ] || sleep 8
  etat
  echo
  echo "Si le service est « active » et que le journal ne dit pas « connection is errored », le serveur doit apparaître dans"
  echo "l'app ChatGPT, espace Codex. Pour relier l'iPhone : « codex remote-control pair » (en root) affiche un code de liaison à"
  echo "courte durée, à taper dans l'app ChatGPT (Codex, appairer à la main au lieu du QR code)."
}

retirer() {
  [ "${1:-}" = --oui ] || { echo "Retour arrière : relance avec « retirer --oui »."; exit 1; }
  lancer systemctl disable --now codex-rc
  rm -f "$UNITE"
  lancer systemctl daemon-reload
  echo "codex-rc retiré ; gardés : /root/.codex (connexion de root), /root/serveur/AGENTS.md, le journal."
}

case "${1:-}" in
  installer) installer;;
  etat) etat;;
  retirer) shift; retirer "$@";;
  *) echo "Usage : install.sh installer | etat | retirer --oui"; exit 1;;
esac
