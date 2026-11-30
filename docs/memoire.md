# La mémoire (Hindsight), à l'essai

Ce fichier dit ce qui est décidé, mesuré et prêt. L'installation sur son serveur (sans IA) a été lancée le 1/12/2026 à 0 h 40 ; son compte rendu : `docs/demandes-serveur-en-attente.md`.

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

## Les portes dans JARVIS (0.125.0, branche `claude/notes-achats-redesign-wg3kjh`)

Détail : `docs/jarvis-os.md`, 0.125.0. En bref : `hindsight.mjs` (client local, seuil 0,1, filtre `interdit`, jamais d'exception) ; la discussion de JARVIS joint les souvenirs (repli sur le coffre si le service manque) ; le coffre est versé dans la mémoire (`coffre:<chemin>`, sens unique) ; « retenir seul ce qu'il dit » est un réglage **éteint d'origine** ; récapitulatif dans Réglages › Mémoire (« Effacer ») ; mes sessions : `memoire_rappeler`, `memoire_retenir`. Trois mémoires vivent côte à côte pendant l'essai (la liste « Ce que JARVIS retient » de la 0.37.0, le coffre, Hindsight) : à simplifier avec lui quand l'essai aura parlé.

## Ce qui reste

1. Le compte rendu de l'installation sur son serveur (session « Serveur JARVIS 2 » : installation lancée le 1/12 à 0 h 40, sans IA) : `docs/demandes-serveur-en-attente.md`.
2. Fusionner la 0.125.0, puis sa mise à jour par « Mettre à jour » : la carte des Réglages apparaît, le coffre est versé dans la mémoire dans les deux minutes.
3. Sa connexion Claude sous `memoire` (lui seul), puis `install.sh ia` (Sonnet, effort moyen : le kit de la branche ; celui de la fusion n° 292 disait encore Haiku).
4. Mes sessions : employer `memoire_rappeler` au début d'une tâche, à côté de `cerveau_index` ; mettre à jour le paragraphe de `CLAUDE.md` et les deux notes du coffre sur la règle en deux étages, avec son oui.
5. Hermes (`local_external`, `retain_cron` reste faux) : seulement s'il le demande.
