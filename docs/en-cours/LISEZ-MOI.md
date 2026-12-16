# Travail en cours : à reprendre, pas à refaire

Sa remarque du 26/11/2026. **Un chantier à la fois ; chaque chantier fini est fusionné et poussé avant le suivant.**

**Un seul « État » ici, court.** À chaque étape finie, il est **remplacé** (pas empilé : ce fichier se relit à chaque reprise) ; l'ancien part en tête de `docs/en-cours/archives.md`. Les états du 26/11 au 2/12 à midi y sont, texte inchangé.

## Méthode pour ne rien reperdre (sa demande du 27/11/2026)

- Chaque étape finie est commitée et poussée ; cette note est mise à jour dans le même commit.
- Un agent coupé par la limite n'est pas relancé pour finir un reste : la session principale finit à partir du travail sauvegardé.
- Bancs : `node essais/bancs.mjs` ; la CI GitHub Actions (`.github/workflows/bancs.yml`, quatre tâches) passe aussi tous les bancs à chaque poussée sur `main`, `claude/**` et `gemini/**` (hors docs) : la lire avant de relancer un passage complet ici.
- Pas de travail lourd dans l'heure qui précède ses routines (Veille 7 h 40, CRA de la semaine le vendredi à midi).
- À décider et risques du chantier F : `suite-mails.md` (dont la structure de `jours.json` pour le dépôt du CRA signé par Hermes) ; le dépôt du CRA signé : `suite-cra-signe.md`.

## État au 16/12/2026 (Claude ; branche `claude/quirky-archimedes-y1kxxn`)

**Chantier : la note de frais de la box de décembre, pas créée (0.194.0).**
- *Constat (lecture du serveur, 16/12)* : préparée le 15/12 (facture de l'espace client, à blanc), validée par lui le 16/12 ; `ndf-auto` a lancé la création à 15 h 29 UTC ; Hermes du portail coupé à 15 h 36 (« Gateway disconnected; turn outcome is unknown », 21 actions de lecture, rien rempli ni cliqué ; passerelle au-dessus de son budget de mémoire, charge à 11). Le compte rendu « echec » a effacé son oui et rien ne permettait de relancer.
- *Fait sur le serveur (son oui, session « Serveur JARVIS 5 »)* : la ligne `box 2026-12` retirée de `/var/lib/hermes-portail/ndf/tentees.txt` (copie `/root/tentees.txt.avant-box-20261216`). Sans effet seule : JARVIS n'avait plus son oui.
- *Fait dans le dépôt (0.194.0)* : « Réessayer la création » dans JARVIS pour une note en échec ; une tentative par oui côté portail. Détail : `docs/jarvis-os.md`, 0.194.0.
- *Reste* : fusion dans `main` (CI verte), puis la demande au serveur (`docs/demandes-serveur-en-attente.md`, nᵒ 25), puis son appui sur « Réessayer la création » et la lecture du résultat (`creee` ou `deja`).
- *Vu en passant (non traité)* : la session du serveur était déconnectée depuis le 15/12 (connexion Claude de root expirée ; refaite par lui le 16/12) ; connexion Claude de `jarvis` jusqu'au 21/12, de `memoire` jusqu'au 30/12 ; copie chiffrée du coffre du second cerveau arrêtée au 1/12 ; 28 paquets à mettre à jour (8 de sécurité) et un redémarrage en attente ; `hermes-portail-essai` resté « failed » dans systemd.
