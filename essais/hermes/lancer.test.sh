#!/bin/bash
# Banc : routines.sh --lancer face à une routine en pause chez Hermes (défaut vu sur le serveur le 3/12/2026 : « passage lancé »
# affiché alors qu'Hermes ne fait pas passer une routine en pause, d'où un essai web sans aucun passage d'Hermes).
# Faux Hermes : jobs.json inventé, fausses commandes `id` et `runuser` (notent leurs arguments). Rien d'installé, aucun réseau.
# Lancer : bash essais/hermes/lancer.test.sh
set -uo pipefail
ICI=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd); KIT=$ICI/../../jarvis-os/hermes
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
ok=0; ko=0
verif() { local nom=$1; shift; if "$@"; then ok=$((ok + 1)); echo "  ✓ $nom"; else ko=$((ko + 1)); echo "  ✗ $nom"; fi; }
mkdir -p "$T/bin" "$T/h/.hermes/cron" "$T/gere"
cat > "$T/bin/id" <<'F'
#!/bin/bash
[ "${1:-}" = -u ] && { echo 0; exit 0; }; exit 0
F
cat > "$T/bin/runuser" <<F
#!/bin/bash
echo "\$*" >> "$T/runuser.log"; exit 0
F
chmod +x "$T/bin/id" "$T/bin/runuser"
sed "s|^H=/home/hermes; HH=\$H/.hermes|H=$T/h; HH=\$H/.hermes|" "$KIT/routines.sh" > "$T/routines.sh"
grep -q "^H=$T/h;" "$T/routines.sh" || { echo "  ✗ le banc n'a pas pu réécrire le chemin d'Hermes dans routines.sh"; exit 1; }
jobs() { printf '{"jobs":[{"id":"a1","name":"jarvis-digest-ia","enabled":%s,"state":"%s","schedule":{"expr":"10 9 * * 1"}}]}\n' "$1" "$2" > "$T/h/.hermes/cron/jobs.json"; }
lancer() { : > "$T/runuser.log"; PATH="$T/bin:$PATH" HERMES_MANAGED_DIR=$T/gere HERMES_ROUTINES_PAUSES=$T/pauses HERMES_ROUTINES_MODES=$T/modes \
  bash "$T/routines.sh" --lancer digest-ia > "$T/sortie" 2>&1; echo $? > "$T/code"; }

echo "routines.sh --lancer"
jobs false paused; lancer
verif "routine en pause chez Hermes : refus (code 1), jamais « passage lancé », et il dit comment la faire passer une fois" bash -c "[ \$(cat '$T/code') = 1 ] && ! grep -q 'passage lancé' '$T/sortie' && grep -q 'en pause chez Hermes' '$T/sortie' && grep -q -- '--reprendre digest-ia' '$T/sortie'"
verif "… et « hermes cron run » n'est pas appelé" bash -c "! grep -q 'cron run' '$T/runuser.log'"
jobs true scheduled; lancer
verif "routine active : « hermes cron run a1 » est appelé, passage lancé (code 0)" bash -c "[ \$(cat '$T/code') = 0 ] && grep -q 'hermes cron run a1' '$T/runuser.log' && grep -q 'passage lancé' '$T/sortie'"
echo; echo "$ok passés, $ko en échec"
[ "$ko" = 0 ]
