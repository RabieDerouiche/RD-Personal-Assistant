#!/bin/bash
# Banc du kit d'Antigravity (jarvis-os/antigravity/) : tout est simulé dans un dossier temporaire (GEMINI_RACINE, GEMINI_SIMULER) :
# ni utilisateur, ni sudo, ni paquet, ni réseau, ni agy. Lancer : bash essais/antigravity/kit.test.sh
# Le contrôle réel (agy installé, connexion Google, Remote Control, connecteurs) se fait sur le serveur : « etat », puis lui.
set -uo pipefail
ICI=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd); KIT=$ICI/../../jarvis-os/antigravity; S=$KIT/install.sh; G=$KIT/gemini-google
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
ok=0; ko=0
verif() { local nom=$1; shift; if "$@"; then ok=$((ok + 1)); echo "  ✓ $nom"; else ko=$((ko + 1)); echo "  ✗ $nom"; fi; }
lancer() { GEMINI_RACINE="$T/r" GEMINI_SIMULER=1 GEMINI_DISPO="${DISPO:-1400}" GEMINI_JARVIS_URL="${URL-https://exemple.test}" bash "$S" "$@" > "$T/sortie" 2>&1; echo $? > "$T/code"; }
H=$T/r/home/gemini; REG=$H/.gemini/antigravity-cli/settings.json; MCP=$H/.gemini/config/mcp_config.json
mkdir -p "$T/r"

verif "les trois scripts sont lisibles (syntaxe)" bash -c "bash -n '$S' && bash -n '$G' && bash -n '$KIT/gemini-seance'"
verif "l'installeur de Google est figé par une empreinte de 64 caractères, et le paquet système ne relance pas les services des autres" bash -c "grep -Eq '^AGY_SHA256=[0-9a-f]{64}( |$)' '$S' && grep -q 'NEEDRESTART_SUSPEND=1 DEBIAN_FRONTEND=noninteractive apt-get install' '$S'"
verif "la séance : sous gemini, dans tmux, Remote Control allumé" bash -c "grep -q 'exec sudo -iu gemini' '$KIT/gemini-seance' && grep -q 'tmux new-session -A -s gemini \"agy --remote-control\"' '$KIT/gemini-seance'"

GEMINI_ICI=/opt/rd/jarvis-os/antigravity lancer installer
verif "lancé depuis /opt/rd : refus (les kits se lancent depuis /root/rd), rien n'est écrit" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q '/root/rd' '$T/sortie' && [ ! -e '$T/r/etc' ] && [ ! -e '$H' ]"
DISPO=200 lancer installer
verif "pas assez de mémoire disponible (200 Mo) : refus, rien n'est écrit" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q \"Rien n'a été installé\" '$T/sortie' && [ ! -e '$T/r/etc' ]"

echo "un autre script" > "$T/faux.sh"
GEMINI_INSTALLEUR="$T/faux.sh" lancer installer
verif "l'installeur de Google a changé : arrêt, agy n'est pas installé, le fichier téléchargé est effacé" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'a changé depuis sa relecture' '$T/sortie' && [ ! -e '$H/.local/bin/agy' ] && [ ! -e '$H/.cache/antigravity/installeur.sh' ]"
rm -rf "$T/r"; mkdir -p "$T/r"

