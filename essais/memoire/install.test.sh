#!/bin/bash
# Banc du kit de la mémoire (jarvis-os/memoire/install.sh) : tout est simulé dans un dossier temporaire (MEMOIRE_RACINE,
# MEMOIRE_SIMULER) : ni service, ni utilisateur, ni paquet, ni réseau. Lancer : bash essais/memoire/install.test.sh
# Le contrôle réel (retenir, retrouver, seuil) se fait sur le serveur à l'installation ; il a été essayé à la main dans le bac à sable.
set -uo pipefail
ICI=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd); KIT=$ICI/../../jarvis-os/memoire; S=$KIT/install.sh
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
ok=0; ko=0
verif() { local nom=$1; shift; if "$@"; then ok=$((ok + 1)); echo "  ✓ $nom"; else ko=$((ko + 1)); echo "  ✗ $nom"; fi; }
lancer() { MEMOIRE_RACINE="$T/r" MEMOIRE_SIMULER=1 MEMOIRE_DISPO="${DISPO:-2600}" bash "$S" "$@" > "$T/sortie" 2>&1; echo $? > "$T/code"; }

verif "le script et l'unité sont lisibles (syntaxe)" bash -c "bash -n '$S' && grep -q '^ExecStart=/opt/memoire/venv/bin/hindsight-api --host 127.0.0.1 --port 8791$' '$KIT/memoire.service'"
verif "l'unité : utilisateur à part, plafonds de mémoire, coupée avant Hermes, écriture limitée à son dossier" bash -c "grep -q '^User=memoire$' '$KIT/memoire.service' && grep -q '^MemoryHigh=3000M$' '$KIT/memoire.service' && grep -q '^MemoryMax=3500M$' '$KIT/memoire.service' && grep -q '^OOMScoreAdjust=700$' '$KIT/memoire.service' && grep -q '^ProtectSystem=strict$' '$KIT/memoire.service' && grep -q '^ReadWritePaths=/var/lib/memoire$' '$KIT/memoire.service'"
verif "le paquet système s'installe sans relancer les services des autres (needrestart suspendu : le 1/12/2026 il avait relancé le relais du portail)" bash -c "grep -q 'NEEDRESTART_SUSPEND=1 DEBIAN_FRONTEND=noninteractive apt-get install -y python3-venv' '$S'"
verif "le reclassement est borné (128 jetons par candidat, 60 candidats au plus) : sans cela un rappel prenait 8 s sur son serveur" bash -c "grep -q 'HINDSIGHT_API_RERANKER_ONNX_MAX_TOKENS=128' '$S' && grep -q 'HINDSIGHT_API_RERANKER_MAX_CANDIDATES=60' '$S'"
verif "la liste des paquets est figée avec empreintes (aucune ligne sans version exacte)" bash -c "grep -q '^hindsight-api-slim==1.3.0' '$KIT/exigences.txt' && grep -c -- '--hash=sha256:' '$KIT/exigences.txt' | awk '{exit !(\$1 > 180)}' && ! grep -E '^[a-zA-Z0-9_.-]+(>=|~=|<)' '$KIT/exigences.txt'"

DISPO=1500 lancer installer
verif "pas assez de mémoire disponible (1 500 Mo) : refus qui dit quoi régler dans JARVIS, rien n'est écrit" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'Mémoire de l.écoute' '$T/sortie' && grep -q 'Rien n.a été installé' '$T/sortie' && [ ! -e '$T/r/etc/memoire' ] && [ ! -e '$T/r/opt/memoire' ]"
MEMOIRE_ICI=/opt/rd/jarvis-os/memoire lancer installer
verif "lancé depuis /opt/rd : refus (les kits se lancent depuis /root/rd)" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q '/root/rd' '$T/sortie' && [ ! -e '$T/r/etc/memoire' ]"

