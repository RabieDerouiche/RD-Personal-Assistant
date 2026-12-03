# OpenBot (nightly-labs) pour le courrier façon Grok Bot (étude du 3/12/2026)

Sa demande du 3/12/2026 : « l'expérience la plus proche possible de Grok Bot, peu importe l'outil » pour ses mails :
il dit à qui et pourquoi, l'assistant comprend de qui il parle, trouve l'adresse, écrit dans le ton de ses mails
précédents, il lit et touche « Envoyer ». « OpenBot » = **nightly-labs/openbot** (openbot.run), pas OpenClaw ni
l'OpenBot de CopilotKit (il l'a redit). Rien de personnel ici.

## Ses choix (QCM du 3/12/2026)

- Outil : OpenBot ; **installé directement sur le serveur** (pas d'essai au bac à sable avant).
- Droits : **borné** (utilisateur à part sans sudo, il ne voit que son dossier ; son seul connecteur est JARVIS : lire
  les mails, faire des brouillons ; rien ne part sans sa confirmation).
- iPhone : **l'app OpenBot** (Tailscale souhaité : voir plus bas, l'app passe par le service d'OpenBot).
- Première version : le courrier (écrire, répondre dans le fil, pièce jointe) et le vocal ; pièces jointes prises dans
  **Papiers seulement** ; **une confirmation avant chaque envoi**.

## Ce que dit sa doc (dépôt lu au commit de `main` du 3/12/2026)

| Point | Constat (certain, doc du dépôt) |
|---|---|
| Serveur | `docs/self-hosted-server.md` : Ubuntu 24.04/26.04, `install-server.sh` (télécharge la version GitHub, vérifie le SHA-512 de l'AppImage, lance son `openbot-server-setup`), service `openbot.service`, utilisateur de service `openbot` **sans sudo** (`--user`), données dans `/var/lib/openbot`, Electron sous Xvfb (deux écrans virtuels, Openbox). Aucun port publié. |
| Changements système | Paquets (`packages.txt`, `optional-packages.txt`, jamais de retrait), profil AppArmor `openbot-hosted`, et sur Ubuntu 26.04 une règle ajoutée à `bwrap-userns-restrict` **pour tous les utilisateurs** (bac à sable de Claude). Retrait : `sudo openbot uninstall` (garde les données). |
| Mémoire | Plafond `MemoryMax=90%` par défaut : **à baisser** (`systemctl edit openbot.service`, ex. `MemoryMax=1500M`). Tours en parallèle : 2 jusqu'à 5 Gio. |
| Compte | `openbot login` : compte OpenBot (code par mail), le serveur se publie au service `api.openbot.run`. |
| iPhone | App OpenBot, « Continue with email » ou `openbot mobile-connect` (QR) ; « The phone connects through the account server and Signal » (leur service de mise en relation), directement ou par TURN. Pas de réglage Tailscale documenté pour un serveur. |
| Telegram | `docs/messaging.md` : un bot OpenBot commun à tous, son jeton chez leur service « Signal » qui relaie les messages ; **« An approval appears with Approve and Deny »** dans Telegram. Les messages passent donc par leur service. |
| Modèle | Claude Code par la connexion du CLI (abonnement), sans clé d'API (`docs/provider-terms.md` à lire avant). |
| Connecteurs | Serveurs MCP ajoutés par l'app (Marketplace, Apps) ou par l'agent avec son accord ; en-tête `Authorization: Bearer` accepté. |
| Mail intégré | Page « Email » expérimentale IMAP/SMTP (Gmail par mot de passe d'application = toute la boîte, envoi compris) : **écartée** (pas borné). |
| Droits des agents | README : « danger-full-access » et « approvalPolicy: never » ; les agents tournent sous l'utilisateur de service et **ont accès à ses fichiers, son trousseau et sa base** (dit par la doc du socket de contrôle). |
| Statistiques | Activées par défaut (OpenPanel), à couper dans General settings. |
| Mises à jour | Une minuterie prépare la version suivante ; installation automatique **coupée par défaut** (à laisser coupée). |

## Le point qui décide : où est le bouton « Envoyer »

L'agent tourne sous `openbot` et peut lire ce que ce compte garde, jeton de JARVIS compris. Un outil « envoyer » donné à
OpenBot, même derrière son bouton Approve, peut donc être appelé sans le bouton (une commande `curl` avec le jeton) :
un mail piégé suffirait. Le bouton d'OpenBot n'est un verrou que pour un agent honnête.

Ce qui tient : OpenBot écrit le brouillon (profil « exécutant » de JARVIS, jamais d'envoi) ; **l'envoi se fait dans
JARVIS** (notification « Brouillon prêt pour X », la carte du mail, « Envoyer ce mail », puis « Oui, envoyer ») : le
seul bouton que l'IA ne peut pas presser. Choix à lui faire valider (QCM du 3/12).

**Son choix (QCM du 3/12) : Approve dans OpenBot**, risque dit et accepté. Encadrement côté JARVIS prévu : l'outil d'envoi
n'envoie qu'un brouillon créé par le jeton d'OpenBot (moins de 24 h), à des adresses à qui il a déjà écrit, plafond par
jour, notification JARVIS à chaque envoi.

**Trouvé ensuite (doc `architecture/structure.md`, certain)** : chaque agent a un niveau « Workspace only », « Ask first »
ou « Full access » ; **« Full access » répond lui-même aux accords d'outils MCP** (la carte Approve n'apparaît pas). L'agent
« Courrier » doit donc être en « Ask first » (ou « Workspace only ») pour que l'envoi montre Approve. Pas encore vérifié :
le comportement exact avec le fournisseur Claude Code (la doc détaille surtout Codex). Chantier interrompu ici le 3/12
(sa question sur la répartition des rôles).

## À construire (après son choix)

1. **Fait (0.151.0)** : profil de jeton « courrier » (pas « exécutant ») : retrouver la personne, exemples de ses mails,
   chercher dans Papiers, brouillon avec pièces de Papiers, envoi borné par JARVIS (détail : `docs/jarvis-os.md`, 0.151.0).
2. Kit `jarvis-os/openbot/` : installation (`--user openbot`), `MemoryMax`, connexion Claude Code du compte de service,
   connecteur JARVIS (jeton « OpenBot », profil courrier), consigne de l'agent « Courrier » (retrouver la personne, copier le
   ton de ses mails envoyés, envoyer seulement après son Approve ; niveau « Ask first »), retrait.
3. Bancs, fusion, une demande au serveur ; lui : `openbot login`, l'app iPhone, le jeton dans JARVIS.
