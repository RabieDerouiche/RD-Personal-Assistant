#!/bin/bash
# JARVIS OS — « L'Assistant confie » (0.174.0, son choix du 7/12/2026) : le relais qui porte à un bot spécialisé d'OpenBot (Recherche,
# Voyage, Sorties, Achats) la demande que l'Assistant a confiée par l'outil jarvis_confier. JARVIS la pose dans sa file
# (/var/lib/jarvis-reveil/confier, un fichier 600 par demande) ; ce relais, lancé par root chaque minute, la lit, la vérifie et l'envoie
# au bot par l'API locale d'OpenBot (POST /v1/agents/:id/messages, doc d'OpenBot docs/automation.md), SOUS L'UTILISATEUR openbot :
# curl lit lui-même l'en-tête du jeton (-H @headers), le jeton ne passe ni par root ni par une ligne de commande. La réponse du bot
# reste dans sa conversation, avec la notification d'OpenBot : elle ne revient pas à l'Assistant.
#   sudo bash /root/rd/jarvis-os/openbot/confier.sh installer      (copie du script, minuterie d'une minute, un passage)
#   sudo jarvis-openbot-confier passer | etat                     (la copie installée ; la minuterie lance « passer »)
#   sudo bash /root/rd/jarvis-os/openbot/confier.sh retirer       (minuterie et copie retirées ; la file et l'état restent)
# Pour chaque bot : « Local scripts » activé dans OpenBot (agent › Réglages › Permissions), sinon la demande est notée « local-scripts ».
# Garde-fous : seuls des fichiers ordinaires de jarvis (pas un lien), 8 Ko au plus, des quatre bots, de moins de 30 minutes ; le texte
# est une donnée, jamais exécuté ; l'état (id, statut, heure ; jamais le texte) est lisible par JARVIS ; root n'écrit rien chez openbot.
set -euo pipefail
R=${OBF_RACINE:-}                                  # préfixe du banc (vide sur le serveur)
SIMU=${OBF_SIMULER:-}                              # banc : ni runuser, ni systemctl ; l'utilisateur courant tient lieu de jarvis et d'openbot
U=openbot; OBH=${OBF_HOME:-/var/lib/openbot}; AUTO=${OBF_AUTO:-$OBH/.config/OpenBot/automation}
FILE=${OBF_FILE:-$R/var/lib/jarvis-reveil/confier}; VAR=$R/var/lib/jarvis-openbot-confier
BIN=$R/usr/local/sbin/jarvis-openbot-confier; UNIT=$R/etc/systemd/system/jarvis-openbot-confier
ICI=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
[ -n "$SIMU" ] || [ "$(id -u)" = 0 ] || { echo "À lancer par root (sudo)." >&2; exit 1; }

