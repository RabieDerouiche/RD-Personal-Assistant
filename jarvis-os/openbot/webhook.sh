#!/bin/bash
# JARVIS OS — 0.158.0 : JARVIS déclenche les routines d'OpenBot par leur webhook (sa décision du 3/12/2026 : « JARVIS tient
# l'horaire » ; docs/openbot.md, « 0.158.0 »). Dans Termius, sur le serveur, jamais par une conversation (l'adresse et le
# secret ne vont ni dans le dépôt ni dans un chat) :
#   sudo bash /root/rd/jarvis-os/openbot/webhook.sh <routine>           saisie masquée de l'adresse et du secret (whsec_…)
#   sudo bash /root/rd/jarvis-os/openbot/webhook.sh etat                dit, routine par routine, si le webhook est posé
#   sudo bash /root/rd/jarvis-os/openbot/webhook.sh retirer <routine>   le retour arrière : JARVIS ne la déclenche plus
# <routine> : un nom de jarvis-os/openbot/routines.conf (veille-du-matin, reveil, bilan-hebdo).
# Le fichier : /etc/jarvis-openbot/<routine>.json (640, root:jarvis ; dossier 750). JARVIS le relit seul : pas de redémarrage.
set -uo pipefail
ICI=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
BANC=${OPENBOT_BANC:-0}
DIR=/etc/jarvis-openbot
[ "$BANC" = 1 ] && DIR=${OPENBOT_BANC_DIR:?}
[ "$BANC" = 1 ] || [ "$(id -u)" = 0 ] || { echo "À lancer en root : sudo bash $0 ${*:-}"; exit 1; }
NOMS=$(grep -v '^\s*#' "$ICI/routines.conf" | cut -d'|' -f1 | tr -d ' ' | grep -E '^[a-z0-9][a-z0-9-]+$')
connue() { printf '%s\n' "$NOMS" | grep -qx -- "$1"; }
groupe() { getent group jarvis >/dev/null 2>&1 && [ "$BANC" != 1 ]; }
case "${1:-}" in
etat)
  for n in $NOMS; do if [ -f "$DIR/$n.json" ]; then echo "$n : posé ($(stat -c '%a %U:%G' "$DIR/$n.json"))"; else echo "$n : pas posé (JARVIS ne peut pas la déclencher)"; fi; done
  exit 0 ;;
retirer)
  connue "${2:-}" || { echo "Routine inconnue. Les routines : $(echo $NOMS)"; exit 1; }
  rm -f "$DIR/$2.json"; echo "Webhook de « $2 » retiré : JARVIS ne la déclenche plus."; exit 0 ;;
"") echo "Usage : sudo bash $0 <routine>|etat|retirer <routine>. Les routines : $(echo $NOMS)"; exit 1 ;;
esac
R=$1; connue "$R" || { echo "Routine inconnue : $R. Les routines : $(echo $NOMS)"; exit 1; }
[ "$BANC" = 1 ] || [ -t 0 ] || { echo "Il faut un vrai terminal (Termius) : ce script demande une saisie."; exit 1; }
echo "Dans l'app OpenBot, routine de « $R » › déclencheur Webhook : copie son adresse, puis son secret."
read -rs -p "Adresse du webhook (https://…, masquée) : " URL; echo
read -rs -p "Secret du webhook (whsec_…, masqué) : " SEC; echo
URL=${URL//[$'\r\n\t ']/}; SEC=${SEC//[$'\r\n\t ']/}
# mêmes règles que JARVIS (lireReglageOpenBot) : https, sans identifiants ni guillemets ; secret whsec_ de 20 à 200 caractères sûrs
[[ "$URL" =~ ^https://[A-Za-z0-9.-]+(:[0-9]{1,5})?(/[A-Za-z0-9._~%/?=\&+:-]*)?$ ]] || { echo "Adresse refusée : il faut l'adresse https du webhook, telle que l'app la donne. Rien n'a été changé."; exit 1; }
[[ "$SEC" =~ ^whsec_[A-Za-z0-9+/=_-]{20,200}$ ]] || { echo "Secret refusé : il commence par whsec_. Rien n'a été changé."; exit 1; }
install -d -m 750 "$DIR"; groupe && chown root:jarvis "$DIR"
F=$DIR/$R.json
( umask 077; printf '{"url":"%s","secret":"%s"}\n' "$URL" "$SEC" > "$F.nouveau" )
chmod 640 "$F.nouveau"; groupe && chown root:jarvis "$F.nouveau"; mv "$F.nouveau" "$F"
unset URL SEC
echo "Webhook de « $R » posé : JARVIS la déclenche à son heure, et quand tu la lances depuis l'app."
