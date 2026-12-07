#!/bin/bash
# Banc de jarvis-os/openbot/consignes.sh (0.171.0) : les consignes des agents d'OpenBot écrites sans rien coller. Tout est simulé dans un
# dossier temporaire (OBC_RACINE, OBC_HOME, OBC_SIMULER : l'utilisateur courant tient lieu d'openbot ; ni runuser, ni systemctl).
# Lancer : bash essais/openbot/consignes.test.sh
set -uo pipefail
ICI=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd); KIT=$(cd "$ICI/../../jarvis-os/openbot" && pwd); S=$KIT/consignes.sh
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
ok=0; ko=0
verif() { local nom=$1; shift; if "$@"; then ok=$((ok + 1)); echo "  ✓ $nom"; else ko=$((ko + 1)); echo "  ✗ $nom"; fi; }
H=$T/home; mkdir -p "$H/OpenBot/Shared"
run() { OBC_RACINE="$T/r" OBC_HOME="$H" OBC_KIT="$KIT" OBC_SIMULER=1 bash "$S" "$@" > "$T/sortie" 2>&1; echo $? > "$T/code"; }
code() { [ "$(cat "$T/code")" = "$1" ]; }
consigne() { python3 -c "import sys;t=open(sys.argv[1],encoding='utf8').read();print(t[t.find('\n---\n')+5:].strip())" "$KIT/$1"; }
premiere() { consigne "$1" | grep -m1 -v '^\s*$'; }
export -f consigne premiere; export KIT

