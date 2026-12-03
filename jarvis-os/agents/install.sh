#!/bin/bash
# JARVIS OS — le compte « agents » du serveur : celui où T3 Code (jarvis-os/t3code/) lance Claude et Gemini, à égalité
# (ses décisions du 1/12/2026 ; docs/antigravity.md, docs/passation-gemini.md, GEMINI.md). Ce compte s'appelait « gemini »
# jusqu'au soir du 1/12 : « renommer » fait le passage en gardant ses connexions.
#
#   sudo bash /root/rd/jarvis-os/agents/install.sh installer     (relançable : ne remplace ni réglage à lui, ni clé, ni connexion)
#   sudo bash /root/rd/jarvis-os/agents/install.sh renommer      (une fois : « gemini » devient « agents », puis installer)
#   sudo bash /root/rd/jarvis-os/agents/install.sh etat          (lecture seule ; aucun secret affiché)
#   sudo bash /root/rd/jarvis-os/agents/install.sh retirer --oui (retour arrière complet)
#
# Ce qu'il pose : l'utilisateur « agents » (sans root depuis le 1/12/2026 au soir : sudo réduit à des lectures du système ; journaux
# par les groupes adm et systemd-journal) ; deux copies du dépôt, une par agent, chacune signée de son nom (~/rd-claude, ~/rd-gemini) ;
# agy (Gemini) et ses réglages (chaque commande attend un oui), son connecteur JARVIS, ses règles ; les règles de Claude
# sur ce serveur (~/.claude/CLAUDE.md) et ses réglages (sudo toujours soumis à un accord, même pour une lecture) ;
# une clé SSH pour le dépôt ; trois commandes : gemini-seance (Gemini dans Termius), gemini-google (Gmail et Drive de Gemini), gemini-service (la page d'Antigravity).
# Ce qu'il ne fait pas : les connexions (Google, Claude, accords des connecteurs : le propriétaire). Il ne touche ni à JARVIS,
# ni à Hermes, ni à la mémoire, ni à Caddy, ni au pare-feu, ni à jarvis-rc, et n'ouvre aucun port.
#
# Banc : bash essais/agents/kit.test.sh (AGENTS_RACINE et AGENTS_SIMULER : rien de réel n'est touché).
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive

AGY_URL=https://antigravity.google/cli/install.sh
AGY_SHA256=62966c07365423bd4dc209355060744058fb30d60f5323e2d360e39de64e5042   # l'installeur relu le 1/12/2026 (il vérifie lui-même le binaire par SHA-512)
DEPOT_HTTPS=https://github.com/RabieDerouiche/RD-Personal-Assistant.git
DEPOT_SSH=git@github.com:RabieDerouiche/RD-Personal-Assistant.git
SEUIL_DISPO=400            # Mo disponibles exigés avant d'installer (le serveur a 3,8 Go et il est serré)

KIT=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
ICI=${AGENTS_ICI:-$KIT}
R=${AGENTS_RACINE:-}; SIMU=${AGENTS_SIMULER:-}
U=agents; H=$R/home/$U
ANCIEN=gemini; HA=$R/home/$ANCIEN

dire() { printf '\n== %s\n' "$*"; }
# en simulation : ce qui serait lancé en root est noté, rien n'est fait
lancer() { if [ -n "$SIMU" ]; then printf '%s\n' "$*" >> "$R/lance.log"; else "$@"; fi; }
# sous l'utilisateur agents (root n'écrit rien lui-même dans le dossier d'un agent), depuis son dossier ; en simulation : HOME déplacé
sous() { if [ -n "$SIMU" ]; then ( cd "$H" && HOME="$H" "$@" ); else ( cd "$H" && sudo -u "$U" -H "$@" ); fi; }
# le contenu arrive par l'entrée ; jamais de fichier lisible par les autres, même un instant
ecrire_sous() { sous bash -c 'umask 077; mkdir -p "$(dirname "$1")" && cat > "$1.tmp" && chmod "$2" "$1.tmp" && mv "$1.tmp" "$1"' _ "$1" "$2"; }
uid_de() { if [ -n "$SIMU" ]; then echo 0; else id -u "$1"; fi; }

