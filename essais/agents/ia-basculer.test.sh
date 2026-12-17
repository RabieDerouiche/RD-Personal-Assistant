#!/usr/bin/env bash
# Banc de la commande root ia-basculer (0.201.0), sur une racine simulée : bash essais/agents/ia-basculer.test.sh
set -uo pipefail
ICI="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"; S="$ICI/../../jarvis-os/agents/ia-basculer"
R="$(mktemp -d)"; trap 'rm -rf "$R"' EXIT
ok=0; ko=0; t() { if eval "$2"; then ok=$((ok+1)); echo "OK    $1"; else ko=$((ko+1)); echo "ÉCHEC $1"; fi; }
mkdir -p "$R/var/lib/jarvis-ia" "$R/etc/memoire" "$R/etc/hermes-portail" "$R/etc/hermes"
cp "$ICI/../../jarvis-os/hermes/politique.yaml" "$R/etc/hermes/config.yaml"
printf '%s\n' '# posé par install.sh' 'HINDSIGHT_API_HOST=127.0.0.1' 'HINDSIGHT_API_LLM_PROVIDER=claude-code' 'HINDSIGHT_API_LLM_MODEL=claude-sonnet-5-5' 'HINDSIGHT_API_LLM_REASONING_EFFORT=medium' > "$R/etc/memoire/env"
cp "$ICI/../../jarvis-os/hermes/portail/politique.yaml" "$R/etc/hermes-portail/config.yaml"
printf '%s\n' '# hôtes' 'api.anthropic.com' 'portail.example' > "$R/etc/hermes-portail/domaines"
export IA_PARTAGER="$ICI/../../jarvis-os/agents/ia-partager"
lance() { rm -f "$R/var/lib/jarvis-ia/ecosysteme.json"; printf '%s' "$1" > "$R/var/lib/jarvis-ia/ecosysteme.json"; IA_RACINE="$R" IA_SIMULER=1 bash "$S" > "$R/sortie" 2>&1; }
etat() { python3 -I -c 'import json,sys; j=json.load(open(sys.argv[1])); print(eval(sys.argv[2]))' "$R/var/lib/jarvis-ia/etat.json" "$1"; }

# le choix par défaut (tout sur Claude, noms courts) sur une installation déjà sur Claude : aucun fichier touché, aucun redémarrage
cp -p "$R/etc/memoire/env" "$R/env.ref"; cp -p "$R/etc/hermes-portail/config.yaml" "$R/config.ref"; cp -p "$R/etc/hermes/config.yaml" "$R/routines.ref"; rm -f "$R/var/lib/jarvis-ia/simule.log"
lance '{"v":1,"outils":{"memoire":{"fournisseur":"claude","modele":"sonnet"},"hermes":{"fournisseur":"claude","modele":"sonnet"},"routines":{"fournisseur":"claude","modele":"sonnet"},"panier":{"fournisseur":"claude"}}}'
t "choix par défaut : mémoire et Hermes intacts (commentaire gardé), rien redémarré, pas de copie .avant-ia" 'cmp -s "$R/env.ref" "$R/etc/memoire/env" && cmp -s "$R/config.ref" "$R/etc/hermes-portail/config.yaml" && grep -q "Sonnet suffit" "$R/etc/hermes-portail/config.yaml" && ! grep -q "restart memoire" "$R/var/lib/jarvis-ia/simule.log" 2>/dev/null && [ ! -e "$R/etc/memoire/env.avant-ia" ] && [ ! -e "$R/etc/hermes-portail/config.yaml.avant-ia" ] && [ "$(etat "j[\"outils\"][\"memoire\"][\"message\"]")" = "Déjà sur claude-code (claude-sonnet-5-5)." ] && etat "j[\"outils\"][\"hermes\"][\"message\"]" | grep -q "^Déjà sur"'
t "choix par défaut : Hermes des routines intact (opus pour lui, sonnet pour les routines, commentaires gardés), pas redémarré" 'cmp -s "$R/routines.ref" "$R/etc/hermes/config.yaml" && ! grep -q hermes-gateway "$R/var/lib/jarvis-ia/simule.log" 2>/dev/null && etat "j[\"outils\"][\"routines\"][\"message\"]" | grep -q "^Déjà sur"'
HC="$R/etc/hermes/config.yaml"
lance '{"v":1,"outils":{"routines":{"fournisseur":"codex","modele":"gpt-6.2-sol"}}}'
t "Hermes des routines sur ChatGPT : lui et ses routines sur openai-codex, le reste du fichier gardé, redémarré" 'grep -q "^  provider: \"openai-codex\"" "$HC" && grep -q "^  default: \"gpt-6.2-sol\"" "$HC" && grep -q "^  model_provider: \"openai-codex\"" "$HC" && grep -q "^  model: \"gpt-6.2-sol\"" "$HC" && grep -q "^  max_turns: 30" "$HC" && grep -q "allow_agent_scheduling: false" "$HC" && grep -q "^timezone:" "$HC" && grep -q "try-restart hermes-gateway.service" "$R/var/lib/jarvis-ia/simule.log" && [ -e "$HC.avant-ia" ]'
lance '{"v":1,"outils":{"routines":{"fournisseur":"claude","modele":"sonnet"}}}'
t "Hermes des routines revient sur Claude : opus pour lui, sonnet pour les routines (les valeurs du dépôt)" 'grep -q "^  provider: \"claude-subscription-directsdk-experimental\"" "$HC" && grep -q "^  default: \"opus\"" "$HC" && grep -q "^  model_provider: \"claude-subscription-directsdk-experimental\"" "$HC" && grep -q "^  model: \"sonnet\"" "$HC" && ! grep -q "gpt-6" "$HC"'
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