coeur() {
  OBF_U=$U OBF_A=$AUTO OBF_F=$FILE OBF_V=$VAR OBF_S=$SIMU python3 - "$@" <<'PY'
import json, os, pwd, re, stat, subprocess, sys, time, unicodedata
U, AUTO, FILE, VAR, SIMU = (os.environ[k] for k in ('OBF_U', 'OBF_A', 'OBF_F', 'OBF_V', 'OBF_S'))
BOTS = {'recherche': 'Recherche', 'voyage': 'Voyage', 'sorties': 'Sorties', 'achats': 'Achats'}
PERIME, MAXO, PAR_PASSAGE, GARDES = 30 * 60, 8192, 10, 100
cmd = sys.argv[1]
bas = lambda t: unicodedata.normalize('NFD', str(t)).encode('ascii', 'ignore').decode().lower().strip()
jarvis_uid = os.getuid() if SIMU else pwd.getpwnam('jarvis').pw_uid
def lire_etat():
    try: return json.load(open(os.path.join(VAR, 'etat.json'), encoding='utf8'))
    except (OSError, ValueError): return {'maj': 0, 'demandes': []}
def ecrire_etat(e):
    os.makedirs(VAR, exist_ok=True); os.chmod(VAR, 0o755); f = os.path.join(VAR, 'etat.json'); tmp = f + '.tmp'
    with open(tmp, 'w', encoding='utf8') as o: json.dump(e, o, ensure_ascii=False)
    os.chmod(tmp, 0o644); os.replace(tmp, f)
def http(methode, chemin, corps=None):
    """curl sous openbot : il lit lui-même l'adresse et l'en-tête du jeton ; le corps passe par l'entrée standard."""
    url_f, hdr_f = os.path.join(AUTO, 'url'), os.path.join(AUTO, 'headers')
    if not (os.path.isfile(url_f) and os.path.isfile(hdr_f)): return 'sans-api', None
    base = open(url_f, encoding='utf8').read().strip()
    if not re.fullmatch(r'http://127\.0\.0\.1:\d{2,5}', base): return 'sans-api', None
    c = ['curl', '-sS', '-m', '20', '-X', methode, '-H', '@' + hdr_f, '-o', '-', '-w', '\n%{http_code}', base + chemin]
    if corps is not None: c[1:1] = ['-H', 'Content-Type: application/json', '--data-binary', '@-']
    if not SIMU: c = ['runuser', '-u', U, '--'] + c
    try: p = subprocess.run(c, input=(json.dumps(corps, ensure_ascii=False) if corps is not None else '').encode(), capture_output=True, timeout=30)
    except (OSError, subprocess.TimeoutExpired): return 'erreur', None
    out = p.stdout.decode('utf8', 'replace'); corps_r, _, code = out.rpartition('\n')
    try: return int(code), corps_r
    except ValueError: return 'erreur', None
def agents():
    code, r = http('GET', '/v1/agents')
    if code != 200: return code, {}
    try: l = json.loads(r)
    except ValueError: return 'erreur', {}
    return 200, {bas(a.get('name')): a.get('id') for a in l if isinstance(a, dict) and isinstance(a.get('id'), str) and re.fullmatch(r'[A-Za-z0-9_-]{1,80}', a['id'])}
def valide(f):
    p = os.path.join(FILE, f)
    try: st = os.lstat(p)
    except OSError: return None, 'refusee'
    if not stat.S_ISREG(st.st_mode) or st.st_uid != jarvis_uid or st.st_size > MAXO: return None, 'refusee'
    try: d = json.load(open(p, encoding='utf8'))
    except (OSError, ValueError): return None, 'refusee'
    if not isinstance(d, dict) or d.get('id') != f[:-5] or d.get('bot') not in BOTS or not isinstance(d.get('texte'), str) \
       or not (10 <= len(d['texte']) <= 3000) or not isinstance(d.get('at'), (int, float)): return None, 'refusee'
    if time.time() * 1000 - d['at'] > PERIME * 1000: return d, 'perimee'
    return d, None

if cmd == 'etat':
    e = lire_etat(); print('Dernier passage : ' + (time.strftime('%d/%m %H:%M', time.localtime(e['maj'] / 1000)) if e.get('maj') else 'aucun'))
    for x in e.get('demandes', [])[:10]: print(x['id'] + ' · ' + x.get('bot', '?') + ' · ' + x['statut'])
    try: n = len([f for f in os.listdir(FILE) if f.endswith('.json')])
    except OSError: n = 0
    print('En file : ' + str(n)); print('API locale d’OpenBot : ' + ('prête' if os.path.isfile(os.path.join(AUTO, 'url')) else 'absente (aucun agent n’a « Local scripts », ou OpenBot ne tourne pas)'))
    sys.exit(0)
if cmd != 'passer': sys.exit('commande inconnue')
try: fichiers = sorted(f for f in os.listdir(FILE) if re.fullmatch(r'[a-z0-9]{10,40}\.json', f))[:PAR_PASSAGE]
except OSError: fichiers = []
if not fichiers: sys.exit(0)
e = lire_etat(); faits = []; carte = None
for f in fichiers:
    d, statut = valide(f); id_ = f[:-5]; bot = (d or {}).get('bot', '')
    if not statut:
        if carte is None: code, carte = agents(); carte = carte if code == 200 else {'__code': code}
        if '__code' in carte: statut = 'local-scripts' if carte['__code'] in ('sans-api', 403) else 'erreur'
        elif bas(BOTS[bot]) not in carte: statut = 'local-scripts'   # un agent sans « Local scripts » n'est pas listé par l'API
        else:
            texte = ('Demande relayée par l’Assistant (JARVIS, n° ' + id_ + ') pour ton propriétaire. Traite-la comme sa demande, dans tes '
                     'droits et selon ta consigne (« Demande relayée ») ; ta réponse lui arrive ici, en notification.\n\n' + d['texte'])
            code, _ = http('POST', '/v1/agents/' + carte[bas(BOTS[bot])] + '/messages', {'text': texte, 'clientMessageId': 'jarvis-' + id_})
            statut = {202: 'envoyee', 200: 'envoyee', 403: 'local-scripts', 404: 'introuvable', 429: 'limite'}.get(code, 'erreur')
            if code == 409: continue   # l'agent ne peut pas la prendre maintenant : elle reste en file, repassée la minute suivante
    try: os.unlink(os.path.join(FILE, f))   # unlink ne suit pas un lien
    except OSError: pass
    faits.append({'id': id_, 'bot': bot, 'statut': statut, 'quand': int(time.time() * 1000)}); print(id_ + ' : ' + statut)
if faits:
    e['demandes'] = (faits[::-1] + [x for x in e.get('demandes', []) if x['id'] not in {y['id'] for y in faits}])[:GARDES]
    e['maj'] = int(time.time() * 1000); ecrire_etat(e)
PY
}

case "${1:-}" in
  passer) coeur passer ;;
  etat) coeur etat ;;
  installer)
    case "$ICI" in /opt/rd/*) echo "Lance le kit depuis /root/rd, jamais depuis /opt/rd." >&2; exit 1 ;; esac
    install -d -m 755 "$(dirname "$BIN")"; install -m 755 "$ICI/confier.sh" "$BIN"
    install -d -m 755 "$(dirname "$UNIT")"
    printf '[Unit]\nDescription=JARVIS : demandes confiées aux bots d’OpenBot (0.174.0)\n\n[Service]\nType=oneshot\nExecStart=/usr/local/sbin/jarvis-openbot-confier passer\n' > "$UNIT.service"
    printf '[Unit]\nDescription=JARVIS : demandes confiées aux bots d’OpenBot, chaque minute\n\n[Timer]\nOnCalendar=*-*-* *:*:00\nAccuracySec=5s\n\n[Install]\nWantedBy=timers.target\n' > "$UNIT.timer"
    chmod 644 "$UNIT.service" "$UNIT.timer"
    if [ -z "$SIMU" ]; then systemctl daemon-reload; systemctl enable --now jarvis-openbot-confier.timer > /dev/null; fi
    coeur etat ;;
  retirer)
    if [ -z "$SIMU" ]; then systemctl disable --now jarvis-openbot-confier.timer > /dev/null 2>&1 || true; fi
    rm -f "$UNIT.service" "$UNIT.timer" "$BIN"; [ -n "$SIMU" ] || systemctl daemon-reload; echo "Relais retiré (la file et l'état restent)." ;;
  *) echo "Usage : $0 installer | passer | etat | retirer" >&2; exit 1 ;;
esac