racine_exigee() {
  [ -n "$SIMU" ] || [ "$(id -u)" = 0 ] || { echo "À lancer en root : sudo bash $0 $*"; exit 1; }
  case "$ICI" in /opt/rd|/opt/rd/*) echo "Refus : les kits se lancent depuis /root/rd, jamais depuis /opt/rd (il appartient au service exposé à Internet). Rien n'a été fait."; exit 1;; esac
}
existe() { if [ -n "$SIMU" ]; then [ -d "$R/home/$1" ]; else id "$1" > /dev/null 2>&1; fi; }

adresse_jarvis() {
  local a="${AGENTS_JARVIS_URL:-}"
  if [ -z "$a" ] && [ -z "$SIMU" ]; then
    a=$(systemctl show jarvis -p Environment --value 2>/dev/null | tr ' ' '\n' | sed -n 's/^JARVIS_PUBLIC_URL=//p' | head -1)
    [ -n "$a" ] || a=$(sed -n 's/^\([a-z0-9.-]*\.[a-z]\{2,\}\)[[:space:]]*{.*$/https:\/\/\1/p' /etc/caddy/Caddyfile 2>/dev/null | head -1)
  fi
  a=${a%/}
  if printf '%s' "$a" | grep -Eq '^https://[a-z0-9.-]+$'; then printf '%s' "$a"; fi
}

# ajoute le connecteur JARVIS de Gemini s'il manque ; garde tout le reste du fichier tel quel
poser_connecteur() {
  sous env G_URL="$1" python3 -c '
import json, os
f = os.path.expanduser("~/.gemini/config/mcp_config.json")
os.makedirs(os.path.dirname(f), mode=0o700, exist_ok=True)
try:
    with open(f) as h: c = json.load(h)
except FileNotFoundError:
    c = {}
s = c.setdefault("mcpServers", {})
u = os.environ.get("G_URL", "")
if u and "jarvis" not in s: s["jarvis"] = {"serverUrl": u + "/mcp"}
t = f + ".tmp"
with os.fdopen(os.open(t, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), "w") as h: json.dump(c, h, indent=2); h.write("\n")
os.chmod(t, 0o600); os.replace(t, f)
'
}

# Claude sur ce serveur : sudo toujours soumis à un accord (Claude Code exécute d'office ce qu'il juge en lecture seule :
# « sudo cat » d'un secret passerait sinon sans le oui du propriétaire), secrets interdits en lecture/écriture, et hook
# UserPromptSubmit pour le rappel mémoire au premier message seulement (jamais de retenue automatique). Le reste est gardé.
regler_claude() {
  sous python3 -c '
import json, os
f = os.path.expanduser("~/.claude/settings.json")
os.makedirs(os.path.dirname(f), mode=0o700, exist_ok=True)
try:
    with open(f) as h: c = json.load(h)
except FileNotFoundError:
    c = {}
ask = c.setdefault("permissions", {}).setdefault("ask", [])
for r in ("Bash(sudo:*)", "Bash(sudo *)", "Bash(su:*)", "Bash(doas:*)"):
    if r not in ask: ask.append(r)
# en « full-access » (sa demande du 1/12/2026 à 22 h 30), plus personne ne demande : ses propres secrets ne se lisent jamais
deny = c["permissions"].setdefault("deny", [])
for s in ("~/.claude/.credentials.json", "~/.ssh/**", "~/.gemini/**", "~/.t3/**", "~/.config/jarvis/**"):
    for r in ("Read(%s)" % s, "Edit(%s)" % s):
        if r not in deny: deny.append(r)
# 2/12/2026 : rappel automatique de la mémoire Hindsight au premier message seulement (UserPromptSubmit) ; jamais de retenue auto
hooks = c.setdefault("hooks", {})
ups = [g for g in hooks.get("UserPromptSubmit", []) if not any("memoire-rappel.py" in (x.get("command") or "") for x in (g.get("hooks") or []))]
ups.append({"hooks": [{"type": "command", "command": os.path.expanduser("~/.claude/hooks/memoire-rappel.py"), "timeout": 15}]})
hooks["UserPromptSubmit"] = ups
t = f + ".tmp"
with os.fdopen(os.open(t, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), "w") as h: json.dump(c, h, indent=2); h.write("\n")
os.chmod(t, 0o600); os.replace(t, f)
'
}

# une copie du dépôt par agent, signée de son nom (T3 Code pose aussi ces noms par ses variables : deux garde-fous)
copie() {
  local d=$1 nom=$2 courriel=$3
  if [ -d "$H/$d/.git" ]; then echo "~/$d : déjà là"
  elif [ -n "$SIMU" ]; then echo "git clone $DEPOT_HTTPS ~/$d sous $U" >> "$R/lance.log"; mkdir -p "$H/$d/.git"
  else sous git clone -q "$DEPOT_HTTPS" "$H/$d"; sous git -C "$H/$d" remote set-url --push origin "$DEPOT_SSH"; fi
  if [ -n "$SIMU" ]; then printf '%s <%s>\n' "$nom" "$courriel" > "$H/$d/.git/identite-simulee"
  else sous git -C "$H/$d" config user.name "$nom"; sous git -C "$H/$d" config user.email "$courriel"; fi
  echo "~/$d signée « $nom »"
}

installer() {
  racine_exigee installer
  local dispo; dispo=${AGENTS_DISPO:-$(awk '/MemAvailable/ {print int($2 / 1024)}' /proc/meminfo)}
  if [ "$dispo" -lt "$SEUIL_DISPO" ]; then echo "Refus : $dispo Mo de mémoire disponibles, il en faut $SEUIL_DISPO. Rien n'a été installé."; exit 1; fi
  if existe "$ANCIEN" && ! existe "$U"; then
    echo "Refus : le compte « $ANCIEN » existe encore. Lance d'abord « renommer » (il garde ses connexions). Rien n'a été installé."; exit 1
  fi
  [ -n "$SIMU" ] && mkdir -p "$R/etc/sudoers.d" "$R/usr/local/bin" "$H"

  dire "Paquets (sans relancer les services des autres : needrestart suspendu)"
  local manque=() p
  for p in tmux git curl python3; do command -v "$p" > /dev/null 2>&1 || manque+=("$p"); done
  if [ ${#manque[@]} -gt 0 ] || [ -n "$SIMU" ]; then
    lancer env NEEDRESTART_SUSPEND=1 DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends tmux git curl ca-certificates python3
  else echo "déjà là : tmux, git, curl, python3"; fi

  dire "Utilisateur $U"
  if existe "$U" && [ -z "$SIMU" ]; then echo "déjà là"; else lancer adduser --disabled-password --gecos "" "$U"; fi

  # Plus de root pour les agents depuis le 1/12/2026 à 22 h 40 (sa décision, avec le passage de T3 Code en « full-access » : sans
  # demande d'accord, un agent ne doit pas pouvoir devenir root ; un « sudo » dans « bash -c » ou un script échappe aux règles des agents).
  # Restent des lectures du système, sans joker ni pager ; le reste en root passe par la session « Serveur JARVIS 2 », avec son oui.
  dire "sudo pour $U : lectures du système seulement (vérifié par visudo avant d'être posé)"
  local s="$R/etc/sudoers.d/$U" t="$R/etc/sudoers.d/.$U.tmp"   # un nom à point est ignoré par sudo
  # une commande complète par ligne : ni joker, ni ligne coupée, ni « Defaults » (Ubuntu 26.04 lit aussi ce fichier avec sudo-rs, qui
  # refusait « !requiretty » le 1/12/2026 ; ce sont de toute façon les réglages par défaut)
  {
    echo "# Posé par jarvis-os/agents/install.sh : des lectures, rien qui écrive ni qui ouvre un shell. Pas de root pour les agents."
    local c svc
    for svc in jarvis caddy hermes-gateway hermes-sortie hermes-portail-sortie memoire panier jarvis-rc ssh tailscaled; do
      echo "$U ALL=(root) NOPASSWD: /usr/bin/systemctl status --no-pager $svc"
    done
    for c in "/usr/sbin/ufw status" "/usr/sbin/ufw status verbose" "/usr/sbin/ufw status numbered" "/usr/bin/apt list --upgradable" \
             "/usr/bin/ss -tlnp" "/usr/bin/ss -ulnp" "/usr/sbin/nft list ruleset" "/usr/bin/tailscale status"; do
      echo "$U ALL=(root) NOPASSWD: $c"
    done
  } > "$t"
  chmod 440 "$t"
  if lancer visudo -cf "$t"; then mv "$t" "$s"; else rm -f "$t"; echo "Refus : visudo rejette la ligne. Rien d'autre n'a été posé."; exit 1; fi

  dire "Journaux du système lisibles sans sudo (groupes adm et systemd-journal)"
  lancer usermod -aG adm,systemd-journal "$U"

  dire "Ses services restent en marche hors connexion (linger)"
  lancer loginctl enable-linger "$U"
  if [ -z "$SIMU" ]; then   # juste après un renommage, logind peut ne pas l'avoir pris (vu le 1/12/2026 : « no ») : un second essai
    sleep 1; [ "$(loginctl show-user "$U" -p Linger --value 2> /dev/null)" = yes ] || { sleep 2; loginctl enable-linger "$U"; }
  fi

  dire "agy (Gemini)"
  if [ -x "$H/.local/bin/agy" ]; then echo "déjà là : $(sous "$H/.local/bin/agy" --version 2>/dev/null | head -1)"
  else
    local inst="$H/.cache/antigravity/installeur.sh" somme
    sous mkdir -p "$H/.cache/antigravity"
    if [ -n "$SIMU" ]; then [ -n "${AGENTS_INSTALLEUR:-}" ] && cp "$AGENTS_INSTALLEUR" "$inst"
    else sous curl -fsSL "$AGY_URL" -o "$inst"; fi
    if [ -f "$inst" ]; then
      somme=$(sha256sum "$inst" | cut -d' ' -f1)
      if [ "$somme" != "$AGY_SHA256" ]; then
        rm -f "$inst"
        echo "Arrêt : l'installeur de Google a changé depuis sa relecture du 1/12/2026 (empreinte $somme)."
        echo "À relire avant de relancer, puis mettre AGY_SHA256 à jour dans ce script. agy n'a pas été installé."; exit 1
      fi
    fi
    if [ -n "$SIMU" ]; then
      echo "installeur d'agy sous $U" >> "$R/lance.log"
      mkdir -p "$H/.local/bin"; printf '#!/bin/bash\necho "agy simulé"\n' > "$H/.local/bin/agy"; chmod 755 "$H/.local/bin/agy"
    else sous bash "$inst"; sous rm -f "$inst"; fi
    echo "installé : $(sous "$H/.local/bin/agy" --version 2>/dev/null | head -1)"
  fi

  dire "Son environnement (PATH, services de l'utilisateur)"
  sous bash -c 'touch ~/.bashrc; grep -q "ajout du kit des agents" ~/.bashrc || printf "%s\n" "# ajout du kit des agents" "export PATH=\"\$HOME/.local/bin:\$PATH\"" "export XDG_RUNTIME_DIR=/run/user/\$(id -u)" >> ~/.bashrc'

  dire "Réglages de Gemini (agy) : lectures courantes seules, sudo sous accord, ses secrets interdits (remis à chaque passage, ses autres réglages gardés)"
  # agy réécrit ce fichier et n'y garde que ce qui diffère du défaut (toolPermission « request-review » disparaît : c'est le défaut) ;
  # le kit remet le mode auto coupé et l'accord avant chaque commande, sans toucher au reste (le modèle choisi, etc.)
  sous python3 -c '
import json, os
def regler(f):
  os.makedirs(os.path.dirname(f), mode=0o700, exist_ok=True)
  try:
    with open(f) as h: c = json.load(h)
  except FileNotFoundError:
    c = {"toolPermission": "request-review"}
  c["agentMode"] = ""
  if c.get("toolPermission") not in (None, "request-review", "strict"): c["toolPermission"] = "request-review"
  # sa demande du 1/12/2026 au soir (« beaucoup trop de allow ») : les lectures courantes passent seules ; sudo, su et doas demandent
  # toujours ; ses propres secrets (connexions, clé du dépôt, connecteurs) ne se lisent jamais. Refuser > demander > permettre.
  p = c.setdefault("permissions", {})
  p["ask"] = [r for r in p.get("ask", []) if r != "command(*)"]
  for r in ("command(sudo)", "command(su)", "command(doas)"):
      if r not in p["ask"]: p["ask"].append(r)
  LECTURES = ["git status", "git log", "git diff", "git show", "git branch", "git fetch", "git rev-parse", "git blame", "ls", "cat", "head",
              "tail", "wc", "grep", "rg", "stat", "du", "df", "free", "ps", "uptime", "pwd", "whoami", "id", "date", "which", "file", "cut", "diff"]   # ni find (-exec, -delete), ni sort -o, ni uniq (écrivent)
  allow = p.setdefault("allow", [])
  for x in LECTURES:
      if "command(%s)" % x not in allow: allow.append("command(%s)" % x)
  SECRETS = "command(regex:.*(\\.credentials|id_ed25519|mcp_config|oauth_tokens|\\.claude\\.json|rappel-jeton|/etc/(memoire|hermes)|state\\.json|radar\\.json).*)"
  deny = p.setdefault("deny", [])
  if SECRETS not in deny: deny.append(SECRETS)
  t = f + ".tmp"
  with os.fdopen(os.open(t, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), "w") as h: json.dump(c, h, indent=2); h.write("\n")
  os.chmod(t, 0o600); os.replace(t, f)
import glob
# le Gemini de Termius (~/.gemini) et celui que lance T3 Code (son propre dossier : …/antigravity-acp/settings.json, vu le 1/12/2026 au
# soir) : les mêmes règles dans les deux ; le second est seulement complété quand il existe, jamais créé
for f in [os.path.expanduser("~/.gemini/antigravity-cli/settings.json")] + sorted(glob.glob(os.path.expanduser("~/.t3/userdata/providers/antigravity/*/antigravity-acp/settings.json"))):
  regler(f)
'
  echo "posés"
  dire "Règles de Gemini, lues quel que soit le dossier où une discussion démarre (réécrites à chaque passage)"
  ecrire_sous "$H/.gemini/GEMINI.md" 644 <<'REGLES'
Tu es Gemini, sur le serveur de JARVIS, sous l'utilisateur agents. Ta copie du dépôt est /home/agents/rd-gemini. Avant toute tâche, lis /home/agents/rd-gemini/GEMINI.md et suis-le. Claude travaille à côté dans /home/agents/rd-claude : n'y touche pas.
REGLES
  dire "Connecteur JARVIS de Gemini (Pilotage, agenda, missions, mémoire)"
  local url; url=$(adresse_jarvis)
  poser_connecteur "$url"
  if [ -n "$url" ]; then echo "posé (accord à donner dans l'app JARVIS à la première connexion)"
  else echo "adresse publique de JARVIS introuvable : relance avec AGENTS_JARVIS_URL=https://<serveur> devant la commande"; fi

  dire "Connecteurs de Gemini dans T3 Code : un lien depuis le dossier que T3 lui donne (son choix du 3/12/2026)"
  # T3 Code lance agy avec son propre dossier (--gemini-dir …/providers/antigravity/<id>) dont config/mcp_config.json est vide :
  # ticket #42608 de T3 Code, fermé « Not planned » ; contournement de la communauté : un lien vers ~/.gemini/config/mcp_config.json.
  # Coût connu : T3 ne génère plus les titres des discussions par Antigravity. Les accords (/mcp) sont peut-être à refaire une fois.
  sous python3 -c '
import glob, json, os, shutil
vrai = os.path.expanduser("~/.gemini/config/mcp_config.json")
def serveurs(f):
    try: return len(json.load(open(f)).get("mcpServers") or {})
    except Exception: return 0
ok, avant = serveurs(vrai), serveurs(vrai + ".sauve")
if ok and ok >= avant:   # copie de secours, jamais remplacée par un fichier moins rempli (si T3 vidait le fichier par le lien)
    t = vrai + ".sauve.tmp"; shutil.copyfile(vrai, t); os.chmod(t, 0o600); os.replace(t, vrai + ".sauve")
elif avant > ok:
    print("ATTENTION : moins de connecteurs que dans la copie de secours (%d contre %d) : copie gardée, ~/.gemini/config/mcp_config.json.sauve" % (ok, avant))
n = 0
for c in sorted(glob.glob(os.path.expanduser("~/.t3/userdata/providers/antigravity/*/config"))):
    f = os.path.join(c, "mcp_config.json")
    if os.path.islink(f) and os.readlink(f) == vrai: n += 1; continue
    if os.path.lexists(f):
        if os.path.isfile(f) and not os.path.islink(f) and os.path.getsize(f) > 0:
            os.replace(f, f + ".avant-lien"); os.chmod(f + ".avant-lien", 0o600)
        else:
            os.remove(f)
    os.symlink(vrai, f); n += 1
print("lien posé dans %d dossier(s) de T3 Code" % n)
'

  dire "Claude sur ce serveur : ses règles (réécrites à chaque passage), sudo sous accord et hook de rappel mémoire (premier message seulement)"
  ecrire_sous "$H/.claude/CLAUDE.md" 644 < "$KIT/claude-serveur.md"
  ecrire_sous "$H/.claude/hooks/memoire-rappel.py" 700 < "$KIT/memoire-rappel.py"
  regler_claude

  dire "Clé SSH pour le dépôt"
  if [ -f "$H/.ssh/id_ed25519" ]; then echo "déjà là : gardée"
  elif [ -n "$SIMU" ]; then mkdir -p "$H/.ssh"; echo cle-simulee > "$H/.ssh/id_ed25519"; echo "ssh-ed25519 AAAASIMULEE agents-serveur" > "$H/.ssh/id_ed25519.pub"; chmod 600 "$H/.ssh/id_ed25519"
  else
    sous bash -c 'mkdir -p ~/.ssh && chmod 700 ~/.ssh && ssh-keygen -q -t ed25519 -N "" -f ~/.ssh/id_ed25519 -C agents-serveur'
    sous bash -c 'grep -qs "^github.com " ~/.ssh/known_hosts || ssh-keyscan github.com >> ~/.ssh/known_hosts 2> /dev/null'
  fi

  dire "Une copie du dépôt par agent"
  if [ -d "$H/rd/.git" ] && [ ! -e "$H/rd-gemini" ]; then sous mv "$H/rd" "$H/rd-gemini"; echo "~/rd (l'ancienne copie de Gemini) devient ~/rd-gemini"; fi
  copie rd-claude "Claude (T3 Code)" "claude-t3@users.noreply.github.com"
  copie rd-gemini "Gemini (T3 Code)" "gemini-t3@users.noreply.github.com"
  [ -d "$H/rd" ] && echo "ATTENTION : ~/rd existe encore à côté de ~/rd-gemini : à regarder, rien n'a été effacé"

  dire "Commandes : gemini-seance, gemini-google, gemini-jarvis-cle, gemini-service, claude-rappel-jeton"
  install -m 755 "$KIT/gemini-seance" "$R/usr/local/bin/gemini-seance"
  install -m 755 "$KIT/gemini-google" "$R/usr/local/bin/gemini-google"
  install -m 755 "$KIT/gemini-jarvis-cle" "$R/usr/local/bin/gemini-jarvis-cle"
  install -m 755 "$KIT/claude-rappel-jeton" "$R/usr/local/bin/claude-rappel-jeton"
  install -m 755 "$KIT/gemini-service" "$R/usr/local/bin/gemini-service"   # la page d'Antigravity : retirée le 1/12/2026, remise le 3/12/2026 à sa demande

  dire "La fenêtre d'admin : « sudo agents-root 30 » (par lui seul, avec son mot de passe) donne root aux agents pour 30 minutes"
  mkdir -p "$R/usr/local/sbin"; install -m 755 "$KIT/agents-root" "$R/usr/local/sbin/agents-root"

  etat
  dire "Clé publique du dépôt (GitHub, Settings, Deploy keys, « Allow write access » coché ; déjà fait si elle y est)"
  cat "$H/.ssh/id_ed25519.pub"
  dire "Installé. Ensuite : le kit de T3 Code (jarvis-os/t3code/install.sh installer …)."
}

