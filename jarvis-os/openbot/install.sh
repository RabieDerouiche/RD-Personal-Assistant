#!/bin/bash
# JARVIS OS — OpenBot (nightly-labs, openbot.run) sur le serveur, pour son courrier « comme Grok Bot » (ses choix du 3/12/2026 :
# docs/openbot.md). OpenBot tourne sous l'utilisateur « openbot », sans sudo ; son seul accès à ses mails est le connecteur JARVIS,
# par un jeton au profil « courrier » (JARVIS 0.151.0) qui borne l'envoi lui-même.
#
#   sudo bash /root/rd/jarvis-os/openbot/install.sh installer        (télécharge la version figée, vérifie, installe, borne)
#   sudo bash /root/rd/jarvis-os/openbot/install.sh etat             (lecture seule)
#   sudo bash /root/rd/jarvis-os/openbot/install.sh retirer --oui    (retour arrière ; ses données restent dans /var/lib/openbot)
#   sudo bash /root/rd/jarvis-os/openbot/install.sh reglages         (plafond de mémoire et mises à jour d'Ubuntu la nuit, sans réinstaller
#                                                                     ni redémarrer OpenBot ; retour : reglages-retirer)
#
# Ce que le kit ajoute à l'installation d'OpenBot (son script « openbot-server-setup », relu le 3/12/2026, empreintes plus bas) :
#   - une version figée et son SHA-512 écrit ici (l'installeur d'OpenBot prend « la dernière » et croit son manifeste) ;
#   - les scripts qui tournent en root comparés à ceux qui ont été relus : un écart, et rien n'est installé ;
#   - un plafond de mémoire (MemoryMax, 90 % par défaut chez OpenBot) ;
#   - le contrôle que « openbot » n'a ni sudo, ni docker, ni adm, et ne lit ni JARVIS, ni Hermes, ni les agents, ni /root.
# Ce qu'il ne fait pas (fait par lui, dans Termius ou l'app, jamais par le canal du serveur) : « sudo openbot login » (code par mail),
# la connexion de Claude (app OpenBot, ligne Claude, « Connect »), le jeton de JARVIS (Réglages › Assistants reliés, profil Courrier),
# l'agent « Courrier » (consigne : consigne-courrier.md, niveau « Ask first »), couper « Share product analytics » (General settings).
#
# Banc : bash essais/openbot/kit.test.sh (OB_RACINE et OB_SIMULER : rien de réel n'est touché).
set -euo pipefail
export LC_ALL=C DEBIAN_FRONTEND=noninteractive

