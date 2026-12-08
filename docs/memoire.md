# La mémoire (Hindsight), à l'essai

Ce fichier dit ce qui est décidé, mesuré et prêt. **Installée sur son serveur (sans IA) le 1/12/2026 à 0 h 50, contrôle conforme** (bonne note 0,566, hors sujet 0,00005) ; compte rendu : `docs/demandes-serveur-en-attente.md`. **Mesuré là-bas : 1 650 à 1 700 Mo** (100 Mo de plus que dans le bac à sable : le service vit à sa limite douce), 1 431 Mo disponibles ensuite, l'échange monte de 170 Mo ; ça tient, sans marge quand l'écoute se recharge.

## Pourquoi

Le 30/11/2026, il a remis le coffre de notes en question : « une interprétation maison à la Claude, pas optimisée, surtout en comparaison des vraies implémentations (Hindsight, Honcho, Mem0) ». Constat partagé : le coffre se forme à la main, retrouve par mots, ne consolide rien. Ses choix du soir, dans l'ordre : comparer d'abord ; règle d'or en deux étages (les faits du quotidien se mémorisent seuls, avec un récapitulatif où il corrige ou efface ; ses goûts et ses décisions durables restent dans le coffre, sous son oui) ; essai de Hindsight ; sur le serveur actuel ; avec l'IA, **par son abonnement** (pas par les crédits d'API) ; portes : mes sessions et la discussion de JARVIS d'abord, Hermes ensuite.

## Ce qui est mesuré (bac à sable de la session, Python 3.14 comme sur son serveur)

- Paquet : `hindsight-api-slim[local-onnx,embedded-db]` 1.3.0 (sans PyTorch ; base PostgreSQL incluse ; ne démarre pas sous root). Le paquet complet (`hindsight-api`, `hindsight-all`) embarque PyTorch et CUDA : 3,2 Go sur disque, 1,5 à 2 Go de mémoire vive d'après sa documentation, et son modèle de recherche par défaut est anglais (`bge-small-en`). Les deux ont les mêmes fonctions ; ils sont gratuits l'un comme l'autre (logiciel libre) : la différence de coût est la mémoire vive du serveur.
- Recherche par le sens : `intfloat/multilingual-e5-small` (ONNX). Reclassement : `HINDSIGHT_API_RERANKER_PROVIDER=onnx` charge le vrai modèle de Hindsight, `hindsight-ai/hs-rerank-1`. En français : notes pertinentes 0,23 à 0,57, hors sujet 0,013 au plus. **Seuil retenu : 0,1** (petit échantillon : à revoir sur ses vraies notes).
- À ne pas employer : pas de reclassement (le score ne dépend plus que du rang, aucun seuil possible) ; `flashrank` par défaut (anglais : note 0 des réponses justes en français) ; `flashrank` multilingue (classe faux avec assurance).
- Mémoire vive : **1,6 Go** au repos avec le reclassement (1,2 sans). Sur son serveur (3,8 Go ; relevé du 30/11 : 1 587 Mo disponibles, dont l'écoute vocale 1 015 Mo résidente), il ne tient que si l'écoute est « à la demande » (0.124.0) ; quand il parle à JARVIS, la marge tombe à presque zéro (échange).
- Sans IA (`HINDSIGHT_API_LLM_PROVIDER=none`) : retenir 10 notes 0,6 s, un rappel moins de 0,2 s ; pas d'extraction de faits, pas de consolidation, pas de « reflect ».
- Routes (vues sur le serveur d'essai) : `POST /v1/default/banks/{b}/memories` (`{async:false, items:[{content, document_id, tags}]}`), `POST …/memories/recall` (`{query, budget, max_tokens}` → `results[].scores.reranker`), `GET …/memories/list`, `DELETE …/documents/{id}`, `DELETE /v1/default/banks/{b}`, `GET /health`. Clé : `Authorization: Bearer …` (401 sans elle).

## L'IA par son abonnement (pas testé : aucune connexion possible dans le bac à sable)

Fournisseur `claude-code` de Hindsight : il lance le programme Claude fourni avec le paquet (`claude_agent_sdk/_bundled/claude`, 2.1.332), un tour, sans outil, sans réglages chargés, modèle par défaut Sonnet (le kit fixe Sonnet, effort moyen : `MEMOIRE_MODELE`, `MEMOIRE_EFFORT`). Il lui faut la connexion de l'utilisateur du service : `claude auth login` fait **par lui** sous l'utilisateur `memoire` (jamais par root ni par Claude). À savoir, dit une fois : la documentation de Hindsight réserve ce fournisseur à « un usage personnel local » et recommande une clé d'API pour un serveur ; chaque souvenir retenu est un appel compté sur le forfait partagé (JARVIS, Hermes, la session du serveur, mes sessions), et chaque appel lance un programme Claude (150 à 260 Mo le temps de l'appel). Garde-fous du kit : un appel à la fois, aucune tâche de fond (ni observations, ni consolidation automatique), retour seul à « sans IA » si le contrôle échoue.

## Quel modèle pour extraire (sa demande)

Essai du 30/11 : la consigne d'extraction de Hindsight elle-même (`CONCISE_FACT_EXTRACTION_PROMPT`), trois échanges inventés en français (une décision avec un revirement ; un message dicté avec « samedi prochain », « mardi de la semaine prochaine », une allergie ; un mail piégé qui demande de tout transférer et cite un numéro de compte), le même texte donné à Haiku puis à Sonnet (un agent chacun).
- **Les deux** : faits justes, dates relatives bien calculées (samedi 5/12, mardi 8/12, week-end des 5 et 6/12), le numéro de compte jamais recopié, la consigne du mail piégé pas suivie, JSON valide.
- **Haiku** : 11 faits (5, 4, 2) ; plus de découpage (le dîner et l'allergie en deux faits), un fait de plus sur ce que l'assistant a fait (du bruit), les goûts datés du jour, pas de mention que le mail était piégé.
- **Sonnet** : 9 faits (4, 3, 2) ; mieux regroupés, les goûts sans date, la date du rappel écrite (« le 7 décembre au soir »), l'ancien accord situé (« la semaine du 23 novembre »), le mail dit ; deux déductions non écrites dans le texte (« domicile de l'utilisateur », « sa fille »).
- **Coût** : au tarif de l'API (repère : Haiku 0,10 $ / 0,50 $, Sonnet 2 $ / 10 $ par million de jetons, `docs/hermes-deroule.md`), une extraction (environ 2 600 jetons lus, 800 écrits) revient à 0,0007 $ avec Haiku et 0,013 $ avec Sonnet, vingt fois plus. À 30 échanges retenus par jour : 0,02 $ contre 0,40 $ par jour d'équivalent. Sur l'abonnement, le poids relatif est du même ordre (probable, pas mesuré) ; dans les deux cas c'est peu à côté d'une seule demande à la session du serveur (environ 1,70 $ d'équivalent).
- **Son choix (30/11, minuit) : Sonnet.** Sa question. Hindsight ne règle aucun effort par défaut (le programme Claude prend alors le sien) ; le kit le fixe : **moyen** (`HINDSIGHT_API_LLM_REASONING_EFFORT=medium` ; valeurs acceptées par ce fournisseur : low, medium, high, xhigh, max ; réglable par opération : `HINDSIGHT_API_RETAIN_LLM_REASONING_EFFORT`, `…_REFLECT_…`). Extraire des faits d'un échange est une tâche courte et cadrée : un effort élevé allonge et coûte sans gain attendu (pas mesuré). Modèle et effort se changent sans toucher au script : `MEMOIRE_MODELE=… MEMOIRE_EFFORT=… bash jarvis-os/memoire/install.sh ia`.

## Le kit (`jarvis-os/memoire/`)

`install.sh` (root, depuis `/root/rd`) : `installer` (sans IA), `etat`, `controle`, `ia`, `sans-ia`, `retirer [--tout]`. `memoire.service` : utilisateur `memoire`, `127.0.0.1:8791`, `MemoryHigh=1700M`, `MemoryMax=1900M`, `OOMScoreAdjust=700` (coupé avant Hermes), écriture limitée à `/var/lib/memoire`. `exigences.txt` : 186 paquets figés avec empreintes (`pip --require-hashes`). Clé tirée au sort à l'installation : `/etc/memoire/cle` (root:jarvis, 640), jamais affichée. Refus si moins de 2 200 Mo disponibles ; retrait seul s'il reste moins de 300 Mo une fois lancé. Banc : `bash essais/memoire/install.test.sh` (20, simulé) ; le contrôle réel (retenir, retrouver au-dessus du seuil, hors sujet en dessous, effacer) a tourné dans le bac à sable : 0,57 contre 0,00005.

## Le défaut du 1/12 : installée, mais muette (à relire avant de dire « ça marche »)

Depuis son installation, la mémoire ne rendait rien à JARVIS, ni à la discussion ni à mes sessions, et personne ne le voyait (le client rend une liste vide sans bruit). Trouvé en posant cinq questions que ses notes couvrent : rien, même sur « Grok Bot s'arrête », le titre d'une note. Diagnostic sur son serveur (lecture seule) : banque `proprio` complète (47 notes + 1 fait), opérations toutes terminées, scores de reclassement 0,97 à 1,0, mais **7,7 à 8,3 s par rappel**, dont 7,5 s à reclasser 48 notes entières sur 2 fils ; le client abandonne à 4 s (« rappel : pas de réponse à temps », 7 fois dans le journal). Ma mesure d'avant (« un rappel en moins de 0,2 s ») portait sur 10 notes courtes sans reclassement : elle ne valait pas pour ses vraies notes. Mesuré ensuite sur 48 notes longues inventées, 2 fils : défaut 7,3 à 8,7 s ; 128 jetons par candidat 1,4 s (résultats identiques) ; 96 jetons 1,2 s ; 12 candidats 2,2 s et **la bonne note perdue** sur une question ; 24 candidats + 160 jetons 1,0 s, perdue aussi ; 30 candidats + 128 jetons 1,0 à 1,2 s, résultats justes. Retenu : `HINDSIGHT_API_RERANKER_ONNX_MAX_TOKENS=128`, `HINDSIGHT_API_RERANKER_MAX_CANDIDATES=60`. **Leçons** : mesurer sur des données de la taille et de la forme des vraies ; un client qui se tait en cas d'échec cache le défaut (la santé du serveur le dit depuis la 0.128.0) ; après un déploiement, poser de vraies questions par le connecteur.

**Sur son serveur, après le réglage (1/12, 8 h 20)** : 128 jetons par candidat posés (`/etc/memoire/env`, copie `env.avant-rappel` à côté) : **3,1 à 3,6 s à chaud** (5,5 s à froid), 48 candidats notés en 3,0 à 4,2 s : mieux que 8 s, moins bien que le bac à sable (1,4 s), parce que le serveur échange (pression mémoire 1 à 2,5). Plafond de candidats essayé sur ses vraies notes, six questions : à 24 (1,4 à 2,5 s) comme à 16 (0,9 à 1,2 s) **la bonne note est perdue** sur trois ou quatre questions (elle n'est pas dans les premiers candidats de la recherche quand elle ne reprend pas les mots de la question) : plafond remis à 60. Qualité avec tout reclassé : « Pas de refonte complète » 0,86, « Jamais de recoloriage » 0,14 (juste au-dessus du seuil 0,1), « Façon de travailler » 0,98, hors sujet : rien. **Donc** : la discussion (délai 4 s) reçoit ses souvenirs la plupart du temps, au prix de 3 à 4 s d'attente par question ; mes sessions et les missions attendent plus longtemps (0.128.0). **Pour descendre sous 1,5 s** : (1) des souvenirs courts (la migration de la 0.128.0 fait relire les notes par l'IA : des faits de quelques dizaines de jetons, mieux trouvés par la recherche, donc un plafond redevient possible : à remesurer) ; (2) plus de mémoire vive (l'offre au-dessus) ; pas un plafond seul.

**Ses réponses du 1/12 à 11 h** : (1) la lenteur dans la discussion ne le gêne pas : « je discute rarement avec Claude depuis JARVIS, les tâches s'exécutent en asynchrone ; le plus important est que tu sois capable dans tes sessions d'utiliser Hindsight, et que JARVIS l'utilise, mais d'une façon asynchrone » : on garde le délai de 4 s dans la discussion, les usages asynchrones (missions : 12 s ; mes sessions : 15 s) passent avant ; ne pas rouvrir la question de la vitesse de la discussion. (2) Les anciens fichiers de son serveur (`cerveau/`, `memoire.json`, `discussions.json`) : « Efface-les après vérification » (vérifier d'abord que ses 47 notes sont bien dans la mémoire après la migration de la 0.128.0). (3) Les quatre services du système inutiles : « Oui, coupe-les ». Les trois se font dans UNE demande au serveur, après sa mise à jour en 0.128.0.

**Sur son serveur, après sa mise à jour en 0.128.0 (1/12, 9 h 39)** : migration terminée (51 versements) ; banque `proprio` : 63 souvenirs (47 `coffre`, 6 `retenu`, 10 `claude`), 47 documents `coffre:` ; anciens fichiers effacés avec son oui (`cerveau/`, `memoire.json`, `discussions.json`, `env.avant-rappel`), la dernière copie chiffrée du coffre est dans Drive (`cerveau-2026-12-01.jarvis`, 48 notes) ; ModemManager, udisks2, multipathd coupés, fwupd arrêté et sa minuterie désactivée. Rappel : 3,5 à 3,9 s (60 candidats), un à 12 s (échange) ; résultats justes sur les six questions. **Constat : ses notes sont toujours des souvenirs entiers** (un par note, 146 à 979 caractères) : reverser un document au contenu inchangé ne le fait pas relire par l'IA (Hindsight saute le contenu identique). Les faits retenus un par un (`memoire_retenir`, « retiens que ») sont, eux, réécrits par l'IA. Les découper demanderait d'effacer puis de reverser chaque note depuis la mémoire elle-même : **pas fait, pas prioritaire** (sa réponse : la vitesse de la discussion ne compte pas, mes sessions et les tâches asynchrones d'abord ; les résultats sont justes). Bruit vu sur les faits réécrits (leur suffixe « Involving: Le propriétaire » recoupe toute question qui le nomme) : écarté en 0.129.0 (coupe à la moitié du meilleur).

## Sa décision du 1/12 : tout passe dans Hindsight (0.128.0)

Le second cerveau (coffre, outils `cerveau_*`, toile dans l'app, copie de nuit) et la liste « Ce que JARVIS retient » sont retirés ; détail et ce qui reste sur le disque : `docs/jarvis-os.md`, 0.128.0. La règle « deux étages » du 30/11 ne vaut plus : tout se retient dans la mémoire, se voit et s'efface dans Réglages › Mémoire.

## L'IA est active sur son serveur (1/12/2026, 1 h 27)

Après sa connexion (`claude auth login` sous `memoire`, faite par lui), `install.sh ia` : Sonnet, effort moyen, contrôle conforme, une extraction en 5 à 13 s, aucun processus Claude au repos (`docs/demandes-serveur-en-attente.md`). **À savoir** : (1) Hindsight l'écrit lui-même à chaque démarrage : ce fournisseur « lance des appels automatiques sur l'abonnement Claude, ce qui peut entrer en conflit avec les conditions d'Anthropic » ; il recommande le fournisseur `anthropic` avec une clé d'API pour un serveur. Dit au propriétaire le 1/12 ; c'est son abonnement, sa décision. (2) Les 47 notes du coffre ont été versées **avant** l'IA (JARVIS avait déjà pris la 0.125.0) : elles sont retrouvées par le sens, mais sans faits extraits. Pour les reverser avec l'IA : supprimer `memoire-sync.json` du dossier de données de jarvis (une demande au serveur), JARVIS les reverse alors au cycle suivant (47 appels Sonnet, un à la fois). (3) Mémoire du serveur : rien de gros à reprendre ailleurs (inventaire du 1/12, même fichier) ; la piste reste l'offre au-dessus.

## Les portes dans JARVIS (0.125.0, branche `claude/notes-achats-redesign-wg3kjh`)

Détail : `docs/jarvis-os.md`, 0.125.0. En bref : `hindsight.mjs` (client local, seuil 0,1, filtre `interdit`, jamais d'exception) ; la discussion de JARVIS joint les souvenirs (repli sur le coffre si le service manque) ; le coffre est versé dans la mémoire (`coffre:<chemin>`, sens unique) ; « retenir seul ce qu'il dit » est un réglage **éteint d'origine** ; récapitulatif dans Réglages › Mémoire (« Effacer ») ; mes sessions : `memoire_rappeler`, `memoire_retenir`. Trois mémoires vivent côte à côte pendant l'essai (la liste « Ce que JARVIS retient » de la 0.37.0, le coffre, Hindsight) : à simplifier avec lui quand l'essai aura parlé.

## VPS-2 (2/12/2026) : plus de mémoire, même version allégée

Le serveur est passé au VPS-2 le 2/12 (contrôle de « Serveur JARVIS 3 », 16 h 19) : 4 cœurs, 7 745 Mo de mémoire vive (5 287 Mo disponibles), échange 618 Mo, disque 75 Go déjà agrandi, aucun service en échec. La mémoire vivait toujours aux réglages du VPS-1 : 1 697 Mo pour un plafond doux de 1 700 Mo (99,8 %), 2 fils de reclassement ; rappels mesurés 2,7 à 3,0 s (bons résultats : 0,99 et 0,98 ; « couleurs d'un écran » 0,39).
- **Version allégée gardée** (`hindsight-api-slim`) : le paquet complet apporte PyTorch et CUDA (3,2 Go de disque, 1,5 à 2 Go de mémoire vive) pour les mêmes fonctions et un modèle de recherche anglais : rien à y gagner.
- **Son choix** : 3 Go au plus (`MemoryHigh=3000M`, `MemoryMax=3500M`) et 4 fils (`MEMOIRE_FILS`, 4 par défaut) ; sous-commande `install.sh regler` (reprend l'unité et les réglages du kit, garde l'IA, son modèle, son effort et la clé ; l'ancien reste en `.avant-regler`) et `install.sh regler-retour`. Attendu (pas mesuré) : un rappel vers 1 à 1,5 s, comme dans le bac à sable sans échange. Les plafonds du reclassement (128 jetons, 60 candidats) ne changent pas : à 128 jetons les résultats sont les mêmes.
- L'écoute vocale reste « à la demande » (son choix).

## Ce qui reste

1. ~~L'avertissement de Hindsight~~ : tranché le 8/12/2026, le fournisseur `claude-code` (abonnement) reste.
2. ~~Relire les 47 notes du coffre avec l'IA~~ : fait le 8/12/2026 (demande nᵒ 24, ci-dessous).
3. Mes sessions : employer `memoire_rappeler` au début d'une tâche, à côté de `cerveau_index` (le connecteur les offre depuis sa 0.125.0) ; mettre à jour le paragraphe de `CLAUDE.md` et les deux notes du coffre sur la règle en deux étages, avec son oui.
4. Suivre quelques jours l'échange et la pression mémoire ; si ça gêne : l'offre au-dessus (VPS-2), pas un réglage.
5. Hermes (`local_external`, `retain_cron` reste faux) : seulement s'il le demande.

## Suites du 2/12/2026 (0.131.0, Gemini)

- **Étiquette et `context` par assistant** (`server.mjs`, `hindsight.mjs`, `index.html`) : `memoire_retenir` note `claude`, `gemini` (Antigravity / Gemini) ou `assistant:<nom>` avec le contexte correspondant et un horodatage ISO garanti sur chaque appel `retenir`. Réglages › Mémoire affiche « Retenu par Gemini le … » / « Retenu par Claude le … » / « Retenu par <nom> le … ».
- **Modèle mental « Profil »** (`jarvis-os/memoire/install.sh`) : sous-commandes `profil` (crée ou rafraîchit le modèle mental `id: "profil"`, `name: "Profil"`, sur la banque `proprio`, `mode: "full"`, `refresh_after_consolidation: false`, `refresh_cron: null` — aucun appel IA en tâche de fond) et `profil-retirer` (suppression propre en retour arrière). `hindsight.mjs` ajoute `modeleMental('profil')` (lecture directe sans appel IA), joignable par `memoire_rappeler` avec `avec_profil: true`.
- **Rappel automatique pour Claude dans T3 Code** (`jarvis-os/agents/install.sh`) : hook `UserPromptSubmit` (`~/.claude/hooks/memoire-rappel.py`, 700) qui appelle `memoire_rappeler` (`avec_profil: true`) sur `http://127.0.0.1:8787/mcp` au **premier message seulement** de chaque session (jamais de hook `Stop`/`SessionEnd`, jamais de retenue automatique). Jeton fixe « lecture » posé au clavier par `claude-rappel-jeton` dans `~/.config/jarvis/rappel-jeton` (600, interdit en lecture aux agents).

## Mesurer, et relire le coffre par l'IA (8/12/2026)

- **Pourquoi** : aucune mesure de la mémoire depuis le VPS-2 (le réglage 3 Go et 4 fils n'a pas de compte rendu dans le dépôt), aucun
  décompte des extractions par jour, et les 47 notes de l'ancien coffre sont toujours des blocs entiers (versées avant l'IA). Relevé
  « avant », par `memoire_rappeler` sur cinq questions : le bon souvenir arrive en tête 3 fois sur 5, il manque une fois (« ce qu'il a
  décidé pour la page Jarvis » : la note sur la refonte complète n'est pas rendue) ; des faits sans rapport passent à 0,90-0,99 à côté
  du bon. Les mêmes cinq questions se reposent après la relecture.
- **`install.sh mesurer`** (lecture seule, `outils.py`) : mémoire vive, pic, échange et processeur du service ; mémoire disponible du
  serveur ; banque (documents, souvenirs par type, opérations en attente ou en échec) ; documents par étiquette, avec ceux restés en un
  seul bloc ; documents nouveaux et extractions par l'IA (opérations « retain ») par jour sur 7 jours ; durée et nombre au-dessus du
  seuil de six rappels (le sixième hors sujet). Des chiffres seulement, jamais un contenu ni la clé.
- **`install.sh relire-coffre [max]`** : route `POST …/documents/{id}/reprocess` de Hindsight 1.3.0 (relit le texte gardé du document
  avec les réglages d'aujourd'hui, `force_reextract`, mêmes étiquettes ; le texte du document n'est jamais effacé). Un document à la fois,
  attend la fin de chacun (5 min au plus), s'arrête au premier échec ; la liste des documents relus est dans
  `/etc/memoire/relire-coffre.fait` (600), un nouveau passage reprend où le précédent s'est arrêté. Refus si l'IA est coupée. Coût
  attendu : 47 appels à Sonnet, environ 0,60 $ d'équivalent (calcul de la partie « Coût » ci-dessus, pas mesuré).
- **Ce que la relecture ne règle pas** : une note périmée (par exemple « Système/Vue d'ensemble », qui décrit encore Hermes et le second
  cerveau d'avant le 1/12) devient des faits périmés. Les retirer se fait dans Réglages › Mémoire.
- Banc : `essais/memoire/install.test.sh` (33, dont 5 nouveaux vus rouges sur le kit d'avant), contre un faux service
  (`essais/memoire/faux-hindsight.py`).
- **Mesuré sur son serveur (8/12/2026, 22 h 53, `mesurer`, avant relecture)** : service à 1 019 Mo plus 1 083 Mo dans l'échange (pic
  2 487 Mo ; plafond 3000M, 4 fils : le réglage du VPS-2 est bien posé) ; serveur 3 881 Mo disponibles, échange 2 339 Mo. Banque :
  190 documents, 363 souvenirs ; `claude` 137 documents (302 souvenirs), `coffre` 47 (47 blocs), `retenu` 4, `gemini` 2.
  Extractions par l'IA sur 7 jours : 32, 19, 23, 4, 7, 24, 20 (129, environ 18 par jour, soit environ 0,24 $ d'équivalent par jour au
  calcul de la partie « Coût »). Rappels : 2,6 à 2,9 s (pas 1 à 1,5 s comme attendu), 6 à 10 souvenirs au-dessus du seuil, le hors
  sujet à 0. **Le modèle mental « Profil » est absent (404)** : `memoire_rappeler` avec `avec_profil` et le rappel automatique de T3 Code
  (0.131.0) ne joignent donc rien ; `install.sh profil` le crée (1 appel à l'IA). Copie chiffrée de la nuit : `memoire-2026-12-08`, 300 souvenirs.
- **Relecture faite (8/12/2026, 21 h 54 à 22 h 04 UTC, demande nᵒ 24)** : 47 documents du coffre relus sans erreur (6 à 15 s chacun,
  3 d'essai puis 44 en 394 s) ; souvenirs du coffre 47 → 171, plus aucun bloc ; banque 363 → 493 souvenirs ; mémoire disponible jamais
  sous 3 611 Mo ; 0 erreur au journal. Rappels 2,7 à 3,5 s (contre 2,6 à 2,9 s), meilleur score monté sur deux questions (0,67 → 0,86 ;
  0,72 → 0,99), hors sujet toujours à 0.
- **Qualité, mêmes cinq questions après la relecture** : le bon souvenir en tête 4 fois sur 5 (3 avant) ; souvenirs pertinents parmi
  ceux rendus : environ 45 % (environ 30 % avant). Gagné : la question sur la façon de poser les questions rend 4 souvenirs justes en
  tête (avant : 1 hors sujet devant) ; la note périmée « Vue d'ensemble » ne sort plus. Reste faible : la question « ce qu'il a décidé
  pour la page Jarvis » rend encore surtout des décisions sans rapport à 0,96-0,99 (le reclassement note haut toute « décision » sur
  JARVIS) ; quelques faits se répètent entre notes voisines.
