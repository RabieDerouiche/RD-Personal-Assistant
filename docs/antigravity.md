# Antigravity et les modèles de Google sur le serveur de JARVIS

Sa demande du 1/12/2026 : brancher les modèles de Google (Antigravity, Gemini 4 Neon) pour administrer le serveur et relire l'app JARVIS, avec « les mêmes accès que toi, sans négociation », Gmail et Drive compris, pilotés depuis l'iPhone.

**État : préparé, rien n'est installé sur le serveur.** Les commandes ci-dessous viennent des pages officielles de Google lues le 1/12/2026 ; **aucune n'a été lancée** (l'installation d'`agy` dans le bac à sable de la session a été refusée, et la connexion demande son compte Google). À corriger ici après le premier passage réel.

## Ce qui a été retenu

| Pièce | Choix | Pourquoi |
|---|---|---|
| Où tourne l'agent | CLI `agy` sur le serveur, utilisateur `gemini` | Il n'a que l'iPhone ; un binaire seul, le contexte est chez Google |
| Pilotage | Remote Control d'Antigravity (`https://antigravity.google.com`, même compte Google) | L'équivalent de `jarvis-rc` pour Claude ; les deux se côtoient, rien à changer à `jarvis-rc` |
| Accords | `agentMode: ""`, `toolPermission: "request-review"`, `ask: ["command(*)"]` | « Les mêmes accès que Claude » = root, chaque commande validée par lui. Le mode par défaut d'`agy` (≥ 1.5.7) est `auto` : à couper |
| Gmail, Drive, Agenda, Docs, Sheets | Serveurs MCP officiels de Google, client OAuth dans un projet Google Cloud **neuf** | Ne pas toucher au projet de JARVIS (Branding, pages déclarées) |
| JARVIS (Pilotage, agenda, missions) | Son serveur MCP, `serverUrl` seul (inscription automatique, accord donné dans l'app) | Repli : un jeton fixe « lecture » créé dans Réglages, en en-tête `Authorization` |
| Dépôt | `~/rd`, clé de déploiement, branches `gemini/<sujet>` | Règles dans `GEMINI.md` (racine) |
| Règles | `GEMINI.md` à la racine (lu seul par Antigravity) | `CLAUDE.md` pèse 28 Ko : au-delà des 24 000 octets qu'Antigravity garde d'un fichier de règles |

## Ce qui a été dit une fois, et qu'il tranche

Un seul agent qui lit Gmail **et** tient `sudo` : un mail piégé n'a plus qu'un oui donné trop vite à franchir pour devenir une commande root. Chez Claude les deux sont séparés (la session de développement lit Gmail sans shell ; la session du serveur est root sans Gmail). Variante séparée : deux utilisateurs, `gemini` (dépôt, Gmail, Drive, sans sudo) et `gemini-admin` (sudo, sans Gmail ni Drive). Sa réponse au QCM du 1/12 : à noter ici.

## Pré-requis

- Abonnement Google AI Pro payant ou Ultra (Gemini 4 Neon n'est ni dans l'offre gratuite ni dans Plus ; un compte Google Workspace n'a pas d'offre Antigravity).
- Remote Control : la page des offres ne dit pas quelle offre l'inclut ; le message « Remote control is not enabled for your account » veut dire que l'offre ou le compte le bloque.

## Installation (Termius ; aucun secret ne passe par une conversation)

1. **Root** : mesure, utilisateur, sudo, services gardés hors connexion.
   ```
   free -m | sed -n '1,2p'
   adduser --disabled-password --gecos "" gemini
   printf 'gemini ALL=(ALL) NOPASSWD:ALL\n' > /etc/sudoers.d/gemini && chmod 440 /etc/sudoers.d/gemini && visudo -cf /etc/sudoers.d/gemini
   loginctl enable-linger gemini
   apt-get install -y tmux git
   ```
2. **Sous `gemini`** (`sudo -iu gemini`) : `agy`, ses réglages.
   ```
   curl -fsSL https://antigravity.google/cli/install.sh | bash
   printf '%s\n' 'export PATH="$HOME/.local/bin:$PATH"' 'export XDG_RUNTIME_DIR=/run/user/$(id -u)' >> ~/.bashrc && . ~/.bashrc
   agy --version
   mkdir -p ~/.gemini/antigravity-cli ~/.gemini/config
   cat > ~/.gemini/antigravity-cli/settings.json <<'EOF'
   {
     "agentMode": "",
     "toolPermission": "request-review",
     "permissions": { "ask": ["command(*)"] }
   }
   EOF
   chmod 600 ~/.gemini/antigravity-cli/settings.json
   ```
3. **Dépôt** : clé, puis lui dans GitHub (dépôt, Settings, Deploy keys, « Allow write access » coché), puis le clone.
   ```
   ssh-keygen -t ed25519 -N '' -f ~/.ssh/id_ed25519 -C gemini-serveur
   ssh-keyscan github.com >> ~/.ssh/known_hosts
   cat ~/.ssh/id_ed25519.pub
   git clone git@github.com:RabieDerouiche/RD-Personal-Assistant.git ~/rd
   git -C ~/rd config user.name "Gemini (Antigravity)" && git -C ~/rd config user.email "gemini-serveur@users.noreply.github.com"
   ```
   À savoir : une clé de déploiement en écriture peut aussi pousser sur `main` ; seule la règle de `GEMINI.md` l'en empêche, tant que `main` n'est pas protégée dans GitHub.
4. **Connexion Google et modèle**, dans `tmux` (la séance survit à la coupure de Termius).
   ```
   tmux new -s gemini
   cd ~/rd && agy
   ```
   Choisir la connexion Google : `agy` affiche une adresse, à ouvrir sur l'iPhone, puis le code à recoller. Ensuite `/model` (Gemini 4 Neon ; la liste : `agy models`), puis `/remote-control`. Quitter sans arrêter : Ctrl+b puis d. Revenir : `tmux attach -t gemini`. Si la connexion tourne en boucle (pas de trousseau sur un serveur sans écran) : `GEMINI_FORCE_FILE_STORAGE=true agy` (repli cité par un guide tiers pour la 1.0.0, pas confirmé pour les versions actuelles).
5. **Gmail, Drive, Agenda, Docs, Sheets.** Sur l'iPhone, la page « Quick setup for personal use » de Google Cloud (`https://console.cloud.google.com/auth/overview/personal?apis=ws,wsmcp,tasksmcp&clientType=web&isAgent=true`), dans un projet **neuf** : client « Web application », retour autorisé `https://antigravity.google/oauth-callback`. Puis sur le serveur, `nano ~/.gemini/config/mcp_config.json` (l'identifiant et le secret du client s'y tapent là, jamais ailleurs), `chmod 600` :
   ```json
   {
     "mcpServers": {
       "gmail":    { "serverUrl": "https://gmailmcp.googleapis.com/mcp/v1",    "oauth": { "clientId": "IDENTIFIANT", "clientSecret": "SECRET" } },
       "drive":    { "serverUrl": "https://drivemcp.googleapis.com/mcp/v1",    "oauth": { "clientId": "IDENTIFIANT", "clientSecret": "SECRET" } },
       "docs":     { "serverUrl": "https://docsmcp.googleapis.com/mcp/v1",     "oauth": { "clientId": "IDENTIFIANT", "clientSecret": "SECRET" } },
       "sheets":   { "serverUrl": "https://sheetsmcp.googleapis.com/mcp/v1",   "oauth": { "clientId": "IDENTIFIANT", "clientSecret": "SECRET" } },
       "calendar": { "serverUrl": "https://calendarmcp.googleapis.com/mcp/v1", "oauth": { "clientId": "IDENTIFIANT", "clientSecret": "SECRET" } },
       "jarvis":   { "serverUrl": "https://ADRESSE-DU-SERVEUR/mcp" }
     }
   }
   ```
   Dans `agy` : `/mcp`, chaque serveur, « Authenticate », l'adresse sur l'iPhone, le code recollé. Pour `jarvis` : la page d'accord affiche 4 chiffres, l'accord se donne dans l'app JARVIS. Un client Google laissé en mode « test » redemande la connexion chaque semaine (règle générale de Google, à vérifier sur ce montage).
6. **iPhone** : Safari, `https://antigravity.google.com`, le même compte Google, choisir la machine ; « Sur l'écran d'accueil » pour les notifications.
7. **Contrôle** : `free -m | sed -n '1,2p'` et `ps -o rss,cmd -C agy` (la mémoire prise par `agy` n'est donnée par aucune page : à mesurer et à noter ici).

**Service permanent (facultatif, pas vérifié)** : `agy remote-control start --name "serveur-jarvis"`, `agy remote-control status`, journal `journalctl --user -u antigravity-cli-daemon -n 50`. La documentation ne dit pas si, dans ce mode, chaque commande peut être validée depuis le téléphone ; en mode sans écran, `agy` refuse ce qui demande un accord. Le chemin sûr reste `tmux` + `/remote-control`.

**Variante bureau** (s'il prend un Mac ou un PC) : app Antigravity 2.33.0 ou plus, « Connect to SSH Host… », `AllowTcpForwarding yes` dans `sshd_config`, composant posé dans `~/.antigravity-hub-server/` du serveur (mémoire prise : non documentée, à mesurer avant de l'adopter sur 3,8 Go).

## Retour arrière

```
sudo -iu gemini agy remote-control stop
loginctl disable-linger gemini
pkill -u gemini ; deluser --remove-home gemini ; rm /etc/sudoers.d/gemini
```
Puis lui : retirer la clé de déploiement (GitHub), supprimer le client OAuth (Google Cloud), retirer « Antigravity » des assistants reliés (JARVIS, Réglages), et dans son compte Google, « Applications tierces », retirer l'accès.

## Sources (lues le 1/12/2026)

- Google : `antigravity.google/docs/` (`remote-control`, `ssh`, `install?tab=cli`, `getting-started?tab=cli`, `cli/reference`, `permissions`, `settings`, `models`, `mcp?tab=cli`, `rules`, `plans`) ; `developers.google.com/workspace/guides/configure-mcp-servers` ; `codelabs.developers.google.com/google-workspace-mcp-antigravity`.
- Tiers (moins sûrs) : enjoy.dev (SSH, 18/11/2026), alphasignal.ai, maude.pilotdev.fr et aiserver.ee (CLI sur un serveur ; ce dernier rapporte un compte désactivé en juin 2026 après un usage d'`agy -p` par des scripts sans personne devant : ne pas mettre `agy` dans une routine).
