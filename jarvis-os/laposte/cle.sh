#!/bin/bash
# JARVIS OS — la clé de l'API « Suivi » de La Poste (0.153.0) : l'état officiel des colis Colissimo, Chronopost et La Poste dans Achats › Commandes.
# Lancé par root, TAPÉ PAR LUI dans Termius (la clé ne passe jamais par une conversation ni par le dépôt) :
#   sudo bash /root/rd/jarvis-os/laposte/cle.sh poser      (demande la clé sans l'afficher, la vérifie auprès de La Poste, puis l'enregistre)
#   sudo bash /root/rd/jarvis-os/laposte/cle.sh etat       (dit si une clé est posée ; ne l'affiche jamais)
#   sudo bash /root/rd/jarvis-os/laposte/cle.sh retirer
# Ensuite : systemctl restart jarvis (JARVIS lit la clé à son démarrage).
# La clé : developer.laposte.fr › compte › créer une application › s'abonner à l'API « Suivi » (gratuite) › copier la clé « X-Okapi-Key ».
set -euo pipefail
E=/etc/jarvis-laposte; F="$E/jarvis.env"; D=/etc/systemd/system/jarvis.service.d/laposte.conf
[ "$(id -u)" = 0 ] || { echo "À lancer par root (sudo)." >&2; exit 1; }
case "${1:-}" in
  poser)
    read -rsp "Colle ta clé La Poste (rien ne s'affiche), puis Entrée : " K; echo
    K="$(printf '%s' "$K" | tr -d '[:space:]')"
    [[ "$K" =~ ^[A-Za-z0-9._-]{20,200}$ ]] || { echo "Ce n'est pas une clé La Poste (lettres, chiffres, 20 à 200 caractères) : rien enregistré." >&2; exit 1; }
    # vérification : un numéro inventé ; une clé valable rend 400 ou 404, une clé refusée 401 ou 403. La clé passe par l'entrée standard, pas par la ligne de commande.
    C=$(printf 'X-Okapi-Key: %s\n' "$K" | curl -sS -m 15 -o /dev/null -w '%{http_code}' -H @- -H 'Accept: application/json' 'https://api.laposte.fr/suivi/v2/idships/8A00000000000?lang=fr_FR' || echo 000)
    case "$C" in
      401|403) echo "La Poste refuse cette clé (réponse $C) : rien enregistré. Vérifie qu'elle est bien abonnée à l'API « Suivi »." >&2; exit 1 ;;
      000) echo "La Poste injoignable depuis le serveur : rien enregistré." >&2; exit 1 ;;
    esac
    install -d -m 700 "$E"; umask 077; printf 'JARVIS_LAPOSTE_CLE=%s\n' "$K" > "$F.tmp"; mv "$F.tmp" "$F"; chmod 600 "$F"
    install -d -m 755 /etc/systemd/system/jarvis.service.d
    printf '[Service]\n# 0.153.0 : la clé du suivi La Poste ; elle est dans ce fichier root 600\nEnvironmentFile=-%s\n' "$F" > "$D"; chmod 644 "$D"
    systemctl daemon-reload
    echo "Clé acceptée par La Poste (réponse $C à un numéro inventé) et enregistrée. Redémarre JARVIS : systemctl restart jarvis" ;;
  etat)
    [ -f "$F" ] && echo "Clé posée ($(stat -c '%a %U' "$F"), $(wc -c < "$F") octets)" || echo "Pas de clé"
    [ -f "$D" ] && echo "Drop-in : $D" || echo "Drop-in absent" ;;
  retirer)
    rm -f "$F" "$D"; systemctl daemon-reload; echo "Clé retirée ; redémarre JARVIS (systemctl restart jarvis) pour qu'il l'oublie." ;;
  *) echo "Usage : $0 poser | etat | retirer" >&2; exit 1 ;;
esac
