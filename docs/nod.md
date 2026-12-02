# Nod (n8n Labs) en essai « en double » sur le serveur de JARVIS (depuis le 2/12/2026)

À lire avant de toucher à Nod. Kit : `jarvis-os/nod/`. Banc : `essais/nod/banc.sh`. Étude qui a mené ici :
`docs/hermes.md`, « Étude comparative du 2/12/2026 » et suivantes. Rien de personnel ici.

## Pourquoi, et ce qui a été décidé

- Sa demande du 2/12/2026 (après le passage du serveur en VPS-2 : 4 cœurs, 7,7 Go, 75 Go) : « commence la mise en
  place de Nod en double ». Périmètre retenu dans l'étude : **les routines du web seulement** (Prix suivis, Sorties
  du week-end, Digest IA et .NET), avec le jeton « Veilleur » de JARVIS, qui ne voit aucun mail. Hermes garde le
  courrier et les portails, et fait toujours ces trois routines en réel : Nod les fait **en double** (il n'écrit que
  sa ligne du Journal et sa ligne d'État, signées « Nod Web »).
- **Sur l'abonnement** (sa décision du 2/12 : crédits d'API plus tard seulement si l'usage pèse) : Nod n'offre Claude
  que par clé d'API ; le kit passe par **OCP** (pont « OpenAI-compatible » qui lance le vrai `claude` connecté par
  `claude auth login`), sous un utilisateur à part.
- Durée : deux semaines de double, puis comparaison (qualité, pages lues, forfait) et sa décision.

## Ce qui est installé et où (serveur)

