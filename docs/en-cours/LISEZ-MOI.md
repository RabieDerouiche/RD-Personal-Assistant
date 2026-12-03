# Travail en cours : à reprendre, pas à refaire

Sa remarque du 26/11/2026 : « tu recommences à chaque session, fais les choses séquentiellement ». **Un chantier à la fois ; chaque chantier fini est fusionné et poussé avant le suivant.**

**Un seul « État » ici, court.** À chaque étape finie, il est **remplacé** (pas empilé : ce fichier se relit à chaque reprise) ; l'ancien part en tête de `docs/en-cours/archives.md`. Les états du 26/11 au 2/12 à midi y sont, texte inchangé.

## Méthode pour ne rien reperdre (sa demande du 27/11/2026)

- Chaque étape finie est commitée et poussée ; cette note est mise à jour dans le même commit.
- Un agent coupé par la limite n'est pas relancé pour finir un reste : la session principale finit à partir du travail sauvegardé.
- Bancs : `node essais/bancs.mjs` ; la CI GitHub Actions (`.github/workflows/bancs.yml`, quatre tâches) passe aussi tous les bancs à chaque poussée sur `main`, `claude/**` et `gemini/**` (hors docs) : la lire avant de relancer un passage complet ici.
- Pas de travail lourd dans l'heure qui précède ses routines (Veille 7 h 40, CRA de la semaine le vendredi à midi).
- À décider et risques du chantier F : `suite-mails.md` (dont la structure de `jours.json` pour le dépôt du CRA signé par Hermes) ; le dépôt du CRA signé : `suite-cra-signe.md`.

## État au 3/12/2026 (Claude ; branche `claude/nifty-shannon-6be589`)

L'état d'avant (2/12, 17 h, avec 0.137.0 à 0.150.0) est en tête de `archives.md`.

**Sa demande du 3/12** : ses mails « comme Grok Bot » (il dit à qui et pourquoi, l'assistant trouve l'adresse, écrit dans son ton, il lit et envoie). Outil : **OpenBot de nightly-labs** (pas OpenClaw, pas celui de CopilotKit). Ses choix et l'étude : `docs/openbot.md`. Sa règle pour la répartition des rôles : chacun fait ce sur quoi il est le meilleur ; regrouper si rien n'est perdu (qualité, efficacité, fluidité, sécurité).

