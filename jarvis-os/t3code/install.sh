#!/bin/bash
# JARVIS OS — T3 Code sur le serveur (son choix du 1/12/2026 ; docs/antigravity.md, « T3 Code ») : une app iPhone pour
# piloter Claude Code et Antigravity qui tournent ici, sous l'utilisateur « agents » (posé par jarvis-os/agents/).
#
#   sudo bash /root/rd/jarvis-os/t3code/install.sh installer <adresse Meshnet du serveur> <interface Meshnet> <adresse Meshnet de l'iPhone>
#   sudo bash /root/rd/jarvis-os/t3code/install.sh etat           (lecture seule)
#   sudo bash /root/rd/jarvis-os/t3code/install.sh retirer --oui  (retour arrière ; garde ses discussions)
#
# Ce que le kit verrouille (une politique posée par root, que T3 Code impose à l'app) :
#   - « Full access » permis depuis le 1/12/2026 à 22 h 30 (sa demande) : sudo reste gardé par les réglages de chaque agent ;
#   - « T3 Connect » (les serveurs de l'éditeur, qui peuvent lire les échanges) est interdit ;
#   - pas de mesures d'usage, pas de tunnel d'aperçu, pas de tâches par webhook, pas de mise à jour automatique ;
#   - deux agents seulement : Claude Code et Antigravity, par les programmes déjà installés ici.
# Le service n'écoute que sur l'adresse Meshnet (réseau privé chiffré de NordVPN) : jamais sur l'adresse publique.
# Il ne touche ni à JARVIS, ni à Hermes, ni à la mémoire, ni à Caddy. Il ajoute UNE règle à ufw : le port, sur l'interface Meshnet,
# depuis l'adresse Meshnet de l'iPhone seulement (relevée par « nordvpn meshnet peer list »), gardée dans /etc/t3code/regle-ufw.
#
# Banc : bash essais/t3code/kit.test.sh (T3_RACINE et T3_SIMULER : rien de réel n'est touché).
# Rien de T3 Code n'a tourné devant Claude avant le premier passage réel : ce que « t3 » répond est à noter dans la documentation.
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive

T3_VERSION=0.1.13                # figée : les mises à jour passent par ce kit, relues, jamais seules
T3_INSTALLEUR_URL=https://t3.codes/install.sh
T3_INSTALLEUR_SHA256=75c20796ae20c569d5b33c9b28a06b7051db98092ca7d19d665384b04b7f8d33   # relu le 1/12/2026 (il vérifie l'archive par SHA-256)
PORT=3773
SEUIL_DISPO=500                  # Mo disponibles exigés avant d'installer

KIT=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
ICI=${T3_ICI:-$KIT}
R=${T3_RACINE:-}; SIMU=${T3_SIMULER:-}
U=agents; H=$R/home/$U
POL=$R/etc/t3code/policy.json
REGLE=$R/etc/t3code/regle-ufw
MESH='^100\.(6[4-9]|[7-9][0-9]|1[01][0-9]|12[0-7])\.[0-9]{1,3}\.[0-9]{1,3}$'   # le réseau privé Meshnet, 100.64.0.0/10

dire() { printf '\n== %s\n' "$*"; }
lancer() { if [ -n "$SIMU" ]; then printf '%s\n' "$*" >> "$R/lance.log"; else "$@"; fi; }
sous() { if [ -n "$SIMU" ]; then HOME="$H" "$@"; else sudo -u "$U" -H "$@"; fi; }
uidg() { if [ -n "$SIMU" ]; then echo 0; else id -u "$U"; fi; }
# t3 sous agents : son gestionnaire de services, aucune mesure d'usage, et son propre PATH (claude, agy)
# depuis le dossier d'agents : t3 écrit dans le dossier courant, et un dossier de root le fait échouer (« EACCES », vu deux fois le 1/12/2026)
t3() { ( cd "$H" && sous env XDG_RUNTIME_DIR="/run/user/$(uidg)" PATH="$H/.local/bin:/usr/local/bin:/usr/bin:/bin" DO_NOT_TRACK=1 T3CODE_TELEMETRY_ENABLED=false "$H/.local/bin/t3" "$@" ); }

