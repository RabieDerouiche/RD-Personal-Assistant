#!/usr/bin/env bash
# JARVIS OS — la mémoire (Hindsight, version allégée), À L'ESSAI (son choix du 30/11/2026 : « Hindsight sur le serveur actuel », « avec IA,
# par mon abonnement »). À lancer par root DEPUIS /root/rd (jamais /opt/rd) :
#   bash jarvis-os/memoire/install.sh installer   installe le service SANS IA (recherche par le sens, reclassement, seuil), le contrôle, le mesure
#   bash jarvis-os/memoire/install.sh etat        dit où il en est (jamais de contenu, jamais la clé)
#   bash jarvis-os/memoire/install.sh controle    refait le contrôle (un souvenir inventé retenu, retrouvé, une question hors sujet sous le seuil, puis effacé)
#   bash jarvis-os/memoire/install.sh ia          passe l'extraction à Claude par l'abonnement (après « claude auth login » fait par LUI
#                                                 sous l'utilisateur memoire) ; revient seul à « sans IA » si l'essai échoue
#   bash jarvis-os/memoire/install.sh sans-ia     revient à « sans IA »
#   bash jarvis-os/memoire/install.sh profil      crée ou rafraîchit le modèle mental « Profil » (ses goûts, décisions, règles de travail)
#   bash jarvis-os/memoire/install.sh profil-retirer   retire le modèle mental « Profil » (retour arrière)
#   bash jarvis-os/memoire/install.sh mesurer     lecture seule : mémoire vive, documents, extractions par jour (7 j), temps de six rappels ; des chiffres, jamais un contenu
#   bash jarvis-os/memoire/install.sh relire-coffre [max]   relit par l'IA les 47 notes de l'ancien coffre (versées avant l'IA, restées en un bloc) :
#                                                 une à la fois, s'arrête au premier échec, reprend où elle s'était arrêtée (8/12/2026)
#   bash jarvis-os/memoire/install.sh retirer     retire le service, le programme et les réglages ; garde les souvenirs (--tout : les efface aussi)
# Ce que c'est : un service à part (utilisateur « memoire »), sur 127.0.0.1:8791, derrière une clé tirée au sort ici, jamais affichée.
# Mesuré avant (bac à sable, Python 3.14) : 1,6 Go de mémoire vive avec le vrai reclassement. Il ne s'installe que si le serveur a la
# marge (l'écoute vocale de JARVIS « à la demande », 0.124.0) et se retire seul si, une fois lancé, il ne reste presque rien.
# Banc : bash essais/memoire/install.test.sh (MEMOIRE_RACINE et MEMOIRE_SIMULER : rien de réel n'est touché).
set -euo pipefail
ICI="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
R="${MEMOIRE_RACINE:-}"; SIMU="${MEMOIRE_SIMULER:-}"
UTIL=memoire; PORT="${MEMOIRE_PORT:-8791}";   # le port ne change qu'au banc (l'unité écoute sur 8791)
 BASE="$R/opt/memoire"; DONNEES="$R/var/lib/memoire"; CONF="$R/etc/memoire"; UNITE="$R/etc/systemd/system/memoire.service"
