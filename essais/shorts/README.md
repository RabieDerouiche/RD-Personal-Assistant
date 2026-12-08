# Maquette : un Short « astuce du jour » en motion design

But : juger sur pièces, sans compte et sans rien publier, un Short vertical (1080 × 1920, 30 images par seconde) fabriqué par
code. Essai du 8/12/2026 ; aucune chaîne, aucun envoi à YouTube.

Un premier format (des cartes de texte lues par une voix, rendues image par image dans Chromium) a été écarté le jour même :
il ressemblait à un diaporama. Il reste dans l'historique du dépôt (`essais/shorts/fabriquer.mjs`, `gabarit.html`).

## Ce qui est là : `motion/`

- `scripts/petit-modele.json` : le texte, phrase par phrase, avec sa scène (`dit` : ce que la voix prononce ; `sous` : ce qui
  s'affiche ; `mesure` : d'où vient le chiffre annoncé).
- `voix.mjs` : fait dire chaque phrase par Piper, écrit la bande son (`public/voix.wav`) et le minutage des scènes et des mots
  (`src/minutage.json`). Ces deux fichiers sont fabriqués, pas dans le dépôt.
- `src/Astuce.jsx` : la composition Remotion (React). Cinq scènes calées sur la voix : accroche (chiffre qui claque, pièces),
  problème (cartes de tâches avalées par une puce, piles de pièces, tampon), astuce (aiguillage, jetons qui suivent leur chemin),
  preuve (deux barres, tampon, étiquettes), fin (mention en grand, liste à cocher). Sous-titres par groupes de trois mots, le mot
  dit dans un bloc de couleur ; volets de couleur entre les scènes ; mention « résultat variable » à l'écran tout du long.
- Icônes : `lucide-react` (licence ISC). Polices : Unbounded et Space Grotesk (`@fontsource`, licence OFL). Remotion : gratuit
  pour un particulier ou une société de trois personnes au plus. Aucun logo, image, extrait ni musique de tiers.

```
cd essais/shorts/motion && npm install
PIPER=<piper> node voix.mjs scripts/petit-modele.json <fr_FR-tom-medium.onnx>
npx remotion render src/index.jsx Astuce <sortie.mp4> --browser-executable=<chrome-headless-shell> --codec=h264 --crf=18
```

## Mesures (bac à sable, 4 cœurs, 8/12/2026)

- Rendu Remotion : 82 s pour 30 s de vidéo (897 images), avec le `chrome-headless-shell` de Playwright.
- Piper (voix libres `rhasspy/piper-voices`, pas de clonage) : 1 à 1,7 s de calcul pour 10 à 12 s de son.
- Chatterbox multilingue (libre, clonage) avec sa voix par défaut, en français, sur processeur : 37 s de calcul pour 6 s de son ;
  sur un script de 11 phrases, quatre phrases fausses à la transcription. Pas retenu tel quel ; non essayé avec une voix
  française en référence.
- Contrôle de la voix : la bande son est transcrite (faster-whisper, modèle `small`) et comparée au texte.
- Contrôle de l'image : des images tirées de la vidéo rendue sont relues à chaque retouche (pas encore de mesure automatique
  des dépassements dans ce format).

Ce que la maquette ne fait pas : choisir les sujets, cloner une voix, bruitages et musique, publier, lire les statistiques.
