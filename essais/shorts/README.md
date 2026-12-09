# Maquettes : des Shorts « astuce du jour » en motion design

But : juger sur pièces, sans compte et sans rien publier, des Shorts verticaux (1080 × 1920, 30 images par seconde) fabriqués
par code. Essai du 8/12/2026 ; aucune chaîne, aucun envoi à YouTube. La méthode et les règles du format sont dans la skill
`shorts` (`.claude/skills/shorts/SKILL.md`).

Écartés le jour même, dans l'historique du dépôt : des cartes de texte lues par une voix (un diaporama), puis un premier Short
animé dont le rythme était trop rapide.

## Le moteur en service : `hyper/` (HyperFrames)

HyperFrames (paquet npm `hyperframes` 0.10.25, Apache 2.0) rend une page HTML animée par GSAP, image par image. Un Short =
un script (`scripts/<id>.json`) et un film (`films/<id>.html`).

| Film | Style | Ce que le spectateur peut refaire |
|---|---|---|
| `contexte` | `verre` | `/context`, `/compact` (avec ce qu'il faut garder), `/clear` |
| `eclaireur` | `editorial` | un sous-agent en lecture seule sur un modèle léger : le fichier `.claude/agents/<nom>.md` et ses quatre champs |
| `instructions` | `papier` | un fichier d'instructions court et un tableau « où lire quoi », sans `@` devant les chemins |
| `silence` | `verre` | `curl -s -o /dev/null -w "%{time_total}"` comparé au délai d'attente du programme |
| `fenetre` | `papier` | `/usage` avant de lancer, et trois règles pour ne pas vider une réserve partagée |

Seconde série (9/12/2026) : sujets tout public, plan 2 (image remplie), style `verre`, mascotte `follet`.

| Film | Décor | Ce que le spectateur peut refaire |
|---|---|---|
| `preuve` | `barres` | une règle à écrire dans ses instructions : « fait » seulement avec la preuve montrée, sinon « pas vérifié » |
| `oubli` | `vagues` | repartir sur une conversation neuve avec une note de passation (décisions, état, prochaine étape) |
| `page` | `points` | deux règles : ce qui est lu est une donnée ; rien ne sort sans accord |
| `modele` | `anneaux` | comparer la même tâche sur un modèle léger et sur un grand |
| `invente` | `grille` | trois réflexes : ouvrir le lien de la source, demander le passage exact, autoriser « je ne sais pas » |

Troisième série (9/12/2026) : sujets techniques sur plusieurs outils, plan 2, style `verre`, mascotte `puce`, 49 à 57 s.

| Film | Outil | Ce que le spectateur peut refaire |
|---|---|---|
| `hooks` | Claude Code | `/hooks` ; `PostToolUse` avec le filtre `Edit\|Write` ; `PreToolUse` qui bloque `rm` par le code de sortie 2 |
| `paralleles` | Claude Code, multi-agent | `claude --worktree <nom>` dans deux terminaux ; `.worktreeinclude` pour `.env` ; `/usage` avant de lancer |
| `mcp` | MCP (Claude Code, n8n, Hermes) | `claude mcp add --transport http <nom> <url>` ; `/mcp` ; `--scope project` et `.mcp.json` |
| `feuvert` | n8n | revue humaine d'un outil (nœud AI Agent, section Human review, canal) ; `$tool.name`, `$tool.parameters` |
| `hermes` | Hermes Agent | `MEMORY.md` et `USER.md` lus au début de session ; `/new` ; limites de taille ; `cat ~/.hermes/memories/MEMORY.md` |

`films/mascottes.html` : planche des trois formes proposées (`follet`, `puce`, `lutin`), sans sous-titres (champ
`sousTitres: false` du script).

- `caler.py` : relit `voix.wav` avec faster-whisper et remplace, dans `minutage.json`, l'instant de chaque mot par celui
  de la voix (`<python> caler.py <dossier>`).
- `monter.mjs` : lit le script et le minutage, résout les expressions entre doubles accolades du film (`mot('…')`,
  `S.<scène>`, `son(…)`, `orbe(…)`), et écrit un projet HyperFrames complet : fond du style, film, sous-titres mot à mot,
  voix, effets sonores, polices et GSAP copiés sur place, image de boucle.
- `film.sh` : `./film.sh <id> voix` (voix puis calage : `PIPER`, `VOIX`, `CALER`), `./film.sh <id>` (montage et contrôle), `./film.sh <id> vues <instants>` (planche d'images fixes),
  `./film.sh <id> rendre` (boucle, contrôle, MP4, puis son ramené à -16 LUFS : `./film.sh <id> niveau` le refait seul).
- `lire-controle.mjs` : résume `hyperframes check --json`, vert ou rouge.
- `lot.sh` : une étape (`voix`, `controle`, `vues`, `ecoute`, `rendre`) sur plusieurs films, une ligne par film, pour
  tourner en arrière-plan. Mesuré le 9/12/2026 sur `preuve` : voix et calage 31 s, contrôle 14 s, planche 9 s, écoute 15 s.
- `ecouter.py` : transcrit la voix et la compare au texte dit, phrase par phrase (100 mots sur 104 retrouvés pour `preuve` ;
  les écarts sont des homophones et un mot déformé, « prouvra »).
- La mascotte est dessinée dans `monter.mjs` ; sa forme vient du champ `mascotte` du script (`orbe`, `follet`, `puce`,
  `lutin`), la même dans tous les films d'une série.

### Refaire

```
cd essais/shorts/hyper && npm install
export SORTIE=<dossier hors du dépôt>
PIPER=<piper> VOIX=<dossier des voix piper> CALER=<python avec faster-whisper> ./film.sh contexte voix
./film.sh contexte                      # montage et contrôle
./film.sh contexte vues 0,4.5,12,20,45  # planches : $SORTIE/contexte-vues/
HYPERFRAMES_BROWSER_PATH=<chrome-headless-shell> ./film.sh contexte rendre   # $SORTIE/contexte.mp4
```

Voix d'essai : Piper, `fr_FR-siwis-medium` et `fr_FR-tom-medium` (dépôt `rhasspy/piper-voices`).

### Mesures (8/12/2026, conteneur à 4 cœurs)

- Durées : 37 à 46 s. Contrôle : une dizaine de secondes. Planche de 15 à 20 images : une quinzaine de secondes.
- Rendu en pleine taille : environ 70 s par film avec le `chrome-headless-shell` de Playwright, environ 150 s avec un Chrome
  complet (capture par copie d'écran).
- Zone sûre mesurée avec le contrôle : texte entre 288 et 1 248 px de haut, 120 et 888 px de large. Les cinq premières
  maquettes (`motion/`) avaient leur mention permanente vers 1 480, donc hors de cette zone.
- Niveau sonore à la sortie du rendu : de -12,7 à -16,3 LUFS selon la voix ; les cinq sont ramenés à -16 LUFS.
- Bande son relue par transcription (faster-whisper, modèle `small`) : les phrases reviennent ; restent des défauts de la
  voix d'essai (« repaies », « s'arrête », « puisent » mal rendus). `curl` se dit correctement une fois écrit « queurle ».
- **Mots calés sur la voix** (seconde série) : avant `caler.py`, l'instant de chaque mot était réparti au nombre de
  lettres ; l'écart avec la voix réelle était de 0,13 à 0,24 s en moyenne et de 0,53 à 1,11 s au pire selon le film.
  78 à 103 mots sur 88 à 108 sont retrouvés dans la transcription ; les autres sont placés entre leurs voisins.
- La voix d'essai dit mal « Ton IA » (« ton yat ») et « te cite » : les scripts disent « Ton assistant », « te donne ».
  Rendu de la seconde série : 119 à 133 s par film ; première et dernière image identiques à 0,987 ou plus (SSIM).
- Avertissements laissés : sous-titres nombreux dans un seul fichier, titre de fin lu moins longtemps que la règle (voulu :
  c'est le retour de la boucle), un sous-titre large et un tampon au bord droit de la zone de TikTok.

### D'où viennent les faits

- Les problèmes viennent de notes de ce dépôt (`docs/en-cours/LISEZ-MOI.md`, `docs/memoire.md`) : conversations longues qui
  relisaient 358 000 à 519 000 jetons par étape ; fichier d'instructions passé de 14 976 à 12 895 jetons ; mémoire qui
  répondait en 8 s quand son client abandonnait à 4 s ; agents lancés ensemble qui ont vidé la fenêtre d'usage ; lecture
  confiée à des agents en lecture seule sur un modèle moins cher. Chaque chiffre est donné comme un ordre de grandeur.
- Les commandes et les réglages ont été relus le 8/12/2026 dans la documentation de Claude Code
  (`code.claude.com/docs/en/` : pages `commands`, `sub-agents`, `memory`, `costs`) : `/context`, `/compact [instructions]`,
  `/clear`, `/usage` ; champs `name`, `description`, `tools`, `model` d'un sous-agent ; « moins de 200 lignes » par fichier
  d'instructions ; un chemin précédé de `@` est chargé au démarrage.
- Seconde série, pages relues le 8 et le 9/12/2026 : fenêtre de contexte et précision qui baisse quand elle se remplit
  (`platform.claude.com/docs/en/build-with-claude/context-windows`) ; injection par un contenu lu et parades (accord humain
  pour une action à risque, contenu externe séparé : `genai.owasp.org/llmrisk/llm01-prompt-injection/`) ; commencer par
  un modèle plus rapide et moins cher (`platform.claude.com/docs/en/about-claude/models/choosing-a-model`) ; « même les
  modèles les plus avancés » peuvent écrire du faux, et trois parades (autoriser « je ne sais pas », citations mot pour
  mot, sources : `platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations`), ce que
  disent aussi l'aide d'OpenAI (`help.openai.com/en/articles/8313428`) et celle de Google
  (`support.google.com/gemini/answer/13594961`). Le « dix fois moins » de `modele` est la mesure d'un petit essai de ce
  dépôt (`docs/en-cours/LISEZ-MOI.md`), donnée comme telle.
- Troisième série, pages relues le 9/12/2026 : `code.claude.com/docs/en/hooks` (événements, filtre `Edit|Write`, code de
  sortie 2 qui bloque, exemple qui refuse `rm`), `/common-workflows` et `/worktrees` (`--worktree`, `.claude/worktrees/`,
  branche `worktree-<nom>`, `.worktreeinclude`, fichiers ignorés perdus à la sortie), `/mcp` (`claude mcp add`, `/mcp`,
  `--scope project`, `.mcp.json`, serveurs d'un dépôt cloné en attente d'accord) ;
  `docs.n8n.io/advanced-ai/human-in-the-loop-tools/` (revue humaine, canaux, `$tool.name`, `$tool.parameters`, prompt
  système) ; `hermes-agent.nousresearch.com/docs/user-guide/features/memory` (`MEMORY.md` 2 200 caractères, `USER.md`
  1 375, instantané figé au début de session, `/new`, Telegram) et `/context-files`.
- Personnalité : les guides de praticiens consultés (vidIQ, fluxnote, engineerscodex sur Fireship) convergent sur une
  accroche sans salut dans les deux premières secondes, du code lisible sur mobile, une solution rapide et le récit
  honnête de ce que l'IA a raté ; aucune donnée chiffrée fiable sur la personnalité d'une chaîne.
- Voix d'essai : « Clôde » devient « Cloud », « agent IA » devient « agenda » ; écrire « Claude », « work tree »,
  « slash new » dans `dit`.
- Écarté de la seconde série parce que réservé aux développeurs : les paquets inventés (arXiv 2406.10279 : 5,2 % des
  paquets conseillés par les modèles commerciaux et 21,7 % par les modèles ouverts n'existaient pas) et `npm view`.
- Monétisation des Shorts, relue le même jour dans l'aide de YouTube (`support.google.com/youtube/answer/72851` et
  `/1311392`) : 1 000 abonnés et 10 millions de vues de Shorts admissibles en 90 jours ; un contenu qui a l'air fait avec un
  modèle n'est pas rémunéré. D'où la règle : une mise en scène par Short.
- Il n'existe pas de statistiques publiques vérifiées sur les Shorts les plus vus de cette niche ; le choix des sujets
  s'appuie sur les plaintes documentées (limites d'usage atteintes trop vite, contexte).

## Les cinq premières maquettes : `motion/` (Remotion)

Cinq scripts et cinq styles (`Papier`, `Editorial`, `Pop`, `Espace`, `Verre`) rendus avec Remotion, gardés pour comparer.
`voix.mjs` sert aux deux moteurs : script → son et minutage (scènes, phrases, groupes de sous-titres, temps de chaque mot
réparti au nombre de lettres ; pauses de 0,3 s entre phrases et 0,6 s entre scènes ; `DEST=<dossier>` choisit où écrire).
`planche.mjs` et `rendre.sh` ne servent qu'à ces cinq maquettes.

Essai à part : Chatterbox multilingue (pour une voix clonée libre) donnait quatre phrases fausses sur onze en français avec
sa voix par défaut ; non retenu en l'état.

## Licences

HyperFrames (Apache 2.0), GSAP 3.15 (licence standard gratuite), polices Fontsource sous licence libre OFL (Rubik, Inter,
JetBrains Mono, Fraunces, DM Sans, Playfair Display), effets sonores du paquet HyperFrames (licence de contenu Pixabay :
libres dans une vidéo, non redistribuables seuls, donc jamais commités), Piper et ses voix (à relire voix par voix avant un
usage commercial). Pour `motion/` : Remotion (gratuit pour une personne ou une société de trois personnes au plus),
`lucide-react` (ISC), photo : `motion/public/images/SOURCES.md`.

## Ce que la maquette ne fait pas

Pas de musique ; pas de voix définitive ; pas de publication ; pas de mesure d'audience. Le son (voix, effets, mixage) et
le mouvement ne sont contrôlés que par transcription et par images fixes.
