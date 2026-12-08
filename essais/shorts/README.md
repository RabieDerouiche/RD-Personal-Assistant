# Maquettes : des Shorts « astuce du jour » en motion design

But : juger sur pièces, sans compte et sans rien publier, des Shorts verticaux (1080 × 1920, 30 images par seconde) fabriqués
par code. Essai du 8/12/2026 ; aucune chaîne, aucun envoi à YouTube. La méthode et les règles du format sont dans la skill
`shorts` (`.claude/skills/shorts/SKILL.md`).

Deux formats ont été écartés le jour même et restent dans l'historique du dépôt : des cartes de texte lues par une voix
(un diaporama), puis un premier Short animé dont le rythme était trop rapide.

## Ce qui est là : `motion/`

Cinq scripts, cinq styles, pour comparer et recomposer (un style, une mascotte, un ton, un type de sous-titres).

| Script (`scripts/`) | Style (`src/styles/`) | Ce qui le distingue |
|---|---|---|
| `dix-outils.json` | `Papier.jsx` | clair, formes découpées avec leur ombre, mascotte robot |
| `session-longue.json` | `Editorial.jsx` | clair, grande typographie, filets, courbes tracées, un seul rouge |
| `fichier-instructions.json` | `Pop.jsx` | une couleur vive par scène, contours épais, la feuille est le personnage |
| `panne-silencieuse.json` | `Espace.jsx` | sombre, tableau de bord ; le seul avec une photo (`public/images/SOURCES.md`) |
| `agents-paralleles.json` | `Verre.jsx` | sombre aux lueurs colorées, jauge circulaire, agents lumineux |

- `voix.mjs` : script → `public/<id>.wav` et `src/minutage/<id>.json` (scènes, phrases, groupes de sous-titres, temps de
  chaque mot réparti au nombre de lettres). Pauses : 0,3 s entre phrases, 0,6 s entre scènes, fin courte pour la boucle.
- `src/commun.jsx` : ressorts lents, sous-titres, mention permanente, scènes, boucle (les douze dernières images reviennent
  sur la première ; la dernière phrase de chaque script se termine par la première).
- `src/index.jsx` : une composition par minutage présent ; le style vient du champ `style` du script.
- `planche.mjs` : rendu en petit et une image toutes les 1,5 s sur une seule planche (le contrôle visuel).
- `rendre.sh` : rendu en pleine taille, puis planche tirée de la vidéo rendue.

## Refaire

```
cd essais/shorts/motion && npm install
PIPER=<piper> VOIX=<dossier des voix piper> node voix.mjs scripts/dix-outils.json
node planche.mjs dix-outils            # contrôle : out/dix-outils-planche.jpg
./rendre.sh <dossier de sortie> dix-outils
```

Voix d'essai : Piper, `fr_FR-siwis-medium` et `fr_FR-tom-medium` (dépôt `rhasspy/piper-voices`). Navigateur du rendu :
le `chrome-headless-shell` de Playwright (variable `NAVIGATEUR` pour un autre).

## Mesures (8/12/2026, conteneur à 4 cœurs)

- Durées : 39 à 45 s par Short.
- Planche (échelle 0,3) : 1 à 2 minutes par Short. Rendu en pleine taille : voir la dernière ligne de `rendre.sh` à chaque
  passage.
- Bande son relue par transcription (faster-whisper, modèle `small`) : les phrases reviennent, avec des homophones
  (« coût » entendu « coup ») ; une voix d'essai, pas la voix définitive.
- Chatterbox multilingue (essayé pour une voix clonée libre) : quatre phrases fausses sur onze en français avec sa voix par
  défaut ; non retenu en l'état.

## D'où viennent les faits des scripts

Tous viennent de notes de ce dépôt (`docs/en-cours/LISEZ-MOI.md`, `docs/memoire.md`, `docs/instructions-detail.md`) :
dix outils examinés et aucun installé, un outil mesuré environ 12 % plus cher sur trois questions ; des conversations
longues qui relisaient 358 000 à 519 000 jetons par étape ; un fichier d'instructions passé de 14 976 à 12 895 jetons ;
une mémoire qui répondait en 8 s quand son client abandonnait à 4 s ; des agents lancés en parallèle qui ont vidé la
fenêtre d'usage. Aucun produit tiers n'est nommé à l'écran, et chaque chiffre est donné comme un ordre de grandeur.

## Licences

Remotion (gratuit pour une personne ou une société de trois personnes au plus), `lucide-react` (ISC), polices Fontsource
sous licence libre OFL (Fraunces, DM Sans, Playfair Display, Inter, Lilita One, Rubik, Unbounded, Space Grotesk,
JetBrains Mono), Piper et ses voix (à relire voix par voix avant un usage commercial). Photo : `public/images/SOURCES.md`.

## Ce que la maquette ne fait pas

Pas de musique ni de bruitages ; pas de voix définitive ; pas de publication ; pas de mesure d'audience. Le son et le
mouvement ne sont contrôlés que par transcription et par images fixes.
