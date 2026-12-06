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
- Fusionné (#429). Garde et verrou posés sur le serveur (20 h 16, `docs/openbot.md`, fin). Essai du verrou réussi (les deux lectures
  refusées). Consignes des bots raccourcies sous 2000 caractères (limite du champ de l'app). 0.162.0 (5/12) : 10 jetons fixes au plus (la création du 4e bot butait sur 6) ; à fusionner une fois les bancs verts, puis « Mettre à jour » dans JARVIS. Assistant d'OpenBot : plus de web, renommé « Assistant » (#434, #435). Reste : la création des bots et des jetons « recherche »
  (marche à suivre complète donnée dans la session) ; l'import des souvenirs de Grok Bot ; le premier tour d'OpenBot sans erreur de réglages.
- 5/12, soir : skills métier des bots (`jarvis-os/openbot/skills/`, fusionnées, #438) ; OpenBot 0.85.0 sur le serveur (21 h 14,
  `docs/openbot.md`, fin : premier tour à la Veille du 6/12 ; mémoire à 1,8 Go sur 2 Go à surveiller) ; JARVIS 0.163.0 : le bot
  Achats propose un produit dans Prix (« Proposée »), il choisit Suivre ou Écarter dans Achats (`docs/jarvis-os.md`, 0.163.0) ;
  recherche sur la voix d'OpenBot (réponse dans la session).
- 5/12, nuit : JARVIS 0.164.0 : les nouvelles versions d'OpenBot, Nod et Hermes notifiées avec leurs nouveautés (`versions.mjs` ;
  Équipe › « Versions des agents ») ; l'installation reste manuelle (relecture par Claude Code).
- 6/12 : « Partager vers un bot » : chaque consigne d'OpenBot dit ce qu'elle fait d'un contenu partagé sans message (`docs/openbot.md`,
  6/12) ; canal « Demandes » (4 bots, Recherche en agent principal, sans l'Assistant) et « près de moi » pour Sorties ;
  à recoller dans l'app et canal à créer sur l'iPhone ; banc du kit vert (72).
- Toujours ouvert : notification « Mail parti » absente sur l'iPhone ; jeton « MausBot » à suspendre dans JARVIS.
