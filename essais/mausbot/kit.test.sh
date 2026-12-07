#!/bin/bash
# Banc du kit de MausBot (jarvis-os/mausbot/) : tout est simulé dans un dossier temporaire (MAUSBOT_RACINE, MAUSBOT_SIMULER) ;
# les archives (Node, openmausbot, Claude Code) sont de faux fichiers dont le banc donne les empreintes. Ni utilisateur, ni npm,
# ni service, ni réseau, ni pare-feu. Lancer : bash essais/mausbot/kit.test.sh. Le vrai MausBot se vérifie sur le serveur (« etat »).
set -uo pipefail
ICI=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd); KIT=$ICI/../../jarvis-os/mausbot; S=$KIT/install.sh
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
ok=0; ko=0
verif() { local nom=$1; shift; if "$@"; then ok=$((ok + 1)); echo "  ✓ $nom"; else ko=$((ko + 1)); echo "  ✗ $nom"; fi; }

mkdir -p "$T/dl"
NODE_NOM=$(grep -oE '^NODE_VERSION=v[0-9.]+' "$S" | cut -d= -f2); OMB_V=$(grep -oE '^OMB_VERSION=[0-9.]+' "$S" | cut -d= -f2); CL_V=$(grep -oE '^CLAUDE_VERSION=[0-9.]+' "$S" | cut -d= -f2)
echo node > "$T/dl/node-$NODE_NOM-linux-x64.tar.xz"; echo omb > "$T/dl/openmausbot-$OMB_V.tgz"; echo claude > "$T/dl/claude-code-$CL_V.tgz"
b64() { openssl dgst -sha512 -binary "$1" | base64 -w0; }
NS=$(sha256sum "$T/dl/node-$NODE_NOM-linux-x64.tar.xz" | cut -d' ' -f1); OS=$(b64 "$T/dl/openmausbot-$OMB_V.tgz"); CS=$(b64 "$T/dl/claude-code-$CL_V.tgz")
lancer() { MAUSBOT_RACINE="$T/r" MAUSBOT_SIMULER=1 MAUSBOT_DISPO="${DISPO:-2000}" MAUSBOT_ARCH=amd64 MAUSBOT_FAUX_DL="$T/dl" \
  MAUSBOT_NODE_SHA256="${NSX:-$NS}" MAUSBOT_OMB_SHA512="${OSX:-$OS}" MAUSBOT_CLAUDE_SHA512="${CSX:-$CS}" bash "$S" "$@" > "$T/sortie" 2>&1; echo $? > "$T/code"; }
H=$T/r/home/mausbot; REG=$H/.claude/settings.json; UN=$T/r/etc/systemd/system/mausbot.service; LOG=$T/r/lance.log
B=$T/r/etc/mausbot-jarvis/boucle.nft; UB=$T/r/etc/systemd/system/mausbot-boucle.service
neuf() { rm -rf "$T/r"; mkdir -p "$T/r"; }
rien() { [ $(cat "$T/code") = 1 ] && [ ! -e "$T/r/etc/mausbot-jarvis" ] && [ ! -e "$UN" ] && ! grep -qs 'npm install' "$LOG"; }
export -f rien; export T LOG UN
neuf

verif "les scripts sont lisibles (syntaxe)" bash -c "bash -n '$S' && bash -n '$KIT/mausbot-relier'"
verif "jamais l'adresse publique, 0.0.0.0, le tunnel, le relais, « account login » ni Composio dans ce que lance le kit" bash -c "! grep -v '^ *#' '$S' '$KIT/mausbot-relier' | grep -Eq -- '--tunnel|--relay|--public-url|--domain|--lan|(^|[^0-9.])0\.0\.0\.0( *[^:/]|$)|account login|composio'"
verif "versions figées et empreintes bien formées (Node SHA-256, npm SHA-512 base64)" bash -c "grep -Eq '^NODE_SHA256_X64=[0-9a-f]{64}( |$)' '$S' && grep -Eq '^NODE_SHA256_ARM64=[0-9a-f]{64}( |$)' '$S' && grep -Eq '^OMB_SHA512=[A-Za-z0-9+/]{86}==( |$)' '$S' && grep -Eq '^CLAUDE_SHA512=[A-Za-z0-9+/]{86}==( |$)' '$S' && grep -Eq '^OMB_VERSION=0\.1\.193( |$)' '$S'"
verif "hors banc, les empreintes ne se remplacent pas (seulement sous MAUSBOT_SIMULER)" bash -c "[ \$(grep -c 'MAUSBOT_OMB_SHA512' '$S') = 1 ] && grep -B2 'MAUSBOT_OMB_SHA512' '$S' | grep -q 'MAUSBOT_SIMULER'"

