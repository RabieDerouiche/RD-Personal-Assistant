# Nod (n8n Labs) en essai « en double » sur le serveur de JARVIS (depuis le 2/12/2026)

À lire avant de toucher à Nod. Kit : `jarvis-os/nod/`. Banc : `essais/nod/banc.sh`. Étude qui a mené ici :
`docs/hermes.md`, « Étude comparative du 2/12/2026 » et suivantes. Rien de personnel ici.

## Pourquoi, et ce qui a été décidé

- Sa demande du 2/12/2026 (après le passage du serveur en VPS-2 : 4 cœurs, 7,7 Go, 75 Go) : « commence la mise en
  place de Nod en double ». Périmètre retenu dans l'étude : **les routines du web seulement** (Prix suivis, Sorties
  du week-end, Digest IA et .NET), avec le jeton « Veilleur » de JARVIS, qui ne voit aucun mail. Hermes garde le
  courrier et les portails, et fait toujours ces trois routines en réel : Nod les fait **en double** (il n'écrit que
  sa ligne du Journal et sa ligne d'État, signées « Nod Web »).
- **Sur l'abonnement** (sa décision du 2/12 : crédits d'API plus tard seulement si l'usage pèse) : Nod n'offre Claude
  que par clé d'API ; le kit passe par **OCP** (pont « OpenAI-compatible » qui lance le vrai `claude` connecté par
  `claude auth login`), sous un utilisateur à part.
- Durée : deux semaines de double, puis comparaison (qualité, pages lues, forfait) et sa décision.

## Ce qui est installé et où (serveur)

