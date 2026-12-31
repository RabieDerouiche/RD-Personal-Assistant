#!/bin/bash
# JARVIS OS — Nod (n8n Labs) en essai « en double » sur le serveur de JARVIS (docs/nod.md).
#
#   sudo bash /root/rd/jarvis-os/nod/install.sh            installer ou mettre à niveau (idempotent)
#   sudo bash /root/rd/jarvis-os/nod/install.sh --etat     dire où on en est, sans rien changer
#
# Toujours depuis /root/rd (clone de root), jamais depuis /opt/rd. Ce que fait le script :
#   1. Docker (paquets d'Ubuntu), journaux bornés ; rien n'est publié hors de 127.0.0.1.
#   2. Nod à une version épinglée (source clonée dans /opt/nod/src, images construites sur place).
#   3. OCP à une version épinglée (/opt/nod/ocp) : le pont qui fait parler Nod à Claude Code connecté à
#      l'abonnement, sous un utilisateur à part (nod-ocp), mode « multi » (clé par client, outils de Claude
#      Code vidés : --tools ""), écoute seulement sur le pont Docker de Nod (172.31.250.1:3456).
#   4. La configuration de Nod (/opt/nod/src/deployment/self-host/.env, root 600) : modèle par OCP, partage
#      d'usage, retours et traces coupés, mémoire bornée. Aucune app Composio n'est reliée.
# Ce qu'il ne fait pas (saisies dans Termius, jamais dans une conversation) : la connexion de Claude
# (relier.sh claude), le jeton du bot Telegram (relier.sh telegram), le jeton « Veilleur » de JARVIS
# (relier.sh jarvis). Retirer : desinstaller.sh.
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "À lancer en root : sudo bash $0"; exit 1; }
ICI=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
. "$ICI/versions.conf"

BASE=/opt/nod
SRC=$BASE/src
OCP=$BASE/ocp
SH=$SRC/deployment/self-host
ETC=/etc/nod
U=nod-ocp
H=/var/lib/nod-ocp
CC=$H/.local/lib/claude-code
PONT_RESEAU=172.31.250.0/24
PONT_IP=172.31.250.1
PONT_PORT=3456
BANC=${NOD_BANC:-0}            # 1 : banc (pas d'apt, ni clone ni construction de Nod, pas de systemd, pas d'ufw)
[ "$BANC" = 1 ] && SH=${NOD_BANC_SH:?}

dire() { printf '\n== %s\n' "$*"; }
etat() {
  printf 'Nod : %s\n' "$(git -C "$SRC" rev-parse --short HEAD 2>/dev/null || echo absent)"
  printf 'OCP : %s\n' "$(git -C "$OCP" rev-parse --short HEAD 2>/dev/null || echo absent)"
  printf 'Claude Code (nod-ocp) : %s\n' "$("$CC/node_modules/.bin/claude" --version 2>/dev/null | cut -d' ' -f1 || echo absent)"
  printf 'Service nod-ocp : %s\n' "$(systemctl is-active nod-ocp 2>/dev/null || true)"
  if command -v docker >/dev/null; then
    docker compose --project-directory "$SH" --file "$SH/compose.yaml" --file "$ICI/compose.jarvis.yaml" --env-file "$SH/.env" ps --format '{{.Service}} {{.State}} {{.Health}}' 2>/dev/null || true
    docker stats --no-stream --format '{{.Name}} {{.MemUsage}}' 2>/dev/null | grep -i nod || true
  fi
  free -m | awk 'NR==2{print "Mémoire disponible : " $7 " Mo"}'
}
[ "${1:-}" = --etat ] && { etat; exit 0; }

# 0. Garde-fous avant tout
dire "Contrôles"
dispo=$(free -m | awk 'NR==2{print $7}')
[ "$BANC" = 1 ] || [ "$dispo" -ge 3000 ] || { echo "Mémoire disponible $dispo Mo : il en faut 3 000 au moins. Rien n'a été changé."; exit 1; }
for p in 4310 "$PONT_PORT"; do
  if ss -ltn "( sport = :$p )" 2>/dev/null | grep -q LISTEN && ! docker ps 2>/dev/null | grep -q nod; then
    [ "$p" = "$PONT_PORT" ] && systemctl is-active -q nod-ocp 2>/dev/null && continue
    echo "Le port $p est déjà pris : rien n'a été changé."; exit 1
  fi
done
if ip -4 route 2>/dev/null | grep -q "^172\.31\.250\." && ! ip link show br-nod-ocp >/dev/null 2>&1; then
  echo "Le réseau $PONT_RESEAU est déjà utilisé sur cette machine : rien n'a été changé."; exit 1
fi

# La place : les images des vieilles versions s'effacent (la version qui tourne reste, pour un retour arrière), puis 8 Go libres exigés (la 0.11.4 en a pris environ 4)
AVANT_V=$(sed -n 's/^NOD_IMAGE_TAG=//p' "$SH/.env" 2>/dev/null | head -1 || true)   # première installation : pas de .env
if [ "$BANC" != 1 ]; then
  if command -v docker >/dev/null && [ -n "$AVANT_V" ] && [ "$AVANT_V" != "$NOD_VERSION" ]; then
    bash "$ICI/menage-images.sh" menage "$NOD_VERSION" "$AVANT_V"
  fi
  bash "$ICI/menage-images.sh" place 8000 || exit 1