O=$ICI/../../jarvis-os/openbot/consigne-courrier.md; M=$KIT/consigne-courrier.md
corps() { sed -n '/^---$/,$p' "$1" | sed '/^# Tes routines/,$d' | sed '/^Tes routines/,/^$/d; /^Pas de routine ici/,/^$/d' | sed "s/d'OpenBot ou de Claude/de MausBot ou de Claude/" | sed -e :a -e '/^\n*$/{$d;N;ba' -e '}'; }   # sans les sections de routines d'OpenBot (dans sa consigne depuis la 0.173.0), ni les lignes vides de fin
export -f corps
verif "consigne du bot MausBot = celle d'OpenBot mot pour mot, sauf les routines (comparaison juste) ; envoi par courrier_send ; jamais Accès complet" bash -c "[ -n \"\$(corps '$M')\" ] && [ \"\$(corps '$O')\" = \"\$(corps '$M')\" ] && grep -q 'courrier_send' '$M' && grep -q 'Jamais « Accès complet »' '$M' && ! grep -q 'courrier_envoyer' '$M' '$O'"

MAUSBOT_ICI=/opt/rd/jarvis-os/mausbot lancer installer 100.100.1.2 100.90.57.140
verif "lancé depuis /opt/rd : refus, rien n'est écrit" bash -c "rien && grep -q '/root/rd' '$T/sortie'"
for mauvaise in "" 0.0.0.0 51.38.240.1 127.0.0.1 192.168.1.5 100.63.9.9 100.128.0.1 "100.100.1.2;id"; do
  lancer installer "$mauvaise" 100.90.57.140
  verif "serveur « $mauvaise » : refus (Tailscale seulement), rien n'est écrit" bash -c "rien && grep -q 'adresse Tailscale du serveur' '$T/sortie'"
done
for app in "" 0.0.0.0 8.8.8.8 100.63.1.1 "100.90.57.140/0" 100.100.1.2; do
  lancer installer 100.100.1.2 "$app"
  verif "iPhone « $app » : refus, rien n'est écrit" bash -c "rien && grep -q \"l'adresse Tailscale de l'iPhone\" '$T/sortie'"
done
DISPO=800 lancer installer 100.100.1.2 100.90.57.140
verif "pas assez de mémoire (800 Mo) : refus" bash -c "rien && grep -q 'il en faut 1200' '$T/sortie'"
MAUSBOT_PORT_PRIS=autre lancer installer 100.100.1.2 100.90.57.140
verif "port de MausBot pris par un autre programme : refus" bash -c "rien && grep -q 'déjà pris' '$T/sortie'"
for x in NSX OSX CSX; do
  env $x=faux bash -c "$(declare -f lancer); T='$T'; S='$S'; NS='$NS'; OS='$OS'; CS='$CS'; lancer installer 100.100.1.2 100.90.57.140"
  verif "une archive dont l'empreinte ne correspond pas ($x) : arrêt, ni utilisateur ni npm" bash -c "rien && grep -q \"n'est pas celle du kit\" '$T/sortie' && [ ! -e '$H' ]"
done
neuf
MAUSBOT_DEJA_SUDO=1 lancer installer 100.100.1.2 100.90.57.140
verif "l'utilisateur mausbot a déjà sudo : arrêt, ni npm ni service" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q \"droits d'administration\" '$T/sortie' && ! grep -qs 'npm install' '$LOG' && [ ! -e '$UN' ]"
neuf

