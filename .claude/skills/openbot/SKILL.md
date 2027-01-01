---
name: openbot
description: Tenir OpenBot (openbot-hub, ex-nightly-labs), son assistant depuis le 3/12/2026 — mails, relances, Veille du matin, Réveil, Bilan ; le web à ses bots spécialisés depuis le 5/12 — sur le serveur de JARVIS et dans l'app iPhone OpenBot. Utiliser pour « OpenBot », sa consigne, ses routines (webhooks, horaires tenus par JARVIS), son jeton JARVIS au profil courrier, sa mise à jour de version, un défaut de ses mails, ou une comparaison avec un autre agent (MausBot, Orca).
---

# OpenBot

**Rôle (au 4/12/2026, nuit ; vérifie dans `docs/openbot.md` et le dernier « État » de `docs/en-cours/LISEZ-MOI.md`)** : l'assistant à qui
il parle, comme Grok Bot avant : ses mails (écrire, répondre dans le fil, pièces de Papiers), relances de dossiers, démarches
crédit et assurance (plus de web depuis le 5/12/2026 : bots Recherche, Voyage, Sorties, Achats ; il s'appelle « Assistant » dans l'app) ; et les routines Veille du matin, Réveil, Bilan. « OpenBot » = **openbot-hub/openbot** (ex-`nightly-labs`, dépôt déménagé en décembre 2026)
(openbot.run), ni OpenClaw ni l'OpenBot de CopilotKit (il l'a redit).
Depuis la 0.161.0 de JARVIS, quatre bots spécialisés à côté de l'Assistant (voyage, sorties, achats, recherche web), un jeton
« recherche » chacun : `docs/openbot.md`, « Les bots spécialisés ». Depuis le 6/12/2026 (0.165.0 du kit), un cinquième, le
« Conseiller » (finances : crédits, rachat), **sans aucun connecteur** : les chiffres de ses crédits restent dans sa mémoire d'OpenBot
(`jarvis-os/openbot/bots/finances.md`).
Depuis la 0.166.0 de JARVIS, l'Assistant passe ses ordres à JARVIS par `jarvis_ordre` (profil `courrier`) : routines, jeux et
produits suivis, rappels, agenda sans invité ; faits tout de suite, notifiés, annulables dans la page OpenBot (`docs/jarvis-os.md`, 0.166.0).

