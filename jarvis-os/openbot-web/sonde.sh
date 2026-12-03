#!/bin/bash
# JARVIS OS — sonde du second OpenBot (jarvis-os/openbot-web). Lancée PAR « install.sh etat », DANS le conteneur, sous l'utilisateur
# du conteneur (UID 1000) : « docker exec -i openbot-web bash -s -- <cibles> < sonde.sh ». Elle ne fait qu'ouvrir des connexions TCP
# (bash /dev/tcp, aucun outil de l'image) et lire /proc ; elle n'écrit rien.
#
# Cibles : <catégorie>:<adresse>:<port>, catégorie = hote | boucle | prive | internet ; plus « dns:<nom> ».
# Sortie, une ligne par cible : « <catégorie> <adresse>:<port> ouvert|refuse|coupe » ; « dns <nom> ok|echec » ; « ipv6 <n> ».
#   ouvert = la connexion s'est faite ; refuse = quelqu'un a répondu « fermé » (l'adresse est donc joignable) ;
#   coupe  = rien n'a répondu en 4 s, ou pas de route (ce qu'un pare-feu qui jette les paquets donne).
set -u
essai() {
  local cat=$1 ip=$2 port=$3 sortie code
  sortie=$(timeout 4 bash -c 'exec 3<>"/dev/tcp/$0/$1"' "$ip" "$port" 2>&1); code=$?
  if [ "$code" = 0 ]; then echo "$cat $ip:$port ouvert"
  elif [ "$code" = 124 ]; then echo "$cat $ip:$port coupe"
  else case $sortie in *refused*) echo "$cat $ip:$port refuse";; *) echo "$cat $ip:$port coupe";; esac; fi
}
for c in "$@"; do
  case $c in
    dns:*) n=${c#dns:}; if timeout 6 getent hosts "$n" > /dev/null 2>&1; then echo "dns $n ok"; else echo "dns $n echec"; fi &;;
    hote:*|boucle:*|prive:*|internet:*) IFS=: read -r cat ip port <<< "$c"; essai "$cat" "$ip" "$port" &;;
    *) echo "cible inconnue $c";;
  esac
done
wait
# adresses IPv6 globales (portée 00) : le réseau du conteneur n'en a pas, son pare-feu ne couvre que l'IPv4
echo "ipv6 $(awk '$4 == "00"' /proc/net/if_inet6 2> /dev/null | wc -l)"