MAUSBOT_SANS_BWRAP=1 lancer installer 100.100.1.2 100.90.57.140
verif "bubblewrap ou socat absents : installés par apt (paquets Ubuntu), puis la sonde" bash -c "grep -qx 'env DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends bubblewrap socat' '$LOG' && [ \$(grep -n 'apt-get' '$LOG' | cut -d: -f1) -lt \$(grep -n 'sonde bwrap' '$LOG' | cut -d: -f1) ]"
neuf
MAUSBOT_BWRAP_KO=1 lancer installer 100.100.1.2 100.90.57.140
verif "le bac à sable ne démarre pas (sonde refusée) : arrêt avant le service, rien n'est assoupli" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'bac à sable' '$T/sortie' && [ ! -e '$UN' ] && ! grep -q 'systemctl' '$LOG' && ! grep -q 'sysctl\|apparmor' '$LOG'"
neuf
lancer installer 100.100.1.2 100.90.57.140
verif "installation simulée : terminée" bash -c "[ \$(cat '$T/code') = 0 ] && grep -q '^== Installé' '$T/sortie'"
verif "le dossier de mausbot est en 700" bash -c "[ \$(stat -c %a '$H') = 700 ]"
verif "openmausbot sans scripts d'installation, Claude Code figé, tous deux sous mausbot, dans son dossier" bash -c "grep -q '^sous mausbot: npm install --global --prefix $H/.local --ignore-scripts --no-audit --no-fund .*/openmausbot-$OMB_V.tgz$' '$LOG' && grep -q '^sous mausbot: npm install --global --prefix $H/.local --no-audit --no-fund .*/claude-code-$CL_V.tgz$' '$LOG'"
verif "Node 24 à part (/opt/mausbot-node), le Node du système pas touché" bash -c "grep -q '^tar xJf .*/node-$NODE_NOM-linux-x64.tar.xz -C $T/r/opt/mausbot-node --strip-components=1 --no-same-owner$' '$LOG' && ! grep -q 'apt-get\|nodesource' '$LOG'"
verif "service : serve --tailscale sous mausbot, confiance « service », mémoire plafonnée, sans élévation, après sa règle nft" bash -c "grep -qx 'User=mausbot' '$UN' && grep -qx 'ExecStart=/home/mausbot/.local/bin/openmausbot serve --tailscale' '$UN' && grep -qx 'Environment=OMB_LOOPBACK_TRUST=service' '$UN' && grep -qx 'MemoryMax=1500M' '$UN' && grep -qx 'NoNewPrivileges=yes' '$UN' && grep -qx 'Requires=mausbot-boucle.service' '$UN' && grep -qx 'Environment=ENABLE_CLAUDEAI_MCP_SERVERS=false' '$UN'"
verif "règle nft : mausbot ne joint que ses ports en local (8799, 8800, DNS) ; ports bas refusés ; autres ports Tailscale refusés" bash -c "grep -q 'meta skuid 1002 ip daddr 127.0.0.0/8 tcp dport { 8799, 8800 } accept' '$B' && grep -q 'meta skuid 1002 ip daddr 127.0.0.0/8 tcp dport 1-32767 reject' '$B' && grep -q 'meta skuid 1002 ip6 daddr ::1 tcp dport 1-32767 reject' '$B' && grep -q 'meta skuid 1002 ip daddr 100.100.1.2 tcp dport != 8799 reject' '$B' && [ \$(grep -n 'dport { 8799, 8800 } accept' '$B' | cut -d: -f1) -lt \$(grep -n 'tcp dport 1-32767 reject' '$B' | head -1 | cut -d: -f1) ] && [ \$(grep -n 'udp dport 53 accept' '$B' | cut -d: -f1) -lt \$(grep -n 'udp dport 1-32767 reject' '$B' | head -1 | cut -d: -f1) ]"
verif "règle nft : aucun autre utilisateur (openbot, orca, agents…) ne joint les ports de MausBot, root excepté, et cela AVANT ses acceptations" bash -c "grep -q 'meta skuid != { 0, 1002 } ip daddr 127.0.0.0/8 tcp dport { 8799, 8800 } reject' '$B' && grep -q 'meta skuid != { 0, 1002 } ip6 daddr ::1 tcp dport { 8799, 8800 } reject' '$B' && grep -q 'meta skuid != { 0, 1002 } ip daddr 100.100.1.2 tcp dport 8799 reject' '$B' && [ \$(grep -n 'skuid != ' '$B' | tail -1 | cut -d: -f1) -lt \$(grep -n 'skuid 1002 .*accept' '$B' | head -1 | cut -d: -f1) ]"
verif "la règle tient après un redémarrage (unité activée) et passe avant le service" bash -c "grep -q 'ExecStart=/usr/sbin/nft -f /etc/mausbot-jarvis/boucle.nft' '$UB' && grep -qx 'Before=mausbot.service' '$UB' && grep -qx 'systemctl enable mausbot-boucle.service mausbot.service' '$LOG' && [ \$(grep -n 'restart mausbot-boucle' '$LOG' | cut -d: -f1) -lt \$(grep -n 'restart mausbot.service' '$LOG' | cut -d: -f1) ]"
verif "bac à sable des bots (bot box de MausBot) exigé : un tour de bot ne part pas sans lui" bash -c "grep -qx 'Environment=OMB_BOT_BOX=required' '$UN' && grep -qx 'sonde bwrap sous mausbot' '$LOG' && [ \$(grep -n 'sonde bwrap' '$LOG' | cut -d: -f1) -lt \$(grep -n 'restart mausbot.service' '$LOG' | cut -d: -f1) ]"
verif "règle nft : mausbot ne joint aucun réseau privé (conteneurs Nod, autres appareils Tailscale, métadonnées du nuage), sauf son adresse Tailscale" bash -c "grep -q 'meta skuid 1002 ip daddr { 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16, 169.254.0.0/16 } reject' '$B' && grep -q 'meta skuid 1002 ip daddr 100.64.0.0/10 ip daddr != 100.100.1.2 reject' '$B' && grep -q 'meta skuid 1002 ip6 daddr { fc00::/7, fe80::/10 } reject' '$B'"
verif "règle nft : seules les connexions nouvelles sont filtrées (les réponses de MausBot passent), et c'est la première ligne" bash -c "[ \"\$(grep -m1 -A1 'policy accept' '$B' | tail -1 | xargs)\" = 'ct state established,related accept' ]"
verif "règle nft : aucun autre utilisateur ne joint MausBot par l'adresse IPv6 de Tailscale non plus" bash -c "grep -q 'meta skuid != { 0, 1002 } ip6 daddr fd7a:115c:a1e0::/48 tcp dport { 8799, 8800 } reject' '$B' && [ \$(grep -n 'fd7a:115c:a1e0::/48' '$B' | cut -d: -f1) -lt \$(grep -n 'skuid 1002 .*accept' '$B' | head -1 | cut -d: -f1) ]"
# la règle chargée pour de vrai (noyau), si la machine le permet : un texte de règle juste ne prouve pas qu'elle filtre juste
if [ "$(id -u)" = 0 ] && ( for c in nft ip setpriv curl; do command -v "$c" > /dev/null || exit 1; done ) && unshare -n true 2> /dev/null; then
  awk '/^boucle_nft\(\) \{/{f=1} f{print} f&&/^EOF$/{e=1} e&&/^}$/{exit}' "$S" > "$T/fonction.sh"
  ( PORT=8799; PORT_WEBHOOK=8800; . "$T/fonction.sh"; boucle_nft 65534 100.100.1.2 ) > "$T/regle-reelle.nft"
  unshare -n bash "$ICI/regle-reelle.sh" "$T/regle-reelle.nft" > "$T/reel" 2>&1
  r() { grep -qx "$1=$2" "$T/reel"; }; export -f r
  verif "règle réelle : mausbot joint ses ports (local, haut, Tailscale), rien d'autre (port bas, OpenBot, autre port Tailscale, conteneur, métadonnées, autre appareil)" bash -c "r mausbot-son-port 0 && r mausbot-son-port-haut 0 && r mausbot-son-tailscale 0 && r mausbot-port-bas 7 && r mausbot-port-openbot 7 && r mausbot-autre-port-tailscale 7 && r mausbot-conteneur 7 && r mausbot-metadonnees 7 && r mausbot-autre-appareil 7"
  verif "règle réelle : un autre utilisateur ne joint pas MausBot (local ni Tailscale) mais garde le reste ; root le joint" bash -c "r autre-vers-mausbot 7 && r autre-vers-mausbot-tailscale 7 && r autre-port-bas 0 && r root-vers-mausbot 0"
  verif "règle réelle : les réponses de MausBot passent (l'iPhone par Tailscale, root par l'adresse Tailscale)" bash -c "r iphone-vers-mausbot 0 && r root-vers-mausbot-tailscale 0"