lancer installer; CLE=$(cat "$T/r/etc/memoire/cle" 2>/dev/null || true)
verif "installation simulée : terminée, sans IA" bash -c "[ \$(cat '$T/code') = 0 ] && grep -q 'installé, SANS IA' '$T/sortie'"
verif "la clé : 64 caractères tirés au sort, fichier en 640, jamais affichée" bash -c "echo '$CLE' | grep -Eq '^[0-9a-f]{64}$' && [ \$(stat -c %a '$T/r/etc/memoire/cle') = 640 ] && ! grep -q '$CLE' '$T/sortie'"
verif "les réglages : 127.0.0.1, port 8791, sans IA, vrai reclassement léger, aucune tâche de fond, un appel à la fois, la clé exigée ; fichier en 640" bash -c "f='$T/r/etc/memoire/env'; grep -q '^HINDSIGHT_API_HOST=127.0.0.1$' \$f && grep -q '^HINDSIGHT_API_PORT=8791$' \$f && grep -q '^HINDSIGHT_API_LLM_PROVIDER=none$' \$f && grep -q '^HINDSIGHT_API_RERANKER_PROVIDER=onnx$' \$f && grep -q '^HINDSIGHT_API_EMBEDDINGS_PROVIDER=onnx$' \$f && grep -q '^HINDSIGHT_API_ENABLE_AUTO_CONSOLIDATION=false$' \$f && grep -q '^HINDSIGHT_API_ENABLE_OBSERVATIONS=false$' \$f && grep -q '^HINDSIGHT_API_LLM_MAX_CONCURRENT=1$' \$f && grep -q '^HINDSIGHT_API_MCP_ENABLED=false$' \$f && grep -q 'ApiKeyTenantExtension$' \$f && grep -q '^HINDSIGHT_API_TENANT_API_KEY=$CLE$' \$f && ! grep -q 'LLM_MODEL' \$f && [ \$(stat -c %a \$f) = 640 ]"
verif "l'unité posée est celle du kit ; ce qui serait lancé : paquets vérifiés par empreinte, utilisateur système sans connexion, service activé" bash -c "cmp -s '$KIT/memoire.service' '$T/r/etc/systemd/system/memoire.service' && grep -q 'SIMULÉ : .*pip install --quiet --require-hashes --only-binary=:all: -r .*exigences.txt' '$T/sortie' && grep -q 'SIMULÉ : useradd --system .*--shell /usr/sbin/nologin memoire' '$T/sortie' && grep -q 'SIMULÉ : systemctl enable --now memoire.service' '$T/sortie' && grep -q 'SIMULÉ : chown root:jarvis .*/cle' '$T/sortie'"
lancer installer
verif "relancé : la clé ne change pas" bash -c "[ \"\$(cat '$T/r/etc/memoire/cle')\" = '$CLE' ] && [ \$(cat '$T/code') = 0 ]"

lancer etat
verif "« etat » : dit le service et l'IA, jamais la clé" bash -c "grep -q 'IA : none' '$T/sortie' && ! grep -q '$CLE' '$T/sortie'"
lancer ia
verif "« ia » : l'extraction passe à Claude par l'abonnement, modèle Sonnet (son choix), effort moyen, toujours un appel à la fois et sans tâche de fond ; la clé est gardée" bash -c "f='$T/r/etc/memoire/env'; [ \$(cat '$T/code') = 0 ] && grep -q '^HINDSIGHT_API_LLM_PROVIDER=claude-code$' \$f && grep -q '^HINDSIGHT_API_LLM_MODEL=claude-sonnet-5-5$' \$f && grep -q '^HINDSIGHT_API_LLM_REASONING_EFFORT=medium$' \$f && grep -q '^HINDSIGHT_API_LLM_MAX_CONCURRENT=1$' \$f && grep -q '^HINDSIGHT_API_ENABLE_AUTO_CONSOLIDATION=false$' \$f && grep -q '^HINDSIGHT_API_TENANT_API_KEY=$CLE$' \$f && grep -q 'SIMULÉ : systemctl restart memoire.service' '$T/sortie' && ! grep -q '$CLE' '$T/sortie'"
lancer sans-ia
verif "« sans-ia » : retour à la recherche seule" bash -c "grep -q '^HINDSIGHT_API_LLM_PROVIDER=none$' '$T/r/etc/memoire/env' && ! grep -q 'LLM_MODEL' '$T/r/etc/memoire/env' && ! grep -q 'REASONING_EFFORT' '$T/r/etc/memoire/env'"
MEMOIRE_MODELE=claude-haiku-5-5 MEMOIRE_EFFORT=low lancer ia
verif "le modèle et l'effort se changent sans toucher au script (MEMOIRE_MODELE, MEMOIRE_EFFORT)" bash -c "grep -q '^HINDSIGHT_API_LLM_MODEL=claude-haiku-5-5$' '$T/r/etc/memoire/env' && grep -q '^HINDSIGHT_API_LLM_REASONING_EFFORT=low$' '$T/r/etc/memoire/env'"
lancer ia
verif "VPS-2 (2/12/2026) : le reclassement prend les 4 cœurs" bash -c "grep -q '^HINDSIGHT_API_RERANKER_ONNX_THREADS=4$' '$T/r/etc/memoire/env' && grep -q '^OMP_NUM_THREADS=4$' '$T/r/etc/memoire/env'"
sed -i 's/^HINDSIGHT_API_RERANKER_ONNX_THREADS=4$/HINDSIGHT_API_RERANKER_ONNX_THREADS=2/' "$T/r/etc/memoire/env"; printf 'MemoryHigh=1700M\n' > "$T/r/etc/systemd/system/memoire.service"; cp "$T/r/etc/memoire/cle" "$T/cle0"
lancer regler
verif "« regler » : reprend l'unité et les réglages du kit (3 Go, 4 cœurs), garde l'IA, son modèle et la clé ; l'ancien est gardé à côté (.avant-regler)" bash -c "[ \$(cat '$T/code') = 0 ] && cmp -s '$KIT/memoire.service' '$T/r/etc/systemd/system/memoire.service' && grep -q '^HINDSIGHT_API_RERANKER_ONNX_THREADS=4$' '$T/r/etc/memoire/env' && grep -q '^HINDSIGHT_API_LLM_PROVIDER=claude-code$' '$T/r/etc/memoire/env' && cmp -s '$T/cle0' '$T/r/etc/memoire/cle' && grep -q 'ONNX_THREADS=2' '$T/r/etc/memoire/env.avant-regler' && grep -q '1700M' '$T/r/etc/systemd/system/memoire.service.avant-regler'"
lancer regler-retour
verif "« regler-retour » : remet l'unité et les réglages d'avant" bash -c "[ \$(cat '$T/code') = 0 ] && grep -q 'ONNX_THREADS=2' '$T/r/etc/memoire/env' && grep -q '^MemoryHigh=1700M$' '$T/r/etc/systemd/system/memoire.service'"
lancer sans-ia
verif "aucun fichier temporaire de réglages ne traîne" bash -c "! ls -A '$T/r/etc/memoire' | grep -q '^\.env\.'"

