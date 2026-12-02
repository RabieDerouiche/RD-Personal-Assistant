#!/bin/bash
# JARVIS OS — les trois saisies de Nod, dans Termius (docs/nod.md). Rien ne passe par une conversation.
#
#   sudo bash /root/rd/jarvis-os/nod/relier.sh claude     Claude Code du pont (nod-ocp) sur ton abonnement
#   sudo bash /root/rd/jarvis-os/nod/relier.sh telegram   le bot Telegram de Nod (jeton de BotFather)
#   sudo bash /root/rd/jarvis-os/nod/relier.sh jarvis     le jeton « Nod Web » de JARVIS (profil Veilleur)
#   sudo bash /root/rd/jarvis-os/nod/relier.sh lancement  (0.141.0, sans saisie) JARVIS peut lancer la Veille IA de Nod à la demande :
#        l'adresse et le jeton de l'API de Nod dans /etc/jarvis/nod-lancement.env (600, root), lu par systemd pour jarvis.service
#        (jarvis.service.d/nod.conf) ; JARVIS le retire de son environnement au démarrage. Puis : systemctl restart jarvis
#   sudo bash /root/rd/jarvis-os/nod/relier.sh lancement-retirer   le retour arrière
set -uo pipefail
[ "$(id -u)" = 0 ] || { echo "À lancer en root : sudo bash $0 ${1:-}"; exit 1; }
ICI=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
SH=/opt/nod/src/deployment/self-host
H=/var/lib/nod-ocp
CLAUDE=$H/.local/lib/claude-code/node_modules/.bin/claude
BANC=${NOD_BANC:-0}
[ "$BANC" = 1 ] && SH=${NOD_BANC_SH:?}
[ -f "$SH/.env" ] || { echo "Nod n'est pas installé : sudo bash $ICI/install.sh"; exit 1; }
ENVF=/etc/jarvis/nod-lancement.env; DROP=/etc/systemd/system/jarvis.service.d/nod.conf
[ "$BANC" = 1 ] && { ENVF=${NOD_BANC_LANCEMENT:?}/nod-lancement.env; DROP=${NOD_BANC_LANCEMENT}/jarvis.service.d/nod.conf; }
case "${1:-}" in
lancement)
  port=$(sed -n 's/^PORT=//p' "$SH/.env" | tail -1); cle=$(sed -n 's/^NOD_AUTH_TOKEN=//p' "$SH/.env" | tail -1)
  [[ "$port" =~ ^[0-9]{2,5}$ ]] && [ -n "$cle" ] || { echo "PORT ou NOD_AUTH_TOKEN absent de la configuration de Nod. Rien n'a été changé."; exit 1; }
  install -d -m 700 "$(dirname "$ENVF")"; install -d -m 755 "$(dirname "$DROP")"
  ( umask 077; printf 'JARVIS_NOD_URL=http://127.0.0.1:%s\nJARVIS_NOD_TOKEN=%s\n' "$port" "$cle" > "$ENVF.nouveau" ); chmod 600 "$ENVF.nouveau"; mv "$ENVF.nouveau" "$ENVF"
  printf '# 0.141.0 : « Lancer maintenant » de la Veille IA (jarvis-os/nod/relier.sh lancement)\n[Service]\nEnvironmentFile=%s\n' "$ENVF" > "$DROP"; chmod 644 "$DROP"
  [ "$BANC" = 1 ] || systemctl daemon-reload
  echo "JARVIS peut lancer la Veille IA de Nod (réglage posé, jeton dans un fichier 600). Il le prend au redémarrage : systemctl restart jarvis"
  exit 0 ;;
lancement-retirer)
  rm -f "$DROP" "$ENVF"; [ "$BANC" = 1 ] || systemctl daemon-reload
  echo "Lancement à la demande retiré. Au redémarrage de JARVIS, le bouton disparaît (la veille automatique continue)."
  exit 0 ;;
esac
[ "$BANC" = 1 ] || [ -t 0 ] || { echo "Il faut un vrai terminal (Termius) : ce script demande une saisie."; exit 1; }
DC=(docker compose --project-directory "$SH" --file "$SH/compose.yaml" --file "$ICI/compose.jarvis.yaml" --env-file "$SH/.env")
poser() {
  local f="$SH/.env"; grep -v "^$1=" "$f" > "$f.nouveau" || true
  printf '%s=%s\n' "$1" "$2" >> "$f.nouveau"; chmod 600 "$f.nouveau"; mv "$f.nouveau" "$f"
}
valeur() { sed -n "s/^$1=//p" "$SH/.env" | tail -1; }
# appel à l'API de Nod depuis la machine : le jeton passe par l'entrée de curl, jamais sur une ligne de commande
nod_api() {   # méthode chemin [corps JSON] ; le corps passe par un fichier 600 effacé aussitôt
  local corps; corps=$(mktemp); chmod 600 "$corps"; printf '%s' "${3:-}" > "$corps"
  { printf 'url = "http://localhost:%s%s"\nsilent\nmax-time = 60\nrequest = "%s"\n' "$(valeur PORT)" "$2" "$1"
    printf 'header = "authorization: Bearer %s"\n' "$(valeur NOD_AUTH_TOKEN)"
    [ -n "${3:-}" ] && printf 'header = "content-type: application/json"\ndata-binary = "@%s"\n' "$corps"
    printf 'write-out = "\\n%%{http_code}"\n'; } | curl -K -
  rm -f "$corps"
}