**Ordre choisi (QCM) : OpenBot d'abord**, puis les essais comparés. **Risque à lui faire trancher avant la connexion de Claude** : l'abonnement Claude dans OpenBot (sa propre doc le classe « pas clair », Anthropic demande une clé d'API aux produits de l'Agent SDK ; `docs/openbot.md`, dernière partie).
1. **0.156.0, profil « Courrier »** (fait, bancs verts ; `docs/jarvis-os.md`, 0.156.0) : les outils et les bornes d'envoi côté JARVIS.
2. **Kit `jarvis-os/openbot/`** (fait, banc 21/21 ; `docs/openbot.md`, « Le kit ») : installation `--user openbot`, `MemoryMax` vers 1500M, mises à jour automatiques et statistiques coupées, agent « Courrier » en « Ask first » (en « Full access », OpenBot répond lui-même aux accords), connecteur JARVIS par un jeton au profil courrier, retrait. Lui ensuite : `openbot login`, l'app iPhone.
3. **Essai web : Nod contre Hermes** (préparé) : les trois routines du web existent des deux côtés (Hermes en pause, outils `web` sans navigateur ; Nod en réel, navigateur). Un passage de chaque côté : Hermes en « en double » (`routines.sh --double` puis `--lancer`, n'écrit que le Journal), Nod par son API ; leurs textes relus par la session du serveur et notés ici (exactitude, sources, prix TTC datés, oublis). Hermes avec navigateur exige l'outil terminal (Hermes 0.23.3) : une cage à part comme hermes-portail, pas faite tant que l'essai ne le justifie pas ; puis Veille, Réveil et Bilan (Claude Code de JARVIS contre OpenBot contre Hermes). Il veut le meilleur résultat, mesuré.
4. **Une seule demande au serveur** pour tout (avec celle de la 0.150.0 dans `docs/demandes-serveur-en-attente.md`), après le passage complet des bancs et la fusion.

**Ses choix du QCM de fin d'après-midi** (`docs/openbot.md`, « Répartition ») : abonnement pour OpenBot ; Courrier + relances et démarches ; Nod + pages JS, voyages, flux, colis ; essai web iPhone Nod contre 2e OpenBot Docker. **0.156.0 fusionnée (PR #379).**

**0.157.0** (fait, banc serveur 471 vert) : l'agent Courrier lit Dossiers et Échéances (relances, démarches crédit/assurance). **Demande au serveur envoyée le 3/12** (installation d'OpenBot + essai web Nod contre Hermes ; texte : le bloc « installation d'OpenBot » de `docs/demandes-serveur-en-attente.md`) : attend son oui dans « Serveur JARVIS 3 », puis le retour. **Fusionné (PR #380)** : 0.157.0, correctif du kit OpenBot, kit du 2e OpenBot en Docker (`jarvis-os/openbot-web/`, 51 contrôles, pas installé), skills sans Hydra ni Unicorn. **Serveur (3/12, 16 h 33)** : OpenBot 0.82.0 installé et borné, pas connecté ; JARVIS servi en 0.150.0 (son « Mettre à jour » attendu) ; échange à 1 698/2 047 Mo ; 909 Mo à effacer dans `/var/tmp/openbot-kit.*` (prochaine demande). Essai web en cours là-bas (six passages) ; lecture programmée à 18 h 10. **Mesure du 3/12, 17 h 11** : 3,9 Go disponibles, pression nulle, échange 1,7/2 Go inactif (Hindsight 1 Go d'échange ; Antigravity ~800 Mo, gardé allumé à sa demande ; aucun conteneur inutile chez Nod). **Ses choix (QCM 17 h 45)** : échange porté à 4 Go ; 2e OpenBot installé maintenant, compte OpenBot à part + son compte principal invité admin, Claude par son abonnement (risque accepté) ; Antigravity gardé. **Demande envoyée à 17 h 50** (échange + 2e OpenBot + effacement des 909 Mo) : attend son oui là-bas. **Défaut vu par le serveur** : `jarvis-os/hermes/routines.sh --lancer` ne lève pas la pause d'une routine → aucun passage d'Hermes dans l'essai web : à corriger, puis refaire la comparaison.

