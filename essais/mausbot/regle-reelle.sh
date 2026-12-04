#!/bin/bash
# Essai réel de la règle nft du kit, dans un espace réseau isolé (unshare -n) : la règle est chargée dans le noyau, des serveurs
# tournent sous l'uid de « mausbot » (65534 ici), et des clients essaient sous trois utilisateurs. Appelé par kit.test.sh quand
# la machine le permet (root, unshare, nft, ip, setpriv) ; sinon sauté. Sortie : une ligne « nom=code » par essai.
set -u
REGLE=$1
ip link set lo up
for a in 100.100.1.2/32 100.90.57.140/32 172.18.0.2/32 169.254.169.254/32 100.90.1.9/32; do ip addr add $a dev lo; done
M=65534; A=1
srv() { setpriv --reuid=$1 --regid=$1 --clear-groups python3 -m http.server -b $2 $3 > /dev/null 2>&1 & }
srv $M 127.0.0.1 8799; srv $M 100.100.1.2 8799; srv $M 127.0.0.1 40001
srv 0 127.0.0.1 5432; srv 0 127.0.0.1 28417; srv 0 127.0.0.1 40000; srv 0 100.100.1.2 3773; srv 0 172.18.0.2 5432
srv 0 169.254.169.254 80; srv 0 100.90.1.9 80
sleep 1.5
nft -f "$REGLE" || { echo "nft=refus"; exit 1; }
c() { local nom=$1 u=$2; shift 2; setpriv --reuid=$u --regid=$u --clear-groups curl -s -o /dev/null -m 3 "$@"; echo "$nom=$?"; }
c mausbot-son-port $M http://127.0.0.1:8799/
c mausbot-port-bas $M http://127.0.0.1:5432/
c mausbot-port-openbot $M http://127.0.0.1:28417/
c mausbot-son-port-haut $M http://127.0.0.1:40001/
c mausbot-son-tailscale $M http://100.100.1.2:8799/
c mausbot-autre-port-tailscale $M http://100.100.1.2:3773/
c mausbot-conteneur $M http://172.18.0.2:5432/
c mausbot-metadonnees $M http://169.254.169.254/
c mausbot-autre-appareil $M http://100.90.1.9/
c autre-vers-mausbot $A http://127.0.0.1:8799/
c autre-vers-mausbot-tailscale $A http://100.100.1.2:8799/
c autre-port-bas $A http://127.0.0.1:5432/
c root-vers-mausbot 0 http://127.0.0.1:8799/
c root-vers-mausbot-tailscale 0 http://100.100.1.2:8799/
c iphone-vers-mausbot 0 --interface 100.90.57.140 http://100.100.1.2:8799/
kill $(jobs -p) 2> /dev/null
