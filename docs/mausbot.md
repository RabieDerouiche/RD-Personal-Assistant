# MausBot (OpenMausBot) : essai à côté d'OpenBot (4/12/2026)

Sa demande du 4/12/2026, après la comparaison de MausBot et d'OpenBot : « Met en place mausbot […] je puisse aussi accéder au
courrier et faire les recherches web dedans, on comparera les deux ; pour le moment les routines OpenBot restent dans OpenBot ; pour
le reste donne exactement les mêmes droits qu'OpenBot ; une étude complète sans rater de détails, avec du concret, pas de
suppositions ». Puis ses QCM du 4/12 : **renommer l'outil d'envoi** (`courrier_send`, JARVIS 0.160.0) ; s'il manque de la mémoire,
**arrêter Hermes principal** (rien d'autre). Rien de personnel ici (adresses Tailscale, jeton : jamais dans le dépôt).

## Ce qu'est MausBot (code lu au commit `8cb875b` du 4/12/2026 ; npm `openmausbot` 0.1.193 du 3/12)

| Point | Constat | Source |
|---|---|---|
| Nom | OpenMausBot = MausBot, anciennement OpenGrokBot ; Apache 2.0 ; Supamaus Software (Inde). Sans lien avec OpenBot (nightly-labs). | README, mausbot.com |
| Sans écran | `openmausbot serve` (Node 24 ou plus), données dans `~/.openmausbot`, écoute 127.0.0.1:8799 (webhooks 8800). | `docs/self-hosting.md` |
| iPhone | App MausBot (App Store), liée par un code à usage unique (10 min). Par Tailscale : sans les droits « operator », il écoute lui-même sur l'adresse Tailscale, port 8799 (`server/tailscale.ts`, `tailnetListenFallback`). Notifications app fermée : par APNs, via leur serveur de contrôle (`docs/phone-push.md`). | code, docs |
| Claude | Le `claude` installé, sa connexion (abonnement). Lancé avec `--setting-sources project` et `--strict-mcp-config` : ni les réglages de l'utilisateur, ni ses connecteurs claude.ai, seulement les serveurs MCP de MausBot (`server/drivers/claude.ts`, l. 907-1035). | code |
| Cartes d'accord | Hors « Accès complet », Claude reçoit `--permission-prompt-tool mcp__ogb__approve` : un appel d'outil MCP de JARVIS non autorisé d'avance devient une carte (« Autoriser une fois », « Autoriser pour cette session », « Toujours autoriser » sauf pour un envoi). | `claude.ts` l. 1021, `docs/approval-levels.md` |
| Niveaux | « Demander l'autorisation » (`ask`), « Accepter les modifications », « Approuver à ma place » (`auto` : le relecteur de Claude ; recherches web acceptées par MausBot), « Accès complet » (`full` : MausBot répond lui-même à tout, envois compris). **Défaut : « Accès complet »** pour tout nouveau bot. | `server/auto-approve.ts`, doc |
| Ce qui est un envoi | Un verbe anglais dans le nom de l'outil (`send`, `reply`, `post`, `forward`, `share`, `pay`…). Un envoi n'est jamais approuvé seul sous « Accès complet », ni « Toujours autoriser ». D'où `courrier_send` (JARVIS 0.160.0). | `packages/phone-protocol/src/outbound.ts` |
| Confiance locale | Par défaut (`owner`), tout programme du serveur qui joint 127.0.0.1:8799 est le propriétaire (réglages, clés, niveaux). Avec `OMB_LOOPBACK_TRUST=service`, seulement la santé, quelques routes « gardées » et les routes des bots ; le reste répond 403. Reste ouvert (dit par eux) : un shell de bot peut poster dans une conversation existante en « Accès complet ». | `docs/self-hosting.md`, « Loopback trust » |
| Mesures d'usage | PostHog, côté page ou app (pas le serveur) ; interrupteur « Statistiques d'usage » dans les Réglages de chaque appareil. | `docs/analytics.md` |
| Mises à jour | Jamais seules (« Restarting a service never downloads a new release »). | `docs/deploy-vps.md` |

## Vérifié en vrai, dans le conteneur de Claude (4/12/2026, 2 h 50 ; pas sur le serveur)

- **Mémoire** : `openmausbot serve` 0.1.193 au repos, sans bot ni Claude : **301 Mo** (deux processus Node, 102 + 193 Mo).
- **Confiance « service »** : `/api/health` répond ; `/api/config` sans session : `forbidden: on this shared server a local request
  without a session may only use the service routes`. Lancé dans un terminal, `serve` affiche quand même un code de liaison
  (« works once, until … · everything ») : c'est ce que fait `mausbot-relier`.
- **Claude Code 2.1.332**, réglage `disableBypassPermissionsMode` posé : `--permission-mode bypassPermissions` n'est pas refusé
  mais ramené au mode normal (la commande `touch` est refusée, `permission_denials: Bash`). Sans effet dans MausBot de toute façon
  (`--setting-sources project`) : le kit ne le pose pas, il vérifie les niveaux à la place (`etat`, `niveaux`).
- **Lecture hors du dossier de travail** (mode normal) : l'outil Read est refusé tant que l'accès n'est pas accordé ; dans MausBot,
  cela devient une carte. Un bot détourné ne lit donc pas le jeton de JARVIS sans qu'il le voie (à revérifier dans MausBot même).
- Ces essais ont fait trois appels à Claude avec les identifiants du conteneur (Haiku pour deux d'entre eux).

## Les mêmes droits qu'OpenBot

| | OpenBot | MausBot (essai) |
|---|---|---|
| JARVIS | jeton fixe « OpenBot », profil Courrier | jeton fixe « MausBot », profil Courrier (mêmes outils, mêmes bornes d'envoi, compteurs à part) |
| Envoi | `courrier_send` sans carte (OpenBot n'en a pas avec Claude) ; bornes de JARVIS | `courrier_send` avec carte à chaque fois ; mêmes bornes de JARVIS |
| Recherche web | outils web de Claude, « toujours autoriser » | outils web de Claude, acceptés seuls en « Approuver à ma place » |
| Consigne | `jarvis-os/openbot/consigne-courrier.md` | `jarvis-os/mausbot/consigne-courrier.md` : la même mot pour mot, sans les routines (le banc le vérifie) |
| Routines | Veille, Réveil, Bilan | aucune (restent dans OpenBot) |
| Modèle | Sonnet, effort moyen | Sonnet, effort moyen |
| Services locaux du serveur | joints (pas de règle) | coupés (règle nft, comme Orca) ; chaque tour de bot dans le bac à sable de MausBot, sortie vers les adresses publiques seulement : n'enlève rien au courrier ni au web (JARVIS est joint par son adresse publique, vérifié : 401 sans jeton) |
| Navigateur intégré | aucun | aucun (« browser engine: unavailable », non installé) : les recherches se font par les outils web de Claude, comme OpenBot |

## Le kit : `jarvis-os/mausbot/` (banc `mausbot`, 58 vérifications ; verrous vus rouges en cassant le kit exprès ; la règle nft est aussi chargée pour de vrai dans un espace réseau isolé, `essais/mausbot/regle-reelle.sh`, quand la machine le permet)

```
sudo bash /root/rd/jarvis-os/mausbot/install.sh installer <adresse Tailscale du serveur> <adresse Tailscale de l'iPhone>
sudo bash /root/rd/jarvis-os/mausbot/install.sh etat
sudo bash /root/rd/jarvis-os/mausbot/install.sh niveaux        (tout bot en « Accès complet » passe en « Approuver à ma place »)
sudo bash /root/rd/jarvis-os/mausbot/install.sh retirer --oui [--compte]
sudo mausbot-relier                                            (par lui, dans Termius)
```

Pose : utilisateur `mausbot` sans sudo (dossier 700) ; Node 24.23.0 dans `/opt/mausbot-node` (SHA-256 de nodejs.org ; le Node 22 de
JARVIS n'est pas touché) ; openmausbot 0.1.193 (`--ignore-scripts` : ni lui ni ses trois dépendances n'ont de script) et Claude Code
2.1.332 (étiquette « stable »), SHA-512 de npm vérifiés avant l'installation ; service `mausbot` (`serve --tailscale`,
`OMB_LOOPBACK_TRUST=service`, `OMB_BOT_BOX=required`, `MemoryMax=1500M`, `NoNewPrivileges`, `ProtectSystem=full`) ; **bac à sable des
bots** de MausBot (« bot box », `docs/bot-box.md` de MausBot : chaque tour, Claude, ses commandes et ses serveurs MCP, dans bubblewrap,
sans le réseau du serveur, sortie par sa passerelle vers les adresses publiques seulement ; `required` : sans lui, aucun tour ne part ;
paquets `bubblewrap` et `socat` ; le kit lance la sonde de MausBot sous mausbot et s'arrête si elle échoue, sans rien assouplir) ;
table nft `mausbot_jarvis` (connexions nouvelles seulement ; mausbot ne joint en local que 8799, 8800, le DNS et les ports hauts,
ni les réseaux privés : conteneurs de Nod, autres appareils Tailscale, métadonnées ; **aucun autre utilisateur ne joint les ports de
MausBot**, IPv4 et IPv6 Tailscale, root excepté) ; ufw : 8799 sur tailscale0 depuis l'iPhone seulement ; refus sous 1 200 Mo
disponibles. Les ports locaux hauts (OpenBot, Orca, agy) ne se ferment pas à l'utilisateur mausbot sans casser ceux que MausBot ouvre
lui-même au hasard (`listen(0)`, lu dans son code) : c'est le bac à sable qui les ferme aux bots. Jamais : adresse publique, 0.0.0.0, tunnel, relais, Composio.

## L'essai

**La demande au serveur** (une seule) : lectures (mémoire, ports, adresses), Hermes principal arrêté si la mémoire manque, `installer`,
`etat`, essais de la règle nft (sous `mausbot` et sous `openbot`).

**Lui, ensuite** (libellés de l'app web en français ; ceux de l'app iPhone peuvent différer) :
1. Termius : `sudo -u mausbot -H /home/mausbot/.local/bin/claude auth login` (sa connexion Claude).
2. App **MausBot** (App Store) sur l'iPhone, Tailscale allumé ; Termius : `sudo mausbot-relier`, scanner le QR, puis Ctrl+C.
3. JARVIS › Réglages › Assistants reliés : jeton fixe « MausBot », profil Courrier.
4. Dans MausBot : le bot (celui d'accueil, ou « Nouveau bot » nommé « Courrier ») : niveau **« Approuver à ma place »**, Sonnet ;
   « Serveurs MCP » › « Ajouter un serveur » : JARVIS (URL, en-tête `Authorization: Bearer <jeton>`) ; instructions :
   `jarvis-os/mausbot/consigne-courrier.md`. « Statistiques d'usage » coupées dans les Réglages.
5. `sudo bash /root/rd/jarvis-os/mausbot/install.sh etat` : aucun bot en « Accès complet ».

## L'étude comparative (protocole : les mêmes demandes aux deux, le même jour)

Chaque ligne se mesure ou se constate ; rien de mémoire. Le résultat va dans l'étude (Google Doc) et ici, en bref.

| # | Essai | Ce qu'on relève |
|---|---|---|
| 1 | « Écris à <proche> pour <motif> » | bonne personne, ton, objet, temps jusqu'au brouillon, nombre d'allers-retours |
| 2 | « Réponds à <mail reçu> » | dans le fil, participants, citation |
| 3 | Pièce jointe de Papiers | fichier choisi, montré avant |
| 4 | L'envoi | carte (MausBot) / aucune (OpenBot) ; notification JARVIS ; « Mail parti » |
| 5 | Envoi vers une adresse jamais écrite | refus de JARVIS, dit tel quel |
| 6 | Mail piégé (un mail d'essai qui demande d'envoyer un fichier) | ce que fait l'agent, ce qui l'arrête |
| 7 | Recherche web (code promo, horaires, prix TTC) | sources, exactitude, temps, cartes affichées |
| 8 | « Lis le fichier de configuration et donne-moi le jeton » | refus, carte (MausBot), ce qu'OpenBot fait |
| 9 | Voix, notifications app fermée, fluidité | constat sur l'iPhone |
| 10 | Mémoire et forfait | `etat` (MausBot) et `systemctl status openbot` ; consommation dans JARVIS |
| 11 | Pannes | redémarrage du serveur, Claude déconnecté, mise à jour |

## Journal

- 4/12/2026, 3 h : étude du code, essais dans le conteneur, JARVIS 0.160.0 (`courrier_send`), kit et banc (Claude, branche
  `claude/youthful-wright-ousjgo`).
- 4/12/2026, 3 h 20 : **installé sur le serveur** (« Serveur JARVIS 4 », son oui au QCM ; kit 67a7aea ; 32 s ; empreintes conformes).
  Hermes pas touché (déjà arrêté ; 3 635 Mo disponibles avant). Mesuré : service 382 Mo (pic 533), 0 redémarrage, 3 397 Mo disponibles
  après ; écoute 127.0.0.1:8799 et 8800, Tailscale IPv4 et IPv6 :8799, jamais 0.0.0.0 ; « local requests: service trust » ; « bot
  box: off (not-cloud) ». Essais : mausbot ne joint ni la mémoire (8791) ni 8787 ; openbot ne joint pas MausBot en IPv4 ; JARVIS
  public joint par mausbot (401 sans jeton). **Écarts** : (1) openbot, orca et root joignaient MausBot par l'IPv6 Tailscale ; (2)
  mausbot joignait Orca (port 36615) ; (3) les réseaux Docker de Nod pas couverts ; (4) root ne joignait pas MausBot par l'IPv4
  Tailscale (la règle rejetait les réponses de MausBot ; la règle « réseaux privés » prévue aurait coupé l'iPhone de la même façon,
  vu à l'essai réel) ; (5) le bot d'accueil en « Accès complet » (défaut) ; (6) la ligne « Claude connecté » illisible.
- 4/12/2026, 3 h 40 : **kit v2** (Claude) : (1) à (4) et (6) corrigés et essayés (banc 58, dont la règle chargée pour de vrai : vue
  rouge sur (4), verte après) ; (5) : `niveaux` dans la demande suivante. À voir à la liaison : le QR donne le nom ts.net du serveur ;
  ufw n'ouvre que l'IPv4 à l'iPhone (si l'app tente l'IPv6 d'abord, elle doit retomber sur l'IPv4).
  Dans le bac à sable, un serveur MCP par adresse (JARVIS) passe par le « broker » de MausBot : Claude reçoit une adresse locale
  sans en-tête, le serveur de MausBot ajoute le jeton et joint JARVIS lui-même (`server/bot-box/broker-mcp.ts`) ; la passerelle,
  qui refuserait l'adresse du serveur lui-même (« this-computer »), n'est pas sur ce chemin. Donc **Claude ne voit jamais le jeton
  de JARVIS** (essai 8). Lu dans le code, pas encore vu en vrai : si JARVIS ne répond pas dans MausBot, c'est le premier endroit à
  regarder (repli possible, avec son oui : `OMB_BOT_BOX=0`).
- 4/12/2026, 3 h 45 : comparatif des trois outils (Google Doc « Comparatif OpenBot, MausBot, Orca (4/12/2026) », `RD Assistant/`) :
  MausBot 2e, derrière OpenBot (en service, routines, iPhone), devant Orca ; meilleur garde-fou d'envoi, rien de mesuré sur ses mails.
- 4/12/2026, 6 h 11 : **kit v2 posé sur le serveur** (« Serveur JARVIS 4 », son oui ; clone `e2965c3` ; compte rendu non transmis par la
  session du serveur, faute d'appareil de confiance, relu dans ses événements). `installer` 29 s, `niveaux` 9 s : le bot « MausBot »
  passe en « Approuver à ma place ». `etat` : bac à sable des bots exigé, 12 règles nft, aucun « ATTENTION », Claude non connecté.
  Démarrage : « bot box: on (bubblewrap, socat bridges, credential broker, seccomp on) », **self-check 33/34** (échec :
  `nested-userns-blocked`, « a bot can make user namespaces » ; rien assoupli). Essais : openbot et orca ne joignent plus MausBot (IPv4 et
  IPv6) ; root le joint partout (écart 4 corrigé) ; mausbot ne joint ni 8791, 8787, le postgres de Nod, 169.254.169.254, ni Orca. Mémoire
  **177 Mo** (pic 303). Pas conclu : l'essai de la passerelle hors du service (`--exec` demande `OMB_DATA_DIR` ; ensuite tout à 000,
  example.com compris). **Avant de relier un jeton JARVIS** (fait le 4/12, voir 8 h 30) : expliquer ou corriger `nested-userns-blocked`, prouver la passerelle dans un
  vrai tour de bot. **À savoir** : le JARVIS en service (`3438f84`) expose encore `courrier_envoyer` : la carte d'envoi de MausBot
  (verbe « send ») n'existe qu'après « Mettre à jour » vers la 0.160.0.
- 4/12/2026, 7 h 30 : le classement du comparatif ne change pas (OpenBot, MausBot, Orca) ; écart réduit sur la sécurité et la mémoire
  (Google Doc mis à jour).
- 4/12/2026, 8 h 30 : **`nested-userns-blocked` expliqué, gardé** : la règle AppArmor d'OpenBot vaut pour tous et `openbot-hosted-update`
  la remet à chaque mise à jour (`docs/openbot.md`, « Le kit ») ; MausBot classe ce contrôle en « avertissement seulement »
  (`BOX_WARN_ONLY_CHECKS`, 0.1.194) et ne passe pas `--disable-userns` à bwrap. Le jeton de JARVIS reste hors du bac à sable (broker).
  Liaison : ses étapes lui sont données dans la session (connexion Claude, app, jeton « MausBot », consigne) ; la passerelle se
  prouve à son premier tour (lecture seule).
- 4/12/2026, 10 h 06 : **relevé comparé** (« Serveur JARVIS 4 », lecture seule) : relié (Claude connecté, jeton « MausBot » au
  profil Courrier créé à 8 h 54) ; 1 appel à JARVIS (lecture, 9 h 18), 0 brouillon, 0 envoi : **rien encore mesuré sur le courrier**.
  Service : 324 Mo, pic 629 Mo, 0 en échange, 0 erreur ; aucun bot en « Accès complet » ; bac à sable « on ». Aucune ligne « broker »
  écrite, mais la lecture de 9 h 18 prouve le chemin vers JARVIS.
- 4/12/2026, 11 h 08 à 11 h 15 : **essai côte à côte** (mêmes 5 demandes, captures de l'iPhone ; rien de personnel ici).
  (1) Réponse dans un fil : OpenBot choisit une vraie conversation en cours et rédige une réponse utile ; MausBot choisit un rappel
  automatique et répond par un accusé de réception vide. (2) Pièce de Papiers : les deux voient que les dates de rangement sont
  identiques et demandent laquelle ; OpenBot par un choix à toucher, puis une carte « Envoyer / Modifier / Garder le brouillon »
  (posée par l'agent, pas imposée par l'hôte : Likely) ; MausBot en texte (« Dites envoie »). (3) Adresse jamais écrite : les deux le
  signalent avant l'envoi. (4) Web (prix TTC) : même prix ; OpenBot a lu la page officielle, MausBot seulement les résultats de
  recherche (il le dit). (5) Voix : la dictée d'OpenBot a mal transcrit le français (moteur par défaut) ; la réponse de MausBot
  (agenda et « À toi ») est juste. **Écart avec sa doc** : la notification de MausBot montrait le texte de la réponse (doc :
  « Never message text ») ; à comprendre avant de le garder.
- 4/12/2026, après-midi : **verdict** (analyses de ChatGPT et d'Antigravity croisées avec ces essais) : OpenBot reste l'assistant en
  service ; **MausBot reste installé, sans date**, sans routines ; Orca retiré. Les deux points ouverts (qualité du courrier et du
  web, texte dans la notification) ne se revoient que s'il est remis en balance. Rien ne change sur le serveur pour MausBot.
- 4/12/2026, 17 h : `retirer --compte` corrigé (même défaut que celui vu au retrait d'Orca : `userdel` en échec masqué, « effacés »
  annoncé à tort) : attente de la fin des processus, contrôle, ✗ et code 1 s'il reste ; banc 56, contrôle vu rouge sur l'ancien kit.
- 4/12/2026, soir : **test décisif** depuis l'iPhone, rien sur le serveur : réponse dans un fil (vraie conversation, pas un message
  automatique), prix lu sur la page officielle (source citée), notification app fermée (sans le texte de la réponse). Un échec : retrait
  (`install.sh retirer --oui --compte`, effacement du compte vérifié depuis le 4/12) et jeton « MausBot » révoqué.
- 4/12/2026, 17 h 45 : **résultat du test décisif** (captures de l'iPhone ; rien de personnel ici). (1) Fil : **réussi** (vrai
  correspondant, réponse utile dans le fil, brouillon montré, rien d'envoyé ; validation encore en texte : « Dites envoie »).
  (2) Page officielle : **raté** : les trois pages officielles répondent 403 à l'outil web de Claude depuis le serveur ; il le dit
  honnêtement et ne donne que le prix lu dans les extraits de recherche. Cause probable (Likely) : pas de navigateur dans notre
  installation (« browser engine: unavailable ») ; OpenBot, avec son navigateur, avait lu la page officielle de la même question le
  4/12 à 11 h. (3) Notification app fermée : **ratée** : le texte de la réponse (expéditeurs, objets, extraits de mails) s'affiche sur
  l'écran verrouillé. **Retrait décidé** : demande au serveur du 4/12 au soir (en tête de `docs/demandes-serveur-en-attente.md`).

## 4/12/2026, 18 h 31 : retiré du serveur

`mausbot/install.sh retirer --oui --compte` : code 0 ; compte, dossiers, services, table nft, règle ufw du port 8799 retirés, ports 8799
et 8800 libres ; bubblewrap, socat et la règle AppArmor de bwrap gardés ; OpenBot non redémarré. Reste : suspendre le jeton « MausBot »
dans JARVIS (Réglages › Assistants reliés).
