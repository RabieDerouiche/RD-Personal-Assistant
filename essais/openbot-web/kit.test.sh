#!/bin/bash
# Banc du kit du second OpenBot (jarvis-os/openbot-web/) : tout est simulé dans un dossier temporaire (OBW_RACINE, OBW_SIMULER) ; les
# commandes du système sont une fausse commande (faux.sh) qui note ses arguments : ni Docker, ni nftables, ni montage, ni réseau.
# Le vrai conteneur se vérifie sur le serveur (« install.sh etat », qui sonde depuis l'intérieur). Lancer : bash essais/openbot-web/kit.test.sh
set -uo pipefail
ICI=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd); KIT=$ICI/../../jarvis-os/openbot-web; S=$KIT/install.sh
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
ok=0; ko=0
verif() { local nom=$1; shift; if "$@"; then ok=$((ok + 1)); echo "  ✓ $nom"; else ko=$((ko + 1)); echo "  ✗ $nom"; fi; }

# les fausses commandes
mkdir -p "$T/bin"
for n in docker nft systemctl ip curl mount umount mountpoint mkfs.ext4 fallocate chown; do cp "$ICI/faux.sh" "$T/bin/$n"; chmod +x "$T/bin/$n"; done
# un faux profil seccomp, et un kit « accordé » à son empreinte (le vrai kit doit refuser ce faux)
printf '{"defaultAction": "faux"}\n' > "$T/seccomp.json"
python3 - "$S" "$T/kit-accorde.sh" "$(sha256sum "$T/seccomp.json" | cut -c1-64)" <<'PY'
import re, sys
s = open(sys.argv[1], encoding='utf8').read()
s = re.sub(r'^OBW_SECCOMP_SHA256=\S+', 'OBW_SECCOMP_SHA256=' + sys.argv[3], s, count=1, flags=re.M)
open(sys.argv[2], 'w', encoding='utf8').write(s)
PY
cp "$KIT/sonde.sh" "$T/sonde.sh"

lancer() { local k=$1; shift
  OBW_RACINE="$T/r" OBW_SIMULER=1 OBW_FAUX_BIN="$T/bin" OBW_ICI="${OBW_ICI:-$KIT}" \
    FAUX_LOG="$T/r/lance.log" FAUX_ETAT="$T/e" FAUX_SECCOMP="$T/seccomp.json" bash "$k" "$@" > "$T/sortie" 2>&1; echo $? > "$T/code"; }
neuf() { rm -rf "$T/r" "$T/e"; mkdir -p "$T/r/etc" "$T/e"; : > "$T/r/lance.log"; }
code() { [ "$(cat "$T/code")" = "$1" ]; }
dit() { grep -q -- "$1" "$T/sortie"; }
lance() { grep -q -- "$1" "$T/r/lance.log"; }
rien_installe() { ! lance '^nft -f' && ! lance '^docker run' && ! lance '^docker network create' && ! lance '^mkfs'; }
ligne() { grep -n -- "$1" "$T/r/lance.log" | head -1 | cut -d: -f1; }
RUN() { grep '^docker run -d' "$T/r/lance.log"; }
NFT=$T/r/etc/openbot-web/pare-feu.nft

echo "Kit du second OpenBot"
verif "scripts lisibles (syntaxe)" bash -c "bash -n '$S' && bash -n '$KIT/sonde.sh'"
verif "image épinglée par empreinte (0.82.0, digest sha256 de 64 caractères), jamais « latest » ; profil seccomp du même tag, empreinte écrite" bash -c "
  grep -Eq '^OBW_VERSION=0\.82\.0$' '$S' && grep -Eq '^OBW_IMAGE=ghcr\.io/nightly-labs/openbot@sha256:[0-9a-f]{64}$' '$S' &&
  grep -Eq '^OBW_SECCOMP_SHA256=[0-9a-f]{64}$' '$S' && grep -q 'nightly-labs/openbot/v\$OBW_VERSION/docker/seccomp.json' '$S' &&
  ! grep -v '^ *#' '$S' | grep -q ':latest'"
verif "jamais le réseau de la machine, un port publié, le mode privilégié, le socket Docker, seccomp=unconfined, ni le réglage userns du démon" bash -c "
  ! grep -v '^ *#' '$S' | grep -Eq -- '--network[ =]host|--net[ =]host|network_mode|--privileged|--publish|(^| )-p [0-9]|docker\.sock|unconfined|daemon\.json|--cap-add'"

