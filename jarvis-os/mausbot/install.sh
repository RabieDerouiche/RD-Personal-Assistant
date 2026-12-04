#!/bin/bash
# JARVIS OS — essai de MausBot (OpenMausBot, Apache 2.0) sur le serveur, à côté d'OpenBot (sa demande du 4/12/2026 ; docs/mausbot.md).
# Ce qu'il compare : le même assistant (courrier par JARVIS au profil « courrier », recherches web) dans OpenBot et dans MausBot,
# côte à côte. OpenBot et ses routines restent en place.
#
#   sudo bash /root/rd/jarvis-os/mausbot/install.sh installer <adresse Tailscale du serveur> <adresse Tailscale de l'iPhone>
#   sudo bash /root/rd/jarvis-os/mausbot/install.sh etat                     (lecture seule)
#   sudo bash /root/rd/jarvis-os/mausbot/install.sh niveaux                  (chaque bot en « Approuver à ma place » s'il est en « Accès complet »)
#   sudo bash /root/rd/jarvis-os/mausbot/install.sh retirer --oui [--compte] (retour arrière ; --compte efface aussi l'utilisateur et ses bots)
#   sudo mausbot-relier                                                      (par lui, dans Termius : le code de liaison de l'iPhone)
#
# Ce que le kit pose, et rien d'autre :
#   - un utilisateur « mausbot » à part, SANS sudo, dossier en 700 ;
#   - Node 24 (MausBot l'exige ; le Node 22 du système, celui de JARVIS, n'est pas touché) dans /opt/mausbot-node, archive de
#     nodejs.org vérifiée par son SHA-256 ;
#   - openmausbot (version figée) et Claude Code (version figée) dans ~mausbot/.local, archives de npm vérifiées par leur SHA-512
#     avant l'installation ; openmausbot sans scripts d'installation (--ignore-scripts : il n'en a pas, ses dépendances non plus) ;
#   - le service systemd « mausbot » : « openmausbot serve --tailscale », sous mausbot, mémoire plafonnée (MemoryMax),
#     OMB_LOOPBACK_TRUST=service (un programme du serveur qui n'est pas relié ne change ni réglages, ni clés, ni serveurs MCP, ni
#     niveaux : vérifié en vrai le 4/12, « forbidden » sur /api/config) ; sans les droits « operator » de Tailscale, MausBot écoute
#     lui-même sur l'adresse Tailscale du serveur, port 8799 (code lu : server/tailscale.ts, tailnetListenFallback) ;
#   - le bac à sable des bots de MausBot (« bot box », OMB_BOT_BOX=required ; paquets bubblewrap et socat) : chaque tour (Claude,
#     ses commandes, ses serveurs MCP) tourne dans bubblewrap, sans le réseau du serveur ; il ne sort que par la passerelle de
#     MausBot, vers des adresses publiques seulement (ni boucle locale, ni réseau privé, ni métadonnées) ; sans lui, aucun tour ne
#     part (docs/bot-box.md de MausBot). C'est lui qui ferme les ports locaux hauts (OpenBot, Orca, agy) aux bots : la règle nft
#     ne peut pas les fermer à l'utilisateur mausbot sans casser les ports que MausBot ouvre lui-même au hasard ;
#   - UNE règle ufw : le port 8799, sur tailscale0, depuis l'iPhone seulement ;
#   - une table nft (unité mausbot-boucle) : mausbot ne joint aucun service local (JARVIS, Hindsight, SearXNG, Nod…) sauf ses
#     propres ports 8799 et 8800, ni les autres ports Tailscale du serveur, ni les réseaux privés (conteneurs de Nod, autres appareils
#     Tailscale, métadonnées du nuage) ; DNS permis ; et AUCUN autre utilisateur (openbot, orca,
#     agents, hermes…) ne joint les ports de MausBot, root excepté ;
#   - les réglages de Claude pour mausbot (connecteurs claude.ai coupés, sudo refusé) : ils valent pour un « claude » lancé à la main
#     (connexion) ; dans un bot, MausBot lance Claude avec --setting-sources project et --strict-mcp-config (code lu : ses tours
#     ne lisent ni ces réglages ni les connecteurs du compte) ;
#   - la commande mausbot-relier.
# Jamais : l'adresse publique, 0.0.0.0, le tunnel ou le relais de MausBot (« account login », --tunnel, --relay), Composio.
#
# Banc : bash essais/mausbot/kit.test.sh (MAUSBOT_RACINE et MAUSBOT_SIMULER : rien de réel n'est touché).
set -euo pipefail

