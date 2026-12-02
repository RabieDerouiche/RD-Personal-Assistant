# Travail en cours : à reprendre, pas à refaire

Sa remarque du 26/11/2026 : « tu recommences à chaque session, fais les choses séquentiellement ». **Un chantier à la fois ; chaque chantier fini est fusionné et poussé avant le suivant.**

**Un seul « État » ici, court.** À chaque étape finie, il est **remplacé** (pas empilé : ce fichier se relit à chaque reprise) ; l'ancien part en tête de `docs/en-cours/archives.md`. Les états du 26/11 au 2/12 à midi y sont, texte inchangé.

## Méthode pour ne rien reperdre (sa demande du 27/11/2026)

- Chaque étape finie est commitée et poussée ; cette note est mise à jour dans le même commit.
- Un agent coupé par la limite n'est pas relancé pour finir un reste : la session principale finit à partir du travail sauvegardé.
- Bancs : `node essais/bancs.mjs` ; la CI GitHub Actions (`.github/workflows/bancs.yml`, quatre tâches) passe aussi tous les bancs à chaque poussée sur `main`, `claude/**` et `gemini/**` (hors docs) : la lire avant de relancer un passage complet ici.
- Pas de travail lourd dans l'heure qui précède ses routines (Veille 7 h 40, CRA de la semaine le vendredi à midi).
- À décider et risques du chantier F : `suite-mails.md` (dont la structure de `jours.json` pour le dépôt du CRA signé par Hermes) ; le dépôt du CRA signé : `suite-cra-signe.md`.

## État au 2/12/2026, 17 h (Claude ; branche `claude/keen-fermat-q3ltz3`)

L'état d'avant (13 h, avec ses demandes 1 à 5 de l'après-midi : 0.133.0 à 0.136.0) est en tête de `archives.md`.

**VPS-2 en place** (contrôle de « Serveur JARVIS 3 », 16 h 19, lecture seule) : 4 cœurs, 7,7 Go (5,3 Go libres), disque 75 Go déjà agrandi, aucun service en échec, coffre rouvert à 16 h 13, JARVIS en 0.136.0. Restes vus : la règle ufw 3773 (T3 Code, éteint) toujours ouverte sur Tailscale ; `/root/rd` et `/opt/rd` pas au même commit. **Nod** : une autre session le prépare (sa réponse au QCM) : ne pas y toucher d'ici.

**0.137.0** (fait, bancs verts ; `docs/jarvis-os.md`, 0.137.0 ; `docs/journal-jarvis.md`) : Jeux d'après ses captures (prix PSN lus sur la page publique du jeu, vérifié sur le vrai magasin ; jaquette et prix officiels visibles avant la recherche de Claude ; quatre historiques par source ; carte et fiche refaites) ; « C'est retiré » pour un colis en point relais.

**Mémoire (son QCM du 2/12, 17 h)** : 3 Go et 4 cœurs pour Hindsight, version allégée gardée ; écoute vocale laissée « à la demande ». Kit prêt (`install.sh regler`, `regler-retour`, `docs/memoire.md`, « VPS-2 »). **Demande envoyée à « Serveur JARVIS 3 » à 15 h 54 UTC (fusion #354 faite) ; elle attend son oui là-bas (QCM du serveur)** ; la mémoire était passée presque entière dans l'échange pendant l'installation de Nod (1 650 Mo) : le réglage la redémarre. Plan : `git -C /root/rd pull`, `bash /root/rd/jarvis-os/memoire/install.sh regler`, `install.sh etat`, trois rappels mesurés (mêmes questions qu'à 16 h 19), puis `memoire_rappeler` par le connecteur ; retour arrière : `install.sh regler-retour`.

**Attend de lui** : « Mettre à jour » dans JARVIS (0.137.0) ; retirer « Antigravity » des assistants reliés et le client OAuth « Gemini-Jarvis » dans Google Cloud.

**Reste, non commencé** :
- Le modèle mental « Profil » de Hindsight (son oui « après ma mise à jour ») : `install.sh profil` (contrôle `install.sh etat` ; retour `install.sh profil-retirer`), à joindre à la prochaine demande au serveur.
- Lecture des mails (suite de la 0.134.0) : commandes et initiatives à chaque mail, questions « Est-ce bien X ? » dans « Pour moi » avec notification.
- JARVIS, sa liste du 30/11 : fluidité des changements de page, proactivité sur ses autres mails, photo de l'article d'une commande.
- Pas commencé depuis le 28/11 : `CLAUDE.md` ou `.claude/` étranger avant chaque lancement de Claude Code ; trois points de la relecture de sécurité ; relecture de Panier ; son avis sur l'iPad (`/maquettes/ipad/`).
- À surveiller : la première veille de Jeux à 18 h avec les prix PSN ; décembre, premier dépôt du CRA signé par Hermes.

### Nod, en parallèle (autre session, 16 h ; branche `claude/great-edison-q5rdzc`, fusionnée)

**Nod en double (sa demande du 2/12 : « VPS-2 fait, vérifie les ressources et commence la mise en place de Nod en double »).**
- Serveur passé en **VPS-2** par lui (relevé de « Serveur JARVIS 3 », lecture seule) : 4 vCPU, 7 745 Mo (5 493 disponibles), disque 75 Go déjà étendu (53 libres) ; deux redémarrages : **le coffre est verrouillé** (à rouvrir dans JARVIS) ; route IPv6 par défaut revenue ; Docker absent ; ports locaux pris : 2019, 5432, 8787, 8790, 8791, 8891 ; règle ufw 3773 (T3 Code éteint) encore là.
- Kit `jarvis-os/nod/` + doc `docs/nod.md` + banc `essais/nod/banc.sh` : **23 sur 23**. Périmètre : Prix suivis, Sorties, Digest en double (jeton JARVIS « Veilleur », signé « Nod Web ») ; Claude par le pont OCP sur l'abonnement.
- **Suite** : une demande à « Serveur JARVIS 3 » (`install.sh`, contrôles, retour arrière) ; puis lui dans Termius : `relier.sh claude`, `relier.sh telegram` (bot BotFather), jeton « Nod Web » (Veilleur) créé dans JARVIS puis `relier.sh jarvis` ; puis `routines.sh`. Deux semaines de double, puis comparaison.
- Étude et décisions d'avant (Hermes, Nod, crédits d'API, coût mesuré d'Hermes ≈ 30 $/mois au prix public) : `docs/hermes.md`, fin du fichier.
