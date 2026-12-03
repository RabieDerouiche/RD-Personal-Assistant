#!/bin/bash
# JARVIS OS — un SECOND OpenBot (nightly-labs, openbot.run), dans Docker, pour l'essai de la recherche sur le web à la demande depuis
# l'iPhone (« trouve-moi », vols, promos), comparé à Nod (sa décision du 3/12/2026 : docs/openbot.md, « Second OpenBot (web) »).
# Cette instance ne joint QUE l'Internet public : ni JARVIS, ni rien sur la machine, ni les réseaux privés ; aucun jeton de JARVIS.
#
#   sudo bash /root/rd/jarvis-os/openbot-web/install.sh installer       (image épinglée, pare-feu d'abord, disque borné, conteneur)
#   sudo bash /root/rd/jarvis-os/openbot-web/install.sh etat            (lecture seule ; sonde depuis l'intérieur du conteneur)
#   sudo bash /root/rd/jarvis-os/openbot-web/install.sh retirer --oui   (retour arrière ; ses données restent dans data.img)
#
# Pourquoi Docker : une seconde installation systemd d'OpenBot est impossible sur la machine (son script refuse un second utilisateur),
# et le premier OpenBot (courrier, jarvis-os/openbot) garde le jeton du courrier en clair, lisible par tous ses agents : un agent qui
# lit le web n'a rien à faire dans cette instance-là.
#
# Repris de docker/instances d'OpenBot 0.82.0 (relu le 3/12/2026), sans lancer ses scripts en root : réseau pont à part sans
# trafic entre conteneurs ; pare-feu qui jette tout ce qui va du pont vers la machine et vers les plages privées, locales et
# multidiffusion ; système de fichiers en lecture seule, tmpfs comptés dans la mémoire ; disque = une image ext4 de taille fixe ;
# profil seccomp de la version (empreinte vérifiée) ; no-new-privileges ; aucun port publié.
# Écarté (dit tel quel) : « userns-remap », réglage de TOUT le démon Docker (Nod, SearXNG et changedetection disparaîtraient de sa
# vue) : l'UID 1000 du conteneur est l'UID 1000 de la machine ; LXCFS (le conteneur voit les 4 cœurs) ; « docker.service exige le
# pare-feu » (une panne arrêterait aussi Nod et SearXNG) : à la place, si le pare-feu ne se charge pas au démarrage, le conteneur
# est arrêté (openbot-web-arret.service).
#
# Banc : bash essais/openbot-web/kit.test.sh (OBW_RACINE, OBW_SIMULER, OBW_FAUX_BIN : rien de réel n'est touché).
set -euo pipefail
export LC_ALL=C

OBW_VERSION=0.82.0
# l'index multi-architecture de l'image 0.82.0 (ghcr.io, lu le 3/12/2026 ; « latest » pointait au même endroit) ; révision 109ed89
OBW_IMAGE=ghcr.io/nightly-labs/openbot@sha256:3426c43c1effb7058a262f4dbb099ad2ccc1148454df2cb0494158915703994c
# le profil seccomp de la même version (docker/seccomp.json au tag v0.82.0 : celui de Docker, plus clone/unshare pour le bac à sable)
OBW_SECCOMP_URL=https://raw.githubusercontent.com/nightly-labs/openbot/v$OBW_VERSION/docker/seccomp.json
OBW_SECCOMP_SHA256=665289e6a1c41045f55166d0b01993c929f71df78e3a3b264f3252bb8e0b3d9e