# « gemini » devient « agents » : même compte (même numéro), son dossier déplacé, ses connexions gardées
renommer() {
  racine_exigee renommer
  if existe "$U"; then echo "Refus : le compte « $U » existe déjà. Rien n'a été fait."; exit 1; fi
  if ! existe "$ANCIEN"; then echo "Refus : pas de compte « $ANCIEN » à renommer. Pour une installation neuve : installer. Rien n'a été fait."; exit 1; fi
  local u; u=$(uid_de "$ANCIEN")
  dire "Arrêt de tout ce qui tourne sous $ANCIEN"
  lancer sudo -u "$ANCIEN" -H env XDG_RUNTIME_DIR="/run/user/$u" "$HA/.local/bin/agy" remote-control stop || true   # désinscrit la page d'Antigravity chez Google
  lancer sudo -u "$ANCIEN" -H env XDG_RUNTIME_DIR="/run/user/$u" systemctl --user stop t3code.service || true
  lancer loginctl disable-linger "$ANCIEN" || true
  lancer loginctl terminate-user "$ANCIEN" || true
  lancer pkill -u "$ANCIEN" || true
  if [ -z "$SIMU" ]; then
    local n=0; while pgrep -u "$ANCIEN" > /dev/null && [ $n -lt 20 ]; do sleep 1; n=$((n + 1)); done
    if pgrep -u "$ANCIEN" > /dev/null; then echo "Arrêt : des processus de $ANCIEN tournent encore (ps -u $ANCIEN). Rien n'a été renommé ; relance « renommer » après les avoir arrêtés."; exit 1; fi
  fi
  dire "Renommage"
  lancer usermod -l "$U" -d "/home/$U" -m "$ANCIEN"
  lancer groupmod -n "$U" "$ANCIEN"
  [ -n "$SIMU" ] && mv "$HA" "$H"
  rm -f "$R/etc/sudoers.d/$ANCIEN" "$R/usr/local/bin/gemini-service"
  echo "« $ANCIEN » est devenu « $U » ($R/home/$U)."
  installer
}

