# OpenBot (nightly-labs) pour le courrier façon Grok Bot (étude du 3/12/2026)

Sa demande du 3/12/2026 : « l'expérience la plus proche possible de Grok Bot, peu importe l'outil » pour ses mails :
il dit à qui et pourquoi, l'assistant comprend de qui il parle, trouve l'adresse, écrit dans le ton de ses mails
précédents, il lit et touche « Envoyer ». « OpenBot » = **nightly-labs/openbot** (openbot.run), pas OpenClaw ni
l'OpenBot de CopilotKit (il l'a redit). Rien de personnel ici.

## Ses choix (QCM du 3/12/2026)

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
| Connecteurs | Serveurs MCP ajoutés par l'app (Marketplace, Apps) ou par l'agent avec son accord ; en-tête `Authorization: Bearer` accepté. |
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
seul bouton que l'IA ne peut pas presser. Choix à lui faire valider (QCM du 3/12).

**Son choix (QCM du 3/12) : Approve dans OpenBot**, risque dit et accepté. Encadrement côté JARVIS prévu : l'outil d'envoi
n'envoie qu'un brouillon créé par le jeton d'OpenBot (moins de 24 h), à des adresses à qui il a déjà écrit, plafond par
jour, notification JARVIS à chaque envoi.

**Trouvé ensuite (doc `architecture/structure.md`, certain)** : chaque agent a un niveau « Workspace only », « Ask first »
ou « Full access » ; **« Full access » répond lui-même aux accords d'outils MCP** (la carte Approve n'apparaît pas). L'agent
« Courrier » doit donc être en « Ask first » (ou « Workspace only ») pour que l'envoi montre Approve. Pas encore vérifié :
le comportement exact avec le fournisseur Claude Code (la doc détaille surtout Codex). Chantier interrompu ici le 3/12
(sa question sur la répartition des rôles).

## À construire (après son choix)

1. **Fait (0.156.0)** : profil de jeton « courrier » (pas « exécutant ») : retrouver la personne, exemples de ses mails,
   chercher dans Papiers, brouillon avec pièces de Papiers, envoi borné par JARVIS (détail : `docs/jarvis-os.md`, 0.156.0).
2. **Fait (3/12)** : kit `jarvis-os/openbot/` (voir « Le kit » plus bas).
3. Bancs, fusion, une demande au serveur ; lui : `openbot login`, l'app iPhone, le jeton dans JARVIS.

## Le kit (`jarvis-os/openbot/`, 3/12/2026)

- `install.sh installer | etat | retirer --oui`, lancé en root depuis `/root/rd` (refus depuis `/opt/rd`). Banc :
  `essais/openbot/kit.test.sh` (21 contrôles, simulé ; verrous vus rouges en les retirant), lancé par `node essais/bancs.mjs openbot`.
- **Version figée** : OpenBot 0.82.0 (manifeste du 2/12/2026), SHA-512 écrit dans le kit. L'installeur d'OpenBot
  (`install-server.sh`) prend « la dernière » et croit le manifeste : le kit fait ses deux étapes lui-même (téléchargement,
  vérification, dépliage), puis lance `openbot-server-setup` de la version.
- **Scripts relus** : ceux qui tournent en root (`openbot-server-setup`, `openbot-hosted-update`, `openbot`,
  `openbot-hosted-keyring`) ont été lus dans l'AppImage 0.82.0 le 3/12 ; leurs SHA-256 sont dans le kit, un écart arrête tout.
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
`ANTHROPIC_API_KEY` (payée à l'usage) dans l'environnement d'OpenBot. **À trancher par lui (QCM)** avant la connexion de Claude.

## Répartition, après l'inventaire du 3/12/2026 (sa règle : le bon agent au bon besoin)

Constats vérifiés dans le code d'OpenBot (certain) : les connecteurs MCP sont communs au serveur (`docs/architecture/agents.md` :
« MCP servers are host-global ») et leurs en-têtes sont gardés en clair dans `openbot.db` (`src/backend/mcp-server-store.ts`,
`headers_json`) ; tous les agents tournent sous le même compte ; « Workspace only » ne borne que l'écriture
(`src/backend/agent/developer-instructions.ts` : « You can read files anywhere, run local commands, and use the network ») ;
Computer Use est donné à chaque agent. **Donc aucun agent qui lit le web dans l'instance du courrier.** Deux installations systemd
sur une machine : impossible ; une seconde instance en Docker (`docs/docker.md`, kit `docker/instances/` avec pare-feu) : possible.

