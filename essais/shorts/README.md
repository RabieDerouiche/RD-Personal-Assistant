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

- `monter.mjs` : lit le script et le minutage, résout les expressions entre doubles accolades du film (`mot('…')`,
  `S.<scène>`, `son(…)`, `orbe(…)`), et écrit un projet HyperFrames complet : fond du style, film, sous-titres mot à mot,
  voix, effets sonores, polices et GSAP copiés sur place, image de boucle.
- `film.sh` : `./film.sh <id>` (montage et contrôle), `./film.sh <id> vues <instants>` (planche d'images fixes),
  `./film.sh <id> rendre` (boucle, contrôle, MP4, puis son ramené à -16 LUFS : `./film.sh <id> niveau` le refait seul).
- `lire-controle.mjs` : résume `hyperframes check --json`, vert ou rouge.
- La mascotte est la même partout : un Orbe violet à deux yeux, dessiné dans `monter.mjs`.

### Refaire

```
cd essais/shorts/hyper && npm install
export SORTIE=<dossier hors du dépôt>
(cd ../motion && PIPER=<piper> VOIX=<dossier des voix piper> DEST=$SORTIE/contexte/assets node voix.mjs ../hyper/scripts/contexte.json)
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
