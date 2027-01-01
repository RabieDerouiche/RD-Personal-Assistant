# Travail en cours : à reprendre, pas à refaire

Sa remarque du 26/11/2026. **Un chantier à la fois ; chaque chantier fini est fusionné et poussé avant le suivant.**

**Un seul « État » ici, court.** À chaque étape finie, il est **remplacé** (pas empilé : ce fichier se relit à chaque reprise) ; l'ancien part en tête de `docs/en-cours/archives.md`. Les états du 26/11 au 2/12 à midi y sont, texte inchangé.

## Méthode pour ne rien reperdre (sa demande du 27/11/2026)

- Chaque étape finie est commitée et poussée ; cette note est mise à jour dans le même commit.
- Un agent coupé par la limite n'est pas relancé pour finir un reste : la session principale finit à partir du travail sauvegardé.
- Bancs : `node essais/bancs.mjs` ; la CI GitHub Actions (`.github/workflows/bancs.yml`, quatre tâches) passe aussi tous les bancs à chaque poussée sur `main`, `claude/**` et `gemini/**` (hors docs) : la lire avant de relancer un passage complet ici.
- Pas de travail lourd dans l'heure qui précède ses routines (Veille 7 h 40, CRA de la semaine le vendredi à midi).
- À décider et risques du chantier F : `suite-mails.md` (dont la structure de `jours.json` pour le dépôt du CRA signé par Hermes) ; le dépôt du CRA signé : `suite-cra-signe.md`.

**Hermes attend au lieu d'échouer (0.219.0, page v17.30, 30/12/2026 ; branche `claude/sleepy-gauss-4jxd9i`)** — Cause du CRA de la semaine du 21/12 non passé : connexion Claude d'Hermes
finie (30 jours) et coffre refermé par une mise à jour automatique du système. Le correctif vérifie les deux avant chaque passage, garde le oui, prévient et repart seul (`docs/hermes-portail.md`,
« Quand Claude ou le coffre manque »). En service depuis le 30/12 à 11 h 53 (demande nᵒ 49 faite, jeton d'un an en place). Reste : le coffre à rouvrir par lui, puis « Relancer Hermes » pour la semaine du 21/12 ; c'est aussi la première preuve d'un passage réel avec le jeton ; ensuite la note de
télétravail du 31/12 et le CRA du 1/1 à voir passer. Hermes 1.1.2 (nᵒ 46, étape C) seulement après ces deux-là.

**OpenBot 0.97.0, Nod 0.11.4 et JARVIS 0.219.1 (31/12/2026)** — En service depuis 14 h 24 (demande nᵒ 47 faite) ; JARVIS lit les versions qui tournent.
Réveil du 31/12 à 18 h 15 et Veille du 1/1 passés avec la 0.97.0. Reste : Hermes 1.1.2 (nᵒ 46, étape C) après le CRA du 1/1 et la note de télétravail de décembre, arrêtée le 31/12 par son garde-fou
(appel de charges qui ne couvre pas le mois) ; joindre à cette demande `git -C /root/rd pull` (ménage des images de Nod, `docs/nod.md`, « La place sur le disque ») et l'effacement de
`/root/avant-openbot-0.97.0` ; « Proactivity » et le niveau d'accord des agents, dans l'app OpenBot. OpenBot 0.98.1 (diffusée à tous le 1/1) : dans le kit le 1/1/2027, installée par `agents-maj` (première fois avec des empreintes root changées : résultat à lire dans JARVIS au passage suivant) ; `/root/rd` avance alors seul, avec le ménage des images de Nod. Suite tenue par la session « Mises à jour des agents 5 » : le 2/1, si le CRA du 1/1 est passé, envoyer la demande d'Hermes 1.1.2 (la note de télétravail, en attente d'un document, ne la retient plus). Skills servies par MCP
(Claude Code 2.1.353) : ni avec `claude -p`, ni avec l'Agent SDK, ni dans les sessions cloud planifiées.