fi

# 1. Docker
if [ "$BANC" != 1 ]; then
  dire "Docker (paquets d'Ubuntu)"
  if ! command -v docker >/dev/null || ! docker compose version >/dev/null 2>&1 || ! docker buildx version >/dev/null 2>&1; then
    DEBIAN_FRONTEND=noninteractive apt-get install -y -q docker.io docker-compose-v2 docker-buildx >/dev/null
  fi
  install -d -m 755 /etc/docker
  if [ ! -f /etc/docker/daemon.json ]; then
    cat > /etc/docker/daemon.json <<'JSON'
{
  "log-driver": "local",
  "log-opts": {"max-size": "10m", "max-file": "3"},
  "live-restore": true
}
JSON
    systemctl restart docker
  fi
  systemctl enable -q --now docker
fi
api=$(docker version --format '{{.Server.APIVersion}}')
[ "${api#1.}" -ge 44 ] || { echo "Docker trop ancien (API $api, il faut 25 ou plus)."; exit 1; }

# 2. Utilisateur du pont, Claude Code épinglé
dire "Utilisateur $U et Claude Code $CLAUDE_CODE_VERSION"
if ! id "$U" >/dev/null 2>&1; then
  useradd --system --home-dir "$H" --create-home --shell /usr/sbin/nologin "$U"
fi
chmod 700 "$H"
NODE=$(command -v node) || { echo "Node introuvable (installé par setup.sh de JARVIS)."; exit 1; }
NPM=$(command -v npm) || { echo "npm introuvable."; exit 1; }
CHEMIN="$(dirname "$NODE"):$(dirname "$NPM"):/usr/bin:/bin"
RELAIS=()   # banc seulement : le relais de la session et son autorité (sur le serveur : rien)
if [ "$BANC" = 1 ] && [ -n "${HTTPS_PROXY:-}" ]; then
  install -m 644 /root/.ccr/ca-bundle.crt /usr/local/share/banc-ca.crt
  RELAIS=(HTTPS_PROXY="$HTTPS_PROXY" HTTP_PROXY="$HTTPS_PROXY" NO_PROXY="${NO_PROXY:-}" NODE_EXTRA_CA_CERTS=/usr/local/share/banc-ca.crt npm_config_cafile=/usr/local/share/banc-ca.crt)
fi
comme() { (cd "$H" && runuser -u "$U" -- env -i HOME="$H" USER="$U" LOGNAME="$U" LANG=C.UTF-8 PATH="$CHEMIN" DISABLE_AUTOUPDATER=1 "${RELAIS[@]}" "$@"); }
if [ "$("$CC/node_modules/.bin/claude" --version 2>/dev/null | cut -d' ' -f1)" != "$CLAUDE_CODE_VERSION" ]; then
  comme install -d -m 700 "$H/.local/lib"
  comme npm install --prefix "$CC" --no-fund --no-audit --omit=dev "@anthropic-ai/claude-code@$CLAUDE_CODE_VERSION" | tail -1
fi

# 3. Sources épinglées (root, lecture seule pour les autres)
clone() {   # dépôt commit dossier : seulement ce commit (pas d'historique), vérifié
  if [ ! -d "$3/.git" ]; then install -d -m 755 "$3"; git -C "$3" init -q; git -C "$3" remote add origin "$1"; fi
  git -C "$3" fetch -q --depth 1 origin "$2"
  git -C "$3" -c advice.detachedHead=false checkout -q --force FETCH_HEAD
  [ "$(git -C "$3" rev-parse HEAD)" = "$2" ] || { echo "Commit inattendu dans $3."; exit 1; }
}
dire "Sources : Nod $NOD_VERSION, OCP $OCP_VERSION"
install -d -m 755 "$BASE"
[ "$BANC" = 1 ] || clone https://github.com/n8n-io/nod "$NOD_COMMIT" "$SRC"
clone https://github.com/dtzp555-max/ocp "$OCP_COMMIT" "$OCP"
chown -R root:root "$OCP"; chmod -R go-w "$OCP"