MARGE_MIN="${MEMOIRE_MARGE_MIN:-2200}"   # Mo disponibles exigés AVANT d'installer (l'écoute déchargée : environ 2 600)
RESTE_MIN="${MEMOIRE_RESTE_MIN:-300}"
FILS="${MEMOIRE_FILS:-4}"                  # 2/12/2026, VPS-2 : 4 cœurs (2 sur le VPS-1)    # Mo qui doivent rester APRÈS le démarrage, sinon le service est arrêté et retiré
MODELE="${MEMOIRE_MODELE:-claude-sonnet-5-5}"   # son choix du 30/11/2026, après comparaison avec Haiku (docs/memoire.md)
EFFORT="${MEMOIRE_EFFORT:-medium}"              # effort de réflexion : low, medium, high, xhigh, max (sa question du 30/11 : « quel effort tu mets ? »)
dire() { printf '[memoire] %s\n' "$*"; }
echec() { printf '[memoire] REFUS : %s\n' "$*" >&2; exit 1; }
faire() { if [ -n "$SIMU" ]; then printf 'SIMULÉ : %s\n' "$*"; else "$@"; fi; }
dispo() { if [ -n "${MEMOIRE_DISPO:-}" ]; then echo "$MEMOIRE_DISPO"; else awk '/^MemAvailable:/ {print int($2/1024)}' /proc/meminfo; fi; }
url() { echo "http://127.0.0.1:$PORT$1"; }
cle() { cat "$CONF/cle"; }
appel() { # appel <méthode> <chemin> [corps] : avec la clé, jamais affichée ; rend le code HTTP sur la dernière ligne
  local m="$1" c="$2" corps="${3:-}"
  if [ -n "$corps" ]; then curl -sS -m 60 -X "$m" -H "Authorization: Bearer $(cle)" -H 'Content-Type: application/json' -d "$corps" -w '\n%{http_code}' "$(url "$c")"
  else curl -sS -m 60 -X "$m" -H "Authorization: Bearer $(cle)" -w '\n%{http_code}' "$(url "$c")"; fi; }
