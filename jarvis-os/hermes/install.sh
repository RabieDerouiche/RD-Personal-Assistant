#!/bin/bash
# JARVIS OS — Hermes Agent en essai sur le serveur (décidé le 23/11/2026 ; docs/hermes.md).
#
#   sudo bash /opt/rd/jarvis-os/hermes/install.sh
#
# Relançable sans risque : il remet la politique, les skills du dépôt, le service et les règles réseau à jour,
# et change de version seulement si HERMES_COMMIT a changé ici. La liaison à JARVIS (relier-jarvis.sh) et les
# routines (routines.sh) ont leur propre script ; il garde ce qu'ils ont posé. Il ne touche ni à JARVIS, ni à Panier, ni à Caddy,
# ni à ufw, et n'ouvre aucun port. Il ne démarre pas Hermes : c'est telegram.sh qui le fait, une fois
# Claude relié (connexion-claude.sh) et le bot Telegram créé.
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive

# ---- versions figées (relues avant chaque changement : journal des versions d'Hermes, du plugin, de Claude Code)
HERMES_VERSION=v1.1.3
HERMES_COMMIT=2973acab88a1580343b65a9811748f0c3e14840f            # tag v1.1.3 (relu le 2/1/2027)
HERMES_INSTALLEUR_SHA256=80750f93ed5cf7a78ebebb58626dae41cc443f75d63feceb2f0051d10d15873e   # scripts/install.sh à ce commit (relu : téléchargement coupé s'il cale, second clone sans filtre si le premier échoue, PATH de zsh et fish ; ni hôte ni sudo nouveau)
# avant : v1.1.2, d8778557d325ba4ad5c7da02ec9717c7e7b72e66, installeur 3ed57075cda8a8301b3f39347852db0dbaad6fdd9c2f3c92c8719fd7b93cb084, plugin 1e834f0eec1106d19354d5f58a0e564854ecd73f (en service : v1.0.7, 364f658)
PLUGIN_CATALOGUE=claude-subscription-directsdk                     # catalogue d'Hermes v1.1.3 : commit 8fc7b92, v0.5.14 (avant : 1e834f0, v0.5.11)
PLUGIN_COMMIT=8fc7b928c80c1401b52ff7b0228e80e0437b05c0           # celui du catalogue de la 1.1.3 : un autre commit passe pour « hors épingle » et son scan demande [y/N] ; il met Claude Code à jour seul sauf DISABLE_AUTOUPDATER=1 (posé partout où il tourne)
PLUGIN_ID=claude-subscription-directsdk-experimental
CLAUDE_CODE_VERSION=2.1.352
SEUIL_FORFAIT=85                                                   # garde du forfait partagé (son choix du 23/11/2026)
GARDE_CINQ_HEURES=0        # 0 : le garde ne regarde que la semaine (sa demande du 23/11/2026 : il remplit la fenêtre de 5 heures en testant) ; 1 : elle compte aussi

ICI=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
U=hermes
H=/home/$U
HH=$H/.hermes
CC=$H/.local/lib/claude-code
BANC=${HERMES_BANC:-0}   # 1 = banc d'essai (conteneur sans systemd) : ni service ni règles réseau chargés

dire() { printf '\n== %s\n' "$*"; }
[ "$(id -u)" = 0 ] || { echo "À lancer en root : sudo bash $0"; exit 1; }

# Ce qui est transmis à l'utilisateur hermes : un environnement propre (jamais celui de root), plus le
# proxy et les certificats s'il y en a (banc d'essai seulement ; le serveur n'en a pas).
NPM_DIR=$(dirname "$(command -v npm 2>/dev/null || echo /usr/bin/npm)")
passe=()
for v in HTTPS_PROXY https_proxy NO_PROXY no_proxy SSL_CERT_FILE REQUESTS_CA_BUNDLE CURL_CA_BUNDLE NODE_EXTRA_CA_CERTS GIT_SSL_CAINFO UV_NATIVE_TLS npm_config_cafile; do
  [ -n "${!v:-}" ] && passe+=("$v=${!v}")