| Quoi | Où |
|---|---|
| Docker | paquets d'Ubuntu (`docker.io`, `docker-compose-v2`, `docker-buildx`), journaux bornés (`/etc/docker/daemon.json`) |
| Nod 0.10.6 (commit épinglé) | source `/opt/nod/src` (root), images construites sur place ; pile Compose de `deployment/self-host` + `jarvis-os/nod/compose.jarvis.yaml` |
| Configuration de Nod | `/opt/nod/src/deployment/self-host/.env` (root 600 : jeton d'accès, clé du coffre, mot de passe de la base, réglages ci-dessous) |
| Pont OCP 3.44.0 (commit épinglé) | `/opt/nod/ocp` (root), service `nod-ocp` (utilisateur `nod-ocp`, `/var/lib/nod-ocp` en 0700), clés dans `/etc/nod/` (root 700) |
| Claude Code du pont | `/var/lib/nod-ocp/.local/lib/claude-code` (2.1.332), connexion à part (ni celle de JARVIS, ni celle d'Hermes) |

Versions : `jarvis-os/nod/versions.conf`. Mémoire bornée : serveur 1 Go, navigateur 1,5 Go, espace de travail 1 Go,
base 512 Mo, pont 1,5 Go (`MemoryMax`).

## Garde-fous

1. **Rien de publié hors de 127.0.0.1** : Nod écoute sur `127.0.0.1:4310` ; pas de profil HTTPS ; on y entre par
   Telegram (boutons d'accord) ou, pour la page web, par un tunnel SSH de Termius.
2. **Le pont** n'écoute que sur `172.31.250.1:3456`, l'adresse de l'hôte sur le réseau Docker `br-nod-ocp` où seul
   le conteneur « server » de Nod est branché. Mode `multi` : (certain, code d'OCP et banc) `--tools ""`, Claude
   Code n'y a aucun outil sur la machine. **Mais (certain, banc du 2/12) en mode multi, une requête sans clé est
   servie comme « anonyme »** : la clé (`/etc/nod/ocp-cle`) ne ferme rien seule. Ce qui ferme : la table nft
   `inet nod_ocp` (`nod-ocp.nft`, remise à chaque démarrage par `nod-ocp-nft.service`, exigée par `nod-ocp`) refuse
   le port à tout ce qui n'arrive pas par `br-nod-ocp`, la machine elle-même comprise (jarvis, memoire, hermes…) ;
   ufw ne l'ouvre que sur `br-nod-ocp`. `CLAUDE_NO_CONTEXT` : aucun CLAUDE.md lu. Cache d'une heure (`OCP_CACHE_BREAKPOINT=1h`, celui d'OCP par défaut) :
   l'essai à 5 minutes (pour réduire le coût du cache écrit, 83 % chez Hermes) a fait refuser une requête par l'API
   (400 : un bloc d'une heure, posé par Claude Code, ne peut pas suivre un bloc de 5 minutes ; 2/12, 17 h 23).
3. **Aucune app Composio reliée** : Gmail, l'agenda et Drive de Nod passent par n8n et Composio, qui lisent le
   contenu ; on ne les relie pas. JARVIS est relié comme serveur MCP, jeton « Veilleur » (aucun mail, aucune
   journée, aucun dossier).
4. **Partage d'usage, retours et traces coupés** (`NOD_ANALYTICS_ENABLED=false`, `NOD_FEEDBACK_ENABLED=false`,
   `NOD_TRACES_URL=`, `NOD_ONBOARDING_EMAIL_URL=`).
5. **Les routines disent ce qu'elles ont le droit de faire** (`routines/_commun.md`) : le contrôleur d'actions de
   Nod doit citer ces mots pour laisser passer une écriture ; en routine, une action non couverte n'est pas faite.
6. **Ce que Nod ne protège pas** (dit par n8n) : son espace de travail et son navigateur ont Internet ouvert
   (réseaux privés bloqués) ; c'est pourquoi il n'a que le jeton Veilleur.
7. Mises à jour : à la main seulement (version épinglée, banc, fusion, `install.sh`).

## Mise en service (ordre)

1. Depuis `/root/rd` à jour : `sudo bash /root/rd/jarvis-os/nod/install.sh` (session du serveur, une demande).
2. Lui, dans Termius : `relier.sh claude` (connexion du pont à l'abonnement), `relier.sh telegram` (bot créé chez
   BotFather, `/setjoingroups` Disable), puis, après avoir créé dans JARVIS le jeton fixe « Nod Web » au profil
   « Veilleur », `relier.sh jarvis`.
3. `sudo bash /root/rd/jarvis-os/nod/routines.sh` : les trois routines, 40 minutes après celles d'Hermes.
4. Contrôles : `install.sh --etat`, `routines.sh --liste`, une routine lancée à la main depuis Telegram.

Retirer : `desinstaller.sh` (garde les données) ou `desinstaller.sh --tout`.

## Le banc (`essais/nod/banc.sh`, 23 vérifications)

Images de Nod construites depuis une copie au commit épinglé (au banc seulement : l'autorité du relais de la session
ajoutée aux Dockerfile, les sources Debian en HTTPS, l'archive de rtk prise par git, postgres par mirror.gcr.io).
Prouvé : installation par le kit ; `.env` 600 ; partage d'usage coupé ; 6 services en marche, un seul port publié
(`127.0.0.1:4310`) ; l'API refuse sans le jeton ; Nod parle au modèle par `br-nod-ocp` avec la clé et Sonnet ; la
liaison refuse un jeton qui voit les mails et liste les outils de JARVIS ; OCP démarre en multi sur le pont, lance
`claude` avec `--tools ""`, est fermé depuis la machine et ouvert depuis le réseau de Nod ; les trois routines posées
une fois, avec leur prochain passage ; `--retirer`. Mémoire au repos mesurée : serveur 324 à 338 Mo, base 50 à 63 Mo,
navigateur 33 Mo, le reste moins de 20 Mo (≈ 430 Mo en tout, avant la première tâche du navigateur).

Défauts trouvés par le banc et corrigés avant le serveur : `npm` hors du `PATH` de l'utilisateur du pont ; Nod ne lit
la liste des modèles qu'à son démarrage (« unconfigured » si le pont arrive après : `nod-ocp` redémarre le conteneur
« server » une fois prêt) ; un `DELETE` avec `content-type` refusé (400) ; l'anonymat d'OCP (ci-dessus).

Pas prouvé au banc (à voir sur le serveur) : le vrai `claude` derrière OCP (appels d'outils de Nod, délai, forfait),
Telegram, la liaison au vrai JARVIS en HTTPS public (depuis un conteneur, vers l'adresse publique du serveur), une
vraie routine avec le navigateur.

## État

- 2/12/2026 : kit écrit, banc 23 sur 23.
- 2/12/2026, 15 h 38 à 15 h 49 (heure de Paris, « Serveur JARVIS 3 ») : **installé, tous les contrôles bons**, en 11 min.
  OCP `multi`, `Bind: 172.31.250.1`, `Tools: none` ; 4310 sur 127.0.0.1 seulement, 3456 sur 172.31.250.1 seulement ;
  pont fermé depuis la machine (`000`, root et `agents`) ; configuration `compatible`, `claude-sonnet-5-5` ; tables
  `hermes_*` inchangées ; FORWARD en DROP ; `ip_forward` passé à 1 (Docker). Mémoire de la pile : ≈ 450 Mo. Disque :
  19 → 38 Go (images 7 Go, cache de construction 13,25 Go dont 4,4 récupérables : à nettoyer avec son oui).
  La construction a poussé `memoire` dans l'échange ; réglé ensuite par une autre demande (Hindsight à 3 000 / 3 500 Mio,
  échange 359 Mo, 4,4 Go disponibles).
- Reste (lui, dans Termius) : `relier.sh claude`, `relier.sh telegram`, jeton « Nod Web » (Veilleur, « Signe comme » :
  son propre nom) puis `relier.sh jarvis`, puis `routines.sh`.
- 2/12/2026, 17 h 27 : **premier passage manuel de « Prix suivis » par Nod** (en double) : 40 s, 11 appels à Claude par
  le pont, tous bons, aucune demande d'accord ; mémoire au plus 4,2 Go disponibles sur la machine. Rien à relever :
  **plus aucun produit au Statut « Suivi »** dans Prix (le Yoto Player est acheté, le reste « Plus suivi » ; les jeux
  vont dans l'espace « Jeux » de JARVIS depuis la 0.136.0, avec sa propre veille de 18 h). Ligne du Journal L160,
  signée « Nod Web » ; elle dit avoir lu Relevés, alors que sa réponse dit ne pas l'avoir ouvert (petit écart). Le
  navigateur n'a donc pas encore servi : premier vrai essai le jeudi 3/12 à 19 h 40 (Sorties du week-end).
- Correctif du cache (5m → 1h) : demande au serveur envoyée le 2/12 au soir.

- 2/12/2026, 17 h 37 : cache du pont passé à `1h` sur le serveur (`install.sh` 44 s, contrôles bons). Le pont reçoit
  `allowed_warning` sur la limite de 7 jours (remise à zéro le 7/12 à 12 h) : forfait à surveiller.

## Sa décision du 2/12/2026 (QCM) : « Garder les deux »

Claude recommandait Hermes seul (Nod ne peut pas être le seul agent : pas de déclencheur entrant, pas de séparation
courrier / web, portails à reprouver ; la partie web réduite à Sorties et Digest depuis que les jeux sont dans JARVIS).
Son choix : **Nod fait le web, Hermes le courrier et les portails.** Le plan :

| Quand | Quoi |
|---|---|
| jeu. 3/12, 19 h et 19 h 40 | Sorties du week-end : Hermes en réel, Nod en double (premier vrai essai du navigateur de Nod) |
| dim. 6/12, 9 h et 9 h 40 | Prix suivis : rien à suivre aujourd'hui (aucun produit « Suivi ») |
| lun. 7/12, 9 h 10 et 9 h 50 | Digest IA et .NET : Hermes en réel, Nod en double |
| lun. 7/12 après midi | comparaison (Journal « Nod Web » contre « Hermes ») et sa décision de bascule, par QCM |
| à la bascule | routines de Nod en réel (texte commun « en réel » : Sorties, Relevés, `prix_relever`, notification, `routine_fin`) ; `digest-ia`, `prix-suivis`, `sorties-du-week-end` retirées de `jarvis-os/hermes/routines.conf` ; jeton « Hermes Web » retiré ; le bilan du lundi d'Hermes lit aussi les lignes « Nod Web » ; la vue « routines en direct » de JARVIS ne voit pas Nod (lecture du Journal à ajouter) |

### Plus de doublon (sa demande du 2/12/2026 au soir : « on enlève les doublons »)

Bascule sans attendre la comparaison, à sa demande : **les trois routines du web passent en réel chez Nod**, aux
heures d'Hermes (Prix suivis dimanche 9 h, Sorties jeudi 19 h, Digest lundi 9 h 10). Texte commun « en réel »
(`routines/_commun.md`) : Journal, Relevés, Sorties, `prix_relever`, une notification au plus, `pilotage_etat`,
`routine_fin`. Chez Hermes, les trois sont **en pause** dans `routines.conf` (leurs noms y restent : JARVIS s'en sert
pour `routine_fin`, qui refuse un nom inconnu) ; le jeton « Hermes Web » est à retirer dans JARVIS ; le bilan du
lundi d'Hermes compte aussi les lignes « Nod Web ». `routines.sh` de Nod retire désormais toutes les routines
« JARVIS : » avant de reposer `routines.conf` (les anciennes « (en double) » partent). Banc 24 sur 24.

## L'entraînement, sans doublon (sa règle du 2/12/2026 au soir)

Chaque tâche va à celui qui la fait **le plus efficacement** (Hermes, Claude Code lancé par JARVIS, Nod) ; **pas de
double qui dure** : on entraîne le candidat **sur l'existant** (les données et les résultats d'Hermes de novembre),
à blanc, jusqu'à un résultat **identique** ; on mesure (temps, appels à Claude, ses interventions, erreurs) ; le
gagnant prend la tâche **aussitôt**. Sa première exécution réelle lui est notifiée (0.138.0 : une fois par routine et
par exécutant) et il valide toujours ce qui part. Au plus **deux instances** : « Nod Web » (fait) et « Nod Travail ».

| Tâche | Candidats | Entraînement sur l'existant |
|---|---|---|
| Réveil (un mail urgent arrive) | JARVIS sans IA | rien : il le fait déjà |
| Web : Prix, Sorties, Digest | Nod (en réel depuis le 2/12) | premier passage jeudi 3/12, 19 h |
| Courrier : Veille du matin, traitement du mail urgent, Bilan | Claude Code par JARVIS, Nod Travail, Hermes | la même journée de mails à blanc, comparée à la ligne réelle d'Hermes du même jour ; le Bilan sur la semaine passée |
| Portails : CRA de la semaine et du mois, CRA signé, notes de frais, télétravail | Nod Travail, hermes-portail | novembre à blanc (jusqu'au dernier écran, rien soumis) : mêmes nombres que le résultat d'Hermes ; calculs par les scripts du kit |

**Étapes**
1. **Nod Travail, version courrier** : seconde instance (port 4311, mêmes images, même pont OCP avec sa propre clé, son
   bot Telegram, jeton JARVIS « Nod Travail » au profil exécutant), **sans aucun Internet** pour son navigateur et son
   espace de travail (réseaux Docker internes) : un mail piégé n'a nulle part où envoyer.
2. **Claude Code par JARVIS** pour le courrier : JARVIS lance Claude Code avec les skills d'Hermes (veille-du-matin,
   reveil, bilan-hebdo, pilotage), outils du courrier seulement, aucun web.
3. Manche du courrier (un matin), décision, bascule, première exécution notifiée ; Hermes perd le courrier.
4. **Nod Travail, version portails** : sorties du navigateur limitées aux hôtes des portails. (certain, code de Nod
   0.10.6) son navigateur passe par un relais interne qui va droit sur Internet (`createBrowserProxy`, sans relais
   amont) : la liste d'hôtes est à faire au niveau de Docker (pare-feu par adresse, ou DNS filtrant), à étudier ; les
   identifiants des portails saisis par lui dans la page de Nod (tunnel Termius).
5. Manche des portails (novembre à blanc), décision, bascule ; le dépôt du CRA signé de décembre reste chez
   hermes-portail tant qu'elle n'est pas gagnée.
6. Retrait d'Hermes (et d'hermes-portail si Nod gagne les portails).