garde_fous() {
  [ -n "$SIMU" ] || [ "$(id -u)" = 0 ] || echec "à lancer par root."
  case "${MEMOIRE_ICI:-$ICI}" in /opt/rd/*) echec "les kits se lancent depuis /root/rd, jamais depuis /opt/rd." ;; esac
}
ecrire_env() { # $1 : fournisseur d'IA (none ou claude-code)
  local f="$CONF/env" tmp; tmp="$(mktemp "$CONF/.env.XXXXXX")"
  { echo "# posé par jarvis-os/memoire/install.sh : ne pas modifier à la main (relancer le script)"
    echo "HINDSIGHT_API_HOST=127.0.0.1"; echo "HINDSIGHT_API_PORT=$PORT"
    echo "HINDSIGHT_API_LLM_PROVIDER=$1"
    if [ "$1" = claude-code ]; then echo "HINDSIGHT_API_LLM_MODEL=$MODELE"; echo "HINDSIGHT_API_LLM_REASONING_EFFORT=$EFFORT"; fi
    echo "HINDSIGHT_API_LLM_MAX_CONCURRENT=1"            # un seul appel à l'IA à la fois : le forfait est partagé
    echo "HINDSIGHT_API_EMBEDDINGS_PROVIDER=onnx"         # multilingual-e5-small, sans PyTorch
    echo "HINDSIGHT_API_RERANKER_PROVIDER=onnx"           # hs-rerank-1 (le vrai reclassement), sans PyTorch
    echo "HINDSIGHT_API_RERANKER_ONNX_THREADS=$FILS"
    echo "HINDSIGHT_API_RERANKER_ONNX_MAX_TOKENS=128"     # 1/12/2026 : reclasser 48 notes entières prenait 7,5 s sur son serveur (JARVIS abandonne à 4 s) ; 128 jetons par candidat : 1,4 s, mêmes résultats
    echo "HINDSIGHT_API_RERANKER_MAX_CANDIDATES=60"       # plafond large pour quand la banque grossira (un plafond serré perd la bonne note)
    echo "HINDSIGHT_API_ENABLE_OBSERVATIONS=false"        # pas de synthèse en tâche de fond : l'IA ne travaille que sur demande
    echo "HINDSIGHT_API_ENABLE_AUTO_CONSOLIDATION=false"
    echo "HINDSIGHT_API_MCP_ENABLED=false"                # une seule porte : JARVIS
    echo "HINDSIGHT_API_TENANT_EXTENSION=hindsight_api.extensions.builtin.tenant:ApiKeyTenantExtension"
    echo "HINDSIGHT_API_TENANT_API_KEY=$(cle)"
    echo "MALLOC_ARENA_MAX=2"; echo "OMP_NUM_THREADS=$FILS"
  } > "$tmp"
  chmod 640 "$tmp"; faire chown "root:$UTIL" "$tmp"; mv "$tmp" "$f"
}
attendre_sante() { # jusqu'à $1 secondes
  local n=0; while [ "$n" -lt "$1" ]; do
    if [ -n "$SIMU" ]; then return 0; fi
    if curl -fsS -m 3 "$(url /health)" >/dev/null 2>&1; then return 0; fi
    sleep 5; n=$((n + 5)); done; return 1; }
controle() { # un souvenir inventé : retenu, retrouvé avec un score de reclassement net, une question hors sujet sous le seuil, puis tout effacé
  [ -n "$SIMU" ] && { dire "contrôle simulé."; return 0; }
  local b="essai-installation" r code score hors
  code="$(curl -s -o /dev/null -m 10 -w '%{http_code}' "$(url "/v1/default/banks/$b/memories/list")")"
  [ "$code" = 401 ] || { dire "CONTRÔLE : sans la clé, le service a répondu $code (401 attendu)."; return 1; }
  r="$(appel POST "/v1/default/banks/$b/memories" '{"async":false,"items":[{"content":"Essai : le lave-vaisselle inventé de la cuisine se lance la nuit, après 22 heures.","document_id":"essai-1"},{"content":"Essai : le vélo inventé est rangé dans la cave, côté gauche.","document_id":"essai-2"}]}')"
  [ "$(printf '%s' "$r" | tail -n1)" = 200 ] || { dire "CONTRÔLE : retenir a répondu $(printf '%s' "$r" | tail -n1)."; return 1; }
  sleep 2
  score="$(appel POST "/v1/default/banks/$b/memories/recall" '{"query":"Quand tourne le lave-vaisselle ?","budget":"low","max_tokens":300}' | sed '$d' | python3 -c 'import json,sys; r=json.load(sys.stdin).get("results") or [{}]; s=(r[0].get("scores") or {}); print(r[0].get("document_id",""), s.get("reranker") if s.get("reranker") is not None else -1)')"
  hors="$(appel POST "/v1/default/banks/$b/memories/recall" '{"query":"Quelle est la capitale du Pérou ?","budget":"low","max_tokens":300}' | sed '$d' | python3 -c 'import json,sys; r=json.load(sys.stdin).get("results") or [{}]; s=(r[0].get("scores") or {}); print(s.get("reranker") if s.get("reranker") is not None else -1)')"
  appel DELETE "/v1/default/banks/$b" >/dev/null 2>&1 || true
  dire "contrôle : la bonne note retrouvée = « $score » (document attendu : essai-1, score de reclassement) ; question hors sujet = $hors."
  python3 - "$score" "$hors" <<'PY' || return 1
import sys
doc, s = sys.argv[1].split()[0], float(sys.argv[1].split()[1]); h = float(sys.argv[2])
ok = doc == "essai-1" and s >= 0.1 and h < 0.1 and s > h * 3
print("[memoire] contrôle : " + ("CONFORME (seuil 0,1 : pertinent au-dessus, hors sujet en dessous)" if ok else "NON CONFORME"))
sys.exit(0 if ok else 1)
PY
}
mesure() { [ -n "$SIMU" ] && { echo "0 $(dispo)"; return; }; echo "$(( $(systemctl show memoire -p MemoryCurrent --value 2>/dev/null || echo 0) / 1048576 )) $(dispo)"; }

installer() {
  garde_fous
  local d; d="$(dispo)"
  [ "$d" -ge "$MARGE_MIN" ] || echec "il n'y a que $d Mo disponibles ($MARGE_MIN exigés). Dans JARVIS : Réglages, « Mémoire de l'écoute », « À la demande », puis attendre le délai sans parler. Rien n'a été installé."
  [ -n "$SIMU" ] || [ "$(df -Pm / | awk 'NR==2 {print $4}')" -ge 4000 ] || echec "moins de 4 Go libres sur le disque. Rien n'a été installé."
  [ -n "$SIMU" ] || python3 -c 'import sys; sys.exit(0 if sys.version_info >= (3, 11) else 1)' || echec "Python 3.11 au moins. Rien n'a été installé."
  [ -n "$SIMU" ] || [ "$(uname -m)" = x86_64 ] || echec "la liste des paquets est figée pour x86_64. Rien n'a été installé."
  dire "marge avant : $d Mo disponibles."
  if ! python3 -c 'import venv, ensurepip' 2>/dev/null; then faire env NEEDRESTART_SUSPEND=1 DEBIAN_FRONTEND=noninteractive apt-get install -y python3-venv; fi   # sans needrestart : le 1/12/2026, il a relancé le relais du portail d'Hermes au passage
  id "$UTIL" >/dev/null 2>&1 || faire useradd --system --home-dir /var/lib/memoire --create-home --shell /usr/sbin/nologin "$UTIL"
  mkdir -p "$BASE" "$DONNEES" "$CONF"; chmod 755 "$BASE" "$CONF"; chmod 700 "$DONNEES"; faire chown "$UTIL:$UTIL" "$DONNEES"
  if [ ! -x "$BASE/venv/bin/hindsight-api" ]; then
    faire python3 -m venv "$BASE/venv"
    faire "$BASE/venv/bin/python" -m pip install --quiet --require-hashes --only-binary=:all: -r "$ICI/exigences.txt"
  fi
  if [ ! -s "$CONF/cle" ]; then (umask 077; head -c 32 /dev/urandom | od -An -tx1 | tr -d ' \n' > "$CONF/cle"); fi
  chmod 640 "$CONF/cle"; if getent group jarvis >/dev/null 2>&1 || [ -n "$SIMU" ]; then faire chown root:jarvis "$CONF/cle"; fi   # JARVIS lit la clé, personne d'autre
  ecrire_env none
  mkdir -p "$(dirname "$UNITE")"; install -m 644 "$ICI/memoire.service" "$UNITE"
  faire systemctl daemon-reload; faire systemctl enable --now memoire.service
  dire "premier démarrage : les deux modèles se téléchargent (quelques centaines de Mo), puis la base s'initialise…"
  attendre_sante 420 || { dire "le service ne répond pas après 7 minutes : retiré."; [ -n "$SIMU" ] || journalctl -u memoire -n 15 --no-pager 2>/dev/null | sed 's/Bearer [A-Za-z0-9]*/Bearer …/g' || true; retirer; exit 1; }
  controle || { dire "contrôle non conforme : service retiré."; retirer; exit 1; }
  local m; m="$(mesure)"; dire "mémoire du service : ${m% *} Mo ; disponibles après : ${m#* } Mo (avant : $d)."
  if [ "${m#* }" -lt "$RESTE_MIN" ]; then dire "il reste moins de $RESTE_MIN Mo : service retiré (les souvenirs d'essai aussi)."; retirer --tout; exit 1; fi
  dire "installé, SANS IA : recherche par le sens, reclassement, seuil. L'IA : après sa connexion (« ia »)."
}
etat() {
  if [ ! -f "$UNITE" ]; then dire "pas installé."; return 0; fi
  local m; m="$(mesure)"
  dire "service : $( [ -n "$SIMU" ] && echo simulé || systemctl is-active memoire 2>/dev/null || true) ; mémoire ${m% *} Mo ; disponibles ${m#* } Mo."
  dire "IA : $(sed -n 's/^HINDSIGHT_API_LLM_PROVIDER=//p' "$CONF/env" 2>/dev/null || echo inconnu)$(sed -n 's/^HINDSIGHT_API_LLM_MODEL=/ (/p' "$CONF/env" 2>/dev/null | sed 's/$/)/')$(sed -n 's/^HINDSIGHT_API_LLM_REASONING_EFFORT=/ effort /p' "$CONF/env" 2>/dev/null)."
  [ -n "$SIMU" ] || dire "santé : $(curl -s -o /dev/null -m 5 -w '%{http_code}' "$(url /health)" || true)."
  if [ -z "$SIMU" ] && [ -r "$CONF/cle" ]; then
    local pr code
    pr="$(appel GET "/v1/default/banks/proprio/mental-models/profil" 2>/dev/null || true)"
    code="$(printf '%s' "$pr" | tail -n1)"
    if [ "$code" = 200 ]; then
      dire "modèle mental « Profil » : présent ($(printf '%s' "$pr" | sed '$d' | python3 -c 'import json,sys; d=json.load(sys.stdin); print("mis à jour " + str(d.get("last_refreshed_at") or "inconnue") + ", " + str(len(d.get("content") or "")) + " car.")' 2>/dev/null || echo ok))."
    else
      dire "modèle mental « Profil » : absent (code $code)."
    fi
  fi
}
profil() { # crée ou rafraîchit le modèle mental « Profil » (banque proprio, sans rafraîchissement automatique ni cron)
  garde_fous; [ -f "$UNITE" ] || echec "le service n'est pas installé."
  local corps='{"id":"profil","name":"Profil","source_query":"Résume en français, de façon claire, concise et structurée, le profil du propriétaire : (1) ses goûts (interface, voyages, quotidien), (2) ses grandes décisions et leçons retenues, (3) ses règles de travail avec ses assistants (Claude et Gemini). Ne cite aucune donnée bancaire, aucun montant ni aucun secret.","max_tokens":2048,"trigger":{"mode":"full","refresh_after_consolidation":false,"refresh_cron":null,"budget":"mid"}}'
  if [ -n "$SIMU" ]; then dire "modèle mental « Profil » (simulé) : créé ou rafraîchi (id profil, sans rafraîchissement automatique)."; return 0; fi
  local prov; prov="$(sed -n 's/^HINDSIGHT_API_LLM_PROVIDER=//p' "$CONF/env" 2>/dev/null || echo none)"
  [ "$prov" != "none" ] || echec "l'IA de la mémoire est coupée (provider=none) : lance d'abord « ia »."
  local r code op st n=0
  code="$(appel GET "/v1/default/banks/proprio/mental-models/profil" | tail -n1)"
  if [ "$code" = 200 ]; then
    dire "modèle mental « Profil » déjà présent : rafraîchissement complet en cours…"
    r="$(appel POST "/v1/default/banks/proprio/mental-models/profil/refresh" '{"mode":"full"}')"
  else
    dire "création du modèle mental « Profil » (banque proprio, sans tâche de fond ni cron)…"
    r="$(appel POST "/v1/default/banks/proprio/mental-models" "$corps")"
  fi
  code="$(printf '%s' "$r" | tail -n1)"
  [ "$code" = 200 ] || [ "$code" = 201 ] || [ "$code" = 202 ] || echec "la demande a répondu $code."
  op="$(printf '%s' "$r" | sed '$d' | python3 -c 'import json,sys; print(json.load(sys.stdin).get("operation_id",""))' 2>/dev/null || true)"
  [ -n "$op" ] || echec "aucun identifiant d'opération reçu."
  while [ "$n" -lt 240 ]; do
    st="$(appel GET "/v1/default/banks/proprio/operations/$op" | sed '$d' | python3 -c 'import json,sys; print(json.load(sys.stdin).get("status",""))' 2>/dev/null || true)"
    case "$st" in
      completed) break ;;
      failed|cancelled) echec "la génération du modèle mental « Profil » a échoué (statut : $st)." ;;
    esac
    sleep 5; n=$((n + 5))
  done
  [ "$st" = completed ] || echec "la génération du modèle mental « Profil » n'est pas terminée après 4 minutes (statut : ${st:-inconnu})."
  r="$(appel GET "/v1/default/banks/proprio/mental-models/profil")"
  code="$(printf '%s' "$r" | tail -n1)"
  [ "$code" = 200 ] || echec "lecture du modèle mental « Profil » : code $code."
  dire "modèle mental « Profil » prêt : $(printf '%s' "$r" | sed '$d' | python3 -c 'import json,sys; d=json.load(sys.stdin); c=d.get("content") or ""; assert len(c.strip())>20; print(str(len(c)) + " caractères, mis à jour " + str(d.get("last_refreshed_at") or ""))')"
}
profil_retirer() {
  garde_fous; [ -f "$UNITE" ] || echec "le service n'est pas installé."
  if [ -n "$SIMU" ]; then dire "modèle mental « Profil » retiré (simulé)."; return 0; fi
  local code; code="$(appel DELETE "/v1/default/banks/proprio/mental-models/profil" | tail -n1)"
  if [ "$code" = 200 ] || [ "$code" = 204 ] || [ "$code" = 404 ]; then dire "modèle mental « Profil » retiré (code $code)."
  else echec "retrait du modèle mental « Profil » : code $code."; fi
}
ia() { # l'extraction par Claude, par l'abonnement : sa connexion d'abord (lui, jamais root ni Claude)
  garde_fous; [ -f "$UNITE" ] || echec "le service n'est pas installé."
  local cli; cli="$(ls "$BASE"/venv/lib/python3*/site-packages/claude_agent_sdk/_bundled/claude 2>/dev/null | head -n1 || true)"
  [ -n "$SIMU" ] || [ -x "$cli" ] || echec "le programme Claude fourni avec le service est introuvable."
  if [ -z "$SIMU" ] && ! runuser -u "$UTIL" -- env HOME=/var/lib/memoire "$cli" auth status >/dev/null 2>&1; then
    echec "l'utilisateur memoire n'est pas connecté à Claude. À faire PAR LUI, dans un terminal du serveur : sudo -u memoire env HOME=/var/lib/memoire $cli auth login  (puis relancer « ia »). Rien n'a changé."
  fi
  ecrire_env claude-code; faire systemctl restart memoire.service
  if attendre_sante 300 && controle; then dire "IA active : extraction par Claude ($MODELE, effort $EFFORT), par l'abonnement, un appel à la fois, aucune tâche de fond."
  else dire "avec l'IA, le service ne répond pas ou le contrôle échoue : retour à « sans IA »."; ecrire_env none; faire systemctl restart memoire.service; attendre_sante 300 || true; exit 1; fi
}
sans_ia() { garde_fous; [ -f "$UNITE" ] || echec "le service n'est pas installé."; ecrire_env none; faire systemctl restart memoire.service; attendre_sante 300 || echec "le service ne répond pas."; dire "revenu à « sans IA »."; }
retirer() {
  garde_fous
  faire systemctl disable --now memoire.service 2>/dev/null || true
  rm -f "$UNITE"; faire systemctl daemon-reload
  rm -rf "$BASE" "$CONF"
  if [ "${1:-}" = --tout ]; then rm -rf "$DONNEES"; if id "$UTIL" >/dev/null 2>&1; then faire userdel "$UTIL" || true; fi; dire "retiré, souvenirs effacés."
  else dire "retiré ; les souvenirs sont gardés dans /var/lib/memoire (« retirer --tout » les efface)."; fi
}
# « regler » (2/12/2026, VPS-2) : reprend l'unité et les réglages du kit sans rien réinstaller, en gardant l'IA, son modèle, son effort et la
# clé ; l'unité et les réglages d'avant restent à côté (.avant-regler) ; « regler-retour » les remet.
regler() { garde_fous; [ -f "$UNITE" ] && [ -s "$CONF/cle" ] || echec "le service n'est pas installé."
  local env="$CONF/env" four; four="$(sed -n 's/^HINDSIGHT_API_LLM_PROVIDER=//p' "$env" 2>/dev/null | head -1)"; [ -n "$four" ] || four=none
  if [ "$four" = claude-code ]; then MODELE="$(sed -n 's/^HINDSIGHT_API_LLM_MODEL=//p' "$env" | head -1)"; MODELE="${MODELE:-${MEMOIRE_MODELE:-claude-sonnet-5-5}}"; EFFORT="$(sed -n 's/^HINDSIGHT_API_LLM_REASONING_EFFORT=//p' "$env" | head -1)"; EFFORT="${EFFORT:-${MEMOIRE_EFFORT:-medium}}"; fi
  cp -p "$env" "$env.avant-regler"; cp -p "$UNITE" "$UNITE.avant-regler"
  install -m 644 "$ICI/memoire.service" "$UNITE"; ecrire_env "$four"
  faire systemctl daemon-reload; faire systemctl restart memoire.service
  if attendre_sante 300; then dire "réglé : $(sed -n 's/^MemoryHigh=//p' "$UNITE") au plus, $FILS cœurs, IA : $four."
  else dire "le service ne répond pas : retour aux réglages d'avant."; regler_retour; exit 1; fi; }
