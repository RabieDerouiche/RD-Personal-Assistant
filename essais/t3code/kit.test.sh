#!/bin/bash
# Banc du kit de T3 Code (jarvis-os/t3code/) : tout est simulé dans un dossier temporaire (T3_RACINE, T3_SIMULER) ;
# « t3 » est remplacé par un faux qui note ses arguments et juge la politique. Ni utilisateur, ni service, ni réseau, ni pare-feu.
# Lancer : bash essais/t3code/kit.test.sh. Ce que le vrai « t3 » répond se vérifie sur le serveur (« etat »).
set -uo pipefail
ICI=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd); KIT=$ICI/../../jarvis-os/t3code; S=$KIT/install.sh
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
ok=0; ko=0
verif() { local nom=$1; shift; if "$@"; then ok=$((ok + 1)); echo "  ✓ $nom"; else ko=$((ko + 1)); echo "  ✗ $nom"; fi; }
# le faux t3 : note ce qu'on lui demande ; « policy check » exige un JSON valide, et refuse selon T3_BANC_REFUS (chemins | tout)
cat > "$T/faux-t3" <<'FAUX'
#!/bin/bash
echo "t3 $*" >> "$T3_JOURNAL"; echo "$PWD" >> "$T3_JOURNAL.pwd"
case "$1 ${2:-}" in
  "--version ") echo "t3 0.1.13 (faux)";;
  "policy check") python3 -c 'import json, sys; json.load(open(sys.argv[1]))' "$3" || { echo "JSON invalide"; exit 1; }
    [ "${T3_BANC_REFUS:-}" = tout ] && { echo "unknown key"; exit 1; }
    [ "${T3_BANC_REFUS:-}" = chemins ] && grep -q binaryPath "$3" && { echo "unknown key binaryPath"; exit 1; }
    [ "${T3_BANC_REFUS:-}" = environnement ] && grep -q '"environment"' "$3" && { echo "unknown key environment"; exit 1; }
    [ "${T3_BANC_REFUS:-}" = anti ] && grep -q 'providerInstances' "$3" && { echo "unknown setting providerInstances.antigravity"; exit 1; }
    echo "policy ok";;
  "pair ") echo "code de liaison (faux)";;
esac
exit 0
FAUX
chmod 755 "$T/faux-t3"
lancer() { T3_RACINE="$T/r" T3_SIMULER=1 T3_DISPO="${DISPO:-1400}" T3_FAUX="$T/faux-t3" T3_JOURNAL="$T/t3.log" bash "$S" "$@" > "$T/sortie" 2>&1; echo $? > "$T/code"; }
H=$T/r/home/agents; POL=$T/r/etc/t3code/policy.json; ENVF=$H/.t3/service.env
neuf() { rm -rf "$T/r" "$T/t3.log" "$T/t3.log.pwd"; mkdir -p "$T/r"; : > "$T/t3.log"; }
neuf

verif "les scripts sont lisibles (syntaxe)" bash -c "bash -n '$S' && bash -n '$KIT/t3-relier'"
verif "version figée, installeur figé par une empreinte de 64 caractères, jamais « t3 up » (il allume T3 Connect) ni « --lan »" bash -c "grep -Eq '^T3_VERSION=[0-9]+\.[0-9]+\.[0-9]+ ' '$S' && grep -Eq '^T3_INSTALLEUR_SHA256=[0-9a-f]{64}( |$)' '$S' && ! grep -v '^ *#' '$S' | grep -Eq 't3 up|--lan|T3CODE_LAN=true'"

T3_ICI=/opt/rd/jarvis-os/t3code lancer installer 100.100.1.2 nordlynx 100.90.57.140
verif "lancé depuis /opt/rd : refus, rien n'est écrit" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q '/root/rd' '$T/sortie' && [ ! -e '$T/r/etc' ]"
for mauvaise in "" 0.0.0.0 51.38.240.1 127.0.0.1 192.168.1.5 100.63.9.9 100.128.0.1 "100.100.1.2;id"; do
  lancer installer "$mauvaise" nordlynx 100.90.57.140
  verif "adresse « $mauvaise » : refus (Meshnet seulement, jamais une adresse publique), rien n'est écrit" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'adresse Meshnet' '$T/sortie' && [ ! -e '$T/r/etc' ] && [ ! -s '$T/t3.log' ]"
done
for app in "" 0.0.0.0 any 8.8.8.8 100.63.1.1 "100.90.57.140/0"; do
  lancer installer 100.100.1.2 nordlynx "$app"
  verif "appareil « $app » : refus (une adresse Meshnet précise, jamais « n'importe qui »), rien n'est écrit" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q \"l'adresse Meshnet de l'iPhone\" '$T/sortie' && [ ! -e '$T/r/etc' ]"
