# Carnet des Shorts : ce qui a été fait, ce qui marche, ce qui est écarté

La référence avant tout nouveau script. Les autres fichiers en dépendent : `sujets.md` (banque de sujets à piocher),
`README.md` (pièces, commandes, mesures), la skill `shorts` (règles du format). Ses avis mot pour mot et ses décisions
sont dans la mémoire (`memoire_rappeler` : « Shorts ») ; ici on ne tient que l'état et la leçon qu'on en tire.

## S'en servir

1. **Avant de proposer un sujet** : le chercher ici, dans « Tous les scripts » (déjà fait ?) et dans « Écartés » (refusé ?).
   Un sujet écarté ne se repropose pas, sauf avec un fait nouveau, qu'on dit.
2. **Avant d'écrire sur un outil qu'on utilise** : sa doc, sa skill et la mémoire d'abord ; on part de ce qu'on a vécu.
3. **Après chaque avis sur une série** : mettre à jour le statut de chaque film, ajouter la leçon dans « Ce qui marche,
   ce qui ne marche pas » (avec le pourquoi), et retenir son avis dans la mémoire. Dans le même commit que la série.
4. **Une nouvelle série** part des bases (statut « base ») ; les sujets nouveaux complètent le lot. Script d'origine
   copié une fois dans `hyper/scripts/bases/`.

Statuts : **base** (gardé, à retoucher puis à sortir) · **à remonter** (bon sujet, trop simple) · **à revoir** (pas
d'avis précis : à lui montrer de nouveau avant de le jeter ou de le garder) · **écarté** (ne se reprend pas) ·
**brouillon** (pas fini) · **essai** (fait pour tester le format, pas pour sortir).

## Tous les scripts (9/12/2026)

| Film | Série · sujet · outil | Statut, et pourquoi |
|---|---|---|
| `contexte` | 1 · `/context`, `/compact`, `/clear` · Claude Code | essai : série faite pour choisir un style (trois gardés) ; fond pas jugé |
| `eclaireur` | 1 · un sous-agent en lecture seule sur un petit modèle · Claude Code | essai, idem |
| `instructions` | 1 · un fichier d'instructions court, « où lire quoi » · Claude Code | essai, idem |
| `silence` | 1 · mesurer le délai d'un programme qui attend · `curl` | essai, idem |
| `fenetre` | 1 · `/usage` avant de lancer, une réserve partagée · Claude Code | essai, idem |
| `preuve` | 2 · « fait » seulement avec la preuve · tout assistant | à remonter : série jugée trop basique (pour grands débutants) |
| `oubli` | 2 · repartir sur une conversation neuve avec une passation · tout assistant | à remonter, idem |
| `page` | 2 · ce qui est lu est une donnée, rien ne sort sans accord · tout assistant | à remonter, idem |
| `modele` | 2 · même tâche, petit et grand modèle · tout assistant | à remonter, idem |
| `invente` | 2 · la source inventée, trois réflexes · tout assistant | à remonter, idem |
| `hooks` | 3 · `PostToolUse`, `PreToolUse` · Claude Code | écarté : sujet trop spécifique, il ne parle qu'à peu de monde |
| `paralleles` | 3 · deux sessions en parallèle (worktrees) · Claude Code | à revoir : geste irréaliste (personne ne « demande des worktrees ») ; le besoin, lui, est réel |
| `mcp` | 3 · brancher un serveur MCP · Claude Code, n8n, Hermes | à revoir : geste évident (ajouter un MCP en ligne de commande) |
| `feuvert` | 3 · revue humaine avant qu'un outil agisse · n8n | à revoir : série « presque bonne », pas d'avis sur ce film |
| `hermes` | 3 · sa mémoire, `MEMORY.md` et `USER.md` · Hermes Agent | à revoir, idem |
| `cle` | 4 · une clé d'API qui fait payer à l'usage au lieu de l'abonnement · Claude Code | **base** |
| `memoire` | 4 · un agent qui oublie d'un message à l'autre · n8n | à revoir : pas dans les bases désignées |
| `agents` | 4 · un seul `AGENTS.md` pour plusieurs outils · Claude Code, Codex, Cursor, Gemini CLI | **base** |
| `entrainement` | 4 · le réglage qui sert à entraîner le modèle · Grok, ChatGPT, Gemini, Claude | à revoir : pas dans les bases désignées |
| `telegram` | 4 · le bot muet : l'identifiant autorisé · Hermes Agent | **base** |
| `nod` | 4 bis · Claude par clé d'API, plafond du mois · Nod | brouillon : écrit d'après la doc publique comme si l'outil était nouveau, alors qu'on l'utilise ; à reprendre de `docs/nod.md` |
| `mascottes` | planche des trois mascottes | essai (pas un Short) |

## Écartés : ne pas reproposer

| Sujet | Pourquoi | Date |
|---|---|---|
| Les hooks de Claude Code | trop spécifique | 9/12 |
| Les demandes d'autorisation sans fin de Claude Code | périmé : le mode auto est le mode de départ depuis la v2.1.283 | 9/12 |
| Le bot Telegram ouvert à tous | faux problème : Hermes Agent et OpenClaw refusent tout le monde par défaut | 9/12 |
| Ajouter un serveur MCP en ligne de commande, comme geste | geste évident | 9/12 |
| « Demande des worktrees » comme geste | geste irréaliste | 9/12 |
| Les astuces pour grands débutants seuls (niveau de la série 2) | trop basique ; on monte d'un niveau sans tomber dans la niche des développeurs | 9/12 |

## Ce qui marche, ce qui ne marche pas

| Leçon | Pourquoi | Vue sur |
|---|---|---|
| Trois styles gardés : papier découpé clair, éditorial clair à grande typographie, sombre à cartes translucides (`verre`) | choisis sur cinq maquettes | série 1 |
| Viser plus haut que le grand débutant, sans tomber dans la niche des développeurs | la série 2 était trop simple | série 2 |
| Un vrai problème que des gens ont, jamais un faux | un faux problème ne retient personne et décrédibilise | série 3 |
| L'outil nommé et montré dès la première image | découvert au milieu, le spectateur ne sait pas s'il est concerné | série 3 |
| Le geste que les gens font vraiment (l'interface, le réglage), pas une commande que personne ne tape ni une évidence | sinon rien à refaire chez soi, ou rien d'appris | série 3 |
| Contexte d'abord (la situation, pourquoi ça coince), puis la solution expliquée sans se presser ; durée libre | la série 3 allait trop vite à la solution | séries 3 et 4 |
| Mélanger les outils et les publics d'une série à l'autre ; un Short peut ne viser qu'un public | une chaîne pour tous, pas chaque film | série 4 |
| Le vécu fait les meilleurs sujets (clé qui fait payer, bot muet, fichier d'instructions commun) | concret, prouvé, rare en ligne | série 4 |
| Ne jamais écrire sur un outil qu'on utilise comme si on le découvrait | on perd le vécu, qui est la valeur du film | `nod` |
| Les séries se construisent sur les bases, pas de zéro | on améliore ce qui marche au lieu de tout rejouer | 9/12 |

## Sortie

Rien n'est publié. La sortie se fera par lots (ni tout d'un coup, ni un par jour ou par semaine) ; un film n'entre dans un
lot qu'une fois retouché, rendu et revu par lui. Lots sortis : aucun.
