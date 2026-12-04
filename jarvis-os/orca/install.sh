#!/bin/bash
# JARVIS OS — essai d'Orca (Stably AI, MIT) sur le serveur, à côté d'OpenBot (sa demande du 3/12/2026 ; docs/orca.md).
# Ce qu'il compare : les bots d'Orca (mémoire, routines, bots qui se parlent) à OpenBot, pendant une semaine. OpenBot reste en place.
#
#   sudo bash /root/rd/jarvis-os/orca/install.sh installer <adresse Tailscale du serveur> <adresse Tailscale de l'iPhone>
#   sudo bash /root/rd/jarvis-os/orca/install.sh etat                    (lecture seule)
#   sudo bash /root/rd/jarvis-os/orca/install.sh retirer --oui [--compte] (retour arrière ; --compte efface aussi l'utilisateur orca et ses bots)
#
# Ce que le kit pose, et rien d'autre :
#   - un utilisateur « orca » à part, SANS sudo, dossier en 700 (comme openbot) : ses bots ne voient ni JARVIS, ni Hermes, ni agents ;
#   - le paquet orca-ide de la dernière version stable, vérifié par l'empreinte SHA-256 que GitHub publie pour ce fichier ;
#   - « orca serve » en service de l'utilisateur orca, qui n'écoute QUE sur l'adresse Tailscale du serveur (--bind), port 6768 ;
#     mémoire plafonnée (MemoryMax), mesures d'usage coupées (ORCA_TELEMETRY_DISABLED) ;
#   - UNE règle ufw : le port, sur tailscale0, depuis l'iPhone seulement (gardée dans /etc/orca-jarvis/regle-ufw pour le retrait) ;
#   - les réglages de Claude pour orca : le mode qui saute les confirmations est interdit (disableBypassPermissionsMode), sudo refusé,
#     et les commandes Google d'Orca qui envoient, partagent ou touchent à l'agenda sont refusées (l'essai passe par JARVIS, pas par
#     le Google d'Orca). Ce refus ne tient que pour un agent honnête : ce qui protège vraiment, c'est qu'orca n'a ni sudo ni jeton
#     d'envoi (le jeton JARVIS de l'essai est au profil « exécutant » : lecture et brouillons, jamais d'envoi) ;
#   - les connecteurs de son compte claude.ai coupés chez orca (disableClaudeAiConnectors, ENABLE_CLAUDEAI_MCP_SERVERS=false,
#     outils mcp__claude_ai_* refusés) : sans cela, Claude chez orca reçoit le Gmail de claude.ai, qui envoie et supprime (4/12/2026) ;
#   - la commande orca-relier (le code de liaison de l'iPhone : un mot de passe, à lancer par lui dans Termius).
# Jamais : le relais d'Orca (« Orca Relay », il exige « orca auth login » : le kit ne le fait pas), l'adresse publique, 0.0.0.0.
#
# Banc : bash essais/orca/kit.test.sh (ORCA_RACINE et ORCA_SIMULER : rien de réel n'est touché).
# Rien d'Orca n'a tourné devant Claude : ce que « orca-ide » répond sur le serveur est à noter dans docs/orca.md.
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive

PORT=6768
SEUIL_DISPO=1200                 # Mo disponibles exigés avant d'installer (orca serve + un ou deux Claude)
PLAFOND=1500M                    # mémoire maximale du service orca serve et de tout ce qu'il lance
VERSION_ORCA=1.4.288             # épinglée : une autre version se lit avant d'être installée (le 4/12, « la dernière » a pris la 1.4.288 au passage)
DEPOT_API=https://api.github.com/repos/stablyai/orca/releases/tags/v$VERSION_ORCA

KIT=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
ICI=${ORCA_ICI:-$KIT}
R=${ORCA_RACINE:-}; SIMU=${ORCA_SIMULER:-}
U=orca; H=$R/home/$U
CONF=$R/etc/orca-jarvis
REGLE=$CONF/regle-ufw
BOUCLE=$CONF/boucle.nft
UNITE_BOUCLE=$R/etc/systemd/system/orca-boucle.service
UNITE=$H/.config/systemd/user/orca-serve.service
AJOUT=$H/.config/systemd/user/orca-serve.service.d/jarvis.conf
REGLAGES=$H/.claude/settings.json
TS='^100\.(6[4-9]|[7-9][0-9]|1[01][0-9]|12[0-7])\.[0-9]{1,3}\.[0-9]{1,3}$'   # le réseau privé Tailscale, 100.64.0.0/10