done
comme_hermes() {   # runuser plutôt que sudo : même comportement avec le sudo-rs d'Ubuntu 26.04
  (cd "$H" && runuser -u "$U" -- env -i HOME="$H" USER="$U" LOGNAME="$U" LANG=C.UTF-8 \
    PATH="$H/.local/bin:$NPM_DIR:/usr/local/bin:/usr/bin:/bin" HERMES_HOME="$HH" HERMES_MANAGED_DIR=/etc/hermes \
    "${passe[@]}" "$@")
}

dire "Vérifications"
libre=$(df -BG --output=avail /home | tail -1 | tr -dc 0-9)
[ "$libre" -ge 5 ] || { echo "Il faut 5 Go libres sur /home pour Hermes (il y en a $libre)."; exit 1; }
echo "Disque libre : $libre Go (Hermes en prend environ 3)."
echo "Mémoire disponible maintenant : $(awk '/MemAvailable/{print int($2/1024)}' /proc/meminfo) Mo (Hermes : environ 350 Mo, plus 250 Mo pendant une réponse)."
command -v npm >/dev/null || { echo "npm introuvable (installé par setup.sh de JARVIS)."; exit 1; }

dire "Paquets du système"
if [ "$BANC" != 1 ]; then apt-get update -q; fi
apt-get install -y -q git curl tar coreutils ca-certificates libatomic1 nftables >/dev/null

dire "Utilisateur $U (sans mot de passe, sans shell, sans sudo)"
id "$U" >/dev/null 2>&1 || useradd --system --create-home --home-dir "$H" --shell /usr/sbin/nologin "$U"
chmod 700 "$H"
for g in sudo adm docker lxd wheel jarvis; do
  if id -nG "$U" | tr ' ' '\n' | grep -qx "$g"; then echo "Refus : $U ne doit pas être dans le groupe $g."; exit 1; fi
done
if [ -d /home/jarvis ] && [ "$(stat -c %a /home/jarvis | cut -c3)" != 0 ]; then
  echo "Attention : /home/jarvis est lisible par les autres utilisateurs ($(stat -c %a /home/jarvis)). Le service d'Hermes ne le voit pas (ProtectHome), mais mieux vaut : chmod 750 /home/jarvis"
fi

dire "Hermes $HERMES_VERSION (installeur officiel vérifié par son empreinte, lancé en tant que $U)"
deja=""
[ -d "$HH/hermes-agent/.git" ] && deja=$(comme_hermes git -C "$HH/hermes-agent" rev-parse HEAD 2>/dev/null || true)
if [ "$deja" != "$HERMES_COMMIT" ]; then
  tmp=$(mktemp)
  curl -fsSL -o "$tmp" "https://raw.githubusercontent.com/NousResearch/hermes-agent/$HERMES_COMMIT/scripts/install.sh"
  echo "$HERMES_INSTALLEUR_SHA256  $tmp" | sha256sum -c --quiet - || { echo "Empreinte de l'installeur différente : arrêt."; rm -f "$tmp"; exit 1; }
  install -o "$U" -g "$U" -m 0644 "$tmp" "$H/.installeur-hermes.sh"; rm -f "$tmp"
  comme_hermes bash "$H/.installeur-hermes.sh" --commit "$HERMES_COMMIT" --non-interactive --skip-browser --skip-computer-use --hermes-home "$HH"
else
  echo "Déjà à $HERMES_VERSION."
fi
comme_hermes hermes --version | head -1

dire "Telegram (installé maintenant : rien ne s'installe ensuite pendant que le service tourne)"
comme_hermes hermes pm install --extra messaging | tail -1

