#!/bin/bash
# JARVIS OS — Antigravity (CLI « agy », modèles de Google) sur le serveur : le technicien qui prend la suite de Claude
# (sa décision du 1/12/2026 ; docs/antigravity.md, docs/passation-gemini.md, GEMINI.md).
#
#   sudo bash /root/rd/jarvis-os/antigravity/install.sh installer     (relançable : ne remplace ni réglage, ni clé, ni connexion)
#   sudo bash /root/rd/jarvis-os/antigravity/install.sh etat          (lecture seule ; aucun secret affiché)
#   sudo bash /root/rd/jarvis-os/antigravity/install.sh retirer --oui (retour arrière complet)
#
# Ce qu'il pose : l'utilisateur « gemini » (sudo complet, comme la session « Serveur JARVIS » de Claude, qui est root),
# agy, ses réglages (chaque commande attend un oui : le mode « auto » d'origine est coupé), le connecteur JARVIS,
# une clé SSH pour le dépôt, la copie ~/rd, et trois commandes : gemini-seance, gemini-google, gemini-service.
# Ce qu'il ne fait pas : la connexion Google d'agy, le client OAuth de Gmail et Drive, les accords des connecteurs
# (le propriétaire, dans Termius et sur son iPhone). Il ne touche ni à JARVIS, ni à Hermes, ni à la mémoire, ni à
# Caddy, ni au pare-feu, ni à jarvis-rc, et n'ouvre aucun port.
#
# Banc : bash essais/antigravity/kit.test.sh (GEMINI_RACINE et GEMINI_SIMULER : rien de réel n'est touché).
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive

AGY_URL=https://antigravity.google/cli/install.sh
AGY_SHA256=62966c07365423bd4dc209355060744058fb30d60f5323e2d360e39de64e5042   # l'installeur relu le 1/12/2026 (il vérifie lui-même le binaire par SHA-512)
DEPOT_HTTPS=https://github.com/RabieDerouiche/RD-Personal-Assistant.git
DEPOT_SSH=git@github.com:RabieDerouiche/RD-Personal-Assistant.git
SEUIL_DISPO=400            # Mo disponibles exigés avant d'installer (le serveur a 3,8 Go et il est serré)

KIT=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
ICI=${GEMINI_ICI:-$KIT}
R=${GEMINI_RACINE:-}; SIMU=${GEMINI_SIMULER:-}
U=gemini; H=$R/home/$U

dire() { printf '\n== %s\n' "$*"; }
# en simulation : ce qui serait lancé en root est noté, rien n'est fait
lancer() { if [ -n "$SIMU" ]; then printf '%s\n' "$*" >> "$R/lance.log"; else "$@"; fi; }
# sous l'utilisateur gemini (root n'écrit rien lui-même dans le dossier d'un agent) ; en simulation : sur place, HOME déplacé
sous() { if [ -n "$SIMU" ]; then HOME="$H" "$@"; else sudo -u "$U" -H "$@"; fi; }
# le contenu arrive par l'entrée ; jamais de fichier lisible par les autres, même un instant
ecrire_sous() { sous bash -c 'umask 077; mkdir -p "$(dirname "$1")" && cat > "$1.tmp" && chmod "$2" "$1.tmp" && mv "$1.tmp" "$1"' _ "$1" "$2"; }

