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


**Audit des déclencheurs du 8/12/2026 (Claude ; branche `claude/sharp-ride-17pbfp` ; lecture du code, rien de modifié, rien mesuré sur le serveur).**
- Déjà par événement, détection sans IA : le courrier (`courrier.mjs` : « Immédiat » tout de suite, le reste en lot de 15 minutes,
  réveil d'OpenBot par webhook), le guetteur (`guetteur.mjs` : une recherche d'identifiants toutes les 5 minutes, modules relus
  seulement si un fil bouge), les pages (`pages.mjs`, changedetection, 15 minutes), une ligne du Canal, une échéance sous 2 jours.
  Les minuteries d'hermes-portail (5 et 15 minutes) ne lisent qu'un fichier local : aucun appel d'IA à vide.
- IA lancée à heure fixe, qu'il y ait du travail ou non : Réveil d'OpenBot à 9 h 15, 13 h 15 et 18 h 15 (`openbot-routines.mjs`,
  `tick` : aucune condition, pas même « Google relié ») ; Veille 7 h 40 ; Bilan du lundi ; les quatre routines de Nod ; la veille des
  jeux vers 18 h ; la tâche quotidienne « Mises à jour des agents » (9 h 40, session persistante, qui grossit).
- Pistes, non décidées, non mesurées : ne pas lancer le Réveil de 9 h 15 quand rien n'attend (file du courrier, affaires, Canal) ;
  sauter un passage d'OpenBot et le dire une fois quand Google n'est pas relié ; brancher `courrier.mjs` sur le guetteur (deux
  recherches Gmail en moins toutes les 5 minutes, aucun jeton gagné) ; remplacer la session quotidienne chaque semaine.
- Manque pour chiffrer : sur le serveur, le nombre de passages d'OpenBot par jour et par raison, la part rendue `[SILENT]`, les
  jetons par passage (rapport d'usage d'OpenBot), la consommation de JARVIS par type (mesurée depuis la 0.18.0).
- Nouveautés de Grok Bot relevées le même jour : `docs/grok-plateforme.md` (8/12).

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
- Hermes : relecture de la demande de mise à jour (0.23.3 → 0.23.6, suite « en_cours » depuis le 7/12 à 18 h 35 : alerte au
  bout de 24 heures sans nouvelle suite) par la tâche quotidienne (9 h 40) ;
- non éprouvé en réel : ce que les 0.176.0 et 0.177.0 n'ont pas encore montré (fiche vue, Réveil « Prêt … → Ton geste … », ordre
  fait seul, ligne 📊 du Bilan, `reste`, carte refermée par une réponse partie, alerte à 18 heures) ;
- notification « Mail parti » absente sur l'iPhone ; jeton « MausBot » à suspendre ; canal « Demandes » à créer ; pièces jointes
  dans le chat d'OpenBot ; aucun écran pour ce qui attend et le bilan ;
- tâches planifiées mortes : neuf désactivées le 7/12 (huit rappels de sessions closes, « Ordres Jarvis »).
