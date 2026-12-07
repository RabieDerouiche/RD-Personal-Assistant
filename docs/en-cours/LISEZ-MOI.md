# Travail en cours : à reprendre, pas à refaire

Sa remarque du 26/11/2026. **Un chantier à la fois ; chaque chantier fini est fusionné et poussé avant le suivant.**

**Un seul « État » ici, court.** À chaque étape finie, il est **remplacé** (pas empilé : ce fichier se relit à chaque reprise) ; l'ancien part en tête de `docs/en-cours/archives.md`. Les états du 26/11 au 2/12 à midi y sont, texte inchangé.

## Méthode pour ne rien reperdre (sa demande du 27/11/2026)

- Chaque étape finie est commitée et poussée ; cette note est mise à jour dans le même commit.
- Un agent coupé par la limite n'est pas relancé pour finir un reste : la session principale finit à partir du travail sauvegardé.
- Bancs : `node essais/bancs.mjs` ; la CI GitHub Actions (`.github/workflows/bancs.yml`, quatre tâches) passe aussi tous les bancs à chaque poussée sur `main`, `claude/**` et `gemini/**` (hors docs) : la lire avant de relancer un passage complet ici.
- Pas de travail lourd dans l'heure qui précède ses routines (Veille 7 h 40, CRA de la semaine le vendredi à midi).
- À décider et risques du chantier F : `suite-mails.md` (dont la structure de `jours.json` pour le dépôt du CRA signé par Hermes) ; le dépôt du CRA signé : `suite-cra-signe.md`.

## État au 7/12/2026, soir (Claude ; branche `claude/admiring-einstein-quz8lj`)

**Chantier : une carte par sujet dans « Pour moi », ce qui est réglé avec OpenBot remonte, la suite d'une demande de mise à jour
(0.177.0) ; Nod 0.10.9.** Détail : `docs/jarvis-os.md` (0.177.0), `docs/openbot.md` (« ce qu'il règle remonte à JARVIS »).
- Écrit et vert ici : `initiatives.mjs` (une carte par sujet ; refermée quand il a répondu, quand la date est à l'agenda ou dans l'onglet Échéances, quand
  OpenBot dit « reste : rien » ; suivi d'OpenBot et dossier lié sur la carte), `courrier_traite` (`reste`, `fil`), fiche
  (`proactif.mjs`), consigne de l'Assistant (MausBot aligné), `versions.mjs` (étiquette datée écartée, suite d'une demande, alerte
  à 18 h sans suite), outil MCP `jarvis_versions_suite`, app (carte regroupée, suite dans Équipe).
- Nod 0.10.9 : la branche `claude/maj-nod-0.10.9` (PR #450, banc de Nod 24 sur 24 le matin) est fusionnée dans cette branche.
- Fusionné dans main (PR #461, commit `a4788f6` ; bancs verts ici et en CI sur le commit du code, un rouge instable du banc
  `ecran` sur un commit de documentation). **Demande groupée nᵒ 7 envoyée à la session du serveur le 7/12 vers 17 h 30**
  (`docs/demandes-serveur-en-attente.md`, en tête ; elle attend 18 h 30, après le Réveil) : JARVIS 0.177.0, suite « en_cours » de la demande d'Hermes écrite
  dans `versions.json`, `consignes.sh appliquer`, `nod/install.sh` (0.10.9), lecture des cartes mises de côté.
- À faire à son compte rendu : le noter (`docs/jarvis-os.md`, `docs/nod.md`, passer la demande en FAIT) ; ouvrir une session
  neuve pour la tâche quotidienne des mises à jour (elle seule voit `jarvis_versions_suite`) et y rattacher la tâche planifiée
  (`trig_012cTJw8g459dpeiHCHt1nDf`).
- **0.178.0 écrite et verte ici, poussée sur la branche, PAS fusionnée** (`docs/jarvis-os.md`, 0.178.0 : une carte mise de côté
  deux fois, OpenBot prépare l'étape suivante ; `preparer.mjs`, `/api/cote`, app). Elle se fusionne **après** le compte rendu de la
  demande nᵒ 7 (sinon son étape 0 tirerait la 0.178.0 et son contrôle « 0.177.0 » serait faux), puis part en demande nᵒ 8 : étape 0
  seule, contrôles : version servie, journal sans exception, `preps` rendu par `/api/cote`, aucune ligne « préparation : » en erreur.
- Le 7/12 : neuf tâches planifiées mortes désactivées (huit rappels de sessions closes, « Ordres Jarvis ») ; trois ordres pour
  OpenBot attendent son accord dans JARVIS (deux préparations de démarches ; les lignes de « À toi » à reprendre à son nom).
- Hermes : la demande du 6/12 visait l'étiquette datée `2026.9.24` ; après la 0.177.0 elle vise la vraie dernière version. Sa
  relecture reste à faire par la tâche quotidienne (9 h 40), avec la procédure corrigée (`docs/jarvis-os-reprise.md`).
- La session « Mises à jour des agents » (`session_01JvDfwyhr2GQTLwDowCmo63`) était restée à attendre la CI le 7/12 au matin.
- Non éprouvé en réel : `reste` employé par l'Assistant ; une carte refermée par une réponse partie ; l'alerte à 18 heures.
- Toujours ouvert (d'avant) : ce que la 0.176.0 n'a pas encore montré en réel (fiche vue, Réveil « Prêt … → Ton geste … », ordre
  fait seul, ligne 📊 du Bilan) ; notification « Mail parti » absente sur l'iPhone ; jeton « MausBot » à suspendre ; canal
  « Demandes » à créer ; pièces jointes envoyées dans le chat d'OpenBot ; aucun écran pour ce qui attend et le bilan.
