#!/bin/bash
# JARVIS OS — la clé de l'API de GG.deals (0.170.0) : les prix PC des sites de clés et des boutiques, par l'identifiant Steam, dans Jeux.
# Lancé par root, TAPÉ PAR LUI dans Termius (la clé ne passe jamais par une conversation ni par le dépôt) :
#   sudo bash /root/rd/jarvis-os/ggdeals/cle.sh poser      (demande la clé sans l'afficher, la vérifie auprès de GG.deals, puis l'enregistre)
#   sudo bash /root/rd/jarvis-os/ggdeals/cle.sh etat       (dit si une clé est posée ; ne l'affiche jamais)
#   sudo bash /root/rd/jarvis-os/ggdeals/cle.sh retirer
# Ensuite : systemctl restart jarvis (JARVIS lit la clé à son démarrage).
# La clé : compte gratuit sur gg.deals, puis la page des réglages du compte (https://gg.deals/settings/), partie API.
set -euo pipefail
E=/etc/jarvis-ggdeals; F="$E/jarvis.env"; D=/etc/systemd/system/jarvis.service.d/ggdeals.conf
[ "$(id -u)" = 0 ] || { echo "À lancer par root (sudo)." >&2; exit 1; }
case "${1:-}" in
  poser)
    read -rsp "Colle ta clé GG.deals (rien ne s'affiche), puis Entrée : " K; echo
    K="$(printf '%s' "$K" | tr -d '[:space:]')"
    [[ "$K" =~ ^[A-Za-z0-9._-]{16,200}$ ]] || { echo "Ce n'est pas une clé GG.deals (lettres, chiffres, 16 à 200 caractères) : rien enregistré." >&2; exit 1; }
    # vérification sur un jeu connu (Portal 2, identifiant Steam 620) ; la clé passe par l'entrée standard de curl, jamais par la ligne de commande
    C=$(printf 'url = "https://api.gg.deals/v1/prices/by-steam-app-id/?ids=620&region=fr&key=%s"\n' "$K" | curl -sS -m 20 -o /dev/null -w '%{http_code}' -K - -H 'Accept: application/json' || echo 000)
    case "$C" in
      200) ;;
      401|403) echo "GG.deals refuse cette clé (réponse $C) : rien enregistré." >&2; exit 1 ;;
      000) echo "GG.deals injoignable depuis le serveur : rien enregistré." >&2; exit 1 ;;
      *) echo "Réponse inattendue de GG.deals ($C) : rien enregistré ; réessaie plus tard." >&2; exit 1 ;;
    esac
    install -d -m 700 "$E"; umask 077; printf 'JARVIS_GGDEALS_CLE=%s\n' "$K" > "$F.tmp"; mv "$F.tmp" "$F"; chmod 600 "$F"
    install -d -m 755 /etc/systemd/system/jarvis.service.d
    printf '[Service]\n# 0.170.0 : la clé de GG.deals ; elle est dans ce fichier root 600\nEnvironmentFile=-%s\n' "$F" > "$D"; chmod 644 "$D"
    systemctl daemon-reload
    echo "Clé acceptée par GG.deals et enregistrée. Redémarre JARVIS : systemctl restart jarvis" ;;
  etat)
    [ -f "$F" ] && echo "Clé posée ($(stat -c '%a %U' "$F"), $(wc -c < "$F") octets)" || echo "Pas de clé"
    [ -f "$D" ] && echo "Drop-in : $D" || echo "Drop-in absent" ;;
  retirer)
    rm -f "$F" "$D"; systemctl daemon-reload; echo "Clé retirée ; redémarre JARVIS (systemctl restart jarvis) pour qu'il l'oublie." ;;
  *) echo "Usage : $0 poser | etat | retirer" >&2; exit 1 ;;
esac