| Quoi | Où |
|---|---|
| Docker | paquets d'Ubuntu (`docker.io`, `docker-compose-v2`, `docker-buildx`), journaux bornés (`/etc/docker/daemon.json`) |
| Nod 0.10.9 (commit épinglé) | source `/opt/nod/src` (root), images construites sur place ; pile Compose de `deployment/self-host` + `jarvis-os/nod/compose.jarvis.yaml` |
| Configuration de Nod | `/opt/nod/src/deployment/self-host/.env` (root 600 : jeton d'accès, clé du coffre, mot de passe de la base, réglages ci-dessous) |
| Pont OCP 3.44.0 (commit épinglé) | `/opt/nod/ocp` (root), service `nod-ocp` (utilisateur `nod-ocp`, `/var/lib/nod-ocp` en 0700), clés dans `/etc/nod/` (root 700) |
| Claude Code du pont | `/var/lib/nod-ocp/.local/lib/claude-code` (2.1.332), connexion à part (ni celle de JARVIS, ni celle d'Hermes) |

Versions : `jarvis-os/nod/versions.conf`. Mémoire bornée : serveur 1 Go, navigateur 1,5 Go, espace de travail 1 Go,
base 512 Mo, pont 1,5 Go (`MemoryMax`).

## Garde-fous

1. **Rien de publié hors de 127.0.0.1** : Nod écoute sur `127.0.0.1:4310` ; pas de profil HTTPS ; on y entre par
   Telegram (boutons d'accord) ou, pour la page web, par un tunnel SSH de Termius.
2. **Le pont** n'écoute que sur `172.31.250.1:3456`, l'adresse de l'hôte sur le réseau Docker `br-nod-ocp` où seul
   le conteneur « server » de Nod est branché. Mode `multi` : (certain, code d'OCP et banc) `--tools ""`, Claude
   Code n'y a aucun outil sur la machine. **Mais (certain, banc du 2/12) en mode multi, une requête sans clé est
   servie comme « anonyme »** : la clé (`/etc/nod/ocp-cle`) ne ferme rien seule. Ce qui ferme : la table nft
   `inet nod_ocp` (`nod-ocp.nft`, remise à chaque démarrage par `nod-ocp-nft.service`, exigée par `nod-ocp`) refuse
   le port à tout ce qui n'arrive pas par `br-nod-ocp`, la machine elle-même comprise (jarvis, memoire, hermes…) ;
   ufw ne l'ouvre que sur `br-nod-ocp`. `CLAUDE_NO_CONTEXT` : aucun CLAUDE.md lu. Cache d'une heure (`OCP_CACHE_BREAKPOINT=1h`, celui d'OCP par défaut) :
   l'essai à 5 minutes (pour réduire le coût du cache écrit, 83 % chez Hermes) a fait refuser une requête par l'API
   (400 : un bloc d'une heure, posé par Claude Code, ne peut pas suivre un bloc de 5 minutes ; 2/12, 17 h 23).
3. **Aucune app Composio reliée** : Gmail, l'agenda et Drive de Nod passent par n8n et Composio, qui lisent le
   contenu ; on ne les relie pas. JARVIS est relié comme serveur MCP, jeton « Veilleur » (aucun mail, aucune
   journée, aucun dossier).
4. **Partage d'usage, retours et traces coupés** (`NOD_ANALYTICS_ENABLED=false`, `NOD_FEEDBACK_ENABLED=false`,
   `NOD_TRACES_URL=`, `NOD_ONBOARDING_EMAIL_URL=`).
5. **Les routines disent ce qu'elles ont le droit de faire** (`routines/_commun.md`) : le contrôleur d'actions de
   Nod doit citer ces mots pour laisser passer une écriture ; en routine, une action non couverte n'est pas faite.
6. **Ce que Nod ne protège pas** (dit par n8n) : son espace de travail et son navigateur ont Internet ouvert
   (réseaux privés bloqués) ; c'est pourquoi il n'a que le jeton Veilleur.
7. Mises à jour : à la main seulement (version épinglée, banc, fusion, `install.sh`).

## Mise en service (ordre)

1. Depuis `/root/rd` à jour : `sudo bash /root/rd/jarvis-os/nod/install.sh` (session du serveur, une demande).
2. Lui, dans Termius : `relier.sh claude` (connexion du pont à l'abonnement), `relier.sh telegram` (bot créé chez
   BotFather, `/setjoingroups` Disable), puis, après avoir créé dans JARVIS le jeton fixe « Nod Web » au profil
   « Veilleur », `relier.sh jarvis`.
3. `sudo bash /root/rd/jarvis-os/nod/routines.sh` : les trois routines, 40 minutes après celles d'Hermes.
4. Contrôles : `install.sh --etat`, `routines.sh --liste`, une routine lancée à la main depuis Telegram.

Retirer : `desinstaller.sh` (garde les données) ou `desinstaller.sh --tout`.

## Le banc (`essais/nod/banc.sh`, 23 vérifications)

Images de Nod construites depuis une copie au commit épinglé (au banc seulement : l'autorité du relais de la session
ajoutée aux Dockerfile, les sources Debian en HTTPS, l'archive de rtk prise par git, postgres par mirror.gcr.io).
Prouvé : installation par le kit ; `.env` 600 ; partage d'usage coupé ; 6 services en marche, un seul port publié
(`127.0.0.1:4310`) ; l'API refuse sans le jeton ; Nod parle au modèle par `br-nod-ocp` avec la clé et Sonnet ; la
liaison refuse un jeton qui voit les mails et liste les outils de JARVIS ; OCP démarre en multi sur le pont, lance
`claude` avec `--tools ""`, est fermé depuis la machine et ouvert depuis le réseau de Nod ; les trois routines posées
une fois, avec leur prochain passage ; `--retirer`. Mémoire au repos mesurée : serveur 324 à 338 Mo, base 50 à 63 Mo,
navigateur 33 Mo, le reste moins de 20 Mo (≈ 430 Mo en tout, avant la première tâche du navigateur).

Défauts trouvés par le banc et corrigés avant le serveur : `npm` hors du `PATH` de l'utilisateur du pont ; Nod ne lit
la liste des modèles qu'à son démarrage (« unconfigured » si le pont arrive après : `nod-ocp` redémarre le conteneur
« server » une fois prêt) ; un `DELETE` avec `content-type` refusé (400) ; l'anonymat d'OCP (ci-dessus).

Pas prouvé au banc (à voir sur le serveur) : le vrai `claude` derrière OCP (appels d'outils de Nod, délai, forfait),
Telegram, la liaison au vrai JARVIS en HTTPS public (depuis un conteneur, vers l'adresse publique du serveur), une
vraie routine avec le navigateur.

## La place sur le disque (31/12/2026)

Chaque version construit trois images (environ 6 Go) et du cache ; rien ne les effaçait, et l'installation de la 0.11.4 a rempli le disque.
`install.sh` appelle maintenant `menage-images.sh` : avant de construire, il efface les images `nod-*` des versions autres que la neuve et celle
qui tourne (gardée pour un retour arrière), puis refuse s'il reste moins de 8 Go ; après, il vide le cache de construction. Jamais de force, jamais
un volume ni un conteneur. Banc : `node essais/bancs.mjs nod-images`. Sur le serveur dès que `/root/rd` avance (à joindre à la prochaine demande,
nᵒ 46, étape C ; d'ici là `agents-maj` refuserait une version de Nod, le kit ayant changé hors des lignes de version).

## État

- 2/12/2026 : kit écrit, banc 23 sur 23.
- 2/12/2026, 15 h 38 à 15 h 49 (heure de Paris, « Serveur JARVIS 3 ») : **installé, tous les contrôles bons**, en 11 min.
  OCP `multi`, `Bind: 172.31.250.1`, `Tools: none` ; 4310 sur 127.0.0.1 seulement, 3456 sur 172.31.250.1 seulement ;
  pont fermé depuis la machine (`000`, root et `agents`) ; configuration `compatible`, `claude-sonnet-5-5` ; tables
  `hermes_*` inchangées ; FORWARD en DROP ; `ip_forward` passé à 1 (Docker). Mémoire de la pile : ≈ 450 Mo. Disque :
  19 → 38 Go (images 7 Go, cache de construction 13,25 Go dont 4,4 récupérables : à nettoyer avec son oui).
  La construction a poussé `memoire` dans l'échange ; réglé ensuite par une autre demande (Hindsight à 3 000 / 3 500 Mio,
  échange 359 Mo, 4,4 Go disponibles).
- Reste (lui, dans Termius) : `relier.sh claude`, `relier.sh telegram`, jeton « Nod Web » (Veilleur, « Signe comme » :
  son propre nom) puis `relier.sh jarvis`, puis `routines.sh`.
- 2/12/2026, 17 h 27 : **premier passage manuel de « Prix suivis » par Nod** (en double) : 40 s, 11 appels à Claude par
  le pont, tous bons, aucune demande d'accord ; mémoire au plus 4,2 Go disponibles sur la machine. Rien à relever :
  **plus aucun produit au Statut « Suivi »** dans Prix (le Yoto Player est acheté, le reste « Plus suivi » ; les jeux
  vont dans l'espace « Jeux » de JARVIS depuis la 0.136.0, avec sa propre veille de 18 h). Ligne du Journal L160,
  signée « Nod Web » ; elle dit avoir lu Relevés, alors que sa réponse dit ne pas l'avoir ouvert (petit écart). Le
  navigateur n'a donc pas encore servi : premier vrai essai le jeudi 3/12 à 19 h 40 (Sorties du week-end).
- Correctif du cache (5m → 1h) : demande au serveur envoyée le 2/12 au soir.

- 2/12/2026, 17 h 37 : cache du pont passé à `1h` sur le serveur (`install.sh` 44 s, contrôles bons). Le pont reçoit
  `allowed_warning` sur la limite de 7 jours (remise à zéro le 7/12 à 12 h) : forfait à surveiller.

- 26/12/2026 : **Mise à jour 0.11.4** (0.11.1 → 0.11.4, commit `06ac45b`), relue par la tâche quotidienne. Installation : `compose.yaml`,
  relais Docker et images de base inchangés ; le journal de Caddy perd adresses et en-têtes ; un fichier de construction de plus. Réglages du
  kit toujours lus. Hôtes nouveaux dans le code : `pi.dev` (catalogue public de modèles, lecture sans secret) et `openrouter.ai` (fournisseur
  non relié). À savoir : une routine part avec un décalage fixe de 90 secondes au plus ; pilotage de Chrome et export du journal d'audit
  (options, rien d'activé) ; rotation de la clé du coffre par une commande à la main. Le banc se construit désormais par
  `essais/nod/construire.sh` (les écarts propres au banc y sont écrits).

- 19/12/2026 : **Mise à jour 0.11.1** (0.10.9 → 0.11.1, demandée dans JARVIS le 8/12 pour la 0.10.10 ; pas traitée avant le 19/12,
  réveils de la tâche quotidienne refusés), relue par la tâche quotidienne. 204 commits (`nod-v0.10.9..nod-v0.11.1`, commit `ce67fab`).
  Installation auto-hébergée : `deployment/self-host` change peu (Dockerfile en trois étapes, dépendances copiées par
  `engine-dependencies.mjs` ; `check.mjs` ; `install.sh` affiche l'origine seule) ; `compose.yaml` inchangé ; le relais Docker
  (`docker-proxy.mjs`) **resserre** les règles (variables d'environnement vides exigées partout) et admet un genre de conteneur de plus,
  les « bots » (utilisateur `uid:1003`, cinq variables imposées, dossier de travail du fil) ; rien de privilégié. Réglages posés par le
  kit toujours lus (`NOD_ANALYTICS_ENABLED`, `NOD_FEEDBACK_ENABLED`, `NOD_TRACES_URL`, `NOD_ONBOARDING_EMAIL_URL`, mémoires,
  `NOD_IMAGE_TAG`, `LLM_PROVIDER compatible`, `LLM_MODEL`, `OPENAI_COMPATIBLE_BASE_URL`) ; les nouveaux événements de statistiques
  (`$ai_generation`…) passent par le même interrupteur (`analyticsEnabled`, coupé). Hôtes nouveaux dans le code : ceux des
  fournisseurs déjà connus et `raw.githubusercontent.com` (import d'une skill depuis un lien qu'il envoie). À savoir : un seul modèle
  pour « les routines et ce que Nod lance seul » (deux réglages fondus en un : vérifier après l'installation que les routines restent
  sur Sonnet) ; des « helpers » (bots) avec leurs propres fils, mémoire et dossiers, rien de créé sans lui ; une skill apprise
  enregistrée seulement s'il le demande ; consommation de jetons annoncée en baisse (−32 %, mesure de l'éditeur, pas chez lui) ;
  Claude par l'abonnement via Claude Code en local possible (pas utilisé : le pont OCP reste). **Banc 24 sur 24** sur la 0.11.1.
  Au banc seulement, le relais de la session refuse les archives de GitHub (`github.com/…/archive`, `codeload.github.com`) : rtk pris
  précompilé (vérifié par son sha256, licence prise par git) et copie des voix locales sautée (`copySpeechSources`) ; images de base
  par `mirror.gcr.io` à la même empreinte, autorité du relais et Debian en HTTPS. Le banc lui-même corrigé : sa sonde du pont prenait
  l'image `node` sur Docker Hub (429 : sortie vide, faux échec), elle la prend désormais sur le miroir, même empreinte.
  Sur le serveur : demande nᵒ 32.

- 7/12/2026 : **Mise à jour 0.10.9** (0.10.6 → 0.10.9, demandée dans JARVIS le 6/12), relue par la tâche quotidienne.
  **Sur le serveur le 7/12 à 18 h 40** (`nod/install.sh`, code 0 en 305 s, commit `3f8fcd7`) : services en marche, les mêmes
  4 routines aux mêmes horaires (Prix suivis toujours en pause), jeton de JARVIS accepté à 18 h 40 ; la routine « Veille IA »
  reposée ensuite avec sa nouvelle consigne. Le kit affiche après une mise à jour les étapes d'une première installation : à ignorer.
  Rien qui touche aux garde-fous : aucun changement de `deployment/self-host` ni des Dockerfile ; les réglages posés par le kit
  (`NOD_ANALYTICS_ENABLED`, `NOD_FEEDBACK_ENABLED`, `NOD_TRACES_URL`, `NOD_ONBOARDING_EMAIL_URL`, mémoires, `NOD_IMAGE_TAG`,
  `LLM_MODEL`) existent toujours ; hôtes nouveaux dans le code : seulement ceux de WhatsApp, Telegram et Bifrost (fournisseur
  non relié). À savoir : Nod retient désormais seul les faits que le propriétaire énonce et enregistre une « skill apprise »
  après un travail en plusieurs étapes (sans demande ; « Memory and procedures grant no authority ») ; une page « Artifacts »
  (fichiers et pages HTML produits) ; premier « morning brief » planifié seulement à la première app reliée (aucune ici).
  Construction du banc : images de base par `mirror.gcr.io` (Docker Hub répond 429 à la session). **Banc 24 sur 24**, après un
  défaut du banc corrigé : depuis la 0.141.0, `relier.sh` exige `NOD_BANC_LANCEMENT` en mode banc, que le banc ne passait pas (les
  deux contrôles de la liaison à JARVIS échouaient, quelle que soit la version de Nod).

## Sa décision du 2/12/2026

Claude recommandait Hermes seul (Nod ne peut pas être le seul agent : pas de déclencheur entrant, pas de séparation
courrier / web, portails à reprouver ; la partie web réduite à Sorties et Digest depuis que les jeux sont dans JARVIS).
Son choix : **Nod fait le web, Hermes le courrier et les portails.** Le plan :

| Quand | Quoi |
|---|---|
| jeu. 3/12, 19 h et 19 h 40 | Sorties du week-end : Hermes en réel, Nod en double (premier vrai essai du navigateur de Nod) |
| dim. 6/12, 9 h et 9 h 40 | Prix suivis : rien à suivre aujourd'hui (aucun produit « Suivi ») |
| lun. 7/12, 9 h 10 et 9 h 50 | Digest IA et .NET : Hermes en réel, Nod en double |
| lun. 7/12 après midi | comparaison (Journal « Nod Web » contre « Hermes ») et sa décision de bascule, par QCM |
| à la bascule | routines de Nod en réel (texte commun « en réel » : Sorties, Relevés, `prix_relever`, notification, `routine_fin`) ; `digest-ia`, `prix-suivis`, `sorties-du-week-end` retirées de `jarvis-os/hermes/routines.conf` ; jeton « Hermes Web » retiré ; le bilan du lundi d'Hermes lit aussi les lignes « Nod Web » ; la vue « routines en direct » de JARVIS ne voit pas Nod (lecture du Journal à ajouter) |

### Plus de doublon (sa demande du 2/12/2026 au soir)

Bascule sans attendre la comparaison, à sa demande : **les trois routines du web passent en réel chez Nod**, aux
heures d'Hermes (Prix suivis dimanche 9 h, Sorties jeudi 19 h, Digest lundi 9 h 10). Texte commun « en réel »
(`routines/_commun.md`) : Journal, Relevés, Sorties, `prix_relever`, une notification au plus, `pilotage_etat`,
`routine_fin`. Chez Hermes, les trois sont **en pause** dans `routines.conf` (leurs noms y restent : JARVIS s'en sert
pour `routine_fin`, qui refuse un nom inconnu) ; le jeton « Hermes Web » est à retirer dans JARVIS ; le bilan du
lundi d'Hermes compte aussi les lignes « Nod Web ». `routines.sh` de Nod retire désormais toutes les routines
« JARVIS : » avant de reposer `routines.conf` (les anciennes « (en double) » partent). Banc 24 sur 24.
**Depuis la 0.155.0 (3/12/2026)**, l'horaire se règle dans JARVIS (fiche d'une routine › Horaire : chaque jour, un jour par
semaine, tous les 3 jours, du lundi au vendredi) : JARVIS l'envoie à Nod et le garde dans `/home/jarvis/.jarvis/nod-horaires.json` ;
`routines.sh` reprend cet horaire (cron simple revérifié, sinon celui de `routines.conf`) et remet en pause une routine qui
l'était. Banc : `jarvis-os/server/tests/nod-routines.test.mjs` (faux Nod en HTTP).

## Verdict définitif (2/12/2026 au soir, sa demande)

Nod garde **le web** ; **pas de « Nod Travail »** (le courrier va à Claude Code lancé par JARVIS, les portails restent à
hermes-portail). Le tableau et le plan : `docs/courrier-jarvis.md`. Le plan « entraînement par manches » qui était ici
est remplacé.

## 0.139.0 et la Veille IA (2/12/2026 au soir)

- **Jeux, les prix ailleurs** : routine de Nod chaque jour à 18 h 20 (`jeux_a_relever`, `jeux_ailleurs` : outils du veilleur
  seulement) ; JARVIS doit être en 0.139.0 avec `JARVIS_JEUX_AILLEURS=nod` (sinon les outils répondent que JARVIS relève
  lui-même). Pas de `routine_fin` : JARVIS tient les jeux.
  Depuis la 0.168.0 de JARVIS, elle relève aussi chaque jour les cartes PSN France de 50 à 150 € (`cartes-psn`, toujours en fin
  de liste) ; depuis la 0.167.0, les prix passent d'abord par les comparateurs. Après un changement : `routines.sh` sur le serveur.
- **Veille IA** (sa demande : revues YouTube, experts, articles ; agents, modèles, skills, plugins ; ce qu'on peut
  exploiter chez lui avec des exemples concrets) : le Digest devient « Veille IA », tous les 3 jours à 9 h 10
  (d'abord `10 9 */3 * *`, accepté par Nod au banc ; depuis la 0.141.0, `10 9 1,4,7,…,28 * *` : `*/3` tombait le 31 puis le 1er, remarque de la session du serveur), trois lignes par point (ce qui sort ; ce que ça change chez lui ; le
  scénario à mettre en place, coût ou risque), « 🎯 À essayer en premier » ; le topo complet dans `routine_fin`
  (`rendu`), lu dans JARVIS ; le .NET garde 2 points au plus. Son système y est décrit sans rien de personnel.
- **0.140.0 : la Veille IA rendue structurée** : avant le Journal, Nod appelle `veille_ia_rendre` (outil du veilleur)
  avec ses points (titre, sortie, lien, quoi, chez_toi, scenario, cout, risque, categorie, source), `a_essayer` et
  `non_controle` ; JARVIS l'affiche en cartes (vue « Veille IA », tuile d'Espaces). `_commun.md` l'autorise. Il faut
  JARVIS 0.140.0 et relancer `routines.sh` pour que Nod reçoive le nouveau texte.
- **0.141.0 : « Lancer maintenant »** : JARVIS lance la routine « JARVIS : Veille IA (tous les 3 jours) » par l'API de Nod
  (`POST /api/schedules/:id/run`, sur la machine). À poser une fois : `sudo bash /root/rd/jarvis-os/nod/relier.sh lancement`
  (sans saisie ; jeton dans `/etc/jarvis/nod-lancement.env`, 600), puis `systemctl restart jarvis`. Retour arrière :
  `relier.sh lancement-retirer`. Nod relit la liste des outils de JARVIS toutes les 10 min au plus (`catalogMs`) : un outil
  nouveau de JARVIS (jeux, `veille_ia_rendre`) lui arrive sans relier de nouveau.

- **0.178.0 (7/12/2026) : la veille ne parle que de ses outils** : `jarvis-os/nod/outils.conf` (lu par JARVIS, rendu à Nod en tête
  de `digest_deja_dit` avec ce qu'il a écarté et retenu : la liste se change sans reposer la routine, un redémarrage de JARVIS
  suffit) ; JARVIS laisse de côté un point sur un autre outil et le dit à Nod dans la réponse de `veille_ia_rendre` ; un nouvel
  outil : `genre: "nouveau"`, `gain`, `remplace`, deux au plus ; « rien de neuf » (`points: []`) est un résultat normal ; plus de
  `jarvis_notifier` dans cette routine. Le contexte passe par `digest_deja_dit` (outil que Nod voit déjà) et non par un outil neuf.
  Consigne : `jarvis-os/nod/routines/digest-ia.md` ; à reposer par `routines.sh` après la mise à jour. Détail : `docs/jarvis-os.md`, 0.178.0.
- **0.181.0 (7/12/2026) : la « sortie majeure »** : en plus des deux nouveaux outils, la veille garde UNE sortie majeure par passage
  (un agent ou un assistant grand public d'un grand éditeur devenu disponible en France, même concurrent d'un de ses outils) :
  `genre: "sortie"`, `gain` (ce qu'il fait de plus, ou « rien de plus que … »), `remplace` ; confirmée par la page officielle ;
  quatrième source de la consigne (une ou deux recherches sur les grands éditeurs). JARVIS la marque `majeure` et l'app dit
  « Sortie majeure ». Consigne à reposer par `routines.sh` après la mise à jour. Détail : `docs/jarvis-os.md`, 0.181.0.
- **0.213.0 (21/12/2026) : un seul point par outil pour ses versions** : la consigne demande la dernière sortie d'un outil, les
  versions intermédiaires dedans ; la même règle lui arrive par `digest_deja_dit` (effective au redémarrage de JARVIS, sans reposer la
  routine). JARVIS regroupe de toute façon les versions d'un même outil (écran, « Retenu », liste de Claude Code). Détail : `docs/jarvis-os.md`, 0.213.0.
- **0.215.0 (21/12/2026) : rien sur une version déjà installée** (OpenBot, Nod, Hermes : la version du kit, donnée par `digest_deja_dit`) ;
  JARVIS la retire de toute façon de la pile, et ce qu'il avait retenu qu'elle couvre passe seul à « fait ». Détail : `docs/jarvis-os.md`, 0.215.0.
- **Un outil neuf de JARVIS n'est vu qu'au passage d'après (3/12/2026, premier « Lancer maintenant »)** : la Veille IA a tourné mais a écrit « l'outil veille_ia_rendre n'existe pas dans ma connexion ». Lu dans le code de Nod (`src/server/discovered-connections.ts`, `servers`) : chaque tour d'une routine prend la liste des outils de JARVIS avec `allowStale` ; passé 10 min (`catalogMs`), Nod rend la liste **gardée du passage précédent** et ne la relit qu'en arrière-plan. Le premier passage après une mise à jour de JARVIS voit donc les outils d'avant la mise à jour ; le suivant voit les nouveaux. Ce passage-là a pris la liste de la 0.138.0 (avant la 0.140.0). Ses 7 points sont au Journal et dans le compte rendu de `routine_fin`, pas en cartes.

**Recherche web privée (0.149.0, 3/12/2026)** : Nod cherche d'abord par l'outil `web_rechercher` de JARVIS (SearXNG du serveur, `docs/searxng.md`), puis ouvre les pages trouvées dans son navigateur.

## Essai web Nod contre Hermes (3/12/2026, l'après-midi)

Lancé par « Serveur JARVIS 3 » avec son oui (six passages prévus, un de chaque côté pour Veille IA, Prix suivis, Sorties).
**Côté Hermes, aucun passage** : ses trois routines étaient en pause dans son cron, et `routines.sh --lancer` répondait
« passage lancé » alors qu'Hermes ne fait pas passer une routine en pause (`last_run_at` resté vide). Corrigé : `--lancer` refuse
désormais une routine en pause chez Hermes et dit la marche à suivre pour un passage unique (`--reprendre`, `--lancer`, puis
`--pause` une fois le passage fini) ; banc `essais/hermes/lancer.test.sh` (vu rouge sur l'ancien code). La comparaison est à refaire.
Côté Nod (passages réels) : **Veille IA** 17 h 19 → 17 h 22, 20 appels, « succeeded » mais **aucun texte rendu** (`messageText`
vide) : à comprendre ; **Prix suivis** 26 s, rien à suivre (aucun produit « Suivi »), Journal et État écrits ; **Sorties**
17 h 22 → 17 h 30, 40 appels, 3 idées écrites dans Sorties, prix et horaires non vérifiés ; il note que la recherche web de JARVIS
refuse faute de SearXNG installé. Les routines d'Hermes sont restées en mode « double », en pause : à remettre en réel (retour
arrière déjà accordé). 55 appels à Claude de Nod en 2 h, l'alerte du forfait sur presque chacun.

**8/12/2026 (JARVIS 0.193.0)** : JARVIS relève toutes les 10 minutes l'état de chaque routine de Nod (pause, reprise, horaire) et
lit son historique (`/api/schedule-runs`) pour le tableau du Bilan de la semaine d'OpenBot : passages attendus, tenus, manqués, en
échec, « réussis » sans rien reçu. Lecture seule, rien ne change chez Nod. Détail : `docs/jarvis-os.md`, 0.193.0.