# ---------- 0.201.1 : une connexion, celle de JARVIS, partagée sans rien reprendre des autres comptes ----------
rm -f "$R/var/lib/jarvis-ia/ecosysteme.json"
P="$R/home"; mkdir -p "$P/jarvis/.codex" "$P/memoire" "$P/hermes-portail" "$P/hermes" "$P/panier" "$R/var/lib/jarvis-ia/secret"
jwt() { python3 -I -c 'import base64,json,sys; e=lambda o: base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip("="); print("eyJhbGciOiJSUzI1NiJ9."+e(json.loads(sys.argv[1]))+".c2ln")' "$1"; }
pj() { python3 -I -c 'import json,sys; j=json.load(open(sys.argv[1])); print(eval(sys.argv[2]))' "$1" "$2"; }
auth() { printf '{"OPENAI_API_KEY": null, "auth_mode": "chatgpt", "tokens": {"id_token": "%s", "access_token": "%s", "refresh_token": "%s", "account_id": "%s"}, "last_refresh": "%s"}\n' "$(jwt "{\"sub\":\"auth0|$1\",\"https://api.openai.com/auth\":{\"chatgpt_account_id\":\"$1\"}}")" "$2" "$3" "$1" "$4"; }
AT_A="$(jwt '{"exp":1900000000,"https://api.openai.com/auth":{"chatgpt_account_id":"compte-A"}}')"
auth compte-A "$AT_A" RT-SECRET-A 2026-12-17T10:00:00.000000Z > "$P/jarvis/.codex/auth.json"
printf 'sk-ant-oat01-%s\n' "$(printf 'Bon_Jeton-%.0s' 1 2 3 4)" > "$R/var/lib/jarvis-ia/secret/claude.jeton"
: > "$R/var/lib/jarvis-ia/simule.log"
SUR_CODEX='{"v":1,"outils":{"memoire":{"fournisseur":"codex","modele":"gpt-6.2-sol"},"hermes":{"fournisseur":"codex","modele":"gpt-6.2-sol"},"panier":{"fournisseur":"claude"}}}'
lance "$SUR_CODEX"
t "ChatGPT : la connexion de JARVIS recopiée à la mémoire et à Hermes, pas à Panier (resté sur Claude)" '[ -f "$P/memoire/.codex/auth.json" ] && [ -f "$P/hermes-portail/.codex/auth.json" ] && [ ! -e "$P/panier/.codex/auth.json" ] && [ "$(pj "$P/memoire/.codex/auth.json" "j[\"tokens\"][\"access_token\"]")" = "$AT_A" ]'
t "ChatGPT : les copies n'ont PAS le jeton de renouvellement (seul JARVIS renouvelle) ; fichiers 0600" '! grep -q RT-SECRET-A "$P/memoire/.codex/auth.json" "$P/hermes-portail/.codex/auth.json" && grep -q RT-SECRET-A "$P/jarvis/.codex/auth.json" && [ "$(stat -c %a "$P/memoire/.codex/auth.json")" = 600 ]'
t "ChatGPT : la copie est datée d'un jour plus tard (JARVIS renouvelle toujours le premier)" '[ "$(pj "$P/memoire/.codex/auth.json" "j[\"last_refresh\"][:4]")" -ge 2026 ] && python3 -I -c "import json,sys,time,calendar; j=json.load(open(sys.argv[1])); t=calendar.timegm(time.strptime(j[\"last_refresh\"][:19],\"%Y-%m-%dT%H:%M:%S\")); sys.exit(0 if t > time.time()+80000 else 1)" "$P/memoire/.codex/auth.json"'
t "Claude : le jeton d'un an dans /etc/jarvis-ia/claude.env (root, 0600) pour Panier ; la mémoire, sur ChatGPT, n'a pas de jeton Claude (il passerait pour une clé)" '[ "$(stat -c %a "$R/etc/jarvis-ia/claude.env")" = 600 ] && grep -qx "CLAUDE_CODE_OAUTH_TOKEN=sk-ant-oat01-Bon_Jeton-Bon_Jeton-Bon_Jeton-Bon_Jeton-" "$R/etc/jarvis-ia/claude.env" && grep -q "try-restart panier.service" "$R/var/lib/jarvis-ia/simule.log" && [ -f "$R/etc/jarvis-ia/memoire.env" ] && [ ! -s "$R/etc/jarvis-ia/memoire.env" ] && [ "$(stat -c %a "$R/etc/jarvis-ia/memoire.env")" = 600 ]'
t "rien de secret dans ce qui est rendu à JARVIS ni dans le journal" '! grep -q "RT-SECRET\|sk-ant\|eyJ" "$R/var/lib/jarvis-ia/partage.json" "$R/var/lib/jarvis-ia/etat.json" "$R/sortie" && [ "$(pj "$R/var/lib/jarvis-ia/partage.json" "j[\"codex\"][\"ok\"]")" = True ] && [ "$(pj "$R/var/lib/jarvis-ia/partage.json" "j[\"codex\"][\"expire\"]")" = 1900000000 ]'
cp "$P/memoire/.codex/auth.json" "$R/copie-m"; : > "$R/var/lib/jarvis-ia/simule.log"; lance "$SUR_CODEX"
t "relancé sans changement : rien réécrit, aucun redémarrage" 'cmp -s "$R/copie-m" "$P/memoire/.codex/auth.json" && ! grep -q restart "$R/var/lib/jarvis-ia/simule.log"'
cp "$P/jarvis/.codex/auth.json" "$R/copie-j"
auth compte-PIRATE "$(jwt '{"https://api.openai.com/auth":{"chatgpt_account_id":"compte-PIRATE"}}')" RT-PIRATE 2027-06-01T00:00:00.000000Z > "$P/memoire/.codex/auth.json"
lance "$SUR_CODEX"
t "un compte piraté pose une connexion à lui, « plus récente » : remplacée par celle de JARVIS, jamais reprise par JARVIS" 'cmp -s "$R/copie-j" "$P/jarvis/.codex/auth.json" && ! grep -rq "RT-PIRATE\|compte-PIRATE" "$P/memoire" "$P/jarvis" "$P/hermes-portail" && cmp -s "$R/copie-m" "$P/memoire/.codex/auth.json"'
rm -f "$P/hermes-portail/.codex/auth.json"; echo VICTIME > "$R/victime"; ln -s "$R/victime" "$P/hermes-portail/.codex/auth.json"
lance "$SUR_CODEX"
t "un lien piégé à la place de la copie : jamais suivi (la cible reste intacte, le lien devient un vrai fichier)" '[ "$(cat "$R/victime")" = VICTIME ] && [ ! -L "$P/hermes-portail/.codex/auth.json" ] && grep -q "$AT_A" "$P/hermes-portail/.codex/auth.json"'
auth compte-A "$(jwt '{"exp":1950000000,"https://api.openai.com/auth":{"chatgpt_account_id":"compte-A"}}')" RT-SECRET-A2 2026-12-25T10:00:00.000000Z > "$P/jarvis/.codex/auth.json"
lance "$SUR_CODEX"
t "JARVIS renouvelle : le jeton neuf repart vers les autres, toujours sans le jeton de renouvellement" '[ "$(pj "$P/hermes-portail/.codex/auth.json" "j[\"tokens\"][\"access_token\"]")" = "$(pj "$P/jarvis/.codex/auth.json" "j[\"tokens\"][\"access_token\"]")" ] && ! grep -q RT-SECRET-A2 "$P/memoire/.codex/auth.json" "$P/hermes-portail/.codex/auth.json"'
lance '{"v":1,"outils":{"memoire":{"fournisseur":"codex","modele":"gpt-6.2-sol"},"hermes":{"fournisseur":"codex","modele":"gpt-6.2-sol"},"routines":{"fournisseur":"codex","modele":"gpt-6.2-sol"},"panier":{"fournisseur":"claude"}}}'
t "Hermes des routines sur ChatGPT : la connexion de JARVIS recopiée au compte hermes, sans le jeton de renouvellement" '[ -f "$P/hermes/.codex/auth.json" ] && ! grep -q RT-SECRET "$P/hermes/.codex/auth.json" && [ "$(stat -c %a "$P/hermes/.codex/auth.json")" = 600 ]'
lance '{"v":1,"outils":{"memoire":{"fournisseur":"claude","modele":"claude-sonnet-5-5"},"hermes":{"fournisseur":"codex","modele":"gpt-6.2-sol"},"panier":{"fournisseur":"claude"}}}'
t "la mémoire quitte ChatGPT : sa copie est retirée (le moins de droits possible), celle des routines aussi ; Hermes du portail garde la sienne" '[ ! -e "$P/memoire/.codex/auth.json" ] && [ ! -e "$P/hermes/.codex/auth.json" ] && [ -f "$P/hermes-portail/.codex/auth.json" ]'
t "la mémoire revient sur Claude : le jeton dans SA variable (HINDSIGHT_API_LLM_API_KEY), elle est redémarrée" 'grep -qx "HINDSIGHT_API_LLM_API_KEY=sk-ant-oat01-Bon_Jeton-Bon_Jeton-Bon_Jeton-Bon_Jeton-" "$R/etc/jarvis-ia/memoire.env" && grep -q "try-restart memoire.service" "$R/var/lib/jarvis-ia/simule.log"'
cp "$P/hermes-portail/.codex/auth.json" "$R/copie-h"
printf '{"OPENAI_API_KEY": "sk-proj-PAYANTE", "auth_mode": "apikey", "tokens": null, "last_refresh": null}\n' > "$P/jarvis/.codex/auth.json"
lance "$SUR_CODEX"
t "JARVIS en mode clé d'API (facturée) : rien n'est partagé, l'état le dit" 'cmp -s "$R/copie-h" "$P/hermes-portail/.codex/auth.json" && ! grep -rq PAYANTE "$P/memoire" "$P/hermes-portail" "$P/panier" && pj "$R/var/lib/jarvis-ia/partage.json" "j[\"codex\"][\"message\"]" | grep -q "clé"'
G=.gemini/antigravity-cli/antigravity-oauth-token; U=.config/antigravity/credential-user-scope
mkdir -p "$P/jarvis/.gemini/antigravity-cli" "$P/jarvis/.config/antigravity"; printf 'jeton-google-opaque-ya29.ask-0123456789abcdefghijklmn\n' > "$P/jarvis/$G"; printf 'portee-utilisateur\n' > "$P/jarvis/$U"
lance '{"v":1,"outils":{"memoire":{"fournisseur":"agy","modele":"gemini-4-carbon"},"panier":{"fournisseur":"agy"}}}'
t "Gemini : les deux fichiers de connexion d'agy recopiés à la mémoire et à Panier (0600), pas à Hermes" 'cmp -s "$P/jarvis/$G" "$P/memoire/$G" && cmp -s "$P/jarvis/$U" "$P/memoire/$U" && cmp -s "$P/jarvis/$G" "$P/panier/$G" && [ "$(stat -c %a "$P/panier/$G")" = 600 ] && [ ! -e "$P/hermes-portail/$G" ] && [ ! -s "$R/etc/jarvis-ia/memoire.env" ] && ! grep -q "ask-0123" "$R/var/lib/jarvis-ia/partage.json" "$R/sortie"'
lance '{"v":1,"outils":{"memoire":{"fournisseur":"agy","modele":"gemini-4-carbon"},"panier":{"fournisseur":"claude"}}}'
t "Panier quitte Gemini : ses deux copies retirées ; la mémoire garde les siennes" '[ ! -e "$P/panier/$G" ] && [ ! -e "$P/panier/$U" ] && [ -f "$P/memoire/$G" ]'
cp "$P/memoire/$G" "$R/copie-g"; printf '{"api_key": "AIzaSyFAUSSE-CLE-0123456789abcdefghijklmn"}\n' > "$P/jarvis/$U"
lance '{"v":1,"outils":{"memoire":{"fournisseur":"agy","modele":"gemini-4-carbon"},"panier":{"fournisseur":"claude"}}}'
t "Gemini : une clé d'API Google à côté de la connexion : rien n'est partagé, l'état le dit" 'cmp -s "$R/copie-g" "$P/memoire/$G" && ! grep -rq AIzaSy "$P/memoire" "$P/panier" && pj "$R/var/lib/jarvis-ia/partage.json" "j[\"agy\"][\"message\"]" | grep -q "clé"'
printf 'portee-utilisateur\n' > "$P/jarvis/$U"
printf 'pas-un-jeton\n' > "$R/var/lib/jarvis-ia/secret/claude.jeton"; : > "$R/var/lib/jarvis-ia/simule.log"
lance '{"v":1,"outils":{"memoire":{"fournisseur":"agy","modele":"gemini-4-carbon"},"panier":{"fournisseur":"agy"}}}'
t "un jeton Claude mal formé : refusé, l'ancien reste, aucun redémarrage" 'grep -q Bon_Jeton "$R/etc/jarvis-ia/claude.env" && ! grep -q "try-restart" "$R/var/lib/jarvis-ia/simule.log"'
I="$ICI/../../jarvis-os/agents/ia-installer.sh"; R2="$(mktemp -d)"; mkdir -p "$R2/home/jarvis"
IA_RACINE="$R2" bash "$I" > "$R2/sortie" 2>&1
t "installeur : commandes, dossiers root 0700, jeton donné par systemd (Panier : claude.env ; mémoire : memoire.env), surveillance de la connexion de JARVIS (agy compris), droit d écrire et bac à sable de Codex pour JARVIS" '[ -x "$R2/usr/local/sbin/ia-partager" ] && [ "$(stat -c %a "$R2/etc/jarvis-ia")" = 700 ] && [ "$(stat -c %a "$R2/var/lib/jarvis-ia/secret")" = 700 ] && grep -qx "EnvironmentFile=-/etc/jarvis-ia/memoire.env" "$R2/etc/systemd/system/memoire.service.d/ia-partage.conf" && grep -qx "EnvironmentFile=-/etc/jarvis-ia/claude.env" "$R2/etc/systemd/system/panier.service.d/ia-partage.conf" && grep -qx "PathChanged=/home/jarvis/.codex/auth.json" "$R2/etc/systemd/system/ia-basculer.path.d/partage.conf" && grep -qx "PathChanged=/home/jarvis/.gemini/antigravity-cli/antigravity-oauth-token" "$R2/etc/systemd/system/ia-basculer.path.d/partage.conf" && grep -qx "ReadWritePaths=-/var/lib/jarvis-ia" "$R2/etc/systemd/system/jarvis.service.d/ia.conf" && grep -qx "RestrictNamespaces=" "$R2/etc/systemd/system/jarvis.service.d/ia.conf" && grep -qx "RestrictNamespaces=user mnt pid net ipc uts cgroup" "$R2/etc/systemd/system/jarvis.service.d/ia.conf"'
rm -rf "$R2"
echo "$( [ $ko = 0 ] && echo TOUT VERT || echo "$ko ÉCHEC(S)" ) — $((ok+ko)) contrôles"; [ $ko = 0 ]
