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
| Services locaux du serveur | joints (pas de règle) | coupés (règle nft, comme Orca) : n'enlève rien au courrier ni au web (JARVIS est joint par son adresse publique) |

## Le kit : `jarvis-os/mausbot/` (banc `mausbot`, 49 vérifications ; verrous vus rouges en cassant le kit exprès)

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
`OMB_LOOPBACK_TRUST=service`, `MemoryMax=1500M`, `NoNewPrivileges`, `ProtectSystem=full`) ; table nft `mausbot_jarvis` (mausbot ne
joint en local que 8799, 8800 et le DNS ; **aucun autre utilisateur ne joint les ports de MausBot**, root excepté) ; ufw : 8799 sur
tailscale0 depuis l'iPhone seulement ; refus sous 1 200 Mo disponibles. Jamais : adresse publique, 0.0.0.0, tunnel, relais, Composio.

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
- 4/12/2026, 3 h 20 : **installé sur le serveur** (« Serveur JARVIS 4 », son oui ; 32 s ; 382 Mo, pic 533 Mo). Pas encore relié (Claude non
  connecté, pas de jeton JARVIS). Écarts relevés, à corriger dans le kit avant de relier le courrier : (1) l'adresse IPv6 Tailscale :8799
  répond aux autres utilisateurs du serveur (openbot, orca) ; (2) ports locaux au-dessus de 32767 non bloqués pour `mausbot` (Orca joint) ;
  (3) réseaux Docker sans règle ; (4) root ne joint pas l'IPv4 Tailscale :8799 (réponses rejetées par la dernière règle nft, cause probable) ;
  (5) bot d'accueil en « Accès complet » : `install.sh niveaux` à passer ; (6) `etat` affiche « { / non » pour Claude.
- 4/12/2026, 3 h 45 : comparatif des trois outils (Google Doc « Comparatif OpenBot, MausBot, Orca (4/12/2026) », `RD Assistant/`) :
  MausBot 2e, derrière OpenBot (en service, routines, iPhone), devant Orca ; meilleur garde-fou d'envoi, rien de mesuré sur ses mails.
