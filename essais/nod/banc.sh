#!/bin/bash
# Banc de Nod (docs/nod.md) : la pile de Nod (version de versions.conf) avec les images du banc, le kit jarvis-os/nod en mode banc,
# un faux modèle à la place d'OCP et un faux serveur MCP de JARVIS (profil Veilleur).
#
#   NOD_BANC_SRC=/home/user/banc-nod bash essais/nod/banc.sh
#
# Prérequis : les images nod-server:banc, nod-browser:banc, nod-workspace:banc construites depuis $NOD_BANC_SRC
# (copie de Nod au commit de versions.conf ; au banc seulement, les Dockerfile reçoivent l'autorité du relais de la
# session). Le banc tourne en root, Docker lancé. Il prouve : la pile démarre et n'écoute que sur 127.0.0.1 ; la
# mémoire réelle de chaque conteneur ; la clé du pont est exigée ; Nod parle au modèle par le réseau br-nod-ocp
# avec la bonne clé et le bon modèle ; la liaison à JARVIS refuse un jeton qui voit les mails ; les trois routines
# sont posées une fois (pas de doublon au second passage) avec leur horaire ; --retirer les enlève.
set -uo pipefail
ICI=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
KIT=$(cd "$ICI/../../jarvis-os/nod" && pwd)
SRC=${NOD_BANC_SRC:?Chemin de la copie de Nod (NOD_BANC_SRC)}
SH=$SRC/deployment/self-host
OUT=$(mktemp -d)
ok=0; ko=0
vu() { if eval "$2"; then echo "  ✓ $1"; ok=$((ok+1)); else echo "  ✗ $1"; ko=$((ko+1)); fi; }
DC=(docker compose --project-directory "$SH" --file "$SH/compose.yaml" --file "$KIT/compose.jarvis.yaml" --env-file "$SH/.env")
fin() { kill "${PIDS[@]}" 2>/dev/null; echo; echo "Banc de Nod : $ok vérifications passées, $ko en échec."; [ "$ko" = 0 ]; }
PIDS=()

for i in server browser workspace; do docker image inspect "nod-$i:banc" >/dev/null 2>&1 || { echo "Image nod-$i:banc absente : construis-la d'abord."; exit 1; }; done
echo "== Installation (kit en mode banc)"
( cd "$SH" && [ -f .env ] || sh setup.sh >/dev/null )
grep -q '^NOD_IMAGE_TAG=' "$SH/.env" && sed -i 's/^NOD_IMAGE_TAG=.*/NOD_IMAGE_TAG=banc/' "$SH/.env" || echo NOD_IMAGE_TAG=banc >> "$SH/.env"
NOD_BANC=1 NOD_BANC_SH="$SH" bash "$KIT/install.sh" > "$OUT/install.log" 2>&1
code=$?
vu "install.sh (mode banc) se termine sans erreur" '[ $code = 0 ] || { tail -20 "$OUT/install.log"; false; }'
CLE=$(cat /etc/nod/ocp-cle 2>/dev/null)
vu "clé du pont créée (ocp_…), fichier 600" '[[ "$CLE" =~ ^ocp_ ]] && [ "$(stat -c %a /etc/nod/ocp-cle)" = 600 ]'
vu ".env de Nod en 600, modèle par le pont" '[ "$(stat -c %a "$SH/.env")" = 600 ] && grep -q "^LLM_PROVIDER=compatible$" "$SH/.env" && grep -q "^OPENAI_COMPATIBLE_BASE_URL=http://172.31.250.1:3456/v1$" "$SH/.env"'
vu "partage d'usage, retours et traces coupés" 'grep -q "^NOD_ANALYTICS_ENABLED=false$" "$SH/.env" && grep -q "^NOD_FEEDBACK_ENABLED=false$" "$SH/.env" && grep -q "^NOD_TRACES_URL=$" "$SH/.env"'

