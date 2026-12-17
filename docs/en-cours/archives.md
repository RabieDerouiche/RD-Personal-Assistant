# Travail en cours : les états d'avant (archive)

## État au 17/12/2026 (Claude ; branche `claude/cool-feynman-fcu53k`)

**Chantier : Claude, ChatGPT ou Gemini au choix, pour tout l'écosystème (0.201.2 ; Panier 1.28.1).**
- *Sur le serveur* : 0.201.1 et Panier 1.28.1 (demande nᵒ 27 faite le 17/12). Elle a montré trois défauts, corrigés en 0.201.2 : le bac à sable de Codex interdit par le durcissement de JARVIS, le mauvais fichier de connexion d'agy, la variable du jeton Claude de la mémoire. Détail : `docs/jarvis-os.md`, 0.201.2.
- *Reste* : 0.201.2 fusionnée (PR #532) ; compte rendu de la demande nᵒ 28, envoyée le 17/12 (`docs/demandes-serveur-en-attente.md`), puis ses connexions (Réglages › IA, une par abonnement). ChatGPT et Gemini ne se connectent qu'après la nᵒ 28 ; Claude peut l'être avant.
- *Pas vérifié* : voir la skill `moteurs-ia`, « Ce qui n'est pas vérifié ».
- La demande nᵒ 25 (0.194.0) : voir son état dans `docs/demandes-serveur-en-attente.md`.

## État au 16/12/2026 (Claude ; branche `claude/quirky-archimedes-y1kxxn`)

**Chantier : la note de frais de la box de décembre, pas créée (0.194.0).**
- *Constat (lecture du serveur, 16/12)* : préparée le 15/12 (facture de l'espace client, à blanc), validée par lui le 16/12 ; `ndf-auto` a lancé la création à 15 h 29 UTC ; Hermes du portail coupé à 15 h 36 (« Gateway disconnected; turn outcome is unknown », 21 actions de lecture, rien rempli ni cliqué ; passerelle au-dessus de son budget de mémoire, charge à 11). Le compte rendu « echec » a effacé son oui et rien ne permettait de relancer.
- *Fait sur le serveur (son oui, session « Serveur JARVIS 5 »)* : la ligne `box 2026-12` retirée de `/var/lib/hermes-portail/ndf/tentees.txt` (copie `/root/tentees.txt.avant-box-20261216`). Sans effet seule : JARVIS n'avait plus son oui.
- *Fait dans le dépôt (0.194.0)* : « Réessayer la création » dans JARVIS pour une note en échec ; une tentative par oui côté portail. Détail : `docs/jarvis-os.md`, 0.194.0.
- *Reste* : fusion dans `main` (CI verte), puis la demande au serveur (`docs/demandes-serveur-en-attente.md`, nᵒ 25), puis son appui sur « Réessayer la création » et la lecture du résultat (`creee` ou `deja`).
- *Vu en passant (non traité)* : la session du serveur était déconnectée depuis le 15/12 (connexion Claude de root expirée ; refaite par lui le 16/12) ; connexion Claude de `jarvis` jusqu'au 21/12, de `memoire` jusqu'au 30/12 ; copie chiffrée du coffre du second cerveau arrêtée au 1/12 ; 28 paquets à mettre à jour (8 de sécurité) et un redémarrage en attente ; `hermes-portail-essai` resté « failed » dans systemd.

## État au 8/12/2026 (Claude ; branche `claude/proactive-email-subject-management-8lfp6i`, puis `claude/sharp-ride-17pbfp`)

**Chantier du 8/12/2026, soir (Claude ; branche `claude/dreamy-albattani-q40pkd`) : la mémoire mesurée, les 47 notes du coffre relues par l'IA.**
Kit `jarvis-os/memoire/` : `install.sh mesurer` (lecture seule, des chiffres) et `install.sh relire-coffre [max]` (route reprocess de
Hindsight, une note à la fois, reprend où elle s'est arrêtée) ; banc `memoire` 33 (5 nouveaux vus rouges avant). Relevé « avant » sur
cinq questions dans `docs/memoire.md`, « Mesurer, et relire le coffre ». Fournisseur `claude-code` gardé (avertissement de Hindsight tranché).
- Fait : demande nᵒ 24 (coffre 47 → 171 souvenirs, 0 erreur) ; qualité comparée sur les cinq questions (en tête 3/5 → 4/5). Reste : le modèle mental « Profil », absent (`install.sh profil`), à sa décision.

**Chantier du 8/12/2026 (Claude ; branche `claude/jolly-albattani-9w45q9`) : passe sur les routines, script ou IA (0.193.0).** Verdict : détection, horaires, filtres et calculs sont déjà du code ;
l'IA reste là où il faut lire un texte libre, juger, rédiger ou naviguer (tri des sujets : un filtre des mails automatiques perdrait les
factures ; Prix et Jeux : le prix lu dans la page n'a pas la livraison ; CRA du portail : marche depuis le 23/11, un script casserait au
premier changement du portail). Seul le Bilan du lundi passe, en partie : son tableau est calculé par JARVIS (`docs/jarvis-os.md`, 0.193.0).
Les chemins « bot » et « tâche Claude » de `server.mjs` restent (retour arrière de Pilotage, bouton de l'app).
- Écrit et vert ici : `bilan-semaine.mjs`, `openbot-routines.mjs` (`verdicts`, histoire des pauses), `nod-espace.mjs` (`observer`, `bilan`),
  `assistant_bilan`, consigne du Bilan, `pilotage-vues.mjs` (`LECTURES`). Banc `bilan-semaine` 24 (contrôle de la consigne vu rouge avant).
- Dans main : PR #501 (`f085b05` ; passage complet des bancs, `verrou` et `bout` rouges sous charge puis verts seuls). Demande nᵒ 23
  envoyée le 8/12 à 22 h 25 (mise à jour, emporte la 0.192.0 de Gemini, consigne d'OpenBot reposée) : compte rendu à lire et à noter ;
  le premier Bilan après la mise à jour dit « pas encore jugés » pour les manqués (jours observés en entier seulement) ; le premier
  Bilan qui juge une semaine entière : le lundi d'après.

**Chantier du 8/12/2026 (Gemini ; branche `gemini/correctifs-espaces-jeux-trafic-hermes`) : 0.192.0 — quatre correctifs/ajouts suite à captures iPhone (Sujets, Jeux, Trafic, Hermes ; renuméroté après PR #494 en 0.191.0).**
- **Sujets** : pastille ambre de la tuile Espaces chiffrée (`attend_lui + a_statuer`). **Jeux** : repli sans ponctuation Steam/PSN (ex. Onimusha : PSN 79,99 €, Steam 600×900 hors dossier SHA-1 et repli `header.jpg` 200 px, média `pagePsn`, `steam.images` sur relire), déclenchement Nod à l'ajout/relire + libellé « prévu à 18 h 20 ». **Trafic** : `estDuJour` serveur et client (pannes multi-mois et incidents passés écartés). **Espace Hermes** (`hermes-portail-espace.mjs`, `/api/hermes/portail`, `#hermes`, tuile après Nod) : routines du portail, coffre, outils/limites, feuille et relance CRA. Bancs serveur et maquette verts (segment `192`). (Gemini)

**Chantier du 8/12/2026 (Claude ; branche `claude/nice-lamport-ykfvnb`) : outils tiers, agents moins chers, `CLAUDE.md` allégé.** Fini, rien pour le serveur.
- Dix outils tiers examinés (CodeGraph, Graphify, Context7, 21st MCP, Strix, Agent Skills, Agent Reach, Scrapling, ScrapeGraph, Claude Code Setup) : aucun installé. CodeGraph 1.6.7 mesuré sur une copie du dépôt, trois questions posées à Sonnet avec et sans lui : coût équivalent 0,469 $ contre 0,420 $ (+12 %), `index.html` non indexé (202 fichiers sur 440). Ne pas le remesurer tant que le dépôt n’a pas beaucoup grossi.
- Deux agents en lecture seule dans `.claude/agents/` : `eclaireur` (Haiku) et `lecteur` (Sonnet) ; vérifié par un passage réel que chacun tourne sur son modèle. Essai des mêmes trois questions sur Haiku : les 18 appels de la première retrouvés, coût équivalent dix fois plus bas que Sonnet, plus de tours. Règle d’emploi : `CLAUDE.md`, « Forfait partagé ».
- `CLAUDE.md` : 14 976 jetons mesurés, 12 895 après (règle des agents comprise) ; les paragraphes raccourcis sont recopiés mot pour mot dans `docs/instructions-detail.md`, « Sorti le 8/12/2026 ». Les règles denses (données bancaires, sécurité, QCM, serveur, fusion) n’ont pas été touchées. Banc `skills` vert (84).
- Non fait : un contrôle « page modifiée sans journal ». Mesure : les 13 dernières fusions dans main qui touchent la page ont toutes le journal.

**Shorts : partis dans leur propre dépôt le 9/12/2026** (`RayDerChannel`, privé, même propriétaire ; historique d'`essais/shorts` gardé). Catalogue, scripts, films, skill `shorts`, agents `chercheur-shorts` et `relecteur-script` : tout est là-bas. Reste (là-bas) : retoucher les bases, remonter la série 2, refaire `nod` du vécu.

**Chantier : les sujets, ses affaires menées de A à Z par JARVIS (0.185.0).** Détail : `docs/sujets.md` (référence),
`docs/jarvis-os.md` (0.185.0), `docs/journal-jarvis.md` (8/12), `docs/openbot.md` (8/12).
- Écrit et vert ici : `sujets.mjs` (registre `sujets.json`, tri de toute entrée par une seule porte, revue par Opus, questions de
  blocage, récurrents en sommeil, inventaire des 90 jours, cartes mises de côté, mails sans réponse, montant dû rendu aux
  Dépenses), `server.mjs` (routes `/api/sujets…`, outils `sujet_signaler`, `sujets_lire`, `sujet_noter`, garde de l'onglet
  Dossiers pour le profil courrier), `proactif.mjs`, `radar.mjs`, consigne d'OpenBot, app (écran « Sujets », tuile d'Espaces, ligne
  de « Pour moi »). Retiré : `preparer.mjs` et son banc (la 0.179.0). Bancs : `sujets` 99, `proactif` 32, `radar` 188, `server`
  (« 0.185 »), app segments 185, 174, 86.
- Numéro : écrit sous « 0.182.0 », renuméroté 0.185.0 à la fusion de main (les 0.182.0 à 0.184.0 y sont entrées entre-temps).
- Dans main : PR #483 (`6942a67`, CI verte sur les quatre tâches). Sur le serveur : 0.185.0 servie depuis le 8/12 à 10 h 41
  (demande nᵒ 16 faite, compte rendu noté : `docs/demandes-serveur-en-attente.md`) : consignes d'OpenBot et de quatre bots reposées,
  `sujets.json` créé (5 cartes reprises, 0 sujet), inventaire « jamais ». L'inventaire des 3 mois se lance de l'écran (bouton).
- **0.187.0, écrit et vert ici** (`docs/jarvis-os.md`, 0.187.0 ; journal de la page, 8/12) : inventaire en deux temps (`jours`, `apres` ;
  boutons « Les 3 derniers mois » et « Le dernier mois », puis « Les relire ») ; les sujets en service, l'écran Dossiers d'Équipe ›
  Demandes laisse place à un renvoi vers Sujets (recherche et commande vocale comprises). Bancs : `sujets` 100, app segment 187.
  Dans main : PR #487 (`ef7cf30`, CI verte sur les quatre tâches au commit `09c3e17`). Sur le serveur : 0.187.0 servie depuis le
  8/12 à 13 h 59 (demande nᵒ 19, faite, compte rendu noté). Non éprouvé en réel : un inventaire d'un mois, l'écran sur son iPhone.
- **0.188.0, servie depuis le 8/12 à 14 h 28** (`docs/jarvis-os.md`, 0.188.0) : sujets coupés sur le serveur, la page remontre
  les dossiers (`GET /api/sujets` rend `actif`).
- **0.191.0, servie depuis le 8/12 à 18 h 35** (PR #494, demande nᵒ 22 faite ; `docs/jarvis-os.md`, 0.191.0 ; journal de la page, 8/12 ; la 0.190.0 est le ménage de Pilotage) : après le premier inventaire, ses
  retours sur l'iPhone : réponses propres à chaque sujet (`reponses`, « Autre choix » pour les quatre états), liens avec Commandes,
  Dépenses, l'agenda et les mails dans les deux sens (`ponts`, `signalCommande`, `parCommande`), la carte ouvre le sujet, plus de
  « null », tutoiement. Bancs : `sujets` 112, `commandes` 84, `server` 423, app segment 191. Sur le serveur : les 13 sujets
  ouverts ont leurs réponses (rattrapage), 6 sujets liés à une commande. Reste : son avis sur l'iPhone ; la qualité des réponses ; la
  jointure sujets et commandes de `server.mjs` sans banc à elle ; Papiers, missions et prix suivis pas encore reliés aux sujets.
- Non éprouvé en réel : tout (un tri, une revue par Opus avec ses vrais mails, l'inventaire, l'écran sur son iPhone, la
  consommation d'une journée de revues : plafond de 12 par jour, 45 pour l'inventaire).
- Reste (dit dans `docs/sujets.md`) : le code des dossiers de la page reste pour le retour arrière ; l'onglet Échéances reste à part ;
  le délai d'un mail est inchangé ; le Réveil de 9 h 15 n'est pas lancé pour des sujets seuls (ils ont leur notification).

**Chantier du 8/12/2026 (Claude ; branche `claude/sharp-ride-17pbfp`) : déclencheurs et consommation.** Audit du code : la détection
est déjà sans IA et par événement (courrier, guetteur, pages, Canal, échéances ; minuteries d'hermes-portail sur un fichier local).
Relevé des nouveautés de Grok Bot : `docs/grok-plateforme.md` (8/12).
- **Fait, vert ici (0.182.0, `docs/jarvis-os.md`)** : passage de l'horaire d'OpenBot pas lancé sans Google (dit une fois) ; Réveil
  hors de 13 h 15 et d'avant 18 h pas lancé quand rien n'attend ; courrier branché sur le guetteur. Pas encore sur le serveur.
- **Mesure du serveur faite le 8/12 à 8 h 05** (demande nᵒ 12, chiffres : `docs/demandes-serveur-en-attente.md`). Ce qu'elle dit :
  (1) le premier poste est le contexte de l'Assistant d'OpenBot (Opus 5.5), relu à chaque passage : 428 000 jetons lus en cache
  par appel le 8/12, en hausse chaque jour ; OpenBot 0.86.0 compacte à 200 000 puis 100 000 : **mise à jour 0.85.0 → 0.86.1 à
  demander par lui dans JARVIS** (Équipe), traitée par la tâche quotidienne ; (2) aucun réveil d'OpenBot n'est venu du courrier
  et la file n'a qu'une entrée, du 26/11 : à éclaircir dans la demande suivante ; (3) la consommation de JARVIS lui-même est
  négligeable ; (4) « Serveur JARVIS 4 » relit 358 000 jetons par étape : à remplacer à la prochaine demande ; (5) le tri léger
  avant réveil n'a aucune base mesurée : pas construit.
- **Dans main (PR #474, `1c307cb`, CI verte sur les quatre tâches)** : 0.182.0 et 0.183.0 (relevé d'usage chiffré écrit par le
  garde d'OpenBot, compte des passages par routine, `/api/conso` étendue, panneau « OpenBot cette semaine » dans Équipe › Coût :
  `docs/jarvis-os.md`, `docs/journal-jarvis.md` 8/12).
- **Défaut de banc trouvé le 8/12** : le segment « la frise des 14 jours » de l'app cassait le matin (un passage fictif tombait
  au 15ᵉ jour) ; corrigé dans la page (la liste suit les 14 jours de la frise).
- **Sur le serveur (demande nᵒ 13, faite le 8/12 à 9 h 26 par « Serveur JARVIS 5 »)** : 0.183.0 en service (`1c307cb`), relevé
  d'usage d'OpenBot écrit et lu. Courrier : rien n'entrait dans la file parce que la recherche « tout » exigeait
  `category:primary`, qui ne ramène rien dans sa boîte (0 fil sur 10 jours, une vingtaine par jour sans ce critère).
- **0.186.0, dans main (PR #482, `c45333a`, CI verte sur les quatre tâches ; le banc `ecran` y a été rouge deux fois pour un clic expiré, sans rapport avec le changement : vert à la relance et ici ; `docs/jarvis-os.md`)** : Pilotage se lit vivant (`pilotage-vues.mjs` : lignes closes masquées,
  plusieurs onglets en un appel, `cherche`, `jours`, `tout`, Routines et Textes des routines archivés, commande `mesurer`) ;
  `assistant_bilan` rend les routines comptées ; consigne d'OpenBot en un appel par routine ; tri sans IA des mails
  automatiques (au-dessus de la 0.184.0 du courrier, faite par la tâche quotidienne). CI : un seul passage par poussée (PR #475).
- **Sur le serveur (demande nᵒ 17, faite le 8/12 à 13 h 38)** : 0.186.0 en service (`c45333a`), consigne de l'Assistant reposée.
  Mesure sur son magasin (`mesurer`) : par semaine, 1 133 065 → 630 265 caractères lus dans Pilotage par les routines d'OpenBot
  (environ 324 000 → 180 000 jetons) ; chiffres par onglet : `docs/demandes-serveur-en-attente.md`.
- **Défaut trouvé le 8/12 (demande nᵒ 18, lecture seule)** : le Réveil de 13 h 15 n'est pas parti ; cause probable : l'hôte des
  webhooks d'OpenBot coupe la poignée de main TLS une fois sur deux, JARVIS n'essayait qu'une fois. **0.189.0** (PR #486 ; les 0.187.0 et 0.188.0 sont celles des sujets) : une
  erreur du réseau se réessaie (même envoi), le journal dit le code. Dans main (PR #486, `4dc313d`, CI verte sur les quatre tâches au commit `cc03d95`). Sur le serveur depuis le 8/12 à 15 h 18 (demande nᵒ 20).
- **Reste** : (1) le Réveil de 18 h 15 est parti le 8/12 (Journal de Pilotage) ; le nombre d'essais reste à lire au journal du service
  (« parti au Nᵉ essai », santé du relais) ; enlever `/tmp/sonde-ob*.js` et `/root/sonde/` ; (2) ménage de Pilotage **fait le 8/12 à 15 h 44** (0.190.0, demande nᵒ 21 : Canal 8 lignes et
  Échéances 3 fermées, Autonomie 20 lignes dans « Archives » ; semaine 630 265 → 432 194 caractères, soit −62 % depuis
  l'état d'avant la 0.186.0 ; état d'avant gardé sur le serveur, `pilotage.json.avant-20261208T1444`) ; Faits, État et Sources ne se nettoient pas (lus par libellé : `docs/jarvis-os.md`, 0.190.0) ; `courrier.mjs` ne
  surveille que les lignes d'Expéditeurs dont Bot = Iris ou Kairos (`BOTS_SURVEILLES`), ne pas renommer cette colonne sans changer
  le code ; tâches planifiées : 12 mortes supprimées le 8/12, rappel du 17/12 (connexion Claude de `jarvis`) recréé sur
  « Serveur JARVIS 5 » (`trig_01PHyevwvW7gdKbQZtzvGNeJ`), « Ordres Jarvis » laissée désactivée (la supprimer effacerait ses
  anciennes sessions) ; clé PRIM : posée (lue le 8/12), dernier contrôle de l'alerte le 4/12 sans erreur, pas de preuve plus récente ; (3) OpenBot 0.86.1 est en service (demande nᵒ 14) mais aucun passage n'a eu lieu depuis : lire
  dans « OpenBot cette semaine » si le contexte relu par appel redescend (compaction à 200 000 jetons) ; (4) session quotidienne
  des mises à jour : persistante, à remplacer au-dessus de 150 000 jetons ; (5) banc de bout en bout non accéléré (essai rendu,
  gain inférieur à 20 %) ; (6) pas encore vu en réel : un mail entré dans la file avec `auto`, un réveil « courrier-lot » (la
  file n'a reçu aucun mail depuis la 0.184.0 : à lire dans Équipe › Coût et dans `state.json`, nombres seulement) ; (7) signaler
  à OpenBot les coupures TLS de l'hôte de ses webhooks (pas prouvé qu'elles viennent de la 0.86.1).

**Chantiers d'avant (0.177.0 à 0.181.0, 7/12)** : leur état, ce qui reste ouvert et ce qui n'est pas éprouvé en réel sont en tête
de `docs/en-cours/archives.md` (« État au 7/12/2026, soir »). La 0.179.0 (OpenBot prépare la suite d'une carte) est remplacée par
les sujets.

## État au 7/12/2026, soir (Claude ; branches `claude/admiring-einstein-quz8lj` puis `claude/sweet-tesla-mepmt8`)

**Chantier : une carte mise de côté deux fois, OpenBot prépare l'étape suivante ; ce que Claude propose attend son oui dans
« Pour moi » (0.179.0, branche `claude/admiring-einstein-quz8lj`).** Détail : `docs/jarvis-os.md` (0.179.0), `docs/journal-jarvis.md`
(7/12, deux entrées 0.179.0), `docs/openbot.md` (« il prépare l'étape suivante »).
- Écrit et vert ici : `preparer.mjs` (banc `preparer` 14), `server.mjs` (`/api/cote` rend `preps` ; `/api/missions` garde toute
  proposition « à approuver »), app (ligne « Préparé par OpenBot » sur la carte ; cartes « Attend ton oui » en tête de « Pour moi »,
  segments 174 et 179 du banc).
- Dans main : PR #465 (commit `78eafb4` ; bancs verts : `server`, `app`, `ecran` en CI, `bout` ici, 144 contrôles). Sur le
  serveur : en service depuis le 7/12 à 20 h 58 (demande nᵒ 9 faite avec la nᵒ 10, compte rendu noté).
- Constaté le 7/12 : un chemin d'écran donné deux fois était faux. Avec Grok Bot arrêté, la tuile « Équipe » d'Espaces ouvre les
  versions des agents (`#agents`), sans bouton « Demandes » ; « Demandes » (et « Missions de Claude ») est derrière la tuile
  « OpenBot » (`#equipe` puis `#suivi`). Rejoué dans la page depuis l'onglet Espaces, `GOFF.on` forcé, serveur simulé.
- Constaté le 7/12 : les deux réveils (`send_later`) programmés dans cette session après la carte « appareil de confiance »
  n'ont pas été remis (dernier passage : `ACCESS_DENIED`, « Exécuter maintenant » compris). Tant que la cause n'est pas connue,
  une session qui a écrit à la session du serveur ne compte pas sur un réveil pour relire un compte rendu.
- Trois ordres pour OpenBot proposés le 7/12 attendent son accord dans JARVIS (deux préparations de démarches ; les lignes de
  « À toi » à reprendre à son nom) ; une mission du 30/11 aussi.
- Non éprouvé en réel : une préparation demandée par JARVIS et rendue par OpenBot ; un accord donné depuis la carte.

**Petit chantier du 7/12, tard le soir (Claude ; branche `claude/gifted-lamport-ramv41`) : la Veille IA annonce une « sortie
majeure » (0.181.0).** Détail : `docs/jarvis-os.md` (0.181.0), `docs/journal-jarvis.md` (7/12), `docs/nod.md`. Écrit et vert :
`veille-ia.mjs` (`genre: "sortie"`, marque `majeure`, une au plus par passage en plus des deux nouveaux outils), consigne
`jarvis-os/nod/routines/digest-ia.md`, app (étiquette « Sortie majeure », en-tête), bancs `veille-ia` 63 et segment 178 de
l'app ; passage complet des bancs vert (`verrou` et `ecran` rouges à 8 de front, verts repassés seuls). Dans main : PR #471
(`0ce26da`). Sur le serveur : demande nᵒ 11 envoyée le 7/12 vers 23 h 30 (`docs/demandes-serveur-en-attente.md` : étape 0 puis
`nod/routines.sh`) ; compte rendu à lire et à noter. Non éprouvé en réel : un passage de Nod qui rend une sortie majeure.

**Petit chantier du 7/12 au soir (Claude ; branche `claude/exciting-faraday-jq1hyq`) : colis à retirer, rappels répétés et alerte
près d'un point de retrait (0.180.0).** Détail : `docs/jarvis-os.md` (0.180.0). Écrit et vert : `commandes.mjs` (`_rappel`,
`aRetirer`), route `GET /api/raccourci/colis` (clé du Raccourci), bancs `commandes` 83 et `server` 417. Dans main : PR #466 (`149eb9e`). Sur le serveur : 0.180.0 servie
depuis le 7/12 à 20 h 58 (demande nᵒ 10, faite ; route `GET /api/raccourci/colis` : 401 sans clé). De son côté : un
Raccourci et une automatisation « Arrivée » par point de retrait habituel (recette donnée dans la session du 7/12). Non éprouvé en
réel. Ouvert : adresse du point de retrait lue dans le mail ; retour à déposer, heure de départ, rappel dicté à un lieu.

**Chantier : la Veille IA ne parle que de ses outils, se tranche et s'exécute (0.178.0).** Détail : `docs/jarvis-os.md` (0.178.0),
`docs/journal-jarvis.md` (7/12), `docs/nod.md`, `docs/jarvis-os-reprise.md` (« Mises à jour des agents », point 6).
- Écrit et vert ici : `veille-ia.mjs` (liste `jarvis-os/nod/outils.conf`, tri, nouvel outil sous condition, décisions, contexte
  rendu à Nod), `server.mjs` (`jarvis_veille_ia`, la veille à la fin de `jarvis_versions`, route des décisions), consigne
  `digest-ia.md`, app (une carte à la fois, « Retenu », panne dite, plus de second glissement), bancs `veille-ia` 56, `server` 415,
  app segments 178, 141, 146.
- Dans main : PR #463 (commit `725c4db`). Sur le serveur : rien de ce chantier tant que la demande n'est pas passée.
  **Demandes groupées nᵒ 7 et nᵒ 8 faites le 7/12 à 18 h 35** (compte rendu noté : `docs/demandes-serveur-en-attente.md`,
  `docs/jarvis-os.md` 0.177.0, `docs/nod.md`) : le serveur sert la 0.178.0 (`725c4db`), Nod 0.10.9, routine « Veille IA » reposée.
- Tâche quotidienne « Mises à jour des agents » : depuis le 7/12 au soir, tâche planifiée `trig_011pK7sqZVh9cgKwpKsBXQRF` (9 h 40,
  Paris) qui écrit dans la session neuve « Mises à jour des agents 2 » (`session_01JvDfx11nZMYCyZ2hs1FpMd`, créée en mode
  d'accord par défaut : à passer en mode auto par le propriétaire, sinon elle attend un oui à chaque commande) ; son texte dit
  les demandes, `jarvis_versions_suite`, puis la Veille IA, un point par passage. L'ancienne (`trig_012cTJw8g459dpeiHCHt1nDf`,
  session `session_01JvDfwyhr2GQTLwDowCmo63`) est désactivée, pas supprimée.
- Non éprouvé en réel : un passage de Nod avec la nouvelle consigne ; un point voulu mis en place par la session quotidienne ;
  l'écran sur son iPhone.

**Encore ouvert du chantier d'avant (0.177.0, branche `claude/admiring-einstein-quz8lj`, fusionnée : PR #461)** :
- Mises à jour des agents (tâche quotidienne du 8/12) : **OpenBot 0.85.0 → 0.86.1** : kit relu et changé, bancs verts, branche
  `claude/maj-openbot-0.86.1`, **en service depuis le 8/12 à 9 h 46** (demande nᵒ 14 faite ; mémoire au plafond de 2000M, freinée : relevé à 2500M dans le kit, posé par la demande nᵒ 15) ; **Hermes
  0.23.3 → 0.23.6 : reportée** (4 965 changements, seul hermes-portail tourne ; session dédiée avec le banc du portail après le CRA
  de décembre), suite « reportee » écrite dans JARVIS ;
- Courrier « tout » (0.184.0, 8/12, sa demande dans la tâche quotidienne) : la requête `category:primary` ne ramenait rien depuis
  le 26/11 ; remplacée, `toutDepuis` repart au changement ; bancs `courrier` 31 et `server` 419 verts ici, branche
  `claude/courrier-boite-principale` ; dans main (PR #479, CI verte) ; sur le serveur : demande nᵒ 15 ;
- non éprouvé en réel : ce que les 0.176.0 et 0.177.0 n'ont pas encore montré (fiche vue, Réveil « Prêt … → Ton geste … », ordre
  fait seul, ligne 📊 du Bilan, `reste`, carte refermée par une réponse partie, alerte à 18 heures) ;
- notification « Mail parti » absente sur l'iPhone ; jeton « MausBot » à suspendre ; canal « Demandes » à créer ; pièces jointes
  dans le chat d'OpenBot ; aucun écran pour ce qui attend et le bilan ;
- tâches planifiées mortes : neuf désactivées le 7/12 (huit rappels de sessions closes, « Ordres Jarvis »).

## État au 7/12/2026, soir (Claude ; branche `claude/admiring-einstein-quz8lj`)

**Chantier : une carte par sujet dans « Pour moi », ce qui est réglé avec OpenBot remonte, la suite d'une demande de mise à jour
(0.177.0) ; Nod 0.10.9.** Détail : `docs/jarvis-os.md` (0.177.0), `docs/openbot.md` (« ce qu'il règle remonte à JARVIS »).
- Écrit et vert ici : `initiatives.mjs` (une carte par sujet ; refermée quand il a répondu, quand la date est à l'agenda ou dans l'onglet Échéances, quand
  OpenBot dit « reste : rien » ; suivi d'OpenBot et dossier lié sur la carte), `courrier_traite` (`reste`, `fil`), fiche
  (`proactif.mjs`), consigne de l'Assistant (MausBot aligné), `versions.mjs` (étiquette datée écartée, suite d'une demande, alerte
  à 18 h sans suite), outil MCP `jarvis_versions_suite`, app (carte regroupée, suite dans Équipe).
- Nod 0.10.9 : la branche `claude/maj-nod-0.10.9` (PR #450, banc de Nod 24 sur 24 le matin) est fusionnée dans cette branche.
- PR #461 ouverte (bancs verts ici ; CI en cours le 7/12 à 17 h 15). Ensuite : fusion, puis **la demande groupée nᵒ 7 à la
  session du serveur** (`docs/demandes-serveur-en-attente.md`, en tête, prête) : JARVIS 0.177.0, suite « en_cours » de la demande d'Hermes écrite
  dans `versions.json`, `consignes.sh appliquer`, `nod/install.sh` (0.10.9), lecture des cartes mises de côté.
- À faire à son compte rendu : le noter (`docs/jarvis-os.md`, `docs/nod.md`, passer la demande en FAIT) ; ouvrir une session
  neuve pour la tâche quotidienne des mises à jour (elle seule voit `jarvis_versions_suite`) et y rattacher la tâche planifiée
  (`trig_012cTJw8g459dpeiHCHt1nDf`).
- Hermes : la demande du 6/12 visait l'étiquette datée `2026.9.24` ; après la 0.177.0 elle vise la vraie dernière version. Sa
  relecture reste à faire par la tâche quotidienne (9 h 40), avec la procédure corrigée (`docs/jarvis-os-reprise.md`).
- La session « Mises à jour des agents » (`session_01JvDfwyhr2GQTLwDowCmo63`) était restée à attendre la CI le 7/12 au matin.
- Non éprouvé en réel : `reste` employé par l'Assistant ; une carte refermée par une réponse partie ; l'alerte à 18 heures.
- Toujours ouvert (d'avant) : ce que la 0.176.0 n'a pas encore montré en réel (fiche vue, Réveil « Prêt … → Ton geste … », ordre
  fait seul, ligne 📊 du Bilan) ; notification « Mail parti » absente sur l'iPhone ; jeton « MausBot » à suspendre ; canal
  « Demandes » à créer ; pièces jointes envoyées dans le chat d'OpenBot ; aucun écran pour ce qui attend et le bilan.
- Tâches planifiées mortes : sept rappels à usage unique de sessions closes (du 27/11 au 2/12) se relancent chaque jour et
  échouent (« accès refusé ») ; à désactiver sur son accord.

## État au 7/12/2026, après-midi (Claude ; branche `claude/dreamy-pascal-jagoj2`)

**Chantier : l'Assistant d'OpenBot prépare et décide (0.176.0).**
- **Sur le serveur le 7/12 à 16 h 26 : JARVIS 0.176.0** (fusion : PR #458 ; demande groupée nᵒ 6). Consigne de l'Assistant
  réécrite (`appliquer`, 7 « a-jour », « Lis d'abord sa fiche » et « Ton geste » présents). Registre `proactif` : premier relevé à
  16 h 27, 2 relances à traiter, 0 échéance, 0 brouillon suivi ; journal sans ligne « proactif : » ni exception.
- Ce que fait la 0.176.0 (`docs/jarvis-os.md`) : fiche jointe à chaque mail, registre de ce qui attend, ordres faits seul en routine
  (bornés ; l'ordre `commande` y reste refusé), mails sans traitement relancés, `assistant_bilan`, routine Réveil réécrite.
- Non éprouvé en réel : aucun mail arrivé depuis la relance (donc aucune fiche vue) ; le message du Réveil sous la forme « Prêt … →
  Ton geste … » ; les 2 relances rendues à l'Assistant ; un ordre fait seul ; la ligne 📊 du Bilan ; un colis marqué ; une mission
  proposée. À lire au prochain passage : le compte rendu du Réveil (18 h 15 ou au premier mail), puis l'état `proactif`.
- CI : la tâche « Serveur et kits » était rouge sur main depuis plusieurs fusions (banc `openbot`, 6 contrôles du garde : `garde.sh`
  imposait root comme propriétaire même au banc, la CI ne tourne pas en root ; banc `mausbot` : consigne plus alignée sur celle
  d'OpenBot). Corrigés dans cette branche, vus rouges puis verts sans root (`runuser -u nobody`).
- Pas fait dans cette version : aucun écran dans l'app pour ce qui attend et le bilan (API seulement).
- Toujours ouvert (d'avant) : notification « Mail parti » absente sur l'iPhone ; jeton « MausBot » à suspendre ; canal « Demandes »
  à créer ; pièces jointes envoyées dans le chat d'OpenBot (à étudier). Tâche quotidienne des mises à jour des agents :
  `docs/jarvis-os-reprise.md`.

## État au 6/12/2026, soir (Claude ; branche `claude/brave-edison-dwkil1`)

**Ses 12 demandes du 6/12** (routines, jeux, sites, finances, ordres, Trafic, pièces jointes, versions, PS5, OCR, MCP, OpenBot).
- Fusionné (PR #443) : **0.165.0** (`docs/jarvis-os.md`) : routines de Nod mises en pause sans rien à faire ; jeux notifiés
  seulement sous le prix d'hier (même plateforme, même sorte) ; Trafic du jour ; page « Équipe » avec « Demander la mise à jour »
  (outil `jarvis_versions` pour Claude Code) ; bot « Conseiller » d'OpenBot (`jarvis-os/openbot/bots/finances.md`).
- Fusionné (PR #444) : **0.166.0**, **0.167.0** et **0.168.0** (cartes PSN de 50 à 150 €, toujours cherchées,
  alerte sous 80 %) : ordres de l'Assistant d'OpenBot vers JARVIS (`jarvis_ordre`, faits tout
  de suite, annulables dans la page OpenBot) ; jeux ailleurs par les comparateurs (Ledenicheur, Idealo,
  GG.deals, AllKeyShop) et code PSN pour la PS5.
- Tâche quotidienne des mises à jour en place (6/12) : session « Mises à jour des agents » (`session_01JvDfwyhr2GQTLwDowCmo63`,
  dans le cloud, ouverte après la mise à jour du serveur en 0.168.0 : elle voit `jarvis_versions`), réveillée chaque jour à 9 h 40
  (Paris) par la tâche planifiée `trig_012cTJw8g459dpeiHCHt1nDf` ; méthode : `docs/jarvis-os-reprise.md`. Son premier envoi à la
  session du serveur demandera la carte « appareil de confiance ». La première session (`session_01JvDfx1rfAEBWnD1q2zx75c`) est
  archivée.
- 7/12 : **0.169.0** relire « À trier » (Papiers › Déposer : lus, OCR compris, proposés, déplacés après son oui) ; **0.170.0** prix PC
  de GG.deals (sa clé : `jarvis-os/ggdeals/cle.sh poser`, tapée par lui) ; **0.171.0** « Relier un agent » (Réglages) et consignes
  d'OpenBot écrites seules (`jarvis-os/openbot/consignes.sh`, minuterie horaire ; `docs/openbot.md`, « 7/12/2026 »).
- Fusionné (PR #447, 7e880a2) et **sur le serveur le 7/12 à 9 h 08** : 0.169.0 à 0.171.0. OCR installé (`/home/jarvis/ocr`, 387 Mo, « QUITTANCE DE LOYER » lu).
  Consignes d'OpenBot : 7 agents trouvés (dossiers `OpenBot/Agents/agent-…`), minuterie `jarvis-openbot-consignes.timer` à :07 ;
  au premier passage la consigne de l'Assistant était en retard et a été réécrite (l'ancienne dans `avant/`). Clé GG.deals : à poser par lui.
- Depuis le 7/12 (PR #448) : la session du serveur fait la mise à jour de JARVIS elle-même (étape 0 de chaque demande groupée).
- Fusionné (PR #449) et **sur le serveur le 7/12 à 9 h 50** : **0.172.0** ses Papiers pour OpenBot ; consigne de l'Assistant réécrite
  (`appliquer`), 7 « a-jour ». Fichiers du chat : `OpenBot/Shared/Transfers`. Le lien de dépôt répond 404 à un jeton inconnu.
- Fusionné (PR #451, 92c208f) et **sur le serveur le 7/12 à 10 h 20** : **0.173.0** OpenBot de lui-même (chaque mail de la boîte
  principale en file, réveil immédiat ou en lot de 15 min ; routines dans la consigne, 3 sections vérifiées). Relevé à 10 h 41 : aucune
  erreur, `toutDepuis` posé, aucun mail arrivé encore (non éprouvé en réel). Reste pour lui : recoller une dernière fois les 3 textes
  d'une ligne (`jarvis-os/openbot/routines.md`). Le premier mail reçu sera le premier essai (à lire : `lotReveil`, son brouillon).
- Fusionné (PR #453, a3e864b) et **sur le serveur le 7/12 à 11 h 20** : **0.174.0** l'Assistant confie. Relais installé, Local scripts
  activé par lui sur les 4 bots, essai vers Recherche « envoyee » (11 h 25) ; verrou de lecture du dossier `automation` pour Claude
  (managed-settings). Clé GG.deals posée (600 root, drop-in chargé) ; aucun appel encore journalisé : preuve au prochain relevé des jeux PC.
  Non éprouvé : la notification de la réponse d'un bot sur son iPhone ; un vrai mail traité par le Réveil (0.173.0).
- Notification de Recherche reçue sur son iPhone (7/12) : le chemin de « L'Assistant confie » est prouvé. Routines recollées (textes d'une ligne).
- Fusionné (PR #456, ca6d7ec) et **sur le serveur le 7/12 à 15 h 16** : **0.175.0** ses colis (`commandes_lire`, `jarvis_ordre` type
  commande) et les missions (consigne ; l'outil était déjà hérité). Consigne de l'Assistant réécrite, 7 « a-jour ». Une vraie demande
  confiée par l'Assistant à Recherche est passée par le relais à 11 h 26 (« envoyee »).
- Ses demandes du 7/12 (proactivité, confier, colis, missions) sont toutes livrées. Non éprouvé en réel : un vrai mail traité par le
  Réveil ; un colis marqué par l'Assistant ; une mission proposée par lui ; le dépôt d'une photo (papiers_deposer).
- Fait le 7/12 : fusion ; demande groupée au serveur. Ce qui suit est l'ancien plan, gardé pour mémoire : OCR (`install/ocr.sh`), `git pull` de
  `/root/rd`, `consignes.sh chercher` puis `installer`, redémarrage de JARVIS après sa clé GG.deals ; puis les manques d'OpenBot
  face à Grok Bot (fichiers du chat, Papiers, tout dans une conversation, plus d'actions).
- Constaté : l'OCR des papiers (0.148.0) n'a jamais été installé sur le serveur (demande groupée restée « en préparation »,
  `docs/demandes-serveur-en-attente.md`) ; et il ne relit pas les papiers déjà rangés.
- Pièces jointes envoyées dans le chat d'OpenBot : un modèle ne peut pas recopier une photo dans un appel d'outil ; il faut que JARVIS
  lise le fichier là où OpenBot le garde : à étudier dans OpenBot (non vérifié).
- Toujours ouvert (d'avant) : notification « Mail parti » absente sur l'iPhone ; jeton « MausBot » à suspendre ; consignes d'OpenBot
  à recoller, canal « Demandes » à créer.

## État au 4/12/2026, nuit (Claude ; branche `claude/sleepy-dijkstra-3ymd0n`)

**Équipe de bots spécialisés dans OpenBot** (voyage, sorties, achats, recherche web, Atelier en lecture seule).
- Fusionné (#427) : JARVIS 0.161.0, profil de jeton « recherche » (`docs/jarvis-os.md`, 0.161.0), consignes des quatre bots.
- Fait ensuite (même version, à fusionner) : envoi durci (une réponse à une adresse jamais écrite attend son oui, même dans un fil) ;
  garde des routines d'OpenBot (`jarvis-os/openbot/garde.sh`, avis par JARVIS) ; consigne de l'Atelier ; docs, skills.
- Serveur : MausBot retiré (18 h 31) ; lectures du verrou faites (`docs/openbot.md`, fin : OpenBot tourne en 0.83.0).
- Fusionné (#429). Garde et verrou posés sur le serveur (20 h 16, `docs/openbot.md`, fin). Essai du verrou réussi (les deux lectures
  refusées). Consignes des bots raccourcies sous 2000 caractères (limite du champ de l'app). 0.162.0 (5/12) : 10 jetons fixes au plus (la création du 4e bot butait sur 6) ; à fusionner une fois les bancs verts, puis « Mettre à jour » dans JARVIS. Assistant d'OpenBot : plus de web, renommé « Assistant » (#434, #435). Reste : la création des bots et des jetons « recherche »
  (marche à suivre complète donnée dans la session) ; l'import des souvenirs de Grok Bot ; le premier tour d'OpenBot sans erreur de réglages.
- 5/12, soir : skills métier des bots (`jarvis-os/openbot/skills/`, fusionnées, #438) ; OpenBot 0.85.0 sur le serveur (21 h 14,
  `docs/openbot.md`, fin : premier tour à la Veille du 6/12 ; mémoire à 1,8 Go sur 2 Go à surveiller) ; JARVIS 0.163.0 : le bot
  Achats propose un produit dans Prix (« Proposée »), il choisit Suivre ou Écarter dans Achats (`docs/jarvis-os.md`, 0.163.0) ;
  recherche sur la voix d'OpenBot (réponse dans la session).
- 5/12, nuit : JARVIS 0.164.0 : les nouvelles versions d'OpenBot, Nod et Hermes notifiées avec leurs nouveautés (`versions.mjs` ;
  Équipe › « Versions des agents ») ; l'installation reste manuelle (relecture par Claude Code).
- 6/12 : « Partager vers un bot » : chaque consigne d'OpenBot dit ce qu'elle fait d'un contenu partagé sans message (`docs/openbot.md`,
  6/12) ; canal « Demandes » (4 bots, Recherche en agent principal, sans l'Assistant) et « près de moi » pour Sorties ;
  à recoller dans l'app et canal à créer sur l'iPhone ; banc du kit vert (72).
- Toujours ouvert : notification « Mail parti » absente sur l'iPhone ; jeton « MausBot » à suspendre dans JARVIS.

## État au 4/12/2026, soir (Claude ; branche `claude/sleepy-dijkstra-3ymd0n`)

**Revue de l'ensemble et équipe de bots dans OpenBot** (sa demande : des bots spécialisés pour la recherche interactive).
- Fait : relecture d'OpenBot 0.84.0 (`docs/openbot.md`, dernière section) : **le connecteur JARVIS se donne agent par agent depuis
  OpenBot 0.69.0** (la doc disait le contraire), mais ce n'est pas un mur (même compte Unix, lecture partout). Instructions
  corrigées (table des skills : Iris et Kairos remplacés ; crédits suivis par OpenBot ; skill `brief`) ; skill `openbot` à jour.
- À faire, après son QCM : consignes des bots spécialisés (`jarvis-os/openbot/bots/`), puis, s'il le veut, un profil de jeton
  JARVIS « recherche » (préférences en lecture, propositions avec son accord, aucun mail).
- Toujours ouvert : notification « Mail parti » absente sur l'iPhone ; refus des bornes d'envoi non gardés dans JARVIS ; retrait
  de MausBot demandé au serveur (en tête de `docs/demandes-serveur-en-attente.md`) ; OpenBot 0.84.0 à relire avant d'y passer.

## État au 4/12/2026, après-midi (Claude ; branche `claude/gallant-cerf-utf7o5`)

**Verdict des trois assistants** (analyses de ChatGPT et d'Antigravity croisées avec les essais du 3 et du 4/12) : **OpenBot reste
l'assistant en service** ; **Orca retiré** (`orca/install.sh retirer --oui --compte`) ; **MausBot gardé installé, sans date**,
routines toujours dans OpenBot (rien ne change chez lui). Le détail : `docs/orca.md`, `docs/mausbot.md`, `docs/openbot.md` (Journal du 4/12).

**Fait** : kit d'OpenBot, commande `reglages` (plafond **2000M** appliqué sans redémarrer, par `set-property --runtime` ; mises à jour
d'Ubuntu (`apt-daily-upgrade.timer`) à **3 h 30, heure de Paris**, pas 3 h : la sauvegarde de JARVIS part à 3 h) ; retour :
`reglages-retirer`. Banc `openbot` 35/35 ; 7 contrôles nouveaux vus rouges sur l'ancien kit.

**Passé sur le serveur (4/12, 16 h 30)** : Orca retiré, compte compris (effacé à la main après un défaut du kit, corrigé ensuite
dans les kits d'Orca et de MausBot, bancs 53 et 56) ; OpenBot à 2000M sans redémarrage ; mises à jour d'Ubuntu le 5/12 vers 3 h 30.
Mémoire disponible 3 936 → 4 383 Mo. **Attend de lui** : suspendre le jeton « Orca courrier » dans JARVIS, supprimer l'app Orca IDE.
**MausBot** : test décisif raté (page officielle, notification) : retrait demandé au serveur (à partir de 18 h 30) ; ensuite lui : révoquer le jeton « MausBot », supprimer l'app. Codync regardé sur dossier, non essayé (`docs/openbot.md`, fin).
**Restes gardés** : 12 paquets d'Orca (pas d'`apt autoremove` : risque pour l'app d'OpenBot), copies de réglages `/root/nod-essai/orca/`.

### État de l'autre session (gardé tel quel à la fusion du 3/12)

**Mémoire (son QCM du 2/12, 17 h)** : 3 Go et 4 cœurs pour Hindsight, version allégée gardée ; écoute vocale laissée « à la demande ». Kit prêt (`install.sh regler`, `regler-retour`, `docs/memoire.md`, « VPS-2 »). **Demande envoyée à « Serveur JARVIS 3 » à 15 h 54 UTC (fusion #354 faite) ; elle attend son oui là-bas** ; la mémoire était passée presque entière dans l'échange pendant l'installation de Nod (1 650 Mo) : le réglage la redémarre. Plan : `git -C /root/rd pull`, `bash /root/rd/jarvis-os/memoire/install.sh regler`, `install.sh etat`, trois rappels mesurés (mêmes questions qu'à 16 h 19), puis `memoire_rappeler` par le connecteur ; retour arrière : `install.sh regler-retour`.

**Attend de lui** : « Mettre à jour » dans JARVIS (0.137.0) ; retirer « Antigravity » des assistants reliés et le client OAuth « Gemini-Jarvis » dans Google Cloud.

**Reste, non commencé** :
- Le modèle mental « Profil » de Hindsight (son oui « après ma mise à jour ») : `install.sh profil` (contrôle `install.sh etat` ; retour `install.sh profil-retirer`), à joindre à la prochaine demande au serveur.
- Lecture des mails (suite de la 0.134.0) : commandes et initiatives à chaque mail, questions « Est-ce bien X ? » dans « Pour moi » avec notification.
- JARVIS, sa liste du 30/11 : fluidité des changements de page, proactivité sur ses autres mails, photo de l'article d'une commande.
- Pas commencé depuis le 28/11 : `CLAUDE.md` ou `.claude/` étranger avant chaque lancement de Claude Code ; trois points de la relecture de sécurité ; relecture de Panier ; son avis sur l'iPad (`/maquettes/ipad/`).
- À surveiller : la première veille de Jeux à 18 h avec les prix PSN ; décembre, premier dépôt du CRA signé par Hermes.

### 0.140.0, la Veille IA bien affichée (même session, soir du 2/12)

- **Dans `main`** : serveur `veille-ia.mjs` + outil `veille_ia_rendre` (veilleur) + `GET /api/veille-ia` ; app : vue « Veille IA » et sa tuile ; Nod : `digest-ia.md` rend la veille structurée. Bancs verts (serveur 458, veille-ia 12, app segments 140, 86, 90, 91).
- **0.141.0** (sa demande : la lancer à volonté, garder le dernier résultat manuel ou auto) : « Lancer maintenant » (serveur `nod.mjs`, `relier.sh lancement`), `digest_deja_dit` relit la Veille IA (défaut trouvé), cron `1,4,…,28`.
- **La session du serveur s'est arrêtée deux fois au point 0** (22 h 53, puis 00 h 02 le 3/12) : JARVIS y sert la 0.138.0 (« Mettre à jour » pas fait). Rien n'a été modifié. Ses remarques du 3/12 prises en compte : 0.142.0 (`ecoute.sh` ne touche l'écoute qui marche qu'après l'essai réussi), installation sous plafond de mémoire et mesure des deux variantes, jeton de Nod chez JARVIS cité dans la question, retour arrière des routines de Nod (`7d9c1e8`). Demande à renvoyer quand il a fait « Mettre à jour » (version locale 0.142.0 attendue).
- **Fait sur le serveur le 3/12 (0.142.0)** : Jeux « ailleurs » par Nod, « Lancer maintenant » de la Veille IA (jeton de Nod chez JARVIS, accepté), 4 routines de Nod (cron en liste accepté), écoute restée en int8 (« fine » tuée par le plafond de 3 Go). Ménage accepté (QCM du 3/12, « dans la prochaine demande ») : à joindre à la prochaine demande groupée au serveur, pas d'envoi pour ça seul : `parakeet/fine/fp32` (2,4 Go de disque) et `systemctl reset-failed` de l'unité `run-p587536…`.
- **0.143.0** : « fine » abandonnée (7,5 Go pour la construire, +370 Mo en marche ; il se sert peu de l'écoute) ; `ecoute.sh` prend l'int8 par défaut. Rien à envoyer au serveur pour ça (l'int8 y tourne déjà).
- **0.144.0** : « Lancer maintenant » refusé par le vrai Nod (nom d'hôte `127.0.0.1` au lieu de `localhost`, pas la clé) ; corrigé dans `nod.mjs`, effectif après « Mettre à jour » dans JARVIS.
- **Premier « Lancer maintenant » (3/12, 0 h 11)** : la veille a tourné (7 points au Journal) mais sans cartes : la liste des outils de Nod datait d'avant la 0.140.0 (`docs/nod.md`). **0.146.0** : le texte du dernier passage s'affiche quand les cartes manquent (effectif après « Mettre à jour »). Prochaine veille automatique : 4/12, 9 h 10.
- **0.147.0** : feuille « Suivre un jeu » (sa capture du 3/12) : contact proposé par iOS, « 18 h » coupé, curseur décalé (ce dernier pas vérifié).
- **Reste ensuite** : changedetection.io + SearXNG (tâche 9), OCR des photos de papiers (tâche 10).

### Plan « Nod + outils » (3/12/2026, matin ; branche `claude/great-edison-q5rdzc`)

Plan accepté (« on peut commencer avec la mise en place du plan ») : 1 OCR des papiers, 2 SearXNG, 3 photos des commandes par Nod (liste de domaines vérifiés), 4 PRIM trafic T13 / RER A (**Gemini**, 0.150.0, segment 150, branche `gemini/trafic-prim` : ne pas toucher à ses blocs), 5 changedetection.io sans navigateur, 6 colis par l'API La Poste (pas par Nod) ; plus tard Voyages et Miniflux. Moi : à la suite, sans agent en parallèle. **Une seule demande au serveur à la fin** (préparée dans `docs/demandes-serveur-en-attente.md`, en tête).
- **0.148.0 fait** (OCR des papiers, `docs/jarvis-os.md`) : bancs `depot` 48/48 et `ocr` 9/9 ; installation à joindre à la demande groupée (`install/ocr.sh`).
- **0.149.0 fait** (SearXNG, `docs/searxng.md`) : bancs `recherche` 9/9, `server` 464/464 ; installation et `routines.sh` de Nod à joindre à la demande groupée.
- **0.151.0 fait** (photo de l'article, prise dans le mail de commande et non par Nod ; `docs/jarvis-os.md`) : bancs `images-mail` 11, `commandes` 72, `server` 467, app segment 151. Rien à installer sur le serveur (« Mettre à jour » suffit) ; à joindre à la demande groupée : lire `hotesImages` de `commandes.json` dans quelques jours (hôtes seulement).
- **0.152.0 fait** (pages surveillées, `docs/pages-surveillees.md`) : bancs `pages` 13, `server` 468, app segments 152 et 86. Installation (kit `jarvis-os/changedetection/`) et redémarrage de jarvis à joindre à la demande groupée.
- Passage complet des bancs (code de la 0.151) : tout vert sauf `portail` (rouge connu, installeur d'Hermes, sans rapport).
- **0.153.0 fait** (colis La Poste, `docs/jarvis-os.md`) : bancs `laposte` 8, `commandes` 78, `server` 468. Rien à installer : sa clé (developer.laposte.fr), tapée par lui (`sudo bash /root/rd/jarvis-os/laposte/cle.sh poser`), puis redémarrage de jarvis.
- **0.154.0 fait** (Veille IA en texte rangée en cartes ; segment 146).
- **0.155.0 fait** (espace Nod : compte rendu complet, frise, horaire réglable, outils et limites ; « sans compte rendu » et heures cohérentes ; `docs/jarvis-os.md`) : bancs `nod-espace` 18, `nod` 14, `nod-routines` 4 (nouveau), app segments 155, 145, 86 (159). Rien à installer de plus : la demande groupée relance `routines.sh` de Nod (qui garde désormais les horaires choisis dans JARVIS et les pauses).
- **`bout`** : rouge deux fois pendant des passages chargés ; vert seul sur main et sur la 0.152 (143/143 chacun). Un serveur orphelin d'un ancien passage (/tmp/bancs-UxbMl7) tournait encore : arrêté avant le passage complet de la 0.155.
- **Clés** (son) : il pose la clé PRIM (`/home/jarvis/.jarvis/prim.cle`, 600) et la clé La Poste (`cle.sh poser`) dans Termius, dit « fait », puis **une seule** demande à « Serveur JARVIS 3 » (OCR, ménage, SearXNG + `routines.sh`, changedetection, drop-ins PRIM et La Poste vérifiés, lecture de `hotesImages`, un seul redémarrage de jarvis).
- **Fusion** : 0.152 à 0.155 fusionnées dans main (PR #377 ; passage complet : `bout` rouge sous charge, vert seul 143/143 ; `portail` rouge connu).
- **Clé PRIM** : sa réponse au QCM, « fais-moi un script pour poser la clé, je l'ai déjà récupérée » : `jarvis-os/trafic/cle.sh` (banc `prim-cle` 7/7). Il le lance dans Termius après `sudo git -C /root/rd fetch -q origin main && sudo git -C /root/rd checkout -q origin/main`, comme `laposte/cle.sh`.
- **Suivant** : attendre son « fait » (clés PRIM et La Poste posées par les scripts), puis la demande groupée. Plus tard : Voyages, Miniflux.

### Nod et Jeux (autre session, 19 h ; branche `claude/great-edison-q5rdzc`, fusionnée)

- **Nod installé et relié** (Claude, Telegram, JARVIS « Nod Web » Veilleur). **Plus de doublon** (sa demande) : Prix suivis (dim. 9 h), Sorties (jeu. 19 h), Digest (lun. 9 h 10) **en réel chez Nod**, en pause chez Hermes ; bilan du lundi d'Hermes compte « Nod Web ». Premier vrai passage : **jeudi 3/12 à 19 h** (Sorties). Jeton « Hermes Web » à retirer par lui (après jeudi conseillé). Détail : `docs/nod.md`.
- **0.138.0 dans `main`** (Jeux : « rien trouvé » par plateforme pour « ailleurs », relecture après 1 h s'il manque une plateforme ; son constat sur Phantom Blade Zero, PS5 vide) : il la prend par « Mettre à jour ».
- **Sa demande** : ne pas garder Hermes « juste pour le réveil », un seul agent résident et sécurisé. Proposé par QCM : le courrier (Veille, Réveil, Bilan) fait par JARVIS lui-même (Claude Code lancé par JARVIS, outils du courrier sans web), Nod pour le web, hermes-portail gardé comme outil à la demande (rien au repos) ; puis retrait d'Hermes.
- Bancs du soir, hors app : 3 rouges sans lien avec ces changements (écoute vocale `fiab-a6`, canvas `bout`, installeur d'Hermes au banc `portail`) ; la CI repasse tout.

### 0.145.0, espace Hermes allégé et espace Nod complet (3/12/2026, Gemini ; branche `gemini/espace-nod-hermes`)

- **Fusionné dans `main`, CI verte** (`https://github.com/RabieDerouiche/RD-Personal-Assistant/actions/runs/47012593116`, SHA `9a04ec4`) :
  - **Espace Hermes allégé** : 3 routines actives restantes (`veille-du-matin`, `bilan-hebdo`, `reveil`), les 3 routines web transférées à Nod (`digest-ia`, `prix-suivis`, `sorties-du-week-end`) sorties de la liste active et signalées par un renvoi discret vers Nod ; `routine_fin` conservé pour le brief et santé ajustée.
  - **Espace Nod (`#nod`)** : tuile dans Espaces, vue à 3 onglets (routines web, tâches, activité « Nod Web »), feuille routine (dernier résultat, lancement manuel, pause/reprise, erreur nettoyée, historique), routes `/api/nod*` derrière `authed` uniquement (aucun outil MCP), dégradation gracieuse.
  - **CI GitHub Actions 100 % verte** : Serveur et kits (1 612 + 149 + 388), App (632/632, dont `seg(145)`), Serveur navigateur (143/143), Bout en bout (143/143). Attend de lui : « Mettre à jour » dans JARVIS pour prendre la `0.145.0`.

### 0.150.0, alertes trafic PRIM T13 et RER A (3/12/2026, Gemini ; branche `gemini/trafic-prim`)

- **CI GitHub Actions 100 % verte** (`https://github.com/RabieDerouiche/RD-Personal-Assistant/actions/runs/47071489246`, SHA `bb146f9`), fusion dans `main` :
  - **Serveur (`trafic.mjs`, `server.mjs`)** : API PRIM IDFM `line_reports` v2 sur hôte unique (`prim.iledefrance-mobilites.fr`), Tram T13 et RER A, sans IA, délai 8 s, refus redirections, clé `JARVIS_PRIM_CLE_FICHIER` (`600`, non lien, jamais journalisée) ; jours « sur site » et demi-journées lus depuis `jours.mjs`, alertes push une fois par incident majeur actif matin (6 h 30–9 h 30) et soir (16 h 30–20 h 00), déduplication 7 j (`trafic.json` 600) ; routes `/api/trafic` et `/api/trafic/verifier` derrière `authed` (aucun outil MCP), ligne santé conditionnelle.
  - **App (`index.html`, bloc 0.150.0 avant `boot`)** : tuile « Trafic » dans Espaces avant `Veille IA`, vue `#trafic` avec « Vérifier maintenant », état du jour, cartes T13/RER A, historique, charte Hologramme sans texte vert.
  - **Bancs CI (0 échec)** : Serveur et kits (2 176, dont `trafic.test.mjs` 22 et `server.test.mjs` 464), App (645/645, dont `seg(86)`, `seg(90)`, `seg(91)` et `seg(150)`), Serveur navigateur (143/143), Bout en bout (143/143).
  - **Demande serveur posée dans `docs/demandes-serveur-en-attente.md`** (non envoyée : à grouper avec la demande de Claude) pour `/home/jarvis/.jarvis/prim.cle` (`600`, `jarvis:jarvis`) et `jarvis.service.d/trafic.conf`.
  - **Attend de lui** : « Mettre à jour » dans JARVIS pour la `0.150.0`, puis pose de la clé PRIM avec la demande serveur groupée.

### 0.159.0, Veille IA : scroll, accès aux articles et fluidité (3/12/2026, Gemini ; branche `gemini/veille-ia-scroll-perf`)

- **Fusionné dans `main`, CI 100 % verte** (`https://github.com/RabieDerouiche/RD-Personal-Assistant/actions/runs/47214504539`, SHA `96523bb`) :
  - **Front (`essais/jarvis-os-maquette/index.html`, `donnees-fictives.js`, `banc/banc.cjs`)** : suppression de la collision CSS `.vi-card.top` vs `.top` sticky (`vi-card vi-une`), retrait de `ux-seg` sur `.vi-dates` + copie `ps.slice` sans mutation de `VI.data.passages` (`essayer(p, pa)` sur `pa.at`), `versPoint` via `scrollToEl` + retrait `.ux-rv`, `.vi-eclat` en `opacity` GPU (`::after`), fluidité iPhone (exclusion `.vi-liste` / blocs hauts de `.ux-rv`, `.fav-bar` sans `backdrop-filter` en Hologramme, `.ux-sky` en `translate3d`), durcissement de `rangerTexte` (retrait `—` finaux, espace avant `;`, dates ISO, gras, sous-listes `Scénario`, `Coût`/`Risque`), tuile Espaces clampée 3 lignes + signal `secours.at`.
  - **Serveur (`jarvis-os/server/veille-ia.mjs`, `server.mjs` `0.159.0`, `veille-ia.test.mjs`, `server.test.mjs`)** : fenêtre `MEME_PASSAGE = 10 min` dans `texteSecours` pour ignorer le `routine_fin` du même passage après `veille_ia_rendre` tout en servant un vrai secours plus tardif ou après relance manuelle.
  - **CI GitHub Actions 100 % verte (4/4 jobs)** : Serveur et kits, App Chromium (dont `seg(159)`), Serveur navigateur Chromium, Bout en bout Chromium.
  - **Attend de lui** : « Mettre à jour » dans JARVIS pour prendre la `0.159.0`.

## État au 3/12/2026, soir (Claude ; branche `claude/nifty-shannon-6be589`)

L'état d'avant (3/12, 18 h 30) est en tête de `archives.md`.

**Décision (ses QCM du 3/12)** : un seul assistant, **OpenBot**, pour ses mails, ses relances, ses recherches web, et la Veille du
matin, le Réveil et le Bilan (« Basculer sans essai ») ; **Nod** garde les routines du web ; **hermes-portail** les CRA et notes de
frais ; **Hermes principal s'arrête** (et Telegram). Détail : `docs/openbot.md`, « 0.158.0 ».

**Fait (0.158.0, dans main, PR #382, CI verte)** : profil `courrier` = exécutant + envoi ; **JARVIS tient l'horaire** des trois
routines d'OpenBot (`openbot-routines.mjs` : Lancer, Pause, Horaire, notifications ; webhooks signés posés par
`webhook.sh <routine>`) ; textes `jarvis-os/openbot/routines.md` ; l'app dit OpenBot partout ; kit du second OpenBot retiré.

**Fait par lui (3/12, 22 h)** : OpenBot connecté (connecteur JARVIS, agent, consigne, 3 routines, 3 webhooks posés : lu par la
session du serveur ; JARVIS en 0.158.0 ; `/root/rd` à `6cafbbc`). Libellés vérifiés de l'app : `routines.md`, `consigne-courrier.md`.
**Avec Claude, aucune carte d'accord avant l'envoi** (vérifié dans le code d'OpenBot) ; son.

**En cours (22 h 25) : demande au serveur, partie B** (une question à lui, dans la session du serveur) : `routines.sh` (les 6
copies d'Hermes en pause ; sans ça, la Veille passe deux fois le 4/12 à 7 h 40) ; `disable --now` + `reset-failed` de
`hermes-gateway` (`limite.py` de la relance ne la relance que si `failed`) ; `stop openbot-web-pare-feu` + `daemon-reload`.
Retour arrière : `/root/rd` à `bfaee42`, `routines.sh`, `enable --now hermes-gateway`.

**OpenBot passé seul en 0.83.0** (22 h 13, depuis l'app). Scripts root relus dans la source (tags v0.82.0 → v0.83.0) : seuls
`openbot` (refuse de piloter si le propriétaire du socket est illisible) et `openbot.service` (`Delegate=yes`) changent ;
`openbot-server-setup`, `openbot-hosted-update`, `openbot-hosted-keyring`, AppArmor, `packages.txt` identiques. Reste : passer
le kit (`install.sh`, `OB_VERSION`, SHA-512, SHA-256) en 0.83.0.

**Reste, plus tard** : Veille IA de Nod sans texte ; Nod en plus (pages JavaScript, voyages, flux, colis).

### Essai d'Orca (3/12, 23 h ; Claude, branche `claude/charming-cannon-iknppu`)

Sa demande (une vidéo, ses QCM) : **essai d'Orca à côté d'OpenBot, une semaine** (jusqu'au 10/12) : bots qui se parlent, courrier
par JARVIS au profil « exécutant » (brouillons, jamais d'envoi), utilisateur `orca` sans sudo, Tailscale seulement, jamais le
relais. OpenBot reste en place. Kit `jarvis-os/orca/` (banc `orca`, 43 vérifications), étude et protocole : `docs/orca.md`.
**Installé et actif sur le serveur (4/12, 1 h ; second passage, le premier avait échoué sur le kit)** : Orca 1.4.287, Tailscale
seulement, services locaux coupés. **Attend de lui** : ses étapes (`docs/orca.md`, « L'essai » : connexion Claude, jeton
« Orca », app reliée par `orca-relier`, bots « Chef » et « Courrier »). Puis la comparaison et un QCM le 10/12. **4/12, 2 h : défaut trouvé** (Courrier lisait la boîte par les
connecteurs claude.ai, Gmail qui envoie compris) ; kit corrigé (connecteurs coupés chez `orca`) ; fait à 2 h 30 (vérifié : plus
aucun connecteur claude.ai chez `orca`). **Attend de lui** : recoller le jeton « Orca » avec son en-tête (il manquait), puis une
nouvelle discussion avec Courrier. Kit : version épinglée (1.4.288), relance possible avec son service en marche. **3 h 30** : retest réussi ; son choix, l'envoi depuis
Orca (carte d'accord dans l'app) : kit avec règle `ask` sur `courrier_envoyer`, demande au serveur (relancer le kit), puis lui :
jeton « Orca courrier » au profil Assistant, premier envoi à lui-même.

### Essai de MausBot (4/12, 3 h ; Claude, branche `claude/youthful-wright-ousjgo`)

Sa demande : MausBot à côté d'OpenBot, **mêmes droits** (courrier par JARVIS au profil Courrier, recherches web), routines restées dans
OpenBot, puis une étude comparative concrète. Ses QCM : renommer l'outil d'envoi ; si la mémoire manque, arrêter Hermes principal.
**Fait** : JARVIS **0.160.0** (`courrier_send`, reconnu comme envoi par MausBot : carte à chaque envoi), fusionné (#399) ; kit
`jarvis-os/mausbot/` ; consigne `jarvis-os/mausbot/consigne-courrier.md` ; étude et protocole : `docs/mausbot.md`. **Installé sur le
serveur le 4/12 à 3 h 20** (« Serveur JARVIS 4 », son oui au QCM ; kit 67a7aea) : service sain, 382 Mo, 0 redémarrage, Hermes pas
touché (3 635 Mo disponibles). Six écarts relevés là-bas ; **kit v2** (banc 58, dont trois essais de la règle chargée pour de vrai dans le
noyau, vus rouges puis verts) : bac à sable des bots de MausBot exigé (`OMB_BOT_BOX=required`, bubblewrap), réseaux privés coupés
(conteneurs Nod, autres appareils Tailscale, métadonnées), IPv6 Tailscale fermée aux autres utilisateurs, réponses de MausBot
laissées passer, ligne « Claude connecté » lisible. **Kit v2 fusionné (#403, e2965c3) ; demande envoyée à « Serveur JARVIS 4 » le 4/12 vers 4 h 05** (`installer` relancé avec les
mêmes adresses, `niveaux`, `etat`, essais réels et bac à sable par `box-check.js`) : **fait à 6 h 11** (bac à sable on, `niveaux` passé, 177 Mo, self-check 33/34 :
`nested-userns-blocked` ; passerelle à prouver ; journal de `docs/mausbot.md`). **Orca** : kit relancé à `e2965c3` (règle sur
`courrier_envoyer`) : le relancer au commit de main avant ou avec « Mettre à jour » de JARVIS (0.160.0). **Son QCM (matin du 4/12) : « Préparer tout »** : demande groupée envoyée à 7 h 40 (JARVIS 0.160.0, Orca relancé,
lectures MausBot : `docs/demandes-serveur-en-attente.md`, en tête) ; attend son oui là-bas, puis lire le compte rendu. Ensuite, lui :
connexion Claude de MausBot, jeton « MausBot », liaison iPhone, premier tour en lecture seule (preuve de la passerelle), les 11 essais. **Reste** ensuite : ses étapes (`docs/mausbot.md`, « L'essai ») ; recoller la consigne d'OpenBot
(nom de l'outil) ; puis les essais côte à côte et l'étude mesurée (Google Doc). **Comparatif des trois outils** (autre session,
4/12, 3 h 45, sur lecture) : Google Doc « Comparatif OpenBot, MausBot, Orca (4/12/2026) » (`RD Assistant/`).
**Défaut trouvé, pas de cet essai (4/12)** : segment 155 du banc de l'app rouge sur `main` aussi (« frise des 14 jours » : la liste
des passages de Nod montre un passage du 20/11, hors des 14 jours de la frise ; 15 points pour 16 passages). Dépend de la date : à corriger
dans l'espace Nod (même fenêtre pour la frise et la liste).

**4/12, 7 h 41 : compte rendu du serveur relu** (collé par lui) : JARVIS **0.160.0** en service (`/opt/rd` = `28f73fa`), Orca relancé
(`courrier_send` et `courrier_envoyer` en `ask`), jarvis, openbot, mausbot actifs, 4 123 Mo disponibles. `courrier_envoyer` n'existe
plus dans JARVIS : la consigne d'OpenBot dans son app (son `AGENTS.md`) le cite encore, **à recoller** (texte donné dans la session).
MausBot : `nested-userns-blocked` expliqué (A4 : bwrap dans bwrap passe, à cause de la règle AppArmor posée pour OpenBot, valable
pour tous) ; reste à la cantonner sans casser le bac à sable d'OpenBot. OpenBot relancé à 7 h 37 par autre chose que la session du
serveur, avec « OpenBot database is not initialized » en listant les routines (la Veille a tourné) : à lire. **À lui** (donné dans la
session du 4/12, 9 h) : OpenBot (recoller la consigne), MausBot (étapes 1 à 5 de `docs/mausbot.md`), Orca (jeton au profil
Assistant, premier envoi). **8 h 30** : docs sans ses choix ni ses phrases (règle dans `CLAUDE.md`, PR #411) ; kit OpenBot en **0.83.0** (AppImage
téléchargée, SHA-512 recalculé, `resources/hosting` comparé à 0.82.0) ; règle AppArmor **gardée** (remise par l'updater d'OpenBot à
chaque mise à jour ; « avertissement seulement » chez MausBot) ; demande au serveur : lectures OpenBot (erreur de base, relance de
7 h 37) et ménage de `/var/tmp/openbot-kit.*` (`docs/demandes-serveur-en-attente.md`, en tête).

## État au 3/12/2026, 18 h 30 (Claude ; branche `claude/nifty-shannon-6be589`)

L'état d'avant (2/12, 17 h, avec 0.137.0 à 0.150.0) est en tête de `archives.md`.

**Sa demande** : ses mails et ses recherches web « comme Grok Bot », avec **un seul assistant, une seule app, un seul compte**
(il ne veut plus jongler ; il accepte le risque de Grok Bot, réduit au minimum). Étude et décision finale : `docs/openbot.md`.

**Fait (dans main, PR #379 à #381 ; JARVIS servi en 0.157.0)** : profil « Courrier » de JARVIS (bornes d'envoi tenues par JARVIS) ;
lecture de Dossiers et Échéances pour les relances ; OpenBot 0.82.0 installé sur le serveur (`openbot`, plafond 1,5 Go), **pas encore
connecté** ; consigne de l'assistant unique (mails + web) ; échange porté à 4 Go ; second OpenBot essayé puis retiré et effacé ;
correctifs : `routines.sh --lancer` (routine en pause), kit `openbot-web` (`etat` en JSON, seccomp comparé) ; skills sans Hydra ni
Unicorn. Web en coulisse : **Nod** (verdict confirmé sans nouvel essai : navigateur, jeton Veilleur ; Hermes web en pause, mode réel).

**Lui (une fois)** : `sudo openbot login` (Termius) ; app OpenBot : même compte, Claude « Connect », couper « Share product
analytics » ; JARVIS › Réglages › Assistants reliés : jeton « OpenBot » au profil Courrier ; OpenBot : connecteur MCP « JARVIS »
(`https://<serveur>/mcp`, `Authorization: Bearer <jeton>`) ; un agent, « Ask first », consigne collée ; « always allow » pour la
recherche web à la première demande, jamais pour l'envoi.

**Reste, plus tard (rien pour lui)** : Veille IA de Nod rend un passage sans texte (à comprendre) ; Nod en plus (pages JavaScript,
voyages, flux, colis), non commencé ; essai Veille, Réveil, Bilan (Claude Code de JARVIS contre Hermes) ; unité de montage
`srv-openbot\x2dweb-data.mount` inactive (un `daemon-reload` la retire, à joindre à la prochaine demande).

## État au 2/12/2026, 17 h (Claude ; branche `claude/keen-fermat-q3ltz3`)

L'état d'avant (13 h, avec ses demandes 1 à 5 de l'après-midi : 0.133.0 à 0.136.0) est en tête de `archives.md`.

**VPS-2 en place** (contrôle de « Serveur JARVIS 3 », 16 h 19, lecture seule) : 4 cœurs, 7,7 Go (5,3 Go libres), disque 75 Go déjà agrandi, aucun service en échec, coffre rouvert à 16 h 13, JARVIS en 0.136.0. Restes vus : la règle ufw 3773 (T3 Code, éteint) toujours ouverte sur Tailscale ; `/root/rd` et `/opt/rd` pas au même commit. **Nod** : une autre session le prépare (sa réponse au QCM) : ne pas y toucher d'ici.

**0.137.0** (fait, bancs verts ; `docs/jarvis-os.md`, 0.137.0 ; `docs/journal-jarvis.md`) : Jeux d'après ses captures (prix PSN lus sur la page publique du jeu, vérifié sur le vrai magasin ; jaquette et prix officiels visibles avant la recherche de Claude ; quatre historiques par source ; carte et fiche refaites) ; « C'est retiré » pour un colis en point relais.

**Mémoire (son QCM du 2/12, 17 h)** : 3 Go et 4 cœurs pour Hindsight, version allégée gardée ; écoute vocale laissée « à la demande ». Kit prêt (`install.sh regler`, `regler-retour`, `docs/memoire.md`, « VPS-2 »). **Demande envoyée à « Serveur JARVIS 3 » à 15 h 54 UTC (fusion #354 faite) ; elle attend son oui là-bas** ; la mémoire était passée presque entière dans l'échange pendant l'installation de Nod (1 650 Mo) : le réglage la redémarre. Plan : `git -C /root/rd pull`, `bash /root/rd/jarvis-os/memoire/install.sh regler`, `install.sh etat`, trois rappels mesurés (mêmes questions qu'à 16 h 19), puis `memoire_rappeler` par le connecteur ; retour arrière : `install.sh regler-retour`.

**Attend de lui** : « Mettre à jour » dans JARVIS (0.137.0) ; retirer « Antigravity » des assistants reliés et le client OAuth « Gemini-Jarvis » dans Google Cloud.

**Reste, non commencé** :
- Le modèle mental « Profil » de Hindsight (son oui « après ma mise à jour ») : `install.sh profil` (contrôle `install.sh etat` ; retour `install.sh profil-retirer`), à joindre à la prochaine demande au serveur.
- Lecture des mails (suite de la 0.134.0) : commandes et initiatives à chaque mail, questions « Est-ce bien X ? » dans « Pour moi » avec notification.
- JARVIS, sa liste du 30/11 : fluidité des changements de page, proactivité sur ses autres mails, photo de l'article d'une commande.
- Pas commencé depuis le 28/11 : `CLAUDE.md` ou `.claude/` étranger avant chaque lancement de Claude Code ; trois points de la relecture de sécurité ; relecture de Panier ; son avis sur l'iPad (`/maquettes/ipad/`).
- À surveiller : la première veille de Jeux à 18 h avec les prix PSN ; décembre, premier dépôt du CRA signé par Hermes.

### 0.140.0, la Veille IA bien affichée (même session, soir du 2/12)

- **Dans `main`** : serveur `veille-ia.mjs` + outil `veille_ia_rendre` (veilleur) + `GET /api/veille-ia` ; app : vue « Veille IA » et sa tuile ; Nod : `digest-ia.md` rend la veille structurée. Bancs verts (serveur 458, veille-ia 12, app segments 140, 86, 90, 91).
- **0.141.0** (sa demande : la lancer à volonté, garder le dernier résultat manuel ou auto) : « Lancer maintenant » (serveur `nod.mjs`, `relier.sh lancement`), `digest_deja_dit` relit la Veille IA (défaut trouvé), cron `1,4,…,28`.
- **La session du serveur s'est arrêtée deux fois au point 0** (22 h 53, puis 00 h 02 le 3/12) : JARVIS y sert la 0.138.0 (« Mettre à jour » pas fait). Rien n'a été modifié. Ses remarques du 3/12 prises en compte : 0.142.0 (`ecoute.sh` ne touche l'écoute qui marche qu'après l'essai réussi), installation sous plafond de mémoire et mesure des deux variantes, jeton de Nod chez JARVIS cité dans la question, retour arrière des routines de Nod (`7d9c1e8`). Demande à renvoyer quand il a fait « Mettre à jour » (version locale 0.142.0 attendue).
- **Fait sur le serveur le 3/12 (0.142.0)** : Jeux « ailleurs » par Nod, « Lancer maintenant » de la Veille IA (jeton de Nod chez JARVIS, accepté), 4 routines de Nod (cron en liste accepté), écoute restée en int8 (« fine » tuée par le plafond de 3 Go). Ménage accepté (QCM du 3/12, « dans la prochaine demande ») : à joindre à la prochaine demande groupée au serveur, pas d'envoi pour ça seul : `parakeet/fine/fp32` (2,4 Go de disque) et `systemctl reset-failed` de l'unité `run-p587536…`.
- **0.143.0** : « fine » abandonnée (7,5 Go pour la construire, +370 Mo en marche ; il se sert peu de l'écoute) ; `ecoute.sh` prend l'int8 par défaut. Rien à envoyer au serveur pour ça (l'int8 y tourne déjà).
- **0.144.0** : « Lancer maintenant » refusé par le vrai Nod (nom d'hôte `127.0.0.1` au lieu de `localhost`, pas la clé) ; corrigé dans `nod.mjs`, effectif après « Mettre à jour » dans JARVIS.
- **Premier « Lancer maintenant » (3/12, 0 h 11)** : la veille a tourné (7 points au Journal) mais sans cartes : la liste des outils de Nod datait d'avant la 0.140.0 (`docs/nod.md`). **0.146.0** : le texte du dernier passage s'affiche quand les cartes manquent (effectif après « Mettre à jour »). Prochaine veille automatique : 4/12, 9 h 10.
- **0.147.0** : feuille « Suivre un jeu » (sa capture du 3/12) : contact proposé par iOS, « 18 h » coupé, curseur décalé (ce dernier pas vérifié).
- **Reste ensuite** : changedetection.io + SearXNG (tâche 9), OCR des photos de papiers (tâche 10).

### Nod et Jeux (autre session, 19 h ; branche `claude/great-edison-q5rdzc`, fusionnée)

- **Nod installé et relié** (Claude, Telegram, JARVIS « Nod Web » Veilleur). **Plus de doublon** (sa demande) : Prix suivis (dim. 9 h), Sorties (jeu. 19 h), Digest (lun. 9 h 10) **en réel chez Nod**, en pause chez Hermes ; bilan du lundi d'Hermes compte « Nod Web ». Premier vrai passage : **jeudi 3/12 à 19 h** (Sorties). Jeton « Hermes Web » à retirer par lui (après jeudi conseillé). Détail : `docs/nod.md`.
- **0.138.0 dans `main`** (Jeux : « rien trouvé » par plateforme pour « ailleurs », relecture après 1 h s'il manque une plateforme ; son constat sur Phantom Blade Zero, PS5 vide) : il la prend par « Mettre à jour ».
- **Sa demande** : ne pas garder Hermes « juste pour le réveil », un seul agent résident et sécurisé. Proposé par QCM : le courrier (Veille, Réveil, Bilan) fait par JARVIS lui-même (Claude Code lancé par JARVIS, outils du courrier sans web), Nod pour le web, hermes-portail gardé comme outil à la demande (rien au repos) ; puis retrait d'Hermes.
- Bancs du soir, hors app : 3 rouges sans lien avec ces changements (écoute vocale `fiab-a6`, canvas `bout`, installeur d'Hermes au banc `portail`) ; la CI repasse tout.

### 0.145.0, espace Hermes allégé et espace Nod complet (3/12/2026, Gemini ; branche `gemini/espace-nod-hermes`)

- **Fusionné dans `main`, CI verte** (`https://github.com/RabieDerouiche/RD-Personal-Assistant/actions/runs/47012593116`, SHA `9a04ec4`) :
  - **Espace Hermes allégé** : 3 routines actives restantes (`veille-du-matin`, `bilan-hebdo`, `reveil`), les 3 routines web transférées à Nod (`digest-ia`, `prix-suivis`, `sorties-du-week-end`) sorties de la liste active et signalées par un renvoi discret vers Nod ; `routine_fin` conservé pour le brief et santé ajustée.
  - **Espace Nod (`#nod`)** : tuile dans Espaces, vue à 3 onglets (routines web, tâches, activité « Nod Web »), feuille routine (dernier résultat, lancement manuel, pause/reprise, erreur nettoyée, historique), routes `/api/nod*` derrière `authed` uniquement (aucun outil MCP), dégradation gracieuse.
  - **CI GitHub Actions 100 % verte** : Serveur et kits (1 612 + 149 + 388), App (632/632, dont `seg(145)`), Serveur navigateur (143/143), Bout en bout (143/143). Attend de lui : « Mettre à jour » dans JARVIS pour prendre la `0.145.0`.

### 0.150.0, alertes trafic PRIM T13 et RER A (3/12/2026, Gemini ; branche `gemini/trafic-prim`)

- **CI GitHub Actions 100 % verte** (`https://github.com/RabieDerouiche/RD-Personal-Assistant/actions/runs/47071489246`, SHA `bb146f9`), fusion dans `main` :
  - **Serveur (`trafic.mjs`, `server.mjs`)** : API PRIM IDFM `line_reports` v2 sur hôte unique (`prim.iledefrance-mobilites.fr`), Tram T13 et RER A, sans IA, délai 8 s, refus redirections, clé `JARVIS_PRIM_CLE_FICHIER` (`600`, non lien, jamais journalisée) ; jours « sur site » et demi-journées lus depuis `jours.mjs`, alertes push une fois par incident majeur actif matin (6 h 30–9 h 30) et soir (16 h 30–20 h 00), déduplication 7 j (`trafic.json` 600) ; routes `/api/trafic` et `/api/trafic/verifier` derrière `authed` (aucun outil MCP), ligne santé conditionnelle.
  - **App (`index.html`, bloc 0.150.0 avant `boot`)** : tuile « Trafic » dans Espaces avant `Veille IA`, vue `#trafic` avec « Vérifier maintenant », état du jour, cartes T13/RER A, historique, charte Hologramme sans texte vert.
  - **Bancs CI (0 échec)** : Serveur et kits (2 176, dont `trafic.test.mjs` 22 et `server.test.mjs` 464), App (645/645, dont `seg(86)`, `seg(90)`, `seg(91)` et `seg(150)`), Serveur navigateur (143/143), Bout en bout (143/143).
  - **Demande serveur posée dans `docs/demandes-serveur-en-attente.md`** (non envoyée : à grouper avec la demande de Claude) pour `/home/jarvis/.jarvis/prim.cle` (`600`, `jarvis:jarvis`) et `jarvis.service.d/trafic.conf`.
  - **Attend de lui** : « Mettre à jour » dans JARVIS pour la `0.150.0`, puis pose de la clé PRIM avec la demande serveur groupée.

## État au 2/12/2026, 13 h (Claude ; branche `claude/dreamy-cray-blnxpg`)

**Fin de l'essai Gemini** (sa décision du 2/12 ; il se fait rembourser Google AI Pro). Ses choix du QCM de 12 h 30 :
- **Gemini retiré du serveur**, compte `agents`, Claude (`~/rd-claude`) et les kits gardés pour une future étude (`docs/antigravity.md`, « Fin de l'essai ») ; `GEMINI.md` et `jarvis-os/agents/` restent dans le dépôt.
- **T3 Code éteint, pas désinstallé** (≈ 576 Mo de mémoire vive rendus) : le rallumer = `systemctl --user enable --now t3code.service` sous `agents`.
- **Mises à jour de sécurité et redémarrage du serveur** (en attente depuis le 24/11).
- **Bascule de l'app derrière Tailscale : code seulement** (0.132.0, sans effet tant que `JARVIS_APP_URL` n'est pas posé) ; le plan serveur reste en réserve dans `docs/demandes-serveur-en-attente.md`.
- **Rangement fait sur le serveur le 2/12 à 12 h 36** (« Serveur JARVIS 2 », avec son oui) : Gemini effacé (agy 280 Mo, connexions, copie, caches), T3 Code arrêté, quatre sauvegardes de /root effacées, cache apt et journaux (≈ 1,5 Go de disque rendus), mémoire disponible 1 677 → 2 002 Mo, 7 paquets mis à jour, routage déjà à 0, puis redémarrage programmé (noyau 7.0.0-44). Détail : `docs/demandes-serveur-en-attente.md`. **Contrôles d'après le redémarrage confiés à « Serveur JARVIS 3 »** (créée à 12 h 38 à sa demande ; la 2 les avait lancés 4 s trop tôt) : à relire dans son fil.

**Repris de Gemini et fusionné** (relu par Claude ; tests ciblés verts : `hindsight` 19, `verrou` 52, `commandes` 52, `fiab-a5` 38, `server` 451, kit `agents` 58, kit `memoire` 24 ; la CI passe le reste) :
- 0.130.0 (déjà dans `main`) : commandes triées par date de livraison puis statut, « livrée » aussitôt dans les passées.
- Sécurité du serveur (déjà dans `main`) : garde-fou des fichiers (recherche par un dossier parent, `..` dans un motif, entrée illisible), OAuth 2.1 (`resource`, comparaisons à temps constant, essais par code), lots MCP bornés à 20, en-têtes de mail sans saut de ligne, téléchargements Drive bornés en flux, lectures coupées proprement. Relu : sans régression visible (le refus des outils hors liste ne s'applique qu'aux outils que le garde-fou voit déjà).
- **0.131.0** (branche `gemini/memoire-hindsight`) : chaque souvenir porte l'assistant qui l'a retenu (`claude`, `gemini`, `assistant:<nom>`), avec `context` et date ; Réglages › Mémoire dit « Retenu par … » ; `memoire_rappeler` peut joindre le modèle mental « Profil » (`avec_profil`) ; le hook de rappel pour Claude dans T3 Code (inutile tant que T3 Code est éteint).
- **0.132.0** (branche `gemini/tailscale-app-url`, renumérotée : les deux branches portaient 0.131.0).

**2/12, après-midi (Claude) : ses nouvelles demandes, dans son ordre** :
1. **0.133.0 : plus aucun nom de bot de Grok Bot à l'écran** (fait, bancs verts, en CI) ; consigne de la discussion de JARVIS sans l'équipe de Grok.
2. **Radar** (fait, dans la 0.133.0 ; `radar.test.mjs` 186) : l'achat refait (L.N.C) était fondu dans le plan remboursé, faute d'identifiant PayPal dans ses mails ; corrigé, et son Radar se répare seul au premier tic après sa mise à jour (réparation des plans en version 2).
3. **Lecture des mails** : *fait, 0.134.0* : le guetteur (toutes les 5 minutes, un mail nouveau réveille le Radar, les commandes, les initiatives ; avant, le Radar ne lisait qu'une fois par jour) ; le Radar prévient d'un abonnement à valider, d'une résiliation, d'une hausse (une notification groupée, en journée). *Reste* : commandes et initiatives (questions quand c'est flou), et : chaque nouveau mail regardé sous tous les angles (abonnement nouveau ou résilié, achat, commande, échéance) et reflété dans JARVIS ; flou → carte « Est-ce bien X ? » dans « Pour moi » **et notification** (son choix). Aujourd'hui : commandes et initiatives toutes les 15 min, courrier 5 min, Radar à part.
4. **Page Commandes refaite** : *fait, 0.135.0* (agent, relu et fusionné par Claude ; `commandes.test.mjs` 66, 14 vus rouges ; segments de l'app 86, 93, 94, 99 à 101, 135 : 67 verts) : nom = article (marque à part, variante générique et mot coupé retirés ; sinon un libellé du mail ; sinon Claude sans outil, 12 mails par jour au plus), vendeur nettoyé, doublons fusionnés ou question « Est-ce la même commande ? » (Pour moi + notification), la carte ouvre la fiche, plus de « Détail ». *Écart* : une commande vue chez la place de marché garde le nom de la place de marché, la marque en sous-titre. *Pas vu* : sur son iPhone et ses vrais mails. Le plan d'origine (pour mémoire ; ses captures du 2/12 : `commandes.mjs`, `construire`, `deriver`, `marchandDe`, `articlesDe` ; app : Achats › Commandes, bloc 0.126.0 et 0.130.0) :
   - *Nom* = l'article principal nettoyé, jamais « Commande chez … » : espace entre une marque en capitales et le nom (« PETITE AMELIEMaison de poupée » → « Maison de poupée … », la marque en sous-titre), variante générique retirée (« Taille : Taille Unique »), pas de coupe au milieu d'un mot (« châtea… ») ; sans article lisible, l'IA (Haiku, sans outil, budget borné, comme les factures du Radar) donne l'article ou une catégorie (« Coffret de parfums »).
   - *Marchand* : « Customer Service (Parfums de Marly) » → « Parfums de Marly » (nom générique + parenthèse : la parenthèse) ; « Petite Amélie via Operator Marketplace L » → « Petite Amélie » (place de marché nommée à part si connue : La Redoute).
   - *Doublons* : la commande Petite Amélie vue deux fois (La Redoute le 30/11, « via Operator Marketplace L » le 1/12, 88,90 €). Fusion sûre si même numéro, même suivi, ou même article principal à 3 jours ; dans le doute, carte « Est-ce la même commande ? » dans « Pour moi » et notification (son choix du 2/12).
   - *Carte* : toucher la carte ouvre la fiche ; plus de bouton « Détail » ; « C'est livré » reste.
   - *Fraîcheur* : le guetteur (0.134.0) relit les commandes à chaque mail nouveau.
   - Avant de coder : `memoire_rappeler` (ses goûts d'écran), bancs `commandes.test.mjs` (contrôle d'abord, vu rouge) et segment de l'app des commandes ; mesurer la page (segment 86).
   - *Ses mots, résumés* : nom = l'article principal ou sa catégorie (jamais « Commande chez … »), doublons fusionnés (ex. Petite Amélie vue chez La Redoute et « via Operator Marketplace »), marchand propre (pas « Customer Service (…) »), la carte s'ouvre au toucher (plus de bouton « Détail »), mise à jour à chaque lecture des mails.
5. **Jeux vidéo** : *fait, 0.136.0* (agent, relu et fusionné par Claude ; `jeux.test.mjs` 63, `server` 455, segments 136 et 137 de l'app ; conception en tête de `jarvis-os/server/jeux.mjs`) : Steam et PSN par leurs API publiques, « ailleurs » par Claude en lecture seule (recherche et lecture web, sous le garde-fou des adresses), jaquettes officielles téléchargées par la garde du comparatif, veille à 18 h une fois par jour, gestes « Je l'ai acheté », « Retirer du suivi », jeux repérés dans ses achats suivis proposés au déplacement. *Pas vu* : les vraies sources depuis son serveur (la règle de sortie du 30/11 ne filtre que les utilisateurs d'Hermes : rien à ouvrir pour `jarvis`, à confirmer), la qualité des prix « ailleurs », son iPhone. Sa demande d'origine : une tuile « Jeux » à part dans Espaces (son choix) ; plateforme PS5 ou PC (ou les deux) ; jaquette officielle sans fond blanc ; deux prix au moins : PSN et ailleurs (enseignes, jeu physique) pour la PS5, Steam et ailleurs pour le PC, **sites de clés compris** (Instant Gaming, Eneba, Kinguin : son choix). **Veille des prix tous les jours vers 18 h**, sans exception (sa demande du 2/12) : pour chaque jeu suivi, où l'acheter et le meilleur prix. Gestes : « Je l'ai acheté » avec plateforme, boutique et prix proposés (tout facultatif), « Acheté » sans détail, « Retirer du suivi ».

**Attend de lui** : « Mettre à jour » dans JARVIS (0.129.0 à 0.132.0) ; rouvrir le coffre après le redémarrage (carte « Coffre ») ; retirer « Antigravity » des assistants reliés de JARVIS et supprimer le client OAuth « Gemini-Jarvis » dans Google Cloud.

**Reste, non commencé** :
- **Le modèle mental « Profil » de Hindsight : son oui**. Dès qu'il a pris la 0.136.0 : une demande à « Serveur JARVIS 3 » (`git -C /root/rd pull`, puis `bash /root/rd/jarvis-os/memoire/install.sh profil` ; contrôle : `install.sh etat` dit « présent » ; retour arrière : `install.sh profil-retirer`).
- JARVIS, sa liste du 30/11 : fluidité des changements de page (la transition en deux temps attend sa décision), proactivité sur ses autres mails (à cadrer avec lui), noms de bots hors d'Achats (Grok Bot s'arrête le 3/12), photo de l'article d'une commande (impossible tant que Gmail ne rend que le texte).
- Pas commencé depuis le 28/11 : vérifier avant chaque lancement de Claude Code qu'aucun `CLAUDE.md` ou `.claude/` étranger n'est apparu dans un dossier de travail ; trois points non prouvés de la relecture de sécurité (relais du portail, ports locaux hauts, « retenir » à la voix) ; relecture de Panier ; son avis sur l'iPad (`/maquettes/ipad/`).
- À surveiller : décembre, premier dépôt du CRA signé par Hermes ; deux contrôles de l'agenda sont sautés les deux derniers jours du mois (événement d'essai hors de la grille), pas un défaut de la page.


Sorti de `LISEZ-MOI.md` le 28/11/2026 puis le 2/12/2026, texte inchangé : ses états du 26/11 au 2/12/2026, midi (le plus récent en tête). À ne lire que pour retrouver comment une étape s'est passée ; l'état courant est dans `LISEZ-MOI.md`.

# État du 30/11/2026 au 2/12/2026, midi (sorti de `LISEZ-MOI.md` le 2/12/2026, texte inchangé)

## État au 2/12/2026, 13 h (Claude ; branche `claude/dreamy-cray-blnxpg`)

**Fin de l'essai Gemini** (sa décision du 2/12 ; il se fait rembourser Google AI Pro). Ses choix du QCM de 12 h 30 :
- **Gemini retiré du serveur**, compte `agents`, Claude (`~/rd-claude`) et les kits gardés pour une future étude (`docs/antigravity.md`, « Fin de l'essai ») ; `GEMINI.md` et `jarvis-os/agents/` restent dans le dépôt.
- **T3 Code éteint, pas désinstallé** (≈ 576 Mo de mémoire vive rendus) : le rallumer = `systemctl --user enable --now t3code.service` sous `agents`.
- **Mises à jour de sécurité et redémarrage du serveur** (en attente depuis le 24/11).
- **Bascule de l'app derrière Tailscale : code seulement** (0.132.0, sans effet tant que `JARVIS_APP_URL` n'est pas posé) ; le plan serveur reste en réserve dans `docs/demandes-serveur-en-attente.md`.
- **Rangement fait sur le serveur le 2/12 à 12 h 36** (« Serveur JARVIS 2 », avec son oui) : Gemini effacé (agy 280 Mo, connexions, copie, caches), T3 Code arrêté, quatre sauvegardes de /root effacées, cache apt et journaux (≈ 1,5 Go de disque rendus), mémoire disponible 1 677 → 2 002 Mo, 7 paquets mis à jour, routage déjà à 0, puis redémarrage programmé (noyau 7.0.0-44). Détail : `docs/demandes-serveur-en-attente.md`. **Contrôles d'après le redémarrage confiés à « Serveur JARVIS 3 »** (créée à 12 h 38 à sa demande ; la 2 les avait lancés 4 s trop tôt) : à relire dans son fil.

**Repris de Gemini et fusionné** (relu par Claude ; tests ciblés verts : `hindsight` 19, `verrou` 52, `commandes` 52, `fiab-a5` 38, `server` 451, kit `agents` 58, kit `memoire` 24 ; la CI passe le reste) :
- 0.130.0 (déjà dans `main`) : commandes triées par date de livraison puis statut, « livrée » aussitôt dans les passées.
- Sécurité du serveur (déjà dans `main`) : garde-fou des fichiers (recherche par un dossier parent, `..` dans un motif, entrée illisible), OAuth 2.1 (`resource`, comparaisons à temps constant, essais par code), lots MCP bornés à 20, en-têtes de mail sans saut de ligne, téléchargements Drive bornés en flux, lectures coupées proprement. Relu : sans régression visible (le refus des outils hors liste ne s'applique qu'aux outils que le garde-fou voit déjà).
- **0.131.0** (branche `gemini/memoire-hindsight`) : chaque souvenir porte l'assistant qui l'a retenu (`claude`, `gemini`, `assistant:<nom>`), avec `context` et date ; Réglages › Mémoire dit « Retenu par … » ; `memoire_rappeler` peut joindre le modèle mental « Profil » (`avec_profil`) ; le hook de rappel pour Claude dans T3 Code (inutile tant que T3 Code est éteint).
- **0.132.0** (branche `gemini/tailscale-app-url`, renumérotée : les deux branches portaient 0.131.0).

**2/12, après-midi (Claude) : ses nouvelles demandes, dans son ordre** :
1. **0.133.0 : plus aucun nom de bot de Grok Bot à l'écran** (fait, bancs verts, en CI) ; consigne de la discussion de JARVIS sans l'équipe de Grok.
2. **Radar** (fait, dans la 0.133.0 ; `radar.test.mjs` 186) : l'achat refait (L.N.C) était fondu dans le plan remboursé, faute d'identifiant PayPal dans ses mails ; corrigé, et son Radar se répare seul au premier tic après sa mise à jour (réparation des plans en version 2).
3. **Lecture des mails** : *fait, 0.134.0* : le guetteur (toutes les 5 minutes, un mail nouveau réveille le Radar, les commandes, les initiatives ; avant, le Radar ne lisait qu'une fois par jour) ; le Radar prévient d'un abonnement à valider, d'une résiliation, d'une hausse (une notification groupée, en journée). *Reste* : commandes et initiatives (questions quand c'est flou), et : chaque nouveau mail regardé sous tous les angles (abonnement nouveau ou résilié, achat, commande, échéance) et reflété dans JARVIS ; flou → carte « Est-ce bien X ? » dans « Pour moi » **et notification** (son choix). Aujourd'hui : commandes et initiatives toutes les 15 min, courrier 5 min, Radar à part.
4. **Page Commandes refaite** : *fait, 0.135.0* (agent, relu et fusionné par Claude ; `commandes.test.mjs` 66, 14 vus rouges ; segments de l'app 86, 93, 94, 99 à 101, 135 : 67 verts) : nom = article (marque à part, variante générique et mot coupé retirés ; sinon un libellé du mail ; sinon Claude sans outil, 12 mails par jour au plus), vendeur nettoyé, doublons fusionnés ou question « Est-ce la même commande ? » (Pour moi + notification), la carte ouvre la fiche, plus de « Détail ». *Écart* : une commande vue chez la place de marché garde le nom de la place de marché, la marque en sous-titre. *Pas vu* : sur son iPhone et ses vrais mails. Le plan d'origine (pour mémoire ; ses captures du 2/12 : `commandes.mjs`, `construire`, `deriver`, `marchandDe`, `articlesDe` ; app : Achats › Commandes, bloc 0.126.0 et 0.130.0) :
   - *Nom* = l'article principal nettoyé, jamais « Commande chez … » : espace entre une marque en capitales et le nom (« PETITE AMELIEMaison de poupée » → « Maison de poupée … », la marque en sous-titre), variante générique retirée (« Taille : Taille Unique »), pas de coupe au milieu d'un mot (« châtea… ») ; sans article lisible, l'IA (Haiku, sans outil, budget borné, comme les factures du Radar) donne l'article ou une catégorie (« Coffret de parfums »).
   - *Marchand* : « Customer Service (Parfums de Marly) » → « Parfums de Marly » (nom générique + parenthèse : la parenthèse) ; « Petite Amélie via Operator Marketplace L » → « Petite Amélie » (place de marché nommée à part si connue : La Redoute).
   - *Doublons* : la commande Petite Amélie vue deux fois (La Redoute le 30/11, « via Operator Marketplace L » le 1/12, 88,90 €). Fusion sûre si même numéro, même suivi, ou même article principal à 3 jours ; dans le doute, carte « Est-ce la même commande ? » dans « Pour moi » et notification (son choix du 2/12).
   - *Carte* : toucher la carte ouvre la fiche ; plus de bouton « Détail » ; « C'est livré » reste.
   - *Fraîcheur* : le guetteur (0.134.0) relit les commandes à chaque mail nouveau.
   - Avant de coder : `memoire_rappeler` (ses goûts d'écran), bancs `commandes.test.mjs` (contrôle d'abord, vu rouge) et segment de l'app des commandes ; mesurer la page (segment 86).
   - *Ses mots, résumés* : nom = l'article principal ou sa catégorie (jamais « Commande chez … »), doublons fusionnés (ex. Petite Amélie vue chez La Redoute et « via Operator Marketplace »), marchand propre (pas « Customer Service (…) »), la carte s'ouvre au toucher (plus de bouton « Détail »), mise à jour à chaque lecture des mails.
5. **Jeux vidéo** : *fait, 0.136.0* (agent, relu et fusionné par Claude ; `jeux.test.mjs` 63, `server` 455, segments 136 et 137 de l'app ; conception en tête de `jarvis-os/server/jeux.mjs`) : Steam et PSN par leurs API publiques, « ailleurs » par Claude en lecture seule (recherche et lecture web, sous le garde-fou des adresses), jaquettes officielles téléchargées par la garde du comparatif, veille à 18 h une fois par jour, gestes « Je l'ai acheté », « Retirer du suivi », jeux repérés dans ses achats suivis proposés au déplacement. *Pas vu* : les vraies sources depuis son serveur (la règle de sortie du 30/11 ne filtre que les utilisateurs d'Hermes : rien à ouvrir pour `jarvis`, à confirmer), la qualité des prix « ailleurs », son iPhone. Sa demande d'origine : une tuile « Jeux » à part dans Espaces (son choix) ; plateforme PS5 ou PC (ou les deux) ; jaquette officielle sans fond blanc ; deux prix au moins : PSN et ailleurs (enseignes, jeu physique) pour la PS5, Steam et ailleurs pour le PC, **sites de clés compris** (Instant Gaming, Eneba, Kinguin : son choix). **Veille des prix tous les jours vers 18 h**, sans exception (sa demande du 2/12) : pour chaque jeu suivi, où l'acheter et le meilleur prix. Gestes : « Je l'ai acheté » avec plateforme, boutique et prix proposés (tout facultatif), « Acheté » sans détail, « Retirer du suivi ».

**Attend de lui** : « Mettre à jour » dans JARVIS (0.129.0 à 0.132.0) ; rouvrir le coffre après le redémarrage (carte « Coffre ») ; retirer « Antigravity » des assistants reliés de JARVIS et supprimer le client OAuth « Gemini-Jarvis » dans Google Cloud.

**Reste, non commencé** :
- **Le modèle mental « Profil » de Hindsight : son oui**. Dès qu'il a pris la 0.136.0 : une demande à « Serveur JARVIS 3 » (`git -C /root/rd pull`, puis `bash /root/rd/jarvis-os/memoire/install.sh profil` ; contrôle : `install.sh etat` dit « présent » ; retour arrière : `install.sh profil-retirer`).
- JARVIS, sa liste du 30/11 : fluidité des changements de page (la transition en deux temps attend sa décision), proactivité sur ses autres mails (à cadrer avec lui), noms de bots hors d'Achats (Grok Bot s'arrête le 3/12), photo de l'article d'une commande (impossible tant que Gmail ne rend que le texte).
- Pas commencé depuis le 28/11 : vérifier avant chaque lancement de Claude Code qu'aucun `CLAUDE.md` ou `.claude/` étranger n'est apparu dans un dossier de travail ; trois points non prouvés de la relecture de sécurité (relais du portail, ports locaux hauts, « retenir » à la voix) ; relecture de Panier ; son avis sur l'iPad (`/maquettes/ipad/`).
- À surveiller : décembre, premier dépôt du CRA signé par Hermes ; deux contrôles de l'agenda sont sautés les deux derniers jours du mois (événement d'essai hors de la grille), pas un défaut de la page.

## État au 30/11/2026, 17 h (complété jusqu'au 2/12, midi)

**2/12/2026, fin de l'essai Gemini (Claude)** : sa décision (Gemini efficace et peu cher, mais l'expérience T3 Code, ses retours et le résultat ne le satisfont pas). **Son choix** : il demande lui-même le remboursement de Google AI Pro sur Google Play et reprend le forfait de stockage d'avant ; Gemini sur le serveur (`agents`, `~/rd-gemini`) **reste en place** et cessera de fonctionner avec la fin de l'abonnement (Gemini 4 Neon exige AI Pro payant) : ne pas le réparer, le désinstaller ni lui confier de chantier sans sa demande ; les chantiers notés ci-dessous sont en suspens.

**2/12/2026, mémoire Hindsight et quotas (Claude)** : comparé aux bonnes pratiques de Hindsight (hindsight.ai/oss : best-practices, retain, mental-models, integrations/coding-agents). Conforme : le rappel au début de chaque tâche. Écart voulu, gardé : une phrase choisie plutôt que la conversation brute (sinon le contenu des mails et des pages y entre). **Ses choix** : (1) **chantier confié à Gemini, de A à Z** : étiquette et `context` par agent dans `memoire_retenir` (aujourd'hui tout est noté « retenu par Claude »), un modèle mental « Profil » dans Hindsight ; (2) **pour Claude dans T3 Code : rappel automatique au premier message seulement** (hook), **jamais de retenue automatique** des conversations (mails lus, forfait consommé à chaque tour) ; Gemini n'a pas de hook possible (« Not available » dans la doc Hindsight) : il garde la règle de `GEMINI.md` ; (3) **quotas d'Antigravity** : T3 Code les a retirés exprès en 0.1.13 (ticket #43955 : adresses internes de Google qui pouvaient faire signaler le compte ; ACP ne donne pas de quotas) ; son choix : `/usage` dans `gemini-seance` à la demande, rien à construire. **Ce chantier mémoire est à Gemini** : Claude n'y touche pas.
**2/12/2026, chantier mémoire Hindsight — 0.131.0 (Gemini ; branche `gemini/memoire-hindsight`)** : **fait dans le dépôt** : (1) `memoire_retenir` (`server.mjs`, `hindsight.mjs`) étiquette et contextualise chaque souvenir par assistant (`claude`, `gemini` pour Antigravity/Gemini, `assistant:<nom>`), avec `timestamp` ISO garanti ; `GET /api/souvenirs` renvoie `par` et Réglages › Mémoire (`index.html`) affiche « Retenu par Gemini / Claude / <nom> le … » ; `hindsight.mjs` ajoute `modeleMental('profil')` et `memoire_rappeler` accepte `avec_profil: true` ; (2) `jarvis-os/memoire/install.sh` ajoute `profil` (modèle mental « Profil », `refresh_after_consolidation: false`, `refresh_cron: null`) et `profil-retirer` ; (3) `jarvis-os/agents/install.sh` pose le hook `UserPromptSubmit` (`memoire-rappel.py`, rappel au 1er message seulement, jamais de retenue auto) et `claude-rappel-jeton` (fichier 600, interdit en lecture aux agents). En attente : validation CI complète, fusion dans `main`, « Mettre à jour » dans JARVIS, et oui du propriétaire sur le plan serveur (modèle mental « Profil » + passage du kit `agents` + pose du jeton).

**1/12/2026, Antigravity (Claude ; branche `claude/exciting-edison-t2cb2l`)** : sa décision : **Gemini (Antigravity, CLI `agy`, Gemini 4 Neon) coexiste avec Claude**, mêmes tâches, mêmes droits, mêmes objectifs ; il confie des choses à chacun, juge lui-même, choisira plus tard qui reste. Un seul agent Gemini sur le serveur (utilisateur `gemini`, sudo, Gmail, Drive, JARVIS), piloté de l'iPhone. **Fait** : le kit `jarvis-os/agents/` (banc `agents` (ex-`antigravity`), 25 vérifications), `GEMINI.md`, `docs/passation-gemini.md`, `docs/antigravity.md`, le lien `.agents/skills`. **Installé sur le serveur le 1/12 à 13 h 22, sans erreur** (agy 1.5.21 ; `docs/demandes-serveur-en-attente.md`). **Attend de lui** : la clé publique de `gemini` en clé de déploiement du dépôt, écriture (je n'ai pas pu : l'API des clés m'est refusée), `gemini-seance` (connexion Google), le client OAuth (en cours le 1/12 à 13 h 38 : projet neuf « personal-mode-app », client « Gemini-Jarvis »), `gemini-google`, les accords `/mcp`. **Premier rapport de Gemini reçu le 1/12 après-midi** (`docs/antigravity.md`, « Premier rapport de Gemini ») : rendu depuis un agent distant de Google, pas depuis le serveur ; sa relecture contient des constats de sécurité, dont un prouvé par Claude (détail hors dépôt) ; **son choix (1/12, après-midi) : c'est Gemini qui corrige, à 100 % ; Claude ne corrige pas ces constats et relit plus tard, s'il le demande.** Il reprend avec Gemini depuis le début, cette fois dans la séance du serveur (le même premier message). Restent à lui : le réglage de l'agent distant et où passer les bancs. **1/12, 15 h 30 : le service permanent d'Antigravity tourne sur le serveur** (lancé par lui ; `docs/antigravity.md`, « Service permanent ») : une discussion ouverte depuis la page, machine `serveur-jarvis`, est bien sur le serveur avec les six connecteurs. Une commande y attend bien son oui (sa réponse). **Intégré au kit** (`gemini-service`, banc `agents` (ex-`antigravity`) à 32 vérifications) ; le serveur a encore le kit d'avant (service lancé à la main) : `installer` à repasser à l'occasion d'une prochaine demande au serveur. **C'est maintenant sa façon d'ouvrir une discussion avec Gemini** : la page, machine `serveur-jarvis`. **1/12, fin d'après-midi : T3 Code** (`docs/antigravity.md`, « T3 Code ») : il veut une vraie app iPhone avec la voix ; ses choix : installation complète, chemin par le Meshnet de NordVPN (il garde NordVPN). **Rien d'installé.** Meshnet est allumé sur son iPhone, VPN toujours connecté (sa réponse). **Kit de T3 Code écrit** (`jarvis-os/t3code/`, banc `t3code`, 29 vérifications). **1/12, 23 h 11 : en place** : T3 Code en « full-access » ; agents sans root (18 lectures en sudo, journaux par `adm`) ; fenêtre d'admin `sudo agents-root <minutes>` ; Gemini a ses six connecteurs dans T3 Code (étape 1 faite) ; son étape 2 (sécurité, branche `gemini/securite-serveur`) va commencer dans une nouvelle discussion. **1/12, 23 h 50 → 2/12, 8 h 30 (Gemini) : étape 2 fusionnée dans `main`** (branche `gemini/securite-serveur`, alignement OAuth 2.1 inclus ; détails hors dépôt ; contrôles vus rouges puis verts ; bancs serveur verts : `fiab-a5` 38, `fiab-a4` 32, `fiab-a2` 34, `fiab-a1` 35, `radar` 179, `jours` 149, `server` 451 ; attend son « Mettre à jour » dans JARVIS). **2/12, 9 h 30 (Gemini) : CI GitHub Actions des bancs fusionnée dans `main`** (branche `gemini/ci-bancs`, `.github/workflows/bancs.yml` : quatre tâches en parallèle — `Serveur et kits` 1 956 vérifications vert, `Serveur navigateur` 142 vert, `Bout en bout` vert, `App` 568 passées et 2 échecs existants sur `main` relevés en annotations ; seul `portail.test.sh` reste hors CI car il refuse une machine avec systemd). **2/12, 9 h 45 (Gemini) : « Grok repart deux fois » et débordement `.ux-rv` fusionnés dans `main`** (branche `gemini/grok-repart-deux-fois` ; vus rouges sur `main` au run `46839144961`, puis 4/4 tâches CI vertes au run `46841962907`, dont `App` 570/570 ; attend son « Mettre à jour » dans JARVIS). **2/12, 10 h 35 (Gemini) : `0.130.0` fusionnée dans `main`** (branche `gemini/commandes-tri-0130` : tri des commandes par date de livraison en premier puis statut, bascule immédiate « livrée » dans « Commandes passées », fin des push de délai de retour, règle d'incrément de `VERSION` ajoutée à `GEMINI.md` ; `commandes.test.mjs` vu rouge puis 52/52 vert, 4/4 tâches CI vertes au run `46850113768` dont `App` 570/570 ; attend son « Mettre à jour » dans JARVIS ; étape 2 Tailscale en attente de son accord sur le plan serveur). **1/12 au soir, premier bilan de Gemini (Neon) dans T3 Code** : il a trouvé que T3 Code lance `agy` avec son propre dossier (`--gemini-dir …/.t3/userdata/providers/antigravity/…`), donc **sans ses six connecteurs** ; état du serveur mesuré (11 mises à jour de sécurité, redémarrage en attente depuis le 24/11, échange à 85 %) ; relecture de l'app et du serveur (détail de sécurité hors dépôt). Relu par Claude : il a sous-estimé la recherche par un dossier parent dans `guard.mjs` ; RADAR et JOURS interdisent déjà eux-mêmes les outils de fichiers. **Son choix** : Gemini fait ses connecteurs puis la sécurité, dans la même discussion ; la fusion de sa branche de sécurité : décision plus tard. **Ce chantier est à Gemini** : Claude n'y touche pas. **Rangement du 1/12 au soir (sa demande ; `docs/antigravity.md`, « Organisation ») : compte `gemini` → `agents`, une copie par agent (`~/rd-claude`, `~/rd-gemini`), page d'Antigravity arrêtée, sudo de Claude sous accord ; **fait le 1/12 à 18 h 36** ; reste à lui : ajouter les deux projets dans T3 Code, peut-être refaire la liaison et la connexion de Claude. **T3 Code joignable par Tailscale depuis le 1/12 à 17 h 48 (NordVPN retiré du serveur ; serveur 100.84.172.1, iPhone 100.118.70.11 ; reste à lui : Claude sous `gemini`, `t3-relier`, l'app). Avant : Meshnet installé, mais le tunnel iPhone-serveur ne se montait pas (trois essais le 1/12, `docs/antigravity.md`) ; nordvpnd remet `ip_forward` à 1 à chaque démarrage de Meshnet. Phases 1 et 2 faites et conformes le 1/12 (16 h 26 ; serveur 100.90.145.217, iPhone 100.90.57.140 ; NordVPN a allumé `ip_forward`, à remettre à 0). T3 Code installé et conforme le 1/12 à 16 h 32 (politique chargée, écoute Meshnet seulement) ; échange du serveur plein, T3 Code ≈ 576 Mo : la mémoire du serveur est la limite ; son choix : **rien pour l'instant**, il juge d'abord T3 Code (pistes gardées : couper le service permanent d'Antigravity, 158 Mo ; passer à l'offre OVH de 8 Go)** ; reste à lui : `claude auth login` sous `gemini`, l'app, `t3-relier` (`docs/demandes-serveur-en-attente.md`) ; entre les deux, il se connecte lui-même à NordVPN par jeton. Ensuite seulement : une demande pour `install.sh installer <adresse Meshnet> <interface>`, puis lui : `claude auth login` sous `gemini`, `t3-relier`, l'app T3 Code. Reste à voir sur le serveur : `/mcp`, `etat`, un appel par connecteur, la mémoire prise par `agy` en marche. **Règle de partage** : chaque entrée de cet « État » est signée (Claude) ou (Gemini) ; on ne reprend pas le chantier de l'autre sans sa demande ; un seul modifie le serveur à la fois.

**Chantier du 30/11 après-midi (ses six captures ; branche `claude/notes-achats-redesign-wg3kjh`)** : **0.119.0** (détail : `docs/jarvis-os.md`, 0.119.0 ; `docs/journal-jarvis.md`, 30/11).
- *Fait, dans la 0.119.0* : la note de télétravail expliquée (carte et feuille), la carte du CRA de la semaine aux couleurs du thème, la page d'un achat suivi refaite (plus de Kairos, plus de « Trouver une idée »), le Radar (nom de marchand à points, deux achats identiques, remboursement, réparation une fois), la non-régression par classe de défaut (segments 90 et 91, `docs/jarvis-os-reprise.md`, « Les bancs »).
- *Attend* : qu'il prenne la 0.119.0 par « Mettre à jour » (le Radar se répare seul dans la minute) ; **la demande au serveur pour le kit du portail** (`docs/demandes-serveur-en-attente.md`) : sans elle, la feuille de la note montre les pièces et la chronologie mais pas les lignes chiffrées du calcul.
- **0.120.0 (30/11 au soir, même branche)** : fait : le suivi des commandes lu dans ses mails et la proposition de fermer un suivi (serveur `commandes.mjs` + Achats › Commandes + Pour moi), la pause des routines jusqu'à la remise à zéro, les catégories du Radar, les indicateurs sur les espaces, ses retours de 16 h (calcul posé, centrage, ordre de Travail, textes entiers), les personnages de bots remplacés par un médaillon (fluidité). Détail : `docs/jarvis-os.md` et `docs/journal-jarvis.md`, 0.120.0.
- **La demande au serveur (kit du portail) est faite** (compte rendu du 30/11 à 16 h 31, `docs/demandes-serveur-en-attente.md`) : la note de novembre porte son détail (calcul, pièces) ; clone de root en `e3742b5`.
- **0.121.0 (30/11, nuit, même branche)** : fait : la proactivité sur ses autres mails (les quatre cas de son QCM : `initiatives.mjs` + « JARVIS a remarqué » dans « Pour moi » ; le délai qui expire sur ses commandes) et le second cerveau joint à la discussion de JARVIS (**JARVIS seulement, pas Hermes** : son choix ; la note reste telle quelle). Détail : `docs/jarvis-os.md` et `docs/journal-jarvis.md`, 0.121.0. Les points 2, 0 et 5 ci-dessous sont donc **faits** ; restent 1, 3 et 4.
- **Mémoire : le coffre remis en question (30/11/2026)**. Ses mots. Constat partagé : formation à la main, recherche par mots, aucune consolidation. Ses réponses au QCM : (a) **« Compare puis propose »** : comparaison sourcée rendue dans la conversation le 30/11 (résumé ci-dessous) ; (b) **règle d'or en deux étages** : les faits du quotidien se mémorisent seuls, avec un récapitulatif où il corrige ou efface ; ses goûts et ses décisions durables restent dans le coffre, sous son oui (les notes « Le second cerveau et sa règle d'or » et du coffre, et le paragraphe de `CLAUDE.md`, sont à mettre à jour quand une mémoire automatique existera vraiment, avec son oui) ; (c) le changement de page en deux temps : **« Attends mon avis iPhone »** : ne rien coder avant son retour ; (d) 0.123.0 fusionnée (n° 290).
  - **Suite du 30/11 : il choisit « Essai de Hindsight »** et demande : « tu ne vas pas te le rajouter à toi-même, Claude ? ». Réponse donnée : une seule mémoire sur son serveur, trois portes (mes sessions par le connecteur JARVIS, la discussion de JARVIS en direct, Hermes par son module `local_external`), en commençant par moi et la discussion. **Mesuré dans le bac à sable de la session, avant de déranger son serveur** (Hindsight 1.3.0, paquet `hindsight-api-slim[local-onnx,embedded-db]`, sans Docker, base PostgreSQL incluse, embeddings `intfloat/multilingual-e5-small` en ONNX, `HINDSIGHT_API_LLM_PROVIDER=none`) : (1) **ça marche sans aucun appel à une IA** : 10 notes retenues en 0,6 s, un rappel en moins de 0,2 s, et la recherche par le sens tient en français (« refais toute l'interface » retrouve « pas de refonte complète », « relevés de compte » retrouve « rien de bancaire ») ; pas de seuil par défaut (une question sans rapport rend quand même des notes : régler `min_scores`) ; (2) **mémoire vive au repos : 1,33 Go** (serveur 1,25 Go + base 0,06 à 0,09 Go) ; 1,2 Go au mieux (reclassement coupé, allocation bridée, sans MCP ni tâches de fond). Or `docs/hermes.md` (relevé du 23/11) donne environ 1,5 Go disponibles au repos et 1,25 Go pendant une réponse d'Hermes sur son serveur de 3,8 Go : **Hindsight ne tient pas sur le serveur actuel sans marge nouvelle**. À savoir pour une installation : le paquet complet (`hindsight-all`, `hindsight-api`) embarque PyTorch avec CUDA (3,2 Go sur disque, 1,5 à 2 Go de mémoire vive) : ne prendre que la version allégée ; le serveur écoute sur toutes les interfaces par défaut (`--host 127.0.0.1` obligatoire) et sans clé (extension `ApiKeyTenantExtension` + `HINDSIGHT_API_TENANT_API_KEY`) ; il ne démarre pas sous root (base incluse) ; les modèles viennent de Hugging Face au premier démarrage (hôte à ouvrir) ; le fournisseur `claude-code` (abonnement) est déconseillé par sa propre documentation pour un serveur, et la consolidation appelle l'IA toute seule (`HINDSIGHT_API_ENABLE_AUTO_CONSOLIDATION=false` pour la couper) ; côté Hermes, `retain_cron` est faux par défaut (ses routines ne nourrissent pas la mémoire) et la table `chats` règle la mémoire conversation par conversation. **Attend son choix : vérifier la marge réelle du serveur, grossir le serveur, se replier sur Holographic, ou arrêter.**
  - **Relevé du serveur (30/11, 22 h 18, session « Serveur JARVIS 2 », lecture seule ; JARVIS y est encore en 0.119.0)** : 3 814 Mo, **1 587 Mo disponibles**, 316 Mo d'échange utilisés, aucun arrêt faute de mémoire en 7 jours. Par service : jarvis 1 260 Mo (plafond 1 536), dont **l'écoute vocale Parakeet 1 015 Mo, résidente, chargée au démarrage, sans mode « à la demande »** ; hermes-gateway 644 Mo (plafond 1 000) ; la session d'administration 996 Mo, pic 2 727 ; panier 48, caddy 58. Disque : 22 Go libres sur 38. `python3-venv` manque. La règle de sortie ne filtre que les deux utilisateurs d'Hermes. **Verdict : un service résident de 1,3 Go ne tient pas tel quel** (il resterait 290 Mo au repos, moins que zéro pendant une réponse d'Hermes).
  - **1/12, 12 h 15 : état.** Dans main : 0.126.0 (commandes), 0.128.0 (mémoire unique), le lanceur des bancs en une seule file (n° 296 : 2 764 vérifications en 20 min 57 s), les docs (n° 297). Il a pris la 0.128.0 ; sur son serveur la migration est faite, les anciens fichiers effacés, quatre services coupés (`docs/memoire.md`). La mémoire répond dans mes sessions (`memoire_rappeler`, `memoire_retenir`). **0.129.0** (bruit écarté, code mort de la migration et de l'ancienne liste retiré) : sur la branche, à fusionner après le passage des bancs (autorisé : « Fusionne sans redemander »). **L'agent du banc de bout en bout a été coupé par la limite du forfait (levée à 11 h 50)** sans rien commiter : chantier laissé (règle : pas de relance pour un reste) ; son ancien essai, sur une base périmée, reste dans `docs/en-cours/nuit-1-12/bout-en-bout-NON-VERIFIE.patch` : à reprendre un jour par la session principale, bloc par bloc, si le temps du passage complet (21 minutes, borné par ce banc) redevient un sujet. **Attend son avis** : l'écran des commandes sur ses vraies commandes. **Reste, non prioritaire** : découper ses 47 notes en faits courts dans la mémoire (`docs/memoire.md`).
  - **1/12, 10 h 15 : la 0.128.0 est fusionnée (n° 295)** : mémoire unique, second cerveau et ancienne liste retirés, carte « Mémoire », lenteur visible dans la santé, textes verts à la charte, bancs fiables aux dates. Passage complet : 2 619 + 143 verts. **Attend son geste** : « Mettre à jour le serveur » (la migration relit ses 47 notes par l'IA, 5 à 10 minutes) ; puis remesurer le rappel sur son serveur (aujourd'hui 3,1 à 3,6 s ; plafond de candidats écarté : il perd la bonne note ; `docs/memoire.md`) et, si les souvenirs courts sont mieux trouvés, réessayer un plafond. **En cours** : le lanceur des bancs en une seule file (`docs/en-cours/nuit-1-12/lanceur.patch` appliqué dans l'arbre de travail, passage `--tout` de mesure lancé ; référence de l'ancien lanceur : 2 619 vérifications en 18 min 42 s, plus le banc de bout en bout à part, 143 en 12 minutes environ ; retirer `essais/bancs-avant.mjs` avant de commiter). **Reste** : `bout-en-bout-NON-VERIFIE.patch` (machine calme, sans les blocs de la mémoire, qui ont changé) ; demande au serveur, avec son oui : effacer `cerveau/`, `memoire.json`, `discussions.json`, `/etc/memoire/env.avant-rappel`, couper les quatre services du système inutiles.
  - **1/12, 9 h : état.** Fusionné : n° 294 (0.126.0 commandes, 0.127.0). Son choix pour la suite du chantier mémoire et bancs. Sur la branche, PAS encore fusionnable tant que l'app n'a pas suivi : **0.128.0 serveur** (tout passe dans la mémoire : `docs/jarvis-os.md`, 0.128.0), le reclassement borné et la lenteur visible dans la santé, les textes verts à la charte, les bancs fiables aux dates (`BANC_HORLOGE`). **Défaut trouvé : la mémoire ne rendait rien depuis son installation** (rappel de 8 s, abandon à 4 s) : `docs/memoire.md`, « Le défaut du 1/12 » ; réparation = deux réglages de Hindsight, demandés au serveur (attendre son compte rendu : `list_events` après `5d9f55c4-52d5-4599-ab1b-8cf6b3b24d7e`), puis vérifier par `memoire_rappeler` (« Grok Bot s'arrête » doit revenir). **En cours** : un agent retire le second cerveau et l'ancienne carte de l'app (copie `.claude/worktrees/agent-a611bd6e8b8f3ed0a`, sans pousser) ; à son retour : fusionner sa branche dans celle-ci, `node essais/bancs.mjs --tout` + banc de bout en bout, PUIS demande de fusion et fusion (autorisée). **Reste ensuite** : `docs/en-cours/nuit-1-12/lanceur.patch` (lanceur des bancs en une seule file : à appliquer et mesurer avant/après, retirer `essais/bancs-avant.mjs`), `bout-en-bout-NON-VERIFIE.patch` (machine calme) ; une demande au serveur pour effacer `cerveau/`, `memoire.json`, `discussions.json` et `/etc/memoire/env.avant-rappel` (son oui) ; les quatre services du système inutiles (15 Mo).
  - **1/12, 7 h 20 : bilan de la nuit, à lire avant de reprendre.** Le conteneur a redémarré deux fois et la session est restée arrêtée de 2 h 15 à 7 h 14 : presque rien n'a abouti. Quatre agents sur 4 cœurs ont monté la charge de la machine à 35-80 : sous cette charge ni l'ancien ni le nouveau banc de bout en bout ne passent ; **leçon : deux agents à bancs au plus à la fois sur cette machine**. Ce qui existe, sauvé en correctifs dans `docs/en-cours/nuit-1-12/` (base `92a17c3`, à appliquer par `git apply`, RIEN n'est vérifié) : `verts.patch` (les cinq textes verts à la charte : presque fini, à vérifier au segment 91), `instables-dates.patch` (contrôle « accès retiré », dates : en cours), `lanceur.patch` (une seule file pour tous les bancs : un commit, non mesuré), `bout-en-bout-NON-VERIFIE.patch` (attentes sur l'état dans `banc-serveur.mjs` : jamais passé vert, deux défauts connus dans le rapport de l'agent ; à reprendre machine calme, sans toucher aux blocs de la mémoire). **Sa décision de la nuit = tout passe dans Hindsight** : retirer l'espace « Second cerveau » de l'app, les outils `cerveau_*`, la règle du oui par lot, la copie de nuit du coffre, et la liste « Ce que JARVIS retient » (ses lignes versées dans Hindsight d'abord). PAS COMMENCÉ. Plan arrêté : (1) serveur : migration une fois (lignes de l'ancienne liste en `retenu:<id>`, dernier versement des notes du coffre avec l'IA), copie chiffrée de nuit de la mémoire Hindsight À LA PLACE de celle du coffre (sinon plus aucune sauvegarde), `jarvis_memoire` garde son nom pour Hermes mais lit les souvenirs « retenu », rappel par le sens aussi pour les missions et Siri, routes `/api/souvenirs` (GET avec `profil` et `source` note|retenu|claude|discussion, POST pour retenir, `/profil`), fin de `/api/memoire*`, `/api/cerveau*`, de la relecture du dimanche et du journal des discussions ; `cerveau.mjs`, `cerveau-copie.mjs` et `cerveau-cli.mjs` restent comme outils de restauration des anciennes copies ; (2) app : une seule carte « Mémoire » dans Réglages (retenir, Profil, trois groupes, Effacer), plus de tuile ni de toile ; (3) `CLAUDE.md` : le paragraphe du second cerveau remplacé par l'usage de `memoire_rappeler` / `memoire_retenir` ; (4) les fichiers de son serveur (`cerveau/`, `memoire.json`, `discussions.json`) ne sont PAS effacés par le code : une demande au serveur, avec son oui. Rien de lourd avant la fin de la Veille (7 h 40) ; réveil programmé à 8 h 05.
  - **Nuit du 1/12 (il dort ; sa demande)** : quatre agents, chacun dans sa copie de travail (`.claude/worktrees/`, ignorée par git), sans pousser : (A) le lanceur `essais/bancs.mjs` plus parallèle, le banc de bout en bout dedans ; (B) `banc-serveur.mjs` sans attentes fixes ; (C) les deux contrôles instables connus et la fragilité aux dates (trois échecs fermes du banc de l'app le 1er du mois vers 2 h : 0.96 « En pause depuis hier », 0.93 « Déjà dépensé », segment 72) ; (D) les cinq derniers textes verts à la charte. Moi : **0.127.0 « Reverser mes notes »** (fait, poussé). **À faire au retour de chacun** : relire son rapport, intégrer ses commits sur cette branche (cherry-pick, conflits possibles dans `banc-serveur.mjs` entre B et mon contrôle 0.127), passer `node essais/bancs.mjs --tout` et le banc de bout en bout, mesurer la durée avant/après, pousser, ouvrir UNE demande de fusion (0.126.0, 0.127.0, bancs, verts). **Rien n'est fusionné ni envoyé au serveur sans son oui** ; rien de lourd après 6 h 40 (Veille à 7 h 40). Réveils programmés : 5 h et 8 h 05.
  - **1/12, 3 h : 0.125.0 fusionnée (n° 293) et prise par lui ; l'IA de la mémoire est active sur son serveur (Sonnet, effort moyen)** ; inventaire de la mémoire du serveur rendu (rien de gros à reprendre) : `docs/memoire.md`, `docs/demandes-serveur-en-attente.md`. **0.126.0 (même branche, pas encore fusionnée) : l'écran des commandes refait** d'après ses retours du 1/12 (vendeur et non livreur, produit principal, vrais statuts, fiche complète, repas livrés écartés) : `docs/jarvis-os.md` et `docs/journal-jarvis.md`, 0.126.0. Attend : son oui pour la fusion ; ses décisions sur l'avertissement de Hindsight, le reversement des 47 notes avec l'IA, les quatre services du système à couper.
  - **1/12, 1 h (nuit du 30/11) : les portes de la mémoire sont codées (0.125.0, sur la branche, pas encore fusionnée)** : `hindsight.mjs`, la discussion de JARVIS, le coffre versé dans la mémoire, « retenir seul » éteint d'origine, la carte « Mémoire automatique (essai) » des Réglages, deux outils pour mes sessions (`memoire_rappeler`, `memoire_retenir`). Détail : `docs/jarvis-os.md`, 0.125.0 ; ce qui reste : `docs/memoire.md`. Ses choix de minuit : **Sonnet** (le kit de la branche fixe Sonnet, effort moyen), « c'est bon pour le passage à la demande » (réglage fait, 5 min). **Sur son serveur** : mémoire installée sans IA à 0 h 50, contrôle conforme, mais serrée (1 650 à 1 700 Mo, 1 431 Mo disponibles ensuite : `docs/demandes-serveur-en-attente.md`). **À faire ensuite** : fusion (son oui par QCM), sa mise à jour, sa connexion Claude sous `memoire`, `install.sh ia`.
  - **30/11 à minuit : kit de la mémoire fusionné (n° 292, `docs/memoire.md`), demande d'installation envoyée et REFUSÉE par le pré-requis** (1 604 Mo disponibles pour 2 200 : l'écoute n'était pas encore « À la demande ») : à renvoyer telle quelle quand il l'a réglée (`docs/demandes-serveur-en-attente.md`). Ses choix : IA **par l'abonnement** ; modèle : comparatif Haiku contre Sonnet rendu (`docs/memoire.md`), **son choix attendu**. Reste ensuite : les portes dans JARVIS (0.125.0), sa connexion Claude sous `memoire`, `install.sh ia`.
  - **Correction du 30/11 à 23 h 45 (essai de plus, qui annule une partie de la ligne ci-dessous)** : le fournisseur de reclassement `onnx` (`HINDSIGHT_API_RERANKER_PROVIDER=onnx`, inclus dans `[local-onnx]`) charge **le vrai modèle de Hindsight, `hindsight-ai/hs-rerank-1`, sans PyTorch**. En français il sépare nettement : notes pertinentes 0,23 à 0,47, hors sujet 0,013 au plus (« Quelle heure est-il ? » : 0,006) ; un seuil vers 0,1 suffit sur l'essai (6 questions : petit échantillon). Coût : **1 576 Mo** pour le serveur après usage (contre 1 187 sans reclassement), soit environ 1,63 Go avec la base. J'avais écrit que le vrai reclassement demandait le paquet complet et 1,5 à 2 Go de plus : c'était faux. L'extraction par IA ne coûte pas de mémoire vive (appels sortants, fournisseur `anthropic`, crédits d'API de son abonnement Max à vérifier par lui). **Donc la version avec IA tient sur le serveur actuel à 1,6 Go, à condition que l'écoute soit à la demande** (2,6 Go disponibles sans elle ; presque rien quand il parle : échange). Sa question du soir (« la version avec IA n'est pas faisable sur notre serveur ? ») : si. Ses autres pistes du soir : un remboursement total d'OVH pour migrer chez Hostinger (je ne peux pas le négocier ; s'il a commandé le 16/11, un éventuel délai de rétractation de 14 jours finirait le 30/11 : dit, à vérifier par lui), ou garder l'OVH et prendre en plus un KVM 1 Hostinger pour la mémoire (possible, mais un second OVH VPS-1 serait moins cher et à deux cœurs). **Attend son choix.** Erreur de date corrigée le même soir : les lignes de ce jour portaient « 1/12 » au lieu de « 30/11 ».
  - **0.124.0 fusionnée (n° 291). Son choix suivant : « Hindsight sur le serveur actuel ».** Avant d'écrire le kit, essai poussé dans le bac à sable, dans la configuration qui tient sur son serveur (Python 3.14 comme chez lui : l'installation passe ; `hindsight-api-slim[local-onnx,embedded-db]` 1.3.0, sans IA, embeddings `multilingual-e5-small`) : 1 181 à 1 234 Mo au repos ; la clé d'accès protège bien (401 sans elle ; `HINDSIGHT_API_TENANT_EXTENSION` + `HINDSIGHT_API_TENANT_API_KEY`) ; routes : `POST …/banks/{b}/memories` (retenir, `items[]`, `async:false`), `POST …/memories/recall`, `GET …/memories/list`, `DELETE …/documents/{id}`, `GET /health`. **Ce que l'essai a montré, et qui change la décision** : (1) sans IA, pas d'extraction de faits, pas de consolidation, pas de « reflect » : il ne reste qu'une recherche par le sens sur des morceaux de texte ; (2) **aucun seuil de pertinence fiable en français** : sans reclassement le score final ne dépend que du rang (1,1 ; 0,935 ; 0,77) et la similarité reste entre 0,79 et 0,84 que la question ait un rapport ou non (« Quelle heure est-il ? » ramène trois notes) ; le reclassement léger par défaut (`ms-marco-MiniLM-L-12-v2`, anglais) note 0,0 des réponses justes en français ; le reclassement multilingue léger (`ms-marco-MultiBERT-L-12`, +150 Mo) classe faux avec assurance (« vacances » → la note sur le forfait à 0,996, la bonne note sortie des trois premières). Donc, sur le serveur actuel, Hindsight ne serait pas le produit qu'il a en tête : il joindrait trois notes à chaque question, pertinentes ou non. **Le vrai montage** demande l'IA pour l'extraction (les 100 $ de crédits d'API par mois inclus dans son abonnement Max, `docs/hermes-deroule.md` : fournisseur `anthropic`, Haiku ; pas le forfait partagé) et le vrai reclassement du paquet complet (PyTorch, 1,5 à 2 Go), donc plus de mémoire vive (VPS-2). **Question reposée en QCM le 30/11, rien n'est installé.** Outils d'essai restés dans le bac à sable de la session (perdus avec elle) : rien dans le dépôt.
  - **Son choix** → 0.124.0 (l'écoute chargée à la demande, éteinte par défaut : `docs/jarvis-os.md`, 0.124.0). Mesure sur son serveur : 6 s pour recharger Parakeet (7 à 8 à froid). **Limite dite** : quand l'écoute est chargée, le serveur est aussi serré qu'avant ; Hindsight (1,3 Go) n'y tiendrait que hors des moments où il parle. **Reste sur son serveur, à supprimer sur son oui** : `/root/mesure/charge.py` (script de mesure, root, 700), en plus de `/root/essai-14.out`.
  - **Sa demande du 30/11 au soir : étudier un second serveur (pour Hermes ou autre chose) ou un passage à l'offre au-dessus avec migration complète.** Première étude rendue dans la conversation. À savoir : son serveur est un **OVH VPS-1** (pas Hostinger ; « VPS-1 / VPS-2 » sont des noms d'offres OVH ; chez Hostinger : KVM 1, un seul cœur, et KVM 2). Pistes, de la moins chère en travail à la plus chère : (1) monter l'OVH actuel en VPS-2 (4 cœurs, 8 Go, 75 Go, sauvegarde quotidienne ; 8,65 € TTC par mois sur 12 mois d'après le relevé de `docs/hermes-deroule.md`, soit environ 4 € de plus) : sur place si OVH le propose pour son compte (**pas confirmé** : documentation officielle trouvée pour les comptes américains seulement, un guide tiers dit que l'adresse et les données sont gardées) ; (2) ne charger l'écoute vocale qu'à la demande (1 Go rendu, 0 €, au prix d'une première phrase plus lente : à mesurer) ; (3) un second petit serveur pour la mémoire seule, relié à JARVIS par un lien chiffré ; (4) déplacer Hermes : **déconseillé**, Hermes et JARVIS sont liés par des fichiers de la même machine (ordres, garde du forfait, relance, résumé des routines, coffre des identifiants, retours du portail : `docs/hermes.md`), il faudrait tout refaire en services réseau et relire la sécurité ; (5) tout migrer chez Hostinger (KVM 2 : 2 cœurs, 8 Go, 100 Go ; environ 9,35 à 9,59 € TTC par mois payés 24 mois d'avance, puis environ 17,99 € TTC, d'après des comparatifs tiers de novembre 2026) : l'adresse change, donc Face ID et les clés d'accès à refaire, les pages déclarées à Google à mettre à jour d'abord, l'app à relier, Claude à reconnecter, tous les kits à réinstaller. **Attend son choix.**
  - *Résumé de la comparaison* (sources : documentation d'Hermes Agent sur les « memory providers », documentation de Hindsight, comparatifs de glukhov.org et de Vectorize ; pas de fil Reddit trouvé, beaucoup de sources sont des vendeurs) : Hermes a déjà une mémoire intégrée (`MEMORY.md` 2 200 signes, `USER.md` 1 375 signes, recherche dans toutes les sessions ; `memory.write_approval` met les écritures en attente d'un oui) et sait brancher UNE mémoire externe à la fois. Face à ses contraintes (serveur de 3,8 Go dont environ 1,2 libre, pas de clé d'API, pare-feu de sortie, rien hors du serveur) : **Hindsight** en local (base incluse, extraction par IA, fournisseur `claude-code` qui passe par l'abonnement, « pour un usage personnel » d'après sa doc ; mémoire vive nécessaire inconnue : à mesurer) est le meilleur candidat ; **Holographic** (SQLite local, aucun appel à une IA, aucun service) est le repli sans risque ; Honcho (IA + embeddings + PostgreSQL + Redis) est trop lourd en local ; Mem0 en local demande une clé OpenAI ou Ollama ; Supermemory, RetainDB, Memori sont des services hébergés. À garder en tête : la relecture de sécurité du 28/11 (une mémoire commune aux routines se laisse empoisonner par un mail ou une page) : une mémoire automatique ne retient que SES conversations, jamais une routine qui lit le courrier ou le web. **Attend son choix.**
- **0.123.0 (30/11, même branche ; 0.122.0 fusionnée, n° 289)** : le globe se fige pendant un changement de page (son choix), `?gel=0` pour comparer. **Mesuré : aucun gain sur le trou du changement de page.** Son autre choix (« Oui, maintenant » pour le changement de page lui-même) : mesuré et décomposé (`docs/journal-jarvis.md`, 30/11) ; la seule piste sérieuse est la transition en deux temps, qui touche un comportement de fond (`renderView` synchrone) : **question posée en QCM, attend sa réponse avant tout code**.
- **0.122.0 (30/11, nuit, même branche ; son QCM après la 0.121.0** : contrôles instables réglés (`docs/jarvis-os-reprise.md`), bord ambre des cartes « Attend ton oui », fluidité (plus d'ombre animée en boucle, animations hors écran en pause, toile allégée : `docs/journal-jarvis.md`, 0.122.0). **Pas gagné** : le temps d'un changement de page lui-même ; **à sa décision** : le globe de la barre (le figer pendant un changement de page ou le ralentir se verrait peut-être).
- *Reste, dit par lui le 30/11 et pas fini* :
  1. **Fluidité** : les trous de 120 à 280 ms à chaque changement de page (rendu : styles, flous, copie de l'ancienne page ; globe de la barre). Mesurer avec `banc/fluide.cjs` et `banc/profil.cjs` ; « sans compromis » : rien de visible ne doit changer.
  2. **Proactivité, plus loin** (« ça manque encore de prise d'initiative ») : fait pour les commandes et le suivi de prix ; à étendre aux autres mails (une échéance qu'un mail déplace, une réponse attendue qui arrive) : à cadrer avec lui.
  3. **Les noms de bots qui restent** hors d'Achats (plafonds du segment 90) et les quatre textes verts connus (segment 91).
  4. **Photo de l'article** d'une commande : impossible tant que la lecture de Gmail ne rend que le texte (`google.mjs`).
  0. **La 0.120.0 est dans main (fusion n° 287, 30/11 au soir).** Ses réponses au QCM du soir : (a) le coffre : oui pour que le Claude de JARVIS et Hermes le lisent, **à condition qu'il soit vraiment exploité** (règle ajoutée dans `CLAUDE.md` : le lire au début de chaque tâche et dire quelles notes ont servi) ; le plan lui a été montré (JARVIS : les notes qui recoupent la question jointes comme données ; Hermes : lecture seule, dossiers « Toi » et « Décisions » seulement, jamais les routines du web ; la note « Système/Hermes » dit encore « aucun accès à ce coffre » : à corriger avec son oui) : **attend sa validation du plan avant tout code** ; (b) chantier suivant choisi : **la proactivité sur les autres mails** (la liste des cas lui a été proposée en QCM : attend son choix).
  5. **Le second cerveau et JARVIS** : sa question du 30/11 : aujourd'hui le coffre n'est lu que par Claude (sessions de développement), à la demande ; ni le Claude de JARVIS ni Hermes ne le lisent. À lui de dire s'il veut les y relier (lecture seule).

## Ce qui précédait (état au 28/11/2026, 17 h, toujours vrai sauf mention)

**Sur le serveur** : JARVIS 0.104.0 (`6864a92`), déployée et vérifiée le 28/11 à 15 h 35 (compte rendu : `docs/jarvis-os.md`, « Déploiement du 28/11/2026 (0.104.0) »). Réglages fermés de Claude Code **allumés** (`jarvis.service.d/sources.conf`), plafond d'une mission à 5 $, connecteurs inchangés. À savoir : la fermeture n'empêche pas Claude Code de relire un `CLAUDE.md` posé dans un dossier de travail (seul le garde-fou de la 0.102.0 l'empêche d'en écrire un).

**Dans main, pas encore sur le serveur** :
- 0.105.0 : l'écran de connexion réagencé après sa capture du 28/11 (bloc au-dessus de la feuille pendant Face ID, au milieu sinon, marque en pied d'écran, fond vivant). **Attend son avis sur l'iPhone** (`docs/journal-jarvis.md` : la valeur à régler s'il le trouve encore trop haut ou trop bas).
- 0.106.0 : une étape « Version » sur ce même écran, après Face ID : une version plus récente s'y propose (« Mettre à jour », « Plus tard ») avant l'app. Rien avant la preuve : `/api/maj` et `/api/update` restent derrière le verrou.
- 0.107.0 : cartes de Travail qui dépassaient à droite (corrigé, le banc mesure maintenant les dépassements dans toutes les vues) ; atome : l'élan prolonge le geste et la rotation reprend dans son sens ; l'écran d'ouverture attend que les demandes du lancement soient revenues (accueil préchargé, plafond 3 s). **Attend son avis** sur le geste et sur la durée de l'écran.
- 0.108.0 (serveur) : le redémarrage d'une mise à jour garde ouvert l'appareil qui l'a demandée (plus de Face ID après « Mettre à jour ») ; la première mise à jour vers la 0.108.0 le redemande encore une fois.
- 0.109.0 : routines de l'assistant mises en valeur (ce que fait chacune, anneau, renvoi vers Travail), feuille d'une routine avec son dernier résultat (`routine_fin` garde le « rendu »), comptes rendus d'Hermes courts, Travail : « Dernière » d'une note corrigée. **Attendent sa réponse** : la note de frais de l'abonnement Grok Bot (la retirer : `notes.grok.fin` dans `travail.json` ou dans `NOTES`), et quelles autres pages revoir (`docs/journal-jarvis.md`, dernière entrée).
- 0.110.0 : les veilles d'Hermes à l'accueil (mot de JARVIS, bloc « Les veilles d'Hermes ») et dans le brief du matin, selon la pertinence (règles au serveur). **Attend sa réponse (même QCM)** : la personnalité sarcastique à l'écrit, pour JARVIS et pour Hermes (aujourd'hui : la voix seulement, son choix du 21/11).
- Aucune ne demande de passage par la session du serveur : il les prend par « Mettre à jour » (encore l'ancienne feuille de l'app pour cette fois ; l'écran d'ouverture proposera la suivante).

**Aucune demande au serveur en attente.** `/root/essai-14.out` attend son oui dans « Serveur JARVIS 2 ».

**Ses réponses au QCM du 28/11, 22 h 30 : où on en est**
- Fait (0.111.0, dans main) : la note de frais de l'abonnement Grok Bot retirée de Travail ; Hermes › Routines avec les nouvelles cartes ; le sarcasme à l'écrit (discussion de JARVIS, brief, accueil, écrans vides, « Bienvenue »), et le ton d'Hermes écrit dans `SOUL.md`.
- Sur le serveur depuis le 28/11 à 23 h 43 : le ton d'Hermes (`SOUL.md`). La note Grok Bot n'existait pas côté portail : rien à arrêter. **JARVIS du serveur : 0.108.0** ; les 0.109.0 à 0.112.0 l'attendent par « Mettre à jour ». Aucune demande au serveur en attente.
- **Second cerveau, 30/11 à midi** : repris dans une session neuve (branche `claude/second-cerveau-reprise-5o09m1`) ; **0.116.0** (le coffre écrit une chose à la fois, notifications groupées par rafale ; serveur seul, il la prend par « Mettre à jour ») ; puis **0.117.0** (la toile se manie : zoom, déplacement, plein écran, noms sans chevauchement) et **0.118.0** (une seule allure, « Constellation », son choix parmi trois) ; lot 2 écrit dans le coffre (44 notes) ; **attend** : qu'il prenne les 0.116.0 à 0.118.0 par « Mettre à jour » et son avis sur l'iPhone ; l'app Obsidian : il la relancera lui-même, ne pas reposer la question. La suite : `docs/en-cours/second-cerveau-reprise.md`.
- **Second cerveau : ce qui précède (29/11)** (il a arrêté le 29/11 au soir pour reprendre après la remise à zéro du forfait, lundi 30/11 à 12 h, dans une session neuve) : **lire `docs/en-cours/second-cerveau-reprise.md`**, qui dit ce qui est fait, ce qu'il a dit et quoi faire dans l'ordre (**le lot 1 de 43 notes reliées est écrit dans le coffre depuis le 29/11 au soir**, sur son « vas-y » ; deux défauts du serveur trouvés en l'écrivant sont à corriger). Le détail de la journée (état au 29/11/2026 ; branche `claude/dreamy-wozniak-up7pbg`) : il a pris la 0.113.0, le coffre sert. **Démarrage terminé : six notes validées une à une et écrites** (le plan « Accueil.md » avec ses cinq dossiers Toi, Décisions, Système, Foyer, Corbeille ; sa façon de travailler ; ses goûts ; ses grandes décisions et leçons ; la vue d'ensemble du système ; le foyer, tiré de son Profil). La liste des notes n'est pas recopiée dans l'accueil : `cerveau_index` la donne. Toute note de plus ou modifiée : montrée dans la conversation puis QCM Valider / Corriger / Refuser, et passée d'abord au filtre du serveur (`interdit` de `memoire.mjs` : « mot de passe », un mot de crédit ou « taux » près d'un chiffre, douze chiffres de suite une fois les espaces, points et tirets retirés : écrire les dates avec des barres). Son Profil (Drive) est périmé (il décrit encore Grok Bot et ses 7 bots) : n'y prendre que ce qui ne bouge pas ; la ligne des billets déjà utilisés en a été retirée le 29/11 à sa demande, rien d'autre n'y a été touché. **Copie chiffrée de nuit : 0.114.0, dans main depuis le 29/11 (fusion n° 275)** (`docs/jarvis-os.md`, 0.114.0) ; il la prend par « Mettre à jour », puis Réglages, « Sauvegarder maintenant » : la ligne « Copie chiffrée du coffre » doit dire « à jour » (pas encore confirmé par lui). **Obsidian n'est installé nulle part** et il le croyait (29/11 : « je t'avais demandé de mettre en place Obsidian ») : lui dire les choses simplement, le coffre a le format d'Obsidian, l'app (gratuite) ne lit que des fichiers posés sur l'appareil, ce qui manque est le transport du serveur vers l'iPhone. **Ses choix du 29/11, dans l'ordre** : (1) l'espace « Second cerveau » en lecture seule dans JARVIS : **fait, 0.115.0, dans main** (`docs/jarvis-os.md`, 0.115.0 ; `docs/journal-jarvis.md`) ; il la prend par « Mettre à jour ». (2) Sa remarque ensuite : « c'est pas l'Obsidian que j'ai vu sur les prez […] tu prends juste des notes basiques » ; ses réponses : **relier les notes, le graphe dans JARVIS, nourrir le coffre, un oui par lot** (règles dans `CLAUDE.md`). Le graphe (« la toile ») et « Liée à » sont dans la 0.115.0. **Le lot 1 lui a été montré le 29/11, puis écrit le soir même sur son « vas-y »** (43 notes, comparées au lot montré) : 43 petites notes reliées par 109 liens (les 6 notes d'origine réécrites en cartes qui mènent aux autres, 37 nouvelles : ses goûts, ses règles de travail, ses décisions et leçons, les pièces du système, son foyer), toutes passées au vrai module du coffre avec le vrai filtre dans un dossier d'essai ; le texte du lot n'est pas dans ce dépôt (c'est son coffre) : il est dans le coffre (`cerveau_index` : 43 notes hors Corbeille). Le plafond du serveur est de 60 écritures par jour. (3) L'app Obsidian sur son iPhone par WebDAV : **« Plus tard »** ; lui reposer la question une fois le coffre relié ; avant tout code, lui montrer le plan de sécurité (lecture seule servie par son serveur, une clé qui ne fait que lire, HTTPS par le nom du serveur, l'extension communautaire Remotely Save ; ma réserve dite une fois : une porte de plus sur un serveur exposé). Les autres voies étudiées et laissées : Obsidian Sync (payant, client officiel sans écran `obsidian-headless`, sans mode « envoi seul » : ne lui donner qu'une copie miroir), un Raccourci (il l'a trouvé bricolé). Pas fait : lecture par Hermes.
- **Pages** : les trois sont faites (0.112.0, dans main : Hermes › Demandes, Réglages avec l'interrupteur « Humour à l'écrit », Pour moi › À faire). Attendent son avis sur l'iPhone.

**Ce qu'il a tranché le 28/11** : superpowers (plugin de Claude Code) : pas installé, ni pour Claude ni pour Hermes ; deux de ses règles reprises dans `CLAUDE.md` (prouver avant de dire « fait », le contrôle d'abord) ; l'atome ; l'ambre gardé pour ce qui attend son oui ; le banc du portail d'abord ; puis, sur les nouveautés de Claude : alléger `CLAUDE.md` et les docs, fermer le mode sans écran, plafonner les missions, sortie typée, « vérifie qu'il n'y a pas d'impact négatif sur l'existant ».
- **Sortie typée (`--json-schema`) : pas posée.** Mesuré le 28/11 sur Claude Code 2.1.332 : 3 tours au lieu d'un et un coût multiplié par 4 pour une petite lecture. À ne reprendre que si une lecture JSON échoue vraiment souvent.
- **Allègement fait** : `CLAUDE.md` 35 → 24 Ko (le détail, mot pour mot, dans `docs/instructions-detail.md`) ; `docs/jarvis-os.md` 320 → 98 Ko (versions 0.10.0 à 0.87.0 dans `docs/jarvis-os-historique.md`) ; ce fichier 31 → 4 Ko.

**À surveiller** :
- **Deux contrôles de l'agenda échouent en fin de mois** (vus le 29 et le 30/11/2026, aussi sur une copie propre de `main`) : « plusieurs jours : la feuille donne la période entière » et « agenda : grille en couleurs vives, aujourd'hui en dégradé ». Cause lue dans le banc le 30/11 : l'événement d'essai est posé à J+2 ; les deux derniers jours du mois il tombe dans le mois suivant, hors de la grille affichée (le contrôle voisin le prévoit déjà avec `DM`, pas ces deux-là). Ce n'est pas un défaut de la page. À faire : les rendre indépendants de la date (afficher le mois de l'événement) ; ils doivent repasser seuls dès le 1er.
- lundi 30/11 à 9 h 10 : premier Digest IA et .NET sans la mémoire d'Hermes (outil `digest_deja_dit`) ;
- les trois routines du web affichent « jamais passée » depuis le déploiement de la 0.102.0 (recréées) : regarder leur feuille dans JARVIS ;
- décembre : premier dépôt du CRA signé par Hermes avec la skill réécrite (avec son oui) ;
- si la conversation de JARVIS refuse d'ouvrir un lien qu'elle vient de trouver : `garde-refus.log` (la transcription lue par le garde-fou s'écrit avec un léger retard).

**Pas commencé** : faire vérifier par le serveur, avant chaque lancement de Claude Code, qu'aucun `CLAUDE.md` ou `.claude/` étranger n'est apparu dans un dossier de travail (piste née du déploiement de la 0.104.0) ; les trois points non prouvés de la relecture de sécurité (liste blanche du relais du portail, ports locaux hauts, « retenir » à la voix), la relecture de Panier ; le comptage page par page des appuis ; son avis sur l'iPad (`/maquettes/ipad/`) ; bancs : un passage d'Hermes coûte encore 17 à 20 s, trois contrôles de l'app instables sous charge (`docs/jarvis-os-reprise.md`, « Les bancs »).

# Travail en cours (26/11/2026, soir) : à reprendre, pas à refaire

Ce dossier est provisoire : il disparaît quand tout est fusionné. Il sert à ce qu'une autre session reprenne
sans rien recommencer (sa remarque du 26/11/2026 : « tu recommences à chaque session, fais les choses
séquentiellement »). **Règle : un chantier à la fois ; chaque chantier fini est fusionné dans la branche et
poussé avant de commencer le suivant.**

Branche : `claude/grok-hermes-jarvis-reprise-i864jv`. Base de tous les chantiers : commit `375cd15`
(A « CRA du mois seul » et B « routine_fin » y sont, prêts ; leurs demandes au serveur :
`docs/demandes-serveur-en-attente.md`).

## Reprendre un chantier

`git checkout -b reprise-X 375cd15 && git apply docs/en-cours/chantier-X.patch` (vérifié : chaque fichier
s'applique sur `375cd15`), terminer, passer ses bancs, fusionner dans la branche, pousser, puis retirer le
fichier d'ici.

| Chantier | Fichier | État au moment de l'arrêt |
|---|---|---|
| C, 0.91.0 : rangement des papiers par JARVIS (dépôt depuis l'app, proposition du dossier et du nom, écriture dans Drive après son oui) | `chantier-C.patch` | serveur (`depot.mjs`), Drive, app et bancs écrits ; restaient le service worker, le manifeste (menu Partager), les bancs à repasser, la note |
| D, 0.92.0 : Hermes et ses routines en direct (résumé root assaini, route, santé, app) | dans la branche | **fini et fusionné dans la branche le 27/11 au matin** ; bancs repassés après fusion (voir le dernier commit « bancs ») ; risques : `suite-routines.md` |
| E, 0.93.0 : Radar (« déjà dépensé ce mois », historique), feuille d'un jour de l'Agenda sans bots, « Pour moi » : une carte par sujet | `chantier-E.patch` | Radar fini et testé ; bloc de l'app en cours (« Pour moi », Agenda) ; restaient les bancs de l'app et la note |
| F, 0.94.0 : réponses aux mails du mois suivies (même fil ou nouveau fil, détection toutes les 5 minutes, une notification, carte de Travail) | dans la branche | **fini, fusionné dans la branche et poussé le 26/11 au soir** (travail 31, jours 106, courrier 10, serveur 391) ; sa note : `docs/_chantier-F.md` (entrée de journal, contrôles du serveur, points à décider) |

## Ordre

1. F et D : faits. 2. Fusion dans main et **première demande** à la session « Serveur JARVIS » avec ce qui est prêt
(A, B, D, F ; sections dans `docs/demandes-serveur-en-attente.md` ; VERSION 0.94.0). 3. E, 4. C, puis une seconde demande. 5. les trois maquettes de refonte
(`essais/jarvis-refonte-b/` et `-c/` : premier jet écrit, pas encore relu ni capturé ; `-a/` « Orbite » :
pas commencé), 6. le dépôt du CRA signé sur le portail par Hermes après son oui (son choix au QCM du 26/11).

## Décisions du 26/11/2026 au soir

- Refonte : repenser toute l'app, maquette d'abord ; ce qui le gêne : trop d'écrans et de tuiles, il ne voit
  pas ce qui tourne ; il aime l'hologramme mais veut 2 ou 3 propositions qui ne soient pas des recoloriages
  (A « Orbite » : le globe devient la navigation ; B « Poste de contrôle » : trois files et des rails
  d'étapes ; C « Le fil » : une conversation qui tient lieu d'app).
- CRA signé reçu du client : Hermes le dépose sur le portail après son oui dans JARVIS (à blanc d'abord, sa
  validation la première fois).
- Méthode : séquentiel, plus d'agents en parallèle (ils ont vidé le forfait partagé le 26/11 et coupé Hermes).

## Méthode pour ne rien reperdre (sa demande du 27/11/2026)

- Chaque étape finie est commitée et poussée ; cette note est mise à jour dans le même commit.
- Un agent coupé par la limite n'est pas relancé pour finir un reste : la session principale finit à partir du travail sauvegardé (fusion, bancs, notes). Un agent neuf reçoit une consigne courte qui pointe ici.
- Bancs et rangement de la documentation : par script ou en arrière-plan, sans consommer le forfait.
- Pas de travail lourd dans l'heure qui précède ses routines (Veille 7 h 40, CRA de la semaine le vendredi à midi).
- À décider et risques du chantier F : `suite-mails.md` (dont la structure de `jours.json` pour le dépôt du CRA signé par Hermes).

## État au 27/11/2026, 8 h 30 (heure de Paris)

- main = `95c500d` (demande de fusion 250) : A, B, D (0.92.0) et F (0.94.0) y sont ; tous les bancs verts (serveur 404, jours 106, travail 31, courrier 10, relance 80, garde 25, Hermes 88, portail 188, bout en bout 136, app 361 et 3 échecs liés à la date, identiques sur main avant la fusion).
- **Demande de déploiement envoyée** à la session « Serveur JARVIS » le 27/11 à 8 h 25 (un seul oui : étapes communes, puis les sections 1 à 4 de `docs/demandes-serveur-en-attente.md`, plus deux relevés : appels d'outil mal formés d'Hermes, retard du réveil du 26/11). Son compte rendu se lit par `list_events` (kinds `result`). Tant qu'il n'est pas arrivé : ne rien renvoyer à cette session, ne pas lancer de travail lourd (le forfait est partagé ; CRA de la semaine à midi).
- Ensuite, dans l'ordre : lire le compte rendu, mettre `CLAUDE.md` et les docs à jour ; reprendre E (`chantier-E.patch`, ou l'agent a93cbe731fb974b72 s'il existe encore dans la session), puis C (`chantier-C.patch`, agent a7f6dfadf7db8f13d) ; seconde demande au serveur ; maquettes ; dépôt du CRA signé par Hermes.

## État au 27/11/2026, 8 h 45

- **Déployé et vérifié sur le serveur à 8 h 22** (0.94.0) : compte rendu dans `docs/jarvis-os.md`, « Déploiement du 27/11/2026 ». Plus rien en attente côté serveur.
- Session du serveur : désormais « Serveur JARVIS 2 » (`session_01JvDfwzJbpLqSKJPKSk65Mq`).
- **Limite de la semaine en alerte** (remise à zéro lundi 30/11 à 12 h, heure de Paris) : avant de lancer E, C, les maquettes ou le dépôt du CRA signé, lui demander par QCM ce qui passe d'abord et ce qui attend lundi.

## État au 27/11/2026, 10 h 40

- **main = `6b118fe` (demande 252) : JARVIS 0.95.0**, avec les quatre chantiers (0.91.0 papiers, 0.92.0 routines en direct, 0.93.0 Radar/Agenda/« Pour moi », 0.94.0 réponses aux mails). Les sauvegardes `chantier-*.patch` sont retirées (tout est fusionné). Suites et risques : `suite-mails.md`, `suite-routines.md`, `suite-papiers.md`, `suite-radar-pour-moi.md`.
- **Serveur** : il est en 0.94.0 (déployé le 27/11 à 8 h 22). La 0.95.0 n'y est pas encore : elle n'a besoin que de la mise à jour et du redémarrage (le bouton « Mettre à jour » de l'app suffit) ; le plan de contrôle est dans `docs/demandes-serveur-en-attente.md`. **Ne pas l'envoyer seul** : sa consigne du 27/11 est de tout finir puis de lui donner UNE fois ce qu'il a à faire ; la demande au serveur partira avec le chantier 0.96.0 (qui a besoin de `install.sh` d'Hermes), à « Serveur JARVIS 2 » (`session_01JvDfwzJbpLqSKJPKSk65Mq`).
- **En cours : 0.96.0, administrer les routines d'Hermes depuis JARVIS** (sa demande du 27/11 : lancer maintenant, pause jusqu'à nouvel ordre, reprendre, changer l'horaire — jours et 1 à 4 heures, sans espacement minimal —, historique, erreur en détail). Un agent en worktree, lancé à 10 h 25 ; à son retour : relire (validation des ordres, nettoyage de l'erreur), fusionner, bancs, pousser.
- **Ordre de la suite (ses consignes du 27/11)** : 1. 0.96.0 ; 2. les trois maquettes de refonte, avec toutes les nouveautés dedans (dépôt des papiers, réponses aux mails et CRA signé, routines en direct et leur administration, Radar, « Pour moi » par sujet) ; 3. dépôt du CRA signé par Hermes ; 4. un seul récapitulatif final : ce qui a changé, les nouveautés, ce qu'il doit faire.
- **Reprise automatique (sa demande du 27/11)** : garder un réveil programmé (`send_later`) cinq minutes après la prochaine levée probable de la fenêtre de 5 heures tant qu'il reste du travail ; au réveil, reprendre sans lui demander.
- Banc connu : `fiab-a6.test.mjs` a 2 échecs déjà présents avant ces chantiers (rappels du matin) : à regarder, sans rapport avec eux.

## État au 27/11/2026, 13 h

- **Branche à `0d240e3` : JARVIS 0.96.0** (administrer les routines d'Hermes, fusionné, docs rangées, plan du serveur à jour dans `docs/demandes-serveur-en-attente.md`). Pas encore dans main : ses bancs sur l'ensemble repassent (journaux : `scratchpad/h/`, résultat dans `scratchpad/h/resultat.txt`). main est à `6b118fe` (0.95.0). Le serveur est en 0.94.0.
- **Maquettes de refonte : finies** (A « Orbite », B « Poste de contrôle », C « Le fil »), commitées, servies à `/maquettes/refonte-a|b|c/` après la prochaine mise à jour du serveur. 21 captures finales : `scratchpad/refonte/final/`. Elles ne lui sont pas encore envoyées : il veut tout à la fin.
- **En cours : 0.97.0, dépôt du CRA signé sur le portail par Hermes après son oui** (un agent en worktree, lancé à 12 h 55 ; note attendue : `docs/_chantier-G.md`). Limite : ne sera « fini » qu'après un essai à blanc sur le vrai portail (par la session du serveur) et sa validation la première fois.
- **Ensuite** : fusionner 0.97.0, bancs, PR vers main, UNE demande à « Serveur JARVIS 2 » (0.95.0, 0.96.0, 0.97.0 : mise à jour, redémarrage, les deux `install.sh`, contrôles, essai pause/reprise d'une routine, essai à blanc du dépôt), lire son compte rendu, puis le récapitulatif final unique avec les captures et un QCM de choix de maquette.
- Limite de la 0.96.0 à lui dire : une routine n'a qu'un horaire technique (passages à la même minute ou à la même heure) ; la lever = plusieurs tâches par routine côté Hermes.

## État au 27/11/2026, 16 h 45

- **main = `6722569` (demande 253) : JARVIS 0.96.0.** Bancs passés seuls après fusion : serveur 427, administration 46, ordres 117, relance 88, verrou 45, dépôt 42, pont 24, garde 25, routines 6, bout en bout 136, app 430 (et les 3 échecs liés à la date).
- **Demande de déploiement envoyée à « Serveur JARVIS 2 » à 16 h 40** (0.95.0 et 0.96.0 ; le plan est `docs/demandes-serveur-en-attente.md`, lu là-bas par `git show origin/main:…`). Le serveur était en 0.94.0. Lire son compte rendu par `list_events` (kinds `result`) avant de dire que c'est déployé. Cette session attend son oui là-bas (mode par défaut : il doit approuver).
- **0.97.0 (dépôt du CRA signé par Hermes)** : coupé par la limite à 15 h, relancé à 16 h 35 ; côté JARVIS écrit (`signe.mjs`, tests en cours), root, app et bancs à faire. Sauvegarde : `chantier-G.patch` (s'applique sur `0d240e3`). Une seconde demande au serveur suivra pour lui (avec l'essai à blanc réel du dépôt pour novembre).
- Réveil programmé à 21 h 15.

## État au 27/11/2026, 18 h 50

- **0.96.0 (avec la 0.95.0) : déployée et vérifiée sur le serveur à 16 h 45** par « Serveur JARVIS 2 » (compte rendu recopié dans `docs/jarvis-os.md`). Essai réel pause puis reprise d'une routine : conforme.
- **0.97.0 (CRA signé déposé par Hermes après son oui)** : l'agent a rendu, relu par la session principale (une garde ajoutée : « déposé » compté seulement sans négation ; une course du banc de l'app corrigée), fusionné dans la branche avec `VERSION` 0.97.0, docs rangées par script, plan du serveur réécrit (`docs/demandes-serveur-en-attente.md` : 0.97.0 seule, avec l'essai à blanc réel de novembre). Bancs en cours au moment de ce commit : résultat dans `scratchpad/g/resultat.txt` (jours, travail, serveur déjà passés sans échec ; portail, relance, app à lire).
- **Ensuite** : bancs verts → demande de fusion vers main → message à « Serveur JARVIS 2 » (un seul oui là-bas) → récapitulatif final unique avec les 21 captures (`scratchpad/refonte/final/`) et un QCM de choix de maquette.
- Risques et ce qu'il verra : `suite-cra-signe.md`.

## État au 27/11/2026, 20 h

- **Deux demandes de lui dans la soirée, traitées** : (1) le CRA signé doit être comparé à la saisie puis déposé sans attendre s'il correspond → **0.98.0** (`signe-controle.mjs`, sans IA ; vérifié sur le vrai PDF de novembre, hors dépôt : conforme ; oui automatique seulement après un premier dépôt réussi par Hermes) ; (2) le CRA de la semaine du 23/11 : « enregistrée, pas soumise » → cause lue sur la page par « Serveur JARVIS 2 » en lecture seule (le code de temps, une liste déroulante, n'était pas réellement choisi), **skill corrigée**.
- Branche : `VERSION` 0.98.0, docs et plan du serveur à jour (`docs/demandes-serveur-en-attente.md` : 0.97.0 + 0.98.0 + skill, avec l'essai à blanc réel du dépôt pour novembre). Bancs : jours 143, travail 40, app 442 OK (les 3 échecs liés à la date) ; serveur, portail et relance repassent (`scratchpad/g/resultat3.txt`).
- **Ensuite** : bancs verts → demande de fusion vers main → UN message à « Serveur JARVIS 2 » (il donne son oui là-bas) → il touche « Relancer Hermes » sur la carte du CRA de la semaine → lire le compte rendu → récapitulatif final unique avec les 21 captures et le QCM de choix de maquette.
- Pas fait : le faux portail du banc n'a pas de liste de code de temps (la correction de la skill n'est pas prouvée au banc) ; les maquettes ne montrent pas le verdict « conforme à la saisie » (elles montrent « Oui, déposer »).

## État au 27/11/2026, 22 h 45

- **main = `011b06c` (demande 254) : JARVIS 0.98.0.** Bancs : jours 143, travail 40, serveur 434 (seul), portail 214, relance 88, app 442 OK et les 3 échecs liés à la date.
- **Demande envoyée à « Serveur JARVIS 2 » à 22 h 45** (plan : `docs/demandes-serveur-en-attente.md`, lu là-bas par `git show origin/main:…`) : elle attend son oui. Le serveur est en 0.96.0 tant que son compte rendu n'est pas lu (`list_events`, kinds `result`).
- **À lui** : son oui dans « Serveur JARVIS 2 » ; puis « Relancer Hermes » sur la carte du CRA de la semaine ; puis « Oui, déposer » quand JARVIS annonce le CRA signé prêt (premier dépôt : il vérifie sur le portail) ; le choix d'une maquette (QCM posé avec le récapitulatif final).
- **Ensuite, pour la session** : lire le compte rendu du serveur (essai à blanc du dépôt : relevés d et e — où se dépose le fichier, autre hôte ou non), ajuster la skill si besoin, mettre `CLAUDE.md` et `docs/jarvis-os.md` à jour (« déployé »), vider `docs/demandes-serveur-en-attente.md`, fusion dans main. Puis appliquer la maquette choisie.

## État au 27/11/2026, 23 h 15

- **Son QCM du soir** : aucune maquette (« je préfère l'IHM actuelle » ; seule la pile de cartes « Attend ton oui » de la maquette A l'intéresse pour « Pour moi ») ; horaires des routines : laisser ; Radar : « Compter le déjà payé ».
- **0.99.0 sur la branche, PAS dans main** : Radar (un paiement « plus à payer » garde ses échéances déjà payées ; `plansRetiresLe`), `VERSION` 0.99.0, docs. **Ne pas fusionner dans main avant le compte rendu de « Serveur JARVIS 2 »** : son plan attend le commit `011b06c` et la version 0.98.0 ; une fusion avant fausserait ses contrôles. Après son compte rendu : demande de fusion, puis il touche « Mettre à jour » dans JARVIS (rien d'autre : pas de changement côté root).
- Question posée par QCM : porter la pile « Attend ton oui » de A dans « Pour moi » de l'app actuelle ? retirer les trois maquettes du serveur ?

## État au 27/11/2026, 23 h 45

- Son second (la pile) et « Tout retirer » (les maquettes). Fait sur la branche (toujours 0.99.0, pas dans main) : maquettes `refonte-a|b|c` retirées de `MAQUETTES` ; **essai de la pile dans l'app derrière `?pile=1`** (bloc « ESSAI pile », fin du script de `essais/jarvis-os-maquette/index.html`) ; trois captures envoyées (`scratchpad/pile/`, script `cap.cjs`). Après « Mettre à jour », il peut l'essayer sur ses vraies données : adresse du serveur + `/?pile=1`.
- En attente de lui : son avis sur la pile (l'activer pour de bon = retirer la condition `?pile=1` et ajouter des vérifications au banc ; l'abandonner = retirer le bloc).
- **Travailler dans la copie principale** (`/home/user/RD-Personal-Assistant`) : la copie de travail de l'agent (`.claude/worktrees/agent-a87e…`) est dépassée, ne plus s'en servir.
- Bancs repassés avant la fusion de la 0.99.0 : voir `scratchpad/g/resultat4.txt` (serveur, Radar, app).

## État au 28/11/2026, 0 h

- **0.98.0 déployée et vérifiée à 22 h 52** (compte rendu de « Serveur JARVIS 2 » recopié dans `docs/jarvis-os.md`). Essai à blanc réel du dépôt du CRA signé : « pret », PDF conforme à la saisie. Il a donc reçu « CRA signé prêt à déposer : ton oui ».
- Vu à l'essai : le champ de fichier n'apparaît qu'après un bouton d'import → skill ajustée (étape 5 du dépôt) ; texte du compte rendu coupé au milieu d'un mot → corrigé. Les deux sont sur la branche (0.99.0), pas encore sur le serveur.
- **Suite** : bancs (`scratchpad/g/resultat4.txt`, puis le banc du portail) → demande de fusion de la 0.99.0 → UN message à « Serveur JARVIS 2 » (plan : `docs/demandes-serveur-en-attente.md`, pull + redémarrage + `install.sh` du portail) → lire son compte rendu, dont ses deux gestes (« Relancer Hermes » pour la semaine, « Oui, déposer » pour le CRA signé).

## État au 28/11/2026, 0 h 30

- **Radar** (sa remarque ne prenait pas les dépenses courantes dépensées chaque semaine) : corrigé sur la branche (un budget pas noté compte pour ce qui est écoulé, d'après le budget ; `courantesBudget`), banc du Radar 158.
- **Essai « accès »** (sa demande : plus de tuiles vers Travail, Routines, Papiers…, sobre, et Réglages) : bloc derrière `?acces=1`, capture envoyée (`scratchpad/pile/4-acces-tuiles.png`). Avec la pile (`?pile=1`), deux essais attendent son avis (QCM posé).
- **CRA de la semaine** : il voit encore l'erreur parce qu'il n'a pas touché « Relancer Hermes » (rien ne repart seul) : redit. À regarder au prochain compte rendu du serveur.
- Bancs de la 0.99.0 en cours : `scratchpad/g/resultat5.txt` (serveur 434 passé ; portail, app). Ensuite : fusion dans main, message à « Serveur JARVIS 2 » (plan déjà écrit : `docs/demandes-serveur-en-attente.md`).

## État au 28/11/2026, 1 h

- **Pile « Attend ton oui » : dans l'app** (son oui au QCM), avec cinq vérifications au banc ; banc complet de l'app en cours (`scratchpad/g/resultat6.txt`).
- **Accueil** : trois essais refusés (icônes ; tuiles sous le globe en argent ; tuiles autour d'un globe recoloré : « du recoloriage, ce que je déteste le plus »), retirés du code. **À faire, sans se presser** : plusieurs propositions qui repensent l'ORGANISATION de l'accueil, dans la charte actuelle (aucune teinte changée) : maquettes et captures d'abord. Ce qu'il veut : des tuiles qui disent quelque chose et mènent aux blocs (Travail, Routines, Papiers…), autour du globe ; Réglages accessible ; un globe qui évolue (par exemple : ce qu'il représente, pas sa couleur).
- **Ordre** : 1. banc de l'app vert → demande de fusion de la 0.99.0 → message à « Serveur JARVIS 2 » (plan déjà écrit) ; 2. les propositions d'accueil.

## État au 28/11/2026, 2 h

- **main = `710f1f0` (demande 255) : JARVIS 0.99.0** (Radar : « déjà dépensé » avec les dépenses courantes pas notées, « plus à payer » garde le déjà payé ; pile « Attend ton oui » dans l'app ; skill du dépôt du CRA signé ; maquettes de refonte retirées). Bancs : Radar 158, serveur 434, portail 214, relance 88, app 447 OK (3 échecs liés à la date).
- **Demande envoyée à « Serveur JARVIS 2 »** (plan : `docs/demandes-serveur-en-attente.md` ; pull, redémarrage, `install.sh` du portail) : elle attend son oui. Lire son compte rendu (`list_events`, kinds `result`), dont ses deux gestes (« Relancer Hermes » pour la semaine, « Oui, déposer » pour le CRA signé) ; puis vider le plan et noter « déployé » dans `CLAUDE.md`.
- **Accueil** : essai « les portes autour du globe » derrière `?accueil=1` (dernier bloc du script) ; il a choisi cette direction et la fait peaufiner (détail et ses mots : `docs/journal-jarvis.md`, dernière entrée). Méthode : une capture (`scratchpad/pile/cap.cjs`), son avis par QCM, on recommence. Quand il dit oui : retirer la condition, vérifications au banc.
- À lui : son oui sur le serveur ; « Relancer Hermes » ; puis « Oui, déposer » après la mise à jour.

## État au 28/11/2026, 3 h

- **Accueil** : il a validé la piste « orbite » (« tu y es presque ») : six hologrammes qui tournent autour du globe, qu'on fait tourner du doigt (`?accueil=1`). Reste **le globe lui-même** : quatre essais (`&globe=a|b|c|d` : Particules, Méridiens, Iris, Plasma), film comparatif envoyé, QCM posé. Quand il a choisi : retirer les conditions `?accueil=1` et `globe=`, garder un seul globe, vérifications au banc (orbite : rotation, glisser, appui ; « réduire les animations »), journal, fusion, « Mettre à jour ».
- **Serveur** : la demande de la 0.99.0 (`710f1f0`) attend son oui dans « Serveur JARVIS 2 » ; lire le compte rendu (`list_events`, kinds `result`) avant d'en parler comme d'un fait ; puis vider `docs/demandes-serveur-en-attente.md`.
- Outils des captures et des films : `scratchpad/pile/cap.cjs`, `film.cjs`, `film2.cjs` (à réécrire si le dossier temporaire a disparu : un serveur de fichiers local, Playwright en iPhone 15 Pro Max, `recordVideo`, puis `ffmpeg` vers MP4).

## État au 28/11/2026, 4 h 30

- **0.99.0 déployée et vérifiée (1 h 03)**. `docs/demandes-serveur-en-attente.md` est vide.
- **CRA signé de novembre : premier dépôt réel en échec** (il a touché « Oui, déposer » le 27/11 vers 23 h 10) : fichier joint, « Enregistrer » cliqué sans erreur, ligne restée « non signé ». À lui de regarder le portail ; puis « C'est rattaché » (s'il y est) ou « Réessayer avec Hermes » (un nouveau oui = une nouvelle tentative). Selon ce qu'il voit : ajuster la skill du dépôt (attendre la fermeture de la fenêtre ou un message avant de relire), ce qui demandera un plan pour « Serveur JARVIS 2 ».
- **CRA de la semaine du 23/11 : toujours pas relancé par lui** (« Relancer Hermes » dans Pour moi). La skill corrigée est en place depuis le 27/11 à 22 h 52.
- **0.100.0 sur la branche** : l'accueil en orbite et le globe de particules, actifs par défaut ; l'accueil d'avant gardé (`?accueil=ancien`). Banc de l'app et du serveur en cours (`scratchpad/g/resultat7.txt`). Ensuite : demande de fusion, fusion, puis il touche « Mettre à jour » (rien côté root).

## État au 28/11/2026, 5 h 30

- **main = `f2e681e` (demande 256) : JARVIS 0.100.0** (accueil en orbite, globe de particules, accueil d'avant gardé). Bancs : app 456 OK dont 7 « 0.100 orbite » (1 échec lié à la date, déjà là : « agenda : le rendez-vous écrit aussi dans Échéances… ») ; serveur 434. Le test « plusieurs jours » du banc ne s'arrête plus en fin de mois ; le contrôle de version accepte un numéro à trois chiffres.
- **Le serveur est encore en 0.99.0** : la 0.100.0 arrive quand il touche « Mettre à jour » dans JARVIS (app seulement, pas de session du serveur). Ne pas dire « déployé » avant qu'il l'ait fait.
- **À lui** : « Mettre à jour » puis son avis sur l'accueil sur son iPhone (fluidité, appui sur une cible qui bouge) ; regarder le portail pour le CRA signé de novembre (« C'est rattaché » ou « Réessayer avec Hermes ») ; « Relancer Hermes » pour le CRA de la semaine du 23/11.
- **À la session, selon ses retours** : ajuster l'orbite (vitesse, taille) ou remettre l'accueil d'avant (`ANCIEN = true`) ; ajuster la skill du dépôt du CRA signé si le document n'est pas sur le portail (plan pour « Serveur JARVIS 2 »).

## État au 28/11/2026, 6 h

- **main = `859fb25`** (demandes 256 et 257) : 0.100.0 et la note de reprise. Le serveur reste en 0.99.0 tant qu'il n'a pas touché « Mettre à jour ».
- **CRA signé de novembre, ce qu'il a vu sur le portail** (ses mots) : « Hermes ne l'a pas bien fait : il a bien rattaché le fichier mais peut-être qu'il n'a pas validé et enregistré après ; j'ai supprimé son fichier et je l'ai fait moi-même ; maintenant il est passé de non signé à en attente de validation ». Donc : (1) le fichier d'Hermes ÉTAIT sur le portail (l'envoi marche), (2) il manque une étape après le fichier joint, (3) **le bon signe de réussite est le statut de la ligne : « non signé » → « en attente de validation »**. Novembre est fait par lui : il doit toucher « C'est rattaché » dans JARVIS (Travail › CRA du mois). `signePremier` n'est pas posé (aucun dépôt réussi par Hermes) : décembre repassera par son oui.
- **À faire pour décembre** : lui demander ce qu'il a cliqué après avoir choisi le fichier, puis corriger la skill du dépôt (étape manquante ; réussite = statut « en attente de validation » ; si le fichier est joint mais le statut inchangé : le dire tel quel, « fichier joint, pas envoyé en validation », pour qu'il ne trouve pas un fichier à moitié déposé) ; `install.sh` du portail → un plan pour « Serveur JARVIS 2 ».

## État au 28/11/2026, 10 h

- **Il a la 0.100.0 en main** (il a mis à jour) et **le CRA de la semaine du 23/11 est soumis par Hermes** (vu sur sa capture : la skill corrigée du code de temps a marché). Novembre : CRA signé déposé par lui.
- **Ses retours du matin** (détail et ses mots : `docs/journal-jarvis.md`) : (1) Travail et Routines mal intégrés : pas de boutons dans Travail, « ce qui vient » statique, étapes en vert → **0.101.0 sur la branche** (boutons en haut des cartes, lignes cliquables, étapes dans le thème, cinq vérifications au banc ; banc de l'app à passer). (2) Pas de suivi de bout en bout du CRA signé : la skill réécrite (statut de la ligne, deux temps) attend d'être posée sur le serveur (plan : `docs/demandes-serveur-en-attente.md`, banc du portail en cours). (3) L'accueil en orbite « manque de vie, trop linéaire, les animations partent dans un seul sens ; tu ne prends aucun risque » : **à faire** : de vrais essais de mouvement, une image et un film chacun.
- **Ordre** : banc du portail vert → banc de l'app → fusion 0.101.0 + skill → UN message à « Serveur JARVIS 2 » (pull, redémarrage, `install.sh` du portail) → essais d'accueil.

## État au 28/11/2026, 12 h (passe générale : sécurité, écran de connexion, accueil, commandes, bancs)

- **Serveur : 0.101.0 (`e5c5857`), déployée et vérifiée le 28/11 à 10 h 53** (compte rendu de « Serveur JARVIS 2 » : semaine du 23/11 soumise par Hermes, CRA signé de novembre rattaché dans JARVIS).
- **Sa demande de la fin de matinée, en cinq points** (ses mots : `docs/journal-jarvis.md`) : (1) relecture de sécurité de JARVIS et d'Hermes ; (2) des bancs qui ne coûtent plus une heure ; (3) l'accueil aux couleurs de la progression de Travail, plus vivant, « ça parle IA » ; (4) l'écran de connexion (rien d'utile en bas, la feuille de la passkey le cache) ; (5) tout en 2 ou 3 appuis.
- **Fait, dans la 0.102.0** (détail : `docs/jarvis-os.md`) : 15 points de sécurité relevés par un agent en lecture seule, revérifiés puis corrigés (le rapport complet est hors dépôt, dans le dossier de travail de la session : ne pas le copier ici) ; écran de connexion refait et son banc (`banc/ecran-verrou.cjs`) ; accueil recoloré et animé ; palette de commandes dans la loupe ; banc `fiab-a6` réparé (cassé depuis la 0.79.0, jamais vu).
- **Attend son oui dans « Serveur JARVIS 2 »** : le plan de `docs/demandes-serveur-en-attente.md` (pull, redémarrage, clone de root `/root/rd`, les deux `install.sh`, `routines.sh`, contrôles). Tant qu'il n'est pas passé : le serveur est en 0.101.0 et **les corrections de sécurité ne sont pas en service**. Lire son compte rendu (`list_events`, `result`) avant de dire « déployé » ; puis vider le fichier des demandes et mettre l'état à jour dans `CLAUDE.md`.
- **Son choix au QCM (28/11, midi)** : mouvement « 2 Atome », ambre gardé pour ce qui attend son oui, et la suite : le banc du portail. L'atome est le défaut dans la **0.103.0** (app seulement), **sur la branche, pas encore dans main** : à fusionner seulement après le compte rendu de « Serveur JARVIS 2 » sur la 0.102.0 (son plan attend le commit `9c80758` ; un main qui avance pendant qu'il travaille le ferait douter). Il la verra par « Mettre à jour ».
- **Le lundi 30/11 à 9 h 10** : premier Digest IA et .NET sans la mémoire d'Hermes (outil `digest_deja_dit`) : regarder son compte rendu (carte « Hermes et ses routines ») ; s'il redit des points de la semaine d'avant, c'est que la ligne du Journal du 23/11 n'a pas le sujet attendu.
- **Reste, pas commencé** : accélérer le banc du portail lui-même (20 minutes, presque tout en attentes de 32 s « enregistrement de la session » et en démarrages d'Hermes : à chronométrer par partie) ; remplacer les 3,5 s fixes à l'ouverture de chaque page du banc de l'app par une attente sur l'état ; les trois points « à vérifier » du rapport (relais du portail, ports locaux, `retenir` à la voix) ; son avis sur l'iPad (`/maquettes/ipad/`).

## État au 28/11/2026, 14 h

- **La 0.102.0 est sur le serveur** (`9c80758`), déployée par « Serveur JARVIS 2 » vers 12 h 45 : pull, redémarrage, clone de root `/root/rd`, les deux `install.sh`, `routines.sh`. Lu dans sa transcription (pas encore son compte rendu) : santé 0.102.0, version cachée derrière le relais, 0 erreur, services actifs, les trois en-têtes, `WebFetch` dans `guard-chat.json`, unités propres, routines inchangées (toutes en réel) et les trois du web sans `memory`, `jobs.json` toujours à hermes, portail comme avant, skill du Digest posée.
- **Elle a été coupée par la limite des 5 heures à 12 h 53**, après le contrôle 13 ; il l'a relancée lui-même à 14 h (« Continue »). Restent chez elle : le contrôle 14 (un passage d'essai du portail, qui prouve la consigne posée sous le nom de l'agent et le verrou commun) et son compte rendu. **À lire** (`list_events`, `result`) avant de vider `docs/demandes-serveur-en-attente.md`.
- **Une erreur de mon plan** : le dossier du coffre du portail n'est pas `/home/hermes-portail/.hermes/vault` mais sous `/home/hermes-portail/hermes/` (le `HERMES_HOME` du portail) : le contrôle 12 et la lecture de départ visaient le mauvais chemin. Sans effet sur le déploiement ; la session le cherche.
- **0.103.0 dans main** (l'atome par défaut, bancs plus fins) : app seulement, il la prend par « Mettre à jour ».
- **Bancs** : le lanceur ne relance plus que les segments du banc de l'app dont le texte a changé (`--quoi` le dit) ; un contrôle de l'app ne relance plus les bancs du serveur. Chronométrage du banc du portail fait (1 427 s) : 85 % du temps dans 24 faux passages d'Hermes d'environ 50 s ; « Notes de frais en réel » : 459 s à elle seule. En cours : raccourcir l'attente de 32 s « enregistrement de la session » là où le banc n'en a pas besoin.

## État au 28/11/2026, 15 h

- **0.102.0 déployée et vérifiée** (compte rendu lu, noté dans `docs/jarvis-os.md`, « Déploiement du 28/11/2026 (0.102.0) ») : les corrections de sécurité sont en service. Plus aucune demande au serveur en attente. À surveiller : les trois routines du web affichent « jamais passée » (recréées) ; le Digest du lundi 30/11 à 9 h 10 est le premier sans la mémoire d'Hermes.
- **0.103.0 dans main** (`fd4f8a7`) : l'atome par défaut ; il la prend par « Mettre à jour ».
- **Banc du portail** : l'attente de 32 s « enregistrement de la session » n'est gardée qu'au premier essai et après le « redémarrage simulé » (les deux passages dont la session sert ensuite) ; ailleurs 2 s (`BANC_SOMMEIL=32` pour le banc d'avant). Mesuré par le lanceur : 214 contrôles verts en 14 min 25 s (20 à 24 minutes avant). Ce qui reste long : « Notes de frais en réel » (4 minutes, une dizaine de passages de 20 à 50 s) et le balayage du disque à la recherche de la clé en clair (15 s à chaud, 100 s sur un conteneur neuf).
- **Pas commencé** : les trois points « à vérifier » du rapport de sécurité (relais du portail, ports locaux hauts, « retenir » à la voix), le code de Panier ; le comptage page par page des parcours ; son avis sur l'iPad.

