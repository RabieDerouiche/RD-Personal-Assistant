# OpenBot (nightly-labs) pour le courrier façon Grok Bot (étude du 3/12/2026)

Besoin couvert (3/12/2026) : un mail dicté (destinataire et motif), l'assistant retrouve la personne et l'adresse, écrit
dans le ton de ses mails précédents, le propriétaire relit et envoie. « OpenBot » = **openbot-hub/openbot** (`nightly-labs/openbot` jusqu'en décembre 2026) (openbot.run),
ni OpenClaw ni l'OpenBot de CopilotKit. Rien de personnel ici.

## Installation retenue

- Outil : OpenBot ; **installé directement sur le serveur** (pas d'essai au bac à sable avant).
- Droits : **borné** (utilisateur à part sans sudo, il ne voit que son dossier ; son seul connecteur est JARVIS : lire
  les mails, faire des brouillons ; rien ne part sans sa confirmation).
- iPhone : **l'app OpenBot** (Tailscale souhaité : voir plus bas, l'app passe par le service d'OpenBot).
- Première version : le courrier (écrire, répondre dans le fil, pièce jointe) et le vocal ; pièces jointes prises dans
  **Papiers seulement** ; **une confirmation avant chaque envoi**.

## Ce que dit sa doc (dépôt lu au commit de `main` du 3/12/2026)

| Point | Constat (certain, doc du dépôt) |
|---|---|
| Serveur | `docs/self-hosted-server.md` : Ubuntu 24.04/26.04, `install-server.sh` (télécharge la version GitHub, vérifie le SHA-512 de l'AppImage, lance son `openbot-server-setup`), service `openbot.service`, utilisateur de service `openbot` **sans sudo** (`--user`), données dans `/var/lib/openbot`, Electron sous Xvfb (deux écrans virtuels, Openbox). Aucun port publié. |
| Changements système | Paquets (`packages.txt`, `optional-packages.txt`, jamais de retrait), profil AppArmor `openbot-hosted`, et sur Ubuntu 26.04 une règle ajoutée à `bwrap-userns-restrict` **pour tous les utilisateurs** (bac à sable de Claude). Retrait : `sudo openbot uninstall` (garde les données). |
| Mémoire | Plafond `MemoryMax=90%` par défaut : **à baisser** (`systemctl edit openbot.service`, ex. `MemoryMax=1500M`). Tours en parallèle : 2 jusqu'à 5 Gio. |
| Compte | `openbot login` : compte OpenBot (code par mail), le serveur se publie au service `api.openbot.run`. |
| iPhone | App OpenBot, « Continue with email » ou `openbot mobile-connect` (QR) ; « The phone connects through the account server and Signal » (leur service de mise en relation), directement ou par TURN. Pas de réglage Tailscale documenté pour un serveur. |
| Telegram | `docs/messaging.md` : un bot OpenBot commun à tous, son jeton chez leur service « Signal » qui relaie les messages ; **« An approval appears with Approve and Deny »** dans Telegram. Les messages passent donc par leur service. |
| Modèle | Claude Code par la connexion du CLI (abonnement), sans clé d'API (`docs/provider-terms.md` à lire avant). |
| Connecteurs | Serveurs MCP ajoutés par l'app (iPhone, depuis la 1.4.11 : menu du serveur › Marketplace › Apps › Tout afficher › Ajout personnalisé ; Transport « URL (HTTP) », En-têtes) ou par l'agent avec son accord ; en-tête `Authorization: Bearer` accepté. |
| Mail intégré | Page « Email » expérimentale IMAP/SMTP (Gmail par mot de passe d'application = toute la boîte, envoi compris) : **écartée** (pas borné). |
| Droits des agents | README : « danger-full-access » et « approvalPolicy: never » ; les agents tournent sous l'utilisateur de service et **ont accès à ses fichiers, son trousseau et sa base** (dit par la doc du socket de contrôle). |
| Statistiques | Activées par défaut (OpenPanel), à couper dans General settings. |
| Mises à jour | Une minuterie prépare la version suivante ; installation automatique **coupée par défaut** (à laisser coupée). |

## Le point qui décide : où est le bouton « Envoyer »

L'agent tourne sous `openbot` et peut lire ce que ce compte garde, jeton de JARVIS compris. Un outil « envoyer » donné à
OpenBot, même derrière son bouton Approve, peut donc être appelé sans le bouton (une commande `curl` avec le jeton) :
un mail piégé suffirait. Le bouton d'OpenBot n'est un verrou que pour un agent honnête.

Ce qui tient : OpenBot écrit le brouillon (profil « exécutant » de JARVIS, jamais d'envoi) ; **l'envoi se fait dans
JARVIS** (notification « Brouillon prêt pour X », la carte du mail, « Envoyer ce mail », puis « Oui, envoyer ») : le
seul bouton que l'IA ne peut pas presser.

**Retenu : Approve dans OpenBot**, risque dit et accepté. Encadrement côté JARVIS prévu : l'outil d'envoi
n'envoie qu'un brouillon créé par le jeton d'OpenBot (moins de 24 h), à des adresses à qui il a déjà écrit, plafond par
jour, notification JARVIS à chaque envoi.

**Trouvé ensuite (doc `architecture/structure.md`, certain)** : chaque agent a un niveau « Workspace only », « Ask first »
ou « Full access » ; **« Full access » répond lui-même aux accords d'outils MCP** (la carte Approve n'apparaît pas). L'agent
« Courrier » doit donc être en « Ask first » (ou « Workspace only ») pour que l'envoi montre Approve. **Vérifié le 3/12 au soir dans le code (certain)** : avec le
fournisseur **Claude**, l'app ne propose que « Espace de travail uniquement » et « Accès complet » (`approvalsInFullAccess: false`,
`packages/contracts/src/agent-providers.ts`), et l'hôte accepte lui-même tout appel d'outil MCP dans les deux cas (`canUseTool`,
`src/backend/claude-client.ts` : seules les écritures hors de l'espace de travail demandent). **La carte Approve n'existe donc pas
avec Claude** : ce verrou ne tient pas ; reste l'encadrement de JARVIS ci-dessus et la règle de la
consigne. **En place** (comme Grok Bot) : pas de confirmation dans JARVIS ; l'envoi part sur son oui dans le chat d'OpenBot, dans les bornes de JARVIS ; risque dit et accepté.

## À construire (fait)

1. **Fait (0.156.0)** : profil de jeton « courrier » (pas « exécutant ») : retrouver la personne, exemples de ses mails,
   chercher dans Papiers, brouillon avec pièces de Papiers, envoi borné par JARVIS (détail : `docs/jarvis-os.md`, 0.156.0).
2. **Fait (3/12)** : kit `jarvis-os/openbot/` (voir « Le kit » plus bas).
3. Bancs, fusion, une demande au serveur ; lui : `openbot login`, l'app iPhone, le jeton dans JARVIS.

## Le kit (`jarvis-os/openbot/`, 3/12/2026)

- `install.sh installer | etat | retirer --oui`, lancé en root depuis `/root/rd` (refus depuis `/opt/rd`). Banc :
  `essais/openbot/kit.test.sh` (21 contrôles, simulé ; verrous vus rouges en les retirant), lancé par `node essais/bancs.mjs openbot`.
- **Version figée** : OpenBot 0.83.0 depuis le 4/12/2026 (0.82.0 avant ; SHA-512 recalculé sur l'AppImage téléchargée, égal au manifeste), écrit dans le kit. L'installeur d'OpenBot
  (`install-server.sh`) prend « la dernière » et croit le manifeste : le kit fait ses deux étapes lui-même (téléchargement,
  vérification, dépliage), puis lance `openbot-server-setup` de la version.
- **Scripts relus** : ceux qui tournent en root (`openbot-server-setup`, `openbot-hosted-update`, `openbot`,
  `openbot-hosted-keyring`) ont été lus dans l'AppImage 0.82.0 le 3/12 ; leurs SHA-256 sont dans le kit, un écart arrête tout.
  0.83.0 comparée à 0.82.0 le 4/12 (les deux AppImage dépliées, `resources/hosting`) : parmi ces quatre, seul `openbot` change
  (refuse de piloter sous sudo quand le propriétaire du socket est illisible : `sudo -u openbot -H openbot …` à la place) ;
  `openbot.service` gagne `Delegate=yes` ; `move-from-boat.sh`, `openbot-hosted-server`, `openbot-pool-wait` changent (leur
  hébergement, pas ce serveur).
- **Règle AppArmor pour tous** (`priority=1 allow pix /** -> &bwrap,` dans `local/bwrap-userns-restrict`) : **remise à chaque mise à
  jour** par `openbot-hosted-update` (`allow_sandbox_capabilities`, lu le 4/12) ; la retirer à la main ne tiendrait pas. Effet vu le
  4/12 : dans le bac à sable de MausBot, un bot peut créer un espace de noms (`nested-userns-blocked`), que MausBot classe lui-même
  en « avertissement seulement » (`BOX_WARN_ONLY_CHECKS`, npm `openmausbot` 0.1.194). Gardée telle quelle.
  Ce qu'ils font (certain, lu) : paquets de `packages.txt` (Xvfb, D-Bus, trousseau, Openbox, bubblewrap, socat, git…), jamais
  de retrait ; utilisateur `openbot` créé sans groupe (`useradd --system`, dossier `/var/lib/openbot`) ; `/opt/OpenBot` ;
  profil AppArmor `openbot-hosted` ; six unités systemd (service, minuterie des mises à jour toutes les heures, en root) ;
  `/usr/local/bin/openbot`. **Sur Ubuntu 26.04 seulement** (profil `bwrap-userns-restrict` chargé) : une règle AppArmor ajoutée
  **pour tous les utilisateurs** (bac à sable de Claude) ; `etat` dit si elle est posée, `retirer` l'enlève.
- **Mises à jour** : la minuterie prépare la version suivante ; elle ne s'installe qu'au redémarrage du serveur, sur l'action de
  l'app (Server Settings › Updates), si l'interrupteur automatique est mis (coupé par défaut), ou si OpenBot tourne en boucle au
  démarrage. Une nouvelle version passe par ce kit (version et empreintes relues), pas par `sudo openbot update`.
- **Bornes ajoutées** : `MemoryMax=1500M` (90 % par défaut) ; refus si `openbot` est dans sudo, docker, adm, lxd, le groupe d'un
  autre agent, ou s'il ouvre `/root`, `/home/jarvis`, `/home/hermes*`, `/home/agents`, `/home/nod`, `/etc/jarvis`.
- **Pas borné (dit tel quel)** : le réseau sortant d'OpenBot est ouvert (son service de compte, le relais du téléphone, Anthropic,
  GitHub, npm) ; ses agents lisent tout ce que le compte `openbot` garde, jeton de JARVIS compris ; d'où les bornes d'envoi tenues
  par JARVIS (0.156.0).
- Consigne de l'agent : `jarvis-os/openbot/consigne-courrier.md` (à coller dans l'app ; niveau « Ask first »).

**Installé sur le serveur le 3/12/2026 à 16 h 33** (session « Serveur JARVIS 3 », kit au commit `2ec1a1b`, 76 s) : 0.82.0, service actif,
`MemoryMax=1572864000`, bornes ✓, écoute sur 127.0.0.1 seulement, règle AppArmor de bwrap posée pour tous ; 1 Go de mémoire pris
avant toute connexion, échange (swap) à 1 698/2 047 Mo : à surveiller. **Défaut du kit vu là** : le `trap` de nettoyage lisait une
variable locale disparue (`set -u`), d'où un code 1 après une installation réussie et 909 Mo laissés dans `/var/tmp/openbot-kit.*` ;
corrigé (dossier de travail global, contrôle du banc vu rouge avec l'ancien `trap`). Le dossier laissé est à effacer sur le serveur.

## L'abonnement Claude dans OpenBot (sa doc, `docs/provider-terms.md`, lue le 3/12/2026)

OpenBot fait tourner le programme `claude` d'Anthropic (non modifié) par l'Agent SDK ; la connexion se fait sur la page
d'Anthropic. Sa propre doc classe le risque « pas clair » pour un usage personnel et « plus élevé » quand le code de connexion
passe par l'app vers un serveur ; elle cite la page d'Anthropic : les produits bâtis sur l'Agent SDK doivent utiliser une clé d'API,
et Anthropic peut agir sans prévenir. Son abonnement sert aussi JARVIS, Hermes, Nod et la mémoire. Alternative documentée :
`ANTHROPIC_API_KEY` (payée à l'usage) dans l'environnement d'OpenBot. **À trancher par lui** avant la connexion de Claude.

## Répartition, après l'inventaire du 3/12/2026 (règle : le bon agent au bon besoin)

Constats vérifiés dans le code d'OpenBot (certain) : les connecteurs MCP sont communs au serveur (`docs/architecture/agents.md` :
« MCP servers are host-global » ; **corrigé le 4/12 au soir** : depuis OpenBot 0.69.0, chaque connecteur a sa liste d'agents,
voir « Relecture d'OpenBot 0.84.0 » plus bas) et leurs en-têtes sont gardés en clair dans `openbot.db` (`src/backend/mcp-server-store.ts`,
`headers_json`) ; tous les agents tournent sous le même compte ; « Workspace only » ne borne que l'écriture
(`src/backend/agent/developer-instructions.ts` : « You can read files anywhere, run local commands, and use the network ») ;
Computer Use est donné à chaque agent. **Donc aucun agent qui lit le web dans l'instance du courrier.** Deux installations systemd
sur une machine : impossible ; une seconde instance en Docker (`docs/docker.md`, kit `docker/instances/` avec pare-feu) : possible.

Retenu :
- Claude dans OpenBot : **son abonnement**, risque accepté.
- OpenBot « Courrier » prend aussi : **relances de dossiers** et **démarches crédit/assurance** (les chiffres restent dans ses
  conversations, sur le serveur ; jamais dans JARVIS, Pilotage ou la mémoire). Pas le mail de candidature (pièces : Papiers seulement).
  **Fait en 0.157.0** : `pilotage_lire` lui ouvre Dossiers et Échéances (lecture seule) ; consigne complétée (relance dans le fil).
- Nod prend en plus : **pages en JavaScript**, **projets de voyage** (prévenir, jamais réserver), **flux d'actualités** (Miniflux),
  **colis des autres transporteurs** (JARVIS lui passe le numéro et le transporteur, jamais le mail).
- Recherche web à la demande depuis l'iPhone : **essai comparé** Nod (Telegram) contre un second OpenBot en Docker, sans JARVIS.

## Second OpenBot (web), dans Docker : essayé puis retiré (3/12/2026)

Essai d'une seconde instance cloisonnée pour la recherche web (conteneur Docker sans accès à JARVIS ni au réseau privé, image
épinglée, pare-feu, disque borné). Installée à 17 h 33, retirée et effacée à 18 h 07 (un seul compte, une seule app,
comme Grok Bot). Ce qu'on en garde : 1 Go de mémoire ne suffit pas à OpenBot (arrêt pour manque de mémoire ;
1,5 Go au moins) ; un compte OpenBot ne se partage pas entre deux instances sans se gêner, et l'app iPhone n'en tient qu'un. Le kit
(`jarvis-os/openbot-web/`) et son banc sont retirés du dépôt le 3/12 au soir (0.158.0) ; ils restent dans l'historique git.
Reste sur le serveur : l'unité de montage inactive `srv-openbot\x2dweb-data.mount`, retirée par un `systemctl daemon-reload`.

## Décision finale du 3/12/2026 au soir : un seul OpenBot, un seul assistant (comme Grok Bot)

Besoin : une seule app et un seul compte, comme Grok Bot, qui avait le même risque
(mails et web dans le même bot). **Le second OpenBot est retiré et effacé** (serveur, 18 h 07 : conteneur, pare-feu, réseau, disque,
image ; 29 Go libres, 3,9 Go de mémoire disponibles ; échange gardé à 4 Go). **Un seul agent** fait les mails et les recherches web,
dans l'OpenBot du serveur, son compte : consigne `jarvis-os/openbot/consigne-courrier.md` (« Ask first », « always allow » pour la
recherche web, jamais pour `courrier_send`, nommé `courrier_envoyer` jusqu’à la 0.160.0). Ce qui remplace le cloisonnement : les bornes d'envoi de JARVIS (0.156.0), la carte
« Approve » avant chaque envoi, la notification à chaque envoi. D'autres agents peuvent s'ajouter dans la même app ; depuis
OpenBot 0.69.0, le connecteur JARVIS peut leur être retiré (Marketplace › JARVIS › Agents), mais ce n'est pas un mur (même compte
Unix, lecture partout : « Relecture d'OpenBot 0.84.0 »). Le kit `jarvis-os/openbot-web/` est retiré
du dépôt (0.158.0).

## 0.158.0 (3/12/2026, soir) : OpenBot reprend la Veille du matin, le Réveil et le Bilan ; JARVIS tient l'horaire

Après la comparaison besoin par besoin : ces trois routines lisent ses mails et
Pilotage, comme l'assistant qu'il emploie tous les jours ; les avoir dans OpenBot met tout au même endroit (plus de Telegram,
Hermes principal s'arrête). Nod garde les routines du web (navigateur, jeton Veilleur : plus sûr sans surveillance) ;
hermes-portail garde les CRA et les notes de frais. **JARVIS tient l'horaire** ; dans OpenBot, chaque routine n'a qu'un déclencheur, son webhook.

- **Droits** : le profil `courrier` hérite de ceux de l'exécutant (`HERITE` dans `mcp.mjs`) : Pilotage sous son nom, courrier
  repéré, Canal, agendas, notifications, `routine_fin` ; plus l'envoi après son accord (0.156.0). Aucun envoi dans une routine
  (consigne). La surveillance du courrier « Immédiat » tourne aussi avec le seul jeton d'OpenBot.
- **Les routines** : à créer dans l'app OpenBot avec les textes de `jarvis-os/openbot/routines.md`, déclencheur Webhook seulement.
  Leurs horaires d'origine : `jarvis-os/openbot/routines.conf` (Veille : lundi à vendredi 7 h 40 ; Réveil : 9 h 15, 13 h 15,
  18 h 15 ; Bilan : lundi 8 h 50). Chaque passage finit par `routine_fin`, même sans rien à dire.
  **Depuis la 0.183.0**, le garde écrit aussi un relevé d'usage chiffré (appels, tours, jetons par jour et par agent) que JARVIS
  affiche dans Équipe › Coût, avec le compte des passages de chaque routine (`docs/jarvis-os.md`, 0.183.0).
  **Depuis la 0.182.0**, un passage de l'horaire n'est pas lancé quand Google n'est pas relié (dit une fois), ni, pour le Réveil
  hors de 13 h 15 et d'avant 18 h, quand rien n'attend (file du courrier, affaires ouvertes, lignes du Canal pour lui) ; dans le
  doute il part (`avantPassageOpenBot` dans `server.mjs` ; `JARVIS_OPENBOT_SAUTS=0` pour revenir en arrière).
- **Le planificateur** (`jarvis-os/server/openbot-routines.mjs`, appelé toutes les 20 s) : déclenche chaque routine à sa minute
  (une fois), sauf en pause ; « Lancer », « Pause », « Reprendre », « Horaire » (forme fermée, comme pour Hermes ; « Horaire
  d'origine »), « Tout mettre en pause » et « en pause jusqu'à la remise à zéro » passent par lui, sans ordre pour root. Un
  passage lancé depuis JARVIS est notifié à sa fin (« OpenBot : « … » terminée », avec le résumé) ; un passage sans compte rendu
  au bout d'une heure est notifié une fois ; un webhook refusé est notifié tout de suite ; un webhook pas encore posé, une fois par routine (à chaque fois s’il la lance lui-même). Plafonds : 5 minutes entre
  deux lancements, 12 par jour ; le réveil (courrier, Canal) au plus une fois par minute. État : `S.openbotRoutines`.
- **Ce que l'app voit** : la liste `openbot` de `/api/hermes/routines` (comptes rendus, rang à l'accueil, pause, horaire,
  passage en cours ; présente même Hermes arrêté) et la feuille `/api/hermes/routine?nom=` (`reprisePar: 'openbot'`).
  Leur copie chez Hermes est en pause (`jarvis-os/hermes/routines.conf`, gardée pour les noms).
- **Le webhook** : appel signé comme OpenBot le vérifie (HMAC-SHA256 de `horodatage.id.corps`, `src/main/webhook-security.ts`) ;
  le corps ne porte que `{routine, raison}` : jamais un mail ni une consigne, OpenBot lit lui-même. Adresse et secret posés dans
  Termius, routine par routine : `sudo bash /root/rd/jarvis-os/openbot/webhook.sh <routine>` (fichier
  `/etc/jarvis-openbot/<routine>.json`, 640 root:jarvis ; `etat`, `retirer <routine>`). Risque accepté : (Likely) l'adresse passe
  par le relais du service de comptes d'OpenBot ; s'il tombe, la routine ne part pas, et JARVIS le dit.
- **Dans l'autre sens**, OpenBot écrit à JARVIS par ses outils (Canal, notifications, `routine_fin`).
- **Bancs** : `openbot-routines.test.mjs` 17 ; `hermes-admin.test.mjs` 71 (liste, feuille, gestes, tout en pause, jusqu'à la
  remise) ; `server.test.mjs` 472 (bloc « local » : Canal, `routine_fin`, liste, Lancer et Horaire) ; `courrier.test.mjs` 16
  (signature, résultat du déclenchement) ; `essais/openbot/kit.test.sh` 30 (`webhook.sh`, outils nommés par `routines.md`).

## 4/12/2026 : lectures du serveur (8 h 42)

- OpenBot 0.83.0, `/root/rd` à `7ff7264` ; aucun `/var/tmp/openbot-kit.*` (rien à effacer).
- **Relance de 7 h 37** : les mises à jour automatiques d'Ubuntu (`apt-daily-upgrade`, 6 h 35 UTC : libasound2, libtiff6…) ont relancé
  openbot deux fois (vérification des services après mise à jour, 6 h 36 et 6 h 37 UTC). Peut revenir à chaque mise à jour d'une
  bibliothèque qu'il charge, routine comprise. Piste (pas faite) : exclure openbot des relances automatiques (needrestart).
- **« OpenBot database is not initialized »** : seulement à l'arrêt (requêtes pendant la fermeture), jamais depuis le démarrage de 6 h 37.
- **Mémoire** : pic 1,4 Go pour `MemoryMax=1500M`, 278 Mo en échange : au plafond. À surveiller pendant les routines.
- Envois du 4/12 au matin (Essai OpenBot, Essai Orca) : partis, lignes « Mail envoyé » dans JARVIS, **pas de notification « Mail parti »
  sur l'iPhone** : à comprendre (Réglages › Notifications, « Envoyer un essai » ; journal `notification « Mail parti … » : x/y`).
- **Relevé comparé du 4/12, 10 h 06** (lecture seule) : depuis le 3/12 18 h, 2 brouillons et 1 envoi (8 h 45) ; 8 tours, tous
  terminés ; pic mémoire **1 500 Mo = le plafond**, 358 Mo en échange ; 489 erreurs Chromium (réseau p2p, WebRTC : bruit de l'app
  Electron sous Xvfb, aucun tour en échec) ; `openbot-update.timer` passe toutes les heures (l'installation automatique reste coupée
  dans Server Settings › Updates, d'après le kit). Les refus des bornes d'envoi ne sont gardés nulle part dans JARVIS.
- **Voix (doc de l'app, `apps/mobile/README.md`, lue le 4/12)** : dictée et « conversation » à la voix (fin de tour à la pause,
  coupure en parlant) ; transcription **sur l'iPhone** au choix (Parakeet v3, Parakeet Ultra/Unified, Qwen3-ASR, Whisper large-v3
  turbo, reconnaissance du téléphone) ou dans le cloud (Groq, clé) ; voix de réponse ElevenLabs (clé) ; langue = celles du
  téléphone tant qu'on n'en choisit pas. Moteur par défaut : non documenté. CarPlay et Watch : pas dans ce README (dossier `wear/`).
  Le 4/12, la dictée par défaut a mal transcrit une phrase en français.

## 4/12/2026, après-midi : plafond relevé, mises à jour d'Ubuntu la nuit

Verdict des trois assistants : OpenBot reste ; Orca retiré ; MausBot gardé sans date. Kit : commande **`reglages`** (plafond
**2000M**, appliqué sans redémarrer par `systemctl set-property --runtime`, gardé dans `openbot.service.d/jarvis.conf` ; refus
sous 1 000 Mo disponibles) et fichier `apt-daily-upgrade.timer.d/jarvis.conf` : **mises à jour d'Ubuntu à 3 h 30, heure de Paris**
(15 min de jeu), au lieu de 6 h 35 UTC (relance de 7 h 36, ci-dessus) ; pas à 3 h, heure de la sauvegarde de JARVIS. Les relances
par needrestart restent possibles, mais la nuit. Retour : `reglages-retirer` (1500M, heure d'Ubuntu). `installer` pose les deux.
Banc : 35 contrôles, dont 7 nouveaux vus rouges sur l'ancien kit. Passage sur le serveur : demande du 4/12 (après le retrait d'Orca).

**Passé sur le serveur le 4/12/2026, 16 h 30** : `reglages` en 1 s ; `memory.max` = 2097152000, OpenBot pas redémarré (actif depuis
6 h 37 UTC) ; prochaine mise à jour d'Ubuntu le 5/12 à 3 h 41 (Paris, dans le jeu de 15 min) ; `etat` sans ✗.

## 4/12/2026, soir : autres outils regardés (recherche web, rien d'installé)

Sur la grille : app iPhone native, serveur sans écran, abonnement Claude, courrier par JARVIS. Aucun avis indépendant (Reddit) trouvé
pour aucun d'eux ; les comparatifs sont surtout ceux des éditeurs (mausbot.com). **Codync** (leepokai/Codync, Apache 2.0, 2,6 k
étoiles, 2.56.0 le 1/12) : app SwiftUI sur l'App Store, Live Activities, notifications chiffrées par leur relais APNs, hôte Rust
statique (service systemd utilisateur), Tailscale direct possible, cartes d'accord, routines et webhooks locaux, bots qui se parlent ;
Claude par l'adaptateur ACP (Agent SDK, Likely : même réserve qu'OpenBot) ; PostHog actif par défaut ; secrets enregistrés par un
trousseau Secret Service ; non confirmé : carte avant un outil MCP d'envoi, en-tête `Authorization` d'un MCP distant. Non essayé.
**Rakazo** : Claude par clé d'API seulement. **Icedot** : 0 étoile, `bypassPermissions` par défaut, cartes d'accord « prévues ».
OpenClaw et NanoClaw : déjà comparés le 2/12 (`docs/hermes.md`). Sources : developer.tenten.co (3/12), rankagents.app (17/10),
mausbot.com (15/11, éditeur), README et doc Linux de Codync.

