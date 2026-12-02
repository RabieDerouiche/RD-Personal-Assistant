# Nod (n8n Labs) en essai « en double » sur le serveur de JARVIS (depuis le 2/12/2026)

À lire avant de toucher à Nod. Kit : `jarvis-os/nod/`. Banc : `essais/nod/banc.sh`. Étude qui a mené ici :
`docs/hermes.md`, « Étude comparative du 2/12/2026 » et suivantes. Rien de personnel ici.

## Pourquoi, et ce qui a été décidé

- Sa demande du 2/12/2026 (après le passage du serveur en VPS-2 : 4 cœurs, 7,7 Go, 75 Go) : « commence la mise en
  place de Nod en double ». Périmètre retenu dans l'étude : **les routines du web seulement** (Prix suivis, Sorties
  du week-end, Digest IA et .NET), avec le jeton « Veilleur » de JARVIS, qui ne voit aucun mail. Hermes garde le
  courrier et les portails, et fait toujours ces trois routines en réel : Nod les fait **en double** (il n'écrit que
  sa ligne du Journal et sa ligne d'État, signées « Nod Web »).
- **Sur l'abonnement** (sa décision du 2/12 : crédits d'API plus tard seulement si l'usage pèse) : Nod n'offre Claude
  que par clé d'API ; le kit passe par **OCP** (pont « OpenAI-compatible » qui lance le vrai `claude` connecté par
  `claude auth login`), sous un utilisateur à part.
- Durée : deux semaines de double, puis comparaison (qualité, pages lues, forfait) et sa décision.

## Ce qui est installé et où (serveur)

| Quoi | Où |
|---|---|
| Docker | paquets d'Ubuntu (`docker.io`, `docker-compose-v2`, `docker-buildx`), journaux bornés (`/etc/docker/daemon.json`) |
| Nod 0.10.6 (commit épinglé) | source `/opt/nod/src` (root), images construites sur place ; pile Compose de `deployment/self-host` + `jarvis-os/nod/compose.jarvis.yaml` |
| Configuration de Nod | `/opt/nod/src/deployment/self-host/.env` (root 600 : jeton d'accès, clé du coffre, mot de passe de la base, réglages ci-dessous) |
| Pont OCP 3.44.0 (commit épinglé) | `/opt/nod/ocp` (root), service `nod-ocp` (utilisateur `nod-ocp`, `/var/lib/nod-ocp` en 0700), clés dans `/etc/nod/` (root 700) |
| Claude Code du pont | `/var/lib/nod-ocp/.local/lib/claude-code` (2.1.332), connexion à part (ni celle de JARVIS, ni celle d'Hermes) |

Versions : `jarvis-os/nod/versions.conf`. Mémoire bornée : serveur 1 Go, navigateur 1,5 Go, espace de travail 1 Go,
base 512 Mo, pont 1,5 Go (`MemoryMax`).

## Garde-fous

1. **Rien de publié hors de 127.0.0.1** : Nod écoute sur `127.0.0.1:4310` ; pas de profil HTTPS ; on y entre par
   Telegram (boutons d'accord) ou, pour la page web, par un tunnel SSH de Termius.
2. **Le pont** n'écoute que sur `172.31.250.1:3456`, l'adresse de l'hôte sur le réseau Docker `br-nod-ocp` où seul
   le conteneur « server » de Nod est branché ; ufw n'ouvre ce port que sur cette interface. Mode `multi` : une clé
   par client (`/etc/nod/ocp-cle`), et (certain, code d'OCP) `--tools ""` : Claude Code n'y a aucun outil sur la
   machine. `CLAUDE_NO_CONTEXT` : aucun CLAUDE.md lu. Cache écrit pour 5 minutes (`OCP_CACHE_BREAKPOINT=5m`) : chez
   Hermes, le cache écrit pour une heure faisait 83 % du coût.
3. **Aucune app Composio reliée** : Gmail, l'agenda et Drive de Nod passent par n8n et Composio, qui lisent le
   contenu ; on ne les relie pas. JARVIS est relié comme serveur MCP, jeton « Veilleur » (aucun mail, aucune
   journée, aucun dossier).
4. **Partage d'usage, retours et traces coupés** (`NOD_ANALYTICS_ENABLED=false`, `NOD_FEEDBACK_ENABLED=false`,
   `NOD_TRACES_URL=`, `NOD_ONBOARDING_EMAIL_URL=`).
5. **Les routines disent ce qu'elles ont le droit de faire** (`routines/_commun.md`) : le contrôleur d'actions de
   Nod doit citer ces mots pour laisser passer une écriture ; en routine, une action non couverte n'est pas faite.
6. **Ce que Nod ne protège pas** (dit par n8n) : son espace de travail et son navigateur ont Internet ouvert
   (réseaux privés bloqués) ; c'est pourquoi il n'a que le jeton Veilleur.
7. Mises à jour : à la main seulement (version épinglée, banc, fusion, `install.sh`).

## Mise en service (ordre)

1. Depuis `/root/rd` à jour : `sudo bash /root/rd/jarvis-os/nod/install.sh` (session du serveur, une demande).
2. Lui, dans Termius : `relier.sh claude` (connexion du pont à l'abonnement), `relier.sh telegram` (bot créé chez
   BotFather, `/setjoingroups` Disable), puis, après avoir créé dans JARVIS le jeton fixe « Nod Web » au profil
   « Veilleur », `relier.sh jarvis`.
3. `sudo bash /root/rd/jarvis-os/nod/routines.sh` : les trois routines, 40 minutes après celles d'Hermes.
4. Contrôles : `install.sh --etat`, `routines.sh --liste`, une routine lancée à la main depuis Telegram.

Retirer : `desinstaller.sh` (garde les données) ou `desinstaller.sh --tout`.

## État

- 2/12/2026 : kit écrit, banc en cours (voir `essais/nod/`).
