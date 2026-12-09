# Travail en cours : à reprendre, pas à refaire

Sa remarque du 26/11/2026. **Un chantier à la fois ; chaque chantier fini est fusionné et poussé avant le suivant.**

**Un seul « État » ici, court.** À chaque étape finie, il est **remplacé** (pas empilé : ce fichier se relit à chaque reprise) ; l'ancien part en tête de `docs/en-cours/archives.md`. Les états du 26/11 au 2/12 à midi y sont, texte inchangé.

## Méthode pour ne rien reperdre (sa demande du 27/11/2026)

- Chaque étape finie est commitée et poussée ; cette note est mise à jour dans le même commit.
- Un agent coupé par la limite n'est pas relancé pour finir un reste : la session principale finit à partir du travail sauvegardé.
- Bancs : `node essais/bancs.mjs` ; la CI GitHub Actions (`.github/workflows/bancs.yml`, quatre tâches) passe aussi tous les bancs à chaque poussée sur `main`, `claude/**` et `gemini/**` (hors docs) : la lire avant de relancer un passage complet ici.
- Pas de travail lourd dans l'heure qui précède ses routines (Veille 7 h 40, CRA de la semaine le vendredi à midi).
- À décider et risques du chantier F : `suite-mails.md` (dont la structure de `jours.json` pour le dépôt du CRA signé par Hermes) ; le dépôt du CRA signé : `suite-cra-signe.md`.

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

**À côté, le même jour (branche `claude/inspiring-gauss-48mwwy`) : maquettes de Shorts.** `essais/shorts/` (`README.md` : pièces,
commandes, mesures, sources ; skill `shorts` : méthode et règles du format). Moteur depuis le 8/12 au soir : **HyperFrames**
(`essais/shorts/hyper/` : `monter.mjs`, `film.sh`, `caler.py`, dix scripts et dix films, boucle, contrôle automatique puis
planche d'images). Première série : cinq films d'outil, trois styles, mascotte `orbe`. **Seconde série (9/12) : cinq films tout
public (`preuve`, `oubli`, `page`, `modele`, `invente`), plan 2 (image remplie), style `verre`, mascotte `follet`, mots calés
sur la voix réelle, dernière phrase complète.** **Troisième série (9/12) : cinq films techniques sur plusieurs outils (`hooks`, `paralleles`,
`mcp`, `feuvert` pour n8n, `hermes`), mascotte `puce`, commandes à l'écran.** **Quatrième série (9/12, branche
`claude/ultrathink-shorts-serie-4-rrx7f7`) : contexte d'abord, outil montré dès la première image, cinq films de 67 à 76 s
(`cle` Claude Code, `memoire` n8n, `agents` AGENTS.md, `entrainement` Grok et assistants grand public, `telegram` Hermes
Agent) ; règles ajoutées à la skill.** Chaque Short donne un geste à refaire, relu
dans une documentation officielle. Les cinq
premières maquettes (Remotion, `essais/shorts/motion/`) restent ; seul leur `voix.mjs` sert encore. Rien de publié, aucun compte,
voix d'essai (Piper), pas de musique. Depuis le 9/12/2026, tout film ou idée a sa fiche dans `essais/shorts/catalogue/` (statut, raison, leçons ; carnet généré, banc `shorts-catalogue`). Reste : retoucher les bases (cle, agents, telegram, hermes), remonter la série 2, puis refaire `nod` du vécu.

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
