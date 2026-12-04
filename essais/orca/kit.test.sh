#!/bin/bash
# Banc du kit d'Orca (jarvis-os/orca/) : tout est simulé dans un dossier temporaire (ORCA_RACINE, ORCA_SIMULER) ;
# « orca-ide » est remplacé par un faux qui note ses arguments ; la version de GitHub est un faux JSON. Ni utilisateur, ni paquet,
# ni service, ni réseau, ni pare-feu. Lancer : bash essais/orca/kit.test.sh. Ce que le vrai Orca répond se vérifie sur le serveur (« etat »).
set -uo pipefail
ICI=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd); KIT=$ICI/../../jarvis-os/orca; S=$KIT/install.sh
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
ok=0; ko=0
verif() { local nom=$1; shift; if "$@"; then ok=$((ok + 1)); echo "  ✓ $nom"; else ko=$((ko + 1)); echo "  ✗ $nom"; fi; }

cat > "$T/faux-orca" <<'FAUX'
#!/bin/bash
echo "orca-ide $*" >> "$ORCA_JOURNAL"
exit 0
FAUX
chmod 755 "$T/faux-orca"
echo "paquet simulé" > "$T/paquet.deb"
SOMME=$(sha256sum "$T/paquet.deb" | cut -d' ' -f1)
# $1 : version ; $2 : empreinte ; $3 : prerelease (true|false) ; $4 : nom du paquet ; $5 : adresse
publie() {
  python3 - "$@" > "$T/rel.json" <<'PY'
import json, sys
v, d, pre, nom, url = sys.argv[1:6]
print(json.dumps({"tag_name": "v" + v, "prerelease": pre == "true", "draft": False, "assets": [
    {"name": "orca-linux.AppImage", "digest": "sha256:" + "0" * 64, "browser_download_url": "https://github.com/stablyai/orca/releases/download/v" + v + "/orca-linux.AppImage"},
    {"name": nom, "digest": d, "browser_download_url": url}]}))
PY
}
bonne() { publie 1.4.288 "sha256:$SOMME" false orca-ide_1.4.288_amd64.deb https://github.com/stablyai/orca/releases/download/v1.4.288/orca-ide_1.4.288_amd64.deb; }
lancer() { ORCA_RACINE="$T/r" ORCA_SIMULER=1 ORCA_DISPO="${DISPO:-2000}" ORCA_ARCH=amd64 ORCA_FAUX="$T/faux-orca" ORCA_JOURNAL="$T/orca.log" \
  ORCA_REL_JSON="$T/rel.json" ORCA_DEB="$T/paquet.deb" bash "$S" "$@" > "$T/sortie" 2>&1; echo $? > "$T/code"; }
H=$T/r/home/orca; REG=$H/.claude/settings.json; AJ=$H/.config/systemd/user/orca-serve.service.d/jarvis.conf; LOG=$T/r/lance.log
neuf() { rm -rf "$T/r" "$T/orca.log"; mkdir -p "$T/r"; : > "$T/orca.log"; bonne; }
rien() { [ $(cat "$T/code") = 1 ] && [ ! -e "$T/r/etc/orca-jarvis" ] && ! grep -q '^apt-get' "$LOG" 2> /dev/null && [ ! -s "$T/orca.log" ]; }
export -f rien; export T LOG
neuf

verif "les scripts sont lisibles (syntaxe)" bash -c "bash -n '$S' && bash -n '$KIT/orca-relier'"
verif "jamais le relais, jamais 0.0.0.0, jamais « orca auth login » lancé par le kit" bash -c "! grep -v '^ *#' '$S' '$KIT/orca-relier' | grep -Eq -- '--relay|bind \"?0\.0\.0\.0|orca(-ide)? auth login'"

ORCA_ICI=/opt/rd/jarvis-os/orca lancer installer 100.100.1.2 100.90.57.140
verif "lancé depuis /opt/rd : refus, rien n'est écrit" bash -c "rien && grep -q '/root/rd' '$T/sortie'"
for mauvaise in "" 0.0.0.0 51.38.240.1 127.0.0.1 192.168.1.5 100.63.9.9 100.128.0.1 "100.100.1.2;id"; do
  lancer installer "$mauvaise" 100.90.57.140
  verif "serveur « $mauvaise » : refus (Tailscale seulement), rien n'est écrit" bash -c "rien && grep -q 'adresse Tailscale du serveur' '$T/sortie'"
done
for app in "" 0.0.0.0 any 8.8.8.8 100.63.1.1 "100.90.57.140/0" 100.100.1.2; do
  lancer installer 100.100.1.2 "$app"
  verif "iPhone « $app » : refus (une adresse Tailscale précise, pas celle du serveur), rien n'est écrit" bash -c "rien && grep -q \"l'adresse Tailscale de l'iPhone\" '$T/sortie'"
done
DISPO=800 lancer installer 100.100.1.2 100.90.57.140
verif "pas assez de mémoire (800 Mo) : refus" bash -c "rien && grep -q 'il en faut 1200' '$T/sortie'"
publie 1.4.289 "sha256:$SOMME" true orca-ide_1.4.289_amd64.deb https://github.com/stablyai/orca/releases/download/v1.4.289/orca-ide_1.4.289_amd64.deb
lancer installer 100.100.1.2 100.90.57.140
verif "une version de test (prerelease) : arrêt avant toute installation" bash -c "rien && grep -q 'pas une version stable' '$T/sortie'"
publie 1.4.289 "sha256:$SOMME" false orca-ide_1.4.289_amd64.deb https://github.com/stablyai/orca/releases/download/v1.4.289/orca-ide_1.4.289_amd64.deb
lancer installer 100.100.1.2 100.90.57.140
verif "une autre version stable que celle du kit (1.4.288) : arrêt (le serveur, 4/12 : 1.4.288 prise au passage sans qu'il l'ait dit)" bash -c "rien && grep -q 'épinglé sur 1.4.288' '$T/sortie'"
publie 1.4.288 "sha256:$SOMME" false orca-ide_1.4.288_arm64.deb https://github.com/stablyai/orca/releases/download/v1.4.288/orca-ide_1.4.288_arm64.deb
lancer installer 100.100.1.2 100.90.57.140
verif "pas de paquet pour cette architecture : arrêt" bash -c "rien && grep -q 'pas de paquet orca-ide_1.4.288_amd64.deb' '$T/sortie'"
publie 1.4.288 "" false orca-ide_1.4.288_amd64.deb https://github.com/stablyai/orca/releases/download/v1.4.288/orca-ide_1.4.288_amd64.deb
lancer installer 100.100.1.2 100.90.57.140
verif "GitHub ne donne pas d'empreinte : arrêt" bash -c "rien && grep -q \"pas d'empreinte\" '$T/sortie'"
publie 1.4.288 "sha256:$SOMME" false orca-ide_1.4.288_amd64.deb https://exemple.invalid/orca-ide_1.4.288_amd64.deb
lancer installer 100.100.1.2 100.90.57.140
verif "adresse de téléchargement hors de stablyai/orca : arrêt" bash -c "rien && grep -q 'adresse de téléchargement inattendue' '$T/sortie'"
publie 1.4.288 "sha256:$(printf 'a%.0s' $(seq 64))" false orca-ide_1.4.288_amd64.deb https://github.com/stablyai/orca/releases/download/v1.4.288/orca-ide_1.4.288_amd64.deb
lancer installer 100.100.1.2 100.90.57.140
verif "le paquet téléchargé n'a pas l'empreinte publiée : arrêt, rien d'installé" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q \"n'est pas celle que GitHub publie\" '$T/sortie' && ! grep -qs '^apt-get' '$LOG' && [ ! -s '$T/orca.log' ]"
neuf
ORCA_PORT_PRIS=autre lancer installer 100.100.1.2 100.90.57.140
verif "port 6768 pris par un autre programme : refus, rien n'est écrit" bash -c "rien && grep -q 'déjà pris' '$T/sortie'"
neuf
ORCA_PORT_PRIS=orca lancer installer 100.100.1.2 100.90.57.140
verif "port 6768 pris par son propre service (mise à jour) : il est arrêté d'abord, puis l'installation se fait" bash -c "[ \$(cat '$T/code') = 0 ] && grep -q 'systemctl --user stop orca-serve.service' '$LOG' && [ \$(grep -n 'systemctl --user stop orca-serve.service' '$LOG' | head -1 | cut -d: -f1) -lt \$(grep -n '^apt-get' '$LOG' | head -1 | cut -d: -f1) ]"
neuf
ORCA_DEJA_SUDO=1 lancer installer 100.100.1.2 100.90.57.140
verif "l'utilisateur orca a déjà sudo : arrêt, ni paquet ni service" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'a des droits sudo' '$T/sortie' && ! grep -qs '^apt-get' '$LOG' && [ ! -s '$T/orca.log' ]"
neuf

lancer installer 100.100.1.2 100.90.57.140
verif "installation simulée : terminée" bash -c "[ \$(cat '$T/code') = 0 ] && grep -q '^== Installé' '$T/sortie'"
verif "le paquet vérifié est installé par apt (une fois), sans jamais retirer de paquet (--no-remove)" bash -c "[ \$(grep -c '^apt-get install -y --no-install-recommends --no-remove .*/orca-ide_1.4.288_amd64.deb$' '$LOG') = 1 ]"
verif "le dossier d'orca est en 700" bash -c "[ \$(stat -c %a '$H') = 700 ]"
B=$T/r/etc/orca-jarvis/boucle.nft; UB=$T/r/etc/systemd/system/orca-boucle.service
verif "services locaux coupés pour orca (demande du serveur, 4/12) : 127.0.0.1 et ::1 en ports bas, autres ports Tailscale ; DNS permis avant" bash -c "grep -q 'meta skuid 1001 ip daddr 127.0.0.0/8 tcp dport 1-32767 reject' '$B' && grep -q 'meta skuid 1001 ip6 daddr ::1 tcp dport 1-32767 reject' '$B' && grep -q 'meta skuid 1001 ip daddr 127.0.0.0/8 udp dport 1-32767 reject' '$B' && grep -q 'meta skuid 1001 ip daddr 100.100.1.2 tcp dport != 6768 reject' '$B' && [ \$(grep -n 'udp dport 53 accept' '$B' | cut -d: -f1) -lt \$(grep -n 'udp dport 1-32767 reject' '$B' | head -1 | cut -d: -f1) ]"
verif "la règle tient après un redémarrage (unité orca-boucle, activée et lancée) et passe avant le service d'Orca" bash -c "grep -q 'ExecStart=/usr/sbin/nft -f /etc/orca-jarvis/boucle.nft' '$UB' && grep -q 'WantedBy=multi-user.target' '$UB' && grep -qx 'systemctl enable orca-boucle.service' '$LOG' && grep -qx 'systemctl restart orca-boucle.service' '$LOG' && [ \$(grep -n '^== Pare-feu local' '$T/sortie' | cut -d: -f1) -lt \$(grep -n '^== Service orca serve' '$T/sortie' | cut -d: -f1) ]"
verif "le service : l'adresse Tailscale seulement (--bind), port 6768, adresses publiques refusées" bash -c "grep -qx 'orca-ide serve service install --port 6768 --bind 100.100.1.2 --pairing-address 100.100.1.2 --refuse-public' '$T/orca.log'"
verif "le linger est posé avant le service (sinon il s'arrête à la déconnexion)" bash -c "grep -qx 'loginctl enable-linger orca' '$LOG'"
verif "réglages du service : mesures coupées, mémoire plafonnée à 1500M, puis relu et redémarré" bash -c "grep -qx 'Environment=ORCA_TELEMETRY_DISABLED=1' '$AJ' && grep -qx 'MemoryMax=1500M' '$AJ' && grep -q 'systemctl --user daemon-reload' '$LOG' && grep -q 'systemctl --user restart orca-serve.service' '$LOG'"
verif "Claude pour orca : saut des confirmations interdit, sudo refusé, envoi, partage et agenda du Google d'Orca refusés ; fichier en 600" bash -c "python3 -c \"
import json; p = json.load(open('$REG'))['permissions']; d = p['deny']
assert p['disableBypassPermissionsMode'] == 'disable'
for r in ('Bash(sudo:*)', 'Bash(orca-ide gmail send:*)', 'Bash(orca gmail send:*)', 'Bash(orca-ide drive share:*)', 'Bash(orca-ide calendar delete:*)', 'Bash(orca-ide auth login:*)', 'Bash(orca-ide pair:*)'): assert r in d, r
assert len(d) == len(set(d))
\" && [ \$(stat -c %a '$REG') = 600 ]"
verif "Claude pour orca : connecteurs claude.ai coupés (Courrier a lu la boîte par Gmail de claude.ai, qui envoie et supprime, 4/12) : réglage, variable, refus des outils" bash -c "python3 -c \"
import json; c = json.load(open('$REG')); d = c['permissions']['deny']
assert c['disableClaudeAiConnectors'] is True
assert c['env']['ENABLE_CLAUDEAI_MCP_SERVERS'] == 'false'
for r in ('mcp__claude_ai_*', 'mcp__claude_ai_Gmail', 'mcp__claude_ai_Google_Drive', 'mcp__claude_ai_Google_Calendar', 'mcp__claude_ai_JARVIS'): assert r in d, r
\" && grep -qx 'Environment=ENABLE_CLAUDEAI_MCP_SERVERS=false' '$AJ'"
verif "Claude pour orca : chaque envoi par JARVIS (courrier_envoyer) demande son accord, même en « Approuver pour moi » (règle ask, 4/12)" bash -c "python3 -c \"
import json; p = json.load(open('$REG'))['permissions']
assert 'mcp__jarvis__courrier_envoyer' in p['ask'] and 'mcp__jarvis__courrier_envoyer' not in p.get('allow', [])
\" && grep -q 'envoi par JARVIS : demandé à chaque mail' '$T/sortie'"
# le nom vient du serveur de JARVIS (courrier-agent.mjs) : renommé en courrier_send le 4/12 (0.160.0), la règle sur l'ancien nom ne
# visait plus rien et l'envoi partait sans carte (défaut vu le 4/12 au comparatif des trois outils)
ENVOI=$(grep -o "name: 'courrier_[a-z]*', title: 'Envoyer" "$ICI/../../jarvis-os/server/courrier-agent.mjs" | grep -o "courrier_[a-z]*")
verif "la règle ask vise l'outil d'envoi que JARVIS expose vraiment ($ENVOI), pas un ancien nom" bash -c "[ -n '$ENVOI' ] && python3 -c \"
import json; p = json.load(open('$REG'))['permissions']
assert 'mcp__jarvis__$ENVOI' in p['ask'] and 'mcp__jarvis__$ENVOI' not in p.get('allow', [])
\""
verif "pare-feu : une seule règle, le port, sur tailscale0, depuis l'iPhone seulement, vers l'adresse du serveur" bash -c "[ \$(grep -c '^ufw ' '$LOG') = 1 ] && grep -q '^ufw allow in on tailscale0 from 100.90.57.140 to 100.100.1.2 port 6768 proto tcp comment' '$LOG'"
verif "orca-relier est posé ; le kit ne crée jamais lui-même de lien de liaison" bash -c "[ -x '$T/r/usr/local/bin/orca-relier' ] && ! grep -q '^orca-ide pair' '$T/orca.log'"
verif "l'adresse du serveur est notée pour orca-relier" bash -c "grep -qx 100.100.1.2 '$T/r/etc/orca-jarvis/adresse'"
verif "« etat » : sans sudo, confirmations gardées, mesures coupées, la règle" bash -c "grep -q 'utilisateur orca : sans sudo, dossier en 700' '$T/sortie' && grep -q \"saut des confirmations interdit ; sudo refusé ; envoi par le Google d'Orca refusé\" '$T/sortie' && grep -q 'MemoryMax=1500M' '$T/sortie' && grep -q 'pare-feu : in on tailscale0 from 100.90.57.140' '$T/sortie' && grep -q 'services locaux : coupés pour orca' '$T/sortie' && grep -q 'connecteurs claude.ai : coupés' '$T/sortie'"

# des réglages illisibles : arrêt, le fichier n'est pas écrasé
cp "$REG" "$T/reg.bon"; printf 'pas du json' > "$REG"
lancer installer 100.100.1.2 100.90.57.140
verif "réglages de Claude illisibles : arrêt, le fichier n'est pas écrasé" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'illisibles' '$T/sortie' && [ \"\$(cat '$REG')\" = 'pas du json' ]"
cp "$T/reg.bon" "$REG"
python3 -c "
import json; f = '$REG'; c = json.load(open(f)); c['permissions']['deny'].append('Bash(rm -rf:*)'); c['model'] = 'a-lui'; json.dump(c, open(f, 'w'))"
: > "$LOG"
lancer installer 100.100.1.2 100.90.57.141
verif "relancé avec une autre adresse d'iPhone : l'ancienne règle est retirée, la nouvelle posée" bash -c "[ \$(cat '$T/code') = 0 ] && grep -q '^ufw delete allow in on tailscale0 from 100.90.57.140 ' '$LOG' && grep -q '^ufw allow in on tailscale0 from 100.90.57.141 ' '$LOG'"
verif "relancé : ses réglages de Claude à lui sont gardés, sans doublon des règles du kit" bash -c "python3 -c \"
import json; c = json.load(open('$REG')); d = c['permissions']['deny']
assert c['model'] == 'a-lui' and 'Bash(rm -rf:*)' in d and len(d) == len(set(d))
\""

# orca-relier : par Tailscale, jamais le relais
mkdir -p "$T/conf"; echo 100.100.1.2 > "$T/conf/adresse"
ORCA_BANC=1 ORCA_CONF="$T/conf" ORCA_PROG="$T/faux-orca" ORCA_JOURNAL="$T/relier.log" HOME="$T" bash "$KIT/orca-relier" > /dev/null 2>&1
verif "orca-relier : lien pour le téléphone, à l'adresse Tailscale, sans relais" bash -c "grep -qx 'orca-ide pair --mobile --address 100.100.1.2' '$T/relier.log'"
ORCA_BANC=1 ORCA_CONF="$T/conf" ORCA_PROG="$T/faux-orca" ORCA_JOURNAL="$T/relier.log" HOME="$T" bash "$KIT/orca-relier" --nouveau > /dev/null 2>&1
verif "orca-relier --nouveau : remplace un lien pas encore utilisé" bash -c "grep -qx 'orca-ide pair --mobile --address 100.100.1.2 --rotate' '$T/relier.log' && ! grep -q relay '$T/relier.log'"

: > "$LOG"; : > "$T/orca.log"
lancer retirer
verif "retirer sans --oui : rien n'est retiré" bash -c "[ \$(cat '$T/code') = 0 ] && grep -q \"Rien n'a été retiré\" '$T/sortie' && [ -e '$T/r/etc/orca-jarvis/regle-ufw' ] && [ ! -s '$LOG' ] && [ ! -s '$T/orca.log' ]"
lancer retirer --oui
verif "retirer --oui : service, règle notée, paquet, commande et réglages du kit retirés ; dossier d'orca gardé" bash -c "[ \$(cat '$T/code') = 0 ] && grep -qx 'orca-ide serve service uninstall' '$T/orca.log' && grep -q '^ufw delete allow in on tailscale0 from 100.90.57.141 ' '$LOG' && grep -qx 'apt-get purge -y orca-ide' '$LOG' && [ ! -e '$T/r/etc/orca-jarvis' ] && [ ! -e '$T/r/usr/local/bin/orca-relier' ] && [ ! -e '$AJ' ] && [ -f '$REG' ] && grep -qx 'systemctl disable --now orca-boucle.service' '$LOG' && [ ! -e '$T/r/etc/systemd/system/orca-boucle.service' ]"
# 4/12/2026, sur le serveur : userdel avait échoué (session de l'utilisateur pas encore finie), le kit avait masqué l'erreur et
# annoncé « effacés » ; le compte et son dossier restaient
ORCA_USERDEL_ECHOUE=1 lancer retirer --oui --compte
verif "retirer --compte, userdel en échec : code 1, il dit que le compte est encore là, jamais « effacés »" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'encore là' '$T/sortie' && ! grep -q 'dossier effacés' '$T/sortie' && [ -e '$H' ]"
lancer retirer --oui --compte
verif "retirer --oui --compte : l'utilisateur orca et son dossier effacés aussi" bash -c "[ \$(cat '$T/code') = 0 ] && [ ! -e '$H' ] && grep -q 'loginctl terminate-user orca' '$LOG'"

echo; echo "Kit d'Orca : $ok réussies, $ko en échec"
[ "$ko" = 0 ]
