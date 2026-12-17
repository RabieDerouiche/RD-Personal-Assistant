#!/usr/bin/env bash
# Banc de la commande root ia-basculer (0.201.0), sur une racine simulée : bash essais/agents/ia-basculer.test.sh
set -uo pipefail
ICI="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"; S="$ICI/../../jarvis-os/agents/ia-basculer"
R="$(mktemp -d)"; trap 'rm -rf "$R"' EXIT
ok=0; ko=0; t() { if eval "$2"; then ok=$((ok+1)); echo "OK    $1"; else ko=$((ko+1)); echo "ÉCHEC $1"; fi; }
mkdir -p "$R/var/lib/jarvis-ia" "$R/etc/memoire" "$R/etc/hermes-portail"
printf '%s\n' '# posé par install.sh' 'HINDSIGHT_API_HOST=127.0.0.1' 'HINDSIGHT_API_LLM_PROVIDER=claude-code' 'HINDSIGHT_API_LLM_MODEL=claude-sonnet-5-5' 'HINDSIGHT_API_LLM_REASONING_EFFORT=medium' > "$R/etc/memoire/env"
cp "$ICI/../../jarvis-os/hermes/portail/politique.yaml" "$R/etc/hermes-portail/config.yaml"
printf '%s\n' '# hôtes' 'api.anthropic.com' 'portail.example' > "$R/etc/hermes-portail/domaines"
lance() { printf '%s' "$1" > "$R/var/lib/jarvis-ia/ecosysteme.json"; IA_RACINE="$R" IA_SIMULER=1 bash "$S" > "$R/sortie" 2>&1; }
etat() { python3 -I -c 'import json,sys; j=json.load(open(sys.argv[1])); print(eval(sys.argv[2]))' "$R/var/lib/jarvis-ia/etat.json" "$1"; }

