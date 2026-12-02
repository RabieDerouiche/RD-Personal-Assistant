# Le courrier fait par JARVIS (Claude Code lancé par JARVIS) : plan (2/12/2026)

Sa demande du 2/12/2026 au soir : « tu fais l'étude, tu en sors qui est le meilleur et tu commences à mettre en place ;
un gagnant définitif pour chaque catégorie ». Verdict (Claude, par analyse, pas par essais en parallèle) :

| Catégorie | Gagnant | Pourquoi |
|---|---|---|
| Détection et réveil (mails urgents, réponses du CRA, commandes, prix officiels des jeux) | **JARVIS sans IA** | déjà fait toutes les 5 minutes, zéro appel à Claude |
| Traitements IA de JARVIS (discussion, missions, « ailleurs » des jeux, papiers, commandes, initiatives) | **Claude Code lancé par JARVIS** | déjà en place, outils choisis à chaque passage, garde-fou et plafond |
| Courrier : Veille du matin, mail urgent (Réveil), Bilan du lundi, ordres de JARVIS | **Claude Code lancé par JARVIS** | réveil natif ; mails sans web par construction (outils par passage) ; harnais de Claude Code (Hermes le lance sans outils) ; aucune instance de plus ; skills d'Hermes réutilisées |
| Web : Prix suivis, Sorties, Digest | **Nod (« Nod Web »)** | vrai navigateur en conteneur (pages en JavaScript), aucun mail ; en place depuis le 2/12 |
| Travail : portails (CRA de la semaine et du mois, CRA signé, notes de frais, télétravail) | **hermes-portail** | prouvé sur ses portails, **codes compris** : code d'application (TOTP, clé dans son coffre) pour l'intranet du CRA, code reçu par mail (`--code-mail`) pour l'espace client de la box, téléchargement des factures ; utilisateur à part, relais limité aux hôtes du portail, clé du coffre en mémoire ; ne tourne que le temps d'un passage. Nod n'apporterait rien de plus ici et n'a pas de liste d'hôtes pour son navigateur (certain, code 0.10.6). Correction du 2/12 au soir : Claude avait d'abord écrit que Nod serait meilleur pour les codes, c'était faux |
| Calculs (montant du télétravail, facture) | **les scripts du kit** | exacts, sans forfait |

Écartés : Nod pour le courrier (mails et Internet ouvert dans le même agent ; une seconde instance « Nod Travail » sans
Internet serait sûre mais plus lourde, avec le pont OCP et un contrôleur qui double les appels) ; Hermes pour le courrier
(Claude sans outils, 40 % de passages vides, kit lourd). Fin : **un seul agent résident (Nod)**, hermes-portail à la
demande, JARVIS. **L'agent Hermes principal est retiré** une fois le courrier passé à JARVIS.

## Comment (à construire)

1. `runClaude` accepte une configuration MCP (`--mcp-config` + `--strict-mcp-config`) : le serveur MCP de JARVIS lui-même
   (`http://127.0.0.1:8787/mcp`), avec un jeton interne au profil « exécutant » (créé par JARVIS, gardé en 600 dans son
   dossier de données, jamais affiché ; il signe « JARVIS »).
2. `routines-courrier.mjs` : trois routines (`veille-du-matin` lun-ven 7 h 40, `bilan-hebdo` lun 8 h 50, `reveil` à chaque
   courrier repéré par `courrier.mjs` et une fois par jour en filet) ; chaque passage = Claude Code, Sonnet, effort bas,
   système = skills `pilotage` + celle de la routine (reprises de `jarvis-os/hermes/skills/jarvis/`), outils = ceux de
   JARVIS au profil exécutant seulement (`mcp__jarvis__*`), tout le reste refusé (ni web, ni Bash, ni fichiers) ;
   plafond par passage ; relance après la limite du forfait comme les missions ; « Mettre en pause » dans JARVIS.
3. Ordres et missions confiés à « Hermes » : à Claude par JARVIS (les missions existent déjà).
4. Bancs (faux Claude, faux MCP), puis bascule le même jour : routines du courrier en pause chez Hermes, celles de JARVIS
   en réel ; la première exécution réelle lui est notifiée (0.138.0 : une fois par routine et par exécutant) ; il valide
   toujours ce qui part.
5. Retrait de l'agent Hermes (`jarvis-os/hermes/desinstaller.sh`), en gardant hermes-portail ; jeton « Hermes Web » retiré.

## Nouveaux usages choisis (son QCM du 2/12/2026 au soir)

- **Pages surveillées** (Nod Web) : créneaux de rendez-vous qui se libèrent, vrai statut des colis, alertes de baisse
  (Dealabs, Keepa, Idealo) ; il prévient, il ne réserve ni n'achète jamais.
- **Photo des commandes** (Nod Web) : la page publique du produit, l'image de l'article dans Achats › Commandes.
- Factures et démarches : **déjà faites par hermes-portail** (sa remarque : « on faisait déjà ça ») ; rien à déplacer.
- À faire d'abord : finir le passage de « ailleurs » des jeux à Nod (0.139.0, outils MCP `jeux_a_relever`, `jeux_ailleurs`).