OB_VERSION=0.98.1
OB_SHA512=RksVDXoyWQYn01p3X4EZein/o+RMIPxuGDVcjoahnjvXbiuNkWiVyrQRTULi5UdXpxUrnVlrJ+Ky1J8w6wkbaA==   # manifeste du 31/12/2026, vérifié le 1/1/2027 (téléchargé, SHA-512 recalculé)
# avant : 0.97.0 ; retour arrière : le kit du commit ee4608d (version, SHA-512 et empreintes vont ensemble)
# les scripts de la version qui tournent en root, relus le 3/12/2026 (AppImage 0.82.0) ; 0.83.0 comparée le 4/12 : seul « openbot » change ;
# 0.85.0 comparée le 5/12 (dossier resources/hosting déplié sans lancer l'AppImage) : les 4 identiques à la 0.83.0 ; changent seulement
# openbot.service (TimeoutStopSec 60 → 120), packages.txt (+ fonts-liberation) et leaseweb-bootstrap.sh (leurs serveurs, jamais lancé ici)
# 0.86.1 comparée le 8/12 : tout le dossier resources/hosting identique à la 0.85.0 (diff -r)
# 0.89.0 comparée le 19/12 : les 4 identiques ; changent seulement openbot-container et move-from-boat.sh, + pool-move-user-state.sh
# (conteneur Docker et serveurs hébergés chez eux : appelés par aucun des 4 ni par openbot.service)
# 0.96.5 relue le 27/12, 0.96.9 le 29/12, 0.97.0 le 30/12, 0.98.1 le 1/1/2027 : trois des quatre ont changé (détail : docs/openbot.md, depuis « 27/12/2026 ») ; openbot-hosted-keyring identique
RELUS="openbot-server-setup=72e46162677c9d30079e91159c88bc08e4bbf38684067821241720e1ebe04775
openbot-hosted-update=61220684e33eb0fac09d1bcb34fd5bfe1622f72e885d0179fffcbb56453595e1
openbot=b43e9051d9244dc695bd611b734a62ef3bf85e5650cbbdcd1435d6f9f5e22a58
openbot-hosted-keyring=29da3f37b5bba873ea0b247b6a7f68f155a33d690ae2109e02708b4756321a1d"
MEMOIRE=2500M                    # plafond d'OpenBot (1 500 Mo atteint le 4/12/2026 ; 2 000 Mo atteint et freiné 804 fois en 5 min le 8/12 en 0.86.1 : relevé à 2 500)
MEMOIRE_AVANT=2000M              # retour arrière de « reglages »
SEUIL_RELEVE=1000                # Mo disponibles exigés pour relever le plafond (500 Mo de plus, et de la marge)
# Mises à jour automatiques d'Ubuntu la nuit : apt-daily-upgrade (6 h 35 UTC par défaut) relançait OpenBot (needrestart) à 7 h 36,
# quatre minutes avant la Veille (4/12/2026). 3 h 30 et pas 3 h : la sauvegarde de JARVIS part à 3 h (server/sauvegarde.mjs).
NUIT='*-*-* 03:30 Europe/Paris'
SEUIL_DISPO=1800                 # Mo disponibles exigés avant d'installer
SEUIL_DISQUE=3000                # Mo libres exigés dans /var/tmp et /opt (l'AppImage fait 260 Mo, dépliée bien plus)
U=openbot
GROUPES_INTERDITS='sudo|admin|wheel|docker|adm|lxd|libvirt|disk|shadow|jarvis|hermes|hermes-portail|agents|nod'
URL=https://github.com/openbot-hub/openbot/releases/download/v$OB_VERSION/OpenBot-$OB_VERSION-x86_64.AppImage

KIT=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
ICI=${OB_ICI:-$KIT}
R=${OB_RACINE:-}; SIMU=${OB_SIMULER:-}
DROPIN=$R/etc/systemd/system/openbot.service.d/jarvis.conf
APT_DROPIN=$R/etc/systemd/system/apt-daily-upgrade.timer.d/jarvis.conf
INSTALL=$R/opt/OpenBot

