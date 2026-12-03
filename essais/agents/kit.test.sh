#!/bin/bash
# Banc du kit du compte « agents » (jarvis-os/agents/) : tout est simulé dans un dossier temporaire (AGENTS_RACINE, AGENTS_SIMULER) :
# ni utilisateur, ni sudo, ni paquet, ni réseau, ni agy. Lancer : bash essais/agents/kit.test.sh
# Le contrôle réel (renommage, connexions gardées, deux copies) se fait sur le serveur : « etat », puis lui dans T3 Code.
set -uo pipefail
ICI=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd); KIT=$ICI/../../jarvis-os/agents; S=$KIT/install.sh; G=$KIT/gemini-google
T=${BANC_T:-$(mktemp -d)}; [ -n "${BANC_T:-}" ] || trap 'rm -rf "$T"' EXIT
ok=0; ko=0
verif() { local nom=$1; shift; if "$@"; then ok=$((ok + 1)); echo "  ✓ $nom"; else ko=$((ko + 1)); echo "  ✗ $nom"; fi; }
lancer() { AGENTS_RACINE="$T/r" AGENTS_SIMULER=1 AGENTS_DISPO="${DISPO:-1400}" AGENTS_JARVIS_URL="${URL-https://exemple.test}" bash "$S" "$@" > "$T/sortie" 2>&1; echo $? > "$T/code"; }
H=$T/r/home/agents; HA=$T/r/home/gemini
REG=$H/.gemini/antigravity-cli/settings.json; MCP=$H/.gemini/config/mcp_config.json; CS=$H/.claude/settings.json
neuf() { rm -rf "$T/r"; mkdir -p "$T/r"; }
neuf

verif "les scripts sont lisibles (syntaxe)" bash -c "bash -n '$S' && bash -n '$G' && bash -n '$KIT/gemini-seance' && bash -n '$KIT/gemini-service' && bash -n '$KIT/gemini-jarvis-cle' && bash -n '$KIT/claude-rappel-jeton' && python3 -m py_compile '$KIT/memoire-rappel.py'"
verif "l'installeur de Google est figé par une empreinte de 64 caractères, et le paquet système ne relance pas les services des autres" bash -c "grep -Eq '^AGY_SHA256=[0-9a-f]{64}( |$)' '$S' && grep -q 'NEEDRESTART_SUSPEND=1 DEBIAN_FRONTEND=noninteractive apt-get install' '$S'"
verif "gemini-seance : sous agents, sans « sudo -i », dans tmux, dans la copie de Gemini, sans la page d'Antigravity" bash -c "grep -q 'exec sudo -u agents -H' '$KIT/gemini-seance' && ! grep -v '^#' '$KIT/gemini-seance' | grep -q 'sudo -i' && grep -q 'rd-gemini' '$KIT/gemini-seance' && grep -q 'tmux new-session -A -s gemini agy$' '$KIT/gemini-seance' && ! grep -q 'remote-control' '$KIT/gemini-seance'"
verif "gemini-google : sous agents, sans « sudo -i »" bash -c "grep -q 'exec sudo -u agents -H' '$G' && ! grep -v '^#' '$G' | grep -q 'sudo -i'"
verif "les règles de Claude sur le serveur : son compte, sa copie, pas « Serveur JARVIS 2 », pas de banc de l'app, sudo et écritures sous accord" bash -c "f='$KIT/claude-serveur.md'; grep -q 'agents' \$f && grep -q '/home/agents/rd-claude' \$f && grep -q 'rd-gemini' \$f && grep -q 'Serveur JARVIS 2' \$f && grep -q 'Pas de banc de l.app ici' \$f && grep -q 'jamais .t3 up.' \$f"

AGENTS_ICI=/opt/rd/jarvis-os/agents lancer installer
verif "lancé depuis /opt/rd : refus, rien n'est écrit" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q '/root/rd' '$T/sortie' && [ ! -e '$T/r/etc' ] && [ ! -e '$H' ]"
DISPO=200 lancer installer
verif "pas assez de mémoire disponible (200 Mo) : refus, rien n'est écrit" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q \"Rien n'a été installé\" '$T/sortie' && [ ! -e '$T/r/etc' ]"
echo "un autre script" > "$T/faux.sh"
AGENTS_INSTALLEUR="$T/faux.sh" lancer installer
verif "l'installeur de Google a changé : arrêt, agy n'est pas installé, le fichier téléchargé est effacé" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'a changé depuis sa relecture' '$T/sortie' && [ ! -e '$H/.local/bin/agy' ] && [ ! -e '$H/.cache/antigravity/installeur.sh' ]"
neuf; mkdir -p "$HA"
lancer installer
verif "l'ancien compte gemini existe encore : installer refuse et renvoie à « renommer »" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'renommer' '$T/sortie' && [ ! -e '$H' ]"

