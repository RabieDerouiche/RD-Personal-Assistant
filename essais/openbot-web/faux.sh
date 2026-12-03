#!/bin/bash
# Fausse commande du banc du second OpenBot (essais/openbot-web/kit.test.sh) : copiée sous les noms docker, nft, systemctl, ip, curl,
# mount, umount, mountpoint, mkfs.ext4, fallocate, chown ; elle note « nom arguments » dans $FAUX_LOG et répond d'après $FAUX_ETAT
# (des fichiers témoins : table, reseau, conteneur, monte) et quelques variables FAUX_*. Elle ne touche jamais au système.
n=$(basename "$0"); E=$FAUX_ETAT
printf '%s %s\n' "$n" "$*" >> "$FAUX_LOG"
case "$n" in
  docker)
    [ -z "${FAUX_DOCKER_ABSENT:-}" ] || exit 1
    case "$1" in
      info) [ "${2:-}" = --format ] && echo "${FAUX_DOCKER_SECURITE:-[name=apparmor name=seccomp,profile=builtin name=cgroupns]}"; exit 0;;
      pull) exit 0;;
      image) echo "${FAUX_IMAGE:-0.82.0 amd64}"; exit 0;;
      network)
        case "$2" in
          inspect) [ -e "$E/reseau" ] || exit 1
            case "$*" in *EnableIPv6*) echo "${FAUX_RESEAU:-br-obweb false} false";; *) echo "${FAUX_RESEAU:-br-obweb false}";; esac;;
          create) : > "$E/reseau";;
          rm) rm -f "$E/reseau";;
        esac; exit 0;;
      container) [ -e "$E/conteneur" ] || exit 1
        if [ -n "${FAUX_INSPECT:-}" ]; then cat "$FAUX_INSPECT"; else cat <<FIN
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
securite=seccomp=/etc/openbot-web/seccomp.json no-new-privileges:true
montages=/srv/openbot-web/data:/data
env=PATH=/usr/bin:/data/.local/bin LANG=C.UTF-8 XDG_RUNTIME_DIR=/run/openbot
FIN
        fi; exit 0;;
      inspect) case "$*" in *openbot-web*) echo "172.29.250.2 ";; *) echo "172.17.0.2 ";; esac; exit 0;;
      ps) [ -e "$E/conteneur" ] && printf 'aaaa\nbbbb\n'; exit 0;;
      run) case "$*" in *" -d "*) : > "$E/conteneur";; esac; exit 0;;
      stop|update) exit 0;;
      rm) rm -f "$E/conteneur"; exit 0;;
      exec)
        case "$*" in
          *"bash -s"*) cat > "$E/sonde-recue"; shift 6; printf '%s\n' "$@" > "$E/cibles"
            if [ -n "${FAUX_SONDE:-}" ]; then cat "$FAUX_SONDE"
            else for c in "$@"; do case $c in
              hote:*) echo "hote ${c#hote:} coupe";; prive:*) echo "prive ${c#prive:} coupe";; boucle:*) echo "boucle ${c#boucle:} refuse";;
              internet:*) echo "internet ${c#internet:} ouvert";; dns:*) echo "dns ${c#dns:} ok";; esac; done; echo "ipv6 0"; fi;;
          *"openbot status"*) echo "Memory: 700 MiB free of 1024 MiB (ok)";;
        esac; exit 0;;
    esac; exit 0;;
  nft)
    case "$*" in
      "-c -f "*) exit 0;;
      "-f "*) [ -z "${FAUX_NFT_ECHEC:-}" ] || exit 1; cp "$2" "$E/table";;
      "list table inet openbot_web") [ -e "$E/table" ] || exit 1;;
      "delete table inet openbot_web") rm -f "$E/table";;
    esac; exit 0;;
  systemctl) case "$1" in is-enabled) echo enabled;; esac; exit 0;;
  ip) case "$*" in
      "-4 -o addr show") printf '1: lo    inet 127.0.0.1/8 scope host lo\n2: eth0    inet 203.0.113.10/24 scope global eth0\n3: docker0    inet 172.17.0.1/16 scope global docker0\n4: tailscale0    inet 100.101.102.103/32 scope global tailscale0\n';;
      "-4 route show root "*) [ -n "${FAUX_ROUTE:-}" ] && echo "$FAUX_ROUTE dev eth1 proto kernel scope link";;
    esac; exit 0;;
  curl) while [ $# -gt 0 ]; do [ "$1" = -o ] && { cp "$FAUX_SECCOMP" "$2"; exit 0; }; shift; done; exit 1;;
  mountpoint) [ -e "$E/monte" ];;
  mount) : > "$E/monte";;
  umount) rm -f "$E/monte";;
  fallocate) : > "${@: -1}";;
  mkfs.ext4|chown) exit 0;;
esac