else
  echo "  – règle réelle : sautée (il faut root, unshare, nft, ip, setpriv et curl)"
fi
verif "pare-feu : une seule règle, le port 8799, sur tailscale0, depuis l'iPhone seulement" bash -c "[ \$(grep -c '^ufw ' '$LOG') = 1 ] && grep -q '^ufw allow in on tailscale0 from 100.90.57.140 to 100.100.1.2 port 8799 proto tcp comment' '$LOG'"
verif "Claude pour mausbot : connecteurs claude.ai coupés, sudo refusé, fichier en 600" bash -c "python3 -c \"
import json; c = json.load(open('$REG')); d = c['permissions']['deny']
assert c['disableClaudeAiConnectors'] is True and c['env']['ENABLE_CLAUDEAI_MCP_SERVERS'] == 'false'
for r in ('Bash(sudo:*)', 'mcp__claude_ai_*', 'mcp__claude_ai_Gmail', 'mcp__claude_ai_JARVIS'): assert r in d, r
assert len(d) == len(set(d))
\" && [ \$(stat -c %a '$REG') = 600 ]"
verif "mausbot-relier est posé ; le kit ne crée lui-même aucun code de liaison" bash -c "[ -x '$T/r/usr/local/bin/mausbot-relier' ] && ! grep -q 'openmausbot pair' '$LOG'"
verif "« etat » : sans sudo, connecteurs coupés, service, pare-feu, règle locale" bash -c "grep -q 'bac à sable des bots : exigé' '$T/sortie' && grep -q 'utilisateur mausbot : sans sudo, dossier en 700' '$T/sortie' && grep -q 'connecteurs claude.ai coupés ; sudo refusé' '$T/sortie' && grep -q 'OMB_LOOPBACK_TRUST=service' '$T/sortie' && grep -q 'pare-feu : in on tailscale0 from 100.90.57.140' '$T/sortie' && grep -q 'services locaux : coupés pour mausbot' '$T/sortie'"

