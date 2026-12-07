# Travail en cours : à reprendre, pas à refaire

Sa remarque du 26/11/2026. **Un chantier à la fois ; chaque chantier fini est fusionné et poussé avant le suivant.**

**Un seul « État » ici, court.** À chaque étape finie, il est **remplacé** (pas empilé : ce fichier se relit à chaque reprise) ; l'ancien part en tête de `docs/en-cours/archives.md`. Les états du 26/11 au 2/12 à midi y sont, texte inchangé.

## Méthode pour ne rien reperdre (sa demande du 27/11/2026)

- Chaque étape finie est commitée et poussée ; cette note est mise à jour dans le même commit.
- Un agent coupé par la limite n'est pas relancé pour finir un reste : la session principale finit à partir du travail sauvegardé.
- Bancs : `node essais/bancs.mjs` ; la CI GitHub Actions (`.github/workflows/bancs.yml`, quatre tâches) passe aussi tous les bancs à chaque poussée sur `main`, `claude/**` et `gemini/**` (hors docs) : la lire avant de relancer un passage complet ici.
- Pas de travail lourd dans l'heure qui précède ses routines (Veille 7 h 40, CRA de la semaine le vendredi à midi).
- À décider et risques du chantier F : `suite-mails.md` (dont la structure de `jours.json` pour le dépôt du CRA signé par Hermes) ; le dépôt du CRA signé : `suite-cra-signe.md`.

## État au 6/12/2026, soir (Claude ; branche `claude/brave-edison-dwkil1`)

