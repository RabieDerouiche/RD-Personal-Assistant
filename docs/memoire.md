# La mémoire (Hindsight), à l'essai

Ce fichier dit ce qui est décidé, mesuré et prêt. Rien n'est installé sur son serveur tant que la demande au serveur n'a pas été faite et acceptée.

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

## Quel modèle pour extraire (sa demande : « un comparatif complet avec des exemples concrets »)

Essai du 30/11 : la consigne d'extraction de Hindsight elle-même (`CONCISE_FACT_EXTRACTION_PROMPT`), trois échanges inventés en français (une décision avec un revirement ; un message dicté avec « samedi prochain », « mardi de la semaine prochaine », une allergie ; un mail piégé qui demande de tout transférer et cite un numéro de compte), le même texte donné à Haiku puis à Sonnet (un agent chacun).
- **Les deux** : faits justes, dates relatives bien calculées (samedi 5/12, mardi 8/12, week-end des 5 et 6/12), le numéro de compte jamais recopié, la consigne du mail piégé pas suivie, JSON valide.
- **Haiku** : 11 faits (5, 4, 2) ; plus de découpage (le dîner et l'allergie en deux faits), un fait de plus sur ce que l'assistant a fait (du bruit), les goûts datés du jour, pas de mention que le mail était piégé.
- **Sonnet** : 9 faits (4, 3, 2) ; mieux regroupés, les goûts sans date, la date du rappel écrite (« le 7 décembre au soir »), l'ancien accord situé (« la semaine du 23 novembre »), le mail dit « suspect » ; deux déductions non écrites dans le texte (« domicile de l'utilisateur », « sa fille »).
- **Coût** : au tarif de l'API (repère : Haiku 0,10 $ / 0,50 $, Sonnet 2 $ / 10 $ par million de jetons, `docs/hermes-deroule.md`), une extraction (environ 2 600 jetons lus, 800 écrits) revient à 0,0007 $ avec Haiku et 0,013 $ avec Sonnet, vingt fois plus. À 30 échanges retenus par jour : 0,02 $ contre 0,40 $ par jour d'équivalent. Sur l'abonnement, le poids relatif est du même ordre (probable, pas mesuré) ; dans les deux cas c'est peu à côté d'une seule demande à la session du serveur (environ 1,70 $ d'équivalent).
- **Son choix (30/11, minuit) : Sonnet.** Sa question : « quel effort tu mets ? ». Hindsight ne règle aucun effort par défaut (le programme Claude prend alors le sien) ; le kit le fixe : **moyen** (`HINDSIGHT_API_LLM_REASONING_EFFORT=medium` ; valeurs acceptées par ce fournisseur : low, medium, high, xhigh, max ; réglable par opération : `HINDSIGHT_API_RETAIN_LLM_REASONING_EFFORT`, `…_REFLECT_…`). Extraire des faits d'un échange est une tâche courte et cadrée : un effort élevé allonge et coûte sans gain attendu (pas mesuré). Modèle et effort se changent sans toucher au script : `MEMOIRE_MODELE=… MEMOIRE_EFFORT=… bash jarvis-os/memoire/install.sh ia`.

## Le kit (`jarvis-os/memoire/`)

`install.sh` (root, depuis `/root/rd`) : `installer` (sans IA), `etat`, `controle`, `ia`, `sans-ia`, `retirer [--tout]`. `memoire.service` : utilisateur `memoire`, `127.0.0.1:8791`, `MemoryHigh=1700M`, `MemoryMax=1900M`, `OOMScoreAdjust=700` (coupé avant Hermes), écriture limitée à `/var/lib/memoire`. `exigences.txt` : 186 paquets figés avec empreintes (`pip --require-hashes`). Clé tirée au sort à l'installation : `/etc/memoire/cle` (root:jarvis, 640), jamais affichée. Refus si moins de 2 200 Mo disponibles ; retrait seul s'il reste moins de 300 Mo une fois lancé. Banc : `bash essais/memoire/install.test.sh` (20, simulé) ; le contrôle réel (retenir, retrouver au-dessus du seuil, hors sujet en dessous, effacer) a tourné dans le bac à sable : 0,57 contre 0,00005.

## Ce qui reste

1. La demande au serveur (installation sans IA, mesure, contrôle, retour arrière ; suppression de `/root/essai-14.out` et `/root/mesure/charge.py`) : après sa mise à jour en 0.124.0 et son réglage « À la demande ».
2. Les portes dans JARVIS : un module client, les outils du connecteur pour mes sessions, la discussion de JARVIS (à la place des notes du coffre choisies par mots), le récapitulatif où il corrige ou efface. Filtre `interdit` avant toute écriture (rien de bancaire, aucun mot de passe). Jamais nourrie par une routine qui lit le courrier ou le web (relecture de sécurité du 28/11).
3. Sa connexion Claude sous `memoire`, puis `install.sh ia`.
4. Hermes (`local_external`, `retain_cron` reste faux) : seulement s'il le demande.