# des réglages illisibles : arrêt, le fichier n'est pas écrasé ; relancé : ses réglages gardés
cp "$REG" "$T/reg.bon"; printf 'pas du json' > "$REG"
lancer installer 100.100.1.2 100.90.57.140
verif "réglages de Claude illisibles : arrêt, le fichier n'est pas écrasé" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'illisibles' '$T/sortie' && [ \"\$(cat '$REG')\" = 'pas du json' ]"
cp "$T/reg.bon" "$REG"
python3 -c "
import json; f = '$REG'; c = json.load(open(f)); c['permissions']['deny'].append('Bash(rm -rf:*)'); c['model'] = 'a-lui'; json.dump(c, open(f, 'w'))"
: > "$LOG"
lancer installer 100.100.1.2 100.90.57.141
verif "relancé avec une autre adresse d'iPhone : l'ancienne règle retirée, la nouvelle posée" bash -c "[ \$(cat '$T/code') = 0 ] && grep -q '^ufw delete allow in on tailscale0 from 100.90.57.140 ' '$LOG' && grep -q '^ufw allow in on tailscale0 from 100.90.57.141 ' '$LOG'"
verif "relancé : ses réglages de Claude à lui gardés, sans doublon" bash -c "python3 -c \"
import json; c = json.load(open('$REG')); d = c['permissions']['deny']
assert c['model'] == 'a-lui' and 'Bash(rm -rf:*)' in d and len(d) == len(set(d))
\""

# les niveaux : le défaut de MausBot est « Accès complet » (sans carte) ; « niveaux » les passe en « Approuver à ma place »
mkdir -p "$H/.openmausbot"
printf '%s' '[{"id":"a","name":"MausBot"},{"id":"b","name":"Courrier","approvalMode":"full"},{"id":"c","name":"Web","approvalMode":"ask"},{"id":"d","name":"Autre","approvalMode":"auto"}]' > "$H/.openmausbot/bots.json"
lancer etat
verif "« etat » signale un bot en Accès complet (défaut ou choisi)" bash -c "grep -q 'MausBot : Accès complet (défaut)' '$T/sortie' && grep -q 'Courrier : ACCÈS COMPLET' '$T/sortie' && grep -q 'ATTENTION : un bot en Accès complet' '$T/sortie'"
: > "$LOG"
lancer niveaux
verif "« niveaux » : service arrêté, les bots en Accès complet passent en « Approuver à ma place », les autres gardés, service relancé" bash -c "[ \$(cat '$T/code') = 0 ] && python3 -c \"
import json; b = {x['id']: x.get('approvalMode') for x in json.load(open('$H/.openmausbot/bots.json'))}
assert b == {'a': 'auto', 'b': 'auto', 'c': 'ask', 'd': 'auto'}, b
\" && [ \"\$(head -1 '$LOG')\" = 'systemctl stop mausbot.service' ] && [ \"\$(tail -1 '$LOG')\" = 'systemctl start mausbot.service' ]"
lancer etat
verif "« etat » après « niveaux » : plus d'alerte" bash -c "! grep -q 'ATTENTION' '$T/sortie'"
printf 'pas du json' > "$H/.openmausbot/bots.json"; : > "$LOG"
lancer niveaux
verif "« niveaux » sur un bots.json illisible : rien n'est écrasé, le service est relancé" bash -c "[ \$(cat '$T/code') = 1 ] && [ \"\$(cat '$H/.openmausbot/bots.json')\" = 'pas du json' ] && [ \"\$(tail -1 '$LOG')\" = 'systemctl start mausbot.service' ]"

# mausbot-relier : arrête le service, serve --tailscale au premier plan sous mausbot, relance le service à la fin
MAUSBOT_BANC=1 MAUSBOT_JOURNAL="$T/relier.log" bash "$KIT/mausbot-relier" > /dev/null 2>&1
verif "mausbot-relier : service arrêté, serve --tailscale sous mausbot (confiance « service »), service relancé ; jamais de relais" bash -c "[ \"\$(sed -n 1p '$T/relier.log')\" = 'systemctl stop mausbot.service' ] && sed -n 2p '$T/relier.log' | grep -q '^sudo -u mausbot -H env .*OMB_LOOPBACK_TRUST=service .*/openmausbot serve --tailscale$' && [ \"\$(sed -n 3p '$T/relier.log')\" = 'systemctl start mausbot.service' ] && ! grep -q 'relay\|tunnel' '$T/relier.log'"

: > "$LOG"
lancer retirer
verif "retirer sans --oui : rien n'est retiré" bash -c "[ \$(cat '$T/code') = 0 ] && grep -q \"Rien n'a été retiré\" '$T/sortie' && [ -e '$T/r/etc/mausbot-jarvis/regle-ufw' ] && [ ! -s '$LOG' ]"
lancer retirer --oui
verif "retirer --oui : service, règles, Node, commande retirés ; dossier de mausbot gardé" bash -c "[ \$(cat '$T/code') = 0 ] && grep -qx 'systemctl disable --now mausbot.service' '$LOG' && grep -q '^ufw delete allow in on tailscale0 from 100.90.57.141 ' '$LOG' && grep -qx 'systemctl disable --now mausbot-boucle.service' '$LOG' && [ ! -e '$UN' ] && [ ! -e '$UB' ] && [ ! -e '$T/r/etc/mausbot-jarvis' ] && [ ! -e '$T/r/opt/mausbot-node' ] && [ ! -e '$T/r/usr/local/bin/mausbot-relier' ] && [ -d '$H' ]"
# même défaut que celui vu chez Orca le 4/12/2026 : userdel en échec masqué, « effacés » annoncé à tort
MAUSBOT_USERDEL_ECHOUE=1 lancer retirer --oui --compte
verif "retirer --compte, userdel en échec : code 1, il dit que le compte est encore là, jamais « effacés »" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'encore là' '$T/sortie' && ! grep -q 'dossier effacés' '$T/sortie' && [ -e '$H' ]"
lancer retirer --oui --compte
verif "retirer --oui --compte : l'utilisateur et son dossier effacés aussi" bash -c "[ \$(cat '$T/code') = 0 ] && [ ! -e '$H' ] && grep -q 'pkill -u mausbot' '$LOG'"

echo; echo "Kit de MausBot : $ok réussies, $ko en échec"
[ "$ko" = 0 ]