racine_exigee() {
  [ -n "$SIMU" ] || [ "$(id -u)" = 0 ] || { echo "À lancer en root : sudo bash $0 $*"; exit 1; }
  case "$ICI" in /opt/rd|/opt/rd/*) echo "Refus : les kits se lancent depuis /root/rd, jamais depuis /opt/rd (il appartient au service exposé à Internet). Rien n'a été installé."; exit 1;; esac
}

adresse_jarvis() {
  local a="${GEMINI_JARVIS_URL:-}"
  if [ -z "$a" ] && [ -z "$SIMU" ]; then
    a=$(systemctl show jarvis -p Environment --value 2>/dev/null | tr ' ' '\n' | sed -n 's/^JARVIS_PUBLIC_URL=//p' | head -1)
    [ -n "$a" ] || a=$(sed -n 's/^\([a-z0-9.-]*\.[a-z]\{2,\}\)[[:space:]]*{.*$/https:\/\/\1/p' /etc/caddy/Caddyfile 2>/dev/null | head -1)
  fi
  a=${a%/}
  if printf '%s' "$a" | grep -Eq '^https://[a-z0-9.-]+$'; then printf '%s' "$a"; fi
}

# ajoute le connecteur JARVIS s'il manque ; garde tout le reste du fichier tel quel
poser_connecteur() {
  local url=$1
  sous env G_URL="$url" python3 -c '
import json, os
f = os.path.expanduser("~/.gemini/config/mcp_config.json")
os.makedirs(os.path.dirname(f), mode=0o700, exist_ok=True)
try:
    with open(f) as h: c = json.load(h)
except FileNotFoundError:
    c = {}
s = c.setdefault("mcpServers", {})
u = os.environ.get("G_URL", "")
if u and "jarvis" not in s: s["jarvis"] = {"serverUrl": u + "/mcp"}
t = f + ".tmp"
with os.fdopen(os.open(t, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), "w") as h: json.dump(c, h, indent=2); h.write("\n")
os.chmod(t, 0o600); os.replace(t, f)
'
}

installer() {
  racine_exigee installer
  local dispo; dispo=${GEMINI_DISPO:-$(awk '/MemAvailable/ {print int($2 / 1024)}' /proc/meminfo)}
  if [ "$dispo" -lt "$SEUIL_DISPO" ]; then
    echo "Refus : $dispo Mo de mémoire disponibles, il en faut $SEUIL_DISPO. Rien n'a été installé."; exit 1
  fi
  [ -n "$SIMU" ] && mkdir -p "$R/etc/sudoers.d" "$R/usr/local/bin" "$H"

  dire "Paquets (sans relancer les services des autres : needrestart suspendu)"
  local manque=() p
  for p in tmux git curl python3; do command -v "$p" > /dev/null 2>&1 || manque+=("$p"); done
  if [ ${#manque[@]} -gt 0 ] || [ -n "$SIMU" ]; then
    lancer env NEEDRESTART_SUSPEND=1 DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends tmux git curl ca-certificates python3
  else echo "déjà là : tmux, git, curl, python3"; fi

  dire "Utilisateur $U"
  if [ -n "$SIMU" ] || ! id "$U" > /dev/null 2>&1; then lancer adduser --disabled-password --gecos "" "$U"; else echo "déjà là"; fi

  dire "sudo complet pour $U (vérifié par visudo avant d'être posé)"
  local s="$R/etc/sudoers.d/gemini" t="$R/etc/sudoers.d/.gemini.tmp"   # un nom à point est ignoré par sudo
  printf '%s ALL=(ALL) NOPASSWD:ALL\n' "$U" > "$t"; chmod 440 "$t"
  if lancer visudo -cf "$t"; then mv "$t" "$s"; else rm -f "$t"; echo "Refus : visudo rejette la ligne. Rien d'autre n'a été posé."; exit 1; fi

  dire "Ses services restent en marche hors connexion (linger)"
  lancer loginctl enable-linger "$U"

  dire "agy (CLI d'Antigravity)"
  if [ -x "$H/.local/bin/agy" ]; then echo "déjà là : $(sous "$H/.local/bin/agy" --version 2>/dev/null | head -1)"
  else
    local inst="$H/.cache/antigravity/installeur.sh" somme
    sous mkdir -p "$H/.cache/antigravity"
    if [ -n "$SIMU" ]; then [ -n "${GEMINI_INSTALLEUR:-}" ] && cp "$GEMINI_INSTALLEUR" "$inst"
    else sous curl -fsSL "$AGY_URL" -o "$inst"; fi
    if [ -f "$inst" ]; then
      somme=$(sha256sum "$inst" | cut -d' ' -f1)
      if [ "$somme" != "$AGY_SHA256" ]; then
        rm -f "$inst"
        echo "Arrêt : l'installeur de Google a changé depuis sa relecture du 1/12/2026 (empreinte $somme)."
        echo "À relire avant de relancer, puis mettre AGY_SHA256 à jour dans ce script. agy n'a pas été installé."; exit 1
      fi
    fi
    if [ -n "$SIMU" ]; then
      echo "installeur d'agy sous $U" >> "$R/lance.log"
      mkdir -p "$H/.local/bin"; printf '#!/bin/bash\necho "agy simulé"\n' > "$H/.local/bin/agy"; chmod 755 "$H/.local/bin/agy"
    else sous bash "$inst"; sous rm -f "$inst"; fi
    echo "installé : $(sous "$H/.local/bin/agy" --version 2>/dev/null | head -1)"
  fi

  dire "Son environnement (PATH, services de l'utilisateur)"
  sous bash -c 'touch ~/.bashrc; grep -q "ajout du kit Antigravity" ~/.bashrc || printf "%s\n" "# ajout du kit Antigravity" "export PATH=\"\$HOME/.local/bin:\$PATH\"" "export XDG_RUNTIME_DIR=/run/user/\$(id -u)" >> ~/.bashrc'

  dire "Réglages d'agy : chaque commande attend un oui"
  if [ -f "$H/.gemini/antigravity-cli/settings.json" ]; then echo "déjà là : gardés tels quels"
  else ecrire_sous "$H/.gemini/antigravity-cli/settings.json" 600 <<'REGLAGES'
{
  "agentMode": "",
  "toolPermission": "request-review",
  "permissions": { "ask": ["command(*)"] }
}
REGLAGES
  fi

  dire "Ses règles, lues quel que soit le dossier où une discussion démarre"
  if [ -f "$H/.gemini/GEMINI.md" ]; then echo "déjà là : gardées telles quelles"
  else ecrire_sous "$H/.gemini/GEMINI.md" 644 <<'REGLES'
Ton dépôt de travail est /home/gemini/rd. Avant toute tâche, lis /home/gemini/rd/GEMINI.md et suis-le.
REGLES
  fi

  dire "Connecteur JARVIS (Pilotage, agenda, missions, mémoire)"
  local url; url=$(adresse_jarvis)
  poser_connecteur "$url"
  if [ -n "$url" ]; then echo "posé (accord à donner dans l'app JARVIS à la première connexion)"
  else echo "adresse publique de JARVIS introuvable : relance avec GEMINI_JARVIS_URL=https://<serveur> devant la commande"; fi

  dire "Clé SSH pour le dépôt"
  if [ -f "$H/.ssh/id_ed25519" ]; then echo "déjà là : gardée"
  elif [ -n "$SIMU" ]; then mkdir -p "$H/.ssh"; echo cle-simulee > "$H/.ssh/id_ed25519"; echo "ssh-ed25519 AAAASIMULEE gemini-serveur" > "$H/.ssh/id_ed25519.pub"; chmod 600 "$H/.ssh/id_ed25519"
  else
    sous bash -c 'mkdir -p ~/.ssh && chmod 700 ~/.ssh && ssh-keygen -q -t ed25519 -N "" -f ~/.ssh/id_ed25519 -C gemini-serveur'
    sous bash -c 'grep -qs "^github.com " ~/.ssh/known_hosts || ssh-keyscan github.com >> ~/.ssh/known_hosts 2> /dev/null'
  fi

  dire "Copie du dépôt (~/rd)"
  if [ -d "$H/rd/.git" ]; then echo "déjà là"
  elif [ -n "$SIMU" ]; then echo "git clone $DEPOT_HTTPS sous $U" >> "$R/lance.log"; mkdir -p "$H/rd/.git"
  else
    sous git clone -q "$DEPOT_HTTPS" "$H/rd"
    sous git -C "$H/rd" remote set-url --push origin "$DEPOT_SSH"
    sous git -C "$H/rd" config user.name "Gemini (Antigravity)"
    sous git -C "$H/rd" config user.email "gemini-serveur@users.noreply.github.com"
  fi

  dire "Commandes : gemini-seance, gemini-google, gemini-service"
  install -m 755 "$KIT/gemini-seance" "$R/usr/local/bin/gemini-seance"
  install -m 755 "$KIT/gemini-google" "$R/usr/local/bin/gemini-google"
  install -m 755 "$KIT/gemini-service" "$R/usr/local/bin/gemini-service"

  etat
  dire "Clé publique à ajouter au dépôt (GitHub, Settings, Deploy keys, « Allow write access » coché)"
  cat "$H/.ssh/id_ed25519.pub"
  dire "Installé. Reste au propriétaire, dans Termius : gemini-seance (connexion Google), gemini-google (Gmail et Drive), puis gemini-service demarrer (la machine dans la page d'Antigravity)."
}

etat() {
  dire "État (lecture seule)"
  if [ -n "$SIMU" ] || id "$U" > /dev/null 2>&1; then echo "utilisateur $U : oui"; else echo "utilisateur $U : non (rien n'est installé)"; return 0; fi
  if [ -f "$R/etc/sudoers.d/gemini" ]; then echo "sudo : posé (droits $(stat -c %a "$R/etc/sudoers.d/gemini"))"; else echo "sudo : non"; fi
  [ -n "$SIMU" ] || echo "linger : $(loginctl show-user "$U" -p Linger --value 2>/dev/null || echo inconnu)"
  if [ -x "$H/.local/bin/agy" ]; then echo "agy : $(sous "$H/.local/bin/agy" --version 2>/dev/null | head -1)"; else echo "agy : absent"; fi
  local f="$H/.gemini/antigravity-cli/settings.json"
  if [ -f "$f" ]; then
    echo "réglages : droits $(stat -c %a "$f"), agentMode=$(sed -n 's/.*"agentMode"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/«\1»/p' "$f" | head -1), toolPermission=$(sed -n 's/.*"toolPermission"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' "$f" | head -1)"
  else echo "réglages : absents (agy prendrait ses réglages d'origine, dont le mode auto)"; fi
  f="$H/.gemini/config/mcp_config.json"
  if [ -f "$f" ]; then
    echo "connecteurs : droits $(stat -c %a "$f"), $(sous env G_F="$f" python3 -c '
import json, os
s = json.load(open(os.environ["G_F"])).get("mcpServers", {})
print(", ".join(n + (" (client posé)" if "oauth" in v else "") for n, v in sorted(s.items())) or "aucun")
' 2>/dev/null || echo illisible)"
  else echo "connecteurs : aucun fichier"; fi
  if [ -f "$H/.ssh/id_ed25519.pub" ]; then echo "clé du dépôt : $(ssh-keygen -lf "$H/.ssh/id_ed25519.pub" 2>/dev/null | cut -d' ' -f2 || echo présente)"; else echo "clé du dépôt : absente"; fi
  if [ -d "$H/rd/.git" ]; then echo "dépôt ~/rd : $(sous git -C "$H/rd" log -1 --format=%h 2>/dev/null || echo présent)"; else echo "dépôt ~/rd : absent"; fi
  if [ -z "$SIMU" ]; then
    if sous tmux has-session -t gemini 2> /dev/null; then echo "séance : ouverte"; else echo "séance : fermée"; fi
    echo "service permanent : $(sous env XDG_RUNTIME_DIR="/run/user/$(id -u "$U")" systemctl --user is-active antigravity-cli-daemon 2>/dev/null || true)"
    echo "mémoire prise par $U : $(ps -u "$U" -o rss= 2>/dev/null | awk '{s += $1} END {print int(s / 1024)}') Mo ; disponible : $(awk '/MemAvailable/ {print int($2 / 1024)}' /proc/meminfo) Mo"
  fi
}

retirer() {
  racine_exigee retirer
  if [ "${1:-}" != "--oui" ]; then
    echo "Retirerait : le service permanent, la séance et les processus de $U, son dossier (connexion Google, connecteurs, clé du dépôt, copie ~/rd), son sudo, gemini-seance, gemini-google et gemini-service."
    echo "Rien n'a été retiré. Pour le faire : retirer --oui"; return 0
  fi
  dire "Retrait"
  lancer sudo -u "$U" -H env XDG_RUNTIME_DIR="/run/user/$(id -u "$U" 2>/dev/null || echo 0)" "$H/.local/bin/agy" remote-control stop || true   # désinscrit la machine chez Google
  lancer pkill -u "$U" || true
  lancer loginctl disable-linger "$U" || true
  lancer deluser --remove-home "$U" || true
  [ -n "$SIMU" ] && rm -rf "$H"
  rm -f "$R/etc/sudoers.d/gemini" "$R/usr/local/bin/gemini-seance" "$R/usr/local/bin/gemini-google" "$R/usr/local/bin/gemini-service"
  echo "Retiré. Reste au propriétaire : la clé de déploiement (GitHub), le client OAuth (Google Cloud), « Antigravity » dans les assistants reliés de JARVIS, et l'accès dans son compte Google (applications tierces)."
}

case "${1:-}" in
  installer) installer;;
  etat) etat;;
  retirer) retirer "${2:-}";;
  *) echo "Usage : sudo bash $0 installer | etat | retirer [--oui]"; exit 1;;
esac
