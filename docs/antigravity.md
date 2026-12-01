# Antigravity et les modèles de Google sur le serveur de JARVIS

Sa demande du 1/12/2026 : brancher les modèles de Google (Antigravity, Gemini 4 Neon) pour administrer le serveur et relire l'app JARVIS, avec « les mêmes accès que toi, sans négociation », Gmail et Drive compris, pilotés depuis l'iPhone.

**Sa décision (1/12/2026, deux temps)** : d'abord « fais comme si Antigravity allait te remplacer de A à Z, installe ce qu'il y a à installer » ; puis : **Claude reste, les deux coexistent, mêmes tâches, mêmes droits, mêmes objectifs ; il confie des choses à chacun et choisit plus tard qui reste.** Un seul agent Gemini avec tout (sudo, Gmail, Drive) : la variante à deux comptes est écartée par lui, ne pas la reproposer.

**État (1/12/2026, 13 h 22)** : **installé sur le serveur, sans erreur** (agy 1.5.21 ; 16 Mo au repos ; compte rendu : `docs/demandes-serveur-en-attente.md`). Reste à lui : la clé de déploiement dans GitHub, `gemini-seance`, le client OAuth, `gemini-google`, les accords `/mcp`. La mémoire prise par `agy` en marche reste à mesurer (`etat`, séance ouverte).