etat() {
  dire "État du compte $U (lecture seule)"
  if existe "$U"; then echo "utilisateur $U : oui"; else echo "utilisateur $U : non"; existe "$ANCIEN" && echo "(l'ancien compte « $ANCIEN » existe : « renommer »)"; return 0; fi
  if [ -f "$R/etc/sudoers.d/$U" ]; then echo "sudo : lectures du système seulement (droits $(stat -c %a "$R/etc/sudoers.d/$U"))"; else echo "sudo : non"; fi
  if [ -f "$R/etc/sudoers.d/agents-root" ]; then echo "fenêtre d'admin : OUVERTE (root complet ; « sudo agents-root fermer » la ferme)"; else echo "fenêtre d'admin : fermée"; fi
  [ -n "$SIMU" ] || echo "linger : $(loginctl show-user "$U" -p Linger --value 2>/dev/null || echo inconnu)"
  if [ -x "$H/.local/bin/agy" ]; then echo "agy : $(sous "$H/.local/bin/agy" --version 2>/dev/null | head -1)"; else echo "agy : absent"; fi
  local f="$H/.gemini/antigravity-cli/settings.json"
  if [ -f "$f" ]; then
    echo "réglages de Gemini : droits $(stat -c %a "$f"), agentMode=$(sed -n 's/.*"agentMode"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/«\1»/p' "$f" | head -1), toolPermission=$(sed -n 's/.*"toolPermission"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' "$f" | head -1 | grep . || echo "request-review (défaut)")"
  else echo "réglages de Gemini : absents (agy prendrait ses réglages d'origine, dont le mode auto)"; fi
  f="$H/.gemini/config/mcp_config.json"
  if [ -f "$f" ]; then
    echo "connecteurs de Gemini : droits $(stat -c %a "$f"), $(sous env G_F="$f" python3 -c '
import json, os
s = json.load(open(os.environ["G_F"])).get("mcpServers", {})
print(", ".join(n + (" (client posé)" if "oauth" in v else "") for n, v in sorted(s.items())) or "aucun")
' 2>/dev/null || echo illisible)"
  else echo "connecteurs de Gemini : aucun fichier"; fi
  f="$H/.claude/settings.json"
  if [ -f "$f" ] && grep -q 'Bash(sudo:\*)' "$f"; then echo "Claude : sudo soumis à un accord"; else echo "Claude : ATTENTION, sudo pas soumis à un accord"; fi
  if [ -x "$H/.claude/hooks/memoire-rappel.py" ] && [ -f "$f" ] && grep -q 'memoire-rappel.py' "$f"; then
    if [ -s "$H/.config/jarvis/rappel-jeton" ]; then echo "Claude (rappel mémoire) : hook actif, jeton posé (droits $(stat -c %a "$H/.config/jarvis/rappel-jeton"))"
    else echo "Claude (rappel mémoire) : hook posé, jeton absent (à poser par « claude-rappel-jeton »)"; fi
  else echo "Claude (rappel mémoire) : hook absent"; fi
  local d; for d in rd-claude rd-gemini; do
    if [ -d "$H/$d/.git" ]; then
      if [ -n "$SIMU" ]; then echo "~/$d : $(cat "$H/$d/.git/identite-simulee" 2>/dev/null)"
      else echo "~/$d : $(sous git -C "$H/$d" log -1 --format=%h 2>/dev/null), signée « $(sous git -C "$H/$d" config user.name 2>/dev/null) »"; fi
    else echo "~/$d : absente"; fi
  done
  if [ -f "$H/.ssh/id_ed25519.pub" ]; then echo "clé du dépôt : $(ssh-keygen -lf "$H/.ssh/id_ed25519.pub" 2>/dev/null | cut -d' ' -f2 || echo présente)"; else echo "clé du dépôt : absente"; fi
  if [ -z "$SIMU" ]; then
    echo "page d'Antigravity (service permanent) : $(sous env XDG_RUNTIME_DIR="/run/user/$(id -u "$U")" systemctl --user is-active antigravity-cli-daemon 2>/dev/null || true) (« inactive » attendu)"
    echo "mémoire prise par $U : $(ps -u "$U" -o rss= 2>/dev/null | awk '{s += $1} END {print int(s / 1024)}') Mo ; disponible : $(awk '/MemAvailable/ {print int($2 / 1024)}' /proc/meminfo) Mo"
  fi
}