regler_retour() { garde_fous; [ -f "$CONF/env.avant-regler" ] && [ -f "$UNITE.avant-regler" ] || echec "aucun réglage d'avant à remettre."
  cp -p "$CONF/env.avant-regler" "$CONF/env"; cp -p "$UNITE.avant-regler" "$UNITE"
  faire systemctl daemon-reload; faire systemctl restart memoire.service; attendre_sante 300 || true; dire "réglages d'avant remis."; }
prop() { local x; x="$(systemctl show memoire -p "$1" --value 2>/dev/null || true)"; case "$x" in ''|*[!0-9]*) echo 0 ;; *) echo "$x" ;; esac; }
mesurer() { garde_fous; [ -f "$UNITE" ] && [ -s "$CONF/cle" ] || echec "le service n'est pas installé."
  if [ -z "$SIMU" ]; then
    dire "service : mémoire $(( $(prop MemoryCurrent) / 1048576 )) Mo, pic $(( $(prop MemoryPeak) / 1048576 )) Mo, échange $(( $(prop MemorySwapCurrent) / 1048576 )) Mo, processeur $(( $(prop CPUUsageNSec) / 1000000000 )) s depuis le démarrage ($(systemctl show memoire -p ActiveEnterTimestamp --value 2>/dev/null || true))."
    dire "serveur : $(dispo) Mo disponibles, échange utilisé $(awk '/^SwapTotal:/{t=$2} /^SwapFree:/{f=$2} END{print int((t-f)/1024)}' /proc/meminfo) Mo."
  fi
  dire "IA : $(sed -n 's/^HINDSIGHT_API_LLM_PROVIDER=//p' "$CONF/env" 2>/dev/null || echo inconnu) ; plafond $(sed -n 's/^MemoryHigh=//p' "$UNITE"), $(sed -n 's/^HINDSIGHT_API_RERANKER_ONNX_THREADS=//p' "$CONF/env" 2>/dev/null) fils."
  python3 -I "$ICI/outils.py" mesurer "$CONF" "$PORT"; }
