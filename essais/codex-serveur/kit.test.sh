#!/bin/bash
# Banc du kit « Serveur Codex » (jarvis-os/codex-serveur/) : tout est simulé dans un dossier temporaire (CX_RACINE, CX_SIMULER) ;
# « codex » est remplacé par un faux (CX_BANC_LOGIN : chatgpt | non | cle ; CX_BANC_RC : absent). Ni service, ni réseau, ni apt.
# Lancer : bash essais/codex-serveur/kit.test.sh. Ce que le vrai Codex répond se vérifie sur le serveur (« etat »).
set -uo pipefail
ICI=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd); KIT=$ICI/../../jarvis-os/codex-serveur; S=$KIT/install.sh
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
ok=0; ko=0
verif() { local nom=$1; shift; if "$@"; then ok=$((ok + 1)); echo "  ✓ $nom"; else ko=$((ko + 1)); echo "  ✗ $nom"; fi; }
cat > "$T/faux-codex" <<'FAUX'
#!/bin/bash
echo "codex $* | CODEX_HOME=$CODEX_HOME | OPENAI_API_KEY=${OPENAI_API_KEY:-}" >> "$CX_JOURNAL"
case "$1 ${2:-}" in
  "--version ") echo "codex-cli 0.178.0";;
  "remote-control --help") [ "${CX_BANC_RC:-}" = absent ] && { echo "error: unrecognized subcommand"; exit 2; }; echo "Manage the app-server daemon";;
  "login status") case "${CX_BANC_LOGIN:-chatgpt}" in chatgpt) echo "Logged in using ChatGPT";; cle) echo "Logged in using an API key - sk-proj-abcdefghijkl";; *) echo "Not logged in"; exit 1;; esac;;
esac
exit 0
FAUX
chmod 755 "$T/faux-codex"
lancer() { OPENAI_API_KEY=sk-fuite CX_RACINE="$T/r" CX_SIMULER=1 CX_CODEX="$T/faux-codex" CX_JOURNAL="$T/cx.log" bash "$S" "$@" > "$T/sortie" 2>&1; echo $? > "$T/code"; }
D=$T/r/root/serveur; U=$T/r/etc/systemd/system/codex-rc.service
neuf() { rm -rf "$T/r" "$T/cx.log"; mkdir -p "$T/r"; : > "$T/cx.log"; }
code() { [ "$(cat "$T/code")" = "$1" ]; }
neuf

verif "le script est lisible (syntaxe)" bash -n "$S"
CX_ICI=/opt/rd/jarvis-os/codex-serveur lancer installer
verif "lancé depuis /opt/rd : refus, rien n'est écrit" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q '/root/rd' '$T/sortie' && [ ! -e '$T/r/root' ]"
CX_BANC_LOGIN=non lancer installer
verif "root pas connecté (« Not logged in » contient « logged in ») : refus, rien de posé" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'device-auth' '$T/sortie' && [ ! -e '$U' ] && [ ! -e '$D' ]"
CX_BANC_LOGIN=cle lancer installer
verif "root connecté par une clé d'API : refus (abonnement seulement), rien de posé" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'clé d.API' '$T/sortie' && [ ! -e '$U' ]"
CX_BANC_RC=absent lancer installer
verif "Codex sans « remote-control » : refus, rien de posé" bash -c "[ \$(cat '$T/code') = 1 ] && [ ! -e '$U' ]"

neuf; mkdir -p "$D"; printf '# Serveur JARVIS OS\n- règles de Claude\n' > "$D/CLAUDE.md"
lancer installer
verif "installation : réussie" code 0
verif "unité : root, /root/serveur, démon « codex remote-control start/stop » (socket de contrôle pour « pair »), CODEX_HOME de root, clés d'API retirées" bash -c "grep -qx 'User=root' '$U' && grep -qx 'WorkingDirectory=/root/serveur' '$U' && grep -qx 'Type=oneshot' '$U' && grep -qx 'RemainAfterExit=yes' '$U' && grep -qx 'ExecStart=/usr/bin/codex remote-control start' '$U' && grep -qx 'ExecStop=/usr/bin/codex remote-control stop' '$U' && ! grep -q 'no-daemon' '$U' && grep -qx 'Environment=CODEX_HOME=/root/.codex' '$U' && grep -q '^UnsetEnvironment=.*OPENAI_API_KEY.*CODEX_API_KEY' '$U'"
verif "service activé par systemd, bubblewrap demandé" bash -c "grep -qx 'systemctl enable --now codex-rc' '$T/r/lance.log' && grep -qx 'apt-get install -y bubblewrap' '$T/r/lance.log'"
verif "Codex n'a jamais vu la clé d'API de l'environnement" bash -c "! grep -q 'sk-fuite' '$T/cx.log' && grep -q 'CODEX_HOME=$T/r/root/.codex' '$T/cx.log'"
verif "dossier partagé 700, AGENTS.md (600) et journal posés" bash -c "[ \$(stat -c %a '$D') = 700 ] && [ \$(stat -c %a '$D/AGENTS.md') = 600 ] && grep -q VERROU '$D/AGENTS.md' && [ -f '$D/journal-admin.md' ]"
verif "CLAUDE.md : règle du verrou ajoutée, le reste gardé" bash -c "grep -q 'règles de Claude' '$D/CLAUDE.md' && grep -c 'codex-serveur : verrou' '$D/CLAUDE.md' | grep -qx 1"
printf '# AGENTS du dossier de transmission\n' > "$D/AGENTS.md"; echo '- 17/12 | Claude | essai | ok' >> "$D/journal-admin.md"
lancer installer
verif "deuxième passage : AGENTS.md existant gardé, journal gardé, règle du verrou pas doublée" bash -c "code() { [ \$(cat '$T/code') = \$1 ]; }; code 0 && grep -q 'transmission' '$D/AGENTS.md' && grep -q 'Claude | essai' '$D/journal-admin.md' && grep -c 'codex-serveur : verrou' '$D/CLAUDE.md' | grep -qx 1"
CX_BANC_LOGIN=cle lancer etat
verif "« etat » : lecture seule, la clé d'API est masquée" bash -c "code() { [ \$(cat '$T/code') = \$1 ]; }; code 0 && ! grep -q 'abcdefghijkl' '$T/sortie' && grep -q 'masqué' '$T/sortie'"
echo 'Claude | 17/12 18:00 | essai' > "$D/VERROU"; lancer etat
verif "« etat » montre le verrou pris" grep -q 'verrou : PRIS (Claude' "$T/sortie"
lancer retirer
verif "retirer sans --oui : refus, l'unité reste" bash -c "[ \$(cat '$T/code') = 1 ] && [ -f '$U' ]"
lancer retirer --oui
verif "retirer --oui : unité enlevée, AGENTS.md et journal gardés" bash -c "[ \$(cat '$T/code') = 0 ] && [ ! -e '$U' ] && [ -f '$D/AGENTS.md' ] && [ -f '$D/journal-admin.md' ] && grep -qx 'systemctl disable --now codex-rc' '$T/r/lance.log'"

echo; echo "codex-serveur : $ok réussi(s), $ko échoué(s)"; [ "$ko" = 0 ]
