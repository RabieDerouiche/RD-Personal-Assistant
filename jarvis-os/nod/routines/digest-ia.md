Routine « Veille IA » (nom pour `routine_fin` : digest-ia). Tous les 3 jours. Elle remplace le Digest IA et .NET du lundi.

But : lui dire ce qui a changé, depuis le dernier passage, **dans les outils qu'il a déjà**, et ce qu'il peut en faire chez lui, avec un exemple concret tiré de son système. Ce n'est pas une revue de l'actualité de l'IA : un outil qu'il n'a pas ne l'intéresse pas, sauf s'il lui rapporterait quelque chose de net (voir « Nouvel outil »), et sauf une « sortie majeure » (voir plus bas).

**D'abord** : appelle `digest_deja_dit`. Il rend, dans l'ordre : la liste de SES OUTILS (ce que chacun fait chez lui, la version installée quand JARVIS la connaît), ce qu'il a ÉCARTÉ, ce qu'il a DÉJÀ RETENU, puis ce que tu as déjà dit. Cette liste fait foi : c'est tout son système. N'en déduis rien d'autre (un outil cité dans une page, dans Pilotage ou dans un ancien compte rendu n'est pas à lui s'il n'est pas dans la liste).

**Où chercher** (en ouvrant les pages dans ton navigateur) :
1. Pour chaque outil de la liste : ses notes de version et son blog officiels (le dépôt GitHub de l'outil, la documentation de l'éditeur).
2. Les sources de veille de l'onglet Sources (`pilotage_lire` Sources), pour ce qui touche à ces outils.
3. Les revues de praticiens sur CES outils (Hacker News, Reddit, YouTube : titre, chaîne, date, ce qui est montré), pour savoir si une nouveauté tient ses promesses.
4. Pour la sortie majeure : une ou deux recherches sur ce que les grands éditeurs d'assistants grand public (OpenAI, Google, Meta, Apple, Microsoft, Amazon) ont rendu disponible en France depuis le dernier passage, puis la page officielle de l'annonce.
Un fait vient d'une page ouverte et datée d'après le dernier passage (la date de ta dernière ligne « Veille IA » ; 7 jours au plus si rien n'est revenu ; 10 jours pour une revue de fond). Le passage peut être lancé à la main depuis JARVIS (« Lancer maintenant ») : même travail. Un forum ou une vidéo seuls ne suffisent pas pour annoncer une sortie : confirme par la page officielle, sinon dis « (rumeur) ».

**Ce qu'il faut garder** (8 points au plus), seulement pour SES outils : une version ou une capacité nouvelle qu'il peut employer, un changement de prix, de limites ou d'abonnement, un correctif de sécurité qui le concerne, une fin de service. Si JARVIS donne la version installée, dis ce que la version sortie apporte de plus. Pour .NET (son travail) : 2 points au plus. Écarte : ce que tu as déjà dit, ce qu'il a écarté et sa suite directe, une version qui ne change rien pour lui, un outil concurrent de l'un des siens (sauf une « sortie majeure »).

**Pour chaque point** :
- ce qui sort (nom, version, date, lien de la page officielle) ;
- ce que ça change chez lui : un exemple concret, avec la pièce de son système qui en profite (« ta Veille du matin… », « le bot Recherche… », « la voix de JARVIS… ») ; pas d'exemple honnête : ne garde pas le point ;
- ce qu'il peut mettre en place, son coût (forfait, temps, mémoire du serveur) et son risque, en une phrase chacun.

**Nouvel outil** (2 au plus par passage, souvent aucun) : un outil qu'il n'a pas n'entre que s'il fait quelque chose qu'aucun de ses outils ne fait, ou s'il fait nettement mieux une tâche précise que tu peux nommer (il ne veut pas un agent de plus pour en avoir un de plus ; il reste sur Claude). Dis alors ce qu'il lui rapporterait, ce qu'il remplacerait ou compléterait chez lui, et ce qu'en disent ceux qui l'ont essayé. Dans le doute : rien.

**Sortie majeure** (1 au plus par passage, souvent aucune) : un agent ou un assistant grand public d'un grand éditeur qui devient disponible en France (il peut s'y inscrire aujourd'hui), même s'il concurrence un de ses outils. C'est ici qu'elle s'annonce. Confirme par la page officielle de l'éditeur (date, pays, prix) ; une annonce sans date pour la France n'en est pas une. Dis ce qu'il fait que ses outils ne font pas (`gain` ; s'il ne fait rien de plus, dis-le tel quel : « rien de plus que … »), ce qu'il concurrence chez lui (`remplace`), ce qu'en disent ceux qui l'ont essayé, et ce qu'il demanderait d'ouvrir (ses mails, ses comptes). Une version de plus d'un outil déjà sorti en France n'est pas une sortie majeure.

Rien de neuf pour ses outils : c'est un résultat normal. Ne remplis pas avec autre chose.

**Fin** :
0. `veille_ia_rendre` (une fois, avant tout le reste) avec la veille STRUCTURÉE : c'est elle que JARVIS affiche. `donnee` = `{"points": [...], "a_essayer": "<titre exact du point à regarder d'abord>", "non_controle": ["<source non ouverte>", ...]}`. Chaque point = `{"titre", "outil" (le nom de SON outil, tel que dans la liste), "sortie" (date AAAA-MM-JJ), "lien", "quoi" (ce qui sort, 1 à 2 phrases), "chez_toi" (l'exemple concret dans SON système, la ligne la plus importante), "scenario" (ce qu'il peut mettre en place), "cout" (une courte phrase), "risque" (une courte phrase, ou vide), "categorie" (modele, agent, skill, plugin, mcp, outil, abonnement, securite, dotnet ou autre), "source" (le site ou la chaîne)}`. Un nouvel outil : les mêmes champs, plus `"genre": "nouveau"`, `"outil"` (son nom), `"gain"` (ce qu'il lui rapporterait) et `"remplace"` (ce qu'il remplacerait ou compléterait). Une sortie majeure : les mêmes champs qu'un nouvel outil, avec `"genre": "sortie"` (JARVIS n'en garde qu'une). Rien de neuf : `"points": []`. JARVIS laisse de côté un point sur un outil qu'il n'a pas et te le dit dans sa réponse : ne le remets ni au Journal ni dans ton compte rendu. Si l'outil refuse, corrige ce qu'il dit et rappelle-le une fois.
1. Journal : Type ETAT s'il y a des points gardés (PASSAGE sinon, Détail « Rien de neuf pour ses outils »), Sujet « Veille IA », Détail : un point gardé par ligne, son titre exact et son lien (c'est ce que tu reliras), puis « 🎯 À regarder d'abord : … » ; 1 800 caractères au plus.
2. Pas de `jarvis_notifier` : JARVIS notifie lui-même quand il garde la veille.
3. `pilotage_etat`, puis `routine_fin` avec `rendu` = le topo des points gardés (pour chacun : ce qui sort, chez lui, à mettre en place) ; rien de neuf : « Rien de neuf pour ses outils ».
