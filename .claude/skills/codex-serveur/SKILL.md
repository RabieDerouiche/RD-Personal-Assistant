---
name: codex-serveur
description: Tenir « Serveur Codex » (depuis le 17/12/2026) — Codex (ChatGPT) second administrateur du serveur de JARVIS, en root, lancé sur le serveur par « codex remote-control » (service codex-rc) et piloté depuis l'espace Codex de l'app ChatGPT, comme « Serveur JARVIS » l'est depuis l'app Claude ; le verrou et le journal partagés avec Claude, son AGENTS.md, le dossier de transmission. Utiliser pour « Serveur Codex », « Codex administrateur », « codex-rc », « remote-control de Codex », une demande à faire par Codex sur le serveur.
---

# Serveur Codex

**Rôle (au 17/12/2026 ; pas encore en service)** : le pendant de « Serveur JARVIS » pour Codex. Codex tourne sur le serveur, en
root, dans `/root/serveur` ; `codex remote-control` (CLI 0.178.0, expérimental) le signale au compte ChatGPT de root, et le serveur
doit apparaître dans l'espace Codex de l'app ChatGPT. Sur l'abonnement ChatGPT de root, jamais une clé d'API.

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

## Ce qui n'est pas vérifié (à lire sur le serveur avant d'y croire)

- Que l'app ChatGPT montre un hôte Linux lancé par la CLI : la doc d'OpenAI (« Remote connections », lue le 17/12/2026) ne cite que
  l'app de bureau sur macOS et Windows ; la CLI a pourtant `remote-control start | stop | pair` (code de liaison manuel).
  Essayé sans compte le 17/12 : le service démarre et cherche le relais (« connection is errored » sans connexion).
- Le mode d'accord des commandes (chaque commande demandée sur le téléphone ?) et le bac à sable choisi pour root.
- Le texte exact de `codex login status` (le kit attend « Logged in using ChatGPT »).

## Garde-fous

- Root, comme `jarvis-rc` : le verrou et le journal ne sont pas une option. Kits depuis `/root/rd`, jamais `/opt/rd`.
- Jamais `OPENAI_API_KEY` ni `CODEX_API_KEY` (retirées par l'unité). Jamais de secret dans le dépôt, le journal ou une réponse.
- Retour arrière : `install.sh retirer --oui` (garde la connexion de root, AGENTS.md et le journal).

## Tenir cette skill

Dans le même commit que tout changement de son kit, de ses règles ou de son état (installé, essai depuis l'iPhone, arrêt) ; et
quand un point « pas vérifié » l'est (date et ce qui a été lu). Banc : `node essais/bancs.mjs skills`.