**Mises à jour en autonomie (26/12/2026)** — OpenBot, Nod, Hermes, Claude Code et JARVIS se mettent à jour sans demande ni accord (`docs/jarvis-os-reprise.md`,
« Mises à jour des agents », point 0). Dans les kits : Nod 0.11.4, Hermes 1.1.1 (plugin `4ee5f2e`, Claude Code 2.1.352), JARVIS 0.218.0 (`jarvis_versions_suite`
ouvre la demande sans clic). En service après la **demande nᵒ 45** (envoyée le 26/12), dont le compte rendu dit le reste. Session du réveil de 9 h 40 : « Mises à jour des agents 5 » (`session_01JvDfwwziiZ8zXwwM9bdHiZ`, depuis le 31/12) ; la 4 envoie les demandes au serveur, sa tâche est coupée ; la 3 a accepté la carte « appareil de confiance » et sa tâche est coupée. Pas encore fait : le Claude Code du
pont de Nod (2.1.332), les réglages propres des versions de Claude Code retenues dans la Veille IA.

**CRA du mois et CRA signé (0.216.0 et 0.217.0, 22/12/2026, Claude ; branche `claude/relaxed-einstein-tirvlf`)** — Le CRA de décembre est
validé (13 h 53) et le CRA signé déposé par Hermes (18 h 21, statut « En attente de validation gestionnaire ») : demandes nᵒ 40 à 43 faites.
0.217.0 (`docs/jarvis-os.md`) : bouton d'import trouvé, reprise après coupure du forfait, fin des réinstallations en boucle ; en
service et vérifiée (demande nᵒ 43). L'épingle du plugin d'Hermes a avancé le 26/12 (`4ee5f2e`, avec la 1.1.1).

**Espaces, 0.209.0 (18/12/2026)**. Illustrations pour les seize rubriques et alignement d’Argent dans la liste et les favoris. La page Commandes et la relecture des commandes de la 0.206.0 sont conservées. Version servie à confirmer.

**« Pour moi » rangé par priorité (0.212.0, page v17.25, 21/12/2026, Claude ; branche `claude/trusting-gauss-v7zn59`)** — Le CRA de
la semaine n'y est plus que s'il l'attend ; ordre unique (filtres en haut, échéances, oui à donner, à faire, le reste) ; filtres sur
tous les blocs ; « X t'a répondu » en bas. Segments 211 et 212 vus rouges puis verts ; les 71 segments de « Pour moi » verts (563).
Rien sur le serveur : la page arrive par « Mettre à jour » dans l'app après la fusion. Reste : son avis sur l'iPhone.