relire_coffre() { garde_fous; [ -f "$UNITE" ] && [ -s "$CONF/cle" ] || echec "le service n'est pas installé."
  [ "$(sed -n 's/^HINDSIGHT_API_LLM_PROVIDER=//p' "$CONF/env" 2>/dev/null)" = claude-code ] || echec "l'IA de la mémoire est coupée : sans elle, relire ne tirerait aucun fait (lancer d'abord « ia »)."
  case "${1:-}" in ''|[0-9]|[0-9][0-9]|[0-9][0-9][0-9]) ;; *) echec "le nombre maximal de notes doit être un entier." ;; esac
  python3 -I "$ICI/outils.py" relire-coffre "$CONF" "$PORT" ${1:-}; }
case "${1:-installer}" in
  installer) installer ;; etat) etat ;; controle) [ -s "$CONF/cle" ] || echec "le service n'est pas installé."; controle ;; ia) ia ;; sans-ia) sans_ia ;; profil) profil ;; profil-retirer) profil_retirer ;; regler) regler ;; regler-retour) regler_retour ;; mesurer) mesurer ;; relire-coffre) relire_coffre "${2:-}" ;; retirer) retirer "${2:-}" ;;
  *) echo "usage : install.sh [installer|etat|controle|ia|sans-ia|regler|regler-retour|mesurer|relire-coffre [max]|profil|profil-retirer|retirer [--tout]]" >&2; exit 2 ;;
esac