echo "Consignes des agents d'OpenBot"
verif "syntaxe" bash -n "$S"
verif "jamais lancé depuis /opt/rd ; root n'écrit jamais dans le dossier d'un agent (runuser -u openbot)" bash -c "grep -q '/opt/rd/\*) echo \"Lance le kit depuis /root/rd' '$S' && grep -q \"'runuser', '-u', U\" '$S'"
# des espaces de travail inventés : l'Assistant reconnu par la première ligne de sa consigne déjà collée (dossier au nom d'identifiant),
# Voyage par le nom de son dossier (pas encore de fichier) ; les autres manquent d'abord
mkdir -p "$H/OpenBot/Agents/ag-7f3a" "$H/OpenBot/Agents/Voyage"
{ premiere consigne-courrier.md; echo "ancienne version, collée à la main"; } > "$H/OpenBot/Agents/ag-7f3a/AGENTS.md"
run installer
verif "un agent introuvable : rien d'installé (ni copie, ni minuterie), le lien écrit pour être corrigé, le message le dit" bash -c "[ \$(cat '$T/code') = 2 ] && [ ! -e '$T/r/usr/local/sbin/jarvis-openbot-consignes' ] && [ ! -e '$T/r/etc/systemd/system/jarvis-openbot-consignes.timer' ] && grep -q 'assistant=$H/OpenBot/Agents/ag-7f3a' '$T/r/etc/jarvis-openbot/consignes.conf' && grep -q 'voyage=$H/OpenBot/Agents/Voyage' '$T/r/etc/jarvis-openbot/consignes.conf' && grep -q 'introuvable' '$T/sortie'"
for n in Recherche Sorties Achats Atelier Conseiller; do mkdir -p "$H/OpenBot/Agents/$n"; done
run installer
verif "tous trouvés : copie du script et minuterie horaire installées ; un passage fait" bash -c "[ \$(cat '$T/code') = 0 ] && [ -x '$T/r/usr/local/sbin/jarvis-openbot-consignes' ] && grep -q 'OnCalendar=\*-\*-\* \*:07:00' '$T/r/etc/systemd/system/jarvis-openbot-consignes.timer' && grep -q 'ExecStart=/usr/local/sbin/jarvis-openbot-consignes appliquer' '$T/r/etc/systemd/system/jarvis-openbot-consignes.service'"
verif "chaque agent reçoit le texte sous le trait de son kit, mot pour mot (Voyage, Conseiller, l'Assistant)" bash -c "diff <(consigne bots/voyage.md) '$H/OpenBot/Agents/Voyage/AGENTS.md' > /dev/null && diff <(consigne bots/finances.md) '$H/OpenBot/Agents/Conseiller/AGENTS.md' > /dev/null && diff <(consigne consigne-courrier.md) '$H/OpenBot/Agents/ag-7f3a/AGENTS.md' > /dev/null"
verif "fichiers écrits en 600 ; la version d'avant de l'Assistant gardée (root, 600), hors du dossier de l'agent" bash -c "[ \$(stat -c %a '$H/OpenBot/Agents/Voyage/AGENTS.md') = 600 ] && ls '$T/r/var/lib/jarvis-openbot-consignes/avant/' | grep -q '^assistant-' && grep -q 'ancienne version' '$T/r/var/lib/jarvis-openbot-consignes/avant/'assistant-* && [ \$(stat -c %a '$T/r/var/lib/jarvis-openbot-consignes/avant') = 700 ] && ! ls -a '$H/OpenBot/Agents/ag-7f3a' | grep -qv '^\.\{1,2\}\$\|^AGENTS.md\$'"
verif "l'état (lisible par JARVIS, 644) : les 7 agents « ecrit », les noms écrits, jamais le texte des consignes" bash -c "python3 -c \"import json,sys;e=json.load(open('$T/r/var/lib/jarvis-openbot-consignes/etat.json'));sys.exit(0 if [a['etat'] for a in e['agents']]==['ecrit']*7 and len(e['ecrits'][0]['noms'])==7 else 1)\" && [ \$(stat -c %a '$T/r/var/lib/jarvis-openbot-consignes/etat.json') = 644 ] && ! grep -q 'Tu es' '$T/r/var/lib/jarvis-openbot-consignes/etat.json'"
run appliquer
verif "second passage sans changement : tout « a-jour », rien réécrit, pas de nouvelle ligne « ecrits »" bash -c "[ \$(cat '$T/code') = 0 ] && [ \$(grep -c ': a-jour' '$T/sortie') = 7 ] && python3 -c \"import json,sys;e=json.load(open('$T/r/var/lib/jarvis-openbot-consignes/etat.json'));sys.exit(0 if len(e['ecrits'])==1 else 1)\""
echo "changé par lui dans l'app" >> "$H/OpenBot/Agents/Sorties/AGENTS.md"
run appliquer --essai; E1=$(cat "$T/sortie")
verif "« --essai » dit ce qui changerait (Sorties) sans rien écrire" bash -c "grep -q 'Sorties : a-changer' <<< \"\$1\" && grep -q 'changé par lui' '$H/OpenBot/Agents/Sorties/AGENTS.md'" _ "$E1"
rm "$H/OpenBot/Agents/Achats/AGENTS.md"; echo "secret" > "$T/ailleurs.txt"; ln -s "$T/ailleurs.txt" "$H/OpenBot/Agents/Achats/AGENTS.md"
run appliquer
verif "un fichier remplacé par un lien : refusé (code 1), rien écrit à travers ; les autres agents passent quand même (Sorties réécrit)" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'Achats : refuse' '$T/sortie' && [ \"\$(cat '$T/ailleurs.txt')\" = secret ] && grep -q 'Sorties : ecrit' '$T/sortie' && ! grep -q 'changé par lui' '$H/OpenBot/Agents/Sorties/AGENTS.md'"
rm "$H/OpenBot/Agents/Achats/AGENTS.md"; sed -i "s#^achats=.*#achats=$T#" "$T/r/etc/jarvis-openbot/consignes.conf"
run appliquer
verif "un dossier hors du dossier d'openbot (lien corrigé à la main) : refusé, rien n'y est écrit" bash -c "grep -q 'Achats : refuse' '$T/sortie' && [ ! -e '$T/AGENTS.md' ]"
sed -i "s#^atelier=.*#atelier=#" "$T/r/etc/jarvis-openbot/consignes.conf"; mv "$H/OpenBot/Agents/Atelier" "$H/OpenBot/Agents/ag-neuf"; mv "$H/OpenBot/Agents/ag-neuf" "$H/OpenBot/Agents/Atelier"; rm -f "$H/OpenBot/Agents/Atelier/AGENTS.md"
run appliquer
verif "un agent pas encore lié (créé après l'installation) : son dossier est trouvé au passage suivant, noté, et sa consigne écrite" bash -c "grep -q 'atelier=$H/OpenBot/Agents/Atelier' '$T/r/etc/jarvis-openbot/consignes.conf' && grep -q 'Atelier : ecrit' '$T/sortie' && [ -s '$H/OpenBot/Agents/Atelier/AGENTS.md' ]"
run retirer
verif "retirer : minuterie et copie parties ; le lien reste" bash -c "[ ! -e '$T/r/etc/systemd/system/jarvis-openbot-consignes.timer' ] && [ ! -e '$T/r/usr/local/sbin/jarvis-openbot-consignes' ] && [ -f '$T/r/etc/jarvis-openbot/consignes.conf' ]"
echo "$ok passées, $ko en échec"
[ "$ko" = 0 ]