dire() { printf '\n== %s\n' "$*"; }
lancer() { if [ -n "$SIMU" ]; then printf '%s\n' "$*" >> "$R/lance.log"; else "$@"; fi; }
uidu() { if [ -n "$SIMU" ]; then echo 1001; else id -u "$U"; fi; }
sous() { if [ -n "$SIMU" ]; then ( cd "$H" && HOME="$H" "$@" ); else ( cd "$H" && sudo -u "$U" -H env XDG_RUNTIME_DIR="/run/user/$(uidu)" "$@" ); fi; }
orca() { if [ -n "$SIMU" ]; then ( cd "$H" && HOME="$H" "${ORCA_FAUX:?}" "$@" ); else sous env ORCA_TELEMETRY_DISABLED=1 /usr/bin/orca-ide "$@"; fi; }

racine_exigee() {
  [ -n "$SIMU" ] || [ "$(id -u)" = 0 ] || { echo "À lancer en root : sudo bash $0 $*"; exit 1; }
  case "$ICI" in /opt/rd|/opt/rd/*) echo "Refus : les kits se lancent depuis /root/rd, jamais depuis /opt/rd. Rien n'a été installé."; exit 1;; esac
}

# les réglages de Claude pour orca : complétés, jamais remplacés (une règle à lui est gardée)
reglages_claude() {
  python3 - "$REGLAGES" <<'PY'
import json, os, sys
f = sys.argv[1]
try:
    texte = open(f).read()
except FileNotFoundError:
    texte = ""
if not texte.strip():
    c = {}                     # absent ou vide (mktemp crée un fichier vide : l'échec du 4/12 à 0 h 25)
else:
    try:
        c = json.loads(texte)
    except ValueError:
        sys.exit("réglages de Claude illisibles (pas du JSON) : rien n'est écrasé, à regarder")
    if not isinstance(c, dict):
        sys.exit("réglages de Claude inattendus (pas un objet JSON) : rien n'est écrasé, à regarder")
p = c.setdefault("permissions", {})
p["disableBypassPermissionsMode"] = "disable"
deny = p.setdefault("deny", [])
regles = ["Bash(sudo:*)", "Bash(su:*)", "Bash(doas:*)"]
for prog in ("orca-ide", "orca", "/usr/bin/orca-ide"):
    for cmd in ("gmail send", "drive share", "calendar create", "calendar update", "calendar delete", "calendar respond",
                "google connect", "auth login", "pair"):
        regles.append(f"Bash({prog} {cmd}:*)")
# les connecteurs de son compte claude.ai (Gmail qui envoie et supprime, Drive, Agenda, JARVIS au profil du propriétaire) ne se
# chargent pas chez orca : le 4/12, Courrier a lu sa boîte par eux, à côté du jeton « exécutant ». Réglage, variable, et refus des outils.
c["disableClaudeAiConnectors"] = True
c.setdefault("env", {})["ENABLE_CLAUDEAI_MCP_SERVERS"] = "false"
regles += ["mcp__claude_ai_*"] + [f"mcp__claude_ai_{n}" for n in ("Gmail", "Google_Drive", "Google_Calendar", "Google_Sheets", "Google_Docs", "JARVIS")]
for r in regles:
    if r not in deny:
        deny.append(r)
# l'envoi d'un mail par JARVIS (jeton au profil « Assistant ») demande toujours son accord, carte sur l'iPhone, même en
# « Approuver pour moi » (une règle ask n'est jamais approuvée seule, dans aucun mode : doc permission-modes, 4/12/2026)
# nom de l'outil : courrier_send depuis JARVIS 0.160.0 (4/12) ; l'ancien nom reste visé au cas où un JARVIS plus ancien tourne
ask = p.setdefault("ask", [])
allow = p.get("allow", [])
for outil in ("mcp__jarvis__courrier_send", "mcp__jarvis__courrier_envoyer"):
    if outil not in ask:
        ask.append(outil)
    if outil in allow:
        allow.remove(outil)
os.makedirs(os.path.dirname(f), exist_ok=True)
t = f + ".tmp"
with open(t, "w") as o:
    json.dump(c, o, indent=2, ensure_ascii=False)
os.chmod(t, 0o600)
os.replace(t, f)
PY
}

# la version épinglée (VERSION_ORCA), stable : nom du paquet, adresse, empreinte (GitHub la calcule à la mise en ligne). Écrit « version nom url sha256 ».
version_stable() {
  local arch=$1 json
  if [ -n "$SIMU" ]; then json=${ORCA_REL_JSON:?}; else json=$(mktemp); curl -fsSL "$DEPOT_API" -o "$json"; fi
  python3 - "$json" "$arch" "$VERSION_ORCA" <<'PY'
import json, re, sys
r = json.load(open(sys.argv[1])); arch = sys.argv[2]; attendue = sys.argv[3]
if r.get("prerelease") or r.get("draft"):
    sys.exit("la dernière version publiée n'est pas une version stable")
v = re.sub(r"^v", "", r.get("tag_name", ""))
if not re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+", v):
    sys.exit("numéro de version illisible : " + repr(r.get("tag_name")))
if v != attendue:
    sys.exit(f"GitHub donne la version {v}, le kit est épinglé sur {attendue} : une nouvelle version se lit avant d'être installée (VERSION_ORCA)")
nom = f"orca-ide_{v}_{arch}.deb"
a = [x for x in r.get("assets", []) if x.get("name") == nom]
if not a:
    sys.exit("pas de paquet " + nom + " dans la version " + v)
d = a[0].get("digest") or ""
if not re.fullmatch(r"sha256:[0-9a-f]{64}", d):
    sys.exit("GitHub ne donne pas d'empreinte SHA-256 pour " + nom)
u = a[0].get("browser_download_url", "")
if not u.startswith("https://github.com/stablyai/orca/releases/download/"):
    sys.exit("adresse de téléchargement inattendue : " + u)
print(v, nom, u, d[7:])
PY
}

# les bots d'Orca ne joignent aucun service local (JARVIS, la mémoire Hindsight, SearXNG, Nod…, tous sur 127.0.0.1),
# ni les autres ports du serveur sur Tailscale (T3 Code) ; le DNS local reste permis. Ports hauts (32768 et plus) laissés à Orca
# pour ses propres liaisons internes. Demande de la session du serveur, 4/12/2026 (« aucun isolement réseau »).
boucle_nft() {
  local uid=$1 adresse=$2
  cat <<EOF
# posé par jarvis-os/orca/install.sh : l'utilisateur orca (uid $uid) ne joint aucun service local
table inet orca_jarvis
delete table inet orca_jarvis
table inet orca_jarvis {
  chain sortie {
    type filter hook output priority 0; policy accept;
    meta skuid $uid ip daddr 127.0.0.0/8 tcp dport 53 accept
    meta skuid $uid ip daddr 127.0.0.0/8 udp dport 53 accept
    meta skuid $uid ip daddr 127.0.0.0/8 tcp dport 1-32767 reject with tcp reset
    meta skuid $uid ip daddr 127.0.0.0/8 udp dport 1-32767 reject
    meta skuid $uid ip6 daddr ::1 tcp dport 1-32767 reject with tcp reset
    meta skuid $uid ip6 daddr ::1 udp dport 1-32767 reject
    meta skuid $uid ip daddr $adresse tcp dport != $PORT reject with tcp reset
  }
}
EOF
}

installer() {
  racine_exigee installer
  local adresse=${1:-} appareil=${2:-}
  if ! printf '%s' "$adresse" | grep -Eq "$TS"; then
    echo "Refus : il faut l'adresse Tailscale du serveur (100.64.x.x à 100.127.x.x), reçu « ${adresse:-rien} ». Orca ne s'installe jamais sur une adresse publique. Rien n'a été installé."; exit 1
  fi
  if ! printf '%s' "$appareil" | grep -Eq "$TS" || [ "$appareil" = "$adresse" ]; then
    echo "Refus : il faut aussi l'adresse Tailscale de l'iPhone (100.64.x.x à 100.127.x.x, pas celle du serveur), reçu « ${appareil:-rien} » : le pare-feu n'ouvre le port qu'à lui. Rien n'a été installé."; exit 1
  fi
  if [ -z "$SIMU" ] && ! ip -br addr show tailscale0 2> /dev/null | grep -qF "$adresse/"; then
    echo "Refus : tailscale0 ne porte pas l'adresse $adresse (Tailscale est-il connecté ?). Rien n'a été installé."; exit 1
  fi
  local dispo; dispo=${ORCA_DISPO:-$(awk '/MemAvailable/ {print int($2 / 1024)}' /proc/meminfo)}
  if [ "$dispo" -lt "$SEUIL_DISPO" ]; then echo "Refus : $dispo Mo de mémoire disponibles, il en faut $SEUIL_DISPO. Rien n'a été installé."; exit 1; fi
  if [ -z "$SIMU" ] && ! ufw status 2> /dev/null | grep -q '^Status: active'; then
    echo "Refus : ufw n'est pas actif, rien ne filtrerait le port d'Orca. Rien n'a été installé."; exit 1
  fi
  # le port pris par son propre service (relance, mise à jour) : arrêté juste avant l'installation ; par un autre programme : refus
  local pris=""
  if [ -n "$SIMU" ]; then pris=${ORCA_PORT_PRIS:-}
  else
    local pids; pids=$(ss -tlnpH "sport = :$PORT" 2> /dev/null | grep -o 'pid=[0-9]*' | cut -d= -f2 | sort -u)
    if ss -tlnH "sport = :$PORT" 2> /dev/null | grep -q .; then
      pris=orca; for p in $pids; do [ "$(ps -o user= -p "$p" 2> /dev/null | tr -d ' ')" = "$U" ] || pris=autre; done
      [ -n "$pids" ] || pris=autre
    fi
  fi
  if [ "$pris" = autre ]; then
    echo "Refus : le port $PORT est déjà pris par un autre programme que le service d'Orca$([ -n "$SIMU" ] || echo " ($(ss -tlnpH "sport = :$PORT" | head -1))"). Rien n'a été installé."; exit 1
  fi
  local arch; arch=${ORCA_ARCH:-$(dpkg --print-architecture)}
  case "$arch" in amd64|arm64) ;; *) echo "Refus : architecture $arch, Orca ne publie un .deb que pour amd64 et arm64. Rien n'a été installé."; exit 1;; esac

  dire "Version stable d'Orca (GitHub)"
  local info; info=$(version_stable "$arch" 2>&1) || { echo "Arrêt avant toute installation : $info. Rien n'a été installé."; exit 1; }
  set -- $info; local version=$1 nom=$2 url=$3 attendu=$4
  echo "orca-ide $version ($nom)"

  dire "Utilisateur $U (sans sudo, dossier en 700)"
  if [ -n "$SIMU" ]; then mkdir -p "$H" "$R/usr/local/bin"; [ -n "${ORCA_DEJA_SUDO:-}" ] && { mkdir -p "$R/etc/sudoers.d"; echo "orca ALL=(ALL) ALL" > "$R/etc/sudoers.d/orca"; }
  elif id "$U" > /dev/null 2>&1; then echo "déjà là"
  else useradd --create-home --shell /bin/bash --user-group "$U"; echo "créé"; fi
  chmod 700 "$H"
  if [ -e "$R/etc/sudoers.d/$U" ] || { [ -z "$SIMU" ] && id -nG "$U" | tr ' ' '\n' | grep -qxE 'sudo|admin|wheel'; }; then
    echo "Arrêt : $U a des droits sudo. Le kit ne les retire pas seul : à regarder avant de continuer. Rien d'autre n'a été installé."; exit 1
  fi

  if [ "$pris" = orca ]; then dire "Le service d'Orca tient le port $PORT : arrêté pour la mise à jour (relancé plus bas)"; lancer sudo -u "$U" -H env XDG_RUNTIME_DIR="/run/user/$(uidu)" systemctl --user stop orca-serve.service; fi
  dire "Paquet orca-ide $version (empreinte vérifiée avant l'installation)"
  if [ -z "$SIMU" ] && [ "$(dpkg-query -W -f='${Version}' orca-ide 2> /dev/null || true)" = "$version" ]; then echo "déjà installé"
  else
    local dl; dl=$(mktemp -d); chmod 755 "$dl"
    if [ -n "$SIMU" ]; then cp "${ORCA_DEB:?}" "$dl/$nom"; else curl -fsSL "$url" -o "$dl/$nom"; fi
    local somme; somme=$(sha256sum "$dl/$nom" | cut -d' ' -f1)
    if [ "$somme" != "$attendu" ]; then
      rm -rf "$dl"
      echo "Arrêt : l'empreinte du paquet ($somme) n'est pas celle que GitHub publie ($attendu). Rien n'a été installé."; exit 1
    fi
    chmod 644 "$dl/$nom"
    lancer apt-get install -y --no-install-recommends --no-remove "$dl/$nom"   # jamais un paquet retiré (demande du serveur, 4/12)
    rm -rf "$dl"
    echo "installé"
  fi
  mkdir -p "$CONF"; chmod 755 "$CONF"
  printf '%s\n' "$adresse" > "$CONF/adresse"; chmod 644 "$CONF/adresse"

  dire "Claude pour $U : jamais le mode qui saute les confirmations, ni sudo, ni l'envoi par le Google d'Orca"
  sous mkdir -p "$H/.claude"
  # un seul chemin, en simulation comme sur le serveur (le 4/12 à 0 h 25, la branche réelle cassait et le banc ne la passait pas)
  local tmp; tmp=$(mktemp); [ -f "$REGLAGES" ] && cp "$REGLAGES" "$tmp"
  if ! REGLAGES=$tmp reglages_claude; then rm -f "$tmp"; echo "Arrêt : $REGLAGES n'est pas touché. Le paquet est installé ; retour arrière : retirer --oui --compte."; exit 1; fi
  if [ -n "$SIMU" ]; then install -m 600 "$tmp" "$REGLAGES"; else install -o "$U" -g "$U" -m 600 "$tmp" "$REGLAGES"; fi
  rm -f "$tmp"
  echo "posé : $REGLAGES"

  dire "Pare-feu local : $U ne joint aucun service du serveur (127.0.0.1, ::1, les autres ports Tailscale) ; DNS permis"
  boucle_nft "$(uidu)" "$adresse" > "$BOUCLE"; chmod 644 "$BOUCLE"
  if [ -z "$SIMU" ] && ! nft -c -f "$BOUCLE"; then rm -f "$BOUCLE"; echo "Arrêt : nft refuse la règle (ci-dessus). Le paquet est installé ; retour arrière : retirer --oui --compte."; exit 1; fi
  mkdir -p "$(dirname "$UNITE_BOUCLE")"
  cat > "$UNITE_BOUCLE" <<EOF
# posé par jarvis-os/orca/install.sh (essai d'Orca)
[Unit]
Description=Orca (essai) : aucun service local pour l'utilisateur orca
After=nftables.service
Before=user@$(uidu).service

[Service]
Type=oneshot
RemainAfterExit=yes
ExecStart=/usr/sbin/nft -f /etc/orca-jarvis/boucle.nft
ExecStop=/usr/sbin/nft delete table inet orca_jarvis

[Install]
WantedBy=multi-user.target
EOF
  chmod 644 "$UNITE_BOUCLE"
  lancer systemctl daemon-reload
  lancer systemctl enable orca-boucle.service
  lancer systemctl restart orca-boucle.service

  dire "Service orca serve (sous $U) : l'adresse Tailscale seulement, port $PORT"
  lancer loginctl enable-linger "$U"
  [ -n "$SIMU" ] || sleep 2
  orca serve service install --port "$PORT" --bind "$adresse" --pairing-address "$adresse" --refuse-public
  sous mkdir -p "$(dirname "$AJOUT")"
  sous bash -c 'umask 022; cat > "$1"' _ "$AJOUT" <<EOF
# posé par jarvis-os/orca/install.sh (essai du 3/12/2026)
[Service]
Environment=ORCA_TELEMETRY_DISABLED=1
Environment=DO_NOT_TRACK=1
Environment=ENABLE_CLAUDEAI_MCP_SERVERS=false
MemoryMax=$PLAFOND
EOF
  lancer sudo -u "$U" -H env XDG_RUNTIME_DIR="/run/user/$(uidu)" systemctl --user daemon-reload
  lancer sudo -u "$U" -H env XDG_RUNTIME_DIR="/run/user/$(uidu)" systemctl --user restart orca-serve.service
  [ -n "$SIMU" ] || sleep 5

  dire "Pare-feu : le port $PORT, sur tailscale0, depuis l'iPhone ($appareil) seulement"
  local regle="in on tailscale0 from $appareil to $adresse port $PORT proto tcp"
  if [ -f "$REGLE" ] && [ "$(cat "$REGLE")" != "$regle" ]; then lancer ufw delete allow $(cat "$REGLE") || true; fi
  lancer ufw allow $regle comment "Orca (essai, réseau privé)"
  printf '%s\n' "$regle" > "$REGLE"; chmod 644 "$REGLE"

  dire "Commande : orca-relier (le code de liaison de l'iPhone ; c'est un mot de passe : à lancer par lui, dans Termius)"
  install -m 755 "$KIT/orca-relier" "$R/usr/local/bin/orca-relier"

  etat
  dire "Installé. Reste au propriétaire, dans Termius : sudo -u $U -H orca-ide account add --agent claude (sa connexion Claude), puis orca-relier."
}

etat() {
  dire "État d'Orca (lecture seule)"
  local v
  if [ -n "$SIMU" ]; then v=$(cat "$R/version-simulee" 2> /dev/null || true); else v=$(dpkg-query -W -f='${Version}' orca-ide 2> /dev/null || true); fi
  if [ -z "$v" ] && [ -z "$SIMU" ]; then echo "orca-ide : absent (rien n'est installé)"; return 0; fi
  echo "orca-ide : ${v:-simulé}"
  if [ -e "$R/etc/sudoers.d/$U" ] || { [ -z "$SIMU" ] && id -nG "$U" 2> /dev/null | tr ' ' '\n' | grep -qxE 'sudo|admin|wheel'; }; then echo "ATTENTION : $U a des droits sudo"; else echo "utilisateur $U : sans sudo, dossier en $(stat -c %a "$H" 2> /dev/null || echo ?)"; fi
  if [ -f "$REGLAGES" ]; then echo "Claude pour $U : $(python3 -c '
import json, sys
p = json.load(open(sys.argv[1])).get("permissions", {})
d = p.get("deny", [])
print("saut des confirmations", "interdit" if p.get("disableBypassPermissionsMode") == "disable" else "PERMIS", "; sudo", "refusé" if "Bash(sudo:*)" in d else "PERMIS", "; envoi par le Google d'\''Orca", "refusé" if "Bash(orca-ide gmail send:*)" in d else "PERMIS")
c = json.load(open(sys.argv[1]))
print("envoi par JARVIS :", "demandé à chaque mail" if "mcp__jarvis__courrier_send" in p.get("ask", []) else "SANS DEMANDE")
print("connecteurs claude.ai :", "coupés" if c.get("disableClaudeAiConnectors") is True and "mcp__claude_ai_*" in d else "ACTIFS (Gmail qui envoie, JARVIS du propriétaire)")
' "$REGLAGES" 2> /dev/null || echo illisible)"; else echo "Claude pour $U : réglages ABSENTS"; fi
  [ -f "$AJOUT" ] && echo "service : $(grep -E '^(MemoryMax|Environment=ORCA_TELEMETRY_DISABLED)' "$AJOUT" | tr '\n' ' ')" || echo "service : réglages du kit ABSENTS"
  [ -f "$REGLE" ] && echo "pare-feu : $(cat "$REGLE")" || echo "pare-feu : aucune règle notée par le kit"
  if [ -f "$BOUCLE" ] && [ -f "$UNITE_BOUCLE" ]; then echo "services locaux : coupés pour $U ($(grep -c 'reject' "$BOUCLE") règles)"; else echo "services locaux : ATTEINTS par $U (règle absente)"; fi
  [ -n "$SIMU" ] || echo "règle chargée : $(nft list table inet orca_jarvis > /dev/null 2>&1 && echo oui || echo NON) ; orca-boucle : $(systemctl is-active orca-boucle.service 2> /dev/null || true)"
  if [ -z "$SIMU" ]; then
    echo "service orca-serve : $(sudo -u "$U" -H env XDG_RUNTIME_DIR="/run/user/$(uidu)" systemctl --user is-active orca-serve.service 2> /dev/null || true)"
    local ecoute; ecoute=$(ss -tlnH "sport = :$PORT" 2> /dev/null | awk '{print $4}' | tr '\n' ' ')
    echo "écoute sur : ${ecoute:-rien}"
    case " $ecoute" in *" 0.0.0.0:"*|*" *:"*|*" [::]:"*) echo "ATTENTION : Orca écoute sur toutes les adresses. Arrête-le (retirer --oui) et dis-le.";; esac
    echo "appareils reliés : $(orca pair devices 2> /dev/null | grep -c . || true)"
    echo "mémoire prise par orca : $(ps -u "$U" -o rss= 2> /dev/null | awk '{s += $1} END {print int(s / 1024)}') Mo ; disponible : $(awk '/MemAvailable/ {print int($2 / 1024)}' /proc/meminfo) Mo"
  fi
}

# Efface l'utilisateur et son dossier, et le prouve : le 4/12/2026 sur le serveur, userdel lancé juste après terminate-user avait
# échoué (processus de l'utilisateur pas encore finis), l'erreur était masquée et le kit annonçait « effacés » à tort.
effacer_compte() {
  local i
  if [ -n "$SIMU" ]; then
    [ -n "${ORCA_USERDEL_ECHOUE:-}" ] || rm -rf "$H"
  else
    for i in $(seq 1 30); do pgrep -u "$U" > /dev/null 2>&1 || break; sleep 1; done
    pkill -KILL -u "$U" 2> /dev/null || true; sleep 1
    userdel -r "$U" 2>&1 | grep -v 'mail spool' || true
  fi
  if [ -e "$H" ] || { [ -z "$SIMU" ] && id "$U" > /dev/null 2>&1; }; then
    echo "✗ Utilisateur $U ou son dossier encore là : l'effacement a échoué (ci-dessus). Relancer : sudo userdel -r $U"; return 1
  fi
  echo "Utilisateur $U et son dossier effacés."
}

retirer() {
  racine_exigee retirer
  local oui="" compte=""
  for a in "$@"; do case "$a" in --oui) oui=1;; --compte) compte=1;; esac; done
  if [ -z "$oui" ]; then
    echo "Retirerait : le service orca serve, le paquet orca-ide, sa règle de pare-feu et sa règle nft (orca-boucle), la commande orca-relier, /etc/orca-jarvis."
    echo "Gardé sauf --compte : l'utilisateur $U et son dossier (ses bots, leur mémoire, sa connexion Claude)."
    echo "Rien n'a été retiré. Pour le faire : retirer --oui [--compte]"; return 0
  fi
  dire "Retrait"
  if [ -n "$SIMU" ] || [ -x /usr/bin/orca-ide ]; then orca serve service uninstall || true; fi
  rm -rf "$(dirname "$AJOUT")"
  if [ -f "$REGLE" ]; then lancer ufw delete allow $(cat "$REGLE") || true; else echo "aucune règle de pare-feu notée par le kit : rien à retirer de ufw"; fi
  if [ -n "$SIMU" ] || dpkg-query -W orca-ide > /dev/null 2>&1; then lancer apt-get purge -y orca-ide || true; fi
  if [ -n "$SIMU" ] || [ -f "$UNITE_BOUCLE" ]; then lancer systemctl disable --now orca-boucle.service || true; fi
  rm -f "$UNITE_BOUCLE"; lancer systemctl daemon-reload || true
  rm -rf "$CONF" "$R/usr/local/bin/orca-relier"
  if [ -n "$compte" ]; then
    lancer loginctl disable-linger "$U" || true
    lancer loginctl terminate-user "$U" || true
    effacer_compte || return 1
  else lancer loginctl disable-linger "$U" || true; echo "Utilisateur $U et son dossier gardés (retirer --oui --compte pour les effacer)."; fi
  echo "Retiré. Reste à lui : supprimer l'app Orca de l'iPhone s'il le veut, et suspendre le jeton « Orca » dans JARVIS (Réglages)."
}

case "${1:-}" in
  installer) installer "${2:-}" "${3:-}";;
  etat) etat;;
  retirer) shift; retirer "$@";;
  *) echo "Usage : sudo bash $0 installer <adresse Tailscale du serveur> <adresse Tailscale de l'iPhone> | etat | retirer [--oui] [--compte]"; exit 1;;
esac
