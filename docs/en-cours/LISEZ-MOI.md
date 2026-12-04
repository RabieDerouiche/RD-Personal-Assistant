# Travail en cours : à reprendre, pas à refaire

Sa remarque du 26/11/2026. **Un chantier à la fois ; chaque chantier fini est fusionné et poussé avant le suivant.**

**Un seul « État » ici, court.** À chaque étape finie, il est **remplacé** (pas empilé : ce fichier se relit à chaque reprise) ; l'ancien part en tête de `docs/en-cours/archives.md`. Les états du 26/11 au 2/12 à midi y sont, texte inchangé.

## Méthode pour ne rien reperdre (sa demande du 27/11/2026)

- Chaque étape finie est commitée et poussée ; cette note est mise à jour dans le même commit.
- Un agent coupé par la limite n'est pas relancé pour finir un reste : la session principale finit à partir du travail sauvegardé.
- Bancs : `node essais/bancs.mjs` ; la CI GitHub Actions (`.github/workflows/bancs.yml`, quatre tâches) passe aussi tous les bancs à chaque poussée sur `main`, `claude/**` et `gemini/**` (hors docs) : la lire avant de relancer un passage complet ici.
- Pas de travail lourd dans l'heure qui précède ses routines (Veille 7 h 40, CRA de la semaine le vendredi à midi).
- À décider et risques du chantier F : `suite-mails.md` (dont la structure de `jours.json` pour le dépôt du CRA signé par Hermes) ; le dépôt du CRA signé : `suite-cra-signe.md`.

## État au 4/12/2026, nuit (Claude ; branche `claude/sleepy-dijkstra-3ymd0n`)

**Équipe de bots spécialisés dans OpenBot** (voyage, sorties, achats, recherche web).
- Fait (poussé, pas encore fusionné) : **0.161.0**, profil de jeton « recherche » (`docs/jarvis-os.md`, 0.161.0) ; bancs serveur
  (479 vérifications) et segment 158 de l'app verts ; consignes des quatre bots dans `jarvis-os/openbot/bots/`.
- Trouvé (code d'OpenBot 0.84.0) : **tout agent d'OpenBot crée une routine active pour un autre agent, sans carte**
  (`create_routine` avec `agentId`) ; `update_profile` change le modèle ou les notifications d'un autre agent (jamais ses droits
  ni sa consigne). Un bot de recherche piégé par une page pourrait donc faire travailler l'Assistant (profil courrier). Côté
  JARVIS, l'envoi reste borné (adresses déjà écrites, 10 par jour, notification) **sauf la réponse sans pièce jointe aux
  participants d'un fil**, qui part vers une adresse inconnue.
- Fait aussi : consignes des bots et de l'Assistant durcies (aucun autre agent touché), banc du kit ; `docs/openbot.md` (bots,
  défaut, pas d'agent « atelier », réglages d'OpenBot) ; skill `openbot`.
- Bancs : passage complet vert (3509 + 200 vérifications ; `bout` et `mausbot` repassés après correction).
- Fusionné (#427). Demande en lecture seule envoyée au serveur (verrou, phase 1). À faire : sa décision (QCM) sur le durcissement de l'envoi et sur un
  bot « atelier » ; une demande au serveur (essai de lecture de `openbot.db` par un agent, puis verrou).
- Toujours ouvert : notification « Mail parti » absente sur l'iPhone ; refus des bornes d'envoi non gardés dans JARVIS ; retrait
  de MausBot demandé au serveur (en tête de `docs/demandes-serveur-en-attente.md`).
