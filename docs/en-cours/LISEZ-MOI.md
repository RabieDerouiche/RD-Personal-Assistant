# Travail en cours : à reprendre, pas à refaire

Sa remarque du 26/11/2026. **Un chantier à la fois ; chaque chantier fini est fusionné et poussé avant le suivant.**

**Un seul « État » ici, court.** À chaque étape finie, il est **remplacé** (pas empilé : ce fichier se relit à chaque reprise) ; l'ancien part en tête de `docs/en-cours/archives.md`. Les états du 26/11 au 2/12 à midi y sont, texte inchangé.

## Méthode pour ne rien reperdre (sa demande du 27/11/2026)

- Chaque étape finie est commitée et poussée ; cette note est mise à jour dans le même commit.
- Un agent coupé par la limite n'est pas relancé pour finir un reste : la session principale finit à partir du travail sauvegardé.
- Bancs : `node essais/bancs.mjs` ; la CI GitHub Actions (`.github/workflows/bancs.yml`, quatre tâches) passe aussi tous les bancs à chaque poussée sur `main`, `claude/**` et `gemini/**` (hors docs) : la lire avant de relancer un passage complet ici.
- Pas de travail lourd dans l'heure qui précède ses routines (Veille 7 h 40, CRA de la semaine le vendredi à midi).
- À décider et risques du chantier F : `suite-mails.md` (dont la structure de `jours.json` pour le dépôt du CRA signé par Hermes) ; le dépôt du CRA signé : `suite-cra-signe.md`.

## État au 7/12/2026, soir (Claude ; branches `claude/admiring-einstein-quz8lj` puis `claude/sweet-tesla-mepmt8`)

**Chantier : une carte mise de côté deux fois, OpenBot prépare l'étape suivante ; ce que Claude propose attend son oui dans
« Pour moi » (0.179.0, branche `claude/admiring-einstein-quz8lj`).** Détail : `docs/jarvis-os.md` (0.179.0), `docs/journal-jarvis.md`
(7/12, deux entrées 0.179.0), `docs/openbot.md` (« il prépare l'étape suivante »).
- Écrit et vert ici : `preparer.mjs` (banc `preparer` 14), `server.mjs` (`/api/cote` rend `preps` ; `/api/missions` garde toute
  proposition « à approuver »), app (ligne « Préparé par OpenBot » sur la carte ; cartes « Attend ton oui » en tête de « Pour moi »,
  segments 174 et 179 du banc).
- Recalé sur main le 7/12 au soir (la 0.178.0 de main est la Veille IA ; ce chantier a pris le numéro 0.179.0).
- À faire après la fusion : demande groupée au serveur, étape 0 seule (contrôles : version servie 0.179.0, journal sans exception,
  `/api/cote` rend `preps`, aucune ligne « préparation : » en erreur).
- Trois ordres pour OpenBot proposés le 7/12 attendent son accord dans JARVIS (deux préparations de démarches ; les lignes de
  « À toi » à reprendre à son nom) ; une mission du 30/11 aussi.
- Non éprouvé en réel : une préparation demandée par JARVIS et rendue par OpenBot ; un accord donné depuis la carte.


**Chantier : la Veille IA ne parle que de ses outils, se tranche et s'exécute (0.178.0).** Détail : `docs/jarvis-os.md` (0.178.0),
`docs/journal-jarvis.md` (7/12), `docs/nod.md`, `docs/jarvis-os-reprise.md` (« Mises à jour des agents », point 6).
- Écrit et vert ici : `veille-ia.mjs` (liste `jarvis-os/nod/outils.conf`, tri, nouvel outil sous condition, décisions, contexte
  rendu à Nod), `server.mjs` (`jarvis_veille_ia`, la veille à la fin de `jarvis_versions`, route des décisions), consigne
  `digest-ia.md`, app (une carte à la fois, « Retenu », panne dite, plus de second glissement), bancs `veille-ia` 56, `server` 415,
  app segments 178, 141, 146.
- Dans main : PR #463 (commit `725c4db`). Sur le serveur : rien de ce chantier tant que la demande n'est pas passée.
  **Demande groupée nᵒ 8, envoyée le 7/12 vers 18 h 30** (`docs/demandes-serveur-en-attente.md`, en tête ; compte rendu à lire
  par `list_events`, `kinds: ["result"]`, petite limite, puis à noter dans `docs/jarvis-os.md` et `docs/nod.md`) : mise à jour
  de JARVIS, `nod/routines.sh`, lectures ; accordée avec la nᵒ 7 (un seul redémarrage si la nᵒ 7 n'est pas encore passée).
- Tâche planifiée « Mises à jour des agents » (`trig_012cTJw8g459dpeiHCHt1nDf`) : son texte n'a pas pu être changé d'ici (il ne se
  change que depuis la session où elle écrit ; refus du 7/12). Il renvoie à la section de `docs/jarvis-os-reprise.md`, dont le
  point 6 dit quoi faire de la Veille IA, et `jarvis_versions` présente ces points comme des demandes : cela suffit. À la session
  neuve de la tâche quotidienne, mettre dans son texte : « puis ce qu'il a retenu de la Veille IA, un point par passage ».
- Non éprouvé en réel : un passage de Nod avec la nouvelle consigne ; un point voulu mis en place par la session quotidienne ;
  l'écran sur son iPhone.

**Encore ouvert du chantier d'avant (0.177.0, branche `claude/admiring-einstein-quz8lj`, fusionnée : PR #461)** :
- la demande groupée nᵒ 7 (JARVIS 0.177.0, suite « en_cours » de la demande d'Hermes, `consignes.sh appliquer`, `nod/install.sh`
  0.10.9) : envoyée à la session du serveur le 7/12 vers 17 h 30 (elle attend 18 h 30, après le Réveil) ; à son compte rendu,
  le noter (`docs/jarvis-os.md`, `docs/nod.md`, passer la demande en FAIT) ;
- ouvrir une session neuve pour la tâche quotidienne des mises à jour (elle seule verra `jarvis_versions_suite` et
  `jarvis_veille_ia`) et y rattacher la tâche planifiée ; la session d'avant (`session_01JvDfwyhr2GQTLwDowCmo63`) lit déjà la
  veille dans `jarvis_versions` ;
- Hermes : relecture de la demande de mise à jour par la tâche quotidienne (9 h 40) ;
- non éprouvé en réel : ce que les 0.176.0 et 0.177.0 n'ont pas encore montré (fiche vue, Réveil « Prêt … → Ton geste … », ordre
  fait seul, ligne 📊 du Bilan, `reste`, carte refermée par une réponse partie, alerte à 18 heures) ;
- notification « Mail parti » absente sur l'iPhone ; jeton « MausBot » à suspendre ; canal « Demandes » à créer ; pièces jointes
  dans le chat d'OpenBot ; aucun écran pour ce qui attend et le bilan ;
- tâches planifiées mortes : sept rappels à usage unique de sessions closes (27/11 au 2/12) échouent chaque jour ; à désactiver
  sur son accord.