Ses choix (QCM du 3/12) :
- Claude dans OpenBot : **son abonnement**, risque accepté.
- OpenBot « Courrier » prend aussi : **relances de dossiers** et **démarches crédit/assurance** (les chiffres restent dans ses
  conversations, sur le serveur ; jamais dans JARVIS, Pilotage ou la mémoire). Pas le mail de candidature (pièces : Papiers seulement).
  **Fait en 0.157.0** : `pilotage_lire` lui ouvre Dossiers et Échéances (lecture seule) ; consigne complétée (relance dans le fil).
- Nod prend en plus : **pages en JavaScript**, **projets de voyage** (prévenir, jamais réserver), **flux d'actualités** (Miniflux),
  **colis des autres transporteurs** (JARVIS lui passe le numéro et le transporteur, jamais le mail).
- Recherche web à la demande depuis l'iPhone : **essai comparé** Nod (Telegram) contre un second OpenBot en Docker, sans JARVIS.

## Second OpenBot (web), dans Docker (kit `jarvis-os/openbot-web/`, 3/12/2026)

Pour l'essai comparé à Nod : la recherche sur le web à la demande depuis l'iPhone (« trouve-moi », vols, promos). Cette
instance ne joint que l'Internet public : ni JARVIS, ni la machine, ni les réseaux privés ; aucun jeton, aucune clé de JARVIS.
Docker parce qu'une seconde installation systemd est impossible et que l'instance du courrier garde son jeton lisible par ses agents.

- `install.sh installer | etat | retirer --oui`, en root depuis `/root/rd` (refus depuis `/opt/rd`). Banc :
  `essais/openbot-web/kit.test.sh` (51 contrôles, simulé par une fausse commande `docker`/`nft`… ; 13 verrous vus rouges en
  les retirant), lancé par `node essais/bancs.mjs openbot-web`.
- **Ce que fait le kit**, dans cet ordre : profil seccomp de la version (téléchargé au tag `v0.82.0`, SHA-256 écrit dans le kit) ;
  image tirée **par empreinte** et version relue ; **pare-feu chargé avant tout** (table nft `inet openbot_web`, remise au
  démarrage avant Docker ; s'il ne se charge pas, `openbot-web-arret.service` arrête le conteneur) : tout ce qui entre par le
  pont `br-obweb` vers la machine est jeté (passerelle, adresse publique, Tailscale/Meshnet, donc JARVIS), et vers les plages de
  `docker/instances/openbot-firewall` (RFC 1918, 100.64/10, 127/8, 169.254/16 dont les métadonnées, multidiffusion…), d'un
  conteneur à l'autre et en IPv6 aussi ; réseau `openbot-web` à lui (pont, sans trafic entre conteneurs, sans IPv6) ; `/data`
  = image ext4 de 8 Go montée par `/etc/fstab` (disque borné) ; conteneur `openbot-web` : aucun port publié, `unless-stopped`,
  1 Go sans échange (`OBW_MEMOIRE`), 1 CPU (`OBW_CPUS`), 1 024 processus, système en lecture seule (tmpfs comptés dans la
  mémoire), `no-new-privileges`, un seul montage, résolveurs publics, aucune variable d'environnement.
- **`etat`** relit tout cela et **sonde depuis l'intérieur du conteneur** (`sonde.sh`, bash `/dev/tcp`) : passerelle du pont et
  chaque adresse de la machine sur 22, 80, 443, 3456 (pont de Nod) et 8787 (JARVIS), 127.0.0.1:8787, 169.254.169.254, les autres
  conteneurs : tous doivent être « coupés » ; 1.1.1.1:443, `api.openbot.run` et le DNS : joignables ; aucune IPv6 globale.
- **Essai réel** (bac à sable de cette session, Docker 29.9.3, réseau et table du kit, sonde du kit dans un conteneur Debian,
  un faux JARVIS sur `0.0.0.0:8787`) : **sans la table**, la passerelle et les deux autres adresses de la machine répondaient
  sur 8787, et 169.254.169.254 aussi ; **avec**, tout est coupé, Internet et le DNS restent bons. L'image d'OpenBot n'y a pas tourné.

Certain (doc et registre lus le 3/12) :
- Image `ghcr.io/nightly-labs/openbot`, index `sha256:3426c43c…3994c` = tag `0.82.0` (même version que le premier ; `latest` y
  pointait ce jour-là), révision 109ed89, 1,4 Go compressée. `seccomp.json` et `docker/instances/` identiques entre `v0.82.0` et `main`.
- Mises à jour : `docs/docker.md` « OpenBot does not update itself in a container » et « A container started with
  docker/compose.yaml or docker run has no request folders, so it offers no update in the app » : rien à couper ; une nouvelle
  version passe par le kit (empreinte relue, banc), mêmes données. Ne jamais revenir à une version plus ancienne (base migrée).
- Statistiques : actives par défaut, à couper dans General settings (`ANALYTICS.md`) ; le kit écrit avant le premier démarrage,
  sous l'UID du conteneur et sans réseau, la préférence `openbot-analytics-preference-v1.json` `{"enabled":false,"keepOff":true}`
  (format lu dans `src/main/analytics-preference-store.ts`, identique en 0.82.0 ; `keepOff` empêche le compte de la rallumer).
- « All agents run as UID 1000 … Put agents that must not share keys in different containers » ; « Host networking removes the
  network isolation » (d'où jamais `--network host`, au prix d'une connexion parfois par TURN, plus lente).
- iPhone : « The phone then shows all servers of the account » (`docs/self-hosted-server.md`) ; un compte peut avoir plusieurs
  serveurs (la liste des serveurs ; 50 pour les serveurs hébergés, `MAX_SERVERS_PER_ACCOUNT`).

Pas certain (à voir au premier `installer`, puis `etat`) :
- **AppArmor d'Ubuntu** : `docs/docker.md` dit non testés les hôtes qui restreignent les espaces de noms utilisateur (Ubuntu 23.10
  et plus) : le conteneur « peut demander un profil AppArmor qui permet userns ». Si le journal (`docker logs openbot-web`) dit
  « cannot make a user namespace », il faudra ce profil (à écrire, banc, son oui).
