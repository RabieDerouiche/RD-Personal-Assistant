# Travail en cours : à reprendre, pas à refaire

Sa remarque du 26/11/2026. **Un chantier à la fois ; chaque chantier fini est fusionné et poussé avant le suivant.**

**Un seul « État » ici, court.** À chaque étape finie, il est **remplacé** (pas empilé : ce fichier se relit à chaque reprise) ; l'ancien part en tête de `docs/en-cours/archives.md`. Les états du 26/11 au 2/12 à midi y sont, texte inchangé.

## Méthode pour ne rien reperdre (sa demande du 27/11/2026)

- Chaque étape finie est commitée et poussée ; cette note est mise à jour dans le même commit.
- Un agent coupé par la limite n'est pas relancé pour finir un reste : la session principale finit à partir du travail sauvegardé.
- Bancs : `node essais/bancs.mjs` ; la CI GitHub Actions (`.github/workflows/bancs.yml`, quatre tâches) passe aussi tous les bancs à chaque poussée sur `main`, `claude/**` et `gemini/**` (hors docs) : la lire avant de relancer un passage complet ici.
- Pas de travail lourd dans l'heure qui précède ses routines (Veille 7 h 40, CRA de la semaine le vendredi à midi).
- À décider et risques du chantier F : `suite-mails.md` (dont la structure de `jours.json` pour le dépôt du CRA signé par Hermes) ; le dépôt du CRA signé : `suite-cra-signe.md`.

## État au 4/12/2026, soir (Claude ; branche `claude/sleepy-dijkstra-3ymd0n`)

**Revue de l'ensemble et équipe de bots dans OpenBot** (sa demande : des bots spécialisés pour la recherche interactive).
- Fait : relecture d'OpenBot 0.84.0 (`docs/openbot.md`, dernière section) : **le connecteur JARVIS se donne agent par agent depuis
  OpenBot 0.69.0** (la doc disait le contraire), mais ce n'est pas un mur (même compte Unix, lecture partout). Instructions
  corrigées (table des skills : Iris et Kairos remplacés ; crédits suivis par OpenBot ; skill `brief`) ; skill `openbot` à jour.
- À faire, après son QCM : consignes des bots spécialisés (`jarvis-os/openbot/bots/`), puis, s'il le veut, un profil de jeton
  JARVIS « recherche » (préférences en lecture, propositions avec son accord, aucun mail).
- Toujours ouvert : notification « Mail parti » absente sur l'iPhone ; refus des bornes d'envoi non gardés dans JARVIS ; retrait
  de MausBot demandé au serveur (en tête de `docs/demandes-serveur-en-attente.md`) ; OpenBot 0.84.0 à relire avant d'y passer.
