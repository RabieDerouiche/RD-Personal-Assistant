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

**Équipe de bots spécialisés dans OpenBot** (voyage, sorties, achats, recherche web, Atelier en lecture seule).
- Fusionné (#427) : JARVIS 0.161.0, profil de jeton « recherche » (`docs/jarvis-os.md`, 0.161.0), consignes des quatre bots.
- Fait ensuite (même version, à fusionner) : envoi durci (une réponse à une adresse jamais écrite attend son oui, même dans un fil) ;
  garde des routines d'OpenBot (`jarvis-os/openbot/garde.sh`, avis par JARVIS) ; consigne de l'Atelier ; docs, skills.
- Serveur : MausBot retiré (18 h 31) ; lectures du verrou faites (`docs/openbot.md`, fin : OpenBot tourne en 0.83.0).
- Fusionné (#429). Demande « garde et verrou, phase 2 » envoyée au serveur (en tête de `docs/demandes-serveur-en-attente.md`) ; essai du
  verrou par lui dans l'app ; marche à suivre de l'import des souvenirs de Grok Bot donnée dans la session.
- Toujours ouvert : notification « Mail parti » absente sur l'iPhone ; jeton « MausBot » à suspendre dans JARVIS.