**Veille IA : une carte par outil pour ses versions, rien sur une version déjà installée (0.213.0 fusionnée, 0.215.0, page v17.28, 21/12/2026, Claude ; branche `claude/adoring-tesla-4lyx5f`)** — Les versions d'un même outil font une carte, une ligne de « Retenu » et une demande pour Claude Code ; une version déjà installée (OpenBot, Nod, Hermes) ne se propose plus et ce qu'elle couvre passe seul à « fait » (trace 14 jours pour Claude Code). Reste : la mise en ligne (« Mettre à jour » à l'ouverture de JARVIS) ; reposer la routine `digest-ia` à la prochaine demande au serveur (la règle lui arrive déjà par `digest_deja_dit`) ; ses demandes retenues de la Veille IA restent à la tâche quotidienne des mises à jour.

**Sujets 0.214.0 (21/12/2026, Claude ; branche `claude/intelligent-gates-s58h4w`)**. Fait et prouvé au banc : `sujets` 144 sur 144 et app `seg(214)` ; les nouveaux contrôles ont été vus rouges d'abord.
- *Serveur* :
  - rapprochement (`rapprocher`) : il réunit seul la même affaire quand c'est sûr, pose « même affaire ? » sinon, range les affaires liées en groupes et pose les thèmes ;
  - réunion réversible (`separer`) ;
  - `grouper`, `rappel` (levé par un mail du sujet), `statuer-lot` ;
  - le tri voit tous les sujets ouverts.
- *Page v17.27* :
  - couleur d'urgence et icône de thème ;
  - groupes, réunions, « même affaire ? », « Tout accepter », « Plus tard » ;
  - fiche « Parcours » ;
  - retour à la liste après un geste qui règle le sujet.
- *Sur le serveur* depuis le 21/12 à 11 h 36 (demande nᵒ 39 faite : `0437db6`, « JARVIS OS serveur 0.214.0 », journal sans erreur).
- *Session du serveur* : « Serveur JARVIS 6 » (`session_01JvDfx1XTzo6XpPkodv6Wdd`) remplace la 5, devenue trop lourde (558 000 jetons par étape). Elle a lu ses règles et vu JARVIS actif en 0.214.0. `/opt/rd` est à `e0b39fe`, qui n'ajoute que des docs à `0437db6` : aucun redémarrage à faire. Prochaine demande : nᵒ 40.
- *Reste* : voir le premier rapprochement sur ses vrais sujets (`reunions`, `doutes` dans `sujets.json`).

## État au 17/12/2026 (Claude ; branche `claude/cool-feynman-fcu53k`)

**Mises à jour d'agents faites par le serveur (19/12/2026, `agents-maj`)** — en place : demande nᵒ 33 faite le 19/12 (22 h 46 → 22 h 55) ;
premier passage réel : OpenBot 0.86.1 → 0.89.0 et Nod 0.10.9 → 0.11.1 installés par le serveur seul, JARVIS les voit à jour. Reste :
voir une notification de résultat dans JARVIS (pas encore vue au journal) ; le regard sur les sorties d'OpenBot (« fetch failed ») ;
OpenBot 0.92.0 sortie.

**Hermes du portail v1.0.7 installée (20/12/2026, demande nᵒ 37 faite)** — plugin `6e95f2c`, mise à jour auto des plugins coupée,
essai en lecture seule sur la feuille de temps réussi. Copies de la 0.23.3 gardées dans `/root` (retour arrière : nᵒ 37). Reste : le
prochain CRA réel (vendredi midi) en 1.0.7 ; `/root/rd` n'avance que par `agents-maj` (règle dans la reprise).

**Tâche quotidienne « Mises à jour des agents » réparée (19/12/2026, branche `claude/amazing-davinci-sy2hdx`)** — Aucun passage
du 9 au 19/12 : la session « Mises à jour des agents 2 » (`session_01JvDfx11nZMYCyZ2hs1FpMd`) avait accepté la carte « appareil de
confiance » le 8/12 en écrivant au serveur, ce qui refuse tout réveil planifié. Règle désormais : la session quotidienne n'écrit
plus jamais au serveur ; elle écrit la demande dans `docs/demandes-serveur-en-attente.md` et lui dit quoi taper dans la session du
serveur (`docs/jarvis-os-reprise.md`). Nouvelle session « Mises à jour des agents 3 » (`session_01JvDfwzXB77WnFcYDqQrx8q`), tâche
`trig_01TtXC3Q1DVKaEbSBdhiS8ER` (9 h 40, Paris) ; réveil planifié prouvé le 19/12 à 21 h 34 (« ok réveil », SUCCEEDED) ; pas encore vu :
un passage réel avec `jarvis_versions` (premier : 20/12 9 h 40) ; l'ancienne tâche
(`trig_011pK7sqZVh9cgKwpKsBXQRF`) désactivée ; le rappel périmé « Compte rendu de la demande nᵒ 23 » (même refus chaque jour)
désactivé. Premier passage réel le 19/12 au soir (lancé hors horaire) : **OpenBot 0.89.0** (PR #560) et **Nod 0.11.1** (banc 24 sur 24)
relus et fusionnés dans les kits ; **demande nᵒ 32 écrite** (`docs/demandes-serveur-en-attente.md`), à lancer par lui dans « Serveur
JARVIS » ; suites `prete` dans JARVIS. Hermes reste reporté (janvier). Veille IA : aucun point pris ce soir ; le prochain, le plus ancien.

**Sujets : notification du mail rangé (0.211.0, 19/12/2026, Claude ; branche `claude/upbeat-shannon-w49vtr`)** — Mesure nᵒ 34 faite (revue 3 h 10 après le mail, aucune notification de sujet en 7 jours) ; ses choix par QCM : la notification immédiate sans IA et pas de brouillon en double. **Installée le 20/12 à 0 h 17** (demande nᵒ 35, PR #566). Pas encore vu en réel : la première notification « Mail de X » sur son téléphone.

**Note de frais du forfait mobile (0.208.0, 18/12/2026, Claude ; branche `claude/upbeat-hypatia-t566mk`)** — Sorte `mobile` de hermes-portail : rien n'est tenté avant le mail qui annonce la facture, puis la facture est prise sur l'espace client, comme celle de la box. Bancs `portail`, `jours` et `travail` verts (vus rouges avant). Reste : la demande nᵒ 31 au serveur, envoyée le 18/12 (`docs/demandes-serveur-en-attente.md`), son identifiant enregistré par lui dans Termius, l'essai de connexion (second facteur inconnu), puis la première note « à valider ».

**Trafic (0.210.0, relecture de Claude du 18/12 sur les 0.203 à 0.205 de Codex)** — Incidents filtrés au jour et triés par gare ; bandeau d'état en tête, premier départ lisible sans défiler à 664 px ; le temps réel de PRIM (heures attendues, retards) enfin montré ; animations seulement visibles. 0.207.0 installée le 18/12 à 11 h 45, 0.208.1 à 13 h 25, 0.209.1 (les départs à venir en temps réel, confirmé sur le vrai PRIM) à 14 h 09. 0.210.0 (alertes sur les lignes de ses trajets, retard ou suppression de son prochain départ, carte compacte, « Pars dans X min ») installée à 15 h 03. Relevés réels : `docs/jarvis-os.md`, 0.208.1 et 0.209.1. Reste : le relevé de pointe course par course (`essai-reel.mjs`, lignes « écart », 2acf462 ; demandé au serveur le 18/12 à 18 h 15 : les retards affichés étaient à 0 alors que PRIM annonçait 2 départs à 2-5 min d'écart). Les rappels programmés de la session (`send_later`) ont échoué le 18/12 (accès refusé) : ne pas compter dessus, la localisation (aucun GPS, rien avant le départ à sa gare).

**Chantier : Claude, ChatGPT ou Gemini au choix, pour tout l'écosystème (0.202.0 ; Panier 1.28.1).**
- *Sur le serveur* : 0.201.2 (demande nᵒ 28 faite le 17/12 : le bac à sable de Codex marche sous JARVIS). Rien n'est encore connecté.
- *0.202.0* : le relais (bascule seule sur un refus durable, confirmé par un essai) et Hermes des routines dans la bascule. Détail : `docs/jarvis-os.md`, 0.202.0.
- *Reste* : 0.202.0 fusionnée (PR #536) ; compte rendu de la demande nᵒ 29, envoyée le 17/12 (avec la lecture d'OpenBot et de Nod), puis ses connexions (Réglages › IA, une par abonnement) et le choix du relais.
- *Pas vérifié* : voir la skill `moteurs-ia`, « Ce qui n'est pas vérifié ».
- *Aussi (17/12, autre session)* : « Serveur Codex », Codex second administrateur du serveur (root, `codex remote-control` sur le serveur, service `codex-rc`, piloté depuis l'app ChatGPT). Fait : kit `jarvis-os/codex-serveur/` (banc 16 vert), skill `codex-serveur` ; demande nᵒ 30 faite le 17/12 à 22 h 38 (dossier de transmission, connexion de root, kit, `codex-rc` actif et inscrit au relais après la double authentification du compte ChatGPT). iPhone relié par code (demande nᵒ 38, démon en 0.178.0, constaté le 21/12/2026). Reste : mener un premier travail de bout en bout depuis l'iPhone (points « pas vérifié » de la skill ; pas de connexion SSH depuis l'app, raisons dans la skill).
- La demande nᵒ 25 (0.194.0) : voir son état dans `docs/demandes-serveur-en-attente.md`.

