# Travail en cours : à reprendre, pas à refaire

Sa remarque du 26/11/2026. **Un chantier à la fois ; chaque chantier fini est fusionné et poussé avant le suivant.**

**Un seul « État » ici, court.** À chaque étape finie, il est **remplacé** (pas empilé : ce fichier se relit à chaque reprise) ; l'ancien part en tête de `docs/en-cours/archives.md`. Les états du 26/11 au 2/12 à midi y sont, texte inchangé.

## Méthode pour ne rien reperdre (sa demande du 27/11/2026)

- Chaque étape finie est commitée et poussée ; cette note est mise à jour dans le même commit.
- Un agent coupé par la limite n'est pas relancé pour finir un reste : la session principale finit à partir du travail sauvegardé.
- Bancs : `node essais/bancs.mjs` ; la CI GitHub Actions (`.github/workflows/bancs.yml`, quatre tâches) passe aussi tous les bancs à chaque poussée sur `main`, `claude/**` et `gemini/**` (hors docs) : la lire avant de relancer un passage complet ici.
- Pas de travail lourd dans l'heure qui précède ses routines (Veille 7 h 40, CRA de la semaine le vendredi à midi).
- À décider et risques du chantier F : `suite-mails.md` (dont la structure de `jours.json` pour le dépôt du CRA signé par Hermes) ; le dépôt du CRA signé : `suite-cra-signe.md`.

## État au 17/12/2026 (Codex, branche `codex/colissimo-codes`)

**Commandes, version 0.202.0**. Correction des expéditeurs Colissimo, du rapprochement par contenu et de la lecture des codes. Le banc mobile avec le serveur local et Gmail fictif vérifie la présentation du code au clic. L’installation sur le serveur privé et la lecture des vrais avis restent à vérifier.
- Dernier état serveur documenté en 0.201.1 avec Panier 1.28.1. La 0.201.2 est fusionnée. Conserver le suivi des demandes 25 et 28 dans `docs/demandes-serveur-en-attente.md` et des connexions aux moteurs IA après la demande 28.
