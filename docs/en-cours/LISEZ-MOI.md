# Travail en cours : à reprendre, pas à refaire

Sa remarque du 26/11/2026. **Un chantier à la fois ; chaque chantier fini est fusionné et poussé avant le suivant.**

**Un seul « État » ici, court.** À chaque étape finie, il est **remplacé** (pas empilé : ce fichier se relit à chaque reprise) ; l'ancien part en tête de `docs/en-cours/archives.md`. Les états du 26/11 au 2/12 à midi y sont, texte inchangé.

## Méthode pour ne rien reperdre (sa demande du 27/11/2026)

- Chaque étape finie est commitée et poussée ; cette note est mise à jour dans le même commit.
- Un agent coupé par la limite n'est pas relancé pour finir un reste : la session principale finit à partir du travail sauvegardé.
- Bancs : `node essais/bancs.mjs` ; la CI GitHub Actions (`.github/workflows/bancs.yml`, quatre tâches) passe aussi tous les bancs à chaque poussée sur `main`, `claude/**` et `gemini/**` (hors docs) : la lire avant de relancer un passage complet ici.
- Pas de travail lourd dans l'heure qui précède ses routines (Veille 7 h 40, CRA de la semaine le vendredi à midi).
- À décider et risques du chantier F : `suite-mails.md` (dont la structure de `jours.json` pour le dépôt du CRA signé par Hermes) ; le dépôt du CRA signé : `suite-cra-signe.md`.

## État au 7/12/2026, après-midi (Claude ; branche `claude/dreamy-pascal-jagoj2`)

**Chantier : l'Assistant d'OpenBot prépare et décide (0.176.0).**
- Sur le serveur (7/12, 15 h 16) : JARVIS **0.175.0** (0.169.0 à 0.175.0 : Papiers pour OpenBot, consignes écrites seules, « de
  lui-même », l'Assistant confie, ses colis et les missions). Prouvé en réel : la notification de la réponse d'un bot (Recherche).
  Non éprouvé en réel : un vrai mail traité par le Réveil ; un colis marqué par l'Assistant ; une mission proposée par lui.
- Dans main (le numéro 0.175.0 était pris par les colis, ce chantier est la **0.176.0**),
  bancs touchés verts (`proactif`, `ordres-ob`, `server`, `openbot`, `mausbot`, `courrier`, `courrier-agent`, `trafic`, `skills`) :
  fiche jointe à chaque mail, registre de ce qui attend, ordres faits seul en routine (bornés ; l'ordre `commande` y reste refusé),
  mails sans traitement relancés, `assistant_bilan`, routine Réveil réécrite (`docs/jarvis-os.md`, 0.176.0).
- CI : la tâche « Serveur et kits » était rouge sur main depuis plusieurs fusions (banc `openbot`, 6 contrôles du garde : `garde.sh`
  imposait root comme propriétaire même au banc, la CI ne tourne pas en root ; banc `mausbot` : consigne plus alignée sur celle
  d'OpenBot). Corrigés dans cette branche, vus rouges puis verts sans root (`runuser -u nobody`).
- Fusionné (PR #458, 4ec0f7d ; CI : un passage complet vert, le second avec le banc `ecran` instable, vert ici). **Demande groupée
  nᵒ 6 envoyée à « Serveur JARVIS 4 » le 7/12 à 16 h 35** (mise à jour de JARVIS, `consignes.sh appliquer`, lecture de
  `/api/proactif` et du journal ; texte dans `docs/demandes-serveur-en-attente.md`). À faire : lire son résultat (`list_events`) et le
  noter ici et dans `docs/jarvis-os.md`.
- Preuve attendue en réel : au premier mail, `courrier_a_traiter` rend la fiche ; le message du Réveil a la forme « Prêt … → Ton
  geste … » ; au Bilan suivant, la ligne 📊.
- Pas fait dans cette version : aucun écran dans l'app pour ce qui attend et le bilan (API seulement).
- Toujours ouvert (d'avant) : notification « Mail parti » absente sur l'iPhone ; jeton « MausBot » à suspendre ; canal « Demandes »
  à créer ; pièces jointes envoyées dans le chat d'OpenBot (à étudier). Tâche quotidienne des mises à jour des agents :
  `docs/jarvis-os-reprise.md`.
