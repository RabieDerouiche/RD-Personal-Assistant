# Hermes Agent sur le serveur de JARVIS OS (essai, depuis le 23/11/2026)

À lire avant de toucher à Hermes. Kit : `jarvis-os/hermes/` (son `README.md` décrit chaque fichier). Banc :
`essais/hermes/banc.sh`. Rien de personnel ici (ni identifiant Telegram, ni adresse du serveur, ni jeton) :
tout cela reste sur le serveur.

## Pourquoi, et ce qui a été décidé (QCM du 23/11/2026)

Sa demande : mettre en place Hermes sur le serveur, « de la bonne façon » (sécurité, fiabilité, optimisation),
puis le configurer sur son Telegram ensemble et le relier à JARVIS, étape par étape. Rappel fait d'abord :
le 22/11 il avait choisi « Garder Grok Bot » (`docs/systeme-grok-bot.md`, section « Le coût ») et aucun fait
nouveau n'était noté dans Pilotage ; c'est sa décision de faire l'essai quand même.

| Question | Son choix |
|---|---|
| Rôle | « Un peu les trois » : tester des routines dans Hermes, voir jusqu'où il va, puis soit remplacer Grok Bot, soit alléger son usage ; le relier à JARVIS ; Claude proposera plus tard un déroulé idéal |
| Serveur | Mesurer d'abord : vérifier sur le VPS-1 actuel si la mémoire pose un vrai problème ; VPS-2 seulement si c'est sûr que JARVIS serait bridé |
| Modèle | Son abonnement Claude, par le plugin (« déjà accepté ») ; par défaut **Claude Opus 5.5** (second QCM : le plus capable, pour juger honnêtement ; il use le forfait environ deux fois plus vite que Sonnet) ; `/model` dans le chat pour changer |
| Bot Telegram | **Un nouveau bot** (le jeton de l'ancien bot d'octobre est resté sur l'ancien serveur ; à supprimer chez @BotFather) |
| Connexion Claude (QCM après le rappel de la zone grise : plugin officiel d'Hermes mais pas approuvé par Anthropic, qui préfère une clé d'API) | **Garder le plugin** ; la clé d'API des crédits inclus dans Max reste le plan B |
| Pouvoirs | Aucun au départ. **Depuis sa demande du 23/11/2026 au soir** (« droits équivalents à Grok Bot », routines pour alléger Grok Bot, relier à JARVIS) : Pilotage, Gmail et l'agenda **par les outils du serveur MCP de JARVIS** (profil « exécutant »), des routines posées depuis le dépôt, des skills ; toujours ni web, ni terminal, ni fichiers, ni jeton Google. Tout le déroulé : `docs/hermes-deroule.md` |
| Garde du forfait | Seuil de **85 %** (QCM) ; **sur la semaine seulement** (sa demande du 23/11/2026, une fois Telegram en place : il remplit lui-même la fenêtre de 5 heures en testant JARVIS OS). **Coupé du 26/11 au 3/12/2026** (sa décision par QCM du 26/11 : « période de mise en place, ignore les limites ; j'ai un reset gratuit ») : le fichier `/etc/hermes/garde.coupe` porte la date de fin (`2026-12-03`) ; la minuterie tourne, le garde ne décide rien jusqu'à cette date, puis **reprend seul le lendemain** et le dit une fois sur Telegram (0.89.0 ; `/etc` est en lecture seule pour le service : le fichier reste, une date passée vaut « pas de coupure », pour le garde, `limite.py` et `diagnostic.sh`). Un `garde.coupe` sans date coupe le garde jusqu'à son retrait (`install.sh` laisse alors la minuterie arrêtée). Le seuil reste 85 %. Le garde écrit aussi le dernier usage lu dans `/var/lib/hermes-garde/usage.json` (chiffres seulement) pour le bilan de la semaine d'Hermes (outil `hermes_usage`) |

## L'abonnement Claude dans Hermes : ce qui est permis (vérifié le 23/11/2026)

- (certain) Le plugin « Claude Subscription DirectSDK (Experimental) » est publié par Nous Research
  (catalogue officiel d'Hermes, v0.4.0, commit `72eb3b8`). Il lance le vrai Claude Code (`claude -p`), un
  processus par requête (environ 250 Mo chacun), sans aucun de ses outils (`--tools ''`), et se présente
  sous son vrai nom (`hermes-agent`). Sa doc dit : « review build, not a full-parity or
  production-readiness claim ».
- (certain) Aide d'Anthropic (« Use the Agent SDK with your Claude plan », mise à jour du 07/10/2026) :
  « Claude Agent SDK, claude -p, and third-party app usage still draw from your subscription limits. »
- (certain) Aide d'Anthropic (article 13189465, mis à jour le 22/11/2026) : la voie préférée pour un outil
  tiers est une clé d'API ; Anthropic « reserves the right to draw use of such third-party tools from usage
  credits rather than subscription limits » ; les outils « that misrepresent their identity to Anthropic's
  servers » sont interdits.
- Conséquences :
  - (Likely) le plugin est toléré aujourd'hui ;
  - (certain) il prend sur le même forfait Max que JARVIS et les sessions de développement ;
  - (Likely) Anthropic peut le basculer sur l'usage payant : le plugin a déjà le message « Third-party apps
    now draw from your extra usage ». Avec `extra_usage: stop`, Hermes s'arrête alors au lieu de facturer.
- **Jamais le fournisseur « anthropic » d'Hermes en OAuth** : (certain, code de la 0.23.3) il envoie
  l'agent utilisateur et l'invite de Claude Code, et renomme des outils pour ne pas être reconnu. C'est le cas
  interdit.
- **Plan B prêt** (certain, aide d'Anthropic) : Max inclut 100 $ de crédits d'API par mois depuis le
  07/10/2026, à réclamer sur claude.ai (Réglages, Facturation, crédits d'API, « Link organization ») après
  7 jours d'abonnement. Couvre l'API Messages avec une clé de l'organisation liée ;
  « API requests stop » quand ils sont épuisés (sans recharge automatique). C'est une enveloppe séparée de
  celle de JARVIS. Passer dessus = `model.provider: anthropic` + `ANTHROPIC_API_KEY` dans la politique et
  `~/.hermes/.env`, et `auth.adopt_external_logins: false` (déjà posé).

## Ce qui est installé et où (serveur)

| Quoi | Où |
|---|---|
| Utilisateur | `hermes` (système, sans shell, sans sudo, `/home/hermes` en 0700) |
| Hermes v0.23.3 | `/home/hermes/.hermes/hermes-agent` (commit `caafe53`), outils de son gestionnaire (Python 3.14, Node, ffmpeg) dans `/home/hermes/.hermes/tools` ; environ 3 Go en tout |
| Données d'Hermes | `/home/hermes/.hermes` : `config.yaml` (le sien), `.env` (0600 : jeton du bot), `memories/`, `sessions/`, `logs/` |
| Claude Code d'Hermes | `/home/hermes/.local/lib/claude-code` (2.1.330, séparé de celui de JARVIS) ; connexion dans `/home/hermes/.claude` |
| Politique (root) | `/etc/hermes/config.yaml` (copie de `politique.yaml`), `/etc/hermes/.env` (identifiant Telegram autorisé, interdictions) |
| Service | `hermes-gateway.service` (et `hermes-sortie.service` pour les règles réseau, `/etc/hermes/sortie.nft`) |
| Garde du forfait | `hermes-garde.timer` et `hermes-garde.service`, script `/usr/local/sbin/hermes-garde-forfait` (copie root), seuil et fenêtres comptées dans `/etc/hermes/garde.conf`, état dans `/var/lib/hermes-garde/` |
| Relance après la limite (26/11/2026) | `hermes-relance.timer` (toutes les 10 minutes, à :02, rattrapée) et `hermes-relance.service`, commande `/usr/local/sbin/hermes-relance` (copie root, `--a-blanc` : dit ce qu'elle ferait), code `/usr/local/lib/hermes-relance/limite.py` (copie root de `jarvis-os/hermes/limite.py`), état de root `/var/lib/hermes-relance/` (700), avis pour JARVIS `/var/lib/hermes-relance-avis/` (root et groupe de JARVIS, 750, fichiers 640) |
| Routines en direct dans JARVIS (0.92.0) | résumé écrit par `hermes-relance` à chaque passage : `/var/lib/hermes-relance-etat/routines.json` (root et groupe de JARVIS, 750 et 640) ; liste fermée : `/usr/local/lib/hermes-relance/routines.conf` (copie root de `routines.conf`, posée par `install.sh`, rafraîchie par `routines.sh`) |

JARVIS, Panier, Caddy et ufw ne changent pas. Rien n'est ouvert vers Internet : Telegram est interrogé en
sortie (polling). Hermes ouvre seulement une petite API locale pour ses propres clients (127.0.0.1, port
aléatoire) : sans jeton, elle ne donne que sa version et son état ; sessions, mémoire, réglages et
discussion répondent 401 (vérifié au banc). `setup.sh` de JARVIS ne touche pas à Hermes.

## Garde-fous (et comment ils ont été vérifiés)

1. **Utilisateur à part, enfermé par systemd** : il ne voit ni `/home/jarvis` (état, jetons Google), ni
   `/root`, ni `/opt` ; il n'écrit que dans `/home/hermes`. Aucune capacité, pas de nouveaux privilèges,
   appels système filtrés. Score `systemd-analyze security` : 1,4 « OK » (un service sans durcissement est vers
   9,6). Aucun code d'Hermes ne tourne en root : son unité est écrite par `install.sh` (mêmes lignes que
   `hermes gateway install --system`, relevées au banc).
2. **Politique figée par root** (« portée gérée » d'Hermes) : Hermes ne peut la changer ni par
   `hermes config`, ni par le chat. Sur Telegram, 5 outils (`memory`, `session_search`, `todo`, `clarify`,
   `skills`) et, une fois relié, ceux de JARVIS (liste fermée dans `politique-jarvis.yaml`) ; les routines ont
   les mêmes sans `clarify`. Pas de terminal, fichiers, web, navigateur, code, vision, sous-agents ni
   connexions ; Hermes ne peut pas créer de routine lui-même (outil `cronjob` coupé : elles viennent de
   `routines.conf`) ; 30 appels d'outils au plus par message ou par routine ; approbations manuelles, refus
   d'office dans une routine. Une skill qu'il propose attend « /skills approve ».
   - `agent.disabled_toolsets` vaut aussi pour les routines ; `skills.external_dirs` et `skills.disabled` ne
     sont lus par la 0.23.3 que dans `~/.hermes/config.yaml` (posés par `install.sh`), pas dans la politique.
   - **Liaison à JARVIS** : adresse et jeton dans `/etc/hermes/jarvis.env` (root, 0600), lus par systemd et
     passés au service ; jamais dans le dépôt ni dans la politique. JARVIS borne ce que le jeton permet
     (profil, plafonds par jour, journal des écritures) et le suspend d'un bouton.
3. **Commandes du chat** : personne n'est administrateur ; il garde `/new`, `/stop`, `/model`, `/usage`,
   `/status`, `/retry`, `/undo`… et n'a ni `/update`, ni `/yolo`, ni `/tools`, ni `/restart`, ni `/approvals`.
4. **Telegram** : seul son identifiant (imposé par root) est servi ; un inconnu ne reçoit rien, pas même un
   code d'appairage ; le bot ne se met pas dans les groupes (`/setjoingroups` : Disable).
5. **Réseau** (`sortie.nft`, table à part, ufw intact) : depuis l'utilisateur `hermes`, sur la machine, seuls
   le DNS et les ports éphémères (le relais local du plugin) ; ni JARVIS (8787), ni Panier, ni
   l'administration de Caddy (2019), ni SSH, ni réseau privé, ni métadonnées du fournisseur ; HTTPS vers
   Internet et vers l'adresse publique du serveur (pour relier JARVIS plus tard).
6. **Forfait** : `extra_usage: stop` (jamais de dépassement payant), un seul Claude Code à la fois,
   relecture de fond coupée, conversation résumée au-delà de 60 000 tokens. À vérifier aussi dans son
   compte : l'usage supplémentaire payant coupé.
7. **Secrets** : le jeton du bot et la connexion Claude se saisissent dans Termius, jamais dans une
   conversation ; `telegram.sh` ne met jamais le jeton sur une ligne de commande.
8. **Mises à jour** : version figée (commit, empreinte de l'installeur, plugin épinglé, Claude Code à une
   version précise) ; pas de vérification automatique ; `/update` interdit dans le chat. Changer de version :
   relire les notes de version, modifier `install.sh`, passer le banc, fusionner, relancer `install.sh`.

Mémoire et processeur : `MemoryHigh=850M`, `MemoryMax=1000M` depuis les routines (banc du 23/11/2026 au
soir : 360 Mo au repos, 500 Mo au plus pendant une routine, plus 250 Mo pour son Claude Code ; 650 et 800
avant), `OOMScoreAdjust=600` (Hermes est tué avant JARVIS), `CPUWeight=20`.

### Relecture de sécurité du 28/11/2026 (0.102.0)

- **Les routines qui lisent le web n'ont plus la mémoire d'Hermes** (`routines.conf` : `web,skills,jarvis-web`). La mémoire est commune à toutes ses routines : une page y laissait de quoi influencer, chaque jour, celles qui lisent les mails. Le Digest relit ce qu'il a déjà dit par l'outil `digest_deja_dit` de JARVIS (ses propres lignes du Journal, rien d'autre). Ne rends pas `memory` à une routine du web.
- **Un lien écrit par l'exécutant** (qui lit les mails) dans Prix, Relevés ou Sorties, que la routine du web relit et ouvre : seulement vers un site déjà connu de Prix ou de Sources ; sinon JARVIS le retire et écrit le reste de la ligne. Un nouveau vendeur s'ajoute donc d'abord dans Prix ou Sources (par lui, ou par la routine du web).
- **Root ne touche plus aux dossiers d'hermes en son nom** : la liste d'outils d'une routine est écrite sous le nom d'hermes (`outils_de`, par `hx`) ; `jobs.json` et le jeton de Telegram sont lus sans suivre de lien, bornés, et le jeton n'est accepté que dans sa forme exacte ; le chemin de Node pris sous `~/.hermes/tools` est contrôlé avant d'entrer dans l'unité `hermes-gateway`.
- **Les kits se lancent depuis `/root/rd`** (clone de root), plus depuis `/opt/rd` : `docs/jarvis-os-reprise.md`.

## Mesures du banc (conteneur de session, 23/11/2026)

- Installation : 78 s, environ 3 Go sur le disque (dont ffmpeg 440 Mo, Node 230 Mo, Python 260 Mo, Claude
  Code 364 Mo).
- Mémoire : 325 à 360 Mo au repos selon les passes (passerelle connectée, 5 outils), plus environ 250 Mo par Claude Code
  pendant une réponse (doc du plugin). Pic attendu : environ 600 Mo.
- JARVIS se retient sous 900 Mo libres (préparation de Claude), 600 Mo (seconde mission) et 400 Mo (Siri) :
  `diagnostic.sh` calcule la marge sur le vrai serveur et donne le verdict VPS-1 ou VPS-2.

### Mesure du vrai serveur (23/11/2026, commandes en lecture seule, session « Serveur JARVIS »)

| Relevé | Valeur |
|---|---|
| Machine | 2 cœurs, 3,8 Go, échange de 2 Go (20 Mo utilisés), disque 29 Go libres sur 38 |
| Disponible à l'instant | 1,86 Go, JARVIS près de son pic (1,52 Go cache compris ; pic 1,54 Go depuis sa relance du matin) |
| Autres pics | session d'administration (`jarvis-rc`) 0,7 Go, Panier 0,2 Go, Caddy 0,08 Go |
| Plus gros processus | l'écoute (Python, environ 1 Go), les Claude Code (0,15 à 0,26 Go chacun) |
| Historique | aucun processus tué faute de mémoire en 6 jours ; pression mémoire quasi nulle (4 s cumulées) |
| Ports en écoute | JARVIS 8787, Panier 8790, Caddy 2019 et 80, DNS, SSH : tous couverts par `sortie.nft` |

Verdict (Likely) : **le VPS-1 suffit pour l'étape 1**.
- Avec Hermes, il reste environ 1,5 Go disponibles au repos et 1,25 Go pendant une de ses réponses.
- Seul le cumul des pics (session d'administration ouverte, mission de JARVIS et réponse d'Hermes en même
  temps) peut descendre sous 900 Mo. JARVIS ne prépare alors pas Sonnet d'avance : la première réponse
  vocale est un peu plus lente, rien ne casse (échange de 2 Go, Hermes tué avant JARVIS).
- Selon sa règle (« VPS-2 seulement si on est sûr que ce sera bridé »), on reste en VPS-1 et on mesure.
- Pour la mesure : depuis JARVIS 0.70.1, chaque retenue de JARVIS faute de mémoire est notée dans son
  journal, et `diagnostic.sh` les compte sur 7 jours.
- Plafond d'Hermes resserré pour le VPS-1 : `MemoryHigh=650M`, `MemoryMax=800M`.

### Le forfait partagé (sa demande : « Hermes et JARVIS doivent bien fonctionner »)

- (certain, code du plugin) La réserve du plugin (`extra_usage_reserve_percent`, arrêt avant X % de la
  fenêtre) n'agit que si l'usage supplémentaire payant est activé sur le compte. Il est coupé, et doit le
  rester : sinon JARVIS et les sessions de développement pourraient le consommer à leur tour.
- Sans autre garde-fou, Hermes pourrait donc consommer toute la fenêtre de 5 heures ou de la semaine, et JARVIS
  s'arrêterait aussi jusqu'à la remise à zéro.
- (guessing, d'après les mesures publiées par le plugin) À l'étape 1 (discussion seule), un message d'Hermes
  sur Opus prend de l'ordre de 0,02 à 0,1 % de la fenêtre de 5 heures. Le risque viendra avec les routines
  (étape 4).
- **Garde du forfait** (installé par `install.sh`, seuil de **85 %** sur la **semaine seulement**, ses choix du
  23/11/2026) :
  `hermes-garde.timer` lance toutes les 10 minutes `garde-forfait.sh`, dont root garde une copie
  (`/usr/local/sbin/hermes-garde-forfait`) : la minuterie n'exécute jamais un fichier du dépôt, qui
  appartient à `jarvis`.
  - Il lit l'usage par `hermes usage --json` (la lecture de `/usage`, sans appel au modèle), seulement quand
    Hermes tourne ou qu'il l'a lui-même arrêté : une lecture lance Hermes et la sonde de Claude Code (environ
    0,2 Go pendant 2 s au banc sans connexion, 0,45 Go attendus avec ; Likely). Sa lecture passe après JARVIS
    (`Nice=10`, `CPUWeight=20`, `MemoryMax=600M`).
  - Au-delà du seuil sur la semaine ou la semaine Opus (le modèle d'Hermes), il arrête Hermes et le prévient
    sur Telegram. Une fenêtre propre à un autre modèle (la semaine Sonnet de la voix de JARVIS) ne l'arrête
    pas ; une limite au nom inconnu compte, par prudence.
  - **La fenêtre de 5 heures (« Current session ») ne compte pas** (sa demande du 23/11/2026 : il la remplit
    lui-même en testant JARVIS OS, et elle avait atteint 85 % le jour où Telegram a été branché). Conséquence
    acceptée : si elle arrive à 100 %, Hermes, JARVIS et les sessions de développement s'arrêtent ensemble
    jusqu'à sa remise à zéro (5 heures au plus), sans rien payer (usage supplémentaire coupé). Aujourd'hui
    Hermes n'y puise que quand il lui écrit ; à revoir avant les routines (étape 4) : `GARDE_CINQ_HEURES=1`
    dans `install.sh` la remet.
  - Il le relance sous le seuil moins 10 points (75 %), après la remise à zéro, et le prévient. Il ne relance
    jamais un Hermes arrêté à la main ; usage illisible : aucune décision.
  - Réglages : `SEUIL_FORFAIT` et `GARDE_CINQ_HEURES` dans `install.sh` (écrits dans `/etc/hermes/garde.conf`).
    `install.sh` relancé pendant une pause du garde ne redémarre pas Hermes lui-même : il relance le garde, qui
    décide avec ses règles du moment. Banc : `bash essais/hermes/garde.test.sh` (25 vérifications, dont la coupure jusqu'à une date).
- Regarder soi-même : `/usage` dans le chat d'Hermes (même compte, donc même chiffre que JARVIS), la page
  d'usage de claude.ai, ou `diagnostic.sh` (état du garde, dernier contrôle).

Défauts d'Hermes 0.23.3 trouvés au banc et contournés :

- **Fichier de réglages cassé** : quand la politique fige toutes les clés d'une section (`model`), une
  tentative de `hermes tools enable` réécrit `~/.hermes/config.yaml` de façon illisible, et Hermes ne
  démarre plus. Contournement : `model.base_url` reste chez l'utilisateur (`politique.yaml` le dit).
- **`hermes tools enable` affiche « Enabled »** alors que la politique l'emporte. `hermes tools list` dit
  la vérité (4 outils).
- **Adresses de secours de Telegram** : Hermes interroge dns.google et Cloudflare au démarrage. Coupé par
  `HERMES_TELEGRAM_DISABLE_FALLBACK_IPS=true`.

Banc (`sudo bash essais/hermes/banc.sh --neuf`, dans une session cloud seulement, jamais sur le serveur) :
installation par `install.sh`, droits, politique et refus, unités et score systemd, règles réseau chargées pour
de vrai (faux JARVIS sur 8787 injoignable), faux Telegram et faux modèle (inconnu ignoré, réponse au
propriétaire, outils annoncés, terminal refusé par `tool_call` et inexistant en appel direct, commandes
interdites), mémoire, API locale seulement sur 127.0.0.1 et fermée sans jeton.

Non vérifiable au banc : le vrai plugin avec son abonnement, le vrai Telegram, l'enfermement sous un vrai
systemd (vérifié par `systemd-analyze` seulement), `runuser` et `sudo-rs` d'Ubuntu 26.04, les règles réseau à
côté d'ufw, Claude Code sous le filtre d'appels système. `diagnostic.sh` contrôle tout cela sur le serveur.

### Relance automatique après la limite du forfait (26/11/2026)

Le 26/11/2026 au matin, la limite de 5 heures du forfait partagé a coupé en même temps Hermes, JARVIS et les
sessions. Sa demande : « Fais en sorte que la relance soit automatique ». Trois morceaux, une seule règle de
reconnaissance (`limite.py` côté Hermes et hermes-portail, `jarvis-os/server/limite.mjs` côté JARVIS, mêmes
exemples aux bancs : « resets 10:40am (UTC) », « resets Dec 2, 7pm (Europe/Paris) », « usage limit reached|<époque> »,
« retry-after: 120s » ; sans heure : 30 minutes après l'échec).

- **Routines d'Hermes** (`hermes-relance.timer`, toutes les 10 minutes) : une routine `jarvis-…` dont le dernier
  passage (moins de 24 heures) a échoué par la limite est relancée **une fois**, dans son mode actuel (`hermes cron
  run`, comme `routines.sh --lancer`), quand la limite est levée : heure annoncée passée, et aucune fenêtre du
  forfait à 100 % (celle de 5 heures comprise ; la semaine d'un autre modèle ne compte pas, comme pour le garde).
  - (certain, code d'Hermes v0.23.3, `cron/jobs.py`) L'erreur d'un passage est écrite dans `jobs.json` :
    `last_status` = `error`, `last_error` (le texte, nettoyé) et l'empreinte durable `last_failure` `{at, detail}`.
    Le script lit les deux.
  - (certain, même code) Hermes a ses propres reprises : `unreachable_retry` (réseau coupé, aucun appel au
    modèle) et `quota_hold_until` (une `AuthError` avec « retry after », écrite pour Codex). Une routine qu'Hermes
    reprend lui-même n'est pas relancée en plus. (Likely) La limite du plugin de l'abonnement Claude n'entre
    pas dans ces deux cas : d'où ce script.
  - Jamais deux fois le même échec (état de root), jamais une erreur qui n'est pas la limite, pas de relance si
    le prochain passage normal tombe moins d'une heure après la reprise, Hermes arrêté (à la main ou par le
    garde) : la relance attend. Plafond de 12 relances par jour (un avis quand il est atteint).
  - Sans rien de coupé, le script ne lit même pas l'usage (pas de sonde inutile).
  - Le passage relancé est suivi : réussi, une ligne dans la santé de JARVIS ; de nouveau en échec, ou aucun
    passage au bout de 3 heures : un **avis** pour JARVIS, qui le pousse une fois sur ses appareils (« relance-la à
    la main : routines.sh --lancer <nom> »).
- **Passerelle d'Hermes** : redémarrée seulement si systemd la dit `failed` (plantée), deux fois par jour au plus ;
  jamais si elle a été arrêtée exprès (`inactive`) ni si le garde l'a arrêtée (`/var/lib/hermes-garde/arret`), ni
  pendant la coupure du garde (`/etc/hermes/garde.coupe`, jusqu'au 3/12) : JARVIS est alors prévenu une fois par jour.
  (Likely) Avec `Restart=always` dans l'unité, systemd la relance déjà lui-même : « failed » n'arrive guère que sur
  un réglage refusé (code 78), qu'un redémarrage ne répare pas ; d'où deux essais par jour au plus.
- **Tâches d'hermes-portail** : voir `docs/hermes-portail.md`, « La limite du forfait ». Le script relance l'unité
  demandée (`systemctl start --no-block`, liste fermée : CRA de la semaine, notes validées, notes du jour), une fois.
- **JARVIS** : voir `docs/jarvis-os.md`, 0.89.0.

Banc : `bash essais/hermes/relance.test.sh` (usage, `jobs.json`, systemctl et lanceur simulés).

### Les routines en direct dans JARVIS (0.92.0, 26/11/2026)

Sa remarque : dans l'app, « Hermes et ses routines » ne montrait qu'une ligne périmée de l'onglet Routines de Pilotage. JARVIS ne
peut pas lire le cron d'Hermes (`/home/hermes` en 0700) : c'est root qui lui en écrit un résumé, à chaque passage de
`hermes-relance.timer` (toutes les 10 minutes), après la relance, même quand il n'y a rien à relancer.

- **Ce qu'il contient** (`/var/lib/hermes-relance-etat/routines.json`, version 1) : l'heure d'écriture, la passerelle
  (`systemctl is-active hermes-gateway`), le garde du forfait (coupé et jusqu'à quand, a arrêté Hermes, actif ou arrêté d'après
  sa minuterie), et pour chaque routine de `routines.conf` : nom, libellé (« Routine « … » » de sa consigne), moment lisible
  (d'après `schedule.expr` de `jobs.json`, sinon l'horaire de `routines.conf` ; un horaire tordu reste « cron … »), mode (réel ou
  double : `/etc/hermes/routines.mode` l'emporte), posée ou non, active ou non, dernier passage, résultat, prochain passage.
- **Assaini** : liste fermée (une routine `jarvis-…` absente de `routines.conf` est comptée, jamais décrite) ; les dates sont
  refaites (UTC), jamais recopiées ; une erreur devient une catégorie (limite du forfait, réseau, résultat non envoyé, arrêtée à
  la main, erreur), jamais son texte ; ni chemin, ni jeton, ni nom de portail, ni contenu de mail.
- **Sans coût** : `jobs.json`, deux fichiers de root et `systemctl is-active` seulement. Aucune lecture d'usage en plus (la règle
  « sans rien de coupé, le script ne lit même pas l'usage » reste vraie), Hermes n'est jamais lancé pour ça.
- **Sans risque pour la relance** : écrit après elle, dans un `try` à part ; une erreur est dite dans le journal par son genre
  seulement (« Résumé des routines pour JARVIS : pas écrit (…) ») et ne change pas le code de sortie. `--a-blanc` n'écrit rien.
- **Droits** : dossier `root:jarvis` 750, fichier 640 (comme `/var/lib/hermes-relance-avis`), fichier temporaire puis
  renommage, jamais à travers un lien. Un dossier à part, et pas celui des avis : les avis sont des notifications que JARVIS
  marque « vues » et que root efface au bout de 14 jours, le résumé est un état remplacé toutes les 10 minutes ; les mêler
  aurait obligé à toucher le lecteur d'avis de la 0.89.0. `hermes` n'est pas dans le groupe : il ne le lit pas.
- **(certain, code d'Hermes v0.23.3, `cron/jobs.py`, et banc)** `jobs.json` = `{jobs: [...], updated_at}` ; par routine :
  `name`, `enabled`, `state` (`scheduled`, `paused`, `completed`, `error`), `paused_at`, `schedule` `{kind, expr, display}`,
  `next_run_at`, `last_run_at`, `last_status` (`ok`, `error`, `delivery_failed`, `cancelled`, ou un statut imposé),
  `last_error`, `last_delivery_error`, `last_failure` `{at, detail}`. Le banc d'Hermes écrit le résumé à partir d'un vrai
  `jobs.json` (une routine passée, une en pause).
- JARVIS le relit et le revalide (`jarvis-os/server/hermes-routines.mjs`, `docs/jarvis-os.md`, 0.92.0) : au-delà de 30 minutes
  sans écriture, il dit « indisponible ». `diagnostic.sh` montre les droits, l'âge et le nombre de routines du résumé.

Bancs : `bash essais/hermes/relance.test.sh` (80 vérifications), `sudo bash essais/hermes/banc.sh --neuf` (88).

### Administrer les routines depuis JARVIS (0.96.0, 27/11/2026)

Sa demande : relancer une routine depuis JARVIS, l'arrêter jusqu'à nouvel ordre, voir son historique et le détail d'une erreur, changer son
horaire. JARVIS n'exécute rien : il pose un ordre, root agit (`ordres.py`, copie root `/usr/local/lib/hermes-relance/ordres.py`, lancé par
`hermes-ordres.path` → `hermes-ordres.service` → `/usr/local/sbin/hermes-ordres`).

- **Un ordre** = `/var/lib/jarvis-reveil/ordres/ordre-<16 hexadécimaux>.json` (dossier à `jarvis`, 700) : `{id, routine, action, at}`,
  action dans `lancer`, `pause`, `reprendre`, `horaire` ; pour `horaire`, `{jours, heures}` (forme fermée) ou `{origine: true}`. Son contenu
  n'est jamais une consigne : liste blanche des clés et des valeurs, rien d'autre ne sert.
- **Validation** : dossier ouvert sans suivre de lien (il appartient à `jarvis`) puis tout par rapport à ce descripteur ; fichier
  ordinaire, un seul nom, 512 octets au plus ; routine dans la copie root de `routines.conf` ; ordre de moins de 10 minutes (2 minutes
  d'avance au plus) ; identifiant jamais rejoué (gardé un jour) ; le fichier est retiré avant d'agir ; toute autre entrée du dossier est
  retirée sans être lue. Le dossier finit toujours vide (`DirectoryNotEmpty` repart sinon ; 30 départs par minute au plus).
- **`lancer`** : `hermes cron run <id>` dans une unité à part (`systemd-run --unit=hermes-ordre-<routine>`, une heure au plus), qui attend
  la fin du passage (45 minutes au plus, relu toutes les 10 secondes) puis écrit le résultat. Refus : `garde`, `passerelle`, `pause`,
  `en-cours` (marque `fire_claim` de moins de 5 minutes dans `jobs.json`, ou un lancement de moins d'une heure pas encore revenu),
  `limite` (un passage de moins de 24 heures coupé par la limite dont la reprise n'est pas passée, ou une relance en attente ; l'usage
  n'est pas lu), `trop-tot` (5 minutes), `plafond` (12 par jour), `hermes` (la commande a échoué ou n'a rien lancé).
  - (certain, code d'Hermes v0.23.3, `tools/cronjob_tools.py`) `hermes cron run` : avec la passerelle en marche et un résultat envoyé par
    elle (Telegram), le passage est confié à son prochain tic (« It will run on the next scheduler tick ») ; sinon il se fait dans la
    commande, jusqu'au bout (« Ran now »). Un passage déjà pris est dit sans erreur (« Already being fired ») : compté comme un refus.
  - (certain, même code, `cron/jobs.py`) `trigger_job` remet `enabled` à vrai : lancer une routine en pause la reprendrait. D'où le refus
    `pause`, ici et dans `routines.sh --lancer`.
  - (certain, code `cron/delivery_outcome.py` et banc du 27/11/2026 sur le vrai Hermes) juste après un passage réussi, `last_status`
    vaut **`delivery_queued`** une ou deux secondes, le temps que la passerelle envoie le résultat ; il devient ensuite `ok` ou
    `delivery_failed`. Le résumé de la 0.92.0 le lisait comme une erreur, et la relance comme « de nouveau en échec » : corrigé
    (`resultat_de` et la relance le comptent comme réussi). L'ordre d'un passage lancé à la main n'est soldé qu'une fois ce statut
    tranché (3 minutes d'attente au plus).
- **`pause` / `reprendre`** : `hermes cron pause|resume <id>` (certain, `cron/jobs.py` : `enabled` faux, `state` « paused », `paused_at` ;
  la reprise recalcule `next_run_at`), et le nom dans `/var/lib/hermes-relance/routines.pause` (« nom époque », root 600). `routines.sh`
  recrée une routine en pause avec `--paused`, remet la pause d'une routine inchangée, refuse `--lancer` ; `hermes-relance` remet la
  pause si elle a sauté. Possible Hermes arrêté. À la main sur le serveur, la même pause : `routines.sh --pause <nom>` et
  `routines.sh --reprendre <nom>`.
- **`horaire`** : root construit l'expression (`minutes heures * * jours`, heure de Paris : `timezone: "Europe/Paris"` de la politique)
  et la pose par `hermes cron edit <id> --schedule`. Une expression n'a qu'une liste de minutes et une liste d'heures : les passages
  partagent la même minute (9 h 15 et 13 h 15) ou la même heure (9 h 00 et 9 h 15) ; sinon refus `forme`, dit en clair. Gardée dans
  `/var/lib/hermes-relance/routines.horaire` (« nom|cron ») ; `routines.conf` reste l'horaire d'origine ; `origine: true` retire la
  surcharge. `routines.sh` pose l'horaire choisi à la création et le remet sur une routine inchangée. 6 changements par jour.
- **Ce que root écrit pour JARVIS** (`/var/lib/hermes-relance-etat`, 750 et 640) : `ordres.json` (40 derniers résultats),
  `historique.json` (30 passages par routine), `routines.json` (récrit après chaque ordre et toutes les 10 secondes pendant un passage
  lancé à la main).
- **L'historique** : à chaque passage de `hermes-relance` (`ordres.py suivre`, après la relance, code de sortie de la relance gardé), le
  dernier passage de `jobs.json` est comparé au précédent ; le registre d'exécutions d'Hermes (`~/.hermes/cron/executions.db`, table
  `executions` : `claimed_at`, `started_at`, `finished_at`, `status`, `scheduled_instant`, `error`) donne le début, la durée, les passages
  manqués entre deux minuteries et « hors horaire » (`scheduled_instant` vide = passage lancé à la main). Il est lu par un petit
  programme lancé **en tant qu'utilisateur `hermes`** : root n'ouvre jamais lui-même cette base.
- **Le nettoyage de l'erreur** (`nettoyer_erreur`, règles en tête de la fonction) : seconde couche après celle d'Hermes
  (`redact_sensitive_text`). `sudo python3 -I /usr/local/lib/hermes-relance/ordres.py nettoyer < fichier` montre ce qu'il rend.
- `diagnostic.sh` : la surveillance des ordres, le dossier, les derniers ordres du journal, les pauses et les horaires posés depuis JARVIS.

Bancs : `bash essais/hermes/ordres.test.sh` (117 vérifications), `bash essais/hermes/relance.test.sh` (88),
`sudo bash essais/hermes/banc.sh --neuf` (104).

### La première exécution réelle, suivie par JARVIS (0.91.0, suite ; 26/11/2026)

Le 26/11, chaque routine devait retenir dans la mémoire d'Hermes une clé « en réel : <routine> » et notifier « Première
exécution réelle » tant qu'elle ne l'avait pas. Constat du serveur après la bascule : les six routines ont bien notifié,
mais deux titres sont partis sans le préfixe (Digest IA, Sorties du week-end) et **une seule** routine a écrit sa clé
(veille-du-matin) : les cinq autres auraient renvoyé « Première exécution réelle » à chaque passage (chaque jour pour
prix-suivis). Désormais :
- chaque passage **en réel** qui écrit sa ligne du Journal finit par l'outil `routine_fin` (`routine`, `resume`) de
  JARVIS, ouvert aux deux jetons d'Hermes (exécutant et « Hermes Web », qui signe Hermes) ; jamais en double ni à blanc ;
- JARVIS garde la liste des routines déjà signalées (`S.mcp.premieres` dans son état) ; la première fois, il envoie
  lui-même « Hermes : Première exécution réelle : <routine> » (le libellé « Routine « … » » de `routines.conf`) avec le
  résumé, « À vérifier dans JARVIS » ; ensuite il répond « déjà signalée » et n'envoie rien ;
- liste fermée : les routines de `jarvis-os/hermes/routines.conf` (le serveur relit le kit du dépôt) ; résumé filtré
  comme Pilotage (rien de bancaire) ; plafond de notifications du jour (12) ; aucun appareil abonné : rien n'est noté,
  le passage suivant réessaie ;
- les skills n'emploient plus la mémoire pour ça ; leurs notifications ordinaires gardent leur titre ;
- politiques : 22 outils pour le serveur « jarvis », 9 pour « jarvis-web ».
Les notifications du 26/11 étaient parties vers un ancien abonnement de son téléphone (remplacé vers 14 h 30, à la
réouverture de l'app en 0.89.0) : **rien n'est marqué d'avance**, chaque routine lui envoie donc une fois sa « Première
exécution réelle » sur le nouvel abonnement, à son prochain passage réel. Banc : `server.test.mjs` (première fois, puis
rien ; hors liste ; jeton en lecture ; résumé vide ou bancaire ; veilleur).

## Étapes

| Étape | Qui, où | Commande |
|---|---|---|
| 0. Mesurer | Lui, session « Serveur JARVIS » (après « Mettre à jour le serveur » dans JARVIS, qui amène le kit dans `/opt/rd`) | `sudo bash /opt/rd/jarvis-os/hermes/diagnostic.sh` : verdict VPS-1 ou VPS-2 |
| 1. Installer | Lui, session « Serveur JARVIS » | `sudo bash /opt/rd/jarvis-os/hermes/install.sh` (Hermes ne démarre pas encore) |
| 1b. Relier Claude | Lui, Termius (saisie) | `sudo bash /opt/rd/jarvis-os/hermes/connexion-claude.sh` |
| 2. Telegram | Ensemble : lui dans Telegram (@BotFather, @userinfobot) et dans Termius | `sudo bash /opt/rd/jarvis-os/hermes/telegram.sh` |
| 3. Relier à JARVIS | Lui : JARVIS 0.71.0 puis, dans Réglages, « Assistants reliés (MCP) », un jeton fixe « Hermes », profil « Exécutant » ; dans Termius (saisie) | `sudo bash /opt/rd/jarvis-os/hermes/relier-jarvis.sh` : vérifie le jeton depuis l'utilisateur `hermes`, par l'adresse publique en HTTPS, pose `/etc/hermes/jarvis.env` et relance `install.sh` |
| 4. Routines | Session « Serveur JARVIS » (sans saisie) | `sudo bash /opt/rd/jarvis-os/hermes/routines.sh` : pose les routines de `routines.conf` (elles tournent dans le service d'Hermes, sans « linger » : vérifié au banc) ; `--liste` pour les voir |
| 5. Déroulé | Fait le 23/11/2026 | `docs/hermes-deroule.md` : qui fait quoi, droits, routines en double, bascule, skills |

Tous les jours : `sudo systemctl status hermes-gateway`, `sudo journalctl -u hermes-gateway -n 50`,
`sudo bash /opt/rd/jarvis-os/hermes/diagnostic.sh`. Arrêter : `sudo systemctl stop hermes-gateway`. Tout
retirer : `sudo bash /opt/rd/jarvis-os/hermes/desinstaller.sh` (`--tout` efface aussi ses données).

## Dépannage (ce que le banc ne peut pas reproduire)

| Symptôme (journal : `sudo journalctl -u hermes-gateway -n 80`) | Cause probable | Correction (session « Serveur JARVIS ») |
|---|---|---|
| Claude Code échoue au lancement (« Operation not permitted », « Bad system call ») | Le filtre d'appels système bloque un appel de Claude Code | `sudo systemctl edit hermes-gateway`, ajouter `[Service]` puis `SystemCallFilter=` (vide), redémarrer ; noter l'appel en cause ici |
| Réponses coupées, « Killed », pic à 900 Mo | Limite mémoire du service | Seulement si `diagnostic.sh` montre de la marge : `MemoryMax=` plus haut dans le même `systemctl edit` |
| « plan limit », refus jusqu'à une heure donnée | Limite du forfait atteinte (`extra_usage: stop`) ; le plus souvent la fenêtre de 5 heures, que le garde ne surveille plus | Attendre la remise à zéro ; JARVIS et les sessions de développement sont à la même enveloppe |
| « Third-party apps now draw from your extra usage » | Anthropic a basculé les apps tierces sur l'usage payant | Ne rien autoriser ; passer au plan B (crédits d'API inclus dans Max), décision du propriétaire |
| Telegram : « Conflict: terminated by other getUpdates request » | Un autre programme utilise le même jeton | Nouveau jeton (@BotFather, /revoke), puis `telegram.sh` |
| Après un changement de politique ou de consigne, Hermes répond encore « je n'ai pas accès à JARVIS » | La conversation Telegram a commencé avant : elle garde l'ancienne consigne et l'ancienne liste d'outils (vu le 23/11/2026 : liaison posée à 20:38 UTC, 16 outils, et réponse « pas encore accès ») | Dans Telegram : `/new`, puis reposer la question |
| Hermes ne démarre plus après une commande `hermes tools` ou `hermes config` | Fichier de réglages réécrit illisible (défaut de la 0.23.3) | Reprendre le dernier bon fichier de `/home/hermes/.hermes/backups/config/` (en tant que `hermes`), puis `sudo systemctl restart hermes-gateway` |

## État

- 23/11/2026 : kit écrit ; banc depuis zéro (`--neuf`) : 40 vérifications sur 40 (installation 109 s, Hermes au
  repos 325 à 360 Mo selon les passes) ; fusionné dans `main`. Choix : Opus 5.5 par défaut, nouveau bot Telegram.
- 23/11/2026 : étape 0 faite (mesure du vrai serveur ci-dessus) : VPS-1 suffisant pour l'étape 1 (Likely).
  JARVIS 0.70.1 note ses retenues faute de mémoire (`garde-memoire.mjs`), comptées par `diagnostic.sh`.
  Plafond d'Hermes resserré (650/800 Mo). Reste, de son côté : accepter la 0.70.1, étapes 1 et 1b ; l'étape 2
  se fait ensemble.
- 23/11/2026 : garde du forfait à 85 % (son choix), installé par `install.sh` ; bancs : garde 16 sur 16, Hermes
  complet depuis zéro 44 sur 44. Étude pour lui : Google Doc « Hermes sur le serveur de JARVIS : étude de
  faisabilité (23-11-2026) », dossier `Grok Bot/` (`16GS3h9eLFBtLNzXToOXNm8_Rq-TFKSxGY5bfT1AnFhE`).
- 23/11/2026 : `install.sh` passé sur le vrai serveur (code 0 : Hermes installé, non démarré ; règles réseau et
  garde actifs). Garde corrigé ensuite : plus aucune lecture d'usage tant qu'Hermes est arrêté (relancer
  `install.sh` pour l'appliquer).
- 23/11/2026, par la session « Serveur JARVIS » (tâche confiée par `send_message`, résultat lu par `list_events`, sans
  recopie par lui) : dépôt à jour (`012837f`), `install.sh` code 0, garde corrigé en place, diagnostic « Confortable »
  (2,75 Go disponibles, 2,15 Go avec Hermes en train de répondre, aucune retenue de JARVIS, échange 0,9 Go). Reste : `connexion-claude.sh` et `telegram.sh` (Termius).
- 23/11/2026 : Telegram configuré par lui (`telegram.sh`). La fenêtre de 5 heures était à 85 % (lue à 14h18 UTC,
  remplie par ses essais de JARVIS OS) : sa demande, garde sur la semaine seulement. Fait : `garde-forfait.sh`
  ignore « Current session » (`HERMES_GARDE_CINQ_HEURES=0` dans `garde.conf`, 1 pour la remettre), messages
  « semaine » ou « semaine Opus » ; `install.sh` relancé pendant une pause laisse le garde décider. Bancs : garde
  20 sur 20, Hermes 45 sur 45 ; essai sur les vrais chiffres (semaine 10 %) : Hermes relancé, message de reprise.
- 23/11/2026, appliqué par la session « Serveur JARVIS » (tâche par `send_message`, sans recopie par lui) : dépôt
  `0bc2d17`, `install.sh` code 0. Hermes, mis en pause par l'ancien garde pour la fenêtre de 5 heures, relancé par
  le nouveau (« Forfait à 11 % (semaine) : Hermes relancé ») ; Telegram reconnecté à 14h42 UTC ; `garde.conf` à
  85 % et `HERMES_GARDE_CINQ_HEURES=0` ; jarvis, hermes-gateway, hermes-sortie et la minuterie actifs ;
  diagnostic « Confortable » (2,75 Go disponibles, aucune retenue de JARVIS, 1 identifiant, 4 outils, score 1,4).
  **Étape 2 faite.** Prochaine : étape 3 (relier à JARVIS), sur sa demande. Ensuite, le diagnostic et
  `install.sh` affichent le dernier message du garde avec son heure (et non la ligne de fin de systemd).
- 23/11/2026 au soir, sa demande (« mets en place le workflow idéal », droits équivalents à Grok Bot, routines,
  liaison à JARVIS, skills) : `docs/hermes-deroule.md`. Kit : politique des étapes 3 et 4 (`@MCP@`,
  `politique-jarvis.yaml`), `relier-jarvis.sh`, `routines.conf` et `routines.sh`, skills `pilotage`,
  `supervision`, `semaine-a-venir`, consigne refaite, diagnostic (liaison, skills, routines), plafond mémoire
  850/1000 Mo. JARVIS 0.71.0 : jetons fixes nommés et profil « exécutant ». Banc d'Hermes : 72 sur 72 avec un
  faux JARVIS (liaison par un faux terminal, jeton en en-tête, outil hors liste invisible, routine posée,
  recréée, retirée et lancée, skill chargée, 500 Mo au plus). Non vérifiable au banc : le vrai JARVIS derrière
  Caddy depuis l'utilisateur `hermes`, le vrai Claude dans une routine, « /skills approve » dans Telegram.
- 23/11/2026, 19h30 : sur le serveur (session « Serveur JARVIS »), dépôt `3c4d4a8`, JARVIS 0.71.0, `install.sh`
  code 0 avec la politique des étapes 3 et 4 (pas encore relié). Ses choix par QCM et la suite : `docs/hermes-deroule.md`.
- 23/11/2026, 21h38 (heure de Paris) : **étape 3 faite**, par lui (`relier-jarvis.sh` dans Termius) : `jarvis.env` root 0600, 16 outils de JARVIS annoncés par Hermes, aucune erreur (contrôle en lecture seule par la session « Serveur JARVIS »). Son premier essai a répondu « pas encore accès » : conversation commencée avant la liaison (`/new` ; ajouté au message de `relier-jarvis.sh` et au dépannage).
- 23/11/2026, 22h54 : **étape 4 faite** par la session « Serveur JARVIS » : `routines.sh` code 0, routines `supervision` (prochain passage le mercredi 25/11 à 8h50) et `semaine-a-venir` (dimanche 29/11 à 18h10) actives, en double. Reste : son essai dans une conversation neuve (`/new`), puis faire connaître Hermes à la Charte et à Argus ; ensuite la Veille du matin et l'essai du web (`docs/hermes-deroule.md`).
- 23/11/2026, 23h00 : essai réussi dans une conversation neuve ; Hermes connu de la Charte, d'Argus (ligne 98 du Canal) et de l'onglet Routines ; routine `veille-du-matin` ajoutée (en double, lun-ven 7h40) ; banc 73 sur 73. Détail : `docs/hermes-deroule.md`.
- 24/11/2026 : Supervision retirée d'Hermes à sa demande ; scénario des couches à l'étude (`docs/hermes-deroule.md`).
- 24/11/2026 : essai du web prêt (JARVIS 0.72.0, second jeton « Veilleur », routine `digest-ia` seule à avoir l'outil web) ; banc 84 sur 84. Le groupe d'outils « safe » contient le web : le couper coupe le web. Détail : `docs/hermes-deroule.md`.
- 24/11/2026 (nuit) : **le catalogue des plugins a avancé** (plugin de l'abonnement Claude : `610da68` au lieu de `72eb3b8`, huit correctifs du jour même, dont le partage de la connexion entre profils). Vu par le banc depuis zéro (une vérification en échec). Le serveur n'est pas touché (plugin déjà installé), mais une installation neuve suivait le catalogue : `install.sh` impose maintenant `--ref` (`PLUGIN_COMMIT`). Changer de version du plugin = changer cette ligne, après lecture des correctifs et banc.

## Étude comparative du 2/12/2026 (sa demande : « Hermes est un poids mort »)

Rapport rendu dans la conversation (sa demande : « ici même »). **Refaite le même jour** : « Node » voulait dire
**Nod**, l'agent personnel de n8n Labs (sorti le 10/11/2026, préversion de recherche, 0.10.x fin novembre), pas
NanoClaw. Comparés sur les versions du jour : Nod, NanoClaw 2026.10.0, Hermes Agent 0.23.6 (nous : 0.23.3),
OpenClaw 2026.11.13, Grok Bot (Premium 30 $), n8n 2.49.x. Critères : apport réel, sécurité, adéquation (Claude,
JARVIS) ×2 ; économie, iPhone, entretien ×1 (sur 45).

| Rang | Outil | Note |
|---|---|---|
| 1 | Nod (n8n Labs), en essai en double, sous conditions | 33 |
| 2 | NanoClaw (plan B) | 33 |
| 3 | Hermes (gardé pendant l'essai) | 26 |
| 4 | OpenClaw | 23 |
| 5 | Grok Bot | 23 |
| 6 | n8n (plateforme de workflows) | 20 |

- Nod et NanoClaw à égalité de points : l'apport tranche (sa question). Nod a de série ce qu'on a construit à la main
  pour Hermes : règle d'accord vérifiée par le serveur (pas par l'invite), contenu des mails et pages marqué
  « donnée », mémoire nourrie seulement par ses messages, coffre qui remplit mots de passe et codes sans que le
  modèle les voie, espace Linux et navigateur en conteneurs avec pare-feu ; il peut aussi écrire des workflows n8n
  (brouillon jusqu'à « publie-le »).
- Conditions de l'essai : (1) Gmail, agenda et Pilotage par le serveur MCP de JARVIS, **jamais par les « apps »
  de Nod** (par défaut elles passent par le service de n8n et Composio, qui lisent le contenu ; Composio peut en
  garder les journaux un an) ; « Share usage data » coupé ; (2) Claude par **clé d'API seulement** (la doc de Nod
  n'offre pas l'abonnement) : les crédits mensuels inclus dans Max, arrêt net à zéro ; (3) mémoire du serveur
  mesurée d'abord (Nod conseille 2 cœurs et 8 Go ; mesuré par un tiers : 545 Mo au repos, 1 Go avec le navigateur).
- Constat du Journal (24/11 au 2/12) : 15 des 37 passages d'Hermes (40 %) sont des Réveils qui ne trouvent rien ;
  la Veille du 30/11 est passée à 12 h ; le garde n'a jamais rendu l'usage au bilan. Chez Hermes, Claude tourne
  sans outils (`claude -p --tools ''`).
- **Son choix (QCM du 2/12/2026) : « Rien pour l'instant ».** Ni essai de Nod ou de NanoClaw, ni allègement d'Hermes ; rien ne change sur le serveur. Ne pas relancer le sujet de lui-même.

### Suite du 2/12/2026 : Nod sur l'abonnement, et les crédits d'API de Max (sa demande)

- **Nod sur l'abonnement** : (certain, doc de Nod) Anthropic = clé d'API seulement. Seule voie : son fournisseur
  « OpenAI-compatible » (`OPENAI_COMPATIBLE_BASE_URL`) pointé sur **OCP** (github.com/dtzp555-max/ocp), qui lance le vrai
  `claude` connecté par `claude auth login`, n'extrait aucun jeton, et renvoie les `tool_calls` du client depuis sa
  v3.34.0 (Linux, systemd, clé d'accès). Limites : la fenêtre de 5 heures partagée, un processus `claude` par appel, les
  outils intégrés de Claude Code actifs sur la machine d'OCP (à enfermer), pré-1.0 et un seul mainteneur. Écartés :
  claude-max-openai-proxy (pas d'appels d'outils du client), claude-max-api-proxy (remplace par les outils de Claude
  Code), les proxys qui imitent l'invite de Claude Code.
- **Crédits d'API de Max** (aide Anthropic, article 17154008, depuis le 7/10/2026) : Max 100 $ par mois, Ultra (ex-20x)
  200 $. À réclamer une fois sur claude.ai **dans un navigateur** : Réglages › Facturation › « API credits » › « Link
  organization » (une organisation de la Console, liaison définitive) ; 7 jours d'abonnement, sans carte. Renouvelés à
  chaque cycle, **non reportés**, dépensés avant les crédits achetés ; à zéro, les requêtes s'arrêtent, rien n'est
  facturé. Couvrent l'API (Messages, Batches), Managed Agents, l'Agent SDK et `claude -p` **avec une clé de
  l'organisation liée** ; pas Claude Code en interactif, ni l'usage supplémentaire. Solde :
  platform.claude.com/settings/billing. **Sa formule : Max, donc 100 $ par mois** (QCM du 2/12). Mesure du coût réel des routines d'Hermes sur 7 jours demandée à « Serveur JARVIS 3 » le 2/12 (lecture seule).
- **Mesure du coût réel d'Hermes (2/12/2026, « Serveur JARVIS 3 », lecture seule)** : pas de transcription (le plugin
  passe `no-session-persistence`) ; source : table `session_model_usage` de `state.db` (Hermes et Hermes du portail).
  Du 23/11 21 h 57 au 2/12 12 h 15 (UTC), Hermes : 323 appels, presque tout en Sonnet, **16,29 $ au prix public de
  Sonnet 5.5** (cache écrit pour 1 heure, 4 $ le million : c'est aussi l'estimation d'Hermes). **Le cache écrit fait
  83 % du coût** (13,52 $), la sortie 1,69 $, le cache lu 0,69 $. Par passage : Veille 0,51 $, Digest 0,58 $, Sorties
  0,43 $, Prix 0,28 $, Bilan 0,26 $, Réveil 0,14 $. Au rythme d'après le 3/12 (Prix le dimanche) : **environ 30 $ par
  mois** (23 $ avec un seul Réveil de filet par jour), soit moins d'un tiers des 100 $ de Max. Hermes du portail :
  6,30 $ sur 62 passages, surtout les essais des 25 et 26/11. Limites : 9 passages sur 57 sans jeton (sous-estimation
  possible), alias de modèle seulement, `/var/lib/hermes-garde/usage.json` absent (le garde n'a jamais écrit l'usage).

### Nod contre Hermes, point par point (2/12/2026, sa demande ; rapport rendu dans la conversation)

Sa règle : commencer sur l'**abonnement** (crédits d'API plus tard si l'usage pèse). Faits relevés le 2/12 (doc de Nod,
v0.10.6 du 1/12) : planification (une fois ou récurrente, rattrapage après un arrêt, modèle par tâche) ; Gmail relevé
toutes les 15 min, agenda toutes les 30 min, **aucun déclencheur entrant documenté** (ni webhook, ni API, ni CLI) ;
en tâche planifiée, une action non couverte par la consigne n'est pas faite et Nod ne demande pas ; Telegram avec
boutons d'accord ; reprise du navigateur seulement dans l'app ou la page web ; serveur : 2 cœurs, 8 Go, 50 Go, un
propriétaire par serveur, mises à jour à la main (version épinglée), `backup.sh` ; MCP distant avec jeton (un seul
ensemble d'outils pour toutes les tâches, aucune limite par tâche documentée) ; pare-feu de l'espace de travail :
réseaux privés bloqués, **Internet public ouvert** (« Public internet access can still send data outside Nod ») ;
coffre avec TOTP, codes reçus par mail cachés au modèle ; mémoire (5 catégories) et skills apprises modifiables ;
partage d'usage allumé par défaut.

- **Serveur** : VPS-1 (2 cœurs, 3,8 Go) déjà plein (JARVIS 1,5 Go au pic, Hindsight 1,6 à 1,7 Go, écoute 1 Go,
  Hermes 0,4 à 0,8 Go, échange utilisé) : Nod n'y tient pas. Proposé : un **VPS-2 à part** pour Nod (4 cœurs, 8 Go,
  75 Go, 8,65 € TTC par mois sur 12 mois, relevé du 24/11), relié à JARVIS par son adresse publique et un jeton.
- **Abonnement** : Nod → OCP (sur le VPS de Nod, utilisateur dédié, sans droits) → `claude` connecté par
  `claude auth login`. À prouver au banc : outils de Claude Code coupés derrière OCP, délai par étape.
- **Ce que Nod ne fait pas comme notre montage** : la séparation courrier / web / portail (un seul agent, un seul
  jeu d'outils, Internet ouvert) ; le réveil par JARVIS (courrier immédiat, ordres, oui du CRA signé).
- **Recommandation** : pas de migration complète maintenant ; un pilote de Nod limité aux routines du web (Prix
  suivis, Sorties, Digest : pas de mails, pas de portail) sur un VPS à part, en double avec Hermes deux semaines ;
  portails jamais migrés avant un cycle mensuel complet en double (pas en décembre). Plan complet et durées dans la
  conversation du 2/12. **Son choix (QCM du 2/12) : « Rien pour l'instant »** : ni pilote, ni commande de VPS, ni allègement d'Hermes. Ne pas relancer le sujet de soi-même.

### Pas de VPS-2 à commander (2/12/2026, son constat) : les autres voies

- (certain, doc OVH « Comment faire évoluer les ressources d'un VPS ») : un VPS existant se fait **évoluer depuis
  l'espace client** (Accueil › « Votre configuration »), effet immédiat, données et adresse IP gardées ; les options
  dépendent du modèle. Engagement annuel et prorata : non documentés. (Likely, traqueur non officiel vps-in-stock.ovh,
  2/12 13 h 37 UTC) VPS-2, 3 et 4 « 2027 » disponibles à Gravelines seulement en Europe ; aucune date officielle de
  retour (une rumeur de forum : « prochainement »). Alertes de retour en stock : notifications du navigateur sur le
  traqueur.
- **Autre approche, sans serveur** : la partie web (Prix suivis, Sorties, Digest) en **tâches planifiées de Claude**
  (sessions dans le cloud d'Anthropic, Claude Code complet avec Chromium et la recherche web, sur l'abonnement,
  réseau « unrestricted » dans l'environnement « Personal Assistant »). Manque côté JARVIS : un connecteur au profil
  « Veilleur » (le connecteur JARVIS de claude.ai n'a pas `prix_relever`, `sorties_contexte`, `digest_deja_dit`).
- Écartés : faire de la place sur le VPS-1 (déjà plein) ; Oracle Always Free réduit à 2 cœurs et 12 Go Arm depuis le
  15/06/2026 (Likely), possible pour Nod seul mais nouveau fournisseur.
- **Son choix (QCM du 2/12) : « Évoluer le VPS d'abord »** : il regarde le bouton d'évolution dans son espace client OVH ; si un VPS-2 est proposé, on reprend le pilote de Nod limité au web sur ce serveur. Rien d'autre en attendant (pas de tâches planifiées de Claude).