done
lancer installer 100.100.1.2 'eth0;rm' 100.90.57.140
verif "un nom d'interface douteux : refus" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'interface Meshnet' '$T/sortie' && [ ! -e '$T/r/etc' ]"
T3_SANS_GEMINI=1 lancer installer 100.100.1.2 nordlynx 100.90.57.140
verif "sans l'utilisateur agents : refus, qui renvoie au kit du compte agents" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'jarvis-os/agents' '$T/sortie' && [ ! -e '$T/r/etc' ]"
DISPO=300 lancer installer 100.100.1.2 nordlynx 100.90.57.140
verif "pas assez de mémoire (300 Mo) : refus" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q \"Rien n'a été installé\" '$T/sortie' && [ ! -e '$T/r/etc' ]"
echo "autre chose" > "$T/faux.sh"
T3_INSTALLEUR="$T/faux.sh" lancer installer 100.100.1.2 nordlynx 100.90.57.140
verif "l'installeur a changé : arrêt, rien d'installé, le fichier téléchargé est effacé" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'a changé depuis sa relecture' '$T/sortie' && [ ! -e '$H/.local/bin/t3' ] && [ ! -e '$H/.cache/t3code/installeur.sh' ] && [ ! -e '$POL' ]"
neuf

lancer installer 100.100.1.2 nordlynx 100.90.57.140
verif "installation simulée : terminée" bash -c "[ \$(cat '$T/code') = 0 ] && grep -q '^== Installé' '$T/sortie'"
verif "la politique : mode « auto » au plus et par défaut (sa demande du 1/12 : moins d'accords), jamais « full-access », T3 Connect interdit, ni mesures ni tunnel ni webhooks, mises à jour coupées, deux agents ; JSON valide, lisible, à root" bash -c "python3 -c \"
import json; p = json.load(open('$POL')); l = p['limits']
assert l['maxRuntimeMode'] == 'auto' and p['settings']['defaultRuntimeMode'] == {'value': 'auto', 'locked': False} and 'full-access' not in open('$POL').read()
assert l['connect'] is False and l['telemetry'] is False and l['previewTunnel'] is False and l['webhookTasks'] is False and l['browserCookieImport'] is False
assert l['updates'] == {'mode': 'off'} and l['clients'] == ['remote'] and l['providers']['allowedDrivers'] == ['claudeAgent', 'antigravity']
a, c = l['providers']['instances']['antigravity'], l['providers']['instances']['claudeAgent']; assert a['locked'] is True and a['binaryPath'] == '/home/agents/.local/bin/agy' and c['locked'] is True and c['binaryPath'] == '/usr/bin/claude'
\" && [ \$(stat -c %a '$POL') = 644 ]"
verif "elle est validée par t3 AVANT d'être posée, et le service n'est installé qu'après" bash -c "a=\$(grep -n '^t3 policy check' '$T/t3.log' | head -1 | cut -d: -f1); b=\$(grep -n '^t3 service install' '$T/t3.log' | head -1 | cut -d: -f1); [ -n \"\$a\" ] && [ -n \"\$b\" ] && [ \$a -lt \$b ] && [ ! -e '$T/r/etc/t3code/.policy.essai.json' ]"
verif "réglages du service : l'adresse Meshnet et rien d'autre, mesures coupées ; fichier en 600" bash -c "grep -qx 'T3CODE_HOST=100.100.1.2' '$ENVF' && grep -qx 'T3CODE_PORT=3773' '$ENVF' && grep -qx 'T3CODE_TELEMETRY_ENABLED=false' '$ENVF' && grep -qx 'DO_NOT_TRACK=1' '$ENVF' && ! grep -q 'T3CODE_LAN' '$ENVF' && [ \$(stat -c %a '$ENVF') = 600 ]"
verif "pare-feu : une seule règle, le port, sur l'interface Meshnet, depuis l'appareil seulement, vers l'adresse Meshnet du serveur" bash -c "[ \$(grep -c '^ufw ' '$T/r/lance.log') = 1 ] && grep -q '^ufw allow in on nordlynx from 100.90.57.140 to 100.100.1.2 port 3773 proto tcp ' '$T/r/lance.log'"
verif "t3 tourne toujours depuis le dossier d'agents, d'où que le kit soit lancé (t3 écrit dans le dossier courant : « EACCES … /root/serveur », vu deux fois le 1/12)" bash -c "[ -s '$T/t3.log.pwd' ] && ! grep -vxF '$H' '$T/t3.log.pwd'"
verif "le commentaire de la règle ne nomme plus Meshnet (la même règle sert pour Tailscale)" bash -c "grep -q 'comment T3 Code (réseau privé)' '$T/r/lance.log' && ! grep -q 'Meshnet' '$T/r/lance.log'"
verif "la commande t3-relier est posée ; le code de liaison n'est jamais demandé par le kit" bash -c "[ -x '$T/r/usr/local/bin/t3-relier' ] && ! grep -q '^t3 pair' '$T/t3.log'"
verif "« etat » : dit l'accord exigé, T3 Connect interdit, les agents, l'adresse" bash -c "grep -q 'mode : auto au plus (jamais « full-access ») ; T3 Connect interdit ; mesures coupées ; mises à jour off ; agents : claudeAgent, antigravity ; chemins épinglés : oui' '$T/sortie' && grep -q 'T3CODE_HOST=100.100.1.2' '$T/sortie'"