- `openbot login` dans un conteneur et l'usage à distance d'un conteneur depuis l'app : « Not tested » (doc).
- 1 Go : OpenBot, Chromium et le `claude` d'un tour ; la doc prévoit 2 tours de front jusqu'à 5 Gio. À mesurer
  (`openbot status`) ; `OBW_MEMOIRE=1536m` puis `installer` sinon.
- Pas de `userns-remap` (réglage de tout Docker : Nod, SearXNG et changedetection disparaîtraient) : l'UID 1000 du conteneur est
  l'UID 1000 de la machine (`installer` dit lequel). Pas de LXCFS : le conteneur voit les 4 cœurs.
- **Même compte ou compte à part** : avec le même compte, les deux serveurs sont dans la même app (certain). Mais `/data` garde
  « your account session » (doc), lisible par un agent qu'une page piégée détournerait ; ce que cette session permet sur
  l'autre serveur (celui du courrier) n'est pas documenté. Le plus sûr : un **compte à part** (autre adresse) pour cette instance ;
  l'app iPhone change alors de compte (plusieurs comptes à la fois dans l'app : pas documenté), ou il invite son compte principal
  comme membre de ce serveur (invitations documentées, 3 membres sans licence ; pas essayé). **À trancher par lui (QCM).**
- La connexion de Claude dans ce conteneur y laisse le jeton de son abonnement, lisible par ses agents (même règle que plus
  haut, `docs/provider-terms.md`) ; alternative : une clé d'API à plafond de dépense.

Ce qu'il fera lui-même (Termius, puis l'app) : `sudo docker exec -it openbot-web openbot login` (le compte choisi, code par mail),
`sudo docker exec openbot-web openbot name Recherche-web` ; l'app iPhone (le serveur apparaît dans la liste du compte, ou
`openbot mobile-connect`) ; « Connect » sur la ligne Claude ; vérifier « Share product analytics » coupé ; un agent « Recherche »
en « Ask first », **sans connecteur JARVIS**. Retour arrière : `install.sh retirer --oui` (données gardées dans `data.img`).

### Quel compte pour le second OpenBot (recherche du 3/12/2026, code d'OpenBot 0.82.0, clone `eb9764d`)

Sa demande : « fais des recherches là-dessus, on ne se prononce pas avant ». Constats (certain = lu dans le code ou la doc) :
- **Un serveur garde la session complète de son propriétaire** (certain) : `openbot-central-auth-v1.bin` dans le dossier de données
  (`src/main/account-service-access.ts`), chiffré par le trousseau, dont la clé est elle aussi dans `/data` en Docker ; la doc le dit :
  les agents « already have full access to its files, its keyring » (`docs/self-hosted-server.md`). Cette session **n'expire pas**
  (`apps/auth-api/src/server/session-policy.ts`).
- **Elle vaut pour tout le compte, pas pour ce serveur** (certain) : aucune portée dans `auth_sessions` ; `POST /v2/remote/sessions`
  ouvre une session distante vers tout serveur dont le compte est membre (`remote-control-plane.ts`). Avec le même compte, une page
  piégée qui fait lire `/data` donne la main, en propriétaire, sur l'OpenBot Courrier : écrire aux agents, répondre aux cartes
  « Approve », gérer les connecteurs. Elle permet aussi d'ajouter un téléphone et d'inviter des membres. Seule parade : la révoquer
  dans « Account sessions ».