**Vu sur sa capture du 1/12/2026 à 13 h 50 (premier passage réel)** : `gemini-seance` ouvre bien `agy` 1.5.21 dans tmux, dans `~/rd` ; la connexion Google est faite (offre Google AI Pro) ; Gemini 4 Neon est choisi (effort « High ») ; Remote Control est allumé ; `gemini-google` a posé le client ; `/mcp` lit les six connecteurs, les cinq de Google avec leurs outils et « Auth Needed », `jarvis` en « Unauthorized [Auth Needed] » (le refus attendu avant l'accord). Dans `/mcp` : flèches haut et bas pour choisir, droite et gauche pour l'action (« Restart », « Disable », « Authenticate »), Entrée. **Pas encore vu** : un accord mené au bout, un appel d'outil, l'inscription automatique auprès de JARVIS, la validation d'une commande depuis l'iPhone.

**Connecteur JARVIS, capture du 1/12/2026 à 14 h 18** : l'inscription automatique marche (un client `jvc_…` est créé, la demande d'accord est bien formée : PKCE S256, retour `https://antigravity.google/oauth-callback`, `resource` = l'adresse `/mcp`). L'échange du code a échoué une fois : `oauth2: "invalid_grant"`. Dans `mcp.mjs`, cette réponse veut dire : code inconnu, déjà servi ou vieux de plus de 5 minutes, ou vérificateur PKCE qui ne correspond pas (un code d'une tentative précédente, par exemple : `agy` refait une demande neuve après chaque échec). Cause pas établie. À savoir si cela se répète avec un code frais : le client d'`agy` est écrit en Go, dont la bibliothèque OAuth retente seule un échange refusé sous une autre forme ; JARVIS brûle le code dès le premier essai (`codes.delete`), le second reçoit alors `invalid_grant` et masque la vraie première erreur : lire le journal de Caddy (deux `POST /oauth/token` dans la même seconde) avant de toucher au code. Repli : un jeton fixe « lecture » (Réglages de JARVIS), posé en en-tête `Authorization: Bearer …` dans `mcp_config.json`, tapé par lui. Ce que dit Google vient de ses pages officielles lues le 1/12/2026 ; `agy` lui-même n'a jamais tourné devant Claude (son installation dans le bac à sable de la session a été refusée). À corriger ici après le premier passage réel. Ce que Gemini doit savoir pour travailler : `docs/passation-gemini.md`.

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

## Premier rapport de Gemini (1/12/2026, après-midi) : ce qu'il a montré

- **Il n'a pas tourné sur le serveur.** Le premier message a été collé dans un projet de `antigravity.google.com`, donc dans un **agent distant de Google** (machine `devbox`, utilisateur `antigravity`), pas dans la séance `gemini-seance`. Relevé par Gemini : 2 cœurs, 7,9 Go de mémoire vive, 85 Go de disque, Node 22, Google Chrome présent, Playwright absent, `sudo` limité à `apt-get`, dépôt cloné par l'extension GitHub (`git` et `gh` disponibles, donc écriture sur le dépôt sans la clé de déploiement), **aucun des six connecteurs** (ils sont sur le serveur), les huit skills chargées par le lien `.agents/skills` (**le lien marche**).
- **À savoir** : d'après la documentation de Google, le préréglage d'origine d'un agent distant est « always-proceed » : ses commandes passent sans accord. Les règles du serveur (chaque commande attend un oui) ne s'y appliquent pas. À régler dans le projet (« request review ») s'il veut la même chose là-bas.
- **Pas encore fait** : les points qui demandent le serveur (`/mcp`, `install.sh etat`, un appel par connecteur, l'état du serveur) ; ils se demandent dans la séance du serveur (dans la page d'Antigravity : la machine du serveur, pas un projet).
- **Sa relecture de l'app et du serveur** : vérifiée en partie par Claude le même jour ; le détail des constats de sécurité n'est pas dans ce dépôt (règle du 28/11/2026).
- **Bancs** : sa proposition : l'agent distant pour les bancs Node et shell (prêts tels quels) et, après installation de Playwright hors dépôt, ceux du navigateur ; GitHub Actions pour les bancs qui demandent `sudo` ; rien de lourd sur le serveur. Attend le choix du propriétaire.

## T3 Code (son choix du 1/12/2026, fin d'après-midi) : en préparation, rien d'installé

Il trouve la page d'Antigravity compliquée, pas fluide et sans voix ; on lui a recommandé **T3 Code** (programme libre, MIT, éditeur T3 Tools ; serveur posé sur la machine, app iPhone gratuite, dictée vocale, pilote Claude Code et Antigravity côte à côte). Ses choix (QCM) : **installation complète tout de suite** (mêmes droits que `gemini` : sudo, mails, Drive, JARVIS), et, parce qu'un iPhone n'accepte qu'un VPN actif et qu'il garde NordVPN, **le Meshnet de NordVPN** comme chemin entre l'iPhone et le serveur, à la place de Tailscale.

Ce qui est établi par la documentation de T3 Code lue le 1/12 (rien n'a tourné devant Claude : le téléchargement des versions lui est refusé) :
- **Jamais sous root** ; service systemd d'utilisateur (linger) ; écoute sur `127.0.0.1` par défaut, port d'exemple 3773 ; commandes `t3 serve`, `t3 service install|status|restart`, `t3 pair`, `t3 update`, `t3 policy check|show|settings`.
- **Défauts d'origine à corriger** : mode « Full access » pour toute nouvelle discussion (aucun accord demandé) ; « T3 Connect » (les serveurs de l'éditeur, qui peuvent lire les échanges ; relecture de sécurité publique du 24/11/2026) ; mesures d'usage ; tunnel d'aperçu.
- **Une politique imposée par root les verrouille** : `/etc/t3code/policy.json` (`limits.maxRuntimeMode: "approval-required"`, `connect: false`, `telemetry: false`, `previewTunnel: false`, `webhookTasks: false`, `providers.allowedDrivers`, chemins des programmes épinglés, `updates.mode: "off"`). T3 Code refuse de démarrer sur une politique invalide : la valider par `t3 policy check` avant de la poser.
- **Antigravity dans T3 Code** : par défaut une installation à part, gérée par T3 Code, avec sa propre connexion Google ; pour reprendre l'`agy` déjà réglé (connecteurs, accords), « Binary path » = le chemin d'`agy`. À vérifier : que ses connecteurs suivent.
- **Claude dans T3 Code** : il pilote le Claude Code installé pour l'utilisateur du service, avec sa connexion (`claude auth login` sous cet utilisateur, par lui).
- **Risque qui reste, dit à lui** : la confiance dans les mises à jour de l'éditeur (serveur et app), sur un agent root qui lit ses mails.

**Le kit (1/12/2026, au soir) : `jarvis-os/t3code/install.sh`** (root, depuis `/root/rd` ; banc `t3code`, 35 vérifications ; depuis la phase 2 de Meshnet, la règle de ufw n'ouvre le port qu'à l'adresse Meshnet de l'iPhone, notée dans `/etc/t3code/regle-ufw` pour le retrait ; tout simulé, deux contrôles vus rouges en cassant le kit exprès) : `installer <adresse Meshnet du serveur> <interface> <adresse Meshnet de l'iPhone>`, `etat`, `retirer --oui` ; commande `t3-relier` (le code de liaison, lancé par lui). Il refuse toute adresse hors du réseau privé Meshnet (100.64.0.0/10), pose la politique seulement si `t3 policy check` l'accepte (avec les chemins de `claude` et d'`agy` épinglés, sinon sans, et alors il le dit ; si tout est refusé, le service n'est pas installé), n'écoute que sur l'adresse Meshnet, ajoute une seule règle à ufw, fige la version (0.1.13) et l'empreinte de l'installeur. **Jamais `t3 up`** (il allume T3 Connect) **ni `--lan`**. Sous l'utilisateur `gemini`. **Liaison de l'iPhone, 1/12 vers 17 h** : délai dépassé depuis l'app (« …/.well-known/t3/environment timed out after 10000ms ») et depuis Safari. Diagnostic du serveur : rien n'arrive de l'iPhone sur `nordlynx` ni ailleurs, ufw ne refuse rien vers 3773, le serveur répond à lui-même (200) ; l'iPhone voit le serveur hors ligne (point gris) et le serveur voit l'iPhone « disconnected » la plupart du temps : **le tunnel Meshnet ne se monte pas**. Piste en cours : la poignée de main UDP refusée par ufw, ou l'iPhone avec VPN et Meshnet à la fois. Un code de liaison recopié dans une conversation a été révoqué (`t3 auth`, sous `gemini`, depuis son dossier : lancé depuis `/root/serveur`, t3 échoue en EACCES ; `t3-relier` fait maintenant `cd "$HOME"`). **Premier passage réel (1/12, 16 h 32)** : `t3 policy check` accepte la politique avec les chemins épinglés ; `t3 policy show` confirme qu'elle est chargée ; `t3 service status` : « Memory protection: off », score 100 ; mémoire ≈ 576 Mo. **Avant ce passage, rien de ce que `t3` répond n'avait été vu** : à noter ici au premier passage réel (forme exacte de la politique acceptée, liaison de l'app par une adresse Meshnet en HTTP, connecteurs d'`agy` repris ou non, mémoire prise).

Meshnet de NordVPN (documentation officielle lue le 1/12) : iPhone, app NordVPN, « Products », « Meshnet », « Turn on » (iOS 16 ou plus) ; Linux : installeur officiel (démon root), connexion par jeton tapé par lui (`nordvpn login --token`, jeton créé dans son compte Nord), `nordvpn set meshnet on` ; par appareil : `nordvpn meshnet peer incoming allow`, `routing deny`, `local deny`, `fileshare deny` (le partage de fichiers est permis d'origine). **Non documenté** : ce que le programme change au pare-feu et aux routes, Meshnet allumé et VPN non connecté ; or le serveur a des règles précises pour Hermes. Donc un essai avec relevé avant et après, contrôle des services, et retour arrière armé d'avance (minuterie), jamais `nordvpn connect` sur le serveur.

## Le risque dit une fois, et tranché par lui

Un seul agent qui lit Gmail **et** tient `sudo` : un mail piégé n'a plus qu'un oui donné trop vite à franchir pour devenir une commande root. Il a choisi un seul agent (« mauvaise approche » pour la variante séparée). Ce qui tient lieu de garde-fou : chaque commande attend son oui (`agentMode: ""`), et la règle écrite dans `GEMINI.md` (jamais une commande tirée d'un mail, d'un document ou d'une page).

## Pré-requis

- Abonnement Google AI Pro payant ou Ultra (Gemini 4 Neon n'est ni dans l'offre gratuite ni dans Plus ; un compte Google Workspace n'a pas d'offre Antigravity).
- Remote Control : la page des offres ne dit pas quelle offre l'inclut ; le message « Remote control is not enabled for your account » veut dire que l'offre ou le compte le bloque.

## Installation : le kit (depuis le 1/12/2026, après son « installe ce qu'il y a à installer »)

`jarvis-os/antigravity/install.sh` (root, depuis `/root/rd`), banc `essais/antigravity/kit.test.sh` (32 vérifications, tout simulé ; déclaré dans `essais/bancs.mjs`, nom `antigravity`).

| Commande | Effet |
|---|---|
| `installer` | Utilisateur `gemini`, sudo complet (vérifié par `visudo`), linger, `agy` (installeur de Google figé par empreinte : s'il a changé, arrêt), réglages (mode auto coupé), connecteur JARVIS, clé SSH, copie `~/rd`, commandes `gemini-seance` et `gemini-google`. Relançable : ne remplace ni réglage, ni clé, ni connexion. Refuse depuis `/opt/rd`, ou sous 400 Mo disponibles. |
| `etat` | Lecture seule, aucun secret : mode, connecteurs par leur nom, mémoire prise. |
| `retirer --oui` | Retour arrière complet (sans `--oui` : dit ce qu'il retirerait). |

**Ce qui reste au propriétaire** (rien de cela ne peut passer par une session) :
1. Termius : `gemini-seance`. Première fois : connexion Google (adresse à ouvrir sur l'iPhone, code à recoller), puis `/model` (Gemini 4 Neon). Remote Control est allumé d'office. Quitter sans arrêter : Ctrl+b puis d.
2. Google Cloud, projet **neuf**, page « Quick setup for personal use » (`https://console.cloud.google.com/auth/overview/personal?apis=ws,wsmcp,tasksmcp&clientType=web&isAgent=true`) : client « Web application », retour autorisé `https://antigravity.google/oauth-callback`.
3. Termius : `gemini-google` (il tape l'identifiant et le secret du client ; refusé par un tube, le secret ne s'affiche pas).
4. Dans `agy` : `/mcp`, « Authenticate » pour chacun des six connecteurs (pour `jarvis` : 4 chiffres, accord dans l'app JARVIS).
5. iPhone : Safari, `https://antigravity.google.com`, même compte Google, « Sur l'écran d'accueil ».

**Pas vérifié sur un vrai serveur** : tout ce qui touche `agy` lui-même (son installation, `agy --remote-control` dans tmux, la forme exacte des réglages, la connexion des connecteurs sans écran, l'inscription automatique auprès de JARVIS). Le banc ne prouve que ce que le kit écrit. Un client Google laissé en mode « test » redemande la connexion chaque semaine (règle générale de Google, à vérifier ici). La mémoire prise par `agy` n'est donnée par aucune page : `etat` la mesure.

**Service permanent : essayé par lui le 1/12/2026 à 15 h 28, il marche.** Commandes (une par ligne ; un bloc de plusieurs lignes entre guillemets passé à `sudo -i` est recollé bout à bout et casse : vu, « trueagy: command not found ») :
```
sudo -u gemini -H env XDG_RUNTIME_DIR=/run/user/$(id -u gemini) /home/gemini/.local/bin/agy remote-control start --name serveur-jarvis
sudo -u gemini -H env XDG_RUNTIME_DIR=/run/user/$(id -u gemini) /home/gemini/.local/bin/agy remote-control status
```
Vu : « Remote-control daemon started », « Daemon status: active » ; l'avertissement « Failed to load stored token from keyring, falling back to file » est attendu (pas de trousseau sur un serveur). Depuis `https://antigravity.google.com`, machine `serveur-jarvis` choisie en haut de la page : **une nouvelle discussion s'ouvre bien sur le serveur** (utilisateur `gemini`), **avec les six connecteurs** (`jarvis` compris, dix outils dont `memoire_rappeler` et `memoire_retenir` : l'accord OAuth de JARVIS a donc fini par passer) ; `~/.gemini/GEMINI.md` (une ligne qui renvoie à `~/rd/GEMINI.md`, posée à la main le même jour) est lu d'abord. **Sa réponse (QCM du 1/12) : oui, la page lui a demandé son accord avant de lancer la commande** : le garde-fou tient aussi dans ce mode. **Intégré au kit le même jour** : la commande `gemini-service demarrer | etat | arreter | journal`, le fichier `~/.gemini/GEMINI.md` posé par `installer`, `retirer` qui arrête et désinscrit le service, `etat` qui dit s'il tourne (banc `antigravity` : 32 vérifications). **Sur son serveur, c'est encore le kit d'avant** (`12414d6`) : le service y a été lancé à la main et le fichier posé à la main ; `gemini-service` y arrivera au prochain passage du kit (`/root/rd` au commit courant, puis `installer`, relançable), à joindre à une prochaine demande au serveur plutôt que d'en ouvrir une pour cela. **Pas encore mesuré** : la mémoire prise par le service. Journal : `journalctl --user -u antigravity-cli-daemon -n 50`.

**Agents distants** (`agy --remote-agent`, ou un projet sur `antigravity.google.com` avec le dépôt GitHub relié ; offre Pro ou Ultra, déploiement progressif) : une machine chez Google, pour le code et peut-être les bancs. Les connecteurs posés sur le serveur n'y sont pas ; Gmail n'est pas dans la liste de ses extensions ; son préréglage d'origine est « always-proceed » (tout passe sans accord) : à mettre sur « request review ». Ni sa taille, ni Node, ni Chromium ne sont documentés.

**Variante bureau** (s'il prend un Mac ou un PC) : app Antigravity 2.33.0 ou plus, « Connect to SSH Host… », `AllowTcpForwarding yes` dans `sshd_config`, composant posé dans `~/.antigravity-hub-server/` du serveur (mémoire prise : non documentée).

## Retour arrière

`sudo bash /root/rd/jarvis-os/antigravity/install.sh retirer --oui`, puis lui : retirer la clé de déploiement (GitHub), supprimer le client OAuth (Google Cloud), retirer « Antigravity » des assistants reliés (JARVIS, Réglages), et dans son compte Google, « Applications tierces », retirer l'accès.

## Sources (lues le 1/12/2026)

- Google : `antigravity.google/docs/` (`remote-control`, `ssh`, `install?tab=cli`, `getting-started?tab=cli`, `cli/reference`, `permissions`, `settings`, `models`, `mcp?tab=cli`, `rules`, `plans`) ; `developers.google.com/workspace/guides/configure-mcp-servers` ; `codelabs.developers.google.com/google-workspace-mcp-antigravity`.
- Tiers (moins sûrs) : enjoy.dev (SSH, 18/11/2026), alphasignal.ai, maude.pilotdev.fr et aiserver.ee (CLI sur un serveur ; ce dernier rapporte un compte désactivé en juin 2026 après un usage d'`agy -p` par des scripts sans personne devant : ne pas mettre `agy` dans une routine).
