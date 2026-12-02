# Travail en cours : à reprendre, pas à refaire

Sa remarque du 26/11/2026 : « tu recommences à chaque session, fais les choses séquentiellement ». **Un chantier à la fois ; chaque chantier fini est fusionné et poussé avant le suivant.**

**Un seul « État » ici, court.** À chaque étape finie, il est **remplacé** (pas empilé : ce fichier se relit à chaque reprise) ; l'ancien part en tête de `docs/en-cours/archives.md`. Les états du 26/11 au 2/12 à midi y sont, texte inchangé.

## Méthode pour ne rien reperdre (sa demande du 27/11/2026)

- Chaque étape finie est commitée et poussée ; cette note est mise à jour dans le même commit.
- Un agent coupé par la limite n'est pas relancé pour finir un reste : la session principale finit à partir du travail sauvegardé.
- Bancs : `node essais/bancs.mjs` ; la CI GitHub Actions (`.github/workflows/bancs.yml`, quatre tâches) passe aussi tous les bancs à chaque poussée sur `main`, `claude/**` et `gemini/**` (hors docs) : la lire avant de relancer un passage complet ici.
- Pas de travail lourd dans l'heure qui précède ses routines (Veille 7 h 40, CRA de la semaine le vendredi à midi).
- À décider et risques du chantier F : `suite-mails.md` (dont la structure de `jours.json` pour le dépôt du CRA signé par Hermes) ; le dépôt du CRA signé : `suite-cra-signe.md`.

## État au 2/12/2026, 13 h (Claude ; branche `claude/dreamy-cray-blnxpg`)

**Fin de l'essai Gemini** (sa décision du 2/12 : « pas encore le moment de switcher » ; il se fait rembourser Google AI Pro). Ses choix du QCM de 12 h 30 :
- **Gemini retiré du serveur**, compte `agents`, Claude (`~/rd-claude`) et les kits gardés pour une future étude (`docs/antigravity.md`, « Fin de l'essai ») ; `GEMINI.md` et `jarvis-os/agents/` restent dans le dépôt.
- **T3 Code éteint, pas désinstallé** (≈ 576 Mo de mémoire vive rendus) : le rallumer = `systemctl --user enable --now t3code.service` sous `agents`.
- **Mises à jour de sécurité et redémarrage du serveur** (en attente depuis le 24/11).
- **Bascule de l'app derrière Tailscale : code seulement** (0.132.0, sans effet tant que `JARVIS_APP_URL` n'est pas posé) ; le plan serveur reste en réserve dans `docs/demandes-serveur-en-attente.md`.
- **Rangement fait sur le serveur le 2/12 à 12 h 36** (« Serveur JARVIS 2 », avec son oui) : Gemini effacé (agy 280 Mo, connexions, copie, caches), T3 Code arrêté, quatre sauvegardes de /root effacées, cache apt et journaux (≈ 1,5 Go de disque rendus), mémoire disponible 1 677 → 2 002 Mo, 7 paquets mis à jour, routage déjà à 0, puis redémarrage programmé (noyau 7.0.0-44). Détail : `docs/demandes-serveur-en-attente.md`. **Contrôles d'après le redémarrage confiés à « Serveur JARVIS 3 »** (créée à 12 h 38 à sa demande ; la 2 les avait lancés 4 s trop tôt) : à relire dans son fil.

**Repris de Gemini et fusionné** (relu par Claude ; tests ciblés verts : `hindsight` 19, `verrou` 52, `commandes` 52, `fiab-a5` 38, `server` 451, kit `agents` 58, kit `memoire` 24 ; la CI passe le reste) :
- 0.130.0 (déjà dans `main`) : commandes triées par date de livraison puis statut, « livrée » aussitôt dans les passées.
- Sécurité du serveur (déjà dans `main`) : garde-fou des fichiers (recherche par un dossier parent, `..` dans un motif, entrée illisible), OAuth 2.1 (`resource`, comparaisons à temps constant, essais par code), lots MCP bornés à 20, en-têtes de mail sans saut de ligne, téléchargements Drive bornés en flux, lectures coupées proprement. Relu : sans régression visible (le refus des outils hors liste ne s'applique qu'aux outils que le garde-fou voit déjà).
- **0.131.0** (branche `gemini/memoire-hindsight`) : chaque souvenir porte l'assistant qui l'a retenu (`claude`, `gemini`, `assistant:<nom>`), avec `context` et date ; Réglages › Mémoire dit « Retenu par … » ; `memoire_rappeler` peut joindre le modèle mental « Profil » (`avec_profil`) ; le hook de rappel pour Claude dans T3 Code (inutile tant que T3 Code est éteint).
- **0.132.0** (branche `gemini/tailscale-app-url`, renumérotée : les deux branches portaient 0.131.0).