NOM=openbot-web                          # le conteneur
RESEAU=openbot-web; PONT=br-obweb        # le réseau Docker et son pont (15 caractères au plus)
SOUS_RESEAU=${OBW_SOUS_RESEAU:-172.29.250.0/24}
MEMOIRE=${OBW_MEMOIRE:-1536m}            # plafond (tmpfs et /dev/shm compris), sans échange ; 1g trop juste (manque de mémoire au démarrage, serveur, 3/12/2026)
CPUS=${OBW_CPUS:-1}
DISQUE=${OBW_DISQUE:-8G}                 # taille de l'image ext4 de /data (réservée d'un coup sur le disque)
SHM=${OBW_SHM:-256m}                     # /dev/shm (sous 1 Gio, Chromium passe par /tmp : plus lent, mais tenu par le plafond)
TMP=${OBW_TMP:-512m}
PIDS=1024
DNS=${OBW_DNS:-1.1.1.1 9.9.9.9}          # résolveurs publics : un résolveur privé serait coupé par le pare-feu
REFUS=${OBW_REFUS:-}                     # d'autres adresses publiques à couper (serveurs qui font confiance à l'adresse de la machine)
PORTS_SONDES="22 80 443 3456 8787"       # ce qu'on essaie sur chaque adresse de la machine (8787 : JARVIS ; 3456 : le pont de Nod)
PLAGES="0.0.0.0/8 10.0.0.0/8 100.64.0.0/10 127.0.0.0/8 169.254.0.0/16 172.16.0.0/12 192.0.0.0/24 192.168.0.0/16 198.18.0.0/15 224.0.0.0/4 240.0.0.0/4"

KIT=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
ICI=${OBW_ICI:-$KIT}
R=${OBW_RACINE:-}; SIMU=${OBW_SIMULER:-}
ETC=$R/etc/openbot-web
SECCOMP=$ETC/seccomp.json
NFT=$ETC/pare-feu.nft
UNITES=$R/etc/systemd/system
FSTAB=$R/etc/fstab
SRV=$R/srv/openbot-web
IMG=$SRV/data.img
DATA=$SRV/data
# au banc, les commandes du système sont de fausses commandes qui notent leurs arguments (jamais les vraies)
if [ -n "$SIMU" ]; then
  [ -n "${OBW_FAUX_BIN:-}" ] && [ -x "$OBW_FAUX_BIN/docker" ] || { echo "Simulation sans OBW_FAUX_BIN : rien n'est lancé."; exit 2; }
  PATH=$OBW_FAUX_BIN:$PATH
fi

