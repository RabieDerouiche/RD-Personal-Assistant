# Travail en cours : à reprendre, pas à refaire

Sa remarque du 26/11/2026 : « tu recommences à chaque session, fais les choses séquentiellement ». **Un chantier à la fois ; chaque chantier fini est fusionné et poussé avant le suivant.** Branche : `claude/grok-hermes-jarvis-reprise-i864jv`.

**Un seul « État » ici.** À chaque étape finie, il est **remplacé** (pas empilé : ce fichier se relit à chaque reprise) ; l'ancien part en tête de `docs/en-cours/archives.md` s'il dit comment quelque chose s'est passé. Les états du 26/11 au 28/11 à 15 h y sont.

## Méthode pour ne rien reperdre (sa demande du 27/11/2026)

- Chaque étape finie est commitée et poussée ; cette note est mise à jour dans le même commit.
- Un agent coupé par la limite n'est pas relancé pour finir un reste : la session principale finit à partir du travail sauvegardé (fusion, bancs, notes). Un agent neuf reçoit une consigne courte qui pointe ici.
- Bancs et rangement de la documentation : par script ou en arrière-plan, sans consommer le forfait.
- Pas de travail lourd dans l'heure qui précède ses routines (Veille 7 h 40, CRA de la semaine le vendredi à midi).
- À décider et risques du chantier F : `suite-mails.md` (dont la structure de `jours.json` pour le dépôt du CRA signé par Hermes).

## État au 28/11/2026, 17 h

**Sur le serveur** : JARVIS 0.104.0 (`6864a92`), déployée et vérifiée le 28/11 à 15 h 35 (compte rendu : `docs/jarvis-os.md`, « Déploiement du 28/11/2026 (0.104.0) »). Réglages fermés de Claude Code **allumés** (`jarvis.service.d/sources.conf`), plafond d'une mission à 5 $, connecteurs inchangés. À savoir : la fermeture n'empêche pas Claude Code de relire un `CLAUDE.md` posé dans un dossier de travail (seul le garde-fou de la 0.102.0 l'empêche d'en écrire un).

**Dans main, pas encore sur le serveur** :
- 0.105.0 : l'écran de connexion réagencé après sa capture du 28/11 (bloc au-dessus de la feuille pendant Face ID, au milieu sinon, marque en pied d'écran, fond vivant). **Attend son avis sur l'iPhone** (`docs/journal-jarvis.md` : la valeur à régler s'il le trouve encore trop haut ou trop bas).
- 0.106.0 : une étape « Version » sur ce même écran, après Face ID : une version plus récente s'y propose (« Mettre à jour », « Plus tard ») avant l'app. Rien avant la preuve : `/api/maj` et `/api/update` restent derrière le verrou.
- 0.107.0 : cartes de Travail qui dépassaient à droite (corrigé, le banc mesure maintenant les dépassements dans toutes les vues) ; atome : l'élan prolonge le geste et la rotation reprend dans son sens ; l'écran d'ouverture attend que les demandes du lancement soient revenues (accueil préchargé, plafond 3 s). **Attend son avis** sur le geste et sur la durée de l'écran.
- 0.108.0 (serveur) : le redémarrage d'une mise à jour garde ouvert l'appareil qui l'a demandée (plus de Face ID après « Mettre à jour ») ; la première mise à jour vers la 0.108.0 le redemande encore une fois.
- 0.109.0 : routines de l'assistant mises en valeur (ce que fait chacune, anneau, renvoi vers Travail), feuille d'une routine avec son dernier résultat (`routine_fin` garde le « rendu »), comptes rendus d'Hermes courts, Travail : « Dernière » d'une note corrigée. **Attendent sa réponse (QCM du 28/11 au soir)** : la note de frais de l'abonnement Grok Bot (la retirer : `notes.grok.fin` dans `travail.json` ou dans `NOTES`), et quelles autres pages revoir (`docs/journal-jarvis.md`, dernière entrée).
- 0.110.0 : les veilles d'Hermes à l'accueil (mot de JARVIS, bloc « Les veilles d'Hermes ») et dans le brief du matin, selon la pertinence (règles au serveur). **Attend sa réponse (même QCM)** : la personnalité sarcastique à l'écrit, pour JARVIS et pour Hermes (aujourd'hui : la voix seulement, son choix du 21/11).
- Aucune ne demande de passage par la session du serveur : il les prend par « Mettre à jour » (encore l'ancienne feuille de l'app pour cette fois ; l'écran d'ouverture proposera la suivante).

**Aucune demande au serveur en attente.** `/root/essai-14.out` attend son oui dans « Serveur JARVIS 2 ».

**Ses réponses au QCM du 28/11, 22 h 30 : où on en est**
- Fait (0.111.0, dans main) : la note de frais de l'abonnement Grok Bot retirée de Travail ; Hermes › Routines avec les nouvelles cartes ; le sarcasme à l'écrit (discussion de JARVIS, brief, accueil, écrans vides, « Bienvenue »), et le ton d'Hermes écrit dans `SOUL.md`.
- Sur le serveur depuis le 28/11 à 23 h 43 : le ton d'Hermes (`SOUL.md`). La note Grok Bot n'existait pas côté portail : rien à arrêter. **JARVIS du serveur : 0.108.0** ; les 0.109.0 à 0.112.0 l'attendent par « Mettre à jour ». Aucune demande au serveur en attente.
- **Second cerveau (Obsidian)** : il a écarté l'option « serveur de JARVIS / Pour moi » (29/11, 0 h 30 : « si on considère Obsidian une bibliothèque, ce sera toi le bibliothécaire, et comme en SCM tu me dis ce que tu changes ; je ne vois pas ce que JARVIS et Pour moi font dans l'histoire ; le plus gros bénéficiaire, c'est toi »). Donc : un coffre de notes Markdown **tenu par Claude dans un dépôt git privé à part** (jamais ce dépôt public), compatible Obsidian ; chaque modification lui est montrée comme un diff (quoi, pourquoi) et n'est écrite qu'après son oui (règle d'or de `CLAUDE.md`) ; JARVIS et Hermes hors du circuit pour l'instant. **Tranché le 29/11 à 0 h 45** : validation « ici, dans la conversation » ; **pas de GitHub, même privé** (« des données confidentielles peuvent s'y glisser à tout moment, je ne prends pas le risque »). Vérifié le même soir : le connecteur Google Drive sait créer un fichier `.md` mais **pas en changer le contenu** (`update_file` ne touche que le titre, le dossier, le verrou) ; seul un Google Doc se modifie sur place. **Attend de lui** : le lieu, parmi son serveur (dossier `.md` + historique local, outils réservés à Claude par le connecteur JARVIS, sans « Pour moi »), Google Drive en Google Docs (sans Obsidian), ou son ordinateur avec iCloud (Obsidian natif, Claude n'y accède que l'ordinateur allumé). Contenu voulu, validé note par note : lui, décisions et leçons, le système, foyer et proches. Rien n'est créé.
- **Pages** : les trois sont faites (0.112.0, dans main : Hermes › Demandes, Réglages avec l'interrupteur « Humour à l'écrit », Pour moi › À faire). Attendent son avis sur l'iPhone.

