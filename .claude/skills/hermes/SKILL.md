---
name: hermes
description: Tenir Hermes Agent sur le serveur de JARVIS — surtout hermes-portail (CRA de la semaine et du mois, CRA signé du client, notes de frais, note de télétravail, sur le portail de la société de portage) ; Hermes principal est arrêté depuis le 3/12/2026 (ses routines sont passées à OpenBot et à Nod). Utiliser pour « Hermes », « hermes-portail », « CRA », « note de frais », « télétravail », le coffre du portail, une routine ou une skill d'Hermes, ou pour remettre Hermes principal.
---

# Hermes

**Rôle (au 4/12/2026 ; vérifie dans le dernier « État » de `docs/en-cours/LISEZ-MOI.md`)** :

| Instance | Ce qu'elle fait | Doc |
|---|---|---|
| **hermes-portail** (en service) | CRA de la semaine (vendredi midi) et du mois, CRA signé du client (déposé après son oui dans JARVIS), notes de frais (abonnement Claude, box, forfait mobile depuis le 18/12/2026), note de télétravail (dernier jour du mois) | `docs/hermes-portail.md` |
| **Hermes principal** (arrêté le 3/12/2026, 0.158.0, et Telegram avec lui) | Veille, Réveil, Bilan sont à OpenBot ; Prix suivis, Sorties, Veille IA à Nod. Ses copies de routines restent en pause dans `jarvis-os/hermes/routines.conf` (gardées pour les noms) | `docs/hermes.md`, `docs/hermes-deroule.md` |

Ne relance aucune routine d'Hermes principal sans sa demande. Le nom du portail, son adresse et ses hôtes ne vont jamais dans le dépôt.

**Moteur (17/12/2026)** : Hermes du portail suit le choix de Réglages › IA de JARVIS (Claude ou ChatGPT par Codex ; Gemini demanderait AI Ultra) : `ia-basculer` réécrit son bloc `model:` et ses domaines permis. Détail : skill `moteurs-ia`.

## Avant d'agir

- hermes-portail : `docs/hermes-portail.md` (« Ce que c'est », « Son dossier n'est pas `~/.hermes` », « La clé en mémoire »,
  « Le CRA signé du client », « La note de frais de télétravail », « Le forfait mobile », « Durcissement », « État »).
- Ce qu'Hermes a le droit de faire : toujours par les outils du serveur MCP de JARVIS (`docs/hermes-deroule.md`).

## Changer une skill ou une routine

1. Tout se change dans le dépôt, jamais à la main sur le serveur : skills du portail dans `jarvis-os/hermes/portail/skills/`,
   commande `jarvis-os/hermes/portail/hermes-portail`, minuteries `hermes-portail-*.timer` ; pour Hermes principal :
   `jarvis-os/hermes/routines.conf`, `jarvis-os/hermes/skills/jarvis/`, `jarvis-os/hermes/SOUL.md`,
   `jarvis-os/hermes/politique.yaml`.
2. Un pouvoir nouveau est d'abord un outil du serveur MCP de JARVIS (`jarvis-os/server/server.mjs`, profil « exécutant »), avec
   son test, puis son nom dans `jarvis-os/hermes/politique-jarvis.yaml`. Jamais de terminal, de fichiers ni de jeton Google chez
   Hermes sans sa décision par QCM.
3. Bancs : `node essais/bancs.mjs portail` (et les petits bancs d'Hermes : `ordres`, `relance`, `garde`, `routines-conf`, `note`,
   `lancer`). Puis fusion dans `main`.