echo "== Le faux modèle à la place d'OCP"
node "$ICI/faux-modele.mjs" 172.31.250.1 3456 "$OUT/modele.jsonl" "$CLE" > "$OUT/modele.log" 2>&1 & PIDS+=($!)
JETON=jvf_banc_veilleur_0123456789abcdef
node "$ICI/faux-jarvis.mjs" 172.31.250.1 8799 "$JETON" "$OUT/jarvis.jsonl" > "$OUT/jarvis.log" 2>&1 & PIDS+=($!)
sleep 2
# comme le fait nod-ocp.service (ExecStartPost) : Nod redémarre une fois le pont prêt, pour relire les modèles
docker restart "$(sed -n 's/^COMPOSE_PROJECT_NAME=//p' "$SH/.env")-server-1" >/dev/null
"${DC[@]}" up -d --no-build --wait --wait-timeout 120 >/dev/null

echo "== La pile"
"${DC[@]}" ps --format '{{.Service}} {{.State}} {{.Health}}' > "$OUT/ps.txt"
vu "6 services en marche (server, postgres, runtime, browser, workspace, workspace-network)" '[ "$(grep -c " running" "$OUT/ps.txt")" -ge 6 ]'
vu "server en bonne santé" 'grep -q "^server running healthy" "$OUT/ps.txt"'
pub=$(docker ps --format '{{.Ports}}' | grep -o '[0-9.]*:[0-9]*->' | sort -u | tr '\n' ' ')
vu "un seul port publié, sur 127.0.0.1:4310 (vu : $pub)" '[ "$pub" = "127.0.0.1:4310-> " ]'
docker stats --no-stream --format '{{.Name}} {{.MemUsage}}' | grep -E 'nod|postgres|runtime' > "$OUT/memoire.txt"
echo "  mémoire au repos :"; sed 's/^/    /' "$OUT/memoire.txt"
TOK=$(sed -n 's/^NOD_AUTH_TOKEN=//p' "$SH/.env")
h=$(curl -s -o /dev/null -w '%{http_code}' http://localhost:4310/api/state)
vu "l'API refuse sans le jeton (code $h)" '[ "$h" = 401 ] || [ "$h" = 403 ]'
h=$(curl -s -o /dev/null -w '%{http_code}' -H "authorization: Bearer $TOK" http://localhost:4310/api/state)
vu "l'API répond avec le jeton (code $h)" '[ "$h" = 200 ]'

echo "== Nod parle au modèle par le pont"
corps=$(mktemp); printf '{"text":"Bonjour, réponds juste OK."}' > "$corps"
r=$(curl -s -w '\n%{http_code}' -H "authorization: Bearer $TOK" -H 'content-type: application/json' --data-binary "@$corps" http://localhost:4310/api/messages)
echo "  envoi d'un message : code ${r##*$'\n'} ${r%$'\n'*}" | cut -c1-200
for i in $(seq 60); do [ -s "$OUT/modele.jsonl" ] && grep -q '"auth":true' "$OUT/modele.jsonl" && break; sleep 2; done
vu "le faux modèle a reçu une requête avec la bonne clé" 'grep -q "\"auth\":true" "$OUT/modele.jsonl"'
vu "et le modèle des routines (claude-sonnet-5-5)" 'grep -q "\"model\":\"claude-sonnet-5-5\"" "$OUT/modele.jsonl"'
vu "aucune requête sans la clé" '! grep -q "\"auth\":false" "$OUT/modele.jsonl"'

echo "== Liaison à JARVIS"
printf 'jvf_banc_executant_0123456789abcd\n' > "$OUT/mauvais"
# un jeton qui voit les mails est refusé avant d'arriver à Nod (faux JARVIS « exécutant » à part)
node -e '
const http=require("http");http.createServer((q,s)=>{let b="";q.on("data",d=>b+=d).on("end",()=>{const j=JSON.parse(b||"{}");
s.writeHead(200,{"content-type":"application/json"});s.end(JSON.stringify({jsonrpc:"2.0",id:j.id,result:{tools:[{name:"pilotage_lire"},{name:"gmail_chercher"}]}}))})}).listen(8798,"172.31.250.1")' & PIDS+=($!)
sleep 1
r=$(NOD_BANC=1 NOD_BANC_SH="$SH" NOD_BANC_LANCEMENT="$OUT" NOD_BANC_JARVIS=http://172.31.250.1:8798/mcp bash "$KIT/relier.sh" jarvis < "$OUT/mauvais" 2>&1)
vu "un jeton qui voit les mails est refusé" 'printf "%s" "$r" | grep -q "voit tes mails"'
r=$(printf '%s\n' "$JETON" | NOD_BANC=1 NOD_BANC_SH="$SH" NOD_BANC_LANCEMENT="$OUT" NOD_BANC_JARVIS=http://172.31.250.1:8799/mcp bash "$KIT/relier.sh" jarvis 2>&1)
echo "  liaison au faux JARVIS (adresse privée http, au banc seulement) : $(printf '%s' "$r" | tail -1 | cut -c1-220)"
printf '%s\n' "$r" > "$OUT/relier.txt"
vu "Nod a listé les outils du faux JARVIS avec le jeton" 'grep -q "\"method\":\"tools/list\",\"auth\":true" "$OUT/jarvis.jsonl"'

echo "== Le pont OCP (avec un faux claude qui note ses arguments)"
FAUX=$(mktemp -d); chmod 755 "$FAUX"
cat > "$FAUX/claude" <<'SH'
#!/bin/sh
[ "$1" = --version ] && { echo "2.1.332 (Claude Code)"; exit 0; }
printf '%s\n' "$*" >> /tmp/banc-nod-claude-args.txt
exit 1
SH
chmod 755 "$FAUX/claude"; rm -f /tmp/banc-nod-claude-args.txt
ADM=$(cat /etc/nod/ocp-admin)
( cd /var/lib/nod-ocp && runuser -u nod-ocp -- env -i HOME=/var/lib/nod-ocp PATH="$(dirname "$(command -v node)"):/usr/bin:/bin" CLAUDE_BIN="$FAUX/claude" \
  CLAUDE_BIND=172.31.250.1 CLAUDE_PROXY_PORT=3457 CLAUDE_AUTH_MODE=multi OCP_TRUST_LOOPBACK=0 OCP_ADMIN_KEY="$ADM" CLAUDE_NO_CONTEXT=true \
  OCP_TOOL_CALLING=1 OCP_CACHE_BREAKPOINT=5m OCP_SKIP_AUTH_TEST=1 OCP_SKIP_CAPABILITY_PROBE=1 CLAUDE_AUTH_CHECK_INTERVAL_MS=3600000 \
  "$(command -v node)" /opt/nod/ocp/server.mjs > "$OUT/ocp.log" 2>&1 ) & PIDS+=($!)
for i in $(seq 30); do curl -s -o /dev/null http://172.31.250.1:3457/health && break; sleep 1; done
vu "OCP démarre en mode multi sur le pont (172.31.250.1:3457)" 'curl -s -o /dev/null -w "%{http_code}" http://172.31.250.1:3457/health | grep -q 200'
# (certain, code d'OCP 3.44.0) en mode multi, une requête SANS clé passe comme « anonyme » : c'est la table nft
# du kit qui ferme le pont à tout ce qui n'arrive pas par br-nod-ocp. On la pose ici sur le port du banc.
sed -e "s|@IP@|172.31.250.1|g" -e "s|@PORT@|3457|g" "$KIT/nod-ocp.nft" > "$OUT/nod-ocp.nft"
nft delete table inet nod_ocp 2>/dev/null; nft -f "$OUT/nod-ocp.nft"
c=$(curl -s -m 4 -o /dev/null -w '%{http_code}' http://172.31.250.1:3457/health)
vu "depuis la machine elle-même (autres utilisateurs), le pont est fermé (code $c)" '[ "$c" = 000 ]'
RESEAU=$(sed -n 's/^COMPOSE_PROJECT_NAME=//p' "$SH/.env")_ocp
# même image à la même empreinte ; prise sur le miroir quand Docker Hub refuse (429 à la session : sortie vide, faux échec, 19/12/2026)
SONDE=node:24.21.0-bookworm-slim@sha256:d6aa754f16b3197301076f047b5def2f02ea1dbbc2ca920407d46d7ec7f87b20
docker image inspect "$SONDE" >/dev/null 2>&1 || docker pull -q "$SONDE" >/dev/null 2>&1 || SONDE=mirror.gcr.io/library/node@${SONDE#*@}
c=$(docker run --rm --network "$RESEAU" "$SONDE" \
  node -e 'fetch("http://172.31.250.1:3457/health").then(r=>console.log(r.status)).catch(()=>console.log(0))' 2>/dev/null)
vu "depuis le réseau de Nod (br-nod-ocp), le pont répond (code $c)" '[ "$c" = 200 ]'
nft delete table inet nod_ocp
c=$(curl -s -o /dev/null -w '%{http_code}' -H 'content-type: application/json' -d '{"model":"claude-sonnet-5-5","messages":[{"role":"user","content":"x"}]}' http://172.31.250.1:3457/v1/chat/completions)
vu "constat : sans la table, OCP sert une requête sans clé (code $c ; le faux claude échoue exprès)" '[ "$c" != 401 ] && [ "$c" != 403 ]'
echo "  avec la clé de Nod : code $c (le faux claude échoue exprès)"
vu "OCP lance claude sans aucun outil de la machine (--tools \"\")" 'grep -q -- "--tools  \|--tools $" /tmp/banc-nod-claude-args.txt || grep -q -- "--tools \"\"" /tmp/banc-nod-claude-args.txt'
sed -n '1p' /tmp/banc-nod-claude-args.txt 2>/dev/null | cut -c1-300 | sed 's/^/  arguments : /'
grep -i -m3 "tools\|auth mode" "$OUT/ocp.log" | sed 's/^/  ocp : /' | cut -c1-200

echo "== Routines (en réel depuis le 2/12)"
# une routine d'un ancien titre (« … (en double) ») doit partir au passage de routines.sh
printf '{"title":"JARVIS : Prix suivis (en double)","prompt":"ancienne","kind":"recurring","cron":"40 9 * * 0","timeZone":"Europe/Paris"}' > "$OUT/ancienne.json"
curl -s -o /dev/null -H "authorization: Bearer $TOK" -H 'content-type: application/json' --data-binary "@$OUT/ancienne.json" http://localhost:4310/api/schedules
NOD_BANC=1 NOD_BANC_SH="$SH" bash "$KIT/routines.sh" > "$OUT/routines1.txt" 2>&1; c1=$?
sed 's/^/  /' "$OUT/routines1.txt"
vu "les routines de routines.conf posées (quatre : Prix, Sorties, Veille IA, Jeux)" '[ $c1 = 0 ] && [ "$(grep -c "^Posée" "$OUT/routines1.txt")" = 4 ]'
NOD_BANC=1 NOD_BANC_SH="$SH" bash "$KIT/routines.sh" > /dev/null 2>&1
NOD_BANC=1 NOD_BANC_SH="$SH" bash "$KIT/routines.sh" --liste > "$OUT/liste.txt" 2>&1
sed 's/^/  /' "$OUT/liste.txt"
vu "relancé : toujours quatre, pas de doublon" '[ "$(grep -c $'"'"'\tJARVIS : '"'"' "$OUT/liste.txt")" = 4 ]'
vu "l'ancienne routine « (en double) » est partie" '! grep -q "(en double)" "$OUT/liste.txt"'
vu "horaires de routines.conf, prochain passage calculé" 'grep -q "0 9 \* \* 0" "$OUT/liste.txt" && grep -q "0 19 \* \* 4" "$OUT/liste.txt" && grep -q "10 9 1,4,7,10,13,16,19,22,25,28 \* \*" "$OUT/liste.txt" && grep -q "20 18 \* \* \*" "$OUT/liste.txt" && ! grep -qP "\t$" "$OUT/liste.txt"'
NOD_BANC=1 NOD_BANC_SH="$SH" bash "$KIT/routines.sh" --retirer > /dev/null 2>&1
n=$(NOD_BANC=1 NOD_BANC_SH="$SH" bash "$KIT/routines.sh" --liste | grep -c $'\tJARVIS : ')
vu "--retirer les enlève toutes" '[ "$n" = 0 ]'
echo "  (journaux du banc : $OUT)"
fin