echo "MA_LIGNE=gardee" >> "$ENVF"
lancer installer 100.101.7.7 nordlynx 100.90.57.140
verif "relancé avec une autre adresse : elle est remplacée, sans doublon, et sa ligne à lui est gardée" bash -c "[ \$(cat '$T/code') = 0 ] && grep -qx 'T3CODE_HOST=100.101.7.7' '$ENVF' && [ \$(grep -c '^T3CODE_HOST=' '$ENVF') = 1 ] && grep -qx 'MA_LIGNE=gardee' '$ENVF' && [ \$(stat -c %a '$ENVF') = 600 ]"

verif "Antigravity allumé par la politique (caché dans l'app : « enabled » faux par défaut, vu le 1/12) et verrouillé" bash -c "python3 -c \"
import json; s = json.load(open('$POL'))['settings']
assert s['providerInstances.antigravity'] == {'value': {'driver': 'antigravity', 'enabled': True}, 'locked': True}
\""
verif "chacun signe de son nom dans le dépôt (et non plus « Gemini (Antigravity) » pour les deux)" bash -c "python3 -c \"
import json; i = json.load(open('$POL'))['limits']['providers']['instances']
env = lambda d: {e['name']: e['value'] for e in i[d]['environment']}
c, g = env('claudeAgent'), env('antigravity')
assert c['GIT_AUTHOR_NAME'] == c['GIT_COMMITTER_NAME'] == 'Claude (T3 Code)' and c['GIT_AUTHOR_EMAIL'].endswith('@users.noreply.github.com')
assert g['GIT_AUTHOR_NAME'] == g['GIT_COMMITTER_NAME'] == 'Gemini (T3 Code)' and g['GIT_AUTHOR_EMAIL'] != c['GIT_AUTHOR_EMAIL']
\""
verif "« etat » dit qu'Antigravity est allumé et que les signatures sont séparées" bash -c "bash '$S' etat >/dev/null 2>&1; T3_RACINE='$T/r' T3_SIMULER=1 T3_FAUX='$T/faux-t3' T3_JOURNAL='$T/t3.log' bash '$S' etat 2>&1 | grep -q 'Antigravity allumé : oui ; signatures séparées : oui'"
neuf; T3_BANC_REFUS=environnement lancer installer 100.100.1.2 nordlynx 100.90.57.140
verif "t3 refuse les variables d'environnement : politique posée sans elles, Antigravity toujours allumé, jamais « full-access », et le kit le dit" bash -c "[ \$(cat '$T/code') = 0 ] && grep -q 'sans signature séparée' '$T/sortie' && ! grep -q '\"environment\"' '$POL' && grep -q 'providerInstances.antigravity' '$POL' && grep -q 'maxRuntimeMode.: .auto' '$POL'"
neuf; T3_BANC_REFUS=anti lancer installer 100.100.1.2 nordlynx 100.90.57.140
verif "t3 refuse d'allumer Antigravity par la politique : posée sans, jamais « full-access », et le kit dit qu'Antigravity reste éteint" bash -c "[ \$(cat '$T/code') = 0 ] && grep -q 'Antigravity reste éteint' '$T/sortie' && ! grep -q 'providerInstances' '$POL' && grep -q 'maxRuntimeMode.: .auto' '$POL'"
neuf; T3_BANC_REFUS=chemins lancer installer 100.100.1.2 nordlynx 100.90.57.140
verif "t3 refuse les chemins épinglés : la politique est posée sans eux, toujours sans « full-access », et le kit le dit" bash -c "[ \$(cat '$T/code') = 0 ] && grep -q 'SANS les chemins épinglés' '$T/sortie' && ! grep -q binaryPath '$POL' && python3 -c \"import json; l = json.load(open('$POL'))['limits']; assert l['maxRuntimeMode'] == 'auto' and l['connect'] is False\""
neuf; T3_BANC_REFUS=tout lancer installer 100.100.1.2 nordlynx 100.90.57.140
verif "t3 refuse toute politique : arrêt, aucune politique posée, le service N'EST PAS installé, le pare-feu n'est pas touché" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'Full access' '$T/sortie' && [ ! -e '$POL' ] && ! grep -q '^t3 service install' '$T/t3.log' && ! grep -qs '^ufw ' '$T/r/lance.log'"