lancer installer
verif "installation simulée : terminée" bash -c "[ \$(cat '$T/code') = 0 ] && grep -q '^== Installé' '$T/sortie'"
verif "ce qui serait lancé en root : paquets, utilisateur sans mot de passe, visudo avant de poser, linger" bash -c "l='$T/r/lance.log'; grep -q '^env NEEDRESTART_SUSPEND=1 .*apt-get install -y --no-install-recommends tmux git curl' \$l && grep -q '^adduser --disabled-password --gecos  gemini$' \$l && grep -q '^visudo -cf .*/etc/sudoers.d/.gemini.tmp$' \$l && grep -q '^loginctl enable-linger gemini$' \$l"
verif "sudo : une seule ligne, fichier en 440, aucun fichier temporaire ne traîne" bash -c "f='$T/r/etc/sudoers.d/gemini'; [ \"\$(cat \$f)\" = 'gemini ALL=(ALL) NOPASSWD:ALL' ] && [ \$(stat -c %a \$f) = 440 ] && [ ! -e '$T/r/etc/sudoers.d/.gemini.tmp' ]"
verif "réglages d'agy : mode auto coupé, chaque commande demande un oui ; fichier en 600, JSON valide" bash -c "python3 -c \"import json; c = json.load(open('$REG')); assert c['agentMode'] == '' and c['toolPermission'] == 'request-review' and c['permissions']['ask'] == ['command(*)']\" && [ \$(stat -c %a '$REG') = 600 ]"
verif "connecteur JARVIS : l'adresse donnée suivie de /mcp, sans secret ; fichier en 600" bash -c "python3 -c \"import json; s = json.load(open('$MCP'))['mcpServers']; assert s == {'jarvis': {'serverUrl': 'https://exemple.test/mcp'}}\" && [ \$(stat -c %a '$MCP') = 600 ]"
verif "clé du dépôt en 600 ; la clé publique est affichée, jamais la clé privée" bash -c "[ \$(stat -c %a '$H/.ssh/id_ed25519') = 600 ] && grep -q '^ssh-ed25519 AAAASIMULEE gemini-serveur$' '$T/sortie' && ! grep -q 'cle-simulee' '$T/sortie'"
verif "les deux commandes sont posées, exécutables" bash -c "[ -x '$T/r/usr/local/bin/gemini-seance' ] && [ -x '$T/r/usr/local/bin/gemini-google' ]"
verif "l'environnement de gemini : PATH et services de l'utilisateur, une seule fois" bash -c "[ \$(grep -c 'ajout du kit Antigravity' '$H/.bashrc') = 1 ] && grep -q 'XDG_RUNTIME_DIR=/run/user/' '$H/.bashrc'"
verif "ses règles sont lues quel que soit le dossier : ~/.gemini/GEMINI.md renvoie à celles du dépôt" bash -c "grep -q '/home/gemini/rd/GEMINI.md' '$H/.gemini/GEMINI.md'"
verif "la commande du service permanent est posée, exécutable" bash -c "[ -x '$T/r/usr/local/bin/gemini-service' ]"

python3 -c "import json; f = '$REG'; c = json.load(open(f)); c['model'] = 'choisi-par-lui'; json.dump(c, open(f, 'w'))"
echo "ma ligne à moi" >> "$H/.gemini/GEMINI.md"
cp "$H/.ssh/id_ed25519" "$T/cle-avant"
lancer installer
verif "relancé : ses réglages, sa clé et son environnement ne sont pas remplacés" bash -c "[ \$(cat '$T/code') = 0 ] && grep -q 'choisi-par-lui' '$REG' && grep -q 'ma ligne à moi' '$H/.gemini/GEMINI.md' && cmp -s '$T/cle-avant' '$H/.ssh/id_ed25519' && [ \$(grep -c 'ajout du kit Antigravity' '$H/.bashrc') = 1 ]"

lancer etat
verif "« etat » : dit le mode, les connecteurs par leur nom, la clé publique seulement" bash -c "grep -q 'agentMode=«»' '$T/sortie' && grep -q 'toolPermission=request-review' '$T/sortie' && grep -q 'connecteurs : droits 600, jarvis$' '$T/sortie' && ! grep -q 'cle-simulee' '$T/sortie'"