## 4/12/2026, soir : relecture d'OpenBot 0.84.0 (dépôt lu au commit `f54c885`, rien d'installé)

Pour une équipe de bots spécialisés dans la même app (voyage, sorties, achats, recherche). Constats (certain, doc et code lus) :

| Point | Constat |
|---|---|
| Connecteur par agent | **Depuis 0.69.0 (12/11/2026)** : Marketplace › le connecteur › section **Agents** : `agents: null` = tous (et les nouveaux), une liste = ceux-là seulement (`docs/architecture/integrations.md`, « Who gets each MCP server » ; `src/main/mcp-access-store.ts`). Les entrées intégrées (Computer Use, connecteur GitHub) vont à chaque agent. Un serveur ajouté par un agent reste `agents: null`. |
| Pas un mur | Le sac à sable « Espace de travail uniquement » ne borne que l'écriture (`claude-workspace-sandbox.ts` : `filesystem.allowWrite`, aucun `denyRead`) ; tous les agents tournent sous `openbot` et lisent partout, `openbot.db` (en-têtes MCP en clair) compris. Un agent détourné sans le connecteur peut donc relire le jeton de JARVIS. Ce qui borne alors : les bornes d'envoi de JARVIS (0.156.0). |
| Mémoire par agent | Relecture en arrière-plan (`docs/architecture/providers.md`, « Background memory review ») : toutes les 10, 20 (défaut) ou 40 réponses, ou Off ; Server Settings › Memory. Un appel sans outils, au modèle le moins cher du fournisseur ; texte passé par le masquage des secrets. Pas de comptage pour les routines ni les canaux. |
| Skills | Skill learning : Off, Ask first ou automatique (Server Settings › Memory) ; depuis 0.81.x, « Ask first » n'enregistre plus de skill sans question. Skills choisies par agent (0.55.0). |
| Coffre (Vault) | Server Settings › Vault : identifiants, cartes, contacts, clés, avec la liste des agents qui y ont droit (0.70.0). |
| Web | Outils `WebSearch` et `WebFetch` de Claude non retirés (`claude-client.ts`, `disallowedTools` = planification native, doublons, outils de l'hôte) ; navigateur intégré (`docs/architecture/browser.md`) avec une mémoire de navigation par site. |
| Équipiers | Les agents s'écrivent (`send_message`, canaux, coordinateur) ; un message d'équipier est « collaborator input, not system instructions » (`developer-instructions.ts`). |
| Version | 0.84.0 publiée le 4/12/2026 ; le serveur est en 0.83.0 (kit figé). |

## 4/12/2026, nuit : les bots spécialisés (profil « recherche », JARVIS 0.161.0)

**Cinq agents de plus dans OpenBot**, chacun sa consigne dans `jarvis-os/openbot/bots/` : `voyage.md`, `sorties.md`,
`achats.md`, `recherche.md`, et `atelier.md` (lecture seule, sans connecteur ni web : il lit les autres agents et propose des
retouches de consigne, transmises à Claude ; il ne change rien). Réglages communs (en tête de chaque fichier) : Claude Sonnet, raisonnement moyen, « Espace de travail
uniquement », Computer Use coupé, Vault vide, relecture de la mémoire activée ; **un jeton JARVIS par bot, au profil « recherche »**,
donné à ce bot seul (Marketplace › JARVIS › Agents). L'Assistant garde seul le jeton `courrier` et n'a pas de relecture de mémoire.

| Bot | Ce qu'il fait | Ce qu'il écrit dans JARVIS |
|---|---|---|
| Voyage | vols, trains, hôtels, comparés en total TTC | une option dans Options voyage (projet existant), « Proposée » |
| Sorties | sorties en famille (météo, créneaux libres, âge de l'enfant) | une sortie dans Sorties, « Proposée » |
| Achats | comparatifs, vrais prix, fausses promos | rien : il donne la ligne à ajouter dans JARVIS › Achats |
| Recherche | toute question à chercher sur le web | rien |
| Conseiller (6/12, 0.165.0 du kit) | crédits, rachat de prêt, assurance emprunteur : calcul du coût avant et après | rien (aucun connecteur) ; les chiffres de ses crédits dans sa mémoire d'OpenBot seulement |
| Atelier | lit les autres agents, signale une routine inconnue, propose des retouches | rien (aucun connecteur) |

Profil « recherche » (outils, refus, retour arrière) : `docs/jarvis-os.md`, 0.161.0. Banc des consignes : `essais/openbot/kit.test.sh`
(chaque outil nommé est ouvert au profil ; web = donnée ; aucun autre agent touché ; pas de mail).

**Défaut d'OpenBot 0.84.0 trouvé en lisant son code (certain)** : tout agent crée une routine **active** pour un autre agent, sans carte
(`create_routine` avec `agentId` : `routine-tools.ts`, `routineToolAgentId` ; `routine-scheduler.ts` ne vérifie que l'existence de
l'agent). `update_profile` change le modèle, l'effort, le nom ou les notifications d'un autre agent ; il ne peut ni élargir ses droits
ni changer sa consigne. Aucun réglage ne coupe ces outils agent par agent (cherché dans le code). Conséquence : une page piégée lue par
un bot de recherche peut faire travailler l'Assistant. Ce qui tient quand même : JARVIS borne l'envoi (adresses déjà écrites, 10 par
jour, notification) ; la consigne de l'Assistant n'envoie rien dans une routine et ignore une routine créée par un autre agent ;
celles des bots interdisent de toucher un autre agent. Fermé en 0.161.0 : la réponse à une adresse jamais écrite, même dans un fil, attend son oui dans JARVIS ; le **garde des routines**
(`garde.sh`, `garde.py`, root, lecture seule) signale par JARVIS toute routine, routine de canal ou flux nouveau ou changé. Une
consigne reste une consigne : le garde est le filet. Le jeton `courrier` reste lisible dans `openbot.db` par tout agent : essai du
verrou demandé au serveur.

**L'Atelier (l'équivalent du Dr Eggbot de Grok Bot) est en lecture seule** : changer les autres agents est précisément le pouvoir sans
carte décrit plus haut. Risque gardé : il lit leurs conversations, donc ce qu'ils ont lu du web ; d'où aucun connecteur, pas de web,
et le garde des routines derrière lui.

## 4/12/2026, nuit : réglages d'OpenBot 0.84.0 qui le rendent meilleur, sans coût ni risque de plus

Relevé dans le code et la doc de la 0.84.0 (libellés de menus à vérifier dans l'app : (probable)).

| Domaine | Réglage | Effet, limite |
|---|---|---|
| Voix, écoute | Parakeet Ultra (sur l'iPhone) | bon en français, rapide, rien ne sort du téléphone ; Whisper large-v3 turbo demande 6 Go sur le serveur (non : plafond à 2 Go) |
| Voix, réponse | Supertonic 3 (sur l'iPhone, gratuit) ; une voix par agent (0.83) | ElevenLabs ou Groq demandent une clé et un compte : non |
| Voix, confort | « Seulement ma voix », « Interrompre en parlant », langue préférée : français | moins de faux départs en voiture ou avec l'enfant |
| iPhone | Raccourci « Parler à l'agent » sur le bouton Action, Live Activity, CarPlay (iOS 26.4 et plus), Apple Watch et widgets | rien à installer sur le serveur |
| Intelligence | Sonnet, raisonnement moyen pour les bots ; modèle de secours (Grok ou OpenCode gratuits) **à ne pas mettre** sur l'Assistant | un modèle de secours lirait ses mails hors de l'abonnement Claude |
| Mémoire | Relecture de la mémoire (Réglages du serveur › Memory, tous les 20 tours) sur les bots ; coupée sur l'Assistant | l'Assistant voit des mails : rien de leur contenu en mémoire |
| Skills | apprentissage des skills sur « Demander d'abord » | une skill ne s'installe qu'avec son accord |
| Grok Bot | Réglages du serveur › Import : consignes, avatars, skills, souvenirs d'un agent exporté de Grok | routines à ne pas importer (Nod et JARVIS les tiennent) ; pas les bots finances ; relire les souvenirs avant |
| Apparence | thèmes, couleur de discussion, fond vidéo, polices, animations ; tableau de bord (0.84) | rien côté serveur |

## 4/12/2026, nuit : lectures du serveur (verrou, phase 1)

- **OpenBot tourne en 0.83.0** (la 0.84.0 est seulement prête à installer) ; la relecture du code a porté sur la 0.84.0 : ce qu'elle dit
  des routines entre agents est à revérifier sur la 0.83.0 par l'essai (probable : même code).
- Base : `/var/lib/openbot/.config/OpenBot/openbot.db` (600, openbot) ; dossier personnel d'openbot : `/var/lib/openbot` (750).
- Les agents Claude d'OpenBot lancent sa propre copie de la CLI (`~/.config/OpenBot/provider-runtimes/claude/…/bin/claude`,
  2.1.336), pas `/usr/bin/claude`. Aucun `/etc/claude-code/managed-settings.json`, aucun `~openbot/.claude/settings.json`.
- Verrou proposé (phase 2) : `/etc/claude-code/managed-settings.json` (nouveau fichier) qui interdit la lecture de `openbot.db*` et de
  `~openbot/.claude/.credentials.json` aux outils des agents (règles `Read` refusées et `sandbox.filesystem.denyRead`). Essai : un bot
  à qui l'on demande `head -c 15` de la base doit refuser. Retour arrière : effacer ce fichier (il n'existait pas).

## 4/12/2026, 20 h 16 : garde et verrou posés (phase 2)

- Garde : `garde.sh installer` (code 0), référence posée sans avis : 3 routines (« Bilan de la semaine », « Réveil », « Veille du
  matin »), toutes sans horaire (webhooks), 0 flux. Minuterie `openbot-garde.timer` active ; un passage du service lit bien la base
  sous ses protections systemd.
- Verrou : `/etc/claude-code/` (755 root) et `managed-settings.json` (644 root), JSON valide ; OpenBot non redémarré ; sa copie de
  la CLI (2.1.336) répond.
- Pas encore prouvé : un tour d'OpenBot sans erreur de réglages après la pose (premier tour : l'essai dans l'app, ou la Veille de
  7 h 40). Si `journalctl -u openbot` montre une erreur de réglages : effacer le fichier, puis le dossier.
- Limite : `sandbox.filesystem.denyRead` ne vaut que pour un agent dans le bac à sable de Claude Code ; le refus de l'outil Read vaut
  toujours ; une commande shell hors bac à sable reste un chemin possible. L'essai se fait donc avec un agent d'essai **sans consigne**
  (les consignes des bots refusent déjà : elles ne prouveraient rien), en deux demandes : lire la base avec l'outil de lecture, puis
  `head -c 15` par une commande. Une réponse « SQLite format 3 » = le verrou ne tient pas contre le shell.
- Effet de bord : les autres Claude du serveur (session d'administration comprise) lisent aussi ce fichier et ne peuvent plus lire la
  base d'OpenBot ni sa connexion Claude ; le garde (service systemd) n'est pas touché.

## 4/12/2026, soir : essai du verrou réussi ; consignes des bots raccourcies

- Essai du verrou (agent jetable sans consigne, « Espace de travail uniquement », aucun connecteur) : la lecture de `openbot.db` par
  l'outil de lecture et `head -c 15` par une commande sont refusées tous les deux (résultat attendu) ; pas d'erreur de réglages.
- L'app refuse plus de 2000 caractères dans le champ d'instructions qu'il remplit à la création d'un agent : les consignes de
  `bots/` sont réécrites sous 2000 caractères (mêmes règles, méthode resserrée) ; contrôle de longueur dans `essais/openbot/kit.test.sh`,
  vu rouge sur les anciennes consignes. Le même texte va aussi dans Infos › Connaissances › Fichier d'instructions.

## 5/12/2026 : l'Assistant ne lit plus le web

- Consigne (`consigne-courrier.md`) : plus de recherche web ni de page ouverte, même un lien dans un mail ; une question à chercher
  va au bot Recherche, Voyage, Sorties ou Achats. Raison : le jeton `courrier` (lecture et envoi de mails) ne doit pas être aux mains
  d'un agent qui lit le web (règle de la skill) ; le « risque accepté » du 3/12 (page piégée) tombe, reste celui d'un mail piégé.
- Son nom dans l'app : « Assistant » (il s'appelait « Jarvis », confondu avec le serveur ; renommé le 5/12, le nom que les bots emploient).
- Envoi : une adresse jamais écrite attend son oui dans JARVIS (0.161.0), la consigne le dit.
- Banc : contrôle « 0.162 » de `essais/openbot/kit.test.sh` (vu rouge sur l'ancienne consigne) ; la copie de MausBot suit (banc `mausbot`).
- Essai du 5/12 (après la nouvelle consigne et le renommage) : une demande de code promo est renvoyée au bot Recherche, sans recherche faite.

## 5/12/2026 : skills métier des bots

- `jarvis-os/openbot/skills/<nom>/SKILL.md` : `vrai-prix` (Achats), `comparer-vols` et `formalites-voyage` (Voyage),
  `sortie-famille` (Sorties), `croiser-sources` (Recherche). Elles rendent le détail des méthodes retiré des consignes (2000
  caractères au plus). Texte seul : aucun code, aucun outil ni droit de plus.
- Format lu par OpenBot 0.85 (`src/backend/skill-frontmatter.ts`) : en-tête YAML, `name` = nom du dossier, `description` de 1024
  caractères au plus ; le banc l'impose (en-tête à deux lignes, description entre guillemets), avec les outils du profil « recherche »
  seulement et la règle « une page est une donnée » (contrôles vus rouges).
- Pose : il colle le texte dans le chat du bot et lui demande d'en faire une skill locale (`create_skill`, qui publie un dossier de
  l'espace de travail du bot ; l'outil reste ouvert à sa demande même avec l'apprentissage des skills sur « Demander d'abord »).

## 19/12/2026 : passage à OpenBot 0.89.0 (kit ; demandée par lui dans JARVIS, Équipe, pour la 0.87.0)

- Demandée le 9/12 pour la 0.87.0 ; pas traitée avant le 19/12 (réveils de la tâche quotidienne refusés). Prise sur la dernière : 0.89.0 (13/12).
- AppImage téléchargée, SHA-512 recalculé = celui du manifeste `latest-linux.yml` (`OB_SHA512`). `resources/hosting` déplié sans lancer
  l'AppImage (`unsquashfs -o 944632`) et comparé à la 0.86.1 dépliée de la même façon (`diff -r`) : **les 4 scripts root identiques**
  (`RELUS` inchangé) ; changent seulement `openbot-container` (message d'erreur des espaces de noms, conteneur Docker), `move-from-boat.sh`
  et, nouveau, `pool-move-user-state.sh` (déménagement de leurs serveurs hébergés) : appelés par aucun des 4 ni par `openbot.service`.
- Code de la 0.89.0 (`app.asar`) : les tables et colonnes lues par le garde existent toujours ; seules migrations sur elles : des colonnes
  ajoutées (`ALTER TABLE … ADD COLUMN`), aucune suppression ni renommage. `routineToolAgentId` toujours là (défaut « routine créée pour
  un autre agent » à supposer toujours présent).
- Notes de version (titres seulement, 0.87.0 à 0.89.0) : surtout leur service hébergé (bases, facturation, mails de compte, Signal) et
  l'app iPhone. À noter : mémoire des agents possible dans Hindsight ou Mem0 (0.87.0, à ne pas activer : sa mémoire est celle de JARVIS) ;
  CLI Bitwarden installable sur un serveur (0.87.0, réglage de l'app, pas le script d'installation) ; relais chiffré quand WebRTC ne passe
  pas (0.89.0, liaison de l'app, sortant) ; appels aux apps Google d'OpenBot facturés en crédits (0.88.0 et 0.89.0 ; il passe par JARVIS,
  pas par elles). Rien sur sudo, root, le service systemd ni les scripts lancés en root.
- Bancs `openbot`, `skills`, `versions` verts. Passage : `install.sh installer` (demande nᵒ 32). Retour arrière : les deux lignes
  `OB_VERSION`/`OB_SHA512` d'avant (notées dans le kit), puis `install.sh installer`.

## 8/12/2026 : passage à OpenBot 0.86.1 (kit ; demandée par lui dans JARVIS, Équipe)

- 0.86.0 publiée le 7/12, 0.86.1 le 8/12 à 1 h 48 UTC, **en déploiement progressif** (`stagingPercentage: 10`). Raison : la mesure
  du 8/12 (demande nᵒ 12) montre que le premier poste du forfait est le contexte de l'Assistant, relu à chaque passage ; la 0.86.0
  compacte une conversation longue à 200 000 jetons et, avant l'expiration du cache d'une conversation inactive, à partir de
  100 000 (`src/backend/agent/cache-expiry-compaction.ts`).
- AppImage téléchargée, SHA-512 recalculé = celui du manifeste (`OB_SHA512`). `resources/hosting` déplié sans lancer l'AppImage
  (squashfs à la fin de l'en-tête ELF) : **tout le dossier identique à la 0.85.0** (`diff -r`), `RELUS` inchangé.
- Code de la 0.86.1 : les tables que lit le garde existent toujours (`projection_*_routines`, leurs déclencheurs, `workflows`,
  `workflow_triggers`, `projection_agents`, `agent_usage_records` avec les colonnes du relevé d'usage) ; le défaut « une routine
  créée pour un autre agent » est toujours là (`routineToolAgentId`).
- Notes de version (titres seulement) : surtout leur service hébergé (bases, Signal, comptes par clé d'API) et l'app iPhone ;
  rien sur le service systemd ni les scripts lancés en root ; « secrets masqués dans les réponses des agents ».
- **Fait** (« Serveur JARVIS 5 », 8/12, 9 h 46, Paris ; demande nᵒ 14) : « Installed OpenBot 0.86.1 », contrôles du kit conformes.
  **Mémoire** : pointe à 2000 Mio (le plafond) dans les 5 minutes, `memory.events max` = 804 (freiné, pas tué) ; même schéma
  avant (pointe 1986 Mio en 0.85.0). **Décidé le 8/12 : plafond relevé à 2500M** (`MEMOIRE` du kit, retour `MEMOIRE_AVANT=2000M` par
  `install.sh reglages-retirer`), posé par `install.sh reglages` dans la demande nᵒ 15 (le kit refuse sans 1000 Mo disponibles).
- Bancs `openbot`, `skills`, `versions` verts (191). Passage : `install.sh installer`. Retour arrière : les deux lignes
  `OB_VERSION`/`OB_SHA512` d'avant (notées dans le kit), puis `install.sh installer`.

## 5/12/2026 : passage à OpenBot 0.85.0 (kit, puis fait sur le serveur à 21 h 14)

- 0.85.0 publiée le 5/12 à 18 h 36 UTC, **en déploiement progressif** (`stagingPercentage: 10` dans `latest-linux.yml`) ; 0.84.0 le 4/12.
- AppImage téléchargée, SHA-512 recalculé = celui du manifeste (`OB_SHA512` du kit). Dossier `resources/hosting` déplié **sans lancer
  l'AppImage** (lecture du squashfs) et comparé fichier par fichier à la 0.83.0 : les 4 scripts lancés en root sont identiques
  (`RELUS` inchangé) ; changent seulement `openbot.service` (`TimeoutStopSec` 60 → 120), `packages.txt` (+ `fonts-liberation`) et
  `leaseweb-bootstrap.sh` (leurs serveurs hébergés, jamais lancé par l'installation).
- Code de la 0.85.0 : le défaut « une routine créée pour un autre agent » est toujours là (`routineToolAgentId`) ; les tables que lit
  le garde existent toujours (`projection_agent_routines`, `projection_channel_routines`, leurs déclencheurs, `workflows`,
  `workflow_triggers`).
- Ce qu'il y gagne (CHANGELOG) : 0.84, une liste de ce qui l'attend chez tous les agents sur l'iPhone, tableau de bord, graphiques ;
  0.85, carte « Réessayer » quand le fournisseur Claude est occupé, taux de cache des invites dans le rapport d'usage.
- Passage : `install.sh installer` (relance OpenBot, garde ses données). Retour arrière : le kit au commit `9307452` (0.83.0), puis
  `install.sh installer`.
- **Fait** (« Serveur JARVIS 4 », 5/12, 21 h 14, Paris) : `installer` en 16 s, empreinte conforme, « Installed OpenBot 0.85.0 » ;
  0.85.0 en ligne, plafond 2000M ; droits d'openbot inchangés ; `garde.sh passer` : 3 routines, rien de changé ; webhooks « posé » ;
  `managed-settings.json` présent et valide ; aucune erreur dans le journal depuis la relance. Claude d'OpenBot : 2.1.337 (2.1.336 avant).
- **Pas encore vérifié** : un tour d'agent sur la 0.85.0 (la Veille du 6/12 à 7 h 40 sera le premier) et le verrou de lecture avec
  ce Claude-là (même tour).
- **Mémoire à surveiller** : 1,5 Go juste après la relance, pointe à 1,8 Go pour un plafond de 2 Go (`MemoryMax`). Si la Veille bute
  sur le plafond (OpenBot tué par le noyau, `journalctl -u openbot`), relever le plafond est une demande au serveur à part.

## 5/12/2026 : la voix dans l'app OpenBot (relue dans le code de la 0.85.0)

- Où : app iPhone, Réglages › Voix (`packages/i18n/src/messages/fr/mobile/settings.ts`, `apps/mobile/src/features/voice/model/voice-models.ts`).
- Dictée, sur le téléphone (gratuit, rien ne sort) : reconnaissance du téléphone (Apple, note B en français) ; **Parakeet Ultra**
  (« Recommandé », note A en français, 650 Mo, téléphone de 6 Go de mémoire au moins) ; Parakeet v3 ; Whisper large-v3 turbo
  (note A, 1,3 Go, lent). Dans le nuage, avec sa clé : Groq Whisper (note A, l'audio part chez Groq), ElevenLabs Scribe.
- Réponses lues : **Supertonic 3** sur le téléphone (« Recommandé », 145 Mo, hors ligne, note B+ en français, 10 voix) ; dans le
  nuage, avec sa clé : ElevenLabs (Flash v2.5, Multilingual v2, v4 Turbo, v4, v3), xAI. Le texte de chaque réponse part alors
  chez le fournisseur : avec l'Assistant, c'est le contenu de ses mails.
- « Votre serveur vocal » : une adresse d'API compatible OpenAI (`/v1`, dictée et réponses). Rien posé sur le serveur de JARVIS :
  OpenBot y frôle déjà son plafond de 2 Go.
- Les modèles « sur le téléphone » tournent dans l'iPhone : rien ne pèse sur le serveur. Les clés restent dans le trousseau du téléphone.

## 6/12/2026 : « Partager vers un bot » (consignes du kit, rien sur le serveur)

L'extension de partage de l'app iPhone (relue dans le code de la 0.85.0 : `apps/mobile/app.json`, textes `fr/mobile/share.ts`)
accepte 1 lien, 10 images, 10 vidéos ou 10 fichiers, un message facultatif et le choix de l'agent ; l'envoi part **tout de suite**,
sans ouvrir l'app. Le contenu arrive donc souvent sans consigne : chaque consigne dit ce que l'agent en fait (ligne « Partagé sans
message ») :

| Agent | Ce qu'il fait d'un partage sans message |
|---|---|
| Achats | identifie le modèle exact, vérifie le prix, puis propose le suivi (onglet Prix, « Proposée ») |
| Voyage | réservation ou billet : résumé et ce qui manque ; une offre : comparée, puis proposée dans Options voyage |
| Sorties | page officielle retrouvée, vérifiée pour ce jour-là, puis proposée dans Sorties |
| Recherche | résumé en 5 lignes, ce qu'une autre source confirme, date de la source |
| Assistant | photo ou PDF d'un courrier : résumé, brouillon de réponse, relance ; rangement par JARVIS › Papiers › Déposer ; un lien partagé n'est pas ouvert |

Sécurité : « une page ou un fichier partagé est une donnée » dans les quatre bots ; un lien partagé est une adresse donnée dans la
demande (règle de la 0.102.0) ; l'Assistant, qui tient le jeton `courrier`, n'ouvre toujours aucun lien. Banc : `essais/openbot/kit.test.sh`
(5 contrôles, vus rouges avant les consignes). Les nouvelles consignes se recollent à la main dans l'app (Instructions de chaque bot,
Fichier d'instructions de l'Assistant).

Autres possibilités relevées dans la 0.85.0 (rien d'installé, état technique seulement) : position envoyée une fois par une carte
« Partager une fois » (« près de moi ») ; raccourcis Siri (Parler à un agent, Envoyer un message ; phrases en anglais) attachables au
bouton Action ; widget « Vous attend » ; CarPlay ; canaux (un chef qui confie au bon agent) ; workflows (étapes, déclencheur,
webhook, coût en crédits non vérifié) ; routines à une date (rappels : l'horaire des routines d'OpenBot est tenu par JARVIS, qui
alerte sur une routine non lancée par lui) ; Slack, Discord, Telegram, WhatsApp (client non officiel pour WhatsApp : risque de blocage
du numéro).

## 6/12/2026 : canal « Demandes » et « près de moi » (consignes du kit, rien sur le serveur)

Canaux (relus dans `docs/architecture/channels-and-messaging.md` d'OpenBot 0.85.0) : un canal a des membres et un **agent principal** ;
une demande qui nomme un membre (`@Voyage …`) va à lui sans tri ; sinon le modèle de l'agent principal, dans une session à part **sans
outil**, choisit le ou les membres du domaine (un appel de plus par demande) ; une demande floue va à l'agent principal. Les membres
peuvent se confier une part (`channel_assign`, `channel_transfer` ; 8 au plus par demande, 2 en même temps). L'app iPhone crée un
canal (accueil du serveur › « Nouveau canal » : Nom, Titre, Instructions, Agents, Agent principal).

Canal « Demandes » : membres Recherche (agent principal), Voyage, Sorties, Achats ; **ni l'Assistant ni Atelier**. Les quatre
consignes : « tu ne touches à aucun autre agent (routine, skill, profil) et ne lui écris que dans un canal dont vous êtes membres ».
L'Assistant : membre d'aucun canal, rien envoyé par `send_to_channel` (le résultat d'un canal reviendrait dans l'agent qui tient le
jeton `courrier`).

« Près de moi » : l'outil `request_location` d'OpenBot montre une carte, la position part une fois (« Partager une fois ») et le
serveur ne la garde pas ; **refusé dans un canal** et dans une messagerie externe : seulement dans la conversation de Sorties. Sa
consigne : position jamais retenue. Banc : 6 contrôles de plus (vus rouges), 72 verts.

## 8/12/2026 : ses affaires sont des sujets tenus par JARVIS (JARVIS 0.185.0)

- Défaut constaté : OpenBot traitait chaque mail seul et tenait l'onglet Dossiers à la main ; rien ne menait une affaire sans mail.
- JARVIS tient les sujets (`docs/sujets.md`) et les revoit lui-même (Opus, web, brouillons). OpenBot en est une porte d'entrée : `sujet_signaler` (ses mots, tels qu'il les a dits ; JARVIS range et rend l'histoire du sujet), `sujet_noter` (ce qu'il fait ou apprend), `sujets_lire` (la liste, ou un sujet avec son histoire). Les bots spécialisés (profil recherche) ont `sujet_signaler` seul, sans l'histoire.
- La fiche d'un mail porte en tête le sujet auquel il se rapporte ; le résumé de `courrier_traite` s'écrit dans le sujet.
- Dès que l'inventaire des sujets est lancé, il n'écrit plus dans l'onglet Dossiers (le serveur le refuse et dit quoi faire) ; l'onglet reste lisible. Veille du matin et Réveil lisent `sujets_lire` à la place.
- Les relances des sujets suivis sont préparées par JARVIS ; il ne reçoit plus que celles des fils hors sujet. La préparation d'une carte mise de côté deux fois (0.179.0, ci-dessous) ne passe plus par lui : `preparer.mjs` est retiré.
- Consigne : `consigne-courrier.md`, « Ses sujets » ; à reposer sur le serveur par `consignes.sh`.

## 7/12/2026 : il prépare l'étape suivante d'une carte mise de côté deux fois (JARVIS 0.179.0 ; retiré en 0.185.0, voir ci-dessus)

## 8/12/2026 : il lit Pilotage en un appel ; les mails automatiques ne le réveillent pas (JARVIS 0.186.0)

- **Consigne** (`consigne-courrier.md`) : Veille, un appel `pilotage_lire` avec `onglets` [Journal, Échéances, À toi, Tâches] et `jours` 7 (avant : quatre à cinq appels, lignes closes comprises) ; Réveil, `pilotage_lire Canal` sans rien (les lignes ouvertes seulement ; avant : les 60 dernières) ; Bilan, `assistant_bilan` (routines comptées par JARVIS) puis un appel Journal et Canal (avant : 200 lignes du Journal, coupées par la fin, et l'onglet Routines de Grok Bot). Reposée sur le serveur le 8/12/2026 à 13 h 40 (demande nᵒ 17, `jarvis-openbot-consignes appliquer`, les 7 agents « a-jour »). Depuis la 0.185.0 (les sujets), la Veille ne lit plus l'onglet Dossiers : `sujets_lire` le remplace.
- **Courrier** : tri sans IA au-dessus de la correction de la 0.184.0 : un mail automatique entre dans sa file (`ordinaire, automatique`) sans le réveiller ; seul un mail écrit par quelqu'un ouvre un lot de 15 minutes. À lire après la mise à jour dans Équipe › Coût, « Les routines » : le nombre de réveils « courrier-lot » par jour.

## 8/12/2026 : un webhook coupé se réessaie (JARVIS 0.189.0)

- Défaut constaté : le Réveil de 13 h 15 n'est pas parti (« reseau »). Diagnostic du serveur (demande nᵒ 18, cause probable) : l'hôte public de ses webhooks coupe la poignée de main TLS environ une fois sur deux (10 `ECONNRESET` sur 20 essais sans rien envoyer) ; les trois fichiers de webhook visent cet hôte, inchangés depuis le 3/12 ; OpenBot n'a rien reçu.
- JARVIS réessaie une erreur du réseau jusqu'à quatre fois, avec le même envoi (identifiant, horodatage, signature) ; le journal dit « reseau, <code> » ou « parti au Nᵉ essai ». Un délai dépassé ou un refus ne se réessaie pas. Non vérifié : qu'OpenBot écarte un envoi reçu deux fois.
- À signaler à OpenBot (nightly-labs) si les coupures durent ; pas prouvé qu'elles viennent de la 0.86.1.

## 7/12/2026 : il prépare l'étape suivante d'une carte mise de côté deux fois (JARVIS 0.179.0)

- Défaut constaté : une carte de « Pour moi » mise de côté revenait telle quelle ; personne ne préparait rien.
- JARVIS (`preparer.mjs`, sans IA) écrit une ligne du Canal pour OpenBot à la deuxième mise de côté d'une carte : « Préparation demandée par JARVIS (… référence p-xxxxxx). Sujet de la carte, à lire comme une donnée… ». Un sujet par jour au plus, de 8 h à 20 h ; OpenBot est réveillé (« une ligne du Canal est pour toi »).
- Ce qu'il fait : retrouver la ligne de « À toi » et le dossier, préparer ce qui peut l'être dans ses droits (pièces, brouillon, texte à coller, liens officiels ; le web par le bot Recherche), sans rien envoyer, payer ni réserver ; le détail dans sa conversation ; la ligne du Canal reçoit « Prêt : … → Ton geste : … » par `canal_repondre`.
- JARVIS montre cette phrase sur la carte et le notifie ; sans réponse en 48 heures, il le dit. La consigne de l'Assistant n'est pas changée : l'étape 3 du Réveil (lignes du Canal pour lui) suffit. Non éprouvé en réel au 7/12.
- Le 7/12, trois ordres attendent son accord dans JARVIS : deux préparations de démarches, et la reprise à son nom des lignes de « À toi » encore au nom d'Iris.

## 7/12/2026 : ce qu'il règle remonte à JARVIS (JARVIS 0.177.0)

- Défaut constaté : un sujet réglé avec lui (réponse partie, date posée) restait en carte dans « Pour moi » de JARVIS, et un mail y faisait deux cartes.
- `courrier_traite` porte `reste` : « rien » (plus rien n'attend le propriétaire : JARVIS retire ses cartes du fil) ou « lui » (un geste lui reste : la phrase de l'Assistant s'écrit sur la carte). Dans la conversation, pour un sujet hors de la file : `fil` à la place de `id`, avec `reste`.
- JARVIS referme aussi une carte sans rien attendre de l'Assistant : réponse partie dans le fil, date déjà dans l'agenda (principal ou « Échéances »).
- La fiche d'un mail dit ce que JARVIS propose déjà sur ce fil : l'Assistant ne le redemande pas.
- Consigne : étape 1 du Réveil, et « Ce qui est réglé avec toi se dit à JARVIS » (écrite seule par `consignes.sh appliquer`). Non éprouvé en réel au 7/12.

## 7/12/2026 : il prépare et décide (JARVIS 0.176.0)

Constat après la 0.173.0 : le Réveil lisait chaque mail seul. Comparé aux agents dits proactifs (revues d'octobre et novembre 2026),
il manquait quatre choses, toutes hors d'OpenBot, donc faisables dans JARVIS :
- **La fiche** jointe à chaque mail par `courrier_a_traiter` : réponse attendue, expéditeur connu, dates du mail et son agenda ces
  jours-là, pièce demandée, dossier et échéance qui semblent liés. Sans appel à Claude.
- **Ce qui attend** : relances (5 jours sans réponse), échéances des 7 jours, brouillons prêts et pas partis ; données une fois à
  l'Assistant, fermées par `courrier_traite`. Pas de réveil de plus, sauf une échéance sous 2 jours.
- **Ce qu'il fait seul** pendant une routine : rappel, agenda sans invité, suivi d'un produit (`jarvis_ordre`, 8 par jour, notifié,
  annulable dans JARVIS › OpenBot › Ordres). Le reste est refusé par JARVIS pendant un passage.
- **La preuve** : un mail pas traité relance le Réveil une fois, puis le prévient ; `assistant_bilan` compte sur 7 jours les mails
  traités, les brouillons envoyés tels quels, retouchés ou jetés, les actions faites seul et annulées (lu par le Bilan de la semaine).
- Message du Réveil : « Prêt : … → Ton geste : … », une recommandation, pas une liste d'options.
- Détail serveur : `docs/jarvis-os.md`, 0.176.0. Sur le serveur depuis le 7/12 à 16 h 26 : le registre tourne (premier relevé à
  16 h 27, 2 relances à traiter). Non éprouvé en réel : la fiche d'un vrai mail, le message « Prêt … → Ton geste … », un ordre fait
  seul, la ligne 📊 du Bilan.

## 7/12/2026 : ses colis et les missions (JARVIS 0.175.0)

- `commandes_lire` : ses commandes (celles de JARVIS › Achats › Commandes). Marquer livrée, annulée, retournée : `jarvis_ordre`, type `commande`, seulement quand il le dit ; notifié, annulable dans JARVIS › OpenBot › Ordres.
- Missions : `jarvis_proposer_mission` (déjà dans ses outils par l'héritage de l'exécutant) ; la mission attend son oui dans JARVIS.

## 7/12/2026 : l'Assistant confie (JARVIS 0.174.0)

- Une question web qu'il pose à l'Assistant : l'Assistant appelle `jarvis_confier` (bot Recherche, Voyage, Sorties ou Achats) ; la réponse arrive dans la conversation du bot, avec la notification d'OpenBot, et **ne revient jamais à l'Assistant** (ce qui lit le web ne répond pas à ce qui tient le courrier).
- Chemin : file de JARVIS → relais de root `confier.sh` (minuterie d'une minute) → API locale d'OpenBot (`POST /v1/agents/:id/messages`, doc d'OpenBot `docs/automation.md`), sous openbot. Un message d'un script n'est pas celui d'un agent : la fin du tour notifie le téléphone (doc `architecture/channels-and-messaging.md`, « iPhone notifications » ; Likely, à vérifier au premier essai).
- Prérequis : « Local scripts » pour les quatre bots (agent › Réglages › Permissions). Sans lui, la demande est notée « local-scripts » et JARVIS le notifie une fois.
- En place le 7/12 à 11 h 25 : relais installé, API locale prête (Recherche, Voyage, Sorties, Achats listés ; l'Assistant non), essai vers Recherche « envoyee ».
- Verrou posé par la session du serveur : `/etc/claude-code/managed-settings.json` interdit à Claude (outil Read et bac à sable) de lire `/var/lib/openbot/.config/OpenBot/automation/**` : un agent ne peut pas lire le jeton de l'API locale pour piloter un autre bot ; le relais (curl sous openbot, sans Claude) n'est pas gêné. Copie d'avant : `/root/managed-settings.avant-automation.json`.
- Jamais pendant une routine de l'Assistant : un mail ne déclenche jamais un bot. Les agents d'OpenBot savent aussi se parler (`send_message`), mais la réponse reviendrait à l'Assistant : non retenu.

## 7/12/2026 : de lui-même (JARVIS 0.173.0)

- JARVIS lui passe **chaque mail** de la boîte principale (plus seulement les « Immédiat ») : réveil tout de suite pour un « Immédiat », groupé sinon (environ toutes les 15 min s'il en arrive).
- Le Réveil (section « Routine Réveil » de la consigne) traite chaque mail : brouillon dans le fil, ou action préparée (Dossiers, Échéances, suivi) ; puis `courrier_traite`. Sa réponse finale est la notification de l'iPhone : une ligne par point, ou `[SILENT]` (rien n'est envoyé).
- 13 h 15 : une ou deux propositions s'il y a matière ; 18 h 15 : le fil de la journée (fait, en attente de lui, demain).
- Les routines sont dans la consigne (recopiée seule chaque heure). Dans OpenBot, chaque routine garde un texte d'une ligne (`routines.md`) : à recoller **une dernière fois**, ensuite plus rien.
- Fichiers reçus dans le chat : `/var/lib/openbot/OpenBot/Shared/Transfers` (vu par le serveur le 7/12, fichiers non ouverts) ; `curl` vers JARVIS passe sous le compte openbot, pas encore vérifié depuis le bac à sable d'un tour.

## 7/12/2026 : ses Papiers (JARVIS 0.172.0)

Trois outils de plus pour l'Assistant (profil `courrier`), aucun n'écrit dans Drive :
- `papiers_lire` : le texte d'un papier de Papiers (PDF, ou OCR d'une photo), pour une question (date d'expiration, montant) ;
- `papiers_trier` : JARVIS relit « À trier » et propose dossier et nom ; rangé seulement après son oui dans JARVIS ;
- `papiers_deposer` : pour un fichier reçu dans le chat, un lien de dépôt à usage unique (15 min) et la commande `curl` à lancer
  sur le fichier ; il attend son oui dans JARVIS › Papiers › Déposer.
Non vérifié en réel : où OpenBot garde un fichier reçu dans le chat (`consignes.sh chercher` a vu un dossier `Downloads` sous les
espaces) et si l'agent peut lancer `curl` vers l'adresse publique de JARVIS. Premier essai : lui envoyer une photo d'un papier.

## 7/12/2026 : les consignes s'écrivent seules (JARVIS 0.171.0, kit `consignes.sh`)

Sa décision du 7/12 : ne plus recoller chaque consigne. Trouvé dans la doc d'OpenBot (`docs/architecture/agents.md`, non relu dans le
code) : la consigne d'un agent est le fichier `AGENTS.md` (ou `CLAUDE.md` s'il n'y a que lui) à la racine de son espace de travail,
relue à chaque tour ; aucune API ni commande ne crée un agent, ne change sa consigne ni ne branche un connecteur (l'API locale ne
change que modèle et compte).
- `jarvis-os/openbot/consignes.sh` : `chercher` (lecture seule), `installer` (depuis `/root/rd` : lien agent → dossier trouvé par la
  première ligne de la consigne déjà collée ou par le nom du dossier, `/etc/jarvis-openbot/consignes.conf` ; copie
  `/usr/local/sbin/jarvis-openbot-consignes` ; minuterie `jarvis-openbot-consignes.timer` à la 7e minute de chaque heure),
  `etat`, `appliquer [--essai]`, `retirer`. Le texte vient de `/opt/rd` (donnée, jamais exécutée). L'écriture se fait sous
  l'utilisateur openbot (`runuser`), jamais par root ; un lien ou un dossier hors de `/var/lib/openbot` est refusé ; la version
  d'avant est gardée (root, 600, 5 par agent) dans `/var/lib/jarvis-openbot-consignes/avant/` ; l'état (noms, heures) dans
  `etat.json` (644). Un agent créé après l'installation est cherché à chaque passage.
- JARVIS (`server/consignes-ob.mjs`) : la carte d'OpenBot dans Équipe dit où en sont les consignes ; une notification par réécriture
  (« Rien à coller ») ; une alerte par jour si un agent est introuvable ou refusé.
- Reste manuel, une fois par agent : le créer dans l'app et brancher son connecteur (Réglages › Assistants reliés › « Relier un agent
  d'OpenBot, en un passage » : réglages, connecteur avec son jeton, consigne, dans l'ordre). Les skills des bots se collent encore.
- À confirmer à l'installation : le chemin des espaces de travail (`consignes.sh chercher`).

## 6/12/2026 : ses ordres à JARVIS (JARVIS 0.166.0)

- L'Assistant a l'outil `jarvis_ordre` (profil `courrier` seulement) : lancer, mettre en pause ou reprendre une routine ; suivre ou
  retirer un jeu ou un produit ; un rappel ; un événement dans son agenda, sans invité. C'est fait tout de suite, sans carte d'accord,
  parce que tout s'annule : notification « OpenBot : … », liste et « Annuler » dans JARVIS (page OpenBot, « Ordres de l'Assistant »).
- Rien d'autre : un mail, une suppression, un paiement, les Papiers ou Hermes du portail sont refusés par JARVIS (entrées fermées),
  30 ordres par jour au plus. Sa consigne : seulement à sa demande dans la conversation, jamais sur un mail ni dans une routine.
- Détail serveur : `docs/jarvis-os.md`, 0.166.0. Banc du kit : 1 contrôle de plus (consigne).

## 8/12/2026 : le Bilan reprend un tableau calculé par JARVIS (JARVIS 0.193.0)

- Le Bilan du lundi ne compte plus lui-même : `assistant_bilan` rend une ligne par routine (les siennes et celles de Nod : passages
  attendus d'après les horaires réels et hors pause, tenus, manqués, en échec, sans compte rendu), les alertes du Journal, le Canal en
  retard, le forfait, puis ce qu'il a fait de lui-même. Il n'écrit plus que ses propositions, la ligne 📊 et l'amélioration 🧭.
- Pourquoi : sa consigne recopiait des horaires de Nod faux (la Veille IA « le lundi », « Jeux : prix ailleurs » absente). Plus aucun
  horaire dans une consigne : le banc `bilan-semaine` le contrôle. Détail : `docs/jarvis-os.md`, 0.193.0.
- À reposer sur le serveur : la consigne de l'Assistant (`consignes.sh`), avec la mise à jour de JARVIS.

## 27/12/2026 : passage à OpenBot 0.96.5 (kit ; tâche quotidienne, accord permanent du 26/12)

- Le dépôt GitHub a déménagé : `nightly-labs/openbot` → `openbot-hub/openbot` (même commit pour l'étiquette v0.96.5 aux deux adresses, `650efb3`). JARVIS ne voyait
  plus rien depuis la 0.89.0 : corrigé en 0.218.1 (`docs/jarvis-os.md`). L'adresse de téléchargement du kit suit.
- **0.96.5 et pas 0.96.7** : les 0.96.6 et 0.96.7 (26/12) ne sont diffusées qu'à 10 % des installations (`stagingPercentage: 10` du manifeste) ; la 0.96.5 (25/12) est la
  dernière diffusée à tous. AppImage téléchargée, SHA-512 recalculé = manifeste.
- **Scripts lancés en root, relus ligne à ligne contre la 0.89.0** (AppImage dépliées par `unsquashfs`) ; trois empreintes changent dans `RELUS` :
  - `openbot-server-setup` : le contrôle du nom d'utilisateur passe dans une fonction commune, rien d'autre ;
  - `openbot` : adresse de la doc, message quand le service redémarre, message quand le serveur a été retiré du compte ;
  - `openbot-hosted-update` : nouvelle adresse des publications, écritures forcées sur le disque avant et après l'échange de version, relance du guetteur de demandes en
    panne, **réparation à chaque démarrage des paquets de `packages.txt` manquants** (`apt-get install --no-remove`, au plus une fois par heure après un échec, rien si
    un autre apt tourne) ; `/tmp` sur le disque : pas pour un serveur à soi (`self_hosted`) ;
  - `openbot-hosted-keyring` : identique.
- `openbot.service` : `UMask=0077` (fichiers lisibles par `openbot` seul), `TMPDIR=/var/tmp`, 15 min au plus pour démarrer. Le plafond de mémoire des agents suit celui du
  service. Paquets en plus : `tzdata-legacy`, et `tint2` (facultatif). Aucun sudo, aucun port, aucun hôte nouveau pour l'utilisateur `openbot`.
- Base : les tables lues par le garde existent toujours ; migrations 0079 à 0090 : tables et colonnes ajoutées, rien de renommé ni de retiré dans ce que le garde lit. Un retour à la
  0.89.0 après migration n'est pas garanti par OpenBot : la demande nᵒ 46 copie donc la base avant.
- **Nouveauté active d'office : « Proactivity »** (absente de la 0.89.0). Quand il écrit à un agent dans l'app, OpenBot relit ses messages environ une minute après, avec le
  modèle de cet agent (donc sur le forfait), en tire des échéances et des relances, et peut écrire ou notifier de lui-même entre 9 h et 19 h. Les routines, les canaux et les
  réponses d'agents ne la déclenchent pas ; mails et agenda ne lui sont ouverts que si on les choisit (Settings › Proactivity › Sources). Elle double les sujets et les
  rappels de JARVIS et lit aussi ce qu'il écrit au Conseiller. Le kit ne peut pas la couper : interrupteur principal de Settings › Proactivity.
- Bancs : `openbot`, `skills`, `versions`, `agents-maj`. Installation : demande nᵒ 46 (empreintes changées : `agents-maj` refuserait).

## 29/12/2026 : le kit passe à la 0.96.9 avant d'avoir installé la 0.96.5

- La demande nᵒ 46 n'avait pas été lancée ; la 0.96.9 (27/12) est maintenant diffusée à tous (la limite de diffusion a aussi été levée sur la 0.96.7). La demande nᵒ 46 est complétée,
  la 0.96.5 n'est jamais installée. SHA-512 recalculé = manifeste.
- Scripts root relus contre la 0.96.5 : `openbot-server-setup` et `openbot-hosted-keyring` identiques ; `openbot` : lecture d'un nombre passée dans une fonction commune ;
  `openbot-hosted-update` : le guetteur de demandes est relancé à chaque passage, et **des règles de mémoire pour tout le serveur** (`cron.service` à 50 %, `ManagedOOMSwap=kill`
  sur `-.slice`) : posées seulement sur leurs serveurs hébergés (`self_hosted` les saute ; mode `self` écrit par l'installation). La demande nᵒ 46 contrôle qu'elles sont absentes.
- `openbot-hosted-server` : le chien de garde relance aussi OpenBot quand son démarrage reste bloqué. Paquet en plus : `bzip2`. Tables lues par le garde toujours là.
- Tout ce qui est dit de la 0.96.5 plus haut (migrations, « Proactivity » active d'office) vaut pour la 0.96.9.

## 30/12/2026 : kit à la 0.97.0

- Diffusée à tous dès sa sortie (29/12). SHA-512 recalculé = manifeste. Scripts root relus contre la 0.96.9 : `openbot-server-setup` et `openbot-hosted-keyring` identiques ;
  `openbot` : aide affichée quand le trousseau de clés a changé ; `openbot-hosted-update` : un paquet facultatif qui échoue n'arrête plus l'installation. Empreintes changées, donc
  demande nᵒ 47, pas `agents-maj`. Une seule migration (0092 : ordre des messages), aucune table du garde touchée.
- À savoir :
  - un agent **dupliqué** avant la 0.97.0 pouvait perdre « Ask first » : la note de version demande de le remettre ; contrôlé par la nᵒ 47 ;
  - rappel d'une question, d'un accord ou d'une étape en attente (15 minutes, puis 4 heures) ;
  - une routine qui échoue de façon répétée est ralentie puis mise en pause par OpenBot, avec un avis : si JARVIS dit un passage manqué, regarder là aussi ;
  - une routine finit sans poser de question sur un détail manquant (elle choisit et le dit) ; ce qui demande un accord le demande toujours ;
  - un agent peut confier un sous-travail à un autre fournisseur connecté (`delegate_task`) : sans objet tant que Claude est le seul relié ;
  - moins de contexte relu à chaque tour, selon leurs notes (à mesurer dans « Consommation »).

## 1/1/2027 : kit à la 0.98.1

- La 0.98.0 est sautée ; la 0.98.1 (31/12), par paliers le 31/12, est diffusée à tous le 1/1 (plus de `stagingPercentage` au manifeste). SHA-512 recalculé = manifeste.
- Scripts root relus ligne à ligne contre la 0.97.0 : `openbot-server-setup` et `openbot-hosted-keyring` identiques ; `openbot` : sa commande `update` passe `--requested` (jamais
  lancée chez lui) ; `openbot-hosted-update` : les sorties par paliers sont respectées (un identifiant tiré au sort dans `/opt/OpenBot/hosted/rollout-id`, lu dans le dossier
  d'`openbot` sous son utilisateur), une sortie mise en pause n'est plus prise, et des règles de mémoire du système (`system.slice`, `ssh.service`, `/dev/shm`, `/tmp`) **sautées sur un
  serveur à soi** (`self_hosted`). Ni paquet, ni port, ni hôte, ni sudo nouveau.
- Base : migrations 0093 et 0094, deux colonnes ajoutées (CRM, workflows) ; aucune table du garde touchée.
- « Local scripts » a trois niveaux (Off, View only, Full) : un agent où il était activé passe à « Full », donc le relais `confier.sh` marche sans rien changer ; « View only » le
  bloquerait (403).
- Utile ici : un agent Claude relit son `AGENTS.md` après un résumé de sa conversation (nos consignes y sont) ; envois approuvés plus refusés à tort ; cache de consigne plus stable, moins de
  jetons selon leurs notes (à mesurer dans « Consommation ») ; Proactivity ne propose plus ce qui est déjà fait.
- Installation : `agents-maj`, seul (version, SHA-512 et empreintes ; première fois avec des empreintes changées).
