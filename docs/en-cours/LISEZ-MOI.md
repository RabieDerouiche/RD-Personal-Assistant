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

**Trafic (0.202.0, Codex)** — Choix du sens, détail des véhicules et itinéraires locaux. Voir `docs/journal-jarvis.md`. Déploiement et contrôle sur le flux PRIM du serveur à confirmer.

**Chantier : Claude, ChatGPT ou Gemini au choix, pour tout l'écosystème (0.201.2 ; Panier 1.28.1).**
- *Sur le serveur* : 0.201.1 et Panier 1.28.1 (demande nᵒ 27 faite le 17/12). Elle a montré trois défauts, corrigés en 0.201.2 : le bac à sable de Codex interdit par le durcissement de JARVIS, le mauvais fichier de connexion d'agy, la variable du jeton Claude de la mémoire. Détail : `docs/jarvis-os.md`, 0.201.2.
- *Reste* : 0.201.2 fusionnée (PR #532) ; compte rendu de la demande nᵒ 28, envoyée le 17/12 (`docs/demandes-serveur-en-attente.md`), puis ses connexions (Réglages › IA, une par abonnement). ChatGPT et Gemini ne se connectent qu'après la nᵒ 28 ; Claude peut l'être avant.
- *Pas vérifié* : voir la skill `moteurs-ia`, « Ce qui n'est pas vérifié ».
- La demande nᵒ 25 (0.194.0) : voir son état dans `docs/demandes-serveur-en-attente.md`.