# ---- installation neuve
neuf; lancer installer
verif "installation neuve : terminée" bash -c "[ \$(cat '$T/code') = 0 ] && grep -q '^== Installé' '$T/sortie'"
verif "ce qui serait lancé en root : paquets, utilisateur agents sans mot de passe, visudo avant de poser, linger" bash -c "l='$T/r/lance.log'; grep -q '^env NEEDRESTART_SUSPEND=1 .*apt-get install -y --no-install-recommends tmux git curl' \$l && grep -q '^adduser --disabled-password --gecos  agents$' \$l && grep -q '^visudo -cf .*/etc/sudoers.d/.agents.tmp$' \$l && grep -q '^loginctl enable-linger agents$' \$l"
verif "sudo d'agents : plus de root (sa décision du 1/12 à 22 h 40, avec « full-access ») ; seulement des lectures du système, sans joker ; 440 ; rien pour gemini" bash -c "f='$T/r/etc/sudoers.d/agents'; ! grep -q 'NOPASSWD: *ALL' \$f && ! grep -Eq '(^|[ ,])ALL *$' \$f && grep -q '/usr/bin/systemctl status --no-pager' \$f && grep -q '/usr/sbin/ufw status' \$f && ! grep -v '^#' \$f | grep -Eqw '(bash|sh|su|cat|less|more|vi|vim|nano|tee|cp|mv|rm|chmod|chown|apt-get|install|restart|start|stop|edit|cleanup)' && [ \$(stat -c %a \$f) = 440 ] && [ ! -e '$T/r/etc/sudoers.d/gemini' ] && [ ! -e '$T/r/etc/sudoers.d/.agents.tmp' ]"
verif "sudo d'agents compris aussi par sudo-rs (Ubuntu 26.04 : « unknown setting: requiretty », vu le 1/12 à 23 h) : aucune ligne Defaults, aucun joker, aucune ligne coupée" bash -c "f='$T/r/etc/sudoers.d/agents'; ! grep -v '^#' \$f | grep -q 'Defaults' && ! grep -v '^#' \$f | grep -q '[*]' && ! grep -q '[\\\\]\$' \$f && [ \$(grep -vc '^#' \$f) -ge 10 ]"
verif "journaux lisibles sans sudo : agents dans les groupes adm et systemd-journal" bash -c "grep -q '^usermod -aG adm,systemd-journal agents$' '$T/r/lance.log'"
verif "réglages de Gemini (sa demande du 1/12 : moins d'accords) : lectures courantes permises, sudo/su/doas toujours sous accord, ses secrets interdits, mode auto coupé ; fichier en 600" bash -c "python3 -c \"
import json; c = json.load(open('$REG')); p = c['permissions']
assert c['agentMode'] == '' and 'command(*)' not in p.get('ask', [])
assert all(r in p['ask'] for r in ('command(sudo)', 'command(su)', 'command(doas)'))
assert all(r in p['allow'] for r in ('command(git status)', 'command(git log)', 'command(git diff)', 'command(ls)', 'command(grep)', 'command(free)'))
assert not any(r.startswith('command(sudo') or r in ('command(*)', 'command(bash)', 'command(sh)', 'command(rm)', 'command(curl)', 'command(find)', 'command(sort)', 'command(uniq)', 'command(sed)', 'command(awk)', 'command(tee)', 'command(xargs)') for r in p['allow'])
d = ' '.join(p['deny']); assert all(s in d for s in ('credentials', 'id_ed25519', 'mcp_config', 'oauth_tokens'))
\" && [ \$(stat -c %a '$REG') = 600 ]"
verif "connecteur JARVIS de Gemini : l'adresse donnée suivie de /mcp ; fichier en 600" bash -c "python3 -c \"import json; s = json.load(open('$MCP'))['mcpServers']; assert s == {'jarvis': {'serverUrl': 'https://exemple.test/mcp'}}\" && [ \$(stat -c %a '$MCP') = 600 ]"
verif "règles de Gemini lues partout : sa copie rd-gemini, pas celle de Claude" bash -c "grep -q '/home/agents/rd-gemini/GEMINI.md' '$H/.gemini/GEMINI.md' && grep -q \"rd-claude : n'y touche pas\" '$H/.gemini/GEMINI.md'"
verif "règles de Claude sur le serveur posées dans ~/.claude/CLAUDE.md, identiques à celles du kit" bash -c "cmp -s '$KIT/claude-serveur.md' '$H/.claude/CLAUDE.md'"
verif "Claude : ses propres secrets interdits en lecture (connexions, clé du dépôt, connecteurs de Gemini, T3 Code), même en « full-access »" bash -c "python3 -c \"import json; d = ' '.join(json.load(open('$CS'))['permissions']['deny']); assert all(s in d for s in ('.claude/.credentials.json', '.ssh/', '.gemini/', '.t3/'))\""
verif "Claude : sudo, su et doas toujours soumis à un accord (même pour une lecture) ; fichier en 600" bash -c "python3 -c \"import json; a = json.load(open('$CS'))['permissions']['ask']; assert all(r in a for r in ('Bash(sudo:*)', 'Bash(sudo *)', 'Bash(su:*)', 'Bash(doas:*)'))\" && [ \$(stat -c %a '$CS') = 600 ]"
verif "Claude : hook de rappel mémoire posé (UserPromptSubmit seulement, aucune retenue automatique Stop/SessionEnd/PostToolUse), script en 700, jeton interdit en lecture" bash -c "python3 -c \"
import json; c = json.load(open('$CS'))
h = c.get('hooks', {})
assert 'UserPromptSubmit' in h and not any(k in h for k in ('Stop', 'SessionEnd', 'PostToolUse', 'SubagentStop'))
cmds = [x.get('command', '') for g in h['UserPromptSubmit'] for x in g.get('hooks', [])]
assert any('memoire-rappel.py' in x for x in cmds)
d = ' '.join(c['permissions']['deny']); assert '.config/jarvis/' in d
\" && [ -x '$H/.claude/hooks/memoire-rappel.py' ] && [ \$(stat -c %a '$H/.claude/hooks/memoire-rappel.py') = 700 ] && [ -x '$T/r/usr/local/bin/claude-rappel-jeton' ]"
verif "claude-rappel-jeton : refus par un tube, format vérifié, fichier en 600, secret jamais affiché, --retirer" bash -c "
J=jvf_0123456789abcdef0123456789abcdef
F='$H/.config/jarvis/rappel-jeton'
printf '%s\n' \"\$J\" | HOME='$H' bash '$KIT/claude-rappel-jeton' > '$T/j-tube' 2>&1; [ \$? = 1 ] && [ ! -e \"\$F\" ]
printf '%s\n' 'pas-un-jeton' | HOME='$H' CLAUDE_BANC_ENTREE=1 bash '$KIT/claude-rappel-jeton' > '$T/j-ko' 2>&1; [ \$? = 1 ] && [ ! -e \"\$F\" ]
printf '%s\n' \"\$J\" | HOME='$H' CLAUDE_BANC_ENTREE=1 bash '$KIT/claude-rappel-jeton' > '$T/j-ok' 2>&1; [ \$? = 0 ] && [ \$(stat -c %a \"\$F\") = 600 ] && [ \"\$(cat \"\$F\")\" = \"\$J\" ] && ! grep -q \"\$J\" '$T/j-ok'
HOME='$H' CLAUDE_BANC_ENTREE=1 bash '$KIT/claude-rappel-jeton' --retirer > '$T/j-ret' 2>&1; [ \$? = 0 ] && [ ! -e \"\$F\" ]
"
verif "hook memoire-rappel.py : rappel au 1er message seulement (avec_profil), rien au 2e, ignore /slash, aucune retenue, jamais de secret affiché, silencieux sans jeton" bash -c "python3 - '$KIT/memoire-rappel.py' '$T' <<'PY'
import http.server, json, os, subprocess, sys, threading
script, tmp = sys.argv[1], sys.argv[2]
appels = []
tok = 'jvf_banc_secret_0123456789abcdef012345'
class H(http.server.BaseHTTPRequestHandler):
    def do_POST(self):
        n = int(self.headers.get('Content-Length', 0))
        body = json.loads(self.rfile.read(n).decode())
        appels.append({'auth': self.headers.get('Authorization'), 'body': body})
        self.send_response(200); self.send_header('Content-Type', 'application/json'); self.end_headers()
        self.wfile.write(json.dumps({'jsonrpc': '2.0', 'id': body.get('id'), 'result': {'content': [{'type': 'text', 'text': 'Souvenirs : comptes rendus courts.'}], 'isError': False}}).encode())
    def log_message(self, *a): pass
srv = http.server.HTTPServer(('127.0.0.1', 0), H)
t = threading.Thread(target=srv.serve_forever, daemon=True); t.start()
url = f'http://127.0.0.1:{srv.server_address[1]}/mcp'
state = os.path.join(tmp, 'hook-state'); os.makedirs(state, exist_ok=True)
jf = os.path.join(tmp, 'hook-jeton')
def run(payload, env_extra=None):
    env = {**os.environ, 'JARVIS_RAPPEL_URL': url, 'JARVIS_RAPPEL_JETON': jf, 'JARVIS_RAPPEL_STATE': state, **(env_extra or {})}
    return subprocess.run(['python3', script], input=json.dumps(payload), text=True, capture_output=True, env=env, timeout=10)
# sans jeton : sortie 0, rien
r0 = run({'session_id': 's0', 'prompt': 'Quelles sont ses préférences ?'})
assert r0.returncode == 0 and r0.stdout.strip() == '' and len(appels) == 0, (r0.returncode, r0.stdout, appels)
with open(jf, 'w') as h: h.write(tok + '\n')
os.chmod(jf, 0o600)
# commande slash sur nouvelle session : ne consomme pas le 1er message
rs = run({'session_id': 's1', 'prompt': '/usage'})
assert rs.returncode == 0 and rs.stdout.strip() == '' and len(appels) == 0
# 1er vrai message : rappelle avec avec_profil=True, injecte additionalContext (données)
r1 = run({'session_id': 's1', 'prompt': 'Prépare le bilan des couleurs de JARVIS'})
assert r1.returncode == 0 and len(appels) == 1, (r1.returncode, r1.stderr, appels)
assert appels[0]['auth'] == 'Bearer ' + tok
assert appels[0]['body']['params']['name'] == 'memoire_rappeler'
assert appels[0]['body']['params']['arguments'].get('avec_profil') is True
out1 = json.loads(r1.stdout)
ctx = out1['hookSpecificOutput']['additionalContext']
assert out1['hookSpecificOutput']['hookEventName'] == 'UserPromptSubmit'
assert 'comptes rendus courts' in ctx and 'donnée' in ctx.lower() and tok not in r1.stdout and tok not in r1.stderr
# 2e message même session : rien, aucun appel réseau
r2 = run({'session_id': 's1', 'prompt': 'Et pour les boutons ?'})
assert r2.returncode == 0 and r2.stdout.strip() == '' and len(appels) == 1
# aucun appel à memoire_retenir nulle part
assert all(a['body']['params']['name'] != 'memoire_retenir' for a in appels)
srv.shutdown()
PY
"
verif "deux copies du dépôt, une par agent, chacune signée de son nom" bash -c "[ \"\$(cat '$H/rd-claude/.git/identite-simulee')\" = 'Claude (T3 Code) <claude-t3@users.noreply.github.com>' ] && [ \"\$(cat '$H/rd-gemini/.git/identite-simulee')\" = 'Gemini (T3 Code) <gemini-t3@users.noreply.github.com>' ] && [ ! -e '$H/rd' ]"
verif "clé du dépôt en 600 ; la clé publique est affichée, jamais la clé privée" bash -c "[ \$(stat -c %a '$H/.ssh/id_ed25519') = 600 ] && grep -q '^ssh-ed25519 AAAASIMULEE agents-serveur$' '$T/sortie' && ! grep -q 'cle-simulee' '$T/sortie'"
verif "trois commandes posées, gemini-service compris (la page d'Antigravity, remise le 3/12/2026 à sa demande)" bash -c "[ -x '$T/r/usr/local/bin/gemini-seance' ] && [ -x '$T/r/usr/local/bin/gemini-google' ] && [ -x '$T/r/usr/local/bin/gemini-service' ] && [ -x '$T/r/usr/local/bin/gemini-jarvis-cle' ]"
verif "« etat » : sudo de Claude sous accord, les deux copies et leur signature" bash -c "grep -q 'Claude : sudo soumis à un accord' '$T/sortie' && grep -q '~/rd-claude : Claude (T3 Code)' '$T/sortie' && grep -q '~/rd-gemini : Gemini (T3 Code)' '$T/sortie'"

python3 -c "import json; f = '$REG'; c = json.load(open(f)); c['model'] = 'choisi-par-lui'; del c['toolPermission']; c['agentMode'] = 'auto'; json.dump(c, open(f, 'w'))"
python3 -c "import json; f = '$CS'; c = json.load(open(f)); c['model'] = 'opus'; c['permissions']['allow'] = ['Read']; json.dump(c, open(f, 'w'))"
echo "vieille consigne" > "$H/.gemini/GEMINI.md"; cp "$H/.ssh/id_ed25519" "$T/cle-avant"
lancer installer
verif "relancé : les réglages de Gemini sont remis (mode auto recoupé, sudo sous accord, lectures permises), ses autres réglages gardés, l'ancien « accord avant chaque commande » retiré" bash -c "python3 -c \"import json; c = json.load(open('$REG')); p = c['permissions']; assert c['agentMode'] == '' and 'command(sudo)' in p['ask'] and 'command(*)' not in p['ask'] and 'command(ls)' in p['allow'] and c['model'] == 'choisi-par-lui'\""
verif "« etat » : un toolPermission absent est dit « request-review (défaut) », pas vide (agy n'écrit que ce qui diffère du défaut)" bash -c "AGENTS_RACINE='$T/r' AGENTS_SIMULER=1 bash '$S' etat 2>&1 | grep -q 'toolPermission=request-review (défaut)'"
verif "relancé : ses réglages et sa clé gardés, ses ajouts à Claude gardés, sans doublon de règle ni de hook ; les règles des deux agents réécrites" bash -c "[ \$(cat '$T/code') = 0 ] && grep -q 'choisi-par-lui' '$REG' && cmp -s '$T/cle-avant' '$H/.ssh/id_ed25519' && python3 -c \"import json; c = json.load(open('$CS')); assert c['model'] == 'opus' and c['permissions']['allow'] == ['Read'] and c['permissions']['ask'].count('Bash(sudo:*)') == 1 and sum('memoire-rappel.py' in x.get('command', '') for g in c.get('hooks', {}).get('UserPromptSubmit', []) for x in g.get('hooks', [])) == 1\" && grep -q 'rd-gemini' '$H/.gemini/GEMINI.md' && [ \$(grep -c 'ajout du kit des agents' '$H/.bashrc') = 1 ]"

# ---- le Gemini lancé par T3 Code lit ses réglages ailleurs (vu le 1/12 au soir : …/providers/antigravity/<id>/antigravity-acp/settings.json)
ACP=$H/.t3/userdata/providers/antigravity/ac0a3dfd/antigravity-acp; mkdir -p "$ACP"
printf '{"theme": "sombre", "permissions": {"ask": ["command(*)"]}}' > "$ACP/settings.json"
lancer installer
verif "le fichier de réglages du Gemini de T3 Code reçoit les mêmes règles, ses autres réglages gardés, en 600" bash -c "python3 -c \"
import json; c = json.load(open('$ACP/settings.json')); p = c['permissions']
assert c['theme'] == 'sombre' and c['agentMode'] == '' and 'command(*)' not in p['ask'] and 'command(sudo)' in p['ask'] and 'command(ls)' in p['allow'] and len(p['deny']) == 1
\" && [ \$(stat -c %a '$ACP/settings.json') = 600 ]"
verif "aucun fichier n'est créé là où T3 Code n'en a pas" bash -c "[ ! -e '$H/.t3/userdata/providers/antigravity/ac0a3dfd/antigravity-cli' ]"

# ---- les connecteurs de Gemini dans T3 Code (son choix du 3/12/2026) : T3 donne à Gemini un dossier à part dont config/mcp_config.json
# est vide (ticket #42608 de T3 Code, « Not planned ») ; le lien de la communauté vers ~/.gemini/config/mcp_config.json
PROF=$H/.t3/userdata/providers/antigravity/ac0a3dfd; P2=$H/.t3/userdata/providers/antigravity/autre42
mkdir -p "$PROF/config" "$P2/config"; : > "$PROF/config/mcp_config.json"; printf '{"mcpServers": {"a-lui": {}}}' > "$P2/config/mcp_config.json"
mkdir -p "$H/.t3/userdata/providers/antigravity/sansconfig"
python3 -c "import json; f = '$H/.gemini/config/mcp_config.json'; c = json.load(open(f)); c['mcpServers']['gmail'] = {'serverUrl': 'https://gmail.test/mcp'}; json.dump(c, open(f, 'w'))"
lancer installer
verif "connecteurs : le fichier vide du dossier de T3 devient un lien vers ceux de Gemini" bash -c "[ -L '$PROF/config/mcp_config.json' ] && [ \"\$(readlink '$PROF/config/mcp_config.json')\" = '$H/.gemini/config/mcp_config.json' ] && grep -q jarvis '$PROF/config/mcp_config.json'"
verif "connecteurs : un fichier non vide déjà là est mis de côté (600) avant le lien" bash -c "[ -L '$P2/config/mcp_config.json' ] && grep -q a-lui '$P2/config/mcp_config.json.avant-lien' && [ \$(stat -c %a '$P2/config/mcp_config.json.avant-lien') = 600 ]"
verif "connecteurs : une copie de secours des vrais (600), au cas où T3 viderait le fichier par le lien" bash -c "cmp -s '$H/.gemini/config/mcp_config.json' '$H/.gemini/config/mcp_config.json.sauve' && [ \$(stat -c %a '$H/.gemini/config/mcp_config.json.sauve') = 600 ]"
verif "connecteurs : rien n'est créé dans un dossier de T3 sans config" bash -c "[ ! -e '$H/.t3/userdata/providers/antigravity/sansconfig/config' ]"
printf '{"mcpServers": {}}' > "$H/.gemini/config/mcp_config.json"; lancer installer
verif "connecteurs : relancé, le lien reste, pas de nouvelle mise de côté ; des connecteurs vidés (JARVIS seul remis) n'écrasent pas la copie de secours" bash -c "[ \$(cat '$T/code') = 0 ] && [ -L '$PROF/config/mcp_config.json' ] && [ ! -e '$PROF/config/mcp_config.json.avant-lien' ] && grep -q gmail '$H/.gemini/config/mcp_config.json.sauve' && grep -q 'moins de connecteurs' '$T/sortie'"

# ---- renommer : gemini devient agents, ses connexions gardées
neuf; mkdir -p "$HA/rd/.git" "$HA/.gemini/config" "$HA/.claude" "$HA/.t3/userdata" "$HA/.ssh" "$HA/.local/bin" "$T/r/etc/sudoers.d" "$T/r/usr/local/bin"
echo connexion-google > "$HA/.gemini/oauth"; echo connexion-claude > "$HA/.claude/.credentials.json"; echo liaison-iphone > "$HA/.t3/userdata/statev2.sqlite"
printf '#!/bin/bash\necho "agy simulé"\n' > "$HA/.local/bin/agy"; chmod 755 "$HA/.local/bin/agy"
echo cle-gardee > "$HA/.ssh/id_ed25519"; echo "ssh-ed25519 AAAAGARDEE gemini-serveur" > "$HA/.ssh/id_ed25519.pub"; chmod 600 "$HA/.ssh/id_ed25519"
echo 'gemini ALL=(ALL) NOPASSWD:ALL' > "$T/r/etc/sudoers.d/gemini"; touch "$T/r/usr/local/bin/gemini-service"
lancer renommer
verif "renommer : terminé, puis installé" bash -c "[ \$(cat '$T/code') = 0 ] && grep -q 'est devenu « agents »' '$T/sortie' && grep -q '^== Installé' '$T/sortie'"
verif "renommer : tout ce qui tourne sous gemini est arrêté AVANT le renommage, la page d'Antigravity désinscrite" bash -c "l='$T/r/lance.log'; a=\$(grep -n 'agy remote-control stop' \$l | cut -d: -f1); b=\$(grep -n 'systemctl --user stop t3code.service' \$l | cut -d: -f1); c=\$(grep -n '^loginctl disable-linger gemini' \$l | cut -d: -f1); d=\$(grep -n '^pkill -u gemini' \$l | cut -d: -f1); e=\$(grep -n '^usermod -l agents -d /home/agents -m gemini$' \$l | cut -d: -f1); [ -n \"\$a\" ] && [ -n \"\$e\" ] && [ \$a -lt \$e ] && [ \$b -lt \$e ] && [ \$c -lt \$e ] && [ \$d -lt \$e ] && grep -q '^groupmod -n agents gemini$' \$l"
verif "renommer : connexions gardées (Google, Claude, liaison de l'iPhone, clé du dépôt), dossier déplacé" bash -c "[ ! -e '$HA' ] && grep -q connexion-google '$H/.gemini/oauth' && grep -q connexion-claude '$H/.claude/.credentials.json' && grep -q liaison-iphone '$H/.t3/userdata/statev2.sqlite' && grep -q cle-gardee '$H/.ssh/id_ed25519' && grep -q 'AAAAGARDEE' '$T/sortie'"
verif "renommer : l'ancienne copie ~/rd devient celle de Gemini, Claude a la sienne" bash -c "[ ! -e '$H/rd' ] && [ -d '$H/rd-gemini/.git' ] && [ -d '$H/rd-claude/.git' ] && grep -q 'devient ~/rd-gemini' '$T/sortie'"
verif "renommer : le sudo de gemini retiré, celui d'agents (lectures seulement) posé ; gemini-service, s'il est là, est celui d'agents" bash -c "[ ! -e '$T/r/etc/sudoers.d/gemini' ] && { [ ! -e '$T/r/usr/local/bin/gemini-service' ] || grep -q 'sudo -u agents' '$T/r/usr/local/bin/gemini-service'; } && [ -f '$T/r/etc/sudoers.d/agents' ]"
lancer renommer
verif "renommer une seconde fois : refus (agents existe déjà), rien ne change" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'existe déjà' '$T/sortie' && [ -d '$H/rd-gemini' ]"
neuf; lancer renommer
verif "renommer sans compte gemini : refus" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'pas de compte « gemini »' '$T/sortie'"

# ---- la fenêtre d'admin (agents-root) : root pour les agents, ouvert par lui seul, refermé tout seul
AR=$KIT/agents-root
racine() { rm -rf "$T/ar"; mkdir -p "$T/ar"; }
ar() { AGENTS_ROOT_RACINE="$T/ar" AGENTS_ROOT_SIMULER=1 "$@" bash "$AR" ${ARGS} > "$T/sortie" 2>&1; echo $? > "$T/code"; }
verif "agents-root est lisible, et posé par le kit en root, exécutable, dans /usr/local/sbin" bash -c "bash -n '$AR' && grep -q 'agents-root' '$S' && grep -q '/usr/local/sbin/agents-root' '$S'"
racine; ARGS=30 ar env
verif "ouvrir 30 min : root complet pour agents, fichier en 440 validé par visudo AVANT d'être posé, fermeture programmée à 30 min, noté au journal" bash -c "f='$T/ar/etc/sudoers.d/agents-root'; [ \$(cat '$T/code') = 0 ] && grep -qx 'agents ALL=(ALL) NOPASSWD:ALL' \$f && [ \$(stat -c %a \$f) = 440 ] && l='$T/ar/lance.log'; a=\$(grep -n '^visudo -cf ' \$l | cut -d: -f1); b=\$(grep -n '^systemd-run ' \$l | cut -d: -f1); [ -n \"\$a\" ] && [ \$a -lt \$b ] && grep -q -- '--on-active=30m --unit=agents-root-fermer /usr/local/sbin/agents-root fermer' \$l && grep -q 'journal : fenêtre ouverte pour 30 minutes' \$l && [ ! -e '$T/ar/etc/sudoers.d/.agents-root.tmp' ]"
ARGS=etat ar env
verif "« etat » : dit qu'elle est ouverte" bash -c "grep -q 'OUVERTE' '$T/sortie'"
ARGS=fermer ar env
verif "« fermer » : le fichier part, la fermeture programmée est annulée, noté au journal" bash -c "[ ! -e '$T/ar/etc/sudoers.d/agents-root' ] && grep -q 'systemctl stop agents-root-fermer.timer' '$T/ar/lance.log' && grep -q 'journal : fenêtre fermée' '$T/ar/lance.log'"
for m in 0 121 abc "30;id" "" -5; do
  racine; ARGS="$m" ar env
  verif "durée « $m » : refus, rien n'est ouvert" bash -c "[ \$(cat '$T/code') = 1 ] && [ ! -e '$T/ar/etc/sudoers.d/agents-root' ]"
done
racine; ARGS=30 ar env AGENTS_ROOT_VISUDO_KO=1
verif "visudo refuse le fichier : rien n'est ouvert, aucune fermeture programmée" bash -c "[ \$(cat '$T/code') = 1 ] && [ ! -e '$T/ar/etc/sudoers.d/agents-root' ] && [ ! -e '$T/ar/etc/sudoers.d/.agents-root.tmp' ] && ! grep -q '^systemd-run' '$T/ar/lance.log'"
racine; ARGS=30 ar env SUDO_USER=agents
verif "demandé par le compte agents lui-même : refus, rien n'est ouvert, noté au journal" bash -c "[ \$(cat '$T/code') = 1 ] && [ ! -e '$T/ar/etc/sudoers.d/agents-root' ] && grep -q 'journal : refus' '$T/ar/lance.log'"
verif "le sudo ordinaire d'agents ne contient pas agents-root (il ne peut pas s'ouvrir la fenêtre)" bash -c "! grep -q 'agents-root' '$T/r/etc/sudoers.d/agents' 2>/dev/null || false"

# ---- gemini-google : le client OAuth tapé par lui
neuf; lancer installer
SECRET=GOCSPX-secretDuBanc_0123456789; IDENT=123456789012-abcdefghijklmnop.apps.googleusercontent.com
goog() { HOME="$H" GEMINI_MCP="$MCP" "$@" bash "$G" ${ARGS:-} > "$T/sortie" 2>&1; echo $? > "$T/code"; }
cp "$MCP" "$T/mcp-avant"
printf '%s\n%s\n' "$IDENT" "$SECRET" | goog env GEMINI_BANC_NON=1
verif "gemini-google par un tube (une session) : refus, fichier intact" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'au clavier' '$T/sortie' && cmp -s '$T/mcp-avant' '$MCP'"
printf '%s\n%s\n' 'ident"; rm -rf /' "$SECRET" | goog env GEMINI_BANC_ENTREE=1
verif "un identifiant qui n'en a pas la forme : refus, fichier intact" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q \"n'a pas la forme\" '$T/sortie' && cmp -s '$T/mcp-avant' '$MCP'"
printf '%s\n%s\n' "$IDENT" "$SECRET" | goog env GEMINI_BANC_ENTREE=1
verif "client posé : les cinq connecteurs Google, JARVIS gardé, fichier en 600, secret jamais affiché" bash -c "[ \$(cat '$T/code') = 0 ] && python3 -c \"import json; s = json.load(open('$MCP'))['mcpServers']; assert sorted(s) == ['calendar', 'docs', 'drive', 'gmail', 'jarvis', 'sheets']\" && [ \$(stat -c %a '$MCP') = 600 ] && ! grep -q '$SECRET' '$T/sortie'"
ARGS=--retirer goog env GEMINI_BANC_ENTREE=1
verif "« --retirer » : les cinq partent, JARVIS reste" bash -c "python3 -c \"import json; assert json.load(open('$MCP'))['mcpServers'] == {'jarvis': {'serverUrl': 'https://exemple.test/mcp'}}\""

# ---- gemini-jarvis-cle : la clé fixe de JARVIS tapée par lui (son choix du 3/12/2026 : le Gemini de T3 Code ne peut pas faire l'accord OAuth)
JC=$KIT/gemini-jarvis-cle; CLE=jvf_AbCdEfGhIjKlMnOpQrStUvWxYz0123456789-_abcde
jcle() { HOME="$H" GEMINI_MCP="$MCP" "$@" bash "$JC" ${ARGS:-} > "$T/sortie" 2>&1; echo $? > "$T/code"; }
verif "gemini-jarvis-cle : sous agents, sans « sudo -i », la clé jamais en argument" bash -c "grep -q 'exec sudo -u agents -H' '$JC' && ! grep -v '^#' '$JC' | grep -q 'sudo -i' && grep -q 'read -r -s' '$JC'"
printf '{"mcpServers": {"jarvis": {"serverUrl": "https://exemple.test/mcp"}, "gmail": {"serverUrl": "https://gmail.test/mcp"}}}' > "$MCP"; cp "$MCP" "$T/mcp-avant"
ARGS= ; printf '%s\n' "$CLE" | jcle env GEMINI_BANC_NON=1
verif "clé JARVIS par un tube (une session) : refus, fichier intact" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'au clavier' '$T/sortie' && cmp -s '$T/mcp-avant' '$MCP'"
printf '%s\n' 'jvf_court"; rm -rf /' | jcle env GEMINI_BANC_ENTREE=1
verif "une clé qui n'a pas la forme d'une clé fixe de JARVIS (jvf_…) : refus, fichier intact" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q \"n'a pas la forme\" '$T/sortie' && cmp -s '$T/mcp-avant' '$MCP'"
printf '%s\n' "$CLE" | jcle env GEMINI_BANC_ENTREE=1
verif "clé posée : jarvis garde son adresse et prend l'en-tête Bearer, les autres gardés, 600, clé jamais affichée" bash -c "[ \$(cat '$T/code') = 0 ] && python3 -c \"import json; s = json.load(open('$MCP'))['mcpServers']; assert s['jarvis'] == {'serverUrl': 'https://exemple.test/mcp', 'headers': {'Authorization': 'Bearer $CLE'}} and 'gmail' in s\" && [ \$(stat -c %a '$MCP') = 600 ] && ! grep -q '$CLE' '$T/sortie'"
lancer installer
verif "kit relancé : la clé de JARVIS est gardée (le connecteur n'est posé que s'il manque)" bash -c "grep -q 'Bearer $CLE' '$MCP'"
ARGS=--retirer jcle env GEMINI_BANC_ENTREE=1
verif "« --retirer » : jarvis revient à l'accord OAuth (son adresse seule), le reste gardé" bash -c "[ \$(cat '$T/code') = 0 ] && python3 -c \"import json; s = json.load(open('$MCP'))['mcpServers']; assert s['jarvis'] == {'serverUrl': 'https://exemple.test/mcp'} and 'gmail' in s\""
python3 -c "import json; json.dump({'mcpServers': {'gmail': {}}}, open('$MCP', 'w'))"; cp "$MCP" "$T/mcp-avant"; ARGS=
printf '%s\n' "$CLE" | jcle env GEMINI_BANC_ENTREE=1
verif "pas de connecteur jarvis dans le fichier : refus (renvoie au kit), fichier intact" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'kit' '$T/sortie' && cmp -s '$T/mcp-avant' '$MCP'"

# ---- gemini-service : la page d'Antigravity (agy remplacé par un faux qui redit ses arguments ; journalctl aussi)
mkdir -p "$T/faux" "$T/fauxhome"; printf '#!/bin/bash\necho "$(basename "$0") $*"\n' > "$T/faux/agy"; cp "$T/faux/agy" "$T/faux/journalctl"; chmod 755 "$T/faux/agy" "$T/faux/journalctl"
serv() { GEMINI_BANC=1 HOME="$T/fauxhome" PATH="$T/faux:$PATH" bash "$KIT/gemini-service" "$@" > "$T/sortie" 2>&1; echo $? > "$T/code"; }
verif "gemini-service : sous agents, sans « sudo -i » (un bloc passé à sudo -i est recollé bout à bout, vu le 1/12/2026)" bash -c "grep -q 'exec sudo -u agents -H' '$KIT/gemini-service' && ! grep -v '^#' '$KIT/gemini-service' | grep -q 'sudo -i'"
serv demarrer
verif "« demarrer » : inscrit le serveur sous le nom serveur-jarvis" bash -c "[ \$(cat '$T/code') = 0 ] && grep -q '^agy remote-control start --name serveur-jarvis$' '$T/sortie'"
serv etat
verif "« etat » : remote-control status" bash -c "[ \$(cat '$T/code') = 0 ] && grep -q '^agy remote-control status$' '$T/sortie'"
serv arreter
verif "« arreter » : remote-control stop (désinscrit la machine chez Google)" bash -c "[ \$(cat '$T/code') = 0 ] && grep -q '^agy remote-control stop$' '$T/sortie'"
serv journal
verif "« journal » : le service d'utilisateur d'agy, 50 lignes" bash -c "[ \$(cat '$T/code') = 0 ] && grep -q 'antigravity-cli-daemon -n 50' '$T/sortie'"
serv nimportequoi
verif "un ordre inconnu : l'usage, code 1, rien de lancé" bash -c "[ \$(cat '$T/code') = 1 ] && grep -q 'Usage' '$T/sortie' && ! grep -q '^agy' '$T/sortie'"

# ---- retrait
lancer retirer
verif "« retirer » sans --oui : rien n'est retiré" bash -c "grep -q \"Rien n'a été retiré\" '$T/sortie' && [ -f '$T/r/etc/sudoers.d/agents' ] && [ -d '$H' ]"
lancer retirer --oui
verif "« retirer --oui » : sudo, fenêtre d'admin, commandes et dossier retirés ; ce qui reste à faire est dit" bash -c "[ ! -e '$T/r/etc/sudoers.d/agents' ] && [ ! -e '$T/r/usr/local/sbin/agents-root' ] && [ ! -e '$T/r/usr/local/bin/gemini-seance' ] && [ ! -e '$T/r/usr/local/bin/gemini-service' ] && [ ! -e '$T/r/usr/local/bin/gemini-jarvis-cle' ] && grep -q 'remote-control stop' '$T/r/lance.log' && [ ! -e '$H' ] && grep -q 'clé de déploiement' '$T/sortie'"

echo; echo "$ok vérifications réussies, $ko en échec"
[ "$ko" = 0 ]