ecrire_plafond() {
  mkdir -p "$(dirname "$DROPIN")"
  printf '# JARVIS OS (jarvis-os/openbot/install.sh) : plafond d OpenBot, 90 %% par défaut\n[Service]\nMemoryMax=%s\n' "$1" > "$DROPIN"
  chmod 0644 "$DROPIN"
}
ecrire_nuit() {
  mkdir -p "$(dirname "$APT_DROPIN")"
  printf '# JARVIS OS (jarvis-os/openbot/install.sh) : mises à jour d Ubuntu la nuit, loin des routines (Veille 7 h 40)\n[Timer]\nOnCalendar=\nOnCalendar=%s\nRandomizedDelaySec=15m\n' "$NUIT" > "$APT_DROPIN"
  chmod 0644 "$APT_DROPIN"
}
dire() { printf '\n== %s\n' "$*"; }
lancer() { if [ -n "$SIMU" ]; then printf '%s\n' "$*" >> "$R/lance.log"; else "$@"; fi; }
racine_exigee() {
  [ -n "$SIMU" ] || [ "$(id -u)" = 0 ] || { echo "À lancer en root : sudo bash $0 $*"; exit 1; }
  case "$ICI" in /opt/rd|/opt/rd/*) echo "Refus : les kits se lancent depuis /root/rd, jamais depuis /opt/rd. Rien n'a été installé."; exit 1;; esac
}
# ce que le système dit (simulé au banc par OB_DISPO, OB_DISQUE, OB_OS, OB_GROUPES, OB_LIT)
dispo() { if [ -n "$SIMU" ]; then echo "${OB_DISPO:-4000}"; else awk '/^MemAvailable:/ {print int($2 / 1024)}' /proc/meminfo; fi; }
disque() { if [ -n "$SIMU" ]; then echo "${OB_DISQUE:-20000}"; else df -Pm "$1" | awk 'NR == 2 {print $4}'; fi; }
systeme() { if [ -n "$SIMU" ]; then echo "${OB_OS:-ubuntu 24.04}"; else (. /etc/os-release; echo "${ID:-} ${VERSION_ID:-}"); fi; }
groupes() { if [ -n "$SIMU" ]; then echo "${OB_GROUPES-openbot}"; else id -nG "$U" 2> /dev/null || true; fi; }
existe() { if [ -n "$SIMU" ]; then [ -e "$R/existe-$U" ]; else id "$U" > /dev/null 2>&1; fi; }
# vrai si « openbot » peut lire ce chemin (au banc : la liste OB_LIT, séparée par des espaces)
lit() { if [ -n "$SIMU" ]; then case " ${OB_LIT:-} " in *" $1 "*) return 0;; esac; return 1; else runuser -u "$U" -- test -r "$1" 2> /dev/null && runuser -u "$U" -- test -x "$1" 2> /dev/null; fi; }
SENSIBLES="/root /home/jarvis /home/hermes /home/hermes-portail /home/agents /home/nod /etc/jarvis /etc/sudoers.d"

# les bornes, vérifiées avant et après : aucun groupe interdit, aucun dossier sensible lisible, aucune règle sudo
bornes() {
  local g mauvais=0 p
  g=$(groupes)
  if printf '%s\n' $g | grep -Eqx "$GROUPES_INTERDITS"; then echo "  ✗ $U est dans un groupe interdit : $g"; mauvais=1; else echo "  ✓ groupes de $U : ${g:-aucun}"; fi
  for p in $SENSIBLES; do
    if [ -n "$SIMU" ] || [ -e "$p" ]; then
      if lit "$p"; then echo "  ✗ $U peut ouvrir $p"; mauvais=1; fi
    fi
  done
  [ "$mauvais" = 1 ] || echo "  ✓ $U n'ouvre aucun de : $SENSIBLES"
  if [ -z "$SIMU" ] && sudo -l -U "$U" 2> /dev/null | grep -q '(.*)'; then echo "  ✗ $U a une règle sudo"; mauvais=1; fi
  return "$mauvais"
}

# le dossier déplié : chaque script lancé en root a l'empreinte de celui qui a été relu
verifier_relus() {
  local d=$1 ligne nom attendu vu
  while IFS= read -r ligne; do
    nom=${ligne%%=*}; attendu=${ligne#*=}
    vu=$(sha256sum "$d/resources/hosting/$nom" 2> /dev/null | cut -c1-64)
    [ "$vu" = "$attendu" ] || { echo "Refus : $nom de la version $OB_VERSION n'est pas celui qui a été relu (empreinte ${vu:-absente}). Rien n'a été installé."; return 1; }
  done <<< "$RELUS"
  echo "  ✓ les 4 scripts lancés en root sont ceux qui ont été relus"
}

installer() {
  racine_exigee installer
  local os d m w
  dire "1. Vérifications"
  os=$(systeme)
  case "$os" in "ubuntu 24.04"|"ubuntu 26.04") echo "  ✓ système : $os";; *) echo "Refus : OpenBot est fait pour Ubuntu 24.04 ou 26.04 (ici : $os). Rien n'a été installé."; exit 1;; esac
  [ "$(uname -m)" = x86_64 ] || [ -n "$SIMU" ] || { echo "Refus : la version figée est pour x86_64. Rien n'a été installé."; exit 1; }
  d=$(dispo); [ "$d" -ge "$SEUIL_DISPO" ] || { echo "Refus : $d Mo de mémoire disponibles, il en faut $SEUIL_DISPO. Rien n'a été installé."; exit 1; }
  echo "  ✓ mémoire disponible : $d Mo"
  for m in /var/tmp /opt; do
    w=$(disque "$R$m" 2> /dev/null || disque "$R/" ); [ "$w" -ge "$SEUIL_DISQUE" ] || { echo "Refus : $w Mo libres pour $m, il en faut $SEUIL_DISQUE. Rien n'a été installé."; exit 1; }
  done
  echo "  ✓ disque libre"
  if existe; then
    bornes || { echo "Refus : l'utilisateur $U existe déjà et n'est pas borné. Rien n'a été installé."; exit 1; }
  fi

  dire "2. Téléchargement de la version figée ($OB_VERSION) et vérification"
  # dossier de travail global (pas « local ») : le trap EXIT le lit après la fin de la fonction (sous set -u, une variable locale
  # disparue faisait sortir en code 1 et laissait 909 Mo dans /var/tmp, vu sur le serveur le 3/12/2026)
  mkdir -p "$R/var/tmp"; TRAVAIL=$(mktemp -d "$R/var/tmp/openbot-kit.XXXXXX"); trap 'rm -rf "${TRAVAIL:-}"' EXIT
  local work=$TRAVAIL
  if [ -n "$SIMU" ]; then cp "$OB_FAUX_APPIMAGE" "$work/OpenBot.AppImage"
  else
    curl --fail --location --proto '=https' --proto-redir '=https' --tlsv1.2 --silent --show-error --retry 3 -o "$work/OpenBot.AppImage" "$URL"; fi
  [ "$(openssl dgst -sha512 -binary "$work/OpenBot.AppImage" | openssl base64 -A)" = "$OB_SHA512" ] ||
    { echo "Refus : le fichier téléchargé n'a pas l'empreinte SHA-512 de la version $OB_VERSION écrite dans ce kit. Rien n'a été installé."; exit 1; }
  echo "  ✓ SHA-512 conforme"
  chmod 0700 "$work/OpenBot.AppImage"
  if [ -n "$SIMU" ]; then mkdir -p "$work/squashfs-root"; cp -r "$OB_FAUX_DEPLIE/." "$work/squashfs-root/"
  else (cd "$work" && ./OpenBot.AppImage --appimage-extract > /dev/null); fi
  verifier_relus "$work/squashfs-root" || exit 1

  dire "3. Installation par le script d'OpenBot (utilisateur $U, sans sudo)"
  lancer bash "$work/squashfs-root/resources/hosting/openbot-server-setup" "$U" "$work/squashfs-root"
  [ -n "$SIMU" ] && : > "$R/existe-$U"

  dire "4. Plafond de mémoire ($MEMOIRE) et mises à jour"
  ecrire_plafond "$MEMOIRE"
  ecrire_nuit
  lancer systemctl daemon-reload
  lancer systemctl restart openbot.service
  lancer systemctl restart apt-daily-upgrade.timer
  echo "  ✓ $DROPIN"
  echo "  ✓ $APT_DROPIN (mises à jour d'Ubuntu : $NUIT)"
  echo "  · installation automatique des mises à jour : coupée par défaut chez OpenBot (Server Settings › Updates) ; à laisser coupée."
  echo "    Une nouvelle version passe par ce kit (version et empreintes relues), pas par « sudo openbot update »."

  dire "5. Bornes de $U"
  bornes || { echo "Attention : $U n'est pas borné (voir plus haut). Retour arrière : sudo bash $ICI/install.sh retirer --oui"; exit 1; }

  dire "Fait. À faire par lui (Termius, puis l'app OpenBot) :"
  cat <<'FIN'
  1. sudo openbot login            (son adresse, puis le code reçu par mail ; jamais par le canal du serveur)
  2. App OpenBot sur l'iPhone : « Continue with email » (le même compte), le serveur apparaît.
  3. Ligne Claude › « Connect » : la page d'Anthropic, puis le code dans l'app.
  4. General settings : couper « Share product analytics ».
  5. JARVIS › Réglages › Assistants reliés : un jeton « OpenBot », profil « Courrier » (montré une seule fois).
  6. OpenBot : connecteur MCP « JARVIS », adresse https://<serveur>/mcp, en-tête Authorization: Bearer <le jeton>.
  7. Un agent « Courrier » : consigne = jarvis-os/openbot/consigne-courrier.md ; niveau « Ask first » (jamais « Full access »).
FIN
}

etat() {
  racine_exigee etat
  dire "OpenBot"
  if [ -n "$SIMU" ]; then echo "  (simulé)"; else
    if command -v openbot > /dev/null; then openbot status 2>&1 | sed 's/^/  /' || true; else echo "  pas installé"; fi
    echo "  service : $(systemctl is-active openbot.service 2> /dev/null || true) ; mises à jour (minuterie) : $(systemctl is-active openbot-update.timer 2> /dev/null || true)"
    echo "  plafond de mémoire : $(systemctl show -p MemoryMax --value openbot.service 2> /dev/null || echo ?)"
    [ -r "$INSTALL/hosted/service-user" ] && echo "  utilisateur de service : $(cat "$INSTALL/hosted/service-user")"
    if grep -qs '^# OpenBot: ' /etc/apparmor.d/local/bwrap-userns-restrict; then echo "  règle AppArmor de bwrap ajoutée par OpenBot : oui (pour tous les utilisateurs)"; else echo "  règle AppArmor de bwrap ajoutée par OpenBot : non"; fi
  fi
  [ -f "$DROPIN" ] && echo "  plafond du kit : $(grep -o 'MemoryMax=.*' "$DROPIN")" || echo "  plafond du kit : absent"
  [ -f "$APT_DROPIN" ] && echo "  mises à jour d'Ubuntu (kit) : $(grep -o 'OnCalendar=.\+' "$APT_DROPIN")" || echo "  mises à jour d'Ubuntu (kit) : heure d'Ubuntu (pas de réglage du kit)"
  [ -z "$SIMU" ] && echo "  prochaine mise à jour d'Ubuntu : $(systemctl show -p NextElapseUSecRealtime --value apt-daily-upgrade.timer 2> /dev/null || echo ?)"
  if existe; then dire "Bornes de $U"; bornes || true; fi
}

retirer() {
  racine_exigee retirer
  [ "${1:-}" = --oui ] || { echo "Retirer OpenBot : sudo bash $0 retirer --oui (ses données restent dans /var/lib/$U, /srv/openbot-hosted, /srv/openbot-keyring)"; exit 1; }
  dire "Retrait d'OpenBot (il se déconnecte de son compte ; ses données restent)"
  if [ -n "$SIMU" ] || command -v openbot > /dev/null; then lancer openbot uninstall < /dev/null; fi
  rm -f "$DROPIN" "$APT_DROPIN"; rmdir "$(dirname "$DROPIN")" "$(dirname "$APT_DROPIN")" 2> /dev/null || true
  lancer systemctl daemon-reload
  echo "  ✓ retiré. Pour effacer aussi ses données : sudo userdel --remove $U && sudo rm -rf /srv/openbot-hosted /srv/openbot-keyring"
  echo "  · le serveur reste dans la liste de son compte OpenBot, hors ligne : à retirer dans l'app."
  echo "  · le jeton « OpenBot » de JARVIS : à retirer dans Réglages › Assistants reliés."
}

# Plafond et heure des mises à jour d'Ubuntu, sans réinstaller ni redémarrer OpenBot (set-property --runtime applique le plafond
# tout de suite ; le fichier du kit le garde au prochain démarrage)
reglages() {
  racine_exigee reglages
  local d
  dire "Plafond de mémoire d'OpenBot : $MEMOIRE"
  d=$(dispo); [ "$d" -ge "$SEUIL_RELEVE" ] || { echo "Refus : $d Mo de mémoire disponibles, il en faut $SEUIL_RELEVE pour relever le plafond. Rien n'a été changé."; exit 1; }
  echo "  ✓ mémoire disponible : $d Mo"
  ecrire_plafond "$MEMOIRE"
  ecrire_nuit
  lancer systemctl daemon-reload
  lancer systemctl set-property --runtime openbot.service MemoryMax="$MEMOIRE"
  echo "  ✓ $DROPIN (sans redémarrer OpenBot)"
  dire "Mises à jour d'Ubuntu : $NUIT (15 min de jeu au plus)"
  lancer systemctl restart apt-daily-upgrade.timer
  echo "  ✓ $APT_DROPIN"
  echo "  · retour arrière : sudo bash $ICI/install.sh reglages-retirer"
}
reglages_retirer() {
  racine_exigee reglages-retirer
  dire "Retour : plafond $MEMOIRE_AVANT, mises à jour d'Ubuntu à l'heure d'Ubuntu"
  ecrire_plafond "$MEMOIRE_AVANT"
  rm -f "$APT_DROPIN"; rmdir "$(dirname "$APT_DROPIN")" 2> /dev/null || true
  lancer systemctl daemon-reload
  lancer systemctl set-property --runtime openbot.service MemoryMax="$MEMOIRE_AVANT"
  lancer systemctl restart apt-daily-upgrade.timer
  echo "  ✓ remis"
}

case "${1:-}" in
  installer) installer;;
  etat) etat;;
  reglages) reglages;;
  reglages-retirer) reglages_retirer;;
  retirer) shift; retirer "$@";;
  *) echo "Usage : sudo bash $0 installer | etat | reglages | reglages-retirer | retirer --oui"; exit 1;;
esac