**Ses 12 demandes du 6/12** (routines, jeux, sites, finances, ordres, Trafic, pièces jointes, versions, PS5, OCR, MCP, OpenBot).
- Fusionné (PR #443) : **0.165.0** (`docs/jarvis-os.md`) : routines de Nod mises en pause sans rien à faire ; jeux notifiés
  seulement sous le prix d'hier (même plateforme, même sorte) ; Trafic du jour ; page « Équipe » avec « Demander la mise à jour »
  (outil `jarvis_versions` pour Claude Code) ; bot « Conseiller » d'OpenBot (`jarvis-os/openbot/bots/finances.md`).
- Fusionné (PR #444) : **0.166.0**, **0.167.0** et **0.168.0** (cartes PSN de 50 à 150 €, toujours cherchées,
  alerte sous 80 %) : ordres de l'Assistant d'OpenBot vers JARVIS (`jarvis_ordre`, faits tout
  de suite, annulables dans la page OpenBot) ; jeux ailleurs par les comparateurs (Ledenicheur, Idealo,
  GG.deals, AllKeyShop) et code PSN pour la PS5.
- Tâche quotidienne des mises à jour en place (6/12) : session « Mises à jour des agents » (`session_01JvDfwyhr2GQTLwDowCmo63`,
  dans le cloud, ouverte après la mise à jour du serveur en 0.168.0 : elle voit `jarvis_versions`), réveillée chaque jour à 9 h 40
  (Paris) par la tâche planifiée `trig_012cTJw8g459dpeiHCHt1nDf` ; méthode : `docs/jarvis-os-reprise.md`. Son premier envoi à la
  session du serveur demandera la carte « appareil de confiance ». La première session (`session_01JvDfx1rfAEBWnD1q2zx75c`) est
  archivée.
- 7/12 : **0.169.0** relire « À trier » (Papiers › Déposer : lus, OCR compris, proposés, déplacés après son oui) ; **0.170.0** prix PC
  de GG.deals (sa clé : `jarvis-os/ggdeals/cle.sh poser`, tapée par lui) ; **0.171.0** « Relier un agent » (Réglages) et consignes
  d'OpenBot écrites seules (`jarvis-os/openbot/consignes.sh`, minuterie horaire ; `docs/openbot.md`, « 7/12/2026 »).
- Fusionné (PR #447, 7e880a2) et **sur le serveur le 7/12 à 9 h 08** : 0.169.0 à 0.171.0. OCR installé (`/home/jarvis/ocr`, 387 Mo, « QUITTANCE DE LOYER » lu).
  Consignes d'OpenBot : 7 agents trouvés (dossiers `OpenBot/Agents/agent-…`), minuterie `jarvis-openbot-consignes.timer` à :07 ;
  au premier passage la consigne de l'Assistant était en retard et a été réécrite (l'ancienne dans `avant/`). Clé GG.deals : à poser par lui.
- Depuis le 7/12 (PR #448) : la session du serveur fait la mise à jour de JARVIS elle-même (étape 0 de chaque demande groupée).
- Fusionné (PR #449) et **sur le serveur le 7/12 à 9 h 50** : **0.172.0** ses Papiers pour OpenBot ; consigne de l'Assistant réécrite
  (`appliquer`), 7 « a-jour ». Fichiers du chat : `OpenBot/Shared/Transfers`. Le lien de dépôt répond 404 à un jeton inconnu.
- Fusionné (PR #451, 92c208f) et **sur le serveur le 7/12 à 10 h 20** : **0.173.0** OpenBot de lui-même (chaque mail de la boîte
  principale en file, réveil immédiat ou en lot de 15 min ; routines dans la consigne, 3 sections vérifiées). Relevé à 10 h 41 : aucune
  erreur, `toutDepuis` posé, aucun mail arrivé encore (non éprouvé en réel). Reste pour lui : recoller une dernière fois les 3 textes
  d'une ligne (`jarvis-os/openbot/routines.md`). Le premier mail reçu sera le premier essai (à lire : `lotReveil`, son brouillon).
- Fusionné (PR #453, a3e864b) et **sur le serveur le 7/12 à 11 h 20** : **0.174.0** l'Assistant confie. Relais installé, Local scripts
  activé par lui sur les 4 bots, essai vers Recherche « envoyee » (11 h 25) ; verrou de lecture du dossier `automation` pour Claude
  (managed-settings). Clé GG.deals posée (600 root, drop-in chargé) ; aucun appel encore journalisé : preuve au prochain relevé des jeux PC.
  Non éprouvé : la notification de la réponse d'un bot sur son iPhone ; un vrai mail traité par le Réveil (0.173.0).
- Notification de Recherche reçue sur son iPhone (7/12) : le chemin de « L'Assistant confie » est prouvé. Routines recollées (textes d'une ligne).
- Fusionné (PR #456, ca6d7ec) et **sur le serveur le 7/12 à 15 h 16** : **0.175.0** ses colis (`commandes_lire`, `jarvis_ordre` type
  commande) et les missions (consigne ; l'outil était déjà hérité). Consigne de l'Assistant réécrite, 7 « a-jour ». Une vraie demande
  confiée par l'Assistant à Recherche est passée par le relais à 11 h 26 (« envoyee »).
- Ses demandes du 7/12 (proactivité, confier, colis, missions) sont toutes livrées. Non éprouvé en réel : un vrai mail traité par le
  Réveil ; un colis marqué par l'Assistant ; une mission proposée par lui ; le dépôt d'une photo (papiers_deposer).
- Fait le 7/12 : fusion ; demande groupée au serveur. Ce qui suit est l'ancien plan, gardé pour mémoire : OCR (`install/ocr.sh`), `git pull` de
  `/root/rd`, `consignes.sh chercher` puis `installer`, redémarrage de JARVIS après sa clé GG.deals ; puis les manques d'OpenBot
  face à Grok Bot (fichiers du chat, Papiers, tout dans une conversation, plus d'actions).
- Constaté : l'OCR des papiers (0.148.0) n'a jamais été installé sur le serveur (demande groupée restée « en préparation »,
  `docs/demandes-serveur-en-attente.md`) ; et il ne relit pas les papiers déjà rangés.
- Pièces jointes envoyées dans le chat d'OpenBot : un modèle ne peut pas recopier une photo dans un appel d'outil ; il faut que JARVIS
  lise le fichier là où OpenBot le garde : à étudier dans OpenBot (non vérifié).
- Toujours ouvert (d'avant) : notification « Mail parti » absente sur l'iPhone ; jeton « MausBot » à suspendre ; consignes d'OpenBot
  à recoller, canal « Demandes » à créer.