- **L'app iPhone ne tient qu'un compte à la fois** (certain, `apps/mobile/.../mobile-auth.ts`), mais elle montre tous les serveurs
  dont le compte est membre.
- **Invitations** (certain) : propriétaire, admin, membre ; 3 membres sans licence. La session d'un compte B n'ouvre que les serveurs
  dont B est membre.
- **La connexion Claude reste locale au serveur** (certain) : `~/.claude/.credentials.json` en clair dans `/data`, lisible par les
  agents du conteneur, quel que soit le compte OpenBot.
- Aucune synchronisation de serveur à serveur (agents, mémoires, connecteurs, secrets) trouvée (`docs/architecture/sync.md`).

**Recommandation** : compte OpenBot à part pour le serveur web, puis inviter le compte principal comme admin de ce serveur (une seule
app, le Courrier isolé). Ne jamais inviter le compte du serveur web sur le Courrier. Pour Claude dans le conteneur web : une clé
d'API avec plafond de dépense plutôt que son abonnement (le jeton de l'abonnement y serait lisible par un agent détourné, et
l'abonnement est commun à JARVIS, Hermes et Claude Code).

**Ses choix (QCM du 3/12/2026, 17 h 40)** : compte OpenBot **à part + invitation de son compte principal comme admin** ; Claude
par **son abonnement, risque accepté** (un particulier peut ouvrir la console Anthropic à son nom et plafonner par 10 USD prépayés
sans recharge : proposé, écarté). Installation du serveur web suspendue le 3/12 à 17 h 20, en attendant la mesure de la mémoire.

### Installé sur le serveur (3/12/2026, 17 h 33) et deux défauts corrigés

Par « Serveur JARVIS 3 », avec son oui : échange porté à 4 Go (`/swapfile2`), 909 Mo du premier kit effacés, second OpenBot installé
(kit `cbddb7c`, 38 s), **gardé** : pare-feu, réseau et disque ✓ ; sonde lancée à la main : machine 50/50 coupés, privé et
métadonnées 9/9 coupés, Internet et DNS bons, aucune IPv6 globale ; pas de « cannot make a user namespace » ; aucun compte connecté.
Mémoire disponible 3 799 → 3 143 Mo, échange 1 692 → 1 894 / 4 095 Mo, disque `/` 76 %.
- **`etat` disait « pas de conteneur » alors qu'il tournait** (cause exacte non trouvée là-bas : chaque champ du gabarit Go passait
  seul) ; et le faux `docker` du banc rendait déjà les lignes toutes faites, donc le banc ne pouvait pas le voir. Corrigé : l'inspection
  est lue en JSON (python), l'erreur de Docker est dite telle quelle, et le profil seccomp appliqué est **comparé à celui de la
  version** (Docker en garde le texte entier ; avant, la présence du mot « seccomp= » suffisait). Le faux `docker` rend désormais du
  JSON comme le vrai ; vérifié aussi avec Docker 29.9.3 dans le bac à sable (profil de la version reconnu, conteneur absent : « No
  such container » affiché). Banc 54.
- **1 Go trop juste** : le processus d'affichage d'OpenBot a été tué par manque de mémoire au démarrage (un `oom_kill`), l'app dit
  « low » (340 Mio libres) sans compte ni agent. Plafond par défaut porté à **1536m**.

## Décision finale du 3/12/2026 au soir : un seul OpenBot, un seul assistant (comme Grok Bot)

Sa demande, répétée : « une expérience similaire à Grok Bot », sans jongler entre apps et comptes ; Grok Bot avait le même risque
(mails et web dans le même bot). **Le second OpenBot est retiré et effacé** (serveur, 18 h 07 : conteneur, pare-feu, réseau, disque,
image ; 29 Go libres, 3,9 Go de mémoire disponibles ; échange gardé à 4 Go). **Un seul agent** fait les mails et les recherches web,
dans l'OpenBot du serveur, son compte : consigne `jarvis-os/openbot/consigne-courrier.md` (« Ask first », « always allow » pour la
recherche web, jamais pour `courrier_envoyer`). Ce qui remplace le cloisonnement : les bornes d'envoi de JARVIS (0.156.0), la carte
« Approve » avant chaque envoi, la notification à chaque envoi. Il pourra ajouter d'autres agents dans la même app ; chacun verra le
connecteur JARVIS (les connecteurs sont communs au serveur), donc ni plus ni moins de risque. Le kit `jarvis-os/openbot-web/` reste
dans le dépôt, inutilisé.