case "${1:-}" in
claude)
  [ -x "$CLAUDE" ] || { echo "Claude Code du pont absent : lance d'abord install.sh."; exit 1; }
  lancer() { (cd "$H" && runuser -u nod-ocp -- env -i HOME="$H" USER=nod-ocp LOGNAME=nod-ocp LANG=C.UTF-8 TERM="${TERM:-xterm}" PATH=/usr/bin:/bin DISABLE_AUTOUPDATER=1 "$CLAUDE" "$@"); }
  echo "Connexion du pont de Nod à ton abonnement Claude (le compte de ton forfait Max)."
  echo "C'est une connexion à part : ni celle de JARVIS, ni celle d'Hermes (on ne les copie pas l'une dans l'autre)."
  lancer auth login --claudeai
  lancer auth status || true
  systemctl restart nod-ocp && sleep 3 && systemctl is-active nod-ocp
  echo "Étape suivante : sudo bash $0 telegram"
  ;;

telegram)
  echo "Chez @BotFather : /newbot, un nom (« Nod »), puis /setjoingroups → Disable."
  read -r -s -p "Colle le jeton du bot (rien ne s'affiche) : " jeton; echo
  [[ "$jeton" =~ ^[0-9]{6,12}:[A-Za-z0-9_-]{30,}$ ]] || { echo "Ce n'est pas un jeton de BotFather. Rien n'a été changé."; exit 1; }
  # le même compte Telegram que celui d'Hermes (posé par jarvis-os/hermes/telegram.sh)
  moi=$(sed -n 's/^TELEGRAM_ALLOWED_USERS=//p' /etc/hermes/.env 2>/dev/null | tail -1 | cut -d, -f1)
  if ! [[ "$moi" =~ ^[0-9]{4,15}$ ]]; then
    read -r -p "Ton identifiant Telegram (chiffres, donné par @userinfobot) : " moi
    [[ "$moi" =~ ^[0-9]{4,15}$ ]] || { echo "Identifiant refusé. Rien n'a été changé."; exit 1; }
  fi
  poser TELEGRAM_ENABLED true
  poser TELEGRAM_MODE polling
  poser TELEGRAM_BOT_TOKEN "$jeton"
  poser TELEGRAM_ALLOWED_USER_ID "$moi"
  "${DC[@]}" up -d --no-build --wait --wait-timeout 240 >/dev/null && echo "Nod redémarré avec Telegram."
  echo "Dans Telegram : ouvre ton nouveau bot et appuie sur « Start ». Seul ton compte est servi."
  echo "Étape suivante : sudo bash $0 jarvis"
  ;;

jarvis)
  url=$(sed -n 's/^JARVIS_MCP_URL=//p' /etc/hermes/jarvis.env 2>/dev/null | tail -1)
  [ "$BANC" = 1 ] && url=${NOD_BANC_JARVIS:?}
  [[ "$url" =~ ^https?://[A-Za-z0-9.:-]+/mcp$ ]] || { echo "Adresse du serveur MCP de JARVIS introuvable (/etc/hermes/jarvis.env)."; exit 1; }
  echo "Dans JARVIS : Réglages, « Assistants reliés (MCP) », jeton fixe, nom « Nod Web », profil « Veilleur »,"
  echo "« Signe comme » laissé vide (ses lignes du Journal seront signées « Nod Web »)."
  read -r -s -p "Colle le jeton (rien ne s'affiche) : " jeton; echo
  [[ "$jeton" =~ ^jvf_[A-Za-z0-9_-]{20,}$ ]] || { echo "Ce n'est pas un jeton fixe de JARVIS (jvf_…). Rien n'a été changé."; exit 1; }
  # 1. le jeton est bien « Veilleur » : il lit Pilotage, il ne voit ni les mails ni la journée
  rep=$(printf 'url = "%s"\nsilent\nmax-time = 25\nrequest = "POST"\nheader = "content-type: application/json"\nheader = "authorization: Bearer %s"\ndata = "{\\"jsonrpc\\":\\"2.0\\",\\"id\\":1,\\"method\\":\\"tools/list\\"}"\n' "$url" "$jeton" | curl -K -)
  printf '%s' "$rep" | grep -q '"pilotage_lire"' || { echo "JARVIS refuse ce jeton ou ne répond pas. Rien n'a été changé."; exit 1; }
  if printf '%s' "$rep" | grep -q '"gmail_chercher"\|"jarvis_maintenant"'; then
    echo "Ce jeton voit tes mails ou ta journée : il faut le profil « Veilleur ». Rien n'a été changé."; exit 1
  fi
  # 2. Nod : un serveur MCP « JARVIS (veille) », jeton en en-tête (gardé dans le coffre de Nod)
  corps=$(printf '{"name":"JARVIS (veille)","endpoint":"%s","auth":"bearer"}' "$url")
  r=$(nod_api POST /api/apps/mcp "$corps"); code=${r##*$'\n'}; r=${r%$'\n'*}
  [ "$code" = 200 ] || { echo "Nod refuse le serveur MCP (code $code) : ${r:0:300}"; exit 1; }
  id=$(printf '%s' "$r" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const j=JSON.parse(s);process.stdout.write(String(j.id||j.proposal?.id||j.discovery?.id||""))})')
  [ -n "$id" ] || { echo "Réponse de Nod inattendue : ${r:0:300}"; exit 1; }
  corps=$(node -e 'process.stdout.write(JSON.stringify({token:process.argv[1],accountName:"Nod Web"}))' "$jeton")
  r=$(nod_api POST "/api/apps/discovery/$id/complete" "$corps"); code=${r##*$'\n'}
  [ "$code" = 200 ] || { echo "Nod n'a pas pu lister les outils de JARVIS (code $code) : ${r%$'\n'*:0:300}"; exit 1; }
  echo "JARVIS relié à Nod (profil Veilleur, signé « Nod Web »)."
  echo "Étape suivante : sudo bash $ICI/routines.sh"
  ;;

*) sed -n '2,7p' "$0"; exit 1 ;;
esac
