---
name: moteurs-ia
description: Tenir le choix d'IA de l'écosystème (depuis le 17/12/2026, JARVIS 0.201.0) — Claude, ChatGPT par le programme Codex ou Gemini par Antigravity (agy), chacun sur son abonnement, choisis dans Réglages › IA de l'app, par usage, avec modèles, efforts et garde-fous ; la commande root à liste fermée ia-basculer qui fait suivre la mémoire et Hermes du portail ; Panier qui lit le même choix. Utiliser pour « passer à ChatGPT », « revenir à Claude », « Codex », « agy », « modèle », « effort », « abonnement », une connexion d'IA sur le serveur, ou une panne d'un moteur autre que Claude.
---

# Moteurs d'IA : Claude, ChatGPT, Gemini

**Rôle (au 17/12/2026)** : passer de l'abonnement Claude à l'abonnement ChatGPT ou Google depuis JARVIS, appliqué à tout
l'écosystème, avec la main sur les modèles, les efforts et les garde-fous ; une commande root à liste fermée pour le reste du
serveur ; Gemini jusqu'au 1er janvier (fin de l'AI Pro) ; Panier suit, pour les mêmes usages. Ses choix : la mémoire
(`memoire_rappeler`, « moteurs d'IA »), jamais ce dépôt. **Toujours par les abonnements, jamais par une clé
d'API facturée** (les variables `OPENAI_*`, `CODEX_API_KEY`, `GEMINI_API_KEY`, `GOOGLE_*` sont retirées comme `ANTHROPIC_*`).

## Où sont les pièces

| Quoi | Où |
|---|---|
| Le module (fournisseurs, paliers, efforts, usages, garde-fous, connexion) | `jarvis-os/server/moteurs.mjs`, banc `node essais/bancs.mjs moteurs` |
| Le branchement (runClaude, discussion, page, routes `/api/moteurs`) | `jarvis-os/server/server.mjs` |
| L'écran Réglages › IA | `essais/jarvis-os-maquette/index.html` (`iaCard`), banc `node essais/bancs.mjs ia` (iPhone simulé) |
| La commande root (mémoire, Hermes du portail) et son installeur | `jarvis-os/agents/ia-basculer`, `jarvis-os/agents/ia-installer.sh`, banc `node essais/bancs.mjs ia-basculer` |
| Le partage de la connexion de JARVIS (0.201.1) | `jarvis-os/agents/ia-partager`, même banc |
| Faux programmes des bancs | `jarvis-os/server/tests/fake-moteur.mjs` |

## Comment ça marche

- JARVIS garde le choix (`moteurs.json`, 600) et écrit le fichier de l'écosystème (`/var/lib/jarvis-ia/ecosysteme.json`, 644,
  rien de secret). Une unité `path` de root le voit changer et lance `ia-basculer`, qui ne sait faire que : la mémoire
  (fournisseur et modèle de son LLM), Hermes du portail (bloc `model:` et domaines OpenAI permis), Hermes des routines (0.202.0 :
  blocs `model:` et `cron:` de `/etc/hermes/config.yaml`). OpenBot et Nod : état seulement.
- Relais (0.202.0) : un refus durable du moteur principal (connexion refusée, abonnement fini), confirmé par une demande d'essai,
  fait tout passer seul sur le relais choisi dans Réglages › IA, avec une notification ; jamais pour une panne passagère ni une
  limite d'usage ; jamais de retour seul (`moteurs.mjs`, `echec`, `refusDurable`).
  Panier relit le fichier avant chaque demande. Le compte rendu de root : `/var/lib/jarvis-ia/etat.json`, montré dans Réglages › IA.
- Connexion : **une seule fois par abonnement**, bouton « Connecter » de Réglages › IA (lien et code ; pour ChatGPT, autoriser
  d'abord la connexion par code d'appareil dans les réglages de sécurité de ChatGPT). `ia-partager` (root) la donne aux comptes des
  outils : Claude par un jeton d'un an (`claude setup-token`, vérifié par JARVIS ; systemd le passe à Panier, et à la mémoire dans sa
  variable `HINDSIGHT_API_LLM_API_KEY` seulement quand elle est sur Claude ; le lanceur du portail à Hermes) ; ChatGPT par une copie SANS jeton de renouvellement (seul JARVIS renouvelle : entretien horaire) ; Gemini par
  une copie. Un seul sens, toujours : rien n'est repris d'un autre compte. Lectures et écritures en tant que le compte (`runuser`).
- Codex : `codex exec --json`, messages entiers (pas mot à mot : la voix démarre plus tard qu'avec Claude). agy : `agy -p
  --output-format stream-json`, réglages d'espace dans `.agents/`.

## Ce qui n'est pas vérifié (à lire sur le serveur avant d'y croire)

- Les clés `-c` exactes de Codex (recherche web, crochets, jeton du connecteur) ; les noms de modèles d'agy (`agy models`) ; le
  format des fichiers `.agents/` et des permissions d'agy ; le trousseau d'agy sans session graphique.
- Nod et l'abonnement ChatGPT : seul un article tiers le dit. OpenBot et Codex : son README le dit (« local Codex App Server »).
- Les textes exacts d'erreur de Claude, Codex et agy quand l'abonnement est fini (le relais reconnaît les formes connues : jeton
  expiré, 401, « please run /login », abonnement fini) ; que Hermes 0.23.3 accepte `openai-codex` pour ses routines (`cron`).
- OpenBot : où il garde son choix de fournisseur (demande au serveur nᵒ 29) ; tant que ce n'est pas lu, il se change dans son app.
- Aucun plafond de dépense par appel chez Codex et agy (le garde-fou « budget » de Claude n'a pas d'équivalent).
- Partage : que Codex accepte une copie au jeton de renouvellement vide et à `last_refresh` dans le futur ; la durée du jeton d'accès
  de ChatGPT (`partage.json`, `expire`) ; que les deux fichiers de connexion d'agy (relevés sur le serveur le 17/12/2026) suffisent dans un autre compte ; que Google ne fasse pas tourner le jeton de renouvellement d'agy ; que la mémoire accepte le jeton de Claude par `HINDSIGHT_API_LLM_API_KEY` ; que le jeton de
  `claude setup-token` marche avec Hermes (des erreurs 401 ont été signalées par d'autres en 2026) ; où Hermes lit la connexion Codex.

## Garde-fous

- Jamais de proxy tiers qui imite le client officiel pour revendre un abonnement (risque de fermeture du compte). Gemini ne sert
  jamais de modèle brut à une autre boucle d'agent (les conditions d'Antigravity l'interdisent) : seulement agy lui-même.
- `ia-basculer` reste une liste fermée : un outil de plus = du code relu, un banc, pas une option du fichier.
- Le fichier de l'écosystème est une donnée : root le valide (`python3 -I`) et refuse un lien symbolique.

## Tenir cette skill

Mets-la à jour dans le même commit que tout changement de `moteurs.mjs`, de `ia-basculer` ou de Réglages › IA, et quand un point
« pas vérifié » l'est (date et ce qui a été lu).