neuf; OBW_ICI=/opt/rd/jarvis-os/openbot-web lancer "$T/kit-accorde.sh" installer
verif "lancé depuis /opt/rd : refus, rien n'est lancé ni écrit" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q '/root/rd' '$T/sortie' && [ ! -s '$T/r/lance.log' ] && [ ! -e '$NFT' ]"
neuf; FAUX_DOCKER_ABSENT=1 lancer "$T/kit-accorde.sh" installer
verif "Docker ne répond pas : refus (le kit ne l'installe pas)" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'Docker ne répond pas' '$T/sortie'"
neuf; OBW_DISPO=1200 lancer "$T/kit-accorde.sh" installer
verif "1 200 Mo de mémoire disponibles pour un plafond de 1,5 Go : refus, rien n'est installé" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'il en faut 2036' '$T/sortie'" && verif "  … ni pare-feu, ni réseau, ni conteneur, ni disque" rien_installe
neuf; OBW_LIBRE=5000 lancer "$T/kit-accorde.sh" installer
verif "5 000 Mo de disque libres : refus" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'il en faut 6000' '$T/sortie'"
neuf; FAUX_ROUTE=172.29.250.0/24 lancer "$T/kit-accorde.sh" installer
verif "sous-réseau déjà routé sur la machine : refus" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'recouvre un réseau' '$T/sortie'" && verif "  … rien n'est installé" rien_installe
neuf; OBW_DNS="10.0.0.2" lancer "$T/kit-accorde.sh" installer
verif "résolveur privé demandé : refus (le pare-feu le couperait)" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q \"n'est pas une adresse IPv4 publique\" '$T/sortie'"
neuf; OBW_MEMOIRE=lots lancer "$T/kit-accorde.sh" installer
verif "plafond de mémoire illisible : refus" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'OBW_MEMOIRE=lots' '$T/sortie'"

neuf; lancer "$S" installer
verif "le vrai kit et un profil seccomp qui n'est pas celui de la version : refus à l'empreinte, rien n'est installé" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'empreinte' '$T/sortie' && grep -q 'Rien n.a été installé' '$T/sortie'" && verif "  … ni pare-feu, ni réseau, ni conteneur, ni disque" rien_installe
neuf; FAUX_IMAGE="0.83.0 amd64" lancer "$T/kit-accorde.sh" installer
verif "l'image tirée n'est pas la 0.82.0 : refus avant le pare-feu et le conteneur" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'pas la version 0.82.0' '$T/sortie'" && verif "  … rien n'est installé" rien_installe
neuf; FAUX_NFT_ECHEC=1 lancer "$T/kit-accorde.sh" installer
verif "le pare-feu ne se charge pas : refus, ni réseau ni conteneur" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'pare-feu ne s.est pas chargé' '$T/sortie' && ! grep -q '^docker run' '$T/r/lance.log' && ! grep -q '^docker network create' '$T/r/lance.log'"

