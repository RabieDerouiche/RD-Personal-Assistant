---
name: codex-serveur
description: Tenir « Serveur Codex » (depuis le 17/12/2026) — Codex (ChatGPT) second administrateur du serveur de JARVIS, en root, lancé sur le serveur par « codex remote-control » (service codex-rc) et piloté depuis l'espace Codex de l'app ChatGPT, comme « Serveur JARVIS » l'est depuis l'app Claude ; le verrou et le journal partagés avec Claude, son AGENTS.md, le dossier de transmission. Utiliser pour « Serveur Codex », « Codex administrateur », « codex-rc », « remote-control de Codex », une demande à faire par Codex sur le serveur.
---

# Serveur Codex

**Rôle (installé le 17/12/2026 à 22 h 38 ; iPhone relié par code le 19/12, demande nᵒ 38, constaté le 21/12/2026)** : le pendant de « Serveur JARVIS »
pour Codex. Codex tourne sur le serveur, en root, dans `/root/serveur` ; `codex remote-control` (CLI 0.178.0, expérimental) le
signale au compte ChatGPT de root, et le serveur doit apparaître dans l'espace Codex de l'app ChatGPT. Sur l'abonnement ChatGPT de
root, jamais une clé d'API.

## Où sont les pièces

| Quoi | Où |
|---|---|
| Kit (service `codex-rc`, dossier partagé, verrou dans le CLAUDE.md du serveur) | `jarvis-os/codex-serveur/install.sh`, banc `node essais/bancs.mjs codex-serveur` |
| Ses règles provisoires (posées si aucun AGENTS.md n'est là) | `jarvis-os/codex-serveur/AGENTS.md` |
| Demande au serveur (dossier de transmission, connexion de root, installation) | `docs/demandes-serveur-en-attente.md`, nᵒ 30 |
| Le premier administrateur, Claude | skill `serveur-jarvis` |

## Comment ça marche

- Un seul dossier pour les deux administrateurs, `/root/serveur` : `CLAUDE.md` (Claude), `AGENTS.md` (Codex), `VERROU` (qui
  modifie, quand, quoi ; l'autre reste en lecture seule), `journal-admin.md` (une ligne signée par action).
- Mes sessions ne peuvent pas lui écrire (les messages entre sessions sont propres à Claude) : une demande pour lui s'écrit dans
  `docs/demandes-serveur-en-attente.md` (« à Serveur Codex »), il la lit dans `/root/rd` quand le propriétaire la lui nomme.
- La connexion de root (`codex login --device-auth`) est à lui seul : ni partagée par `ia-partager`, ni copiée.
- Le compte ChatGPT doit avoir la double authentification : sans elle, l'inscription du serveur est refusée (« HTTP 403
  Multi-factor authentication required », vu le 17/12 ; le journal de `codex-rc` ne dit que « connection is errored »).
- **Mode du service (20/12/2026)** : `codex-rc` lance le démon (`codex remote-control start`, unité oneshot, arrêt par
  `codex remote-control stop`). L'ancien `--no-daemon` ne crée pas la socket `/root/.codex/app-server-control/app-server-control.sock`,
  et `pair` échoue (« failed to connect … No such file or directory », vu le 17 et le 20/12). Essayé ici en 0.178.0, sans compte : la
  socket apparaît et `pair` atteint le démon (« unavailable until enrollment completes », attendu sans connexion). Le démon n'est
  pas relancé s'il tombe (oneshot) : `install.sh etat` le montre.
- **Liaison de l'iPhone** : le serveur ne propose pas de QR code ; Serveur JARVIS lance `codex remote-control pair` (code de courte
  durée, service en marche), puis, dans l'app ChatGPT (même compte et même espace de travail que `codex login status`), Codex,
  ajouter un ordinateur, appairer à la main au lieu du QR code. Chemin décrit par un guide tiers (exe.dev, 31/10/2026), pas par
  OpenAI ; fait ainsi le 19/12/2026 (demande nᵒ 38, démon en 0.178.0) et constaté le 21/12 : l'iPhone est relié, le serveur
  apparaît dans l'espace Codex. Après une mise à jour de l'app, l'appairage peut sauter : on le refait.
- **Pas de connexion SSH depuis l'app** (relu le 19/12/2026) : la doc d'OpenAI (« Remote connections ») fait ajouter un hôte SSH
  depuis l'app de bureau (macOS, Windows), le téléphone passant par cette machine, qui doit rester allumée ; l'ajout SSH de l'app
  iPhone existe mais des tickets ouverts le disent instable vers Linux (« The network connection was lost », amorçage fragile).
  Il ouvrirait en plus un second accès root (une clé dans l'app, SSH à exposer), à côté de `codex-rc` qui n'ouvre aucun port.

## Ce qui n'est pas vérifié (à lire sur le serveur avant d'y croire)

- Qu'une commande lancée depuis l'iPhone aboutisse sur le serveur : l'appairage par code est fait et le serveur apparaît dans
  l'app (21/12/2026), mais aucun travail n'y a encore été mené de bout en bout.
- Le mode d'accord des commandes (chaque commande demandée sur le téléphone ?) et le bac à sable choisi pour root.
- Vérifié le 17/12 : `codex login status` répond « Logged in using ChatGPT » (connexion de root en 600).

## Garde-fous

- Root, comme `jarvis-rc` : le verrou et le journal ne sont pas une option. Kits depuis `/root/rd`, jamais `/opt/rd`.
- Jamais `OPENAI_API_KEY` ni `CODEX_API_KEY` (retirées par l'unité). Jamais de secret dans le dépôt, le journal ou une réponse.
- Retour arrière : `install.sh retirer --oui` (garde la connexion de root, AGENTS.md et le journal).

## Tenir cette skill

Dans le même commit que tout changement de son kit, de ses règles ou de son état (installé, essai depuis l'iPhone, arrêt) ; et
quand un point « pas vérifié » l'est (date et ce qui a été lu). Banc : `node essais/bancs.mjs skills`.
