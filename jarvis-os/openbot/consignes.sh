#!/bin/bash
# JARVIS OS — les consignes des agents d'OpenBot, mises à jour sans rien coller (0.171.0 ; sa décision du 7/12/2026 : « Automatique »).
# La consigne d'un agent d'OpenBot est le fichier AGENTS.md (ou CLAUDE.md s'il n'y a que lui) à la racine de son espace de travail,
# relu à chaque tour (doc d'OpenBot, docs/architecture/agents.md, `workspace-instructions.ts`). Ce script y écrit, pour chaque agent,
# le texte sous le trait « --- » du fichier de son kit (le même que « Relier un agent » montre), seulement s'il a changé.
#   sudo bash /root/rd/jarvis-os/openbot/consignes.sh chercher     (lecture seule : les espaces de travail trouvés, agent par agent)
#   sudo bash /root/rd/jarvis-os/openbot/consignes.sh installer    (le lien agent → dossier, la copie du script, la minuterie horaire, un passage)
#   sudo jarvis-openbot-consignes etat | appliquer [--essai]       (la copie installée ; la minuterie lance « appliquer » chaque heure)
#   sudo bash /root/rd/jarvis-os/openbot/consignes.sh retirer      (minuterie et copie retirées ; le lien et les copies d'avant restent)
# Garde-fous : root n'écrit RIEN dans le dossier d'un agent (l'écriture se fait sous l'utilisateur openbot, par runuser) ; un dossier qui
# n'est pas un vrai dossier d'openbot sous son dossier personnel, ou un fichier qui est un lien, est refusé ; la version d'avant est gardée
# (root, 600, 5 par agent) ; l'état (noms et heures, jamais le texte) est lisible par JARVIS, qui le montre dans Équipe et notifie.
# Le texte vient de /opt/rd (mis à jour par « Mettre à jour » de JARVIS) : ce n'est qu'une donnée, jamais exécutée.
set -euo pipefail
R=${OBC_RACINE:-}                                     # préfixe du banc (vide sur le serveur)
SIMU=${OBC_SIMULER:-}                                 # banc : ni runuser, ni systemctl, l'utilisateur courant tient lieu d'openbot
U=openbot; OBH=${OBC_HOME:-/var/lib/openbot}
KIT=${OBC_KIT:-/opt/rd/jarvis-os/openbot}
ETC=$R/etc/jarvis-openbot; CONF=$ETC/consignes.conf; VAR=$R/var/lib/jarvis-openbot-consignes
BIN=$R/usr/local/sbin/jarvis-openbot-consignes; UNIT=$R/etc/systemd/system/jarvis-openbot-consignes
ICI=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
[ -n "$SIMU" ] || [ "$(id -u)" = 0 ] || { echo "À lancer par root (sudo)." >&2; exit 1; }