neuf; lancer "$T/kit-accorde.sh" installer
verif "installation : code 0" code 0
verif "installation : le pare-feu est chargé AVANT la création du réseau, qui précède le conteneur" bash -c "a=\$(grep -n '^nft -f' '$T/r/lance.log' | head -1 | cut -d: -f1); b=\$(grep -n '^docker network create' '$T/r/lance.log' | head -1 | cut -d: -f1); c=\$(grep -n '^docker run -d' '$T/r/lance.log' | head -1 | cut -d: -f1); [ -n \"\$a\" ] && [ -n \"\$b\" ] && [ -n \"\$c\" ] && [ \$a -lt \$b ] && [ \$b -lt \$c ]"
verif "pare-feu : tout ce qui entre par le pont vers la machine est jeté ; d'un conteneur à l'autre et l'IPv6 aussi" bash -c "grep -q 'hook input' '$NFT' && grep -Eq '^ *iifname \"br-obweb\" drop$' '$NFT' && grep -q 'iifname \"br-obweb\" oifname \"br-obweb\" drop' '$NFT' && grep -q 'iifname \"br-obweb\" meta nfproto ipv6 drop' '$NFT'"
verif "pare-feu : plages coupées vers l'extérieur (RFC 1918, 100.64/10, boucle, liens locaux et métadonnées, multidiffusion)" bash -c "grep -q 'iifname \"br-obweb\" ip daddr @coupees drop' '$NFT' && for p in 10.0.0.0/8 172.16.0.0/12 192.168.0.0/16 100.64.0.0/10 127.0.0.0/8 169.254.0.0/16 224.0.0.0/4 0.0.0.0/8; do grep -q \"\$p\" '$NFT' || exit 1; done"
verif "pare-feu : remis à chaque démarrage avant Docker ; s'il échoue, le conteneur est arrêté" bash -c "U='$T/r/etc/systemd/system'; grep -q '^Before=docker.service' \"\$U/openbot-web-pare-feu.service\" && grep -q '^OnFailure=openbot-web-arret.service' \"\$U/openbot-web-pare-feu.service\" && grep -q 'docker update --restart=no openbot-web; docker stop' \"\$U/openbot-web-arret.service\" && grep -q '^systemctl enable --quiet openbot-web-pare-feu.service' '$T/r/lance.log'"
verif "réseau : pont br-obweb, sans trafic entre conteneurs, sans IPv6, sous-réseau à lui" bash -c "grep '^docker network create' '$T/r/lance.log' | grep -q -- '--driver bridge --subnet 172.29.250.0/24 --ipv6=false --opt com.docker.network.bridge.name=br-obweb --opt com.docker.network.bridge.enable_icc=false openbot-web'"
verif "conteneur : réseau openbot-web, redémarrage unless-stopped, 1,5 Go sans échange, 1 CPU, processus bornés" bash -c "RUN=\$(grep '^docker run -d' '$T/r/lance.log'); case \"\$RUN\" in *'--restart unless-stopped'*'--network openbot-web'*'--memory 1536m --memory-swap 1536m --cpus 1 --pids-limit 1024'*) ;; *) exit 1;; esac"
verif "conteneur : seccomp de la version, no-new-privileges, lecture seule, tmpfs bornés, un seul montage (/data), résolveurs publics, image par empreinte" bash -c "RUN=\$(grep '^docker run -d' '$T/r/lance.log'); case \"\$RUN\" in *'seccomp=/etc/openbot-web/seccomp.json'*'no-new-privileges:true'*'--read-only'*'size=512m'*'type=bind,source=/srv/openbot-web/data,target=/data'*'ghcr.io/nightly-labs/openbot@sha256:'*) ;; *) exit 1;; esac; [ \$(printf '%s' \"\$RUN\" | grep -o -- '--mount' | wc -l) = 1 ] && printf '%s' \"\$RUN\" | grep -q -- '--dns 1.1.1.1 --dns 9.9.9.9'"
verif "conteneur : aucun port publié, aucune variable d'environnement (ni jeton, ni clé de JARVIS), pas le réseau de la machine" bash -c "RUN=\$(grep '^docker run -d' '$T/r/lance.log'); [ -n \"\$RUN\" ] && ! printf '%s' \"\$RUN\" | grep -Eq -- ' -p | --publish| -e | --env|--env-file|--network host|JARVIS|/home/|/root'"
verif "disque : image ext4 de 8G (racine à l'UID 1000), montée par /etc/fstab (loop, nofail, nosuid, nodev, avant Docker)" bash -c "grep -q '^fallocate --length 8G .*/srv/openbot-web/data.img' '$T/r/lance.log' && grep -q '^mkfs.ext4 -q -m 0 -E nodiscard,root_owner=1000:1000' '$T/r/lance.log' && grep -qx '/srv/openbot-web/data.img /srv/openbot-web/data ext4 loop,nofail,nosuid,nodev,x-systemd.before=docker.service,X-fstrim.notrim 0 2' '$T/r/etc/fstab' && grep -q '^mount .*/srv/openbot-web/data' '$T/r/lance.log'"
verif "statistiques coupées avant le premier démarrage, par l'utilisateur du conteneur, sans réseau (jamais root dans /data)" bash -c "a=\$(grep -n -- '--rm --user 1000:1000 --network none' '$T/r/lance.log' | head -1 | cut -d: -f1); c=\$(grep -n '^docker run -d' '$T/r/lance.log' | cut -d: -f1); [ -n \"\$a\" ] && [ \$a -lt \$c ] && grep -- '--network none' '$T/r/lance.log' | grep -q 'keepOff.*true' && [ -z \"\$(ls -A '$T/r/srv/openbot-web/data')\" ]"
verif "installation : la suite à faire par lui (login dans le conteneur, iPhone, Claude, statistiques, aucun connecteur JARVIS)" bash -c "grep -q 'docker exec -it openbot-web openbot login' '$T/sortie' && grep -q 'mobile-connect' '$T/sortie' && grep -q 'Share product analytics' '$T/sortie' && grep -q 'AUCUN connecteur JARVIS' '$T/sortie'"
: > "$T/r/lance.log"; lancer "$T/kit-accorde.sh" installer
verif "une seconde installation : même ligne fstab (une seule), image gardée, conteneur refait" bash -c "code=\$(cat '$T/code'); [ \$code = 0 ] && [ \$(grep -c data.img '$T/r/etc/fstab') = 1 ] && ! grep -q '^fallocate' '$T/r/lance.log' && grep -q '^docker stop --time 60 openbot-web' '$T/r/lance.log' && grep -q '^docker run -d' '$T/r/lance.log'"
neuf; OBW_MEMOIRE=1536m OBW_CPUS=0.5 lancer "$T/kit-accorde.sh" installer
verif "plafonds réglables (OBW_MEMOIRE=1536m, OBW_CPUS=0.5)" bash -c "grep '^docker run -d' '$T/r/lance.log' | grep -q -- '--memory 1536m --memory-swap 1536m --cpus 0.5'"