4. Sur le serveur : skill `serveur-jarvis` (`git -C /root/rd pull`, le kit lancé **depuis `/root/rd`**, root n'écrit rien dans le
   dossier de l'agent : celui du portail est `/home/hermes-portail/hermes/`). Puis l'état dans `docs/hermes-portail.md`.

## Nouvelle version

JARVIS la signale dès sa sortie (notification et Équipe › « Versions des agents », `jarvis-os/server/versions.mjs`, 0.164.0). On ne l'installe qu'après relecture : version et empreinte de l'installeur figées dans `jarvis-os/hermes/install.sh`, banc, puis la skill `serveur-jarvis`.

**Hermes v1.1.3 : au kit le 2/1/2027** (`2973aca`, plugin `8fc7b92` v0.5.14), en service après la demande nᵒ 50 (le serveur passe directement de la 1.0.7 à elle). Relu : l'installeur coupe un téléchargement qui cale et refait un clone complet si le premier échoue, ni hôte ni sudo nouveau ; réglages de la version 61 à 69 (voix, collage, modèles retirés : rien qui touche le portail) ; aucune extension nouvelle posée d'office ; règles d'accord inchangées. Le navigateur **perd** `page_list`, `click_ref` et `fill_ref` de la 1.1.2 (retirés par Hermes) : ne pas les citer dans une skill du portail. Plugin : une réponse qui s'arrête en route échoue après 180 s au lieu de 900 ; il confirme que `extra_usage: stop` refuse un jeton d'un an (le kit met « notify » quand `jeton-an` est posé).

**Hermes v1.1.2 : au kit le 29/12/2026** (`d877855`, plugin `1e834f0` v0.5.11), en service après la demande nᵒ 46. Relu : l'installeur ne change que l'affichage de la progression et le téléchargement par lots ; réglages toujours en version 61 ; mêmes jeux d'outils ; le navigateur gagne `page_list`, `click_ref`, `fill_ref` (les anciennes aides restent). Il peut proposer de répéter une tâche finie : pas dans un passage sans personne, et l'outil des tâches planifiées est coupé. Plugin : réponses gardées quand Claude Code s'arrête mal, attente pendant une mise à jour, clés d'autres services retirées de l'environnement.

**Hermes v1.1.1 : au kit le 26/12/2026** (`4f19896`, plugin `4ee5f2e` v0.5.10, Claude Code 2.1.352), en service après la demande nᵒ 45. Relu : installeur identique à celui de la 1.0.7, mêmes jeux d'outils, réglages de la version 59 à 61. Cinq pièges tenus : l'outil du navigateur est désormais bloqué dans un passage sans personne (`approvals.single_query_mode: approve` le rend ; en échange, terminal, processus et code sont refusés à l'appel par `approvals.tools`) ; une installation neuve pose seule quatre extensions, dont un connecteur mobile (`plugins.disabled`) ; hors réseau, il attendait jusqu'à 6 heures (`agent.offline_wait_minutes: 0`) ; il proposait des tâches de lui-même (`cron.proactive: false`) ; le plugin met Claude Code à jour seul (`DISABLE_AUTOUPDATER=1` partout où il tourne).

**Hermes v1.0.7 : au kit le 19/12/2026, installée sur le serveur le 20/12/2026 (hermes-portail)** (`364f658`, plugin `6e95f2c`), au lieu de v0.23.3 ; relu (commandes, clés, `jobs.json`, installeur sans hôte ni sudo nouveaux), banc `portail` en installation réelle. Les réglages passent de la version 54 à 59 au premier lancement : un retour à la 0.23.3 reprend la copie faite avant (demande nᵒ 37, `docs/demandes-serveur-en-attente.md`). Deux pièges de la 1.0.7 tenus par le kit : la passerelle met à jour seule les plugins (`plugins.auto_apply`, actif par défaut ; coupé dans les deux politiques, contrôlé au banc) ; un plugin déjà posé n'était pas remis au commit épinglé (`install.sh` le réinstalle avec `--force --ref` quand sa révision diffère). Pas installée par `agents-maj` (liste fermée : OpenBot et Nod).

## Garde-fous

- « En attente » (30/12/2026, 0.219.0) : la connexion Claude d'Hermes (30 jours) ou le coffre manque ; rien n'est compté, il repart seul.
  Regarde `sudo hermes-portail etat` avant de croire une « limite » ou un « 429 » (`docs/hermes-portail.md`, « Quand Claude ou le coffre manque »).
  Jeton d'un an : `hermes-portail jeton-an oui`, seulement si l'usage supplémentaire payant est coupé sur le compte.
- La clé du coffre ne vit qu'en mémoire (jarvis-coffre) ; il la saisit dans Termius. Jamais d'identifiant du portail par une session.
- Rien de lourd dans l'heure avant le CRA du vendredi midi ou la note de télétravail du dernier jour du mois.
- CRA du mois : le 26, ou dès sept jours avant la date limite que JARVIS a lue dans un mail (0.216.0, `--limite`) ; un questionnaire du
  portail se remplit par lui, jamais par Hermes, qui réessaie toutes les quatre heures (`docs/hermes-portail.md`).
- Un CRA signé venu d'une autre adresse que les destinataires du mail n'est jamais déposé sans son oui.
- La relance après la limite du forfait est automatique, une fois, avant tout contact avec le portail (`jarvis-os/hermes/limite.py`) ;
  pour le CRA signé, aussi après contact (22/12/2026 : le passage relit d'abord le statut).
- Hermes dit « pas de bouton » : ne le crois pas. Le tableau du portail se charge après la page, et ses boutons sont des icônes sans
  texte (22/12/2026). Fais relever le HTML, et suis un dépôt jusqu'au statut relu par un second passage avant de dire « fait ».
- Une note de frais : une tentative de création par oui (0.194.0, 16/12/2026). Une création en échec (coupée en route, par exemple) ne repart jamais seule ; il la relance dans JARVIS (« Réessayer la création »), et Hermes cherche d'abord la dépense sur le portail. Ne retire pas une ligne de `tentees.txt` à la main : c'est son nouvel oui qui ouvre une tentative.

## Remettre Hermes principal

Seulement à sa demande : `routines.sh` après avoir sorti les routines voulues de la pause, `systemctl enable --now
hermes-gateway`, en une seule demande au serveur. Vérifier avant qu'aucune de ces routines ne tourne déjà chez OpenBot ou Nod.

## Tenir cette skill

Dans le même commit que tout changement d'une instance d'Hermes (rôle, routine, skill du portail, minuterie, droits, arrêt ou
reprise) : cette skill et la doc de l'instance. Banc : `node essais/bancs.mjs skills`.