# ---- gemini-google : le client OAuth tapé par lui
SECRET=GOCSPX-secretDuBanc_0123456789; IDENT=123456789012-abcdefghijklmnop.apps.googleusercontent.com
goog() { HOME="$H" GEMINI_MCP="$MCP" "$@" bash "$G" ${ARGS:-} > "$T/sortie" 2>&1; echo $? > "$T/code"; }
cp "$MCP" "$T/mcp-avant"
printf '%s\n%s\n' "$IDENT" "$SECRET" | goog env GEMINI_BANC_NON=1
verif "gemini-google par un tube (une session) : refus, fichier intact" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'au clavier' '$T/sortie' && cmp -s '$T/mcp-avant' '$MCP'"
printf '%s\n%s\n' 'ident"; rm -rf /' "$SECRET" | goog env GEMINI_BANC_ENTREE=1
verif "un identifiant qui n'en a pas la forme : refus, fichier intact" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q \"n'a pas la forme\" '$T/sortie' && cmp -s '$T/mcp-avant' '$MCP'"
printf '%s\n%s\n' "$IDENT" "$SECRET" | goog env GEMINI_BANC_ENTREE=1
verif "client posé : les cinq connecteurs Google, JARVIS gardé, fichier en 600" bash -c "[ \$(cat '$T/code') = 0 ] && python3 -c \"import json; s = json.load(open('$MCP'))['mcpServers']; assert sorted(s) == ['calendar', 'docs', 'drive', 'gmail', 'jarvis', 'sheets']; assert s['gmail'] == {'serverUrl': 'https://gmailmcp.googleapis.com/mcp/v1', 'oauth': {'clientId': '$IDENT', 'clientSecret': '$SECRET'}}; assert s['jarvis'] == {'serverUrl': 'https://exemple.test/mcp'}\" && [ \$(stat -c %a '$MCP') = 600 ]"
verif "le secret n'est jamais affiché, aucun fichier temporaire ne traîne" bash -c "! grep -q '$SECRET' '$T/sortie' && [ ! -e '$MCP.tmp' ]"
lancer etat
verif "« etat » après le client : « client posé », jamais le secret ni l'identifiant" bash -c "grep -q 'gmail (client posé)' '$T/sortie' && ! grep -q '$SECRET' '$T/sortie' && ! grep -q '$IDENT' '$T/sortie'"
ARGS=--retirer goog env GEMINI_BANC_ENTREE=1
verif "« --retirer » : les cinq partent, JARVIS reste" bash -c "python3 -c \"import json; assert json.load(open('$MCP'))['mcpServers'] == {'jarvis': {'serverUrl': 'https://exemple.test/mcp'}}\""

# ---- gemini-service : le service permanent (agy remplacé par un faux qui redit ses arguments)
mkdir -p "$T/faux"; printf '#!/bin/bash\necho "agy $*"\n' > "$T/faux/agy"; chmod 755 "$T/faux/agy"
serv() { GEMINI_BANC=1 HOME="$T/fauxhome" PATH="$T/faux:$PATH" bash "$KIT/gemini-service" "$@" > "$T/sortie" 2>&1; echo $? > "$T/code"; }
verif "gemini-service : lisible, et sans -i (un bloc passé à sudo -i est recollé bout à bout : « trueagy », vu le 1/12/2026)" bash -c "bash -n '$KIT/gemini-service' && grep -q 'exec sudo -u gemini -H' '$KIT/gemini-service' && ! grep -v '^#' '$KIT/gemini-service' | grep -q 'sudo -i'"
serv demarrer
verif "« demarrer » : lance le service sous le nom serveur-jarvis" bash -c "[ \$(cat '$T/code') = 0 ] && grep -q '^agy remote-control start --name serveur-jarvis$' '$T/sortie'"
serv etat
verif "« etat » et « arreter » : les commandes d'agy, rien d'autre" bash -c "grep -q '^agy remote-control status$' '$T/sortie'"
serv arreter
verif "« arreter » : arrête et désinscrit" bash -c "grep -q '^agy remote-control stop$' '$T/sortie'"
serv nimporte
verif "une commande inconnue : l'usage, sortie 1, agy n'est pas appelé" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q '^Usage' '$T/sortie' && ! grep -q '^agy ' '$T/sortie'"

# ---- adresse de JARVIS refusée, retrait
rm -f "$MCP"; URL='http://exemple.test/x' lancer installer
verif "une adresse de JARVIS sans https ou avec un chemin : pas de connecteur, et le script le dit" bash -c "[ \$(cat '$T/code') = 0 ] && grep -q 'GEMINI_JARVIS_URL=https://' '$T/sortie' && python3 -c \"import json; assert json.load(open('$MCP'))['mcpServers'] == {}\""
lancer retirer
verif "« retirer » sans --oui : rien n'est retiré" bash -c "grep -q \"Rien n'a été retiré\" '$T/sortie' && [ -f '$T/r/etc/sudoers.d/gemini' ] && [ -d '$H' ]"
lancer retirer --oui
verif "« retirer --oui » : sudo, commandes et dossier retirés ; ce qui reste à faire est dit" bash -c "[ ! -e '$T/r/etc/sudoers.d/gemini' ] && [ ! -e '$T/r/usr/local/bin/gemini-seance' ] && [ ! -e '$T/r/usr/local/bin/gemini-service' ] && grep -q 'remote-control stop' '$T/r/lance.log' && [ ! -e '$H' ] && grep -q 'clé de déploiement' '$T/sortie'"

echo; echo "$ok vérifications réussies, $ko en échec"
[ "$ko" = 0 ]