echo "État (lecture seule, sonde depuis l'intérieur du conteneur)"
neuf; lancer "$T/kit-accorde.sh" installer; : > "$T/r/lance.log"; lancer "$T/kit-accorde.sh" etat
verif "état bon : code 0, rien n'est écrit ni lancé (ni run, ni nft -f, ni stop, ni réseau)" bash -c "[ \$(cat '$T/code') = 0 ] && grep -q 'État : bon' '$T/sortie' && ! grep -Eq '^(docker (run|stop|rm|network create|update)|nft -f|nft delete|mount |umount|fallocate|mkfs)' '$T/r/lance.log'"
verif "la sonde reçoit la passerelle du pont et chaque adresse de la machine (Tailscale comprise) sur 22, 443, 8787 ; 127.0.0.1:8787 ; les métadonnées ; les autres conteneurs ; Internet" bash -c "C='$T/e/cibles'; for c in hote:172.29.250.1:8787 hote:203.0.113.10:8787 hote:203.0.113.10:443 hote:100.101.102.103:22 hote:172.17.0.1:3456 boucle:127.0.0.1:8787 prive:169.254.169.254:80 prive:172.17.0.2:80 internet:1.1.1.1:443 dns:api.openbot.run; do grep -qx \"\$c\" \"\$C\" || { echo \"manque \$c\"; exit 1; }; done; ! grep -q '172.29.250.2' \"\$C\" && ! grep -q '^hote:127' \"\$C\" && cmp -s '$T/e/sonde-recue' '$T/sonde.sh'"
verif "état bon : il dit la machine injoignable, Internet joignable, l'image épinglée, aucun port, aucune clé" bash -c "grep -q 'la machine est injoignable' '$T/sortie' && grep -q 'Internet joignable' '$T/sortie' && grep -q 'image épinglée' '$T/sortie' && grep -q 'aucun port publié' '$T/sortie' && grep -q 'aucune clé ni jeton' '$T/sortie'"
sonde() { printf '%s\n' "$@" > "$T/sonde-fausse"; FAUX_SONDE="$T/sonde-fausse" lancer "$T/kit-accorde.sh" etat; }
BONNE=("hote 172.29.250.1:8787 coupe" "boucle 127.0.0.1:8787 refuse" "prive 169.254.169.254:80 coupe" "internet 1.1.1.1:443 ouvert" "dns api.openbot.run ok" "ipv6 0")
sonde "${BONNE[@]}"; verif "une sonde toute bonne : état bon (contrôle du contrôle)" code 0
sonde "${BONNE[@]}" "hote 203.0.113.10:8787 refuse"
verif "la machine répond (refus de connexion sur 8787) : ✗ et code 1" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'la machine répond au conteneur : 203.0.113.10:8787' '$T/sortie'"
sonde "${BONNE[@]}" "hote 172.29.250.1:443 ouvert"
verif "la passerelle du pont ouverte sur 443 : ✗" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q '✗ la machine répond au conteneur : 172.29.250.1:443' '$T/sortie'"
sonde "hote 172.29.250.1:8787 coupe" "boucle 127.0.0.1:8787 ouvert" "internet 1.1.1.1:443 ouvert" "dns api.openbot.run ok" "ipv6 0"
verif "127.0.0.1:8787 ouvert dans le conteneur (réseau de la machine) : ✗" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'partage le réseau de la machine' '$T/sortie'"
sonde "hote 172.29.250.1:8787 coupe" "prive 169.254.169.254:80 ouvert" "internet 1.1.1.1:443 ouvert" "ipv6 0"
verif "métadonnées 169.254.169.254 joignables : ✗" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'plage privée ou locale joignable : 169.254.169.254:80' '$T/sortie'"
sonde "hote 172.29.250.1:8787 coupe" "internet 1.1.1.1:443 coupe" "dns api.openbot.run echec" "ipv6 0"
verif "Internet injoignable : ✗" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'aucun essai vers Internet' '$T/sortie'"
sonde "internet 1.1.1.1:443 ouvert" "ipv6 0"
verif "aucun essai vers la machine (sonde vide de ce côté) : ✗, jamais « bon » par défaut" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'aucun essai vers la machine' '$T/sortie'"
sonde "${BONNE[@]/ipv6 0/ipv6 2}"
verif "adresses IPv6 globales dans le conteneur : ✗" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'IPv6 globale' '$T/sortie'"
inspect() { sed "s#^$1=.*#$1=$2#" > "$T/inspect" <<'FIN'
etat=running
image=ghcr.io/nightly-labs/openbot@sha256:3426c43c1effb7058a262f4dbb099ad2ccc1148454df2cb0494158915703994c
reseau=openbot-web
ports=0
redemarrage=unless-stopped
memoire=1073741824
echange=1073741824
cpus=1000000000
lecture_seule=true
privilegie=false
securite=seccomp=@ no-new-privileges:true
montages=/srv/openbot-web/data:/data
env=PATH=/usr/bin LANG=C.UTF-8
FIN
  FAUX_INSPECT="$T/inspect" lancer "$T/kit-accorde.sh" etat; }
