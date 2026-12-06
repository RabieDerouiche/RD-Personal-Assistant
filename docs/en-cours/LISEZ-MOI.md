# Travail en cours : à reprendre, pas à refaire

Sa remarque du 26/11/2026. **Un chantier à la fois ; chaque chantier fini est fusionné et poussé avant le suivant.**

**Un seul « État » ici, court.** À chaque étape finie, il est **remplacé** (pas empilé : ce fichier se relit à chaque reprise) ; l'ancien part en tête de `docs/en-cours/archives.md`. Les états du 26/11 au 2/12 à midi y sont, texte inchangé.

## Méthode pour ne rien reperdre (sa demande du 27/11/2026)

- Chaque étape finie est commitée et poussée ; cette note est mise à jour dans le même commit.
- Un agent coupé par la limite n'est pas relancé pour finir un reste : la session principale finit à partir du travail sauvegardé.
- Bancs : `node essais/bancs.mjs` ; la CI GitHub Actions (`.github/workflows/bancs.yml`, quatre tâches) passe aussi tous les bancs à chaque poussée sur `main`, `claude/**` et `gemini/**` (hors docs) : la lire avant de relancer un passage complet ici.
- Pas de travail lourd dans l'heure qui précède ses routines (Veille 7 h 40, CRA de la semaine le vendredi à midi).
- À décider et risques du chantier F : `suite-mails.md` (dont la structure de `jours.json` pour le dépôt du CRA signé par Hermes) ; le dépôt du CRA signé : `suite-cra-signe.md`.

## État au 6/12/2026, soir (Claude ; branche `claude/brave-edison-dwkil1`)

**Ses 12 demandes du 6/12** (routines, jeux, sites, finances, ordres, Trafic, pièces jointes, versions, PS5, OCR, MCP, OpenBot).
- Fait, à fusionner une fois les bancs verts : **0.165.0** (`docs/jarvis-os.md`) : routines de Nod mises en pause sans rien à faire ;
  jeux notifiés seulement sous le prix d'hier (même plateforme, même sorte) ; Trafic du jour ; page « Équipe » avec « Demander la mise
  à jour » (outil `jarvis_versions` pour Claude Code).
- Attend ses réponses (QCM posé dans la session) : ordres urgents d'OpenBot vers JARVIS (quelles actions), bot Conseiller financier
  (ce qu'il sait), mises à jour quotidiennes (tâche planifiée ou pas), jeux ailleurs (comparateurs, clé GG.deals).
- Constaté : l'OCR des papiers (0.148.0) n'a jamais été installé sur le serveur (demande groupée restée « en préparation »,
  `docs/demandes-serveur-en-attente.md`) ; et il ne relit pas les papiers déjà rangés.
- Pièces jointes envoyées dans le chat d'OpenBot : un modèle ne peut pas recopier une photo dans un appel d'outil ; il faut que JARVIS
  lise le fichier là où OpenBot le garde : à étudier dans OpenBot (non vérifié).
- Toujours ouvert (d'avant) : notification « Mail parti » absente sur l'iPhone ; jeton « MausBot » à suspendre ; consignes d'OpenBot
  à recoller, canal « Demandes » à créer.
