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
- Les trois ordres pour OpenBot proposés le 7/12 sont passés (`jarvis_missions`, 8/12 : terminés) ; plus aucune proposition en attente.
- Non éprouvé en réel : une préparation demandée par JARVIS et rendue par OpenBot ; un accord donné depuis la carte.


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
- **0.185.0, écrit et vert ici (`docs/jarvis-os.md`)** : Pilotage se lit vivant (`pilotage-vues.mjs` : lignes closes masquées,
  plusieurs onglets en un appel, `cherche`, `jours`, `tout`, Routines et Textes des routines archivés, commande `mesurer`) ;
  `assistant_bilan` rend les routines comptées ; consigne d'OpenBot en un appel par routine ; tri sans IA des mails
  automatiques (au-dessus de la 0.184.0 du courrier, faite par la tâche quotidienne). CI : un seul passage par poussée (PR #475).
- **Reste** : (1) demande nᵒ 16 au serveur, une seule, quand le compte rendu de la nᵒ 15 est lu : étape 0, `mesurer` avant et
  après, consigne d'OpenBot reposée (`consignes.sh`), ménage de Pilotage s'il est validé ; (2) ménage des lignes mortes de
  Pilotage (anciens bots dans État, Faits, Sources, colonne Bot ; lignes du Canal restées ouvertes pour un agent arrêté) :
  outil générique à écrire, contenu à valider par lui, jamais de contenu de Pilotage dans le dépôt ; attention :
  `courrier.mjs` ne surveille que les lignes d'Expéditeurs dont Bot = Iris ou Kairos (`BOTS_SURVEILLES`), ne pas renommer cette
  colonne sans changer le code ; (3) OpenBot 0.86.1 est en service (demande nᵒ 14) : lire dans « OpenBot cette semaine » si le
  contexte relu par appel redescend (compaction à 200 000 jetons) ; (4) session quotidienne des mises à jour : persistante, à
  remplacer au-dessus de 150 000 jetons ; (5) banc de bout en bout non accéléré (essai rendu, gain inférieur à 20 %) ;
  (6) après la mise à jour, lire dans Équipe › Coût le nombre de réveils « courrier-lot » par jour.

**Petit chantier du 7/12, tard le soir (Claude ; branche `claude/gifted-lamport-ramv41`) : la Veille IA annonce une « sortie
majeure » (0.181.0).** Détail : `docs/jarvis-os.md` (0.181.0), `docs/journal-jarvis.md` (7/12), `docs/nod.md`. Écrit et vert :
`veille-ia.mjs` (`genre: "sortie"`, marque `majeure`, une au plus par passage en plus des deux nouveaux outils), consigne
`jarvis-os/nod/routines/digest-ia.md`, app (étiquette « Sortie majeure », en-tête), bancs `veille-ia` 63 et segment 178 de
l'app ; passage complet des bancs vert (`verrou` et `ecran` rouges à 8 de front, verts repassés seuls). Dans main : PR #471
(`0ce26da`). Sur le serveur : demande nᵒ 11 faite le 7/12 à 23 h 42 (0.181.0 servie, routine Veille IA reposée ; lu le 8/12 dans le
compte rendu de la demande nᵒ 12). Non éprouvé en réel : un passage de Nod qui rend une sortie majeure.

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
