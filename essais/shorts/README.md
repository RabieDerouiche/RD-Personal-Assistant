# Maquette : des Shorts d'actualité IA fabriqués par code

But : juger sur pièces, sans compte et sans rien publier, ce que donnerait un Short (1080 × 1920, 30 images par seconde) fabriqué
d'un bout à l'autre par un script : texte → voix → images → vidéo. Essai du 8/12/2026 ; aucune chaîne, aucun envoi à YouTube.

- `fabriquer.mjs` : lit un script JSON, fait dire chaque phrase (Piper, ou un dossier de sons déjà faits par un autre moteur),
  en tire le minutage (scènes, sous-titres par groupes de trois mots), mesure la mise en page, puis rend les images dans Chromium
  (Playwright) et assemble la vidéo avec ffmpeg. `--verifier` : minutage et mise en page seulement ; `--images-seules` : une
  image fixe par scène.
- `gabarit.html` : la page qui dessine. Tout est une fonction du temps (`dessiner(t)`), donc le rendu est le même à chaque passage.
  Six scènes : `titre`, `fait`, `chiffre`, `liste`, `avis`, `fin`. `depassements()` rend tout ce qui sort de sa zone ; la
  fabrication s'arrête s'il y en a (vu échouer sur un titre et un sous-titre trop longs).
- `scripts/*.json` : trois scripts d'essai. `dit` est ce que la voix prononce, `sous` ce qui s'affiche ; `verifie` garde les pages
  où chaque fait a été relu. Aucun logo, aucune image, aucun extrait ni musique de tiers.

```
PIPER=<chemin de piper> node essais/shorts/fabriquer.mjs essais/shorts/scripts/dots-france.json \
  --sortie <dossier> --voix piper:<fr_FR-tom-medium.onnx>
```

## Mesures (bac à sable, 4 cœurs, 8/12/2026)

- Rendu : 79 à 157 s pour une vidéo de 40 à 50 s (deux rendus à la fois pour les plus longs).
- Piper (voix libres `rhasspy/piper-voices`, pas de clonage) : 1 à 1,7 s de calcul pour 10 à 12 s de son.
- Chatterbox multilingue (libre, clonage) avec sa voix par défaut, en français, sur processeur : 37 s de calcul pour 6 s de son ;
  sur un script de 11 phrases, quatre phrases fausses à la transcription (mots inventés, une phrase qui déraille sur 11 s).
  Pas retenu tel quel. Non essayé : avec une voix française en référence.
- Contrôle de la voix : chaque bande son est transcrite (faster-whisper, modèle `small`) et comparée au texte ; trois mots mal
  prononcés ont été repérés ainsi et remplacés dans les scripts.

Ce que la maquette ne fait pas : choisir les sujets, écrire les scripts, cloner une voix, publier, lire les statistiques.
