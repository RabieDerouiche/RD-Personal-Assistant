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

**Chantier : Claude, ChatGPT ou Gemini au choix, pour tout l'écosystème (0.201.1 ; Panier 1.28.1).**
- *Sur le serveur* : 0.201.0 (demande nᵒ 26 faite le 17/12 : Codex et agy installés pour tous les comptes, `ia-basculer` posé ; deux écarts du kit corrigés en 0.201.1).
- *0.201.1* : une connexion par abonnement, faite une fois dans Réglages › IA, que root (`ia-partager`) donne aux autres comptes ; `ia-basculer` ne réécrit plus un fichier déjà bon ; le kit donne à JARVIS le droit d'écrire dans `/var/lib/jarvis-ia`. Détail : `docs/jarvis-os.md`, 0.201.1. Bancs verts : `moteurs`, `ia`, `ia-basculer`, `agents`, `server`, `skills`.
- *Fusionné* : 0.201.1 (PR #530, `75d85e6`) et Panier 1.28.1 (PR 39 de son dépôt).
- *Reste* : le compte rendu de la demande nᵒ 27, envoyée le 17/12 (`docs/demandes-serveur-en-attente.md`), puis ses trois connexions (Réglages › IA › Connecter, une par abonnement).
- *Pas vérifié* : voir la skill `moteurs-ia`, « Ce qui n'est pas vérifié ».
- *Aussi (17/12, autre session)* : Codex second administrateur du serveur (root, piloté par l'espace Codex de ChatGPT via un ordinateur hôte en SSH). Fait : rien sur le serveur ; demande nᵒ 28 (dossier de transmission) prête dans `docs/demandes-serveur-en-attente.md`. Reste : l'envoyer, puis l'accès SSH de Codex, `AGENTS.md` posé, verrou et journal, skill `codex-serveur`.
- La demande nᵒ 25 (0.194.0) : voir son état dans `docs/demandes-serveur-en-attente.md`.

