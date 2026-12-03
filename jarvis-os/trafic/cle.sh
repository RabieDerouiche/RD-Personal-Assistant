#!/bin/bash
# JARVIS OS — la clé PRIM d'Île-de-France Mobilités (alertes trafic Tram T13 et RER A, 0.150.0 ; script du 3/12/2026, sa demande :
# « fais-moi un script pour poser la clé »). Lancé par root, TAPÉ PAR LUI dans Termius (la clé ne passe jamais par une conversation ni par le dépôt) :
#   sudo bash /root/rd/jarvis-os/trafic/cle.sh poser      (demande la clé sans l'afficher, la fait vérifier par PRIM, puis l'enregistre)
#   sudo bash /root/rd/jarvis-os/trafic/cle.sh etat       (dit si une clé est posée ; ne l'affiche jamais)
#   sudo bash /root/rd/jarvis-os/trafic/cle.sh retirer
# Ce qu'il pose (le bloc PRIM de docs/demandes-serveur-en-attente.md) : /home/jarvis/.jarvis/prim.cle (fichier ordinaire, 600, jarvis:jarvis, la clé
# seule sur une ligne) et le drop-in jarvis.service.d/trafic.conf (JARVIS_PRIM_CLE_FICHIER). Ensuite : systemctl restart jarvis.
# La clé : prim.iledefrance-mobilites.fr › menu personnel › Mes jetons d'authentification › onglet API › Générer un jeton.
set -euo pipefail
F=${PRIM_CLE:-/home/jarvis/.jarvis/prim.cle}; DD=${PRIM_DROPIN_DIR:-/etc/systemd/system/jarvis.service.d}; D="$DD/trafic.conf"
P=${PRIM_PROPRIO:-jarvis:jarvis}; U=${PRIM_URL:-https://prim.iledefrance-mobilites.fr}; SCTL=${PRIM_SYSTEMCTL:-systemctl}
[ "$(id -u)" = 0 ] || { echo "À lancer par root (sudo)." >&2; exit 1; }
case "${1:-}" in
  poser)
    read -rsp "Colle ta clé PRIM (rien ne s'affiche), puis Entrée : " K || true; echo
    K="$(printf '%s' "${K:-}" | tr -d '[:space:]')"
    [[ "$K" =~ ^[A-Za-z0-9._-]{16,200}$ ]] || { echo "Ce n'est pas une clé PRIM (lettres, chiffres, 16 à 200 caractères) : rien enregistré." >&2; exit 1; }
    # vérification : l'info trafic du Tram T13, comme JARVIS la lit ; la clé passe par l'entrée standard (en-tête apiKey), pas par la ligne de commande
    C=$(printf 'apiKey: %s\n' "$K" | curl -sS -m 15 -o /dev/null -w '%{http_code}' -H @- -H 'Accept: application/json' \
      "$U/marketplace/v2/navitia/line_reports/lines/line%3AIDFM%3AC02344/line_reports?count=1" 2>/dev/null || true)
    case "$C" in
      200) ;;
      401|403) echo "PRIM refuse cette clé (réponse $C) : rien enregistré. Vérifie que le jeton est actif et donne accès aux « Messages Info Trafic »." >&2; exit 1 ;;
      429) echo "PRIM répond « trop de demandes » (429) : la clé n'a pas pu être vérifiée, rien enregistré. Réessaie dans quelques minutes." >&2; exit 1 ;;
      ""|000) echo "PRIM injoignable depuis le serveur : rien enregistré." >&2; exit 1 ;;
      *) echo "PRIM a répondu $C : clé non vérifiée, rien enregistré." >&2; exit 1 ;;
    esac
    Dir=$(dirname "$F"); [ -d "$Dir" ] && [ ! -L "$Dir" ] || { echo "Dossier $Dir absent (ou lien) : rien enregistré." >&2; exit 1; }
    [ -L "$F" ] && { echo "$F est un lien : refusé, rien enregistré." >&2; exit 1; }
    umask 077; T=$(mktemp "$Dir/.prim.cle.XXXXXX"); printf '%s\n' "$K" > "$T"; chown "$P" "$T"; chmod 600 "$T"; mv -f "$T" "$F"
    install -d -m 755 "$DD"
    printf '[Service]\n# 0.150.0 : la clé PRIM (alertes trafic) ; elle est dans ce fichier 600 de jarvis, jamais ici\nEnvironment=JARVIS_PRIM_CLE_FICHIER=%s\n' "$F" > "$D"; chmod 644 "$D"
    $SCTL daemon-reload
    echo "Clé acceptée par PRIM (réponse 200 pour le Tram T13) et enregistrée. Redémarre JARVIS : systemctl restart jarvis" ;;
  etat)
    if [ -L "$F" ]; then echo "Clé : $F est un lien (refusé par JARVIS)"; elif [ -f "$F" ]; then echo "Clé posée ($(stat -c '%a %U:%G' "$F"), $(wc -c < "$F") octets)"; else echo "Pas de clé"; fi
    [ -f "$D" ] && echo "Drop-in : $D" || echo "Drop-in absent" ;;
  retirer)
    rm -f "$F" "$D"; $SCTL daemon-reload; echo "Clé retirée ; redémarre JARVIS (systemctl restart jarvis) pour qu'il l'oublie." ;;
  *) echo "Usage : $0 poser | etat | retirer" >&2; exit 1 ;;
esac
