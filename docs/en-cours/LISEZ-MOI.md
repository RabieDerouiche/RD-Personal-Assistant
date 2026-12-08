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

**Chantier du 8/12/2026 (Claude ; branche `claude/nice-lamport-ykfvnb`) : outils tiers, agents moins chers, `CLAUDE.md` allégé.** Fini, rien pour le serveur.
- Dix outils tiers examinés (CodeGraph, Graphify, Context7, 21st MCP, Strix, Agent Skills, Agent Reach, Scrapling, ScrapeGraph, Claude Code Setup) : aucun installé. CodeGraph 1.6.7 mesuré sur une copie du dépôt, trois questions posées à Sonnet avec et sans lui : coût équivalent 0,469 $ contre 0,420 $ (+12 %), `index.html` non indexé (202 fichiers sur 440). Ne pas le remesurer tant que le dépôt n’a pas beaucoup grossi.
- Deux agents en lecture seule dans `.claude/agents/` : `eclaireur` (Haiku) et `lecteur` (Sonnet) ; vérifié par un passage réel que chacun tourne sur son modèle. Essai des mêmes trois questions sur Haiku : les 18 appels de la première retrouvés, coût équivalent dix fois plus bas que Sonnet, plus de tours. Règle d’emploi : `CLAUDE.md`, « Forfait partagé ».
- `CLAUDE.md` : 14 976 jetons mesurés, 12 895 après (règle des agents comprise) ; les paragraphes raccourcis sont recopiés mot pour mot dans `docs/instructions-detail.md`, « Sorti le 8/12/2026 ». Les règles denses (données bancaires, sécurité, QCM, serveur, fusion) n’ont pas été touchées. Banc `skills` vert (84).
- Non fait : un contrôle « page modifiée sans journal ». Mesure : les 13 dernières fusions dans main qui touchent la page ont toutes le journal.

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
- Non éprouvé en réel : tout (un tri, une revue par Opus avec ses vrais mails, l'inventaire, l'écran sur son iPhone, la
  consommation d'une journée de revues : plafond de 12 par jour, 45 pour l'inventaire).
- Reste (dit dans `docs/sujets.md`) : l'écran Dossiers de l'app lit encore l'onglet Dossiers ; l'onglet Échéances reste à part ;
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
- **Sur le serveur** : demande nᵒ 13 envoyée le 8/12 à 9 h 12 à « Serveur JARVIS 5 » (`session_01JvDfx1NL4uwdTMCh3jsxit`,
  neuve ; à passer en mode auto par le propriétaire) : étape 0, `garde.sh installer`, lectures du courrier
  (`docs/demandes-serveur-en-attente.md`). Compte rendu à lire et à noter.
- **Reste** : optimisation des bancs (en cours : attentes sur un état dans le banc de bout en bout, un seul passage de CI par
  poussée) ; session quotidienne des mises à jour (une tâche « session neuve à chaque passage » créée par l'outil part SANS
  connecteur, donc sans `jarvis_versions` : la session persistante reste, à remplacer régulièrement) ; mise à jour d'OpenBot
  0.85.0 → 0.86.1 (compaction à 200 000 jetons) : à demander par lui dans JARVIS ; le tri léger avant réveil n'a pas de base
  mesurée : pas construit.

**Chantiers d'avant (0.177.0 à 0.181.0, 7/12)** : leur état, ce qui reste ouvert et ce qui n'est pas éprouvé en réel sont en tête
de `docs/en-cours/archives.md` (« État au 7/12/2026, soir »). La 0.179.0 (OpenBot prépare la suite d'une carte) est remplacée par
les sujets.