# vrai si le fichier cite un dossier personnel autre que celui de $U (un reste d'avant le renommage de gemini en agents)
ailleurs() { grep -aoE '/home/[a-z_][a-z0-9_-]*' "$1" 2> /dev/null | grep -qvx "/home/$U"; }

racine_exigee() {
  [ -n "$SIMU" ] || [ "$(id -u)" = 0 ] || { echo "À lancer en root : sudo bash $0 $*"; exit 1; }
  case "$ICI" in /opt/rd|/opt/rd/*) echo "Refus : les kits se lancent depuis /root/rd, jamais depuis /opt/rd. Rien n'a été installé."; exit 1;; esac
}

# la politique. $1 : les chemins des deux programmes épinglés ; $2 : chacun signe de son nom dans le dépôt (variables Git) ;
# $3 : Antigravity allumé (caché dans l'app : « enabled » est faux par défaut dans T3 Code 0.1.13, vu le 1/12/2026). 1 = oui, 0 = non.
politique() {
  python3 - "$1" "$2" "$3" <<'PY'
import json, sys
pin, env, anti = (a == "1" for a in sys.argv[1:4])
def signe(nom, courriel):
    return [{"name": n, "value": v} for n, v in (("GIT_AUTHOR_NAME", nom), ("GIT_AUTHOR_EMAIL", courriel), ("GIT_COMMITTER_NAME", nom), ("GIT_COMMITTER_EMAIL", courriel))]
# sa demande du 1/12/2026 au soir (« beaucoup trop de allow ») : mode « auto » au plus et par défaut ; l'agent décide seul de ce qui est
# courant et demande pour ce qui est risqué ; « Supervised » reste choisissable par discussion.
# Puis, à 22 h 30 (« une demande toutes les 5 secondes, inutilisable : soit grouper, soit laisser passer ») : « full-access » permis et par
# défaut. Ce qui reste gardé ne dépend plus de T3 Code mais des réglages de chaque agent, que T3 Code respecte en « full-access » (sa doc) :
# Claude demande toujours pour sudo, su, doas (~/.claude/settings.json) ; Gemini aussi (ses réglages, …/antigravity-acp/settings.json) et
# ne lit jamais ses secrets. T3 Connect, mesures d'usage et mises à jour restent interdits.
settings = {"defaultRuntimeMode": {"value": "full-access", "locked": False}}
if anti:
    settings["providerInstances.antigravity"] = {"value": {"driver": "antigravity", "enabled": True}, "locked": True}
providers = {"allowedDrivers": ["claudeAgent", "antigravity"]}
if pin or env:
    inst = {"claudeAgent": {"locked": True}, "antigravity": {"locked": True}}
    if pin:
        inst["claudeAgent"]["binaryPath"] = "/usr/bin/claude"
        inst["antigravity"]["binaryPath"] = "/home/agents/.local/bin/agy"
    if env:
        inst["claudeAgent"]["environment"] = signe("Claude (T3 Code)", "claude-t3@users.noreply.github.com")
        inst["antigravity"]["environment"] = signe("Gemini (T3 Code)", "gemini-t3@users.noreply.github.com")
    providers["instances"] = inst
print(json.dumps({"schemaVersion": 1, "organization": "Serveur JARVIS", "settings": settings, "limits": {
    "maxRuntimeMode": "full-access", "clients": ["remote"], "connect": False, "webhookTasks": False, "browserCookieImport": False,
    "previewTunnel": False, "telemetry": False, "providers": providers, "updates": {"mode": "off"}}}, indent=2, ensure_ascii=False))
PY
}

installer() {
  racine_exigee installer
  local adresse=${1:-} iface=${2:-} appareil=${3:-}
  # une adresse du réseau privé Meshnet (100.64.0.0/10) et rien d'autre : jamais l'adresse publique, jamais « toutes les interfaces »
  if ! printf '%s' "$adresse" | grep -Eq "$MESH"; then
    echo "Refus : il faut l'adresse Meshnet du serveur (100.64.x.x à 100.127.x.x), reçu « ${adresse:-rien} ». T3 Code ne s'installe pas sur une adresse publique. Rien n'a été installé."; exit 1
  fi
  if ! printf '%s' "$iface" | grep -Eq '^[a-z][a-z0-9]{1,14}$'; then
    echo "Refus : il faut aussi le nom de l'interface Meshnet (lettres et chiffres), reçu « ${iface:-rien} ». Rien n'a été installé."; exit 1
  fi
  if ! printf '%s' "$appareil" | grep -Eq "$MESH"; then
    echo "Refus : il faut aussi l'adresse Meshnet de l'iPhone (100.64.x.x à 100.127.x.x), reçu « ${appareil:-rien} » : la règle du pare-feu n'ouvre le port qu'à lui. Rien n'a été installé."; exit 1
  fi
  if [ -z "$SIMU" ] && ! ip -br addr show "$iface" 2> /dev/null | grep -qF "$adresse/"; then
    echo "Refus : l'interface $iface ne porte pas l'adresse $adresse (Meshnet est-il allumé ?). Rien n'a été installé."; exit 1
  fi
  if [ -n "${T3_SANS_GEMINI:-}" ] || { [ -z "$SIMU" ] && ! id "$U" > /dev/null 2>&1; }; then
    echo "Refus : l'utilisateur $U n'existe pas. Passe d'abord le kit jarvis-os/agents/. Rien n'a été installé."; exit 1
  fi
  local dispo; dispo=${T3_DISPO:-$(awk '/MemAvailable/ {print int($2 / 1024)}' /proc/meminfo)}
  if [ "$dispo" -lt "$SEUIL_DISPO" ]; then echo "Refus : $dispo Mo de mémoire disponibles, il en faut $SEUIL_DISPO. Rien n'a été installé."; exit 1; fi
  [ -n "$SIMU" ] && mkdir -p "$R/usr/local/bin" "$H"

  dire "T3 Code $T3_VERSION (sous $U, version figée)"
  # un lanceur qui pointe vers un autre dossier (après le renommage de gemini en agents : « exec /home/gemini/… not found ») est réinstallé
  if [ -x "$H/.local/bin/t3" ] && ! ailleurs "$H/.local/bin/t3"; then echo "déjà là : $(t3 --version 2>/dev/null | head -1)"
  else
    local inst="$H/.cache/t3code/installeur.sh" somme
    sous mkdir -p "$H/.cache/t3code"
    if [ -n "$SIMU" ]; then [ -n "${T3_INSTALLEUR:-}" ] && cp "$T3_INSTALLEUR" "$inst"
    else sous curl -fsSL "$T3_INSTALLEUR_URL" -o "$inst"; fi
    if [ -f "$inst" ]; then
      somme=$(sha256sum "$inst" | cut -d' ' -f1)
      if [ "$somme" != "$T3_INSTALLEUR_SHA256" ]; then
        rm -f "$inst"
        echo "Arrêt : l'installeur de T3 Code a changé depuis sa relecture du 1/12/2026 (empreinte $somme)."
        echo "À relire avant de relancer, puis mettre T3_INSTALLEUR_SHA256 à jour dans ce script. Rien n'a été installé."; exit 1
      fi
    fi
    if [ -n "$SIMU" ]; then echo "installeur de T3 Code sous $U, version $T3_VERSION" >> "$R/lance.log"; mkdir -p "$H/.local/bin"; cp "${T3_FAUX:?}" "$H/.local/bin/t3"; chmod 755 "$H/.local/bin/t3"
    else sous env T3CODE_VERSION="$T3_VERSION" DO_NOT_TRACK=1 sh "$inst"; sous rm -f "$inst"; fi
    echo "installé : $(t3 --version 2>/dev/null | head -1)"
  fi

  dire "Politique imposée (validée par « t3 policy check » avant d'être posée ; T3 Code refuse de démarrer sur une politique invalide)"
  mkdir -p "$R/etc/t3code"; chmod 755 "$R/etc/t3code"
  local essai="$R/etc/t3code/.policy.essai.json" pose=""
  # de la plus complète à la plus simple ; l'accord exigé et les interdits sont dans toutes
  local v
  for v in "1 1 1" "1 0 1" "1 1 0" "1 0 0" "0 0 1" "0 0 0"; do
    set -- $v
    politique "$1" "$2" "$3" > "$essai"; chmod 644 "$essai"
    if t3 policy check "$essai" > "$R/etc/t3code/.check.log" 2>&1; then
      pose="avec les deux programmes épinglés"
      [ "$1" = 1 ] || pose="SANS les chemins épinglés (refusés par cette version) : Antigravity y prendra l'installation gérée par T3 Code, avec sa propre connexion Google"
      [ "$2" = 1 ] || pose="$pose ; sans signature séparée (variables refusées) : Claude et Gemini signent encore « Gemini (Antigravity) » dans le dépôt"
      [ "$3" = 1 ] || pose="$pose ; Antigravity reste éteint (la politique ne peut pas l'allumer dans cette version)"
      break
    fi
  done
  if [ -z "$pose" ]; then
    echo "Arrêt : T3 Code refuse la politique. Sa réponse :"; cat "$R/etc/t3code/.check.log" 2> /dev/null || true
    rm -f "$essai" "$R/etc/t3code/.check.log"
    echo "Le service n'a pas été installé : sans politique, toute discussion partirait en « Full access »."; exit 1
  fi
  mv "$essai" "$POL"; rm -f "$R/etc/t3code/.check.log"
  echo "posée, $pose"

  dire "Réglages du service : l'adresse Meshnet seulement, aucune mesure d'usage"
  sous env T3_ADR="$adresse" T3_PORT="$PORT" bash -c 'umask 077; mkdir -p ~/.t3; f=~/.t3/service.env; touch "$f"
    grep -vE "^(T3CODE_HOST|T3CODE_PORT|T3CODE_LAN|T3CODE_TELEMETRY_ENABLED|DO_NOT_TRACK)=" "$f" > "$f.tmp" || true
    printf "%s\n" "T3CODE_HOST=$T3_ADR" "T3CODE_PORT=$T3_PORT" "T3CODE_TELEMETRY_ENABLED=false" "DO_NOT_TRACK=1" >> "$f.tmp"
    chmod 600 "$f.tmp"; mv "$f.tmp" "$f"'

  dire "Pare-feu : le port $PORT, sur l'interface $iface, depuis l'iPhone ($appareil) seulement"
  if [ -n "$SIMU" ] || ufw status 2> /dev/null | grep -q '^Status: active'; then
    local regle="in on $iface from $appareil to $adresse port $PORT proto tcp"
    if [ -f "$REGLE" ] && [ "$(cat "$REGLE")" != "$regle" ]; then lancer ufw delete allow $(cat "$REGLE") || true; fi   # une ancienne adresse
    lancer ufw allow $regle comment "T3 Code (réseau privé)"
    printf '%s\n' "$regle" > "$REGLE"; chmod 644 "$REGLE"
  else echo "ufw n'est pas actif : aucune règle ajoutée (à regarder : rien ne filtre alors le port)"; fi

  dire "Service permanent (sous $U)"
  # un ancien fichier de service qui pointe vers un autre dossier est mis de côté : t3 refuse sinon (« serves /home/gemini/.t3 »)
  local unite="$H/.config/systemd/user/t3code.service"
  if [ -f "$unite" ] && ailleurs "$unite"; then
    sous mv "$unite" "$unite.ancien-$(date +%Y%m%d%H%M%S)"
    lancer sudo -u "$U" -H env XDG_RUNTIME_DIR="/run/user/$(uidg)" systemctl --user daemon-reload
    echo "ancien fichier de service (autre dossier) mis de côté"
  fi
  t3 service install
  [ -n "$SIMU" ] || sleep 3

  dire "Commande : t3-relier (le code à scanner depuis l'app ; c'est un mot de passe : à lancer par lui, dans Termius)"
  install -m 755 "$KIT/t3-relier" "$R/usr/local/bin/t3-relier"

  etat
  dire "Installé. Reste au propriétaire, dans Termius : la connexion de Claude sous $U (sudo -u $U -H claude auth login), puis t3-relier."
}

etat() {
  dire "État de T3 Code (lecture seule)"
  if [ ! -x "$H/.local/bin/t3" ]; then echo "t3 : absent (rien n'est installé)"; return 0; fi
  echo "t3 : $(t3 --version 2>/dev/null | head -1)"
  if [ -f "$POL" ]; then
    echo "politique : posée (droits $(stat -c %a "$POL")) ; $(python3 -c '
import json, sys
l = json.load(open(sys.argv[1]))["limits"]
p = json.load(open(sys.argv[1])); s = p.get("settings", {}); inst = l.get("providers", {}).get("instances", {})
print(("mode : full-access permis (sudo gardé par les réglages des agents)" if l.get("maxRuntimeMode") == "full-access" else "mode : " + str(l.get("maxRuntimeMode")) + " au plus"), "; T3 Connect", "interdit" if l.get("connect") is False else "PERMIS", "; mesures", "coupées" if l.get("telemetry") is False else "ACTIVES", "; mises à jour", l.get("updates", {}).get("mode", "?"), "; agents :", ", ".join(l.get("providers", {}).get("allowedDrivers", [])), "; chemins épinglés :", "oui" if any("binaryPath" in x for x in inst.values()) else "non", "; Antigravity allumé :", "oui" if s.get("providerInstances.antigravity", {}).get("value", {}).get("enabled") else "non", "; signatures séparées :", "oui" if any("environment" in x for x in inst.values()) else "non")
' "$POL" 2>/dev/null || echo illisible)"
  else echo "politique : ABSENTE (toute discussion partirait en « Full access »)"; fi
  local f="$H/.t3/service.env"
  if [ -f "$f" ]; then echo "réglages : droits $(stat -c %a "$f"), $(grep -E '^(T3CODE_HOST|T3CODE_PORT|T3CODE_TELEMETRY_ENABLED)=' "$f" | tr '\n' ' ')"; else echo "réglages : absents"; fi
  if [ -z "$SIMU" ]; then
    echo "service : $(sous env XDG_RUNTIME_DIR="/run/user/$(uidg)" systemctl --user is-active t3code.service 2>/dev/null || true)"
    local ecoute; ecoute=$(ss -tlnH "sport = :$PORT" 2> /dev/null | awk '{print $4}' | tr '\n' ' ')
    echo "écoute sur : ${ecoute:-rien}"
    case " $ecoute" in *" 0.0.0.0:"*|*" *:"*|*" [::]:"*) echo "ATTENTION : T3 Code écoute sur toutes les interfaces. Arrête-le (t3 service uninstall) et dis-le.";; esac
    echo "politique chargée : $(t3 policy show 2>&1 | head -6 | tr '\n' ' ' | cut -c1-300)"
    echo "mémoire prise par t3 : $(ps -u "$U" -o rss=,args= 2>/dev/null | awk '/\.t3\// {s += $1} END {print int(s / 1024)}') Mo ; disponible : $(awk '/MemAvailable/ {print int($2 / 1024)}' /proc/meminfo) Mo"
  fi
}

retirer() {
  racine_exigee retirer
  if [ "${1:-}" != "--oui" ]; then
    echo "Retirerait : le service T3 Code et son programme, sa politique, sa règle de pare-feu, la commande t3-relier. Ses discussions (~/.t3/userdata) sont gardées."
    echo "Rien n'a été retiré. Pour le faire : retirer --oui"; return 0
  fi
  dire "Retrait"
  if [ -x "$H/.local/bin/t3" ]; then t3 service uninstall || true; t3 uninstall || true; fi
  if [ -f "$REGLE" ]; then lancer ufw delete allow $(cat "$REGLE") || true; else echo "aucune règle de pare-feu notée par le kit : rien à retirer de ufw"; fi
  rm -f "$POL" "$REGLE" "$R/usr/local/bin/t3-relier"; rmdir "$R/etc/t3code" 2> /dev/null || true
  echo "Retiré. Reste à lui : supprimer l'app T3 Code de l'iPhone s'il le veut. NordVPN et Meshnet ne sont pas touchés par ce kit."
}

case "${1:-}" in
  installer) installer "${2:-}" "${3:-}" "${4:-}";;
  etat) etat;;
  retirer) retirer "${2:-}";;
  *) echo "Usage : sudo bash $0 installer <adresse Meshnet du serveur> <interface> <adresse Meshnet de l'iPhone> | etat | retirer [--oui]"; exit 1;;
esac