lance '{"v":1,"outils":{"memoire":{"fournisseur":"codex","modele":"gpt-6.2-sol"},"hermes":{"fournisseur":"codex","modele":"gpt-6.2-sol"},"openbot":{"fournisseur":"codex"},"panier":{"fournisseur":"codex"},"nod":{"fournisseur":"codex"}}}'
t "mémoire : passée sur openai-codex, son modèle, le reste gardé" 'grep -qx HINDSIGHT_API_LLM_PROVIDER=openai-codex "$R/etc/memoire/env" && grep -qx HINDSIGHT_API_LLM_MODEL=gpt-6.2-sol "$R/etc/memoire/env" && grep -qx HINDSIGHT_API_LLM_REASONING_EFFORT=medium "$R/etc/memoire/env" && grep -qx HINDSIGHT_API_HOST=127.0.0.1 "$R/etc/memoire/env"'
t "mémoire : redémarrée" 'grep -q "systemctl restart memoire.service" "$R/var/lib/jarvis-ia/simule.log"'
t "Hermes : openai-codex et son modèle, seulement dans le bloc model" 'grep -q "^  provider: \"openai-codex\"" "$R/etc/hermes-portail/config.yaml" && grep -q "^  default: \"gpt-6.2-sol\"" "$R/etc/hermes-portail/config.yaml" && grep -q "^timezone:" "$R/etc/hermes-portail/config.yaml" && grep -q "max_turns: 45" "$R/etc/hermes-portail/config.yaml"'
t "Hermes : les hôtes d'OpenAI ajoutés à sa sortie, une fois" '[ "$(grep -cx chatgpt.com "$R/etc/hermes-portail/domaines")" = 1 ] && grep -qx portail.example "$R/etc/hermes-portail/domaines"'
t "OpenBot et Nod : rien d'automatique, dit dans l'état" '[ "$(etat "j[\"outils\"][\"openbot\"][\"ok\"]")" = False ] && etat "j[\"outils\"][\"openbot\"][\"message\"]" | grep -q "app OpenBot"'
t "Panier : lit lui-même" 'etat "j[\"outils\"][\"panier\"][\"message\"]" | grep -q "lit le choix lui-même"'
cp "$ICI/../../jarvis-os/hermes/portail/politique.yaml" "$R/origine.yaml"
t "copies d'origine gardées à côté (.avant-ia), pour le retour arrière" 'grep -qx HINDSIGHT_API_LLM_PROVIDER=claude-code "$R/etc/memoire/env.avant-ia" && cmp -s "$R/origine.yaml" "$R/etc/hermes-portail/config.yaml.avant-ia" && ! grep -q chatgpt.com "$R/etc/hermes-portail/domaines.avant-ia"'
lance '{"v":1,"outils":{"hermes":{"fournisseur":"codex","modele":"gpt-6.2-sol"}}}'
t "relancé deux fois : pas de doublon d'hôte" '[ "$(grep -cx chatgpt.com "$R/etc/hermes-portail/domaines")" = 1 ] && [ "$(grep -c "ajoutés par ia-basculer" "$R/etc/hermes-portail/domaines")" = 1 ]'
t "une deuxième bascule ne remplace pas la copie d'origine" 'grep -qx HINDSIGHT_API_LLM_PROVIDER=claude-code "$R/etc/memoire/env.avant-ia" && cmp -s "$R/origine.yaml" "$R/etc/hermes-portail/config.yaml.avant-ia"'
: > "$R/var/lib/jarvis-ia/simule.log"
lance '{"v":1,"outils":{"memoire":{"fournisseur":"claude","modele":"claude-sonnet-5-5"},"hermes":{"fournisseur":"claude","modele":"sonnet"}}}'
t "retour sur Claude : mémoire claude-code, Hermes sur son plugin, hôtes d'OpenAI retirés" 'grep -qx HINDSIGHT_API_LLM_PROVIDER=claude-code "$R/etc/memoire/env" && grep -q "claude-subscription-directsdk-experimental" "$R/etc/hermes-portail/config.yaml" && grep -q "^  default: \"sonnet\"" "$R/etc/hermes-portail/config.yaml" && ! grep -q "chatgpt.com\|ajoutés par ia-basculer" "$R/etc/hermes-portail/domaines" && grep -qx portail.example "$R/etc/hermes-portail/domaines"'
: > "$R/var/lib/jarvis-ia/simule.log"
lance '{"v":1,"outils":{"memoire":{"fournisseur":"claude","modele":"claude-sonnet-5-5"}}}'
t "rien de changé : pas de redémarrage" '! grep -q restart "$R/var/lib/jarvis-ia/simule.log"'
cp "$R/etc/hermes-portail/config.yaml" "$R/avant.yaml"
lance '{"v":1,"outils":{"hermes":{"fournisseur":"agy","modele":"x"},"memoire":{"fournisseur":"codex","modele":"gpt; rm -rf /"},"pirate":{"fournisseur":"codex"}}}'
t "refusés : Hermes sur Gemini, un outil inconnu" 'cmp -s "$R/avant.yaml" "$R/etc/hermes-portail/config.yaml" && ! etat "list(j[\"outils\"])" | grep -q pirate'
t "un modèle suspect n'est jamais écrit" '! grep -q "rm -rf" "$R/etc/memoire/env" && grep -qx HINDSIGHT_API_LLM_PROVIDER=openai-codex "$R/etc/memoire/env"'
lance '{"v":1,"outils":{"memoire":{"garde":true}}}'
t "« ne bouge pas » : rien touché, dit" 'grep -qx HINDSIGHT_API_LLM_PROVIDER=openai-codex "$R/etc/memoire/env" && [ "$(etat "j[\"outils\"][\"memoire\"][\"fournisseur\"]")" = garde ]'
printf 'pas du json' > "$R/var/lib/jarvis-ia/ecosysteme.json"; IA_RACINE="$R" IA_SIMULER=1 bash "$S" > "$R/sortie" 2>&1; code=$?
t "choix illisible : refus, rien changé" '[ $code = 1 ] && grep -qx HINDSIGHT_API_LLM_PROVIDER=openai-codex "$R/etc/memoire/env"'
rm "$R/var/lib/jarvis-ia/ecosysteme.json"; ln -s /etc/passwd "$R/var/lib/jarvis-ia/ecosysteme.json"; IA_RACINE="$R" IA_SIMULER=1 bash "$S" > "$R/sortie" 2>&1
t "un lien à la place du choix : ignoré" 'grep -q "pas de choix" "$R/sortie"'
echo "$( [ $ko = 0 ] && echo TOUT VERT || echo "$ko ÉCHEC(S)" ) — $((ok+ko)) contrôles"; [ $ko = 0 ]