coeur() {   # le travail, en Python (lecture des kits, comparaison, écriture sous openbot, état)
  OBC_U=$U OBC_H=$OBH OBC_K=$KIT OBC_C=$CONF OBC_V=$VAR OBC_S=$SIMU python3 - "$@" <<'PY'
import json, os, pwd, re, subprocess, sys, time, unicodedata
U, H, K, CONF, VAR, SIMU = (os.environ[k] for k in ('OBC_U', 'OBC_H', 'OBC_K', 'OBC_C', 'OBC_V', 'OBC_S'))
AGENTS = [('assistant', 'Assistant', 'consigne-courrier.md'), ('recherche', 'Recherche', 'bots/recherche.md'), ('voyage', 'Voyage', 'bots/voyage.md'),
          ('sorties', 'Sorties', 'bots/sorties.md'), ('achats', 'Achats', 'bots/achats.md'), ('atelier', 'Atelier', 'bots/atelier.md'), ('conseiller', 'Conseiller', 'bots/finances.md')]
cmd, essai = sys.argv[1], '--essai' in sys.argv[2:]
bas = lambda t: unicodedata.normalize('NFD', str(t)).encode('ascii', 'ignore').decode().lower().strip()
def consigne(f):
    t = open(os.path.join(K, f), encoding='utf8').read().replace('\r\n', '\n'); i = t.find('\n---\n')
    return t[i + 5:].strip() if i >= 0 else ''
def premiere(t): return next((l.strip() for l in t.splitlines() if l.strip()), '')
uid = os.getuid() if SIMU else pwd.getpwnam(U).pw_uid
home = os.path.realpath(H)
def sur(d):   # un vrai dossier d'openbot, sous son dossier personnel
    try: st = os.lstat(d)
    except OSError: return False
    import stat
    return stat.S_ISDIR(st.st_mode) and st.st_uid == uid and os.path.realpath(d).startswith(home + os.sep)
def cible(d):
    for n in ('AGENTS.md', 'CLAUDE.md'):
        if os.path.lexists(os.path.join(d, n)): return os.path.join(d, n)
    return os.path.join(d, 'AGENTS.md')
def lien():
    m = {}
    try:
        for l in open(CONF, encoding='utf8'):
            if '=' in l and not l.lstrip().startswith('#'): k, v = l.split('=', 1); m[k.strip()] = v.strip()
    except FileNotFoundError: pass
    return m
def candidats():   # les dossiers d'openbot qui ont un fichier de consigne, ou dont le nom est celui d'un agent (4 niveaux au plus)
    out = []
    for racine, ds, fs in os.walk(home):
        p = os.path.relpath(racine, home); niv = 0 if p == '.' else p.count(os.sep) + 1
        ds[:] = [d for d in ds if not d.startswith('.') and d not in ('Shared', 'node_modules') and niv < 4]
        if niv == 0: continue
        f = 'AGENTS.md' if 'AGENTS.md' in fs else 'CLAUDE.md' if 'CLAUDE.md' in fs else ''
        txt = ''
        if f:
            try: txt = premiere(open(os.path.join(racine, f), encoding='utf8', errors='replace').read(4000))
            except OSError: txt = ''
        out.append((racine, f, txt))
    return out
def trouver():   # par la première ligne de sa consigne déjà collée, sinon par le nom du dossier ; un seul dossier par agent
    cs, m = candidats(), {}
    for id_, nom, f in AGENTS:
        c = consigne(f); p = premiere(c)
        par_texte = [d for d, fi, t in cs if fi and p and t == p]
        par_nom = [d for d, fi, t in cs if bas(os.path.basename(d)) == bas(nom)]
        l = par_texte if len(par_texte) == 1 else par_nom if len(par_nom) == 1 else []
        if l: m[id_] = l[0]
    return m, cs
def etat_lu():
    try: return json.load(open(os.path.join(VAR, 'etat.json'), encoding='utf8'))
    except Exception: return {'v': 1, 'agents': [], 'ecrits': []}
def ecrire_etat(e):
    os.makedirs(VAR, exist_ok=True); os.chmod(VAR, 0o755); f = os.path.join(VAR, 'etat.json'); tmp = f + '.tmp'
    with open(tmp, 'w', encoding='utf8') as o: json.dump(e, o, ensure_ascii=False)
    os.chmod(tmp, 0o644); os.replace(tmp, f)
def garder(id_, ancien):
    a = os.path.join(VAR, 'avant'); os.makedirs(a, mode=0o700, exist_ok=True); os.chmod(a, 0o700)
    f = os.path.join(a, id_ + '-' + time.strftime('%Y%m%d-%H%M%S') + '.md')
    with open(f, 'w', encoding='utf8') as o: o.write(ancien)
    os.chmod(f, 0o600)
    vieux = sorted(x for x in os.listdir(a) if x.startswith(id_ + '-'))
    for x in vieux[:-5]: os.unlink(os.path.join(a, x))
def ecrire_sous_openbot(f, texte):
    prog = 'umask 077; cat > "$1.jarvis-tmp" && mv -f "$1.jarvis-tmp" "$1"'
    args = (['sh', '-c', prog, 'sh', f] if SIMU else ['runuser', '-u', U, '--', 'sh', '-c', prog, 'sh', f])
    subprocess.run(args, input=texte.encode('utf8'), check=True)

if cmd == 'chercher':
    m, cs = trouver()
    for d, f, t in cs: print('dossier : ' + d + (' (' + f + ' : « ' + t[:70] + ' »)' if f else ''))
    for id_, nom, _ in AGENTS: print(nom + ' → ' + (m.get(id_) or 'introuvable'))
    sys.exit(0)
def ecrire_lien(m):
    os.makedirs(os.path.dirname(CONF), mode=0o700, exist_ok=True)
    with open(CONF + '.tmp', 'w', encoding='utf8') as o:
        o.write('# agent=dossier de son espace de travail (écrit par consignes.sh ; à corriger à la main au besoin)\n')
        for id_, nom, _ in AGENTS: o.write(id_ + '=' + m.get(id_, '') + '\n')
    os.chmod(CONF + '.tmp', 0o600); os.replace(CONF + '.tmp', CONF)
if cmd == 'lier':   # écrit le lien trouvé (sans écraser un lien existant) ; rend 2 si un agent reste introuvable
    m0, (m, _) = lien(), trouver(); m = {**m, **{k: v for k, v in m0.items() if v}}
    ecrire_lien(m)
    manque = [nom for id_, nom, _ in AGENTS if not m.get(id_)]
    for id_, nom, _ in AGENTS: print(nom + ' → ' + (m.get(id_) or 'introuvable'))
    sys.exit(2 if manque else 0)
if cmd in ('appliquer', 'etat'):
    m, e, t, ecrits, lignes = lien(), etat_lu(), int(time.time()), [], []
    # un agent créé après l'installation : son dossier est cherché à chaque passage, et noté dès qu'il est trouvé (jamais un lien changé)
    if cmd == 'appliquer' and not essai and os.path.exists(CONF) and any(not m.get(i) for i, _, _ in AGENTS):
        tm, _ = trouver(); neufs = {k: v for k, v in tm.items() if not m.get(k) and v not in m.values()}
        if neufs: m.update(neufs); ecrire_lien(m)
    avant = {a.get('id'): a for a in e.get('agents', [])}
    for id_, nom, f in AGENTS:
        d, x = m.get(id_, ''), {'id': id_, 'nom': nom, 'quand': (avant.get(id_) or {}).get('quand', 0)}
        try: c = consigne(f)
        except OSError: c = ''
        if not c: x['etat'] = 'sans-kit'
        elif not d: x['etat'] = 'introuvable'
        elif not sur(d): x['etat'] = 'refuse'
        else:
            fi = cible(d)
            if os.path.islink(fi) or (os.path.lexists(fi) and not os.path.isfile(fi)): x['etat'] = 'refuse'
            else:
                ancien = open(fi, encoding='utf8', errors='replace').read() if os.path.exists(fi) else ''
                if ancien.strip() == c: x['etat'] = 'a-jour'
                elif cmd == 'etat' or essai: x['etat'] = 'a-changer'
                else:
                    if ancien.strip(): garder(id_, ancien)
                    ecrire_sous_openbot(fi, c + '\n'); x['etat'] = 'ecrit'; x['quand'] = t; ecrits.append(nom)
        lignes.append(x); print(nom + ' : ' + x['etat'])
    if cmd == 'appliquer' and not essai:
        e = {'v': 1, 'maj': t, 'agents': lignes, 'ecrits': ([{'quand': t, 'noms': ecrits}] if ecrits else []) + e.get('ecrits', [])[:9]}
        ecrire_etat(e)
    sys.exit(1 if any(x['etat'] == 'refuse' for x in lignes) else 0)
sys.exit('commande inconnue')
PY
}