PORT=8799; PORT_WEBHOOK=8800
SEUIL_DISPO=1200                 # Mo disponibles exigés (mesuré le 4/12 : 301 Mo au repos, sans Claude ; plus Claude à chaque réponse)
PLAFOND=1500M
OMB_VERSION=0.1.193              # npm, publiée le 3/12/2026 ; une autre version se lit avant d'être installée
OMB_SHA512=mbQQSXtESJ79Y0uSiEIxoBEHzEzrNeCQvhK3hMF4B/2KU+f1deLukOX68ZZbPZ+/PXAtHDNCc7vVzva6dT2s+Q==
CLAUDE_VERSION=2.1.332           # npm, étiquette « stable » du 4/12/2026
CLAUDE_SHA512=tvSh6bLvEbd97APD31AnojOrRC3AmcRj5R8sF8QIQitu3x2ucOb1kKmTkGDw41kjva+CGJfpkt+wYouk6yv56Q==
NODE_VERSION=v24.23.0            # nodejs.org, 30/11/2026
NODE_SHA256_X64=2fc22187ff0f84142061112bb34fa8e1f5161172f0735b8aa98ba45917fa2369
NODE_SHA256_ARM64=2887a787e600588c0bac69748f8544b5627aff1e6957634225e6f59940297d7b

# le banc seul (MAUSBOT_SIMULER) remplace les empreintes, pour de fausses archives ; sur le serveur, elles sont celles écrites ci-dessus
if [ -n "${MAUSBOT_SIMULER:-}" ]; then
  NODE_SHA256_X64=${MAUSBOT_NODE_SHA256:-$NODE_SHA256_X64}; OMB_SHA512=${MAUSBOT_OMB_SHA512:-$OMB_SHA512}; CLAUDE_SHA512=${MAUSBOT_CLAUDE_SHA512:-$CLAUDE_SHA512}
fi

KIT=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
ICI=${MAUSBOT_ICI:-$KIT}
R=${MAUSBOT_RACINE:-}; SIMU=${MAUSBOT_SIMULER:-}
U=mausbot; H=$R/home/$U
NODE=$R/opt/mausbot-node
CONF=$R/etc/mausbot-jarvis
REGLE=$CONF/regle-ufw
BOUCLE=$CONF/boucle.nft
UNITE=$R/etc/systemd/system/mausbot.service
UNITE_BOUCLE=$R/etc/systemd/system/mausbot-boucle.service
REGLAGES=$H/.claude/settings.json
BOTS=$H/.openmausbot/bots.json
TS='^100\.(6[4-9]|[7-9][0-9]|1[01][0-9]|12[0-7])\.[0-9]{1,3}\.[0-9]{1,3}$'   # le réseau privé Tailscale, 100.64.0.0/10

dire() { printf '\n== %s\n' "$*"; }
lancer() { if [ -n "$SIMU" ]; then printf '%s\n' "$*" >> "$R/lance.log"; else "$@"; fi; }
uidu() { if [ -n "$SIMU" ]; then echo 1002; else id -u "$U"; fi; }
sous() { if [ -n "$SIMU" ]; then printf 'sous %s: %s\n' "$U" "$*" >> "$R/lance.log"; else ( cd "$H" && sudo -u "$U" -H env PATH="$H/.local/bin:/opt/mausbot-node/bin:/usr/bin:/bin" "$@" ); fi; }
telecharger() { if [ -n "$SIMU" ]; then cp "${MAUSBOT_FAUX_DL:?}/$(basename "$1")" "$2"; else curl -fsSL "$1" -o "$2"; fi; }
sha512b64() { openssl dgst -sha512 -binary "$1" | base64 -w0; }

