# Pages surveillées (JARVIS OS 0.152.0)

Son choix du QCM du 2/12/2026 : « changedetection.io ». Plan « Nod + outils » du 3/12 : « sans navigateur d'abord ».

## Ce que ça fait

- Il donne l'adresse d'une page dans JARVIS (Espaces › Pages).
- changedetection.io, sur son serveur, la relit toutes les 6 heures, **sans navigateur** (simple requête HTTP).
- JARVIS lui demande toutes les 15 minutes ce qui a changé ; il garde les lignes ajoutées (5 de 200 caractères au plus) et le nombre de lignes retirées, et envoie **une notification par changement** (« Page surveillée : … », ouvre `/#pages`).
- Sans IA, sans forfait.
- Limite connue : une page qui se construit en JavaScript peut ne rien montrer. Le navigateur (Playwright) n'est pas installé exprès : plus lourd ; à ajouter seulement si une page qu'il veut suivre en a besoin.

## Où est quoi

| Quoi | Où |
|---|---|
| Serveur de JARVIS | `jarvis-os/server/pages.mjs` (routes `/api/pages`, `/api/pages/ajouter`, `/api/pages/retirer` ; `tic` toutes les minutes, un passage toutes les 15) |
| Kit | `jarvis-os/changedetection/install.sh` (`installer`, `etat`, `essai`, `desinstaller`), `versions.conf` (image ghcr.io figée par empreinte, port 5055) |
| App | vue `pages` et tuile d'Espaces dans `essais/jarvis-os-maquette/index.html` (bloc 0.152.0), `JarvisServeur.pages` |
| Bancs | `jarvis-os/server/tests/pages.test.mjs`, `server.test.mjs` (contrôle 0.152), app segment 152 et 86 |
| Données | `pages.json` (600) dans le dossier de données de JARVIS ; le volume docker `jarvis-changedetection` |

## Garde-fous

- Adresse http(s), 500 caractères au plus, sans identifiants, **publique** (`adresseSure` : ni nom local, ni IP privée derrière le nom) ; 30 pages au plus ; pas de doublon.
- Conteneur lié à 127.0.0.1 seulement, 384 Mo au plus, 2 lecteurs.
- La clé de l'API de changedetection.io : générée par lui, lue par le kit dans ses réglages, écrite dans `/etc/jarvis-changedetection/jarvis.env` (root, 600), donnée à JARVIS par un drop-in systemd (`EnvironmentFile`) ; jamais dans le dépôt, jamais rendue par une route.
- Ce que la page contient est une **donnée** : montré tel quel (texte, jamais du HTML), coupé, jamais donné à une IA ni exécuté.
- Aucun outil MCP : ni Nod, ni Hermes, ni Claude du serveur n'y ont accès ; rien dans la mémoire.

## Installer (demande groupée à la session du serveur)

`bash /root/rd/jarvis-os/changedetection/install.sh installer`, puis `systemctl restart jarvis`. Détail et retour arrière : `docs/demandes-serveur-en-attente.md`.

## Vérifié / pas vérifié

- Vérifié sur le vrai conteneur (image 0.71.1, dans la session de développement) : la clé dans `changedetection.json`, l'en-tête `x-api-key` (403 sans), `POST/GET/DELETE /api/v1/watch`, `/history`, `/history/{ts}` en texte, les pages d'exemple créées au premier démarrage.
- Pas vérifié : un vrai changement de page relevé de bout en bout (le conteneur d'essai ne sortait pas sur Internet).