lancer profil
verif "« profil » : crée ou rafraîchit le modèle mental « Profil » (id profil, sans rafraîchissement automatique ni cron, jamais la clé)" bash -c "[ \$(cat '$T/code') = 0 ] && grep -q 'Profil' '$T/sortie' && ! grep -q '$CLE' '$T/sortie' && grep -q '\"id\":\"profil\"' '$S' && grep -q '\"refresh_after_consolidation\":false' '$S' && grep -q '\"refresh_cron\":null' '$S'"
lancer profil-retirer
verif "« profil-retirer » : retire le modèle mental « Profil » (retour arrière), jamais la clé" bash -c "[ \$(cat '$T/code') = 0 ] && grep -q 'retiré' '$T/sortie' && ! grep -q '$CLE' '$T/sortie' && grep -q '/mental-models/profil' '$S'"

mkdir -p "$T/r/var/lib/memoire" && echo souvenir > "$T/r/var/lib/memoire/temoin"
lancer retirer
verif "« retirer » : service, programme et réglages retirés, souvenirs gardés" bash -c "[ ! -e '$T/r/etc/memoire' ] && [ ! -e '$T/r/opt/memoire' ] && [ ! -e '$T/r/etc/systemd/system/memoire.service' ] && [ -f '$T/r/var/lib/memoire/temoin' ] && grep -q 'SIMULÉ : systemctl disable --now memoire.service' '$T/sortie'"
lancer retirer --tout
verif "« retirer --tout » : les souvenirs aussi" bash -c "[ ! -e '$T/r/var/lib/memoire' ]"
lancer etat
verif "« etat » après retrait : « pas installé »" grep -q 'pas installé' "$T/sortie"
lancer nimporte
verif "une commande inconnue : mode d'emploi, code 2" bash -c "[ \$(cat '$T/code') = 2 ] && grep -q 'usage' '$T/sortie'"
verif "le script ne contient ni clé ni jeton en dur, et n'affiche jamais le fichier de la clé" bash -c "! grep -Eq 'sk-ant-|Bearer [0-9a-f]{20}' '$S' && ! grep -q 'cat .*cle\"\$' <(grep -v '^cle()' '$S')"

echo; echo "Kit de la mémoire : $ok vérifications réussies, $ko en échec."
[ $ko = 0 ]
