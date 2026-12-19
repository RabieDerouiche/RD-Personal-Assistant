# Les sujets (JARVIS 0.185.0, 8/12/2026)

Un **sujet** = une affaire de sa vie menée de A à Z : une facture et tout ce qui tourne autour, une démarche, un contrat ou un
crédit à changer, un achat qu'il cherche, un point sur lequel il dit être bloqué. Ce n'est pas un mail : plusieurs fils, plusieurs
correspondants et plusieurs conversations forment un seul sujet.

Défaut d'avant : chaque mail était traité seul et le reste passait par des alertes ; une affaire sans mail (une comparaison à
refaire, une démarche reportée) ne recevait plus ni recherche, ni relance, ni question. Trois registres vivaient côte à côte
(l'onglet Dossiers de Pilotage, « ce qui attend » de `proactif.mjs`, la préparation des cartes de `preparer.mjs`).

## Ce qui est en place

| Pièce | Où |
|---|---|
| Registre, tri, revue, inventaire, routes de l'app | `jarvis-os/server/sujets.mjs` (état : `sujets.json`, sur son serveur seulement) |
| Branchement (discussion, voix, Siri, missions, courrier, cartes, Dépenses, outils MCP) | `jarvis-os/server/server.mjs`, bloc « 0.185.0 » |
| Fiche d'un mail pour OpenBot, mails sans réponse | `jarvis-os/server/proactif.mjs` (`sujet`, `relance`) |
| Écran « Sujets », ligne de « Pour moi », tuile d'Espaces | `essais/jarvis-os-maquette/index.html`, bloc « 0.185.0 » ; maquette : `window.__SUJETS` (`__SCEN.registre`) |
| Consigne d'OpenBot (« Ses sujets ») | `jarvis-os/openbot/consigne-courrier.md` ; consigne servie : `mcp.mjs` |
| Bancs | `sujets` (100), `proactif`, `server` (« 0.185 »), app segments 185, 187 et 174 |

## Les entrées : une seule porte

Tout ce qui entre passe par le même tri (`trier`, Claude Sonnet, sans outil) : sujet déjà suivi, sujet nouveau, ou rien à suivre.

| Entrée | Par où |
|---|---|
| Un mail de la file du courrier | `rattacher` (le fil d'un sujet connu : aucun appel à Claude) |
| Ce qu'il dit à JARVIS (écrit, voix), à Siri | `entendre`, depuis `chat()` et le raccourci |
| Ce qu'il dit à OpenBot ou à un de ses bots | outil MCP `sujet_signaler` (profils `courrier` et `recherche` ; dit dans la consigne de l'Assistant et dans `jarvis-os/openbot/bots/` : voyage, sorties, achats, recherche) |
| Ce qu'OpenBot fait ou apprend | `sujet_noter`, `courrier_traite` (`mailTraite`, `filTraite`) |
| Une mission qu'il lance, et sa fin | `entendre` (canal mission), `noterAssistant` |
| Une carte de « Pour moi » mise de côté deux fois | `carte` (remplace `preparer.mjs`, retiré) |
| Un mail à lui resté sans réponse 5 jours | `sansReponse` (offert d'abord au sujet ; sinon à OpenBot, comme avant) |
| Une ligne de l'onglet Dossiers | `importerDossiers` (à l'inventaire, puis toutes les 30 minutes) |

## La revue d'un sujet

Claude Opus, effort élevé, avec le web, la lecture (Gmail, agenda, Drive, Pilotage) et les brouillons Gmail ; garde-fou « mission ».
Il fait le travail (recherche avec sources, comparaison, brouillon dans le fil, liste des pièces, geste exact) et rend un bloc JSON
que `appliquer` range : résumé, état, prochaine étape, dates, montant dû, propositions (trois au plus), date de la revue suivante.

- **Réponses propres au sujet (0.191.0)** : la revue rend `reponses` (2 à 4, ses mots à lui, jamais un état nu) ; chacune a un effet
  sur l'état, dit ce que JARVIS fera, peut porter un `rappel` (pas de revue avant ce jour) et le statut à donner à la commande liée.
  `POST /api/sujets/reponse` l'applique et la revue agit dessus. Les quatre états restent sous « Autre choix ». Les sujets revus avant
  la 0.191.0 reçoivent les leurs par `completerReponses` (modèle du tri, sans outil, une fois).
- **Liens avec le reste de JARVIS (0.191.0)** : `ponts` (commande liée par ses fils Gmail, montant à payer, prochaine date, mails),
  rendus dans la liste et la fiche ; la commande nomme son sujet ; un statut dit dans Commandes est noté dans l'histoire du sujet et
  déclenche sa revue ; « C'est retiré » dit dans un sujet note la commande. Aucun prix de commande ne passe par les sujets.
- Déclencheurs : un mail (20 minutes après, le temps qu'OpenBot réponde), sa réponse à une proposition, ses mots, une date du sujet
  à deux jours, une étape à lui dont la date est passée, la date fixée par la revue d'avant, « Refais le point » (tout de suite).
- Reporté deux fois (« plus tard », carte mise de côté, échéance dépassée) : la revue pose une question « qu'est-ce qui bloque ? »
  avec des réponses prêtes, et agit sur la réponse.
- « Traité » dit par la revue n'est jamais appliqué : une proposition « à confirmer » ; c'est lui qui statue.
- Un sujet récurrent réglé passe en sommeil jusqu'au cycle suivant.
- Plafonds : 12 revues par jour (hors inventaire), une à la fois, rien entre 22 h et 7 h 50 ni dans l'heure d'avant une routine ;
  la limite du forfait met les revues en pause jusqu'à la levée.

## L'inventaire

`POST /api/sujets/inventaire` (boutons de l'écran : « Les 3 derniers mois », ou « Le dernier mois » puis « Les relire » pour les deux
mois d'avant, 0.187.0 : `jours`, et `apres` pour ne pas relire les semaines déjà faites) : lecture des fils par fenêtres d'une semaine
(700 au plus) et de l'onglet Dossiers, regroupement par Claude (Opus), puis une revue par sujet ouvert (45 au plus). Les sujets arrivent « à statuer » avec
l'état que JARVIS propose ; une notification à la fin. Dès qu'il est lancé, OpenBot n'écrit plus dans Dossiers (`sujetsDossiers`).

## Garde-fous

- Rien ne part : brouillons seulement ; aucun paiement, aucune écriture dans l'agenda ni Pilotage.
- Le contenu d'un mail, d'une page, d'un fichier est une donnée ; titres et textes venus de Claude sont nettoyés (`TXT`, `LIGNE`).
- Les chiffres de ses crédits ne s'écrivent nulle part ; le montant dû d'une facture reste sur son serveur (fiche du sujet,
  Dépenses) et ne sort jamais par le serveur MCP (`pourAssistant`, `pourFiche`).
- Un sujet écarté ne revient pas : ses fils sont ignorés, aucune relance.

## Réglages (variables de `jarvis.service`)

| Variable | Effet | Défaut |
|---|---|---|
| `JARVIS_SUJETS=0` | coupe les sujets (retour arrière : la fiche, les relances et les cartes reprennent le chemin d'avant, sans préparation des cartes) | actif |
| `JARVIS_SUJETS_MODELE`, `JARVIS_SUJETS_EFFORT` | modèle et effort de la revue | opus, high |
| `JARVIS_SUJETS_TRI_MODELE` | modèle du tri | sonnet |
| `JARVIS_SUJETS_JOUR` | revues par jour | 12 |
| `JARVIS_SUJETS_ALERTE_MAIL=0` | coupe la notification immédiate d'un mail rangé dans un sujet (0.211.0) | active |

## Ce qui reste

- L'écran Dossiers est retiré de l'app quand les sujets sont en service (0.187.0 : renvoi vers Sujets, recherche, commande vocale) ;
  son code reste dans la page pour le retour arrière (`JARVIS_SUJETS=0`), et l'onglet Dossiers est encore lu toutes les 30 minutes.
  Ce retour arrière n'est vrai sur le serveur qu'à partir de la 0.188.0 (`GET /api/sujets` rend `actif`, la page remontre les dossiers) ;
  avec la 0.187.0, couper les sujets laisse le renvoi en place.
- Liens (0.191.0) : seuls Commandes, Dépenses, l'agenda et les mails sont reliés ; Papiers, les missions et les prix suivis ne le sont
  pas encore ; la feuille d'une commande ne nomme pas le sujet (sa carte, oui) ; la jointure dans `server.mjs` n'a pas de banc à elle.
- Le délai d'un mail : relevé toutes les 5 minutes, réveil d'OpenBot groupé sur 15 minutes, revue du sujet 20 minutes après.
  Mesuré le 19/12 (nᵒ 34) : la revue suit le mail de 3 h 10 en médiane (règle des 6 h) ; depuis la 0.211.0, le mail rangé est
  notifié tout de suite, sans IA (« Mail de X : « objet » » sous le titre du sujet), et la revue lit les brouillons de l'Assistant.
- L'onglet Échéances reste à part (dates posées par OpenBot) ; la revue lit ses lignes liées.
- Le Réveil de 9 h 15 d'OpenBot n'est pas lancé pour des sujets seuls (règle de la 0.182.0) : un sujet qui attend sa réponse a
  sa propre notification, et les Réveils de 13 h 15 et 18 h 15 lisent `sujets_lire`.
- Rien n'est éprouvé en réel : ni le tri, ni une revue sur ses vrais mails, ni l'inventaire, ni ce qu'une journée de revues consomme.