**Ce qu'il a tranché le 28/11** (QCM) : superpowers (plugin de Claude Code) : pas installé, ni pour Claude ni pour Hermes ; deux de ses règles reprises dans `CLAUDE.md` (prouver avant de dire « fait », le contrôle d'abord) ; l'atome ; l'ambre gardé pour ce qui attend son oui ; le banc du portail d'abord ; puis, sur les nouveautés de Claude : alléger `CLAUDE.md` et les docs, fermer le mode sans écran, plafonner les missions, sortie typée, « vérifie qu'il n'y a pas d'impact négatif sur l'existant ».
- **Sortie typée (`--json-schema`) : pas posée.** Mesuré le 28/11 sur Claude Code 2.1.332 : 3 tours au lieu d'un et un coût multiplié par 4 pour une petite lecture. À ne reprendre que si une lecture JSON échoue vraiment souvent.
- **Allègement fait** : `CLAUDE.md` 35 → 24 Ko (le détail, mot pour mot, dans `docs/instructions-detail.md`) ; `docs/jarvis-os.md` 320 → 98 Ko (versions 0.10.0 à 0.87.0 dans `docs/jarvis-os-historique.md`) ; ce fichier 31 → 4 Ko.

**À surveiller** :
- lundi 30/11 à 9 h 10 : premier Digest IA et .NET sans la mémoire d'Hermes (outil `digest_deja_dit`) ;
- les trois routines du web affichent « jamais passée » depuis le déploiement de la 0.102.0 (recréées) : regarder leur feuille dans JARVIS ;
- décembre : premier dépôt du CRA signé par Hermes avec la skill réécrite (avec son oui) ;
- si la conversation de JARVIS refuse d'ouvrir un lien qu'elle vient de trouver : `garde-refus.log` (la transcription lue par le garde-fou s'écrit avec un léger retard).

**Pas commencé** : faire vérifier par le serveur, avant chaque lancement de Claude Code, qu'aucun `CLAUDE.md` ou `.claude/` étranger n'est apparu dans un dossier de travail (piste née du déploiement de la 0.104.0) ; les trois points non prouvés de la relecture de sécurité (liste blanche du relais du portail, ports locaux hauts, « retenir » à la voix), la relecture de Panier ; le comptage page par page des appuis ; son avis sur l'iPad (`/maquettes/ipad/`) ; bancs : un passage d'Hermes coûte encore 17 à 20 s, trois contrôles de l'app instables sous charge (`docs/jarvis-os-reprise.md`, « Les bancs »).