retirer() {
  racine_exigee retirer
  if [ "${1:-}" != "--oui" ]; then
    echo "Retirerait : les processus de $U, son dossier (connexions de Claude et de Google, connecteurs, clé du dépôt, les deux copies), son sudo, gemini-seance, gemini-google, gemini-jarvis-cle et gemini-service (la machine est désinscrite de la page d'Antigravity). Retire d'abord T3 Code (jarvis-os/t3code/install.sh retirer --oui)."
    echo "Rien n'a été retiré. Pour le faire : retirer --oui"; return 0
  fi
  dire "Retrait"
  lancer sudo -u "$U" -H env XDG_RUNTIME_DIR="/run/user/$(uid_de "$U")" "$H/.local/bin/agy" remote-control stop || true   # désinscrit la page d'Antigravity chez Google
  lancer pkill -u "$U" || true
  lancer loginctl disable-linger "$U" || true
  lancer deluser --remove-home "$U" || true
  [ -n "$SIMU" ] && rm -rf "$H"
  rm -f "$R/etc/sudoers.d/$U" "$R/etc/sudoers.d/agents-root" "$R/usr/local/sbin/agents-root" "$R/usr/local/bin/gemini-seance" "$R/usr/local/bin/gemini-google" "$R/usr/local/bin/gemini-service" "$R/usr/local/bin/gemini-jarvis-cle" "$R/usr/local/bin/claude-rappel-jeton"
  echo "Retiré. Reste au propriétaire : la clé de déploiement (GitHub), le client OAuth (Google Cloud), « Antigravity » dans les assistants reliés de JARVIS, et l'accès dans son compte Google (applications tierces)."
}

case "${1:-}" in
  installer) installer;;
  renommer) renommer;;
  etat) etat;;
  retirer) retirer "${2:-}";;
  *) echo "Usage : sudo bash $0 installer | renommer | etat | retirer [--oui]"; exit 1;;
esac