case "${1:-}" in
  chercher) coeur chercher ;;
  etat) coeur etat ;;
  appliquer) coeur appliquer "${2:-}" ;;
  installer)
    case "$ICI" in /opt/rd/*) echo "Lance le kit depuis /root/rd, jamais depuis /opt/rd." >&2; exit 1 ;; esac
    [ -d "$KIT/bots" ] || { echo "Kit introuvable dans $KIT : « Mettre à jour » dans JARVIS d'abord." >&2; exit 1; }
    set +e; coeur lier; c=$?; set -e
    if [ "$c" = 2 ]; then echo "Un agent au moins est introuvable : rien installé. Corrige $CONF (agent=dossier), puis relance « installer »." >&2; exit 2; fi
    [ "$c" = 0 ] || exit "$c"
    install -d -m 755 "$(dirname "$BIN")"; install -m 755 "$ICI/consignes.sh" "$BIN"
    install -d -m 755 "$(dirname "$UNIT")"
    printf '[Unit]\nDescription=JARVIS : consignes des agents d’OpenBot (0.171.0)\n\n[Service]\nType=oneshot\nExecStart=/usr/local/sbin/jarvis-openbot-consignes appliquer\n' > "$UNIT.service"
    printf '[Unit]\nDescription=JARVIS : consignes des agents d’OpenBot, chaque heure\n\n[Timer]\nOnCalendar=*-*-* *:07:00\nPersistent=true\n\n[Install]\nWantedBy=timers.target\n' > "$UNIT.timer"
    chmod 644 "$UNIT.service" "$UNIT.timer"
    if [ -z "$SIMU" ]; then systemctl daemon-reload; systemctl enable --now jarvis-openbot-consignes.timer > /dev/null; fi
    if [ -n "$SIMU" ]; then coeur appliquer; else "$BIN" appliquer; fi
    echo "Installé : la minuterie réécrit chaque heure les consignes qui ont changé dans le kit." ;;
  retirer)
    if [ -z "$SIMU" ]; then systemctl disable --now jarvis-openbot-consignes.timer > /dev/null 2>&1 || true; fi
    rm -f "$UNIT.service" "$UNIT.timer" "$BIN"; [ -n "$SIMU" ] || systemctl daemon-reload
    echo "Retiré (le lien $CONF et les copies d'avant restent)." ;;
  *) echo "Usage : $0 chercher | installer | etat | appliquer [--essai] | retirer" >&2; exit 1 ;;
esac