dire "Plugin de l'abonnement Claude ($PLUGIN_CATALOGUE, épinglé par le catalogue d'Hermes)"
plugin_rev=$(python3 -I -c 'import json,sys
try: print(json.load(open(sys.argv[1])).get(sys.argv[2],{}).get("revision",""))
except Exception: print("")' "$HH/plugins/.install-metadata.json" "$PLUGIN_ID")
if [ ! -d "$HH/plugins/$PLUGIN_ID" ]; then comme_hermes hermes plugins install "$PLUGIN_CATALOGUE" --ref "$PLUGIN_COMMIT" | tail -2
elif [ "$plugin_rev" != "$PLUGIN_COMMIT" ]; then echo "Plugin à ${plugin_rev:-?} : remis au commit épinglé $PLUGIN_COMMIT"
  comme_hermes hermes plugins install "$PLUGIN_CATALOGUE" --force --ref "$PLUGIN_COMMIT" | tail -2; fi
comme_hermes hermes plugins enable "$PLUGIN_ID" | tail -1

dire "Claude Code $CLAUDE_CODE_VERSION pour $U (séparé de celui de JARVIS)"
if [ "$(comme_hermes "$CC/node_modules/.bin/claude" --version 2>/dev/null | cut -d' ' -f1)" != "$CLAUDE_CODE_VERSION" ]; then
  comme_hermes mkdir -p "$CC"
  comme_hermes npm install --prefix "$CC" --no-fund --no-audit --omit=dev "@anthropic-ai/claude-code@$CLAUDE_CODE_VERSION" | tail -1
fi
comme_hermes "$CC/node_modules/.bin/claude" --version
comme_hermes ln -sfn "$CC/node_modules/.bin/claude" "$H/.local/bin/claude"   # trouvé par tout appel d'Hermes (PATH)

dire "Politique (root) : /etc/hermes"
install -d -o root -g root -m 0755 /etc/hermes
# Relié à JARVIS (relier-jarvis.sh a posé l'adresse et le jeton) : la politique reçoit son serveur MCP.
# jarvis.env n'est lu que par systemd (root), qui le passe au service : Hermes ne peut pas le lire sur le disque.
LIE=0
if [ -s /etc/hermes/jarvis.env ]; then LIE=1; chown root:root /etc/hermes/jarvis.env; chmod 0600 /etc/hermes/jarvis.env; fi
{
  if [ "$LIE" = 1 ]; then
    sed 's/@MCP@/jarvis/g' "$ICI/politique.yaml"; cat "$ICI/politique-jarvis.yaml"
    # second jeton (« Veilleur ») : le serveur « jarvis-web » de la routine qui lit le web
    if grep -q '^JARVIS_MCP_TOKEN_WEB=.' /etc/hermes/jarvis.env; then cat "$ICI/politique-jarvis-web.yaml"; fi
  else sed 's/@MCP@/no_mcp/g' "$ICI/politique.yaml"; fi
} > /etc/hermes/config.yaml.nouveau
chown root:root /etc/hermes/config.yaml.nouveau && chmod 0644 /etc/hermes/config.yaml.nouveau && mv /etc/hermes/config.yaml.nouveau /etc/hermes/config.yaml
[ "$LIE" = 1 ] && echo "Relié à JARVIS : outils du serveur MCP ouverts à Telegram et aux routines." || echo "Pas encore relié à JARVIS (relier-jarvis.sh)."
grep -q '^  jarvis-web:' /etc/hermes/config.yaml && echo "Jeton « Veilleur » posé : serveur « jarvis-web » ouvert à la seule routine du web." || true
touch /etc/hermes/.env && chown root:root /etc/hermes/.env && chmod 0644 /etc/hermes/.env
autorises=$(sed -n 's/^TELEGRAM_ALLOWED_USERS=//p' /etc/hermes/.env | tail -1)   # posé par telegram.sh ; gardé ici
{
  echo "# JARVIS OS — valeurs imposées à Hermes (root ; lisible par tous : aucun secret ici)."
  echo "GATEWAY_ALLOW_ALL_USERS=false"
  echo "TELEGRAM_ALLOW_ALL_USERS=false"
  echo "HERMES_MEDIA_DELIVERY_STRICT=true"
  echo "HERMES_TELEGRAM_DISABLE_FALLBACK_IPS=true"
  [ -n "$autorises" ] && echo "TELEGRAM_ALLOWED_USERS=$autorises"
} > /etc/hermes/.env.nouveau
mv /etc/hermes/.env.nouveau /etc/hermes/.env && chmod 0644 /etc/hermes/.env
install -o "$U" -g "$U" -m 0600 "$ICI/SOUL.md" "$HH/SOUL.md"
# model.base_url reste au niveau de l'utilisateur (voir politique.yaml) : vidé, jamais OpenRouter
comme_hermes hermes config set model.base_url "" >/dev/null

dire "Skills du dépôt : /etc/hermes/skills (root ; Hermes les lit, ne les modifie pas)"
rm -rf /etc/hermes/skills.nouveau && cp -r "$ICI/skills" /etc/hermes/skills.nouveau
chown -R root:root /etc/hermes/skills.nouveau && chmod -R u=rwX,go=rX /etc/hermes/skills.nouveau
rm -rf /etc/hermes/skills && mv /etc/hermes/skills.nouveau /etc/hermes/skills
# Ces deux réglages ne sont lus que dans ~/.hermes/config.yaml (voir politique.yaml). Les skills livrées avec
# Hermes (code, GitHub, ordinateur…) supposent un terminal qu'il n'a pas : coupées, elles n'encombrent plus chaque
# message. Celles qu'il apprendra (~/.hermes/skills, après « /skills approve ») ne sont pas dans cette liste.
comme_hermes hermes config set skills.external_dirs '["/etc/hermes/skills"]' >/dev/null
fournies=$(find "$HH/hermes-agent/skills" -name SKILL.md -exec sed -n 's/^name: *//p' {} \; 2>/dev/null | tr -d "\"'" | grep -vx 'hermes-agent' | sort -u | paste -sd, -)
[ -n "$fournies" ] && comme_hermes hermes config set skills.disabled "[$fournies]" >/dev/null
echo "Skills du dépôt : $(find /etc/hermes/skills -name SKILL.md | wc -l) ; skills livrées avec Hermes coupées : $(printf '%s' "$fournies" | tr ',' '\n' | grep -c .)."
comme_hermes hermes config check >/dev/null 2>&1 || echo "(hermes config check signale des avertissements : voir diagnostic.sh)"

dire "Service et règles réseau"
uid=$(id -u "$U")
sed "s/@UID@/$uid/g" "$ICI/sortie.nft" > /etc/hermes/sortie.nft
chmod 0644 /etc/hermes/sortie.nft
install -o root -g root -m 0644 "$ICI/hermes-sortie.service" /etc/systemd/system/hermes-sortie.service
# même PATH que l'unité officielle d'Hermes : son Node et son npm à lui (versions de son gestionnaire de paquets)
node_bin=$(ls -d "$HH"/tools/node-*/bin 2>/dev/null | sort -V | tail -1)
npm_bin=$(ls -d "$HH"/tools/npm-*/bin 2>/dev/null | sort -V | tail -1)
# 0.102.0 (relecture de sécurité) : ces deux chemins viennent du dossier de l'agent et entrent dans une unité systemd écrite par root :
# un nom de dossier piégé (saut de ligne, « # », « & ») y glissait des lignes (User=root, ExecStartPre=+…). Lettres, chiffres, . _ - seulement.
for d in "$node_bin" "$npm_bin"; do
  [ -z "$d" ] || { [[ "$d" == "$HH"/tools/* ]] && [[ "${d#"$HH"/tools/}" =~ ^(node|npm)-[A-Za-z0-9._-]+/bin$ ]]; } \
    || { echo "Refus : nom de dossier inattendu sous $HH/tools : je n'écris pas l'unité. Regarde ce dossier avant de relancer."; exit 1; }
done
chemin="${node_bin:+$node_bin:}${npm_bin:+$npm_bin:}$HH/hermes-agent/node_modules/.bin:$H/.local/bin:/usr/local/bin:/usr/bin:/bin"
sed "s#@PATH@#$chemin#" "$ICI/hermes-gateway.service" > /etc/systemd/system/hermes-gateway.service
chmod 0644 /etc/systemd/system/hermes-gateway.service
# le garde du forfait : une copie root du script (la minuterie n'exécute jamais un fichier du dépôt)
install -o root -g root -m 0755 "$ICI/garde-forfait.sh" /usr/local/sbin/hermes-garde-forfait
printf 'HERMES_SEUIL_FORFAIT=%s\nHERMES_GARDE_CINQ_HEURES=%s\n' "$SEUIL_FORFAIT" "$GARDE_CINQ_HEURES" > /etc/hermes/garde.conf && chmod 0644 /etc/hermes/garde.conf
install -o root -g root -m 0644 "$ICI/hermes-garde.service" /etc/systemd/system/hermes-garde.service
install -o root -g root -m 0644 "$ICI/hermes-garde.timer" /etc/systemd/system/hermes-garde.timer
# le réveil d'Hermes par JARVIS (routines de Grok Bot reprises, 26/11/2026) : JARVIS touche un fichier, root lance la routine « reveil »
install -o root -g root -m 0755 "$ICI/reveil.sh" /usr/local/sbin/hermes-reveil
install -o root -g root -m 0644 "$ICI/hermes-reveil.service" /etc/systemd/system/hermes-reveil.service
install -o root -g root -m 0644 "$ICI/hermes-reveil.path" /etc/systemd/system/hermes-reveil.path
if id jarvis >/dev/null 2>&1; then install -d -o jarvis -g jarvis -m 0755 /var/lib/jarvis-reveil; else install -d -m 0755 /var/lib/jarvis-reveil; fi
# la relance après la limite du forfait Claude (26/11/2026, « Fais en sorte que la relance soit automatique ») : copies root,
# état de root (700), avis pour JARVIS dans un dossier de root lisible par son groupe (750, fichiers 640)
install -d -o root -g root -m 0755 /usr/local/lib/hermes-relance
install -o root -g root -m 0644 "$ICI/limite.py" /usr/local/lib/hermes-relance/limite.py
install -o root -g root -m 0755 "$ICI/relance.sh" /usr/local/sbin/hermes-relance
install -o root -g root -m 0644 "$ICI/hermes-relance.service" /etc/systemd/system/hermes-relance.service
install -o root -g root -m 0644 "$ICI/hermes-relance.timer" /etc/systemd/system/hermes-relance.timer
install -d -o root -g root -m 0700 /var/lib/hermes-relance
if id jarvis >/dev/null 2>&1; then install -d -o root -g "$(id -gn jarvis)" -m 0750 /var/lib/hermes-relance-avis; else install -d -o root -g root -m 0750 /var/lib/hermes-relance-avis; fi
# 0.92.0 : « Hermes et ses routines » en direct dans JARVIS. À chaque passage, hermes-relance écrit un résumé assaini du cron
# d'Hermes (routines.json) dans un dossier de root lisible par le groupe de JARVIS (750, fichier 640) ; la liste fermée des
# routines et leurs libellés viennent d'une copie root de routines.conf (jamais lue dans le dépôt par la minuterie).
install -o root -g root -m 0644 "$ICI/routines.conf" /usr/local/lib/hermes-relance/routines.conf
if id jarvis >/dev/null 2>&1; then install -d -o root -g "$(id -gn jarvis)" -m 0750 /var/lib/hermes-relance-etat; else install -d -o root -g root -m 0750 /var/lib/hermes-relance-etat; fi
# 0.96.0 : administrer les routines depuis JARVIS (sa demande du 27/11/2026). JARVIS pose un ordre (lancer, pause, reprendre, horaire) dans
# un sous-dossier de /var/lib/jarvis-reveil (le seul dossier hors de chez lui où son service peut écrire), root le lit par la copie root
# d'ordres.py. Les pauses et les horaires choisis depuis JARVIS sont gardés dans /var/lib/hermes-relance (routines.pause, routines.horaire) :
# ni ce script ni routines.sh ne les effacent, ils survivent à une réinstallation.
install -o root -g root -m 0644 "$ICI/ordres.py" /usr/local/lib/hermes-relance/ordres.py
install -o root -g root -m 0755 "$ICI/ordres.sh" /usr/local/sbin/hermes-ordres
install -o root -g root -m 0644 "$ICI/hermes-ordres.service" /etc/systemd/system/hermes-ordres.service
install -o root -g root -m 0644 "$ICI/hermes-ordres.path" /etc/systemd/system/hermes-ordres.path
if id jarvis >/dev/null 2>&1; then install -d -o jarvis -g jarvis -m 0700 /var/lib/jarvis-reveil/ordres; else install -d -m 0700 /var/lib/jarvis-reveil/ordres; fi
nft -c -f /etc/hermes/sortie.nft 2>/dev/null && echo "Règles réseau : syntaxe vérifiée." || [ "$BANC" = 1 ] || { echo "Règles réseau refusées par nft : arrêt."; exit 1; }
if [ "$BANC" != 1 ]; then
  systemctl daemon-reload
  systemctl enable --now hermes-sortie.service
  systemctl enable hermes-gateway.service
  if [ -f /etc/hermes/garde.coupe ] && grep -qE '[0-9]{4}-[0-9]{2}-[0-9]{2}' /etc/hermes/garde.coupe; then
    # coupé jusqu'à une date (26/11/2026 : « le couper jusqu'au 3/12 ») : la minuterie tourne, le garde ne décide rien
    # jusqu'à cette date, puis retire le fichier et reprend seul
    rm -f /var/lib/hermes-garde/arret
    systemctl enable --now hermes-garde.timer
    echo "Garde du forfait coupé jusqu'au $(grep -oE '[0-9]{4}-[0-9]{2}-[0-9]{2}' /etc/hermes/garde.coupe | head -1) : il reprendra seul le lendemain."
  elif [ -f /etc/hermes/garde.coupe ]; then
    # garde coupé à sa demande sans date : une réinstallation ne le rallume pas
    systemctl disable --now hermes-garde.timer 2>/dev/null; rm -f /var/lib/hermes-garde/arret
    echo "Garde du forfait coupé (/etc/hermes/garde.coupe, sans date) : minuterie laissée arrêtée."
  else
    systemctl enable --now hermes-garde.timer   # toutes les 10 min : Hermes s'arrête au-delà de $SEUIL_FORFAIT % de la semaine
  fi
  systemctl enable --now hermes-reveil.path     # le réveil d'Hermes par JARVIS
  systemctl enable --now hermes-ordres.path     # les ordres de JARVIS pour les routines (lancer, pause, reprendre, horaire)
  systemctl enable --now hermes-relance.timer   # toutes les 10 min : relance UNE fois ce que la limite du forfait a coupé, après sa levée
  if [ -f /var/lib/hermes-garde/arret ]; then
    # en pause par le garde : c'est lui qui décide, avec ses nouvelles règles (il relance Hermes si le forfait le permet)
    echo "Hermes est en pause par le garde du forfait : je relance le garde, qui le redémarre si le forfait le permet."
    systemctl start hermes-garde.service || true
    journalctl -u hermes-garde -n 30 --utc --no-pager -o short-iso 2>/dev/null | grep -E ': (Forfait|Hermes|Usage) ' | tail -1 | sed -E 's/^([0-9T:-]+)[^ ]* [^ ]+ [^ ]+: /\1 UTC : /; s/T/ /; s/^/  garde : /'
  elif grep -q '^TELEGRAM_BOT_TOKEN=.' "$HH/.env" 2>/dev/null && [ -n "$autorises" ]; then
    systemctl restart hermes-gateway.service && echo "Hermes relancé avec la nouvelle version ou la nouvelle politique."
  else
    echo "Hermes n'est pas démarré : Telegram n'est pas encore configuré (telegram.sh)."
  fi
fi

dire "Fini"
cat <<FIN
Étapes suivantes (dans Termius, en SSH ; elles demandent une saisie) :
  1. sudo bash /opt/rd/jarvis-os/hermes/connexion-claude.sh   (relier Claude Code d'Hermes à ton abonnement)
  2. sudo bash /opt/rd/jarvis-os/hermes/telegram.sh           (jeton du bot et ton identifiant Telegram, puis démarrage)
  3. sudo bash /opt/rd/jarvis-os/hermes/relier-jarvis.sh      (jeton « Exécutant » créé dans JARVIS, Réglages, Assistants reliés)
Puis, sans saisie : sudo bash /opt/rd/jarvis-os/hermes/routines.sh   (pose les routines du dépôt)
Contrôle : sudo bash /opt/rd/jarvis-os/hermes/diagnostic.sh
FIN