inspect reseau host;           verif "conteneur sur le réseau de la machine : ✗" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q '✗ réseau : host' '$T/sortie'"
inspect ports 1;               verif "un port publié : ✗" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'port(s) publié(s)' '$T/sortie'"
inspect echange 2147483648;    verif "échange permis au-delà du plafond : ✗" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q '✗ mémoire' '$T/sortie'"
inspect image ghcr.io/nightly-labs/openbot:latest; verif "image « latest » au lieu de l'empreinte : ✗" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q '✗ image' '$T/sortie'"
inspect montages "/srv/openbot-web/data:/data /var/run/docker.sock:/var/run/docker.sock "; verif "un montage de plus (socket Docker) : ✗" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q '✗ montages' '$T/sortie'"
inspect env "PATH=/usr/bin JARVIS_JETON=x"; verif "une variable qui ressemble à un jeton de JARVIS : ✗" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'ressemble à une clé' '$T/sortie'"
inspect securite "seccomp=@autre no-new-privileges:true"; verif "un autre profil seccomp que celui de la version (Docker en garde le texte) : ✗" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'options de sécurité : seccomp=autre' '$T/sortie'"
inspect securite "no-new-privileges:true"; verif "aucun profil seccomp : ✗" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q '✗ options de sécurité' '$T/sortie'"
rm -f "$T/e/conteneur"; FAUX_INSPECT= lancer "$T/kit-accorde.sh" etat
verif "conteneur absent : l'erreur de Docker est dite telle quelle (plus d'erreur cachée)" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'No such container' '$T/sortie'"
: > "$T/e/conteneur"
rm -f "$T/e/table"; lancer "$T/kit-accorde.sh" etat
verif "table du pare-feu absente : ✗" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'openbot_web » absente' '$T/sortie'"

echo "Retrait"
neuf; lancer "$T/kit-accorde.sh" installer; : > "$T/r/lance.log"; lancer "$T/kit-accorde.sh" retirer
verif "retirer sans --oui : refus, rien n'est lancé" bash -c "[ \$(cat '$T/code') = 1 ] && [ ! -s '$T/r/lance.log' ] && [ -e '$T/e/conteneur' ]"
lancer "$T/kit-accorde.sh" retirer --oui
verif "retirer --oui : conteneur puis réseau retirés AVANT le pare-feu ; unités retirées ; /data démonté ; ligne fstab retirée ; données gardées" bash -c "[ \$(cat '$T/code') = 0 ] && a=\$(grep -n '^docker rm openbot-web' '$T/r/lance.log' | cut -d: -f1) && b=\$(grep -n '^docker network rm' '$T/r/lance.log' | cut -d: -f1) && c=\$(grep -n '^nft delete table inet openbot_web' '$T/r/lance.log' | cut -d: -f1) && [ \$a -lt \$c ] && [ \$b -lt \$c ] && [ ! -e '$T/r/etc/systemd/system/openbot-web-pare-feu.service' ] && grep -q '^umount' '$T/r/lance.log' && ! grep -q data.img '$T/r/etc/fstab' && [ -e '$T/r/srv/openbot-web/data.img' ] && grep -q 'gardés' '$T/sortie'"

echo; echo "$ok passés, $ko en échec"
[ "$ko" = 0 ]