# 4. Configuration de Nod
dire "Configuration de Nod"
install -d -m 700 "$ETC"
( cd "$SH" && [ -f .env ] || sh setup.sh >/dev/null )
poser() {   # clé valeur : remplace ou ajoute dans .env (root 600)
  local f="$SH/.env"
  grep -v "^$1=" "$f" > "$f.nouveau" || true
  printf '%s=%s\n' "$1" "$2" >> "$f.nouveau"
  chmod 600 "$f.nouveau"; mv "$f.nouveau" "$f"
}
# clés du pont : une clé d'administration et une clé client pour Nod, tirées une seule fois
[ -f "$ETC/ocp-admin" ] || { umask 077; openssl rand -hex 32 > "$ETC/ocp-admin"; }
[ "$BANC" = 1 ] || poser NOD_IMAGE_TAG "$NOD_VERSION"
poser NOD_ANALYTICS_ENABLED false
poser NOD_FEEDBACK_ENABLED false
poser NOD_TRACES_URL ''
poser NOD_ONBOARDING_EMAIL_URL ''
poser NOD_SERVER_MEMORY 1g
poser NOD_BROWSER_MEMORY 1536m
poser NOD_WORKSPACE_MEMORY 1g
poser LLM_PROVIDER compatible
poser LLM_MODEL "$NOD_MODELE"
poser OPENAI_COMPATIBLE_BASE_URL "http://$PONT_IP:$PONT_PORT/v1"
poser TZ Europe/Paris

# 5. Images et démarrage
dire "Images de Nod (construites ici ; plusieurs minutes la première fois)"
DC=(docker compose --project-directory "$SH" --file "$SH/compose.yaml" --file "$ICI/compose.jarvis.yaml" --env-file "$SH/.env")
[ "$BANC" = 1 ] || "${DC[@]}" build -q
[ "$BANC" = 1 ] || docker builder prune -f >/dev/null 2>&1 || true   # le cache de construction : plusieurs Go par version

# 6. Le pont (OCP)
dire "Pont OCP (nod-ocp)"
"${DC[@]}" up -d --no-build --wait --wait-timeout 240 >/dev/null   # crée aussi le réseau br-nod-ocp
if [ ! -f "$ETC/ocp-cle" ]; then
  cle=$(comme env OCP_ADMIN_KEY="$(cat "$ETC/ocp-admin")" node --input-type=module -e "
    import { createKey } from '$OCP/keys.mjs';
    const k = createKey('nod'); process.stdout.write(k.key || k.rawKey || '');")
  [[ "$cle" =~ ^[A-Za-z0-9_-]{20,}$ ]] || { echo "Clé du pont non créée."; exit 1; }
  umask 077; printf '%s' "$cle" > "$ETC/ocp-cle"
fi
poser OPENAI_COMPATIBLE_API_KEY "$(cat "$ETC/ocp-cle")"
if [ "$BANC" != 1 ]; then
  # seul le conteneur « server » de Nod joint le pont : nft (refuse tout ce qui n'arrive pas par br-nod-ocp, la
  # machine elle-même comprise), puis ufw (qui refuse l'entrée par défaut) ouvert sur br-nod-ocp seulement
  sed -e "s|@IP@|$PONT_IP|g" -e "s|@PORT@|$PONT_PORT|g" "$ICI/nod-ocp.nft" > "$ETC/nod-ocp.nft"
  nft delete table inet nod_ocp 2>/dev/null || true
  nft -f "$ETC/nod-ocp.nft"
  install -m 644 "$ICI/nod-ocp-nft.service" /etc/systemd/system/nod-ocp-nft.service
  systemctl daemon-reload; systemctl enable -q nod-ocp-nft
  ufw status | grep -q "on br-nod-ocp" || ufw allow in on br-nod-ocp to "$PONT_IP" port "$PONT_PORT" proto tcp comment 'Nod vers OCP' >/dev/null
  sed -e "s|@OCP@|$OCP|g" -e "s|@CC@|$CC|g" -e "s|@H@|$H|g" -e "s|@IP@|$PONT_IP|g" -e "s|@PORT@|$PONT_PORT|g" -e "s|@NODE@|$NODE|g" -e "s|@SERVEUR@|$(sed -n 's/^COMPOSE_PROJECT_NAME=//p' "$SH/.env")-server-1|g" -e "s|@CHEMIN@|$CHEMIN|g" \
    "$ICI/nod-ocp.service" > /etc/systemd/system/nod-ocp.service
  printf 'OCP_ADMIN_KEY=%s\n' "$(cat "$ETC/ocp-admin")" > "$ETC/ocp.env"; chmod 600 "$ETC/ocp.env"
  systemctl daemon-reload
  systemctl enable -q nod-ocp
fi
"${DC[@]}" up -d --no-build --wait --wait-timeout 240 >/dev/null   # relit OPENAI_COMPATIBLE_API_KEY
[ "$BANC" = 1 ] || systemctl restart nod-ocp                        # le pont prêt, Nod redémarre et relit les modèles

dire "Fait"
etat
cat <<FIN

Suite, dans Termius (saisies jamais dans une conversation) :
  1. sudo bash /root/rd/jarvis-os/nod/relier.sh claude     (Claude Code du pont sur ton abonnement)
  2. sudo bash /root/rd/jarvis-os/nod/relier.sh telegram   (le bot Telegram de Nod, créé chez BotFather)
  3. sudo bash /root/rd/jarvis-os/nod/relier.sh jarvis     (le jeton « Nod Web », profil Veilleur, créé dans JARVIS)
Puis : sudo bash /root/rd/jarvis-os/nod/routines.sh       (les routines du web, en double)
FIN