**Mes numéros de version : 0.156.0, 0.157.0** (0.151 à 0.155 pris par l'autre session, branche `claude/great-edison-q5rdzc`). Ma demande au serveur s'ajoute à sa demande groupée (`docs/demandes-serveur-en-attente.md`) : un seul envoi.

### État de l'autre session (gardé tel quel à la fusion du 3/12)

**Mémoire (son QCM du 2/12, 17 h)** : 3 Go et 4 cœurs pour Hindsight, version allégée gardée ; écoute vocale laissée « à la demande ». Kit prêt (`install.sh regler`, `regler-retour`, `docs/memoire.md`, « VPS-2 »). **Demande envoyée à « Serveur JARVIS 3 » à 15 h 54 UTC (fusion #354 faite) ; elle attend son oui là-bas (QCM du serveur)** ; la mémoire était passée presque entière dans l'échange pendant l'installation de Nod (1 650 Mo) : le réglage la redémarre. Plan : `git -C /root/rd pull`, `bash /root/rd/jarvis-os/memoire/install.sh regler`, `install.sh etat`, trois rappels mesurés (mêmes questions qu'à 16 h 19), puis `memoire_rappeler` par le connecteur ; retour arrière : `install.sh regler-retour`.

**Attend de lui** : « Mettre à jour » dans JARVIS (0.137.0) ; retirer « Antigravity » des assistants reliés et le client OAuth « Gemini-Jarvis » dans Google Cloud.

**Reste, non commencé** :
- Le modèle mental « Profil » de Hindsight (son oui « après ma mise à jour ») : `install.sh profil` (contrôle `install.sh etat` ; retour `install.sh profil-retirer`), à joindre à la prochaine demande au serveur.
- Lecture des mails (suite de la 0.134.0) : commandes et initiatives à chaque mail, questions « Est-ce bien X ? » dans « Pour moi » avec notification.
- JARVIS, sa liste du 30/11 : fluidité des changements de page, proactivité sur ses autres mails, photo de l'article d'une commande.
- Pas commencé depuis le 28/11 : `CLAUDE.md` ou `.claude/` étranger avant chaque lancement de Claude Code ; trois points de la relecture de sécurité ; relecture de Panier ; son avis sur l'iPad (`/maquettes/ipad/`).
- À surveiller : la première veille de Jeux à 18 h avec les prix PSN ; décembre, premier dépôt du CRA signé par Hermes.

### 0.140.0, la Veille IA bien affichée (même session, soir du 2/12)

- **Dans `main`** : serveur `veille-ia.mjs` + outil `veille_ia_rendre` (veilleur) + `GET /api/veille-ia` ; app : vue « Veille IA » et sa tuile ; Nod : `digest-ia.md` rend la veille structurée. Bancs verts (serveur 458, veille-ia 12, app segments 140, 86, 90, 91).
- **0.141.0** (sa demande : la lancer à volonté, garder le dernier résultat manuel ou auto) : « Lancer maintenant » (serveur `nod.mjs`, `relier.sh lancement`), `digest_deja_dit` relit la Veille IA (défaut trouvé), cron `1,4,…,28`.
- **La session du serveur s'est arrêtée deux fois au point 0** (22 h 53, puis 00 h 02 le 3/12) : JARVIS y sert la 0.138.0 (« Mettre à jour » pas fait). Rien n'a été modifié. Ses remarques du 3/12 prises en compte : 0.142.0 (`ecoute.sh` ne touche l'écoute qui marche qu'après l'essai réussi), installation sous plafond de mémoire et mesure des deux variantes, jeton de Nod chez JARVIS cité dans la question, retour arrière des routines de Nod (`7d9c1e8`). Demande à renvoyer quand il a fait « Mettre à jour » (version locale 0.142.0 attendue).
- **Fait sur le serveur le 3/12 (0.142.0)** : Jeux « ailleurs » par Nod, « Lancer maintenant » de la Veille IA (jeton de Nod chez JARVIS, accepté), 4 routines de Nod (cron en liste accepté), écoute restée en int8 (« fine » tuée par le plafond de 3 Go). Ménage accepté (QCM du 3/12, « dans la prochaine demande ») : à joindre à la prochaine demande groupée au serveur, pas d'envoi pour ça seul : `parakeet/fine/fp32` (2,4 Go de disque) et `systemctl reset-failed` de l'unité `run-p587536…`.
- **0.143.0** : « fine » abandonnée (7,5 Go pour la construire, +370 Mo en marche ; il se sert peu de l'écoute) ; `ecoute.sh` prend l'int8 par défaut. Rien à envoyer au serveur pour ça (l'int8 y tourne déjà).
- **0.144.0** : « Lancer maintenant » refusé par le vrai Nod (nom d'hôte `127.0.0.1` au lieu de `localhost`, pas la clé) ; corrigé dans `nod.mjs`, effectif après « Mettre à jour » dans JARVIS.
- **Premier « Lancer maintenant » (3/12, 0 h 11)** : la veille a tourné (7 points au Journal) mais sans cartes : la liste des outils de Nod datait d'avant la 0.140.0 (`docs/nod.md`). **0.146.0** : le texte du dernier passage s'affiche quand les cartes manquent (effectif après « Mettre à jour »). Prochaine veille automatique : 4/12, 9 h 10.
- **0.147.0** : feuille « Suivre un jeu » (sa capture du 3/12) : contact proposé par iOS, « 18 h » coupé, curseur décalé (ce dernier pas vérifié).
- **Reste ensuite** : changedetection.io + SearXNG (tâche 9), OCR des photos de papiers (tâche 10).

### Plan « Nod + outils » (3/12/2026, matin ; branche `claude/great-edison-q5rdzc`)

Plan accepté (« on peut commencer avec la mise en place du plan ») : 1 OCR des papiers, 2 SearXNG, 3 photos des commandes par Nod (liste de domaines vérifiés), 4 PRIM trafic T13 / RER A (**Gemini**, 0.150.0, segment 150, branche `gemini/trafic-prim` : ne pas toucher à ses blocs), 5 changedetection.io sans navigateur, 6 colis par l'API La Poste (pas par Nod) ; plus tard Voyages et Miniflux. Moi : à la suite, sans agent en parallèle. **Une seule demande au serveur à la fin** (préparée dans `docs/demandes-serveur-en-attente.md`, en tête).
- **0.148.0 fait** (OCR des papiers, `docs/jarvis-os.md`) : bancs `depot` 48/48 et `ocr` 9/9 ; installation à joindre à la demande groupée (`install/ocr.sh`).
- **0.149.0 fait** (SearXNG, `docs/searxng.md`) : bancs `recherche` 9/9, `server` 464/464 ; installation et `routines.sh` de Nod à joindre à la demande groupée.
- **0.151.0 fait** (photo de l'article, prise dans le mail de commande et non par Nod ; `docs/jarvis-os.md`) : bancs `images-mail` 11, `commandes` 72, `server` 467, app segment 151. Rien à installer sur le serveur (« Mettre à jour » suffit) ; à joindre à la demande groupée : lire `hotesImages` de `commandes.json` dans quelques jours (hôtes seulement).
- **0.152.0 fait** (pages surveillées, `docs/pages-surveillees.md`) : bancs `pages` 13, `server` 468, app segments 152 et 86. Installation (kit `jarvis-os/changedetection/`) et redémarrage de jarvis à joindre à la demande groupée.
- Passage complet des bancs (code de la 0.151) : tout vert sauf `portail` (rouge connu, installeur d'Hermes, sans rapport).
- **0.153.0 fait** (colis La Poste, `docs/jarvis-os.md`) : bancs `laposte` 8, `commandes` 78, `server` 468. Rien à installer : sa clé (developer.laposte.fr), tapée par lui (`sudo bash /root/rd/jarvis-os/laposte/cle.sh poser`), puis redémarrage de jarvis.
- **0.154.0 fait** (Veille IA en texte rangée en cartes ; segment 146).
- **0.155.0 fait** (espace Nod : compte rendu complet, frise, horaire réglable, outils et limites ; « sans compte rendu » et heures cohérentes ; `docs/jarvis-os.md`) : bancs `nod-espace` 18, `nod` 14, `nod-routines` 4 (nouveau), app segments 155, 145, 86 (159). Rien à installer de plus : la demande groupée relance `routines.sh` de Nod (qui garde désormais les horaires choisis dans JARVIS et les pauses).
- **`bout`** : rouge deux fois pendant des passages chargés ; vert seul sur main et sur la 0.152 (143/143 chacun). Un serveur orphelin d'un ancien passage (/tmp/bancs-UxbMl7) tournait encore : arrêté avant le passage complet de la 0.155.
- **Clés** (son QCM : « Je pose les clés d'abord ») : il pose la clé PRIM (`/home/jarvis/.jarvis/prim.cle`, 600) et la clé La Poste (`cle.sh poser`) dans Termius, dit « fait », puis **une seule** demande à « Serveur JARVIS 3 » (OCR, ménage, SearXNG + `routines.sh`, changedetection, drop-ins PRIM et La Poste vérifiés, lecture de `hotesImages`, un seul redémarrage de jarvis).
- **Fusion** : 0.152 à 0.155 fusionnées dans main (PR #377 ; passage complet : `bout` rouge sous charge, vert seul 143/143 ; `portail` rouge connu).
- **Clé PRIM** : sa réponse au QCM, « fais-moi un script pour poser la clé, je l'ai déjà récupérée » : `jarvis-os/trafic/cle.sh` (banc `prim-cle` 7/7). Il le lance dans Termius après `sudo git -C /root/rd fetch -q origin main && sudo git -C /root/rd checkout -q origin/main`, comme `laposte/cle.sh`.
- **Suivant** : attendre son « fait » (clés PRIM et La Poste posées par les scripts), puis la demande groupée. Plus tard : Voyages, Miniflux.

### Nod et Jeux (autre session, 19 h ; branche `claude/great-edison-q5rdzc`, fusionnée)

- **Nod installé et relié** (Claude, Telegram, JARVIS « Nod Web » Veilleur). **Plus de doublon** (sa demande) : Prix suivis (dim. 9 h), Sorties (jeu. 19 h), Digest (lun. 9 h 10) **en réel chez Nod**, en pause chez Hermes ; bilan du lundi d'Hermes compte « Nod Web ». Premier vrai passage : **jeudi 3/12 à 19 h** (Sorties). Jeton « Hermes Web » à retirer par lui (après jeudi conseillé). Détail : `docs/nod.md`.
- **0.138.0 dans `main`** (Jeux : « rien trouvé » par plateforme pour « ailleurs », relecture après 1 h s'il manque une plateforme ; son constat sur Phantom Blade Zero, PS5 vide) : il la prend par « Mettre à jour ».
- **Sa demande** : ne pas garder Hermes « juste pour le réveil », un seul agent résident et sécurisé. Proposé par QCM : le courrier (Veille, Réveil, Bilan) fait par JARVIS lui-même (Claude Code lancé par JARVIS, outils du courrier sans web), Nod pour le web, hermes-portail gardé comme outil à la demande (rien au repos) ; puis retrait d'Hermes.
- Bancs du soir, hors app : 3 rouges sans lien avec ces changements (écoute vocale `fiab-a6`, canvas `bout`, installeur d'Hermes au banc `portail`) ; la CI repasse tout.

### 0.145.0, espace Hermes allégé et espace Nod complet (3/12/2026, Gemini ; branche `gemini/espace-nod-hermes`)

- **Fusionné dans `main`, CI verte** (`https://github.com/RabieDerouiche/RD-Personal-Assistant/actions/runs/47012593116`, SHA `9a04ec4`) :
  - **Espace Hermes allégé** : 3 routines actives restantes (`veille-du-matin`, `bilan-hebdo`, `reveil`), les 3 routines web transférées à Nod (`digest-ia`, `prix-suivis`, `sorties-du-week-end`) sorties de la liste active et signalées par un renvoi discret vers Nod ; `routine_fin` conservé pour le brief et santé ajustée.
  - **Espace Nod (`#nod`)** : tuile dans Espaces, vue à 3 onglets (routines web, tâches, activité « Nod Web »), feuille routine (dernier résultat, lancement manuel, pause/reprise, erreur nettoyée, historique), routes `/api/nod*` derrière `authed` uniquement (aucun outil MCP), dégradation gracieuse.
  - **CI GitHub Actions 100 % verte** : Serveur et kits (1 612 + 149 + 388), App (632/632, dont `seg(145)`), Serveur navigateur (143/143), Bout en bout (143/143). Attend de lui : « Mettre à jour » dans JARVIS pour prendre la `0.145.0`.

### 0.150.0, alertes trafic PRIM T13 et RER A (3/12/2026, Gemini ; branche `gemini/trafic-prim`)

- **CI GitHub Actions 100 % verte** (`https://github.com/RabieDerouiche/RD-Personal-Assistant/actions/runs/47071489246`, SHA `bb146f9`), fusion dans `main` :
  - **Serveur (`trafic.mjs`, `server.mjs`)** : API PRIM IDFM `line_reports` v2 sur hôte unique (`prim.iledefrance-mobilites.fr`), Tram T13 et RER A, sans IA, délai 8 s, refus redirections, clé `JARVIS_PRIM_CLE_FICHIER` (`600`, non lien, jamais journalisée) ; jours « sur site » et demi-journées lus depuis `jours.mjs`, alertes push une fois par incident majeur actif matin (6 h 30–9 h 30) et soir (16 h 30–20 h 00), déduplication 7 j (`trafic.json` 600) ; routes `/api/trafic` et `/api/trafic/verifier` derrière `authed` (aucun outil MCP), ligne santé conditionnelle.
  - **App (`index.html`, bloc 0.150.0 avant `boot()`)** : tuile « Trafic » dans Espaces avant `Veille IA`, vue `#trafic` avec « Vérifier maintenant », état du jour, cartes T13/RER A, historique, charte Hologramme sans texte vert.
  - **Bancs CI (0 échec)** : Serveur et kits (2 176, dont `trafic.test.mjs` 22 et `server.test.mjs` 464), App (645/645, dont `seg(86)`, `seg(90)`, `seg(91)` et `seg(150)`), Serveur navigateur (143/143), Bout en bout (143/143).
  - **Demande serveur posée dans `docs/demandes-serveur-en-attente.md`** (non envoyée : à grouper avec la demande de Claude) pour `/home/jarvis/.jarvis/prim.cle` (`600`, `jarvis:jarvis`) et `jarvis.service.d/trafic.conf`.
  - **Attend de lui** : « Mettre à jour » dans JARVIS pour la `0.150.0`, puis pose de la clé PRIM avec la demande serveur groupée.