Depuis la 0.185.0, ses affaires sont des **sujets** tenus et revus par JARVIS (`docs/sujets.md`) : il transmet ses mots par
`sujet_signaler`, note ce qu'il fait par `sujet_noter`, lit par `sujets_lire` ; la fiche d'un mail porte son sujet ; l'inventaire
lancé, il n'écrit plus dans l'onglet Dossiers (refus du serveur). La préparation d'une carte mise de côté deux fois (0.179.0,
un ordre dans le Canal) est retirée : la carte rejoint son sujet (`docs/openbot.md`, « 8/12/2026 »).
Depuis la 0.177.0, ce qu'il règle remonte à JARVIS : `courrier_traite` porte `reste` (« rien » : JARVIS retire de « Pour moi »
ses cartes du fil ; « lui » : sa phrase s'écrit sur la carte) et `fil` (un sujet réglé dans la conversation) ; la fiche d'un mail
dit ce que JARVIS propose déjà sur ce fil (`docs/jarvis-os.md`, 0.177.0).
Depuis la 0.176.0, il prépare et décide : `courrier_a_traiter` joint à chaque mail sa fiche (dossier, agenda, pièce, réponse
attendue) et ce qui attend (relances, échéances, brouillons pas partis) ; en routine il fait seul rappel, agenda sans invité et
suivi d'un produit (8 par jour) ; `assistant_bilan` compte ce qu'il fait de lui-même ; `docs/openbot.md`, « 7/12/2026 : il prépare et décide ».
Depuis la 0.175.0, ses colis (`commandes_lire`, `jarvis_ordre` type commande) et les missions (`jarvis_proposer_mission`) ;
`docs/openbot.md`, « 7/12/2026 : ses colis et les missions ».
Depuis la 0.174.0, l'Assistant confie le web aux bots par `jarvis_confier` (relais `jarvis-os/openbot/confier.sh`, banc
`node essais/bancs.mjs confier` ; « Local scripts » requis pour chaque bot) ; `docs/openbot.md`, « 7/12/2026 : l'Assistant confie ».
Depuis la 0.173.0, il est de lui-même : JARVIS lui passe chaque mail de la boîte principale, ses routines vivent dans sa consigne
(texte d'une ligne dans OpenBot) ; `docs/openbot.md`, « 7/12/2026 : de lui-même ».
Depuis la 0.172.0 de JARVIS, ses Papiers : `papiers_lire`, `papiers_trier`, `papiers_deposer` (lien de dépôt à usage unique pour un
fichier reçu dans le chat ; rien n'est rangé sans son oui dans JARVIS) : `docs/openbot.md`, « 7/12/2026 : ses Papiers ».

**Moteur (17/12/2026)** : OpenBot sait utiliser ChatGPT par Codex et Gemini par agy (son README : la connexion du programme officiel), mais le choix se fait dans son app : JARVIS ne fait que le signaler (Réglages › IA, ligne OpenBot). Détail : skill `moteurs-ia`.

## Avant d'agir

- `docs/openbot.md` : ses choix, ce que dit la doc d'OpenBot, « Le point qui décide » (où est le bouton Envoyer), le kit,
  la répartition entre agents, la section 0.158.0 (routines).
- `docs/courrier-jarvis.md` (qui fait quoi) ; la règle « le bon agent au bon besoin » de `CLAUDE.md`.
- `memoire_rappeler` sur ses attentes pour les mails (il veut l'expérience de Grok Bot : il dit à qui et pourquoi, il lit, il
  touche « Envoyer »).

## Où sont les pièces

| Quoi | Où |
|---|---|
| Kit (installer, etat, retirer ; version figée, empreintes des scripts root relus) | `jarvis-os/openbot/install.sh`, banc `node essais/bancs.mjs openbot` |
| Consigne de l'agent (à coller dans l'app) | `jarvis-os/openbot/consigne-courrier.md` ; depuis la 0.186.0 elle lit Pilotage en un appel (`pilotage_lire` avec `onglets`, lignes closes masquées) : ne jamais y remettre « dernieres 60 » |
| Textes des routines, horaires d'origine | `jarvis-os/openbot/routines.md`, `jarvis-os/openbot/routines.conf` |
| Passage de l'horaire pas lancé (Google non relié ; Réveil du matin sans rien à traiter ; 0.182.0) | `jarvis-os/server/openbot-routines.mjs` (`avantPassage`), `docs/openbot.md` (« Les routines ») |
| Webhook signé d'une routine (posé par lui dans Termius) | `jarvis-os/openbot/webhook.sh` |
| Planificateur côté JARVIS (Lancer, Pause, Horaire) | `jarvis-os/server/openbot-routines.mjs` |
| Fiche d'un mail, registre de ce qui attend, suivi des brouillons, mails sans traitement, bilan (0.176.0, sans IA) ; ordres faits seul en routine | `jarvis-os/server/proactif.mjs`, `jarvis-os/server/ordres-ob.mjs` ; bancs `node essais/bancs.mjs proactif ordres-ob` |
| Profil de jeton `courrier` (bornes d'envoi) | `jarvis-os/server/mcp.mjs`, `jarvis-os/server/courrier.mjs` |
| Consignes des bots spécialisés (voyage, sorties, achats, recherche web, Conseiller financier sans connecteur, Atelier en lecture seule) ; profil de jeton `recherche` (0.161.0) | `jarvis-os/openbot/bots/`, banc `essais/openbot/kit.test.sh` ; `docs/jarvis-os.md`, 0.161.0 |
| Skills métier des bots (vrai prix, vols, formalités, sorties en famille, sources croisées), collées par lui dans le chat du bot | `jarvis-os/openbot/skills/`, même banc |
| Un produit proposé par le bot Achats (ligne de Prix « Proposée », il choisit Suivre ou Écarter dans JARVIS, 0.163.0) | `docs/jarvis-os.md`, 0.163.0 ; consigne `bots/achats.md`, étape 6 |
| « Partager vers un bot » depuis l'iPhone : ce que chaque agent fait d'un contenu partagé sans message (6/12/2026) | `docs/openbot.md`, « 6/12/2026 : Partager vers un bot » ; ligne « Partagé sans message » des consignes |
| Canal « Demandes » (les 4 bots, sans l'Assistant) ; « près de moi » de Sorties (`request_location`, hors canal) (6/12/2026) | `docs/openbot.md`, « 6/12/2026 : canal « Demandes » » |
| Consignes écrites sans rien coller (7/12/2026, 0.171.0) : `AGENTS.md` de chaque agent réécrit chaque heure sous l'utilisateur openbot, état lu par JARVIS (Équipe, notification) ; « Relier un agent » dans Réglages › Assistants reliés | `jarvis-os/openbot/consignes.sh`, banc `node essais/bancs.mjs consignes` ; `jarvis-os/server/consignes-ob.mjs`, `relier.mjs` ; `docs/openbot.md`, « 7/12/2026 » |
| Garde des routines (root, lecture seule de la base, avis par JARVIS) | `jarvis-os/openbot/garde.sh`, `jarvis-os/openbot/garde.py` |
| Relevé d'usage (0.183.0) : des nombres par jour et par agent (appels, tours, jetons, plus gros appel), écrits par le garde dans `/var/lib/openbot-usage/usage.json` (root:jarvis 640), lus par JARVIS pour l'écran « Consommation » ; jamais un message ni une consigne | `jarvis-os/openbot/garde.py` (`usage`), `garde.sh usage` ; `docs/jarvis-os.md`, 0.183.0 |

## Comment on change quelque chose

1. Consigne : le texte dans le dépôt (sous le trait « --- » du fichier du kit) ; une fois fusionné et « Mettre à jour » fait, la
   minuterie `consignes.sh` l'écrit seule dans l'agent dans l'heure (0.171.0) : **plus rien à recoller** (sauf si Équipe dit un agent
   « introuvable » ou « refusé » : corriger le lien du kit). Un nouvel agent : l'ajouter à `AGENTS` de `consignes.sh` ET de
   `server/relier.mjs`. Routine : le texte dans le dépôt, puis il la recolle (libellés dans `docs/openbot.md`). Un changement d'outil côté JARVIS se fait dans le serveur de JARVIS, avec son banc.
2. Nouvelle version d'OpenBot : JARVIS la signale dès sa sortie (notification et Équipe › « Versions des agents », `jarvis-os/server/versions.mjs`, 0.164.0) ; **jamais `sudo openbot update`** ; relire les scripts qui tournent en root dans la nouvelle
   version, mettre version et empreintes dans le kit, banc, puis la skill `serveur-jarvis` (`install.sh installer`, `etat`).
   Kit à la **0.98.1** depuis le 1/1/2027 (installée par `agents-maj` ; état dans la suite de JARVIS) ; 0.97.0 depuis le 30/12/2026 (en service depuis le 31/12/2026, demande nᵒ 47 ; avant : la 0.89.0 ; la première avec empreintes root changées, donc posée à la main) ; ne prendre
   qu'une version diffusée à tous (`latest-linux.yml` sans `stagingPercentage`) ; méthode sans lancer
   l'AppImage (`unsquashfs`, tables du garde dans `app.asar`) : `docs/openbot.md`, « 19/12/2026 » « 27/12/2026 », « 29/12/2026 » et « 30/12/2026 ».
3. Sur le serveur : skill `serveur-jarvis`. **Depuis le 19/12/2026, installée par le serveur lui-même** quand la demande est « prête » dans JARVIS et que le kit n'a changé que sur les lignes de version figée (`jarvis-os/agents/agents-maj`, minuteur de 15 min ; banc `agents-maj`) ; sinon, demande au serveur écrite et son oui. Depuis le 30/12/2026 (en service avec la demande nᵒ 47), les empreintes `RELUS` des quatre scripts root passent aussi : la relecture ligne à ligne avant la fusion est alors le seul contrôle humain ou IA ; la base est copiée avant (`/var/lib/jarvis-agents-maj/avant/`, root seul). Tout autre changement du kit (adresse, script ajouté ou retiré) bloque l'installation seule ; les notes vont dans `docs/openbot.md`.

## Garde-fous (ne pas défaire sans son QCM)

- Utilisateur `openbot` sans sudo, `MemoryMax=2500M` depuis le 8/12 (2000M jusque-là, atteint et freiné en 0.86.1 ; 1500M jusqu'au 4/12 ; `install.sh reglages`, retour
  `reglages-retirer`), mises à jour automatiques d'OpenBot coupées, statistiques coupées.
- Mises à jour d'Ubuntu (`apt-daily-upgrade.timer`) à 3 h 30, heure de Paris (fichier du kit) : elles relançaient OpenBot
  à 7 h 36, avant la Veille ; pas à 3 h (sauvegarde de JARVIS).
- Seul connecteur : JARVIS, jeton fixe au profil `courrier`. L'envoi est borné **par JARVIS** (adresses connues, plafonds,
  notification à chaque envoi), pas par OpenBot : ses agents lisent tout ce que le compte `openbot` garde, jeton compris.
- En routine (d'après un mail), `jarvis_ordre` ne fait que rappel, agenda sans invité et produit « suivre », 8 par jour, borné **par
  JARVIS** ; routine, jeu, retrait, annulation refusés pendant un passage. Ne pas élargir sans son QCM.
- Aucun envoi dans une routine. Les chiffres d'un crédit restent dans ses conversations, jamais dans JARVIS, Pilotage ou la mémoire.
- Pas de second OpenBot pour le web (essayé puis retiré le 3/12 : un compte, une app). Ne pas le reproposer sans fait nouveau.
- Plusieurs agents dans la même app : possible, et depuis OpenBot 0.69.0 le connecteur JARVIS se donne agent par agent
  (Marketplace › JARVIS › Agents) ; **pas un mur** (même compte Unix, lecture partout, jeton lisible dans `openbot.db`) :
  `docs/openbot.md`, « Relecture d'OpenBot 0.84.0 ». Rien dans le Coffre (Vault) d'OpenBot : ni carte, ni identifiant.
- **Tout agent crée une routine active pour un autre agent, sans carte** (OpenBot 0.84.0, toujours dans le code de la 0.89.0 ; en service sur le serveur depuis le 8/12 à 9 h 46, plafond relevé à 2500M le 8/12 (demande nᵒ 15) : `docs/openbot.md`, fin ; `create_routine` avec `agentId`) : les
  consignes l'interdisent, le garde des routines le signale. Jamais le jeton `courrier` à un bot qui lit le web ; l'Atelier reste
  en lecture seule, sans connecteur (`docs/openbot.md`, « Les bots spécialisés »).
- **Ses webhooks passent par un hôte public qui coupe parfois la poignée de main TLS** (8/12/2026, un Réveil pas parti) : JARVIS
  réessaie depuis la 0.189.0 ; au journal, « parti au Nᵉ essai » ou « reseau, <code> » (`docs/openbot.md`, 8/12).
- Aucun horaire de routine recopié dans une consigne : le Bilan reprend le tableau calculé par JARVIS (`assistant_bilan`, 0.193.0 ;
  banc `bilan-semaine`).
- Verrou de lecture de `openbot.db` et de la connexion Claude d'openbot (`/etc/claude-code/managed-settings.json`, 4/12) : essai
  réussi. Consignes des bots : 2000 caractères au plus (limite du champ de l'app ; contrôlé par le banc).

- **« Proactivity » (nouvelle depuis la 0.89.0) est active d'office** : revue des messages qu'il écrit, relances et alertes d'elle-même, sur le forfait. Elle se coupe
  dans l'app (Settings › Proactivity), pas par le kit ; aucune source mail ou agenda ne lui est donnée (`docs/openbot.md`, « 27/12/2026 »).

## Tenir cette skill

Dans le même commit que tout changement de son rôle, de ses droits, de sa version, de ses routines ou de son kit : cette skill
et `docs/openbot.md`. S'il est remplacé (MausBot et Orca retirés le 4/12) : la skill passe en « arrêté »
(ce qui reste sur le serveur, comment le remettre). Banc : `node essais/bancs.mjs skills`.