# ---- après le renommage de gemini en agents (1/12/2026 au soir) : lanceur et service qui pointent encore vers l'ancien dossier
neuf; lancer installer 100.100.1.2 nordlynx 100.90.57.140
printf '#!/bin/sh\nexec /home/gemini/.t3/runtime/versions/0.1.13/t3 "$@"\n' > "$H/.local/bin/t3"; chmod 755 "$H/.local/bin/t3"
mkdir -p "$H/.config/systemd/user"; printf '[Service]\nExecStart=/home/gemini/.t3/runtime/versions/0.1.13/t3 serve\n' > "$H/.config/systemd/user/t3code.service"
: > "$T/t3.log"; rm -f "$T/r/lance.log"
lancer installer 100.100.1.2 nordlynx 100.90.57.140
verif "lanceur t3 qui pointe vers un autre dossier (vu après le renommage : « exec … /home/gemini/… not found ») : réinstallé, pas jugé « déjà là »" bash -c "[ \$(cat '$T/code') = 0 ] && grep -q 'installeur de T3 Code sous agents' '$T/r/lance.log' && ! grep -q '/home/gemini' '$H/.local/bin/t3'"
verif "ancien fichier de service qui pointe vers un autre dossier : mis de côté AVANT « t3 service install » (t3 refusait : « serves /home/gemini/.t3 »)" bash -c "[ ! -e '$H/.config/systemd/user/t3code.service' -o -z \"\$(grep -l '/home/gemini' '$H/.config/systemd/user/t3code.service' 2>/dev/null)\" ] && ls '$H/.config/systemd/user/' | grep -q 't3code.service.ancien' && grep -q 'daemon-reload' '$T/r/lance.log'"

# ---- t3-relier
relier() { T3_JOURNAL="$T/t3.log" HOME="$H" PATH="$H/.local/bin:$PATH" "$@" bash "$KIT/t3-relier" > "$T/sortie" 2>&1; echo $? > "$T/code"; }
neuf; lancer installer 100.100.1.2 nordlynx 100.90.57.140
relier env T3_BANC=1
verif "t3-relier : se place d'abord dans le dossier d'agents (t3 veut écrire dans le dossier courant : « EACCES … /root/serveur », vu le 1/12)" bash -c "grep -n 'cd \"\$HOME\"' '$KIT/t3-relier' | head -1 | cut -d: -f1 | { read a; b=\$(grep -n '^exec t3 pair' '$KIT/t3-relier' | cut -d: -f1); [ -n \"\$a\" ] && [ \"\$a\" -lt \"\$b\" ]; }"
verif "t3-relier : demande le code à t3, sous agents, sans « sudo -i »" bash -c "[ \$(cat '$T/code') = 0 ] && grep -q '^t3 pair' '$T/t3.log' && grep -q 'exec sudo -u agents -H' '$KIT/t3-relier' && ! grep -v '^#' '$KIT/t3-relier' | grep -q 'sudo -i'"
verif "t3-relier par un tube (une session) : refus, le code n'est pas demandé" bash -c ": > '$T/t3.log'; HOME='$H' PATH='$H/.local/bin:$PATH' T3_JOURNAL='$T/t3.log' bash -c 'id() { echo agents; }; export -f id; bash \"$KIT/t3-relier\"' > '$T/sortie' 2>&1; grep -q 'ni tube, ni session' '$T/sortie' && ! grep -q '^t3 pair' '$T/t3.log'"

# ---- retrait
lancer retirer
verif "« retirer » sans --oui : rien n'est retiré" bash -c "grep -q \"Rien n'a été retiré\" '$T/sortie' && [ -f '$POL' ] && [ -x '$T/r/usr/local/bin/t3-relier' ]"
lancer retirer --oui
verif "« retirer --oui » : service et programme retirés par t3, politique, règle du pare-feu (relue dans un fichier du kit) et commande retirées" bash -c "grep -q '^t3 service uninstall' '$T/t3.log' && grep -q '^t3 uninstall' '$T/t3.log' && [ ! -e '$POL' ] && [ ! -e '$T/r/usr/local/bin/t3-relier' ] && grep -q '^ufw delete allow in on nordlynx from 100.90.57.140 to 100.100.1.2 port 3773 proto tcp' '$T/r/lance.log'"

echo; echo "$ok vérifications réussies, $ko en échec"
[ "$ko" = 0 ]
