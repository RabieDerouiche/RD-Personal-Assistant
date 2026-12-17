# Travail en cours : à reprendre, pas à refaire

Sa remarque du 26/11/2026. **Un chantier à la fois ; chaque chantier fini est fusionné et poussé avant le suivant.**

**Un seul « État » ici, court.** À chaque étape finie, il est **remplacé** (pas empilé : ce fichier se relit à chaque reprise) ; l'ancien part en tête de `docs/en-cours/archives.md`. Les états du 26/11 au 2/12 à midi y sont, texte inchangé.

## Méthode pour ne rien reperdre (sa demande du 27/11/2026)

- Chaque étape finie est commitée et poussée ; cette note est mise à jour dans le même commit.
- Un agent coupé par la limite n'est pas relancé pour finir un reste : la session principale finit à partir du travail sauvegardé.
- Bancs : `node essais/bancs.mjs` ; la CI GitHub Actions (`.github/workflows/bancs.yml`, quatre tâches) passe aussi tous les bancs à chaque poussée sur `main`, `claude/**` et `gemini/**` (hors docs) : la lire avant de relancer un passage complet ici.
- Pas de travail lourd dans l'heure qui précède ses routines (Veille 7 h 40, CRA de la semaine le vendredi à midi).
- À décider et risques du chantier F : `suite-mails.md` (dont la structure de `jours.json` pour le dépôt du CRA signé par Hermes) ; le dépôt du CRA signé : `suite-cra-signe.md`.

## État au 17/12/2026 (Claude ; branche `claude/cool-feynman-fcu53k`)

**Chantier : Claude, ChatGPT ou Gemini au choix, pour tout l'écosystème (0.201.0 ; Panier 1.28.0).**
- *Fusionné dans main* (PR #528, `489c7e0` ; Panier : PR 38 de son dépôt) : `jarvis-os/server/moteurs.mjs`, aiguillage dans `server.mjs`, onglet Réglages › IA (v17.16), commande root `ia-basculer` et son installeur, skill `moteurs-ia`. Détail : `docs/jarvis-os.md`, 0.201.0. Bancs verts : `moteurs`, `ia`, `ia-basculer`, `agents`, `server`, `skills`.
- *Reste* : le compte rendu de la demande au serveur, envoyée le 17/12 à 14 h 50 (`docs/demandes-serveur-en-attente.md`, nᵒ 26) : installer Codex et agy, poser `ia-basculer`, vérifier les options des deux programmes et ce que Nod et OpenBot savent faire ; puis ses connexions (Réglages › IA › Connecter ; les comptes de la mémoire, du portail et de Panier à part).
- *Pas vérifié* : voir la skill `moteurs-ia`, « Ce qui n'est pas vérifié ».
- La demande nᵒ 25 (0.194.0) : voir son état dans `docs/demandes-serveur-en-attente.md`.

