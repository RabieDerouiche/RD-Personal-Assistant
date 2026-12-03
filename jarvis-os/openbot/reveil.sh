#!/bin/bash
# JARVIS OS — 0.158.0 : JARVIS réveille OpenBot (routine « Réveil » par webhook ; docs/openbot.md, « Le réveil »).
# Dans Termius, sur le serveur, jamais par une conversation (l'adresse et le secret ne vont ni dans le dépôt ni dans un chat) :
#   sudo bash /root/rd/jarvis-os/openbot/reveil.sh           saisie masquée de l'adresse du webhook et de son secret (whsec_…)
#   sudo bash /root/rd/jarvis-os/openbot/reveil.sh etat      dit si le réglage est posé (sans rien afficher du secret)
#   sudo bash /root/rd/jarvis-os/openbot/reveil.sh retirer   le retour arrière : JARVIS ne réveille plus OpenBot
# Le fichier : /etc/jarvis-openbot/reveil.json (640, root:jarvis ; dossier 750). JARVIS le relit seul : pas de redémarrage.
set -uo pipefail
BANC=${OPENBOT_BANC:-0}
DIR=/etc/jarvis-openbot
[ "$BANC" = 1 ] && DIR=${OPENBOT_BANC_DIR:?}
F=$DIR/reveil.json
[ "$BANC" = 1 ] || [ "$(id -u)" = 0 ] || { echo "À lancer en root : sudo bash $0 ${1:-}"; exit 1; }
groupe() { getent group jarvis >/dev/null 2>&1 && [ "$BANC" != 1 ]; }
case "${1:-}" in
etat)
  if [ -f "$F" ]; then echo "Réglage posé ($(stat -c '%a %U:%G' "$F")) : JARVIS réveille OpenBot."; else echo "Pas de réglage : JARVIS ne réveille pas OpenBot."; fi
  exit 0 ;;
retirer)
  rm -f "$F"; echo "Réglage retiré : JARVIS ne réveille plus OpenBot (ses routines planifiées continuent)."; exit 0 ;;
"") ;;
*) echo "Usage : sudo bash $0 [etat|retirer]"; exit 1 ;;
esac
[ "$BANC" = 1 ] || [ -t 0 ] || { echo "Il faut un vrai terminal (Termius) : ce script demande une saisie."; exit 1; }
echo "Dans l'app OpenBot, routine « Réveil » › déclencheur Webhook : copie son adresse, puis son secret."
read -rs -p "Adresse du webhook (https://…, masquée) : " URL; echo
read -rs -p "Secret du webhook (whsec_…, masqué) : " SEC; echo
URL=${URL//[$'\r\n\t ']/}; SEC=${SEC//[$'\r\n\t ']/}
# mêmes règles que JARVIS (lireReglageOpenBot) : https, sans identifiants ni guillemets ; secret whsec_ de 20 à 200 caractères sûrs
[[ "$URL" =~ ^https://[A-Za-z0-9.-]+(:[0-9]{1,5})?(/[A-Za-z0-9._~%/?=\&+:-]*)?$ ]] || { echo "Adresse refusée : il faut l'adresse https du webhook, telle que l'app la donne. Rien n'a été changé."; exit 1; }
[[ "$SEC" =~ ^whsec_[A-Za-z0-9+/=_-]{20,200}$ ]] || { echo "Secret refusé : il commence par whsec_. Rien n'a été changé."; exit 1; }
install -d -m 750 "$DIR"; groupe && chown root:jarvis "$DIR"
( umask 077; printf '{"url":"%s","secret":"%s"}\n' "$URL" "$SEC" > "$F.nouveau" )
chmod 640 "$F.nouveau"; groupe && chown root:jarvis "$F.nouveau"; mv "$F.nouveau" "$F"
unset URL SEC
echo "Réglage posé : JARVIS réveille OpenBot (courrier « Immédiat », lignes du Canal pour lui), au plus une fois par minute."
