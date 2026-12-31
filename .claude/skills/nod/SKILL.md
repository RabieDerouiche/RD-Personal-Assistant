---
name: nod
description: Tenir Nod (n8n Labs) sur le serveur de JARVIS — les routines du web (Prix suivis, Sorties du week-end, Veille IA, jeux ailleurs) avec le jeton « Veilleur » de JARVIS, le pont OCP vers l'abonnement Claude, Telegram. Utiliser pour « Nod », une routine du web, son pont OCP, la Veille IA, « Lancer maintenant », une nouvelle tâche web à lui confier.
---

# Nod

**Rôle (au 4/12/2026 ; vérifie dans `docs/nod.md`)** : il fait **les routines du web**, jugé plus sûr sans surveillance (il ne voit
aucun mail : jeton « Veilleur »). Il prend aussi, par décision du 3/12 : pages en JavaScript, projets de voyage (prévenir, jamais
réserver), flux d'actualités, colis des autres transporteurs (JARVIS lui passe le numéro, jamais le mail). Pas de « Nod Travail » :
le courrier est à OpenBot, les portails à hermes-portail. **Depuis la 0.165.0 (6/12/2026)**, JARVIS met en pause chez Nod « Prix suivis »
(aucun produit « Suivi ») et « Jeux, les prix ailleurs » (aucun jeu suivi), et les reprend dès qu'il y a de quoi faire
(`nod-espace.mjs`, `garderAVide` ; `S.nodAVide`) ; une pause posée par lui reste à lui. **Depuis la 0.168.0**, « Jeux, les prix
ailleurs » relève aussi, chaque jour, les cartes PSN France de 50 à 150 € (élément `cartes-psn`) : elle n'est donc plus jamais à vide ;
ses prix passent d'abord par les comparateurs (0.167.0). Après un changement de sa routine : `routines.sh` sur le serveur.

**Moteur (17/12/2026)** : l'abonnement ChatGPT dans Nod n'est confirmé que par un article tiers : à vérifier sur la version installée avant de le proposer ; JARVIS le montre « à vérifier » (Réglages › IA). Détail : skill `moteurs-ia`.

## Avant d'agir

- `docs/nod.md` : décisions, ce qui est installé et où, **garde-fous**, mise en service, état, verdict, Veille IA.
- `docs/searxng.md` si la recherche web est en cause (Nod cherche d'abord par `web_rechercher` de JARVIS).

## Où sont les pièces

| Quoi | Où |
|---|---|
| Installation (version épinglée), retrait | `jarvis-os/nod/install.sh`, `jarvis-os/nod/desinstaller.sh`, `jarvis-os/nod/versions.conf` ; place sur le disque, vieilles images effacées (31/12/2026) : `jarvis-os/nod/menage-images.sh`, banc `nod-images` |
| Liaisons (Claude, Telegram, JARVIS, lancement) | `jarvis-os/nod/relier.sh` (par lui dans Termius, sauf `lancement`) |
| Routines : horaires et textes | `jarvis-os/nod/routines.conf`, `jarvis-os/nod/routines/` (règles communes : `jarvis-os/nod/routines/_commun.md`), posées par `jarvis-os/nod/routines.sh` |
| Veille IA : la liste de ses outils (0.178.0) | `jarvis-os/nod/outils.conf` (lue par `jarvis-os/server/veille-ia.mjs`, rendue à Nod par `digest_deja_dit`) |
| Veille IA : la consigne (ses outils, deux nouveaux outils au plus, une « sortie majeure » au plus depuis la 0.181.0, un seul point par outil pour ses versions depuis la 0.213.0, rien sur une version déjà installée depuis la 0.215.0) | `jarvis-os/nod/routines/digest-ia.md` (à reposer par `routines.sh` quand elle change ; la règle des versions lui arrive aussi par `digest_deja_dit`, effective dès le redémarrage de JARVIS) |
| Pont OCP (fermé par nft) | `jarvis-os/nod/nod-ocp.service`, `jarvis-os/nod/nod-ocp.nft` |
| Banc | `essais/nod/construire.sh` (les images), puis `essais/nod/banc.sh` (en root, à part du lanceur) |

## Comment on change quelque chose

1. Une routine : son texte dans `jarvis-os/nod/routines/`, ce qu'elle a le droit d'écrire dit dans `_commun.md` (le contrôleur
   d'actions de Nod cite ces mots), banc, fusion, puis `routines.sh` sur le serveur (skill `serveur-jarvis`).
2. Un outil neuf de JARVIS n'est vu qu'au passage suivant d'une routine (liste relue toutes les 10 minutes au plus).
3. Mise à jour de Nod ou d'OCP : JARVIS la signale dès sa sortie (notification et Équipe › « Versions des agents », `jarvis-os/server/versions.mjs`, 0.164.0) ; version épinglée, banc, fusion, `install.sh`. **Depuis le 19/12/2026, installée par le serveur lui-même** quand la demande est « prête » dans JARVIS et que le kit n'a changé que sur les lignes de version figée (`jarvis-os/agents/agents-maj`, minuteur de 15 min ; banc `agents-maj`) ; sinon, demande au serveur écrite et son oui. Seules `NOD_VERSION` et `NOD_COMMIT` peuvent changer dans le kit ; OCP et Claude Code restent à la main. Épinglée : **0.11.4** depuis le 26/12/2026 (relue : `docs/nod.md`, « Mise à jour 0.11.4 »). Sans clic ni accord depuis cette date : `docs/jarvis-os-reprise.md`, « Mises à jour des agents », point 0.

## Garde-fous (ne pas défaire sans son QCM)

- Rien hors de 127.0.0.1 (port 4310) ; le pont n'écoute que sur le réseau Docker de Nod et la table nft le ferme à la machine :
  **la clé du pont ne ferme rien seule** (mode multi : requête sans clé servie en « anonyme »).
- Aucune app Composio reliée (Gmail, agenda, Drive de Nod lisent le contenu). Statistiques, retours, traces coupés.
- Cache du pont à `1h` (le `5m` fait refuser des requêtes par l'API).
- Forfait : Nod fait beaucoup d'appels (55 en 2 h le 3/12) ; à surveiller dans JARVIS.

## Tenir cette skill

Dans le même commit que tout changement de ses routines, de ses droits, de sa version ou de son rôle : cette skill et
`docs/nod.md`. Un agent ou un outil ajouté, arrêté ou retiré de son système (quel qu'il soit) : `jarvis-os/nod/outils.conf` dans
le même commit, sinon la Veille IA parle d'un outil qu'il n'a plus ou tait un outil qu'il a. Banc : `node essais/bancs.mjs skills`.