**2/12, après-midi (Claude) : ses nouvelles demandes, dans son ordre (QCM de 13 h)** :
1. **0.133.0 : plus aucun nom de bot de Grok Bot à l'écran** (fait, bancs verts, en CI) ; consigne de la discussion de JARVIS sans l'équipe de Grok.
2. **Radar** (fait, dans la 0.133.0 ; `radar.test.mjs` 186) : l'achat refait (L.N.C) était fondu dans le plan remboursé, faute d'identifiant PayPal dans ses mails ; corrigé, et son Radar se répare seul au premier tic après sa mise à jour (réparation des plans en version 2).
3. **Lecture des mails** : *fait, 0.134.0* : le guetteur (toutes les 5 minutes, un mail nouveau réveille le Radar, les commandes, les initiatives ; avant, le Radar ne lisait qu'une fois par jour) ; le Radar prévient d'un abonnement à valider, d'une résiliation, d'une hausse (une notification groupée, en journée). *Reste* : commandes et initiatives (questions quand c'est flou), et : chaque nouveau mail regardé sous tous les angles (abonnement nouveau ou résilié, achat, commande, échéance) et reflété dans JARVIS ; flou → carte « Est-ce bien X ? » dans « Pour moi » **et notification** (son choix). Aujourd'hui : commandes et initiatives toutes les 15 min, courrier 5 min, Radar à part.
4. **Page Commandes refaite** : *fait, 0.135.0* (agent, relu et fusionné par Claude ; `commandes.test.mjs` 66, 14 vus rouges ; segments de l'app 86, 93, 94, 99 à 101, 135 : 67 verts) : nom = article (marque à part, variante générique et mot coupé retirés ; sinon un libellé du mail ; sinon Claude sans outil, 12 mails par jour au plus), vendeur nettoyé, doublons fusionnés ou question « Est-ce la même commande ? » (Pour moi + notification), la carte ouvre la fiche, plus de « Détail ». *Écart* : une commande vue chez la place de marché garde le nom de la place de marché, la marque en sous-titre. *Pas vu* : sur son iPhone et ses vrais mails. Le plan d'origine (pour mémoire ; ses captures du 2/12 : `commandes.mjs`, `construire()`, `deriver()`, `marchandDe()`, `articlesDe()` ; app : Achats › Commandes, bloc 0.126.0 et 0.130.0) :
   - *Nom* = l'article principal nettoyé, jamais « Commande chez … » : espace entre une marque en capitales et le nom (« PETITE AMELIEMaison de poupée » → « Maison de poupée … », la marque en sous-titre), variante générique retirée (« Taille : Taille Unique »), pas de coupe au milieu d'un mot (« châtea… ») ; sans article lisible, l'IA (Haiku, sans outil, budget borné, comme les factures du Radar) donne l'article ou une catégorie (« Coffret de parfums »).
   - *Marchand* : « Customer Service (Parfums de Marly) » → « Parfums de Marly » (nom générique + parenthèse : la parenthèse) ; « Petite Amélie via Operator Marketplace L » → « Petite Amélie » (place de marché nommée à part si connue : La Redoute).
   - *Doublons* : la commande Petite Amélie vue deux fois (La Redoute le 30/11, « via Operator Marketplace L » le 1/12, 88,90 €). Fusion sûre si même numéro, même suivi, ou même article principal à 3 jours ; dans le doute, carte « Est-ce la même commande ? » dans « Pour moi » et notification (son choix du 2/12).
   - *Carte* : toucher la carte ouvre la fiche ; plus de bouton « Détail » ; « C'est livré » reste.
   - *Fraîcheur* : le guetteur (0.134.0) relit les commandes à chaque mail nouveau.
   - Avant de coder : `memoire_rappeler` (ses goûts d'écran), bancs `commandes.test.mjs` (contrôle d'abord, vu rouge) et segment de l'app des commandes ; mesurer la page (segment 86).
   - *Ses mots, résumés* : nom = l'article principal ou sa catégorie (jamais « Commande chez … »), doublons fusionnés (ex. Petite Amélie vue chez La Redoute et « via Operator Marketplace »), marchand propre (pas « Customer Service (…) »), la carte s'ouvre au toucher (plus de bouton « Détail »), mise à jour à chaque lecture des mails.
5. **Jeux vidéo** : une tuile « Jeux » à part dans Espaces (son choix) ; plateforme PS5 ou PC (ou les deux) ; jaquette officielle sans fond blanc ; deux prix au moins : PSN et ailleurs (enseignes, jeu physique) pour la PS5, Steam et ailleurs pour le PC, **sites de clés compris** (Instant Gaming, Eneba, Kinguin : son choix). **Veille des prix tous les jours vers 18 h**, sans exception (sa demande du 2/12) : pour chaque jeu suivi, où l'acheter et le meilleur prix. Gestes : « Je l'ai acheté » avec plateforme, boutique et prix proposés (tout facultatif), « Acheté » sans détail, « Retirer du suivi ».

**Attend de lui** : « Mettre à jour » dans JARVIS (0.129.0 à 0.132.0) ; rouvrir le coffre après le redémarrage (carte « Coffre ») ; retirer « Antigravity » des assistants reliés de JARVIS et supprimer le client OAuth « Gemini-Jarvis » dans Google Cloud.

**Reste, non commencé** :
- Le modèle mental « Profil » de Hindsight (`bash /root/rd/jarvis-os/memoire/install.sh profil`, un appel à l'IA par son abonnement) : une demande au serveur, avec son oui, après sa mise à jour en 0.132.0.
- JARVIS, sa liste du 30/11 : fluidité des changements de page (la transition en deux temps attend sa décision), proactivité sur ses autres mails (à cadrer avec lui), noms de bots hors d'Achats (Grok Bot s'arrête le 3/12), photo de l'article d'une commande (impossible tant que Gmail ne rend que le texte).
- Pas commencé depuis le 28/11 : vérifier avant chaque lancement de Claude Code qu'aucun `CLAUDE.md` ou `.claude/` étranger n'est apparu dans un dossier de travail ; trois points non prouvés de la relecture de sécurité (relais du portail, ports locaux hauts, « retenir » à la voix) ; relecture de Panier ; son avis sur l'iPad (`/maquettes/ipad/`).
- À surveiller : décembre, premier dépôt du CRA signé par Hermes ; deux contrôles de l'agenda sont sautés les deux derniers jours du mois (événement d'essai hors de la grille), pas un défaut de la page.
