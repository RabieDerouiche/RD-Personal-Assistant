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
- **Sur le serveur le 7/12 à 16 h 26 : JARVIS 0.176.0** (fusion : PR #458 ; demande groupée nᵒ 6). Consigne de l'Assistant
  réécrite (`appliquer`, 7 « a-jour », « Lis d'abord sa fiche » et « Ton geste » présents). Registre `proactif` : premier relevé à
  16 h 27, 2 relances à traiter, 0 échéance, 0 brouillon suivi ; journal sans ligne « proactif : » ni exception.
- Ce que fait la 0.176.0 (`docs/jarvis-os.md`) : fiche jointe à chaque mail, registre de ce qui attend, ordres faits seul en routine
  (bornés ; l'ordre `commande` y reste refusé), mails sans traitement relancés, `assistant_bilan`, routine Réveil réécrite.
- Non éprouvé en réel : aucun mail arrivé depuis la relance (donc aucune fiche vue) ; le message du Réveil sous la forme « Prêt … →
  Ton geste … » ; les 2 relances rendues à l'Assistant ; un ordre fait seul ; la ligne 📊 du Bilan ; un colis marqué ; une mission
  proposée. À lire au prochain passage : le compte rendu du Réveil (18 h 15 ou au premier mail), puis l'état `proactif`.
- CI : la tâche « Serveur et kits » était rouge sur main depuis plusieurs fusions (banc `openbot`, 6 contrôles du garde : `garde.sh`
  imposait root comme propriétaire même au banc, la CI ne tourne pas en root ; banc `mausbot` : consigne plus alignée sur celle
  d'OpenBot). Corrigés dans cette branche, vus rouges puis verts sans root (`runuser -u nobody`).
- Pas fait dans cette version : aucun écran dans l'app pour ce qui attend et le bilan (API seulement).
- Toujours ouvert (d'avant) : notification « Mail parti » absente sur l'iPhone ; jeton « MausBot » à suspendre ; canal « Demandes »
  à créer ; pièces jointes envoyées dans le chat d'OpenBot (à étudier). Tâche quotidienne des mises à jour des agents :
  `docs/jarvis-os-reprise.md`.