racine_exigee() {
  [ -n "$SIMU" ] || [ "$(id -u)" = 0 ] || { echo "À lancer en root : sudo bash $0 $*"; exit 1; }
  case "$ICI" in /opt/rd|/opt/rd/*) echo "Refus : les kits se lancent depuis /root/rd, jamais depuis /opt/rd. Rien n'a été installé."; exit 1;; esac
}

reglages_claude() {
  python3 - "$REGLAGES" <<'PY'
import json, os, sys
f = sys.argv[1]
try:
    texte = open(f).read()
except FileNotFoundError:
    texte = ""
if not texte.strip():
    c = {}
else:
    try:
        c = json.loads(texte)
    except ValueError:
        sys.exit("réglages de Claude illisibles (pas du JSON) : rien n'est écrasé, à regarder")
    if not isinstance(c, dict):
        sys.exit("réglages de Claude inattendus (pas un objet JSON) : rien n'est écrasé, à regarder")
p = c.setdefault("permissions", {})
deny = p.setdefault("deny", [])
c["disableClaudeAiConnectors"] = True
c.setdefault("env", {})["ENABLE_CLAUDEAI_MCP_SERVERS"] = "false"
regles = ["Bash(sudo:*)", "Bash(su:*)", "Bash(doas:*)", "mcp__claude_ai_*"] + [f"mcp__claude_ai_{n}" for n in ("Gmail", "Google_Drive", "Google_Calendar", "Google_Sheets", "Google_Docs", "JARVIS")]
for r in regles:
    if r not in deny:
        deny.append(r)
os.makedirs(os.path.dirname(f), exist_ok=True)
t = f + ".tmp"
with open(t, "w") as o:
    json.dump(c, o, indent=2, ensure_ascii=False)
os.chmod(t, 0o600)
os.replace(t, f)
PY
}

# mausbot ne joint aucun service local, sauf ses propres ports ; personne d'autre (root excepté) ne joint ceux de MausBot.
boucle_nft() {
  local uid=$1 adresse=$2
  cat <<EOF
# posé par jarvis-os/mausbot/install.sh : l'utilisateur mausbot (uid $uid) ne joint aucun service local ; ses ports ne sont qu'à lui
table inet mausbot_jarvis
delete table inet mausbot_jarvis
table inet mausbot_jarvis {
  chain sortie {
    type filter hook output priority 0; policy accept;
    ct state established,related accept
    meta skuid != { 0, $uid } ip daddr 127.0.0.0/8 tcp dport { $PORT, $PORT_WEBHOOK } reject with tcp reset
    meta skuid != { 0, $uid } ip6 daddr ::1 tcp dport { $PORT, $PORT_WEBHOOK } reject with tcp reset
    meta skuid != { 0, $uid } ip daddr $adresse tcp dport $PORT reject with tcp reset
    meta skuid != { 0, $uid } ip6 daddr fd7a:115c:a1e0::/48 tcp dport { $PORT, $PORT_WEBHOOK } reject with tcp reset
    meta skuid $uid ip daddr 127.0.0.0/8 tcp dport 53 accept
    meta skuid $uid ip daddr 127.0.0.0/8 udp dport 53 accept
    meta skuid $uid ip daddr 127.0.0.0/8 tcp dport { $PORT, $PORT_WEBHOOK } accept
    meta skuid $uid ip daddr 127.0.0.0/8 tcp dport 1-32767 reject with tcp reset
    meta skuid $uid ip daddr 127.0.0.0/8 udp dport 1-32767 reject
    meta skuid $uid ip6 daddr ::1 tcp dport 1-32767 reject with tcp reset
    meta skuid $uid ip6 daddr ::1 udp dport 1-32767 reject
    meta skuid $uid ip daddr $adresse tcp dport != $PORT reject with tcp reset
    meta skuid $uid ip daddr { 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16, 169.254.0.0/16 } reject
    meta skuid $uid ip daddr 100.64.0.0/10 ip daddr != $adresse reject
    meta skuid $uid ip6 daddr { fc00::/7, fe80::/10 } reject
  }
}
EOF
}

# « claude auth status » écrit du JSON (loggedIn, authMethod) ; illisible ou vide : non
claude_connecte() { python3 -c '
import json, sys
try: d = json.loads(sys.stdin.read() or "{}")
except ValueError: d = {}
print("oui (%s)" % d.get("authMethod", "?") if d.get("loggedIn") is True else "non")'; }

# la sonde de MausBot (server/bot-box/detect.ts, probeBwrap) : bubblewrap avec les espaces de noms du bac à sable, sous mausbot
BWRAP_SONDE=(bwrap --unshare-user --unshare-pid --unshare-net --unshare-ipc --unshare-uts --die-with-parent --ro-bind /usr /usr
  --symlink usr/bin /bin --symlink usr/lib /lib --symlink usr/lib64 /lib64 --proc /proc --dev /dev --tmpfs /tmp /bin/true)
sonde_bwrap() {
  if [ -n "$SIMU" ]; then echo "sonde bwrap sous $U" >> "$R/lance.log"; [ -z "${MAUSBOT_BWRAP_KO:-}" ]; else sous "${BWRAP_SONDE[@]}"; fi
}

installer() {
  racine_exigee installer
  local adresse=${1:-} appareil=${2:-}
  if ! printf '%s' "$adresse" | grep -Eq "$TS"; then
    echo "Refus : il faut l'adresse Tailscale du serveur (100.64.x.x à 100.127.x.x), reçu « ${adresse:-rien} ». MausBot ne s'installe jamais sur une adresse publique. Rien n'a été installé."; exit 1
  fi
  if ! printf '%s' "$appareil" | grep -Eq "$TS" || [ "$appareil" = "$adresse" ]; then
    echo "Refus : il faut aussi l'adresse Tailscale de l'iPhone (100.64.x.x à 100.127.x.x, pas celle du serveur), reçu « ${appareil:-rien} » : le pare-feu n'ouvre le port qu'à lui. Rien n'a été installé."; exit 1
  fi
  if [ -z "$SIMU" ] && ! ip -br addr show tailscale0 2> /dev/null | grep -qF "$adresse/"; then
    echo "Refus : tailscale0 ne porte pas l'adresse $adresse (Tailscale est-il connecté ?). Rien n'a été installé."; exit 1
  fi
  local dispo; dispo=${MAUSBOT_DISPO:-$(awk '/MemAvailable/ {print int($2 / 1024)}' /proc/meminfo)}
  if [ "$dispo" -lt "$SEUIL_DISPO" ]; then echo "Refus : $dispo Mo de mémoire disponibles, il en faut $SEUIL_DISPO. Rien n'a été installé."; exit 1; fi
  if [ -z "$SIMU" ] && ! ufw status 2> /dev/null | grep -q '^Status: active'; then
    echo "Refus : ufw n'est pas actif, rien ne filtrerait le port de MausBot. Rien n'a été installé."; exit 1
  fi
  local p pris
  for p in $PORT $PORT_WEBHOOK; do
    if [ -n "$SIMU" ]; then pris=${MAUSBOT_PORT_PRIS:-}; else pris=$(ss -tlnpH "sport = :$p" 2> /dev/null | head -1); fi
    if [ -n "$pris" ] && ! printf '%s' "$pris" | grep -q 'mausbot\|openmausbot'; then
      if [ -n "$SIMU" ] || ! systemctl is-active -q mausbot.service; then
        echo "Refus : le port $p est déjà pris ($pris). Rien n'a été installé."; exit 1
      fi
    fi
  done
  local arch node_sha; arch=${MAUSBOT_ARCH:-$(dpkg --print-architecture)}
  case "$arch" in amd64) arch=x64; node_sha=$NODE_SHA256_X64;; arm64) node_sha=$NODE_SHA256_ARM64;; *) echo "Refus : architecture $arch. Rien n'a été installé."; exit 1;; esac

  dire "Archives figées, vérifiées avant toute installation"
  local dl; dl=$(mktemp -d); chmod 755 "$dl"
  local nnode="node-$NODE_VERSION-linux-$arch.tar.xz" nomb="openmausbot-$OMB_VERSION.tgz" ncl="claude-code-$CLAUDE_VERSION.tgz"
  telecharger "https://nodejs.org/dist/$NODE_VERSION/$nnode" "$dl/$nnode"
  telecharger "https://registry.npmjs.org/openmausbot/-/$nomb" "$dl/$nomb"
  telecharger "https://registry.npmjs.org/@anthropic-ai/claude-code/-/$ncl" "$dl/$ncl"
  local s
  s=$(sha256sum "$dl/$nnode" | cut -d' ' -f1); [ "$s" = "$node_sha" ] || { rm -rf "$dl"; echo "Arrêt : l'empreinte de Node ($s) n'est pas celle du kit. Rien n'a été installé."; exit 1; }
  s=$(sha512b64 "$dl/$nomb"); [ "$s" = "$OMB_SHA512" ] || { rm -rf "$dl"; echo "Arrêt : l'empreinte d'openmausbot $OMB_VERSION n'est pas celle du kit. Rien n'a été installé."; exit 1; }
  s=$(sha512b64 "$dl/$ncl"); [ "$s" = "$CLAUDE_SHA512" ] || { rm -rf "$dl"; echo "Arrêt : l'empreinte de Claude Code $CLAUDE_VERSION n'est pas celle du kit. Rien n'a été installé."; exit 1; }
  chmod 644 "$dl"/*
  echo "Node $NODE_VERSION, openmausbot $OMB_VERSION, Claude Code $CLAUDE_VERSION : empreintes conformes"

  dire "Utilisateur $U (sans sudo, dossier en 700)"
  if [ -n "$SIMU" ]; then mkdir -p "$H" "$R/usr/local/bin"; [ -n "${MAUSBOT_DEJA_SUDO:-}" ] && { mkdir -p "$R/etc/sudoers.d"; echo "mausbot ALL=(ALL) ALL" > "$R/etc/sudoers.d/mausbot"; }
  elif id "$U" > /dev/null 2>&1; then echo "déjà là"
  else useradd --create-home --shell /bin/bash --user-group "$U"; echo "créé"; fi
  chmod 700 "$H"
  if [ -e "$R/etc/sudoers.d/$U" ] || { [ -z "$SIMU" ] && id -nG "$U" | tr ' ' '\n' | grep -qxE 'sudo|admin|wheel|docker|adm|lxd'; }; then
    rm -rf "$dl"; echo "Arrêt : $U a des droits d'administration (sudo, docker, adm ou lxd). Le kit ne les retire pas seul : à regarder. Rien d'autre n'a été installé."; exit 1
  fi

  dire "Bac à sable des bots (bot box de MausBot) : bubblewrap, chaque tour isolé, sortie vers les adresses publiques seulement"
  local manque=""
  if [ -n "$SIMU" ]; then manque=${MAUSBOT_SANS_BWRAP:-}; else command -v bwrap > /dev/null && command -v socat > /dev/null || manque=1; fi
  [ -z "$manque" ] || lancer env DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends bubblewrap socat
  if ! sonde_bwrap; then
    rm -rf "$dl"
    echo "Arrêt : le bac à sable des bots ne démarre pas sous $U (bubblewrap refusé ; sur Ubuntu, souvent la restriction AppArmor des espaces de noms). Le kit n'assouplit rien seul : à regarder. Ni service ni règle posés ; retour arrière : retirer --oui --compte."; exit 1
  fi
  echo "bubblewrap : la sonde de MausBot passe sous $U"

  if [ -z "$SIMU" ] && systemctl is-active -q mausbot.service; then dire "Service mausbot en marche : arrêté le temps de la mise à jour"; systemctl stop mausbot.service; fi

  dire "Node $NODE_VERSION dans /opt/mausbot-node (le Node du système n'est pas touché)"
  rm -rf "$NODE"; mkdir -p "$NODE"
  lancer tar xJf "$dl/$nnode" -C "$NODE" --strip-components=1 --no-same-owner
  [ -n "$SIMU" ] || chown -R root:root "$NODE"
  chmod 755 "$NODE"

  dire "openmausbot $OMB_VERSION et Claude Code $CLAUDE_VERSION (sous $U, dans son dossier)"
  sous npm install --global --prefix "$H/.local" --ignore-scripts --no-audit --no-fund "$dl/$nomb"
  sous npm install --global --prefix "$H/.local" --no-audit --no-fund "$dl/$ncl"
  rm -rf "$dl"

  dire "Claude pour $U : connecteurs claude.ai coupés, sudo refusé"
  [ -n "$SIMU" ] || sudo -u "$U" mkdir -p "$H/.claude"
  mkdir -p "$H/.claude"
  local tmp; tmp=$(mktemp); [ -f "$REGLAGES" ] && cp "$REGLAGES" "$tmp"
  if ! REGLAGES=$tmp reglages_claude; then rm -f "$tmp"; echo "Arrêt : $REGLAGES n'est pas touché. Retour arrière : retirer --oui --compte."; exit 1; fi
  if [ -n "$SIMU" ]; then install -m 600 "$tmp" "$REGLAGES"; else install -o "$U" -g "$U" -m 600 "$tmp" "$REGLAGES"; fi
  rm -f "$tmp"

  mkdir -p "$CONF"; chmod 755 "$CONF"
  printf '%s\n' "$adresse" > "$CONF/adresse"; chmod 644 "$CONF/adresse"

  dire "Pare-feu local : $U ne joint que ses propres ports ; ses ports ne sont qu'à lui (et root)"
  boucle_nft "$(uidu)" "$adresse" > "$BOUCLE"; chmod 644 "$BOUCLE"
  if [ -z "$SIMU" ] && ! nft -c -f "$BOUCLE"; then rm -f "$BOUCLE"; echo "Arrêt : nft refuse la règle (ci-dessus). Retour arrière : retirer --oui --compte."; exit 1; fi
  mkdir -p "$(dirname "$UNITE_BOUCLE")"
  cat > "$UNITE_BOUCLE" <<EOF
# posé par jarvis-os/mausbot/install.sh (essai de MausBot)
[Unit]
Description=MausBot (essai) : aucun service local pour mausbot, ses ports à lui seul
After=nftables.service
Before=mausbot.service

[Service]
Type=oneshot
RemainAfterExit=yes
ExecStart=/usr/sbin/nft -f /etc/mausbot-jarvis/boucle.nft
ExecStop=/usr/sbin/nft delete table inet mausbot_jarvis

[Install]
WantedBy=multi-user.target
EOF
  chmod 644 "$UNITE_BOUCLE"

  dire "Service mausbot : openmausbot serve --tailscale (adresse Tailscale seulement, port $PORT), sous $U"
  cat > "$UNITE" <<EOF
# posé par jarvis-os/mausbot/install.sh (essai du 4/12/2026)
[Unit]
Description=MausBot (essai à côté d'OpenBot)
After=network-online.target tailscaled.service mausbot-boucle.service
Wants=network-online.target
Requires=mausbot-boucle.service

[Service]
User=$U
Group=$U
WorkingDirectory=/home/$U
Environment=HOME=/home/$U
Environment=PATH=/home/$U/.local/bin:/opt/mausbot-node/bin:/usr/local/bin:/usr/bin:/bin
Environment=OMB_LOOPBACK_TRUST=service
Environment=ENABLE_CLAUDEAI_MCP_SERVERS=false
Environment=DO_NOT_TRACK=1
Environment=OMB_BOT_BOX=required
ExecStart=/home/$U/.local/bin/openmausbot serve --tailscale
Restart=always
RestartSec=5
MemoryMax=$PLAFOND
NoNewPrivileges=yes
PrivateTmp=yes
ProtectSystem=full

[Install]
WantedBy=multi-user.target
EOF
  chmod 644 "$UNITE"
  lancer systemctl daemon-reload
  lancer systemctl enable mausbot-boucle.service mausbot.service
  lancer systemctl restart mausbot-boucle.service
  lancer systemctl restart mausbot.service
  [ -n "$SIMU" ] || sleep 8

  dire "Pare-feu : le port $PORT, sur tailscale0, depuis l'iPhone ($appareil) seulement"
  local regle="in on tailscale0 from $appareil to $adresse port $PORT proto tcp"
  if [ -f "$REGLE" ] && [ "$(cat "$REGLE")" != "$regle" ]; then lancer ufw delete allow $(cat "$REGLE") || true; fi
  lancer ufw allow $regle comment "MausBot (essai, réseau privé)"
  printf '%s\n' "$regle" > "$REGLE"; chmod 644 "$REGLE"

  dire "Commande : mausbot-relier (le code de liaison de l'iPhone ; c'est un mot de passe : à lancer par lui, dans Termius)"
  install -m 755 "$KIT/mausbot-relier" "$R/usr/local/bin/mausbot-relier"

  etat
  dire "Installé. Reste au propriétaire, dans Termius : sudo -u $U -H /home/$U/.local/bin/claude auth login (sa connexion Claude), puis sudo mausbot-relier."
}

# chaque bot sans niveau (le défaut de MausBot est « Accès complet ») ou en « Accès complet » passe en « Approuver à ma place »
niveaux_bots() {
  python3 - "$BOTS" <<'PY'
import json, os, sys
f = sys.argv[1]
try:
    bots = json.load(open(f))
except FileNotFoundError:
    print("aucun bot encore (MausBot n'a pas démarré)"); sys.exit(0)
except ValueError:
    sys.exit("bots.json illisible : rien n'est écrasé, à regarder")
if not isinstance(bots, list):
    sys.exit("bots.json inattendu (pas une liste) : rien n'est écrasé, à regarder")
changes = 0
for b in bots:
    if isinstance(b, dict) and b.get("approvalMode") in (None, "full"):
        b["approvalMode"] = "auto"; changes += 1
        print("« %s » : Accès complet → Approuver à ma place" % b.get("name", "?"))
if changes:
    t = f + ".tmp"; json.dump(bots, open(t, "w"), indent=2, ensure_ascii=False); os.chmod(t, 0o600); os.replace(t, f)
print("%d bot(s) changé(s)" % changes)
PY
}

niveaux() {
  racine_exigee niveaux
  dire "Niveaux des bots : aucun en « Accès complet »"
  lancer systemctl stop mausbot.service
  local tmp; tmp=$(mktemp); [ -f "$BOTS" ] && cp "$BOTS" "$tmp"
  if [ -f "$BOTS" ]; then
    if ! BOTS=$tmp niveaux_bots; then rm -f "$tmp"; lancer systemctl start mausbot.service; exit 1; fi
    if [ -n "$SIMU" ]; then install -m 600 "$tmp" "$BOTS"; else install -o "$U" -g "$U" -m 600 "$tmp" "$BOTS"; fi
  else echo "aucun bot encore"; fi
  rm -f "$tmp"
  lancer systemctl start mausbot.service
}

etat() {
  dire "État de MausBot (lecture seule)"
  local v=""
  if [ -n "$SIMU" ]; then v=simulé; elif [ -x "$H/.local/bin/openmausbot" ]; then v=$(sudo -u "$U" -H env PATH="/opt/mausbot-node/bin:/usr/bin:/bin" "$H/.local/bin/openmausbot" --version 2> /dev/null || true); fi
  if [ -z "$v" ]; then echo "openmausbot : absent (rien n'est installé)"; return 0; fi
  echo "openmausbot : $v (kit : $OMB_VERSION)"
  if [ -e "$R/etc/sudoers.d/$U" ] || { [ -z "$SIMU" ] && id -nG "$U" 2> /dev/null | tr ' ' '\n' | grep -qxE 'sudo|admin|wheel|docker|adm|lxd'; }; then echo "ATTENTION : $U a des droits d'administration"; else echo "utilisateur $U : sans sudo, dossier en $(stat -c %a "$H" 2> /dev/null || echo ?)"; fi
  if [ -f "$REGLAGES" ]; then echo "Claude pour $U : $(python3 -c '
import json, sys
c = json.load(open(sys.argv[1])); d = c.get("permissions", {}).get("deny", [])
print("connecteurs claude.ai", "coupés" if c.get("disableClaudeAiConnectors") is True and "mcp__claude_ai_*" in d else "ACTIFS", "; sudo", "refusé" if "Bash(sudo:*)" in d else "PERMIS")
' "$REGLAGES" 2> /dev/null || echo illisible)"; else echo "Claude pour $U : réglages ABSENTS"; fi
  [ -f "$UNITE" ] && echo "service : $(grep -E '^(MemoryMax|Environment=OMB_LOOPBACK_TRUST|ExecStart)' "$UNITE" | tr '\n' ' ')" || echo "service : unité ABSENTE"
  grep -qx 'Environment=OMB_BOT_BOX=required' "$UNITE" 2> /dev/null && echo "bac à sable des bots : exigé (OMB_BOT_BOX=required)" || echo "bac à sable des bots : NON EXIGÉ (les bots tournent à côté du serveur)"
  [ -f "$REGLE" ] && echo "pare-feu : $(cat "$REGLE")" || echo "pare-feu : aucune règle notée par le kit"
  if [ -f "$BOUCLE" ] && [ -f "$UNITE_BOUCLE" ]; then echo "services locaux : coupés pour $U ; ports de MausBot : à lui seul ($(grep -c 'reject' "$BOUCLE") règles)"; else echo "services locaux : ATTEINTS par $U (règle absente)"; fi
  if [ -f "$BOTS" ]; then echo "niveaux des bots : $(python3 -c '
import json, sys
b = json.load(open(sys.argv[1])); n = {None: "Accès complet (défaut)", "full": "ACCÈS COMPLET", "auto": "Approuver à ma place", "ask": "Demander", "edits": "Accepter les modifications"}
print(" ; ".join("%s : %s" % (x.get("name", "?"), n.get(x.get("approvalMode"), x.get("approvalMode"))) for x in b if isinstance(x, dict)) or "aucun bot")
if any(isinstance(x, dict) and x.get("approvalMode") in (None, "full") for x in b): print("ATTENTION : un bot en Accès complet envoie sans carte : niveaux")
' "$BOTS" 2> /dev/null || echo illisible)"; fi
  if [ -z "$SIMU" ]; then
    echo "règle chargée : $(nft list table inet mausbot_jarvis > /dev/null 2>&1 && echo oui || echo NON) ; mausbot-boucle : $(systemctl is-active mausbot-boucle.service 2> /dev/null || true) ; mausbot : $(systemctl is-active mausbot.service 2> /dev/null || true)"
    local ecoute; ecoute=$(ss -tlnH "( sport = :$PORT or sport = :$PORT_WEBHOOK )" 2> /dev/null | awk '{print $4}' | tr '\n' ' ')
    echo "écoute sur : ${ecoute:-rien}"
    case " $ecoute" in *" 0.0.0.0:"*|*" *:"*|*" [::]:"*) echo "ATTENTION : MausBot écoute sur toutes les adresses. Arrête-le (systemctl stop mausbot) et dis-le.";; esac
    echo "confiance locale : $(journalctl -u mausbot.service -b --no-pager 2> /dev/null | grep -o 'local requests: [a-z]* trust' | tail -1)"
    echo "bac à sable, au démarrage : $(journalctl -u mausbot.service -b --no-pager 2> /dev/null | grep -o 'bot box: .*' | grep -v 'tool caches' | tail -2 | tr '\n' ' ')"
    echo "Tailscale : $(journalctl -u mausbot.service -b --no-pager 2> /dev/null | grep -o 'tailscale: .*listens on [^ ]*\|tailnet: listening on [^ ]*' | tail -1)"
    echo "Claude connecté : $(sudo -u "$U" -H env PATH="$H/.local/bin:/opt/mausbot-node/bin:/usr/bin:/bin" claude auth status 2> /dev/null | claude_connecte)"
    echo "mémoire prise par $U : $(ps -u "$U" -o rss= 2> /dev/null | awk '{s += $1} END {print int(s / 1024)}') Mo ; service : $(systemctl show -p MemoryCurrent --value mausbot.service 2> /dev/null | awk '{print int($1 / 1048576)}') Mo ; disponible : $(awk '/MemAvailable/ {print int($2 / 1024)}' /proc/meminfo) Mo"
  fi
}

# Efface l'utilisateur et son dossier, et le prouve : le 4/12/2026 sur le serveur, userdel lancé juste après terminate-user avait
# échoué (processus de l'utilisateur pas encore finis), l'erreur était masquée et le kit annonçait « effacés » à tort.
effacer_compte() {
  local i
  if [ -n "$SIMU" ]; then
    [ -n "${MAUSBOT_USERDEL_ECHOUE:-}" ] || rm -rf "$H"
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
    echo "Retirerait : le service mausbot, sa règle de pare-feu et sa table nft (mausbot-boucle), /opt/mausbot-node, la commande mausbot-relier, /etc/mausbot-jarvis."
    echo "Gardé sauf --compte : l'utilisateur $U et son dossier (MausBot, ses bots, leur mémoire, sa connexion Claude)."
    echo "Rien n'a été retiré. Pour le faire : retirer --oui [--compte]"; return 0
  fi
  dire "Retrait"
  if [ -n "$SIMU" ] || [ -f "$UNITE" ]; then lancer systemctl disable --now mausbot.service || true; fi
  if [ -f "$REGLE" ]; then lancer ufw delete allow $(cat "$REGLE") || true; else echo "aucune règle de pare-feu notée par le kit : rien à retirer de ufw"; fi
  if [ -n "$SIMU" ] || [ -f "$UNITE_BOUCLE" ]; then lancer systemctl disable --now mausbot-boucle.service || true; fi
  rm -f "$UNITE" "$UNITE_BOUCLE"; lancer systemctl daemon-reload || true
  rm -rf "$CONF" "$NODE" "$R/usr/local/bin/mausbot-relier"
  if [ -n "$compte" ]; then
    lancer pkill -u "$U" || true
    effacer_compte || return 1
  else echo "Utilisateur $U et son dossier gardés (retirer --oui --compte pour les effacer)."; fi
  echo "Retiré. Reste à lui : supprimer l'app MausBot de l'iPhone s'il le veut, et suspendre le jeton « MausBot » dans JARVIS (Réglages)."
}

case "${1:-}" in
  installer) installer "${2:-}" "${3:-}";;
  etat) etat;;
  niveaux) niveaux;;
  retirer) shift; retirer "$@";;
  *) echo "Usage : sudo bash $0 installer <adresse Tailscale du serveur> <adresse Tailscale de l'iPhone> | etat | niveaux | retirer [--oui] [--compte]"; exit 1;;
esac