dire() { printf '\n== %s\n' "$*"; }
refus() { echo "Refus : $*. Rien n'a été installé."; exit 1; }
racine_exigee() {
  [ -n "$SIMU" ] || [ "$(id -u)" = 0 ] || { echo "À lancer en root : sudo bash $0 $*"; exit 1; }
  case "$ICI" in /opt/rd|/opt/rd/*) echo "Refus : les kits se lancent depuis /root/rd, jamais depuis /opt/rd. Rien n'a été installé."; exit 1;; esac
}
# ce que le système dit (simulé au banc par OBW_DISPO et OBW_LIBRE, en Mo)
dispo() { if [ -n "$SIMU" ]; then echo "${OBW_DISPO:-4000}"; else awk '/^MemAvailable:/ {print int($2 / 1024)}' /proc/meminfo; fi; }
libre() { if [ -n "$SIMU" ]; then echo "${OBW_LIBRE:-30000}"; else local d=$1; while [ ! -e "$d" ]; do d=$(dirname "$d"); done; df -Pm "$d" | awk 'NR == 2 {print $4}'; fi; }
en_mo() { case $1 in *[gG]) echo $(( ${1%[gG]} * 1024 ));; *[mM]) echo "${1%[mM]}";; *) echo -1;; esac; }
octets() { echo $(( $(en_mo "$1") * 1024 * 1024 )); }
passerelle() { local b=${SOUS_RESEAU%/*}; echo "${b%.*}.$(( ${b##*.} + 1 ))"; }
prive() {   # vrai si l'adresse IPv4 est dans une plage coupée
  local a b c d; IFS=. read -r a b c d <<< "$1"
  [ "$a" = 0 ] || [ "$a" = 10 ] || [ "$a" = 127 ] || [ "$a" -ge 224 ] || { [ "$a" = 100 ] && [ "$b" -ge 64 ] && [ "$b" -le 127 ]; } ||
    { [ "$a" = 169 ] && [ "$b" = 254 ]; } || { [ "$a" = 172 ] && [ "$b" -ge 16 ] && [ "$b" -le 31 ]; } || { [ "$a" = 192 ] && [ "$b" = 168 ]; } ||
    { [ "$a" = 192 ] && [ "$b" = 0 ] && [ "$c" = 0 ]; } || { [ "$a" = 198 ] && { [ "$b" = 18 ] || [ "$b" = 19 ]; }; }
}
ipv4() { [[ $1 =~ ^[0-9]{1,3}(\.[0-9]{1,3}){3}(/[0-9]{1,2})?$ ]]; }

# ---------- le pare-feu (nftables, table à lui : Docker ne la touche jamais ; une règle qui jette dans une table suffit) ----------
ecrire_pare_feu() {
  local r elements
  elements=$(for r in $PLAGES $REFUS; do printf '%s, ' "$r"; done); elements=${elements%, }
  mkdir -p "$ETC" "$UNITES"
  cat > "$NFT" <<FIN
#!/usr/sbin/nft -f
# JARVIS OS (jarvis-os/openbot-web/install.sh) : le second OpenBot ne joint que l'Internet public.
# Tout ce qui entre par le pont $PONT vers la machine est jeté (sa passerelle, ses adresses publiques, Tailscale/Meshnet, JARVIS) ;
# vers une plage privée, locale, multidiffusion ou réservée, aussi ; d'un conteneur à l'autre du pont, aussi ; l'IPv6, aussi.
table inet openbot_web
delete table inet openbot_web
table inet openbot_web {
  set coupees {
    type ipv4_addr; flags interval
    elements = { $elements }
  }
  chain entree {
    type filter hook input priority -10; policy accept;
    iifname "$PONT" drop
  }
  chain transit {
    type filter hook forward priority -10; policy accept;
    iifname "$PONT" oifname "$PONT" drop
    iifname "$PONT" meta nfproto ipv6 drop
    iifname "$PONT" ip daddr @coupees drop
  }
}
FIN
  chmod 0644 "$NFT"
  cat > "$UNITES/openbot-web-pare-feu.service" <<FIN
# JARVIS OS (jarvis-os/openbot-web/install.sh)
[Unit]
Description=Pare-feu du second OpenBot (aucun accès à la machine ni aux réseaux privés)
Before=docker.service
OnFailure=openbot-web-arret.service

[Service]
Type=oneshot
RemainAfterExit=yes
ExecStart=/usr/sbin/nft -f /etc/openbot-web/pare-feu.nft

[Install]
WantedBy=multi-user.target
FIN
  cat > "$UNITES/openbot-web-arret.service" <<FIN
# JARVIS OS (jarvis-os/openbot-web/install.sh) : sans son pare-feu, le second OpenBot ne tourne pas
[Unit]
Description=Arrêt du second OpenBot (son pare-feu ne s'est pas chargé)
After=docker.service

[Service]
Type=oneshot
ExecStart=/bin/sh -c 'docker update --restart=no $NOM; docker stop --time 60 $NOM'
FIN
  chmod 0644 "$UNITES/openbot-web-pare-feu.service" "$UNITES/openbot-web-arret.service"
}

# ---------- le disque : une image ext4 de taille fixe, montée en /data du conteneur (le dossier reste à root tant qu'elle n'est pas montée)
ligne_fstab() { printf '%s %s ext4 loop,nofail,nosuid,nodev,x-systemd.before=docker.service,X-fstrim.notrim 0 2' "${IMG#$R}" "${DATA#$R}"; }
preparer_disque() {
  install -d -m 0700 "$SRV"
  if [ ! -e "$IMG" ]; then
    fallocate --length "$DISQUE" "$IMG"
    chmod 0600 "$IMG"
    mkfs.ext4 -q -m 0 -E nodiscard,root_owner=1000:1000 "$IMG"
    echo "  ✓ image de $DISQUE créée ($IMG)"
  else echo "  · image déjà là ($IMG), gardée telle quelle"; fi
  [ -d "$DATA" ] || install -d -m 0700 "$DATA"
  if ! grep -qF "$(ligne_fstab)" "$FSTAB" 2> /dev/null; then { ligne_fstab; printf '\n'; } >> "$FSTAB"; fi
  mountpoint -q "$DATA" || mount "$DATA"
  mountpoint -q "$DATA" || refus "l'image de /data n'est pas montée en $DATA"
  chown 1000:1000 "$DATA"; chmod 0700 "$DATA"
  echo "  ✓ $DATA monté (ligne dans /etc/fstab)"
}

# ---------- le conteneur ----------
lancer_conteneur() {
  local d dns=()
  for d in $DNS; do dns+=(--dns "$d"); done
  docker run -d --name "$NOM" --hostname "$NOM" \
    --restart unless-stopped \
    --network "$RESEAU" "${dns[@]}" \
    --security-opt "seccomp=${SECCOMP#$R}" --security-opt no-new-privileges:true \
    --memory "$MEMOIRE" --memory-swap "$MEMOIRE" --cpus "$CPUS" --pids-limit "$PIDS" \
    --ulimit nofile=65536:524288 \
    --shm-size "$SHM" --stop-timeout 60 \
    --read-only \
    --tmpfs "/tmp:exec,mode=1777,size=$TMP" --tmpfs /var/tmp:exec,mode=1777,size=256m \
    --tmpfs /run/lock:mode=1777,size=1m --tmpfs /run/openbot:mode=0700,uid=1000,gid=1000,size=64m \
    --mount "type=bind,source=${DATA#$R},target=/data" \
    --log-driver json-file --log-opt max-size=10m --log-opt max-file=3 \
    --label jarvis-os.kit=openbot-web \
    "$OBW_IMAGE" > /dev/null
}
# statistiques coupées avant le premier démarrage : le fichier de préférence d'OpenBot (src/main/analytics-preference-store.ts, 0.82.0),
# écrit par l'utilisateur du conteneur (jamais par root dans /data), sans réseau, seulement s'il n'existe pas
couper_statistiques() {
  docker run --rm --user 1000:1000 --network none --read-only --security-opt no-new-privileges:true \
    --mount "type=bind,source=${DATA#$R},target=/data" --entrypoint /bin/sh "$OBW_IMAGE" -c \
    'umask 077; f=/data/.config/OpenBot/openbot-analytics-preference-v1.json; [ -e "$f" ] && exit 0; mkdir -p /data/.config/OpenBot && printf "%s\n" "{\"version\":1,\"enabled\":false,\"keepOff\":true}" > "$f"'
}

installer() {
  racine_exigee installer
  local d m w
  dire "1. Vérifications"
  command -v docker > /dev/null && docker info > /dev/null 2>&1 || refus "Docker ne répond pas (le kit ne l'installe pas : il est là pour Nod)"
  command -v nft > /dev/null || refus "nft (nftables) manque"
  [ "$(en_mo "$MEMOIRE")" -ge 512 ] 2> /dev/null || refus "OBW_MEMOIRE=$MEMOIRE (attendu : 512m à 4g, par exemple 1g ou 1536m)"
  [[ $CPUS =~ ^[0-9]+(\.[0-9]+)?$ ]] || refus "OBW_CPUS=$CPUS"
  [[ $DISQUE =~ ^[0-9]+G$ ]] || refus "OBW_DISQUE=$DISQUE (attendu : un nombre de Go, par exemple 8G)"
  ipv4 "$SOUS_RESEAU" || refus "OBW_SOUS_RESEAU=$SOUS_RESEAU"
  for d in $DNS; do ipv4 "$d" && ! prive "$d" || refus "le résolveur $d n'est pas une adresse IPv4 publique (le pare-feu le couperait)"; done
  for d in $REFUS; do ipv4 "$d" || refus "OBW_REFUS : $d n'est pas une adresse ou une plage IPv4"; done
  m=$(( $(en_mo "$MEMOIRE") + 500 )); d=$(dispo); [ "$d" -ge "$m" ] || refus "$d Mo de mémoire disponibles, il en faut $m"
  echo "  ✓ mémoire disponible : $d Mo (plafond du conteneur : $MEMOIRE)"
  w=$(libre "$R/var/lib/docker"); [ "$w" -ge 6000 ] || refus "$w Mo libres pour les images de Docker, il en faut 6000 (l'image fait 1,4 Go compressée)"
  m=$(( ${DISQUE%G} * 1024 + 1000 )); w=$(libre "$SRV"); [ "$w" -ge "$m" ] || refus "$w Mo libres pour /srv, il en faut $m (image de $DISQUE réservée d'un coup)"
  echo "  ✓ disque libre"
  if ! docker network inspect "$RESEAU" > /dev/null 2>&1 && [ -n "$(ip -4 route show root "$SOUS_RESEAU" 2> /dev/null; ip -4 route show match "$(passerelle)" 2> /dev/null | grep -v '^default')" ]; then
    refus "$SOUS_RESEAU recouvre un réseau déjà là (OBW_SOUS_RESEAU pour en choisir un autre)"
  fi
  if docker info --format '{{.SecurityOptions}}' 2> /dev/null | grep -q name=userns; then echo "  ✓ userns-remap actif"
  else echo "  · userns-remap absent (réglage de tout Docker, non touché) : l'UID 1000 du conteneur est l'UID 1000 de la machine ($(getent passwd 1000 | cut -d: -f1 || true))"; fi

  dire "2. Profil seccomp de la version $OBW_VERSION (empreinte vérifiée)"
  mkdir -p "$ETC"
  curl --fail --location --proto '=https' --proto-redir '=https' --tlsv1.2 --silent --show-error --retry 3 -o "$SECCOMP.nouveau" "$OBW_SECCOMP_URL" ||
    refus "téléchargement du profil seccomp impossible"
  [ "$(sha256sum "$SECCOMP.nouveau" | cut -c1-64)" = "$OBW_SECCOMP_SHA256" ] ||
    { rm -f "$SECCOMP.nouveau"; refus "le profil seccomp téléchargé n'a pas l'empreinte écrite dans ce kit"; }
  mv -f "$SECCOMP.nouveau" "$SECCOMP"; chmod 0644 "$SECCOMP"
  echo "  ✓ $SECCOMP"

  dire "3. Image épinglée ($OBW_VERSION, par empreinte)"
  docker pull --quiet "$OBW_IMAGE" > /dev/null || refus "l'image $OBW_IMAGE ne se tire pas"
  w=$(docker image inspect -f '{{index .Config.Labels "org.opencontainers.image.version"}} {{.Architecture}}' "$OBW_IMAGE")
  case "$w" in "$OBW_VERSION amd64"|"$OBW_VERSION arm64") echo "  ✓ image $w";; *) refus "l'image tirée dit « $w », pas la version $OBW_VERSION";; esac

  dire "4. Pare-feu, AVANT le réseau et le conteneur"
  ecrire_pare_feu
  nft -c -f "$NFT" || refus "nft refuse $NFT"
  systemctl daemon-reload
  systemctl enable --quiet openbot-web-pare-feu.service
  nft -f "$NFT" || refus "le pare-feu ne s'est pas chargé"
  systemctl start openbot-web-pare-feu.service
  nft list table inet openbot_web > /dev/null 2>&1 || refus "la table nft openbot_web n'est pas là après chargement"
  echo "  ✓ table nft « inet openbot_web » chargée, remise à chaque démarrage avant Docker (openbot-web-pare-feu.service)"

  dire "5. Réseau $RESEAU ($SOUS_RESEAU, pont $PONT, sans trafic entre conteneurs, sans IPv6)"
  if docker network inspect "$RESEAU" > /dev/null 2>&1; then echo "  · déjà là"
  else docker network create --driver bridge --subnet "$SOUS_RESEAU" --ipv6=false \
      --opt "com.docker.network.bridge.name=$PONT" --opt com.docker.network.bridge.enable_icc=false "$RESEAU" > /dev/null
    echo "  ✓ créé"; fi
  w=$(docker network inspect -f '{{index .Options "com.docker.network.bridge.name"}} {{index .Options "com.docker.network.bridge.enable_icc"}}' "$RESEAU")
  [ "$w" = "$PONT false" ] || refus "le réseau $RESEAU existe mais n'est pas le bon (« $w »)"

  dire "6. Disque de /data ($DISQUE)"
  preparer_disque

  dire "7. Conteneur $NOM (mémoire $MEMOIRE sans échange, $CPUS CPU, aucun port publié)"
  if docker container inspect "$NOM" > /dev/null 2>&1; then
    echo "  · un conteneur $NOM existe : arrêté puis refait (mêmes données)"
    docker stop --time 60 "$NOM" > /dev/null; docker rm "$NOM" > /dev/null
  fi
  couper_statistiques
  echo "  ✓ statistiques coupées avant le premier démarrage (préférence « keepOff »)"
  lancer_conteneur
  echo "  ✓ démarré"

  dire "Fait. Contrôle : sudo bash $ICI/install.sh etat. À faire par lui (Termius, puis l'app OpenBot) :"
  cat <<FIN
  1. sudo docker exec -it $NOM openbot login      (le compte OpenBot de l'essai, puis le code reçu par mail ; jamais par le canal du serveur)
     sudo docker exec $NOM openbot name Recherche-web
  2. iPhone, app OpenBot : le serveur « Recherche-web » apparaît dans la liste du compte (ou : sudo docker exec -it $NOM openbot mobile-connect).
  3. Ligne Claude › « Connect » (la page d'Anthropic, puis le code dans l'app).
  4. General settings : vérifier que « Share product analytics » est coupé.
  5. Un agent « Recherche » : niveau « Ask first » ; AUCUN connecteur JARVIS, aucun jeton, aucune clé de la machine.
  Mises à jour : aucune toute seule (OpenBot ne se met pas à jour dans un conteneur, et l'app n'en propose pas sans dossier de demandes) ;
  une nouvelle version passe par ce kit (empreinte relue, banc, fusion), données gardées.
FIN
}

# ---------- état (lecture seule) ----------
mauvais=0
bon() { echo "  ✓ $*"; }
mal() { echo "  ✗ $*"; mauvais=1; }
cibles() {   # ce que la sonde essaie, depuis l'intérieur du conteneur
  local a p soi
  for a in $({ passerelle; ip -4 -o addr show 2> /dev/null | awk '{print $4}' | cut -d/ -f1 | grep -v '^127\.'; } | sort -u); do
    for p in $PORTS_SONDES; do echo "hote:$a:$p"; done
  done
  echo "boucle:127.0.0.1:8787"
  echo "prive:169.254.169.254:80"
  # les autres conteneurs (Nod, SearXNG, changedetection…), le sien excepté
  soi=$(docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}} {{end}}' "$NOM" 2> /dev/null || true)
  for a in $(docker ps -q 2> /dev/null | xargs -r docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}} {{end}}' 2> /dev/null | tr ' ' '\n' | grep -v '^$' | sort -u); do
    case " $soi " in *" $a "*) continue;; esac
    echo "prive:$a:80"
  done
  echo "internet:1.1.1.1:443"
  echo "internet:api.openbot.run:443"
  echo "dns:api.openbot.run"
}
juger_sonde() {
  local cat cible res n_hote=0 n_int=0
  while read -r cat cible res; do
    case "$cat:$res" in
      hote:coupe) n_hote=$((n_hote + 1));;
      hote:*) mal "la machine répond au conteneur : $cible ($res)";;
      prive:coupe) bon "plage privée ou locale coupée : $cible";;
      prive:*) mal "plage privée ou locale joignable : $cible ($res)";;
      boucle:ouvert) mal "127.0.0.1:8787 ouvert dans le conteneur : il partage le réseau de la machine";;
      boucle:*) bon "127.0.0.1 du conteneur n'est pas celui de la machine (8787 : $res)";;
      internet:ouvert) n_int=$((n_int + 1)); bon "Internet joignable : $cible";;
      internet:*) mal "Internet injoignable : $cible ($res)";;
      dns:ok) bon "noms résolus ($cible)";;
      dns:*) mal "aucun nom résolu ($cible)";;
      ipv6:*) if [ "$cible" = 0 ]; then bon "aucune adresse IPv6 globale"; else mal "$cible adresse(s) IPv6 globale(s) (le pare-feu ne couvre que l'IPv4)"; fi;;
      *) mal "réponse de la sonde inattendue : $cat $cible $res";;
    esac
  done
  [ "$n_hote" -gt 0 ] && bon "la machine est injoignable : $n_hote essais (passerelle du pont, chacune de ses adresses ; ports $PORTS_SONDES) tous coupés"
  [ "$n_hote" -gt 0 ] || mal "aucun essai vers la machine n'a été fait"
  [ "$n_int" -gt 0 ] || mal "aucun essai vers Internet n'a abouti"
}

etat() {
  racine_exigee etat
  local w ins
  dire "Pare-feu"
  if nft list table inet openbot_web > /dev/null 2>&1; then bon "table nft « inet openbot_web » chargée"; else mal "table nft « inet openbot_web » absente"; fi
  w=$(systemctl is-enabled openbot-web-pare-feu.service 2> /dev/null || true); [ "$w" = enabled ] && bon "remise au démarrage (service activé)" || mal "openbot-web-pare-feu.service : ${w:-absent}"
  dire "Réseau et disque"
  w=$(docker network inspect -f '{{index .Options "com.docker.network.bridge.name"}} {{index .Options "com.docker.network.bridge.enable_icc"}} {{.EnableIPv6}}' "$RESEAU" 2> /dev/null || true)
  [ "$w" = "$PONT false false" ] && bon "réseau $RESEAU : pont $PONT, sans trafic entre conteneurs, sans IPv6" || mal "réseau $RESEAU : « ${w:-absent} »"
  if mountpoint -q "$DATA"; then bon "/data monté depuis $IMG ($(du -h --apparent-size "$IMG" 2> /dev/null | cut -f1 || echo ?))"; else mal "$DATA n'est pas monté"; fi
  dire "Conteneur $NOM"
  # 3/12/2026 : lu en JSON, sans gabarit Go (sur le serveur, le gabarit échouait : « pas de conteneur » alors qu'il tournait) ;
  # l'erreur de Docker est dite, et le profil seccomp appliqué est comparé à celui de la version (Docker en garde le texte entier)
  local brut err; err=$(mktemp)
  if ! brut=$(docker container inspect "$NOM" 2> "$err"); then
    mal "conteneur $NOM illisible : $(tr '\n' ' ' < "$err" | cut -c1-200)"; rm -f "$err"; echo; echo "État : à revoir."; exit 1; fi
  rm -f "$err"
  if ! ins=$(printf '%s' "$brut" | python3 -I -c '
import json, sys
c = json.load(sys.stdin)[0]; h = c.get("HostConfig") or {}; k = c.get("Config") or {}
try: ref = json.load(open(sys.argv[1]))
except (OSError, ValueError): ref = None
def sec(o):
    if not o.startswith("seccomp="): return o
    try: return "seccomp=" + ("version" if ref is not None and json.loads(o[8:]) == ref else "autre")
    except ValueError: return "seccomp=autre"
v = [("etat", (c.get("State") or {}).get("Status", "")), ("image", k.get("Image", "")), ("reseau", h.get("NetworkMode", "")),
     ("ports", len(h.get("PortBindings") or {})), ("redemarrage", (h.get("RestartPolicy") or {}).get("Name", "")),
     ("memoire", h.get("Memory") or 0), ("echange", h.get("MemorySwap") or 0), ("cpus", h.get("NanoCpus") or 0),
     ("lecture_seule", "true" if h.get("ReadonlyRootfs") else "false"), ("privilegie", "true" if h.get("Privileged") else "false"),
     ("securite", " ".join(sec(o) for o in h.get("SecurityOpt") or [])),
     ("montages", "".join(str(m.get("Source", "")) + ":" + str(m.get("Destination", "")) + " " for m in c.get("Mounts") or [])),
     ("env", " ".join(k.get("Env") or []))]
for a, b in v: print(a + "=" + " ".join(str(b).split()))
' "$SECCOMP"); then mal "inspection de $NOM illisible (JSON)"; echo; echo "État : à revoir."; exit 1; fi
  val() { printf '%s\n' "$ins" | sed -n "s/^$1=//p"; }
  [ "$(val etat)" = running ] && bon "en marche" || mal "état : $(val etat)"
  [ "$(val image)" = "$OBW_IMAGE" ] && bon "image épinglée ($OBW_VERSION, ${OBW_IMAGE##*@})" || mal "image : $(val image) (attendu : $OBW_IMAGE)"
  [ "$(val reseau)" = "$RESEAU" ] && bon "réseau $RESEAU (jamais celui de la machine)" || mal "réseau : $(val reseau)"
  [ "$(val ports)" = 0 ] && bon "aucun port publié" || mal "$(val ports) port(s) publié(s)"
  [ "$(val redemarrage)" = unless-stopped ] && bon "redémarrage : unless-stopped" || mal "redémarrage : $(val redemarrage)"
  if [ "$(val memoire)" -gt 0 ] 2> /dev/null && [ "$(val echange)" = "$(val memoire)" ]; then bon "mémoire : $(( $(val memoire) / 1048576 )) Mio, sans échange"; else mal "mémoire : $(val memoire), échange : $(val echange)"; fi
  [ "$(val cpus)" -gt 0 ] 2> /dev/null && bon "CPU : $(awk -v n="$(val cpus)" 'BEGIN {print n / 1e9}')" || mal "CPU sans limite"
  [ "$(val lecture_seule)" = true ] && [ "$(val privilegie)" = false ] && bon "système en lecture seule, non privilégié" || mal "lecture seule : $(val lecture_seule), privilégié : $(val privilegie)"
  case " $(val securite) " in *" seccomp=version "*) ;; *) false;; esac && case " $(val securite) " in *" no-new-privileges:true "*) ;; *) false;; esac \
    && bon "seccomp de la version, no-new-privileges" || mal "options de sécurité : $(val securite) (attendu : seccomp=version et no-new-privileges:true)"
  [ "$(val montages | sed 's/ *$//')" = "${DATA#$R}:/data" ] && bon "un seul montage : /data" || mal "montages : $(val montages)"
  case " $(val env) " in *JARVIS*|*TOKEN*|*_KEY=*|*SECRET*) mal "une variable qui ressemble à une clé est passée au conteneur";; *) bon "aucune clé ni jeton dans son environnement";; esac
  if [ "$(val etat)" = running ]; then
    dire "Sonde depuis l'intérieur du conteneur (4 s au plus par essai, en parallèle)"
    # shellcheck disable=SC2046
    juger_sonde < <(docker exec -i "$NOM" bash -s -- $(cibles) < "$KIT/sonde.sh")
    dire "OpenBot"
    docker exec "$NOM" openbot status 2>&1 | sed 's/^/  /' || true
  fi
  echo
  if [ "$mauvais" = 0 ]; then echo "État : bon."; else echo "État : à revoir (✗ plus haut). Retour arrière : sudo bash $ICI/install.sh retirer --oui"; exit 1; fi
}

retirer() {
  racine_exigee retirer
  [ "${1:-}" = --oui ] || { echo "Retirer le second OpenBot : sudo bash $0 retirer --oui (ses données restent dans $IMG)"; exit 1; }
  dire "Retrait du second OpenBot (ses données restent)"
  if docker container inspect "$NOM" > /dev/null 2>&1; then
    docker exec "$NOM" openbot logout > /dev/null 2>&1 || true
    docker stop --time 60 "$NOM" > /dev/null || true
    docker rm "$NOM" > /dev/null
    echo "  ✓ conteneur retiré"
  fi
  docker network rm "$RESEAU" > /dev/null 2>&1 || true
  # le pare-feu en dernier : il reste tant qu'un conteneur peut être sur le pont
  systemctl disable --quiet openbot-web-pare-feu.service 2> /dev/null || true
  rm -f "$UNITES/openbot-web-pare-feu.service" "$UNITES/openbot-web-arret.service"
  systemctl daemon-reload
  nft delete table inet openbot_web 2> /dev/null || true
  echo "  ✓ réseau et pare-feu retirés"
  if mountpoint -q "$DATA"; then umount "$DATA"; fi
  if [ -f "$FSTAB" ]; then grep -vF "$(ligne_fstab)" "$FSTAB" > "$FSTAB.openbot-web" || true; cat "$FSTAB.openbot-web" > "$FSTAB"; rm -f "$FSTAB.openbot-web"; fi
  echo "  ✓ /data démonté, ligne retirée de /etc/fstab"
  echo "  · gardés : $IMG (ses conversations, sa connexion à Claude, son compte), $SECCOMP, l'image Docker."
  echo "    Tout effacer : sudo rm -rf ${SRV#$R} ${ETC#$R} && sudo docker image rm $OBW_IMAGE"
  echo "  · le serveur reste dans la liste de son compte OpenBot, hors ligne : à retirer dans l'app."
}

case "${1:-}" in
  installer) installer;;
  etat) etat;;
  retirer) shift; retirer "$@";;
  *) echo "Usage : sudo bash $0 installer | etat | retirer --oui"; exit 1;;
esac
