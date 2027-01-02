# Demandes au serveur en attente

**PRÊTE (écrite le 2/1/2027, envoyée par « Mises à jour des agents 5 » une fois remplacée) : demande nᵒ 50, Hermes du portail 1.0.7 → 1.1.3.** Remplace l'étape C de la nᵒ 46 et l'étape B de la nᵒ 45.
Accord permanent du 26/12/2026 pour les mises à jour (`docs/jarvis-os-reprise.md`, « Mises à jour des agents », point 0) : à dérouler sans reposer de question ; un contrôle qui échoue : retour arrière, et le dire.
- Condition : **le CRA de la semaine du 28/12 est passé** (le lire dans les derniers passages et les comptes rendus d'Hermes). Sinon : ne rien installer, rendre seulement l'état (`sudo hermes-portail etat`, dernier passage, raison). La note de télétravail de décembre, en attente d'un document, ne retient pas la mise à jour.
- Quand : aucun passage d'Hermes en cours ou prêt à partir (`systemctl list-timers 'hermes-portail*'`, aucune unité `hermes-portail*` de passage active) ; verrou commun libre ; pas dans l'heure qui précède une routine (Réveil 9 h 15, 13 h 15 et 18 h 15, Veille 7 h 40 en semaine).
- Avant (lecture) : `sudo hermes-portail etat` (coffre ouvert, « jeton d'un an ») ; 6 Go libres sur `/home` et `/` ; `/etc/hermes-portail/jeton-an` présent ; révision de `/root/rd` notée, **à ne pas avancer**. Coffre verrouillé ou place insuffisante : s'arrêter et le dire.
- Copie d'avant, dans `/root/avant-hermes-1.1.3/` (700) : `tar -C /home/hermes-portail -czf /root/avant-hermes-1.1.3/hermes.tgz --exclude=hermes/tools --exclude=hermes/hermes-agent hermes .claude` (la clé du coffre n'y est pas : c'est un lien vers la mémoire vive ; vérifier qu'aucune `vault.key` ordinaire n'est dans l'archive) et `cp -a /etc/hermes-portail /root/avant-hermes-1.1.3/etc-hermes-portail`.
- Faire : `git -C /root/rd fetch -q origin main`, puis `install -d -m 700 /root/kit-hermes-1.1.3 && git -C /root/rd archive origin/main jarvis-os/hermes | tar -x -C /root/kit-hermes-1.1.3` ; vérifier `grep -E '^(HERMES_COMMIT|PLUGIN_COMMIT|CLAUDE_CODE_VERSION)=' /root/kit-hermes-1.1.3/jarvis-os/hermes/install.sh` (`2973aca…`, `8fc7b92…`, `2.1.352`) ; `bash /root/kit-hermes-1.1.3/jarvis-os/hermes/portail/install.sh`.
- Contrôles :
  1. `hermes --version` : 1.1.3 (`2973aca`) ; `hermes config check` : réglages en version 69 ; plugin `8fc7b92`, seule extension chargée ; `hermes plugins auto-update` : `off` ; Claude Code 2.1.352 avant et après un passage.
  2. `/etc/hermes-portail/config.yaml` : `extra_usage: notify` (avec « stop », le jeton d'un an est refusé à chaque demande), `single_query_mode: approve`, `approvals.tools` (terminal, process, execute_code : deny).
  3. `hermes-portail etat` : coffre ouvert, jeton d'un an, relais et règles réseau actifs ; minuteries actives.
  4. Un essai **en lecture seule** sur la feuille de temps : `hermes-portail essai "$(sed -n 's/^adresse=//p' /etc/hermes-portail/cra.conf)"`, réussi. Aucune saisie, aucune validation, aucun dépôt, `tentees.txt` inchangé.
- Retour arrière : dans une copie du kit ci-dessus, remplacer `jarvis-os/hermes/install.sh` par celui de la 1.0.7 (`git -C /root/rd show e3630a8:jarvis-os/hermes/install.sh`) et relancer `portail/install.sh` ; puis remettre `hermes.tgz` et `/etc/hermes-portail` (les réglages passés en version 69 ne se relisent pas en 1.0.7). La commande `hermes-portail` d'aujourd'hui reste ainsi en place.
- Ensuite : `systemctl start agents-maj.service`, puis Hermes 1.1.3 dans `/var/lib/jarvis-agents-maj/installees.json`. `/root/pose-0.219.0` s'efface si l'essai du point 4 a réussi. `/root/avant-hermes-1.1.3` et `/root/avant-openbot-0.97.0` restent.
- Rendre : versions avant et après, chaque contrôle, place libre, tout écart ; le noter sous cette entrée et en réponse finale.

**FAITE (30/12/2026, 11 h 53, Paris) : demande nᵒ 49, Hermes attend au lieu d'échouer (0.219.0), jeton d'un an, place sur le disque.**
Accords reçus : le jeton d'un an déjà sur le serveur pour Hermes, et les deux suppressions de l'étape 5. Une étape qui échoue : son retour arrière, et le dire.
- Quand : pas dans l'heure qui précède une routine (Réveil 13 h 15 et 18 h 15, Veille 7 h 40, note de télétravail le 31/12, CRA du vendredi midi) ; aucun passage d'Hermes en cours.
- Avant : révisions de `/opt/rd` et `/root/rd` notées ; `git -C /root/rd status --porcelain` vide ; `df -h /` ; `sudo hermes-portail etat`.
- 1, JARVIS 0.219.0 : `sudo -u jarvis git -C /opt/rd pull --ff-only && systemctl restart jarvis`. Contrôle : version servie, journal sans erreur.
- 2, le kit, sans avancer `/root/rd` (sa révision est la base du garde-fou d'`agents-maj` : elle n'avance qu'avec OpenBot, demande nᵒ 47) : `git -C /root/rd fetch origin main`, puis `install -d -m 700 /root/pose-0.219.0 && git -C /root/rd archive origin/main jarvis-os/hermes jarvis-os/coffre | tar x -C /root/pose-0.219.0`.
- 3, coffre : `bash /root/pose-0.219.0/jarvis-os/coffre/install.sh`. Contrôles : `/etc/needrestart/conf.d/jarvis-coffre.conf` posé et `perl -c` dessus correct ; le service n'a pas été relancé (même PID).
- 4, Hermes :
  1. `bash /root/pose-0.219.0/jarvis-os/hermes/portail/install.sh --commande` ; `systemctl cat hermes-portail-essai.service` montre `EnvironmentFile=-/run/hermes-portail-ia.env`.
  2. Le jeton, sans jamais l'afficher : `/etc/jarvis-ia` (root, 700) ; la seule ligne `CLAUDE_CODE_OAUTH_TOKEN=…` de `/etc/jarvis-secrets/claude-oauth.env` écrite dans `/etc/jarvis-ia/claude.env` (umask 077, root 600, sans guillemets), puis `touch -r` de l'original (sa date sert à l'échéance). L'original reste en place, Panier n'est pas touché.
  3. `hermes-portail jeton-an oui` ; `hermes-portail etat` doit dire « jeton d'un an, à refaire avant le … » (vers le 20/11/2027) ; `extra_usage: notify` dans `/etc/hermes-portail/config.yaml`.
- 5, disque : `journalctl --vacuum-size=500M`, suppression de `/root/hermes-portail-avant-1.0.7.tgz`, puis `df -h /`. Rien d'autre.
- 6, preuve : coffre ouvert, `hermes-portail essai` en lecture seule sur la feuille de temps ; coffre verrouillé, ne pas attendre : `cra-auto` doit seulement dire « en attente » et ne rien compter. **Aucune saisie, aucune validation, aucun ajout ni retrait dans `tentees.txt`** : la semaine du 21/12 repart par « Relancer Hermes » dans JARVIS.
- Retour arrière : 1, `/opt/rd` à sa révision et redémarrage ; 3, retirer `jarvis-coffre.conf` ; 4, `hermes-portail jeton-an non`, retirer `/etc/jarvis-ia/claude.env`, remettre les trois fichiers de `/var/lib/hermes-portail/avant-commande-<date>` et `systemctl daemon-reload`. L'étape 5 n'a pas de retour.
- Rendre : résultat de chaque étape et de chaque contrôle, place libre avant et après, tout écart, en réponse finale.
- Compte rendu : `/opt/rd` `2cfacd5` → `b82f6c9`, 0.219.0 servie, journal sans erreur ; `/root/rd` resté à `e234aec` ; jarvis-coffre pas relancé, réglage de needrestart posé ; commande d'Hermes posée (copies : `avant-commande-20261230-104734`) ; `etat` dit « jeton d'un an, à refaire avant le 20/11/2027 » ; disque 2,9 → 5,5 Go libres. **Pas prouvé : un vrai passage d'Hermes avec le jeton** (coffre verrouillé). `/root/pose-0.219.0` à effacer après un CRA réussi.

**FAITE (30/12/2026) : demande nᵒ 48, diagnostic d'Hermes en lecture seule.** Connexion Claude d'Hermes finie le 24/12 (30 jours) : les trois passages refusés avant de joindre le portail, rien saisi. Coffre verrouillé depuis le 25/12 à 02:44 UTC (mise à jour automatique, puis needrestart). Disque : 2,9 Go libres.

**FAITE (31/12/2026, 13 h 30 à 14 h 24, Paris) : demande nᵒ 47, OpenBot 0.97.0, Nod 0.11.4, `agents-maj` et JARVIS 0.219.1.**
- Compte rendu : relevé `installees.json` conforme (OpenBot 0.97.0, Nod 0.11.4, Hermes 1.0.7) ; empreintes et SHA-512 conformes ; garde, consignes, `MemoryMax` 2500M et `managed-settings.json` en place ; `/root/rd` et `/opt/rd` à `bb56972` ; services actifs sans erreur à quatre minutes. Incident : disque plein pendant la copie d'OpenBot (images de Nod) ; retour à la 0.89.0, images Nod 0.10.6 et 0.10.9 et cache effacés avec accord, puis reprise ; 9,5 Go libres ensuite. Cause corrigée dans le kit : `jarvis-os/nod/menage-images.sh`. Copie d'avant : `/root/avant-openbot-0.97.0` (1,2 Go, à effacer quand la 0.97.0 aura tenu). Reste : le Réveil de 18 h 15 à voir passer ; le niveau d'accord des agents, à lire dans l'app.
- Premier compte rendu (31/12, 10 h 12) : arrêtée avant modification, car Nod n'est jamais passé en 0.11.4. **Versions qui tournent : OpenBot 0.89.0, Nod 0.11.1, Hermes du portail 1.0.7** (Claude Code 2.1.330), JARVIS 0.219.0, Claude Code de JARVIS 2.1.352. Nᵒ 45 : A et C faites, B non. Nᵒ 46 : A faite, B et C non. Coffre ouvert. Incident sans suite : `nod/install.sh etat` (au lieu de `--etat`) a relancé l'installation de Nod 0.11.1 ; conteneurs « healthy ». Niveau d'accord des agents d'OpenBot : pas lisible par le serveur, à voir dans l'app.
- Ajouts du 31/12 : Nod 0.11.4 par son installeur (copie de `/etc/nod` avant) ; `agents-maj` relève aussi les versions qui tournent ; JARVIS 0.219.1 les lit. Après `agents-maj-installer.sh` : `systemctl start agents-maj.service`, puis `cat /var/lib/jarvis-agents-maj/installees.json` (OpenBot 0.97.0, Nod 0.11.4, Hermes 1.0.7), lisible par `jarvis` ; ensuite `sudo -u jarvis git -C /opt/rd pull --ff-only && systemctl restart jarvis` et 0.219.1 servie. **Jamais `nod/install.sh etat` : l'état se lit par `--etat`.**
Accord permanent du 26/12/2026 pour les mises à jour (`docs/jarvis-os-reprise.md`, « Mises à jour des agents », point 0) : à dérouler sans reposer de question ; un contrôle qui échoue : retour arrière, et le dire.
- D'abord : noter les comptes rendus des demandes nᵒ 45 et nᵒ 46 sous leurs entrées (absents du dépôt le 30/12 au matin ; JARVIS voit bien le nouveau dépôt d'OpenBot, donc au moins l'étape A de la nᵒ 46 est passée). **Si l'étape B de la nᵒ 46 n'est pas faite** : ne pas chercher la 0.96.9, passer directement à la 0.97.0 ci-dessous (de la 0.89.0, le retour arrière est alors la 0.89.0). Son étape C (Hermes) garde ses dates.
- Quand : pas dans l'heure qui précède une routine (Veille 7 h 40 en semaine, Réveil 9 h 15, 13 h 15 et 18 h 15, CRA du vendredi midi, note de télétravail le 31/12) ; verrou commun libre ; aucun agent d'OpenBot au travail.
- Faire : comme la nᵒ 46, « `/root/rd` » puis étape B, avec la version 0.97.0 : fetch, `diff --quiet HEAD origin/main -- jarvis-os/nod`, `AVANT` noté ; `systemctl stop openbot.service` ; copie de `/var/lib/openbot/.config/OpenBot` avec ses droits dans `/root/avant-openbot-0.97.0/` (700) ; `git -C /root/rd merge --ff-only origin/main` ; `bash /root/rd/jarvis-os/openbot/install.sh installer` ; puis `sudo -u jarvis git -C /opt/rd pull --ff-only` (sans redémarrer JARVIS).
- Ensuite, `agents-maj` (décision du propriétaire du 30/12/2026 : le serveur installe OpenBot seul même quand ses scripts root changent, une fois relus par Claude Code et fusionnés) : relire le changement de `jarvis-os/agents/agents-maj`, noter `sha256sum /usr/local/sbin/agents-maj`, en garder une copie dans `/root/avant-openbot-0.97.0/`, puis `bash /root/rd/jarvis-os/agents/agents-maj-installer.sh`. Contrôles : la copie posée égale celle du dépôt, minuteur actif, un passage à vide sans rien installer (`systemctl start agents-maj.service`, code 0). Lecture seule en plus : `openbot` lit bien sa base sous son utilisateur (`runuser -u openbot -- test -r /var/lib/openbot/.config/OpenBot/openbot.db`). Retour arrière : la copie remise.
- Contrôles : ceux de l'étape B de la nᵒ 46 (avec 0.97.0), et : niveau d'accord de chaque agent lu dans la base ou l'app et comparé à celui voulu (Assistant : « Ask first » ; un agent dupliqué avant la 0.97.0 pouvait perdre ce niveau) ; ne rien changer, dire l'écart.
- Retour arrière : `systemctl stop openbot.service`, `git -C /root/rd reset --hard $AVANT`, `install.sh installer`, arrêt du service, copie de la base remise avec ses droits, démarrage.
- Rendre : versions avant et après, résultat de chaque contrôle, tout écart ; le noter sous cette entrée. Compte rendu en réponse finale, sans `send_message`. Effacer les copies d'avant après une semaine sans défaut.

**PRÊTE, À LANCER (écrite le 27/12/2026, complétée le 29/12 ; la tâche quotidienne n'écrit pas au serveur) : demande nᵒ 46, JARVIS 0.218.2, OpenBot 0.96.9 et Hermes du portail 1.1.2.**
Accord permanent du 26/12/2026 pour les mises à jour (`docs/jarvis-os-reprise.md`, « Mises à jour des agents », point 0) : à dérouler sans reposer de question ; un contrôle qui échoue : retour arrière de l'étape, et le dire.
- Quand : pas dans l'heure qui précède une routine (Veille 7 h 40 en semaine, Réveil 9 h 15, 13 h 15 et 18 h 15, CRA du vendredi midi, note de télétravail le 31/12) ; verrou commun libre ; aucun agent d'OpenBot au travail, aucun passage d'Hermes. **Étape C : au plus tard le 30/12 au soir ; sinon, après la note de télétravail et le CRA de la semaine réussis.** A et B n'attendent pas C.
- Demande nᵒ 45 d'abord : noter son compte rendu sous son entrée (il manque). Si son étape B (Hermes 1.1.1) n'est pas faite, la sauter : C ci-dessous installe la 1.1.2 directement. Si son étape C (Claude Code 2.1.352 de JARVIS) n'est pas faite, la faire : la 0.218.2 s'en sert (2.1.348 au moins).
- Lectures d'avant : révisions de `/opt/rd` et `/root/rd`, `git -C /root/rd status --porcelain` vide ; `bash /root/rd/jarvis-os/openbot/install.sh etat` ; `claude --version` de JARVIS ; `sudo hermes-portail etat` et version ; mémoire disponible (1 800 Mo exigés pour B), disque (3 Go pour B, 6 Go sur `/home` pour C, copies en plus) ; routines et leur état (`garde.sh etat`).
- A, JARVIS 0.218.2 : `sudo -u jarvis git -C /opt/rd pull --ff-only && systemctl restart jarvis`. Contrôles : 0.218.2 servie, journal sans erreur cinq minutes après, plus de « versions : OpenBot : fetch failed », une question à JARVIS ou l'essai du moteur réussi.
- `/root/rd` (avant B et C) : `git -C /root/rd fetch origin main` ; `git -C /root/rd diff --quiet HEAD origin/main -- jarvis-os/nod` : s'il y a un écart, s'arrêter (Nod pas encore passé par `agents-maj`) et le dire. Noter `AVANT=$(git -C /root/rd rev-parse HEAD)`.
- B, OpenBot 0.96.9 :
  1. `systemctl stop openbot.service`, puis copie de `/var/lib/openbot/.config/OpenBot` avec ses droits dans `/root/avant-openbot-0.96.9/` (700) : elle contient ses conversations et sa connexion, elle ne sort pas du serveur et aucun contenu n'en est affiché.
  2. `git -C /root/rd merge --ff-only origin/main` (la base du garde-fou d'`agents-maj` avance ainsi avec ce qui est vraiment installé), puis `bash /root/rd/jarvis-os/openbot/install.sh installer`.
  3. Contrôles : « SHA-512 conforme », « les 4 scripts lancés en root sont ceux qui ont été relus », version 0.96.9, service actif, `/opt/OpenBot/hosted/mode` = `self`, **aucun fichier `50-openbot.conf`** dans `/etc/systemd/system/cron.service.d/` ni `/etc/systemd/system/-.slice.d/` (règles de mémoire pour tout le serveur, réservées à leurs serveurs hébergés), `MemoryMax` 2500M, bornes d'`openbot` inchangées, `garde.sh passer` (aucune table absente en plus, aucune routine nouvelle ni changée), `consignes.sh etat`, verrou `/etc/claude-code/managed-settings.json` présent, connexion de Claude et serveur toujours reliés au compte, journal sans erreur dix minutes après, mémoire sous le plafond. Au passage suivant du Réveil : parti et réussi (webhook compris).
- C, Hermes du portail 1.1.2 : copie d'avant de `/home/hermes-portail/hermes` et `/etc/hermes-portail` dans `/root/avant-hermes-1.1.2/` (700, droits gardés, **sans** la clé du coffre, qui ne vit qu'en mémoire) ; `bash /root/rd/jarvis-os/hermes/portail/install.sh`. Contrôles : `hermes --version` 1.1.2 (`d877855`), plugin `1e834f0`, Claude Code 2.1.352 avant et après un passage, `approvals.tools` (terminal, process, execute_code : deny) et `single_query_mode: approve` en place, outils vus : browser, skills, terminal seulement, extensions chargées : celle de l'abonnement seule, coffre ouvert, minuteries actives, puis **un passage en lecture seule** (`hermes-portail essai`, feuille de temps) réussi. Aucun dépôt, aucune validation, aucune note créée.
- Retour arrière : A, `/opt/rd` à la révision notée et redémarrage ; B, `systemctl stop openbot.service`, `git -C /root/rd reset --hard $AVANT`, `install.sh installer` (0.89.0), arrêt du service, copie de la base remise avec ses droits, démarrage ; C, le kit d'avant (`git -C /root/rd archive $AVANT jarvis-os/hermes jarvis-os/coffre` extrait à part, ou celui de la 1.1.1) puis la copie remise.
- Rendre : versions avant et après, résultat de chaque contrôle, tout écart ; le noter sous cette entrée. Compte rendu en réponse finale, sans `send_message`. Effacer les copies d'avant seulement après une semaine sans défaut (Hermes : après un CRA du vendredi réussi).

**ENVOYÉE (26/12/2026, 17 h 52, Paris, à « Serveur JARVIS 6 », modifications à partir de 18 h 45) : demande nᵒ 45, JARVIS 0.218.0, Hermes du portail 1.1.1 et Claude Code 2.1.352.** (La nᵒ 44, JARVIS 0.217.1, a été faite le 24/12 : `e234aec` → `ecd4892`, service actif, journal sans erreur.)
Compte rendu (lu le 30/12/2026) : A (JARVIS) et C (Claude Code) faites ; **B (Hermes 1.1.1) reportée** : coffre verrouillé et place insuffisante. À remplacer par la 1.1.2 (étape C de la nᵒ 46), après la note de télétravail et le CRA réussis, coffre ouvert et 6 Go libres.
Accord permanent du 26/12/2026 pour les mises à jour (`docs/jarvis-os-reprise.md`, « Mises à jour des agents », point 0) : à dérouler sans reposer de question ; un contrôle qui échoue : retour arrière de l'étape, et le dire.
- Quand : pas dans l'heure qui précède une routine (Veille 7 h 40 en semaine, Réveil 9 h 15, 13 h 15 et 18 h 15, CRA du vendredi midi, note de télétravail le 31/12) ; verrou commun libre ; aucune mission, aucun passage d'Hermes en cours.
- Lectures d'avant : révisions de `/opt/rd` et de `/root/rd` (ne pas avancer `/root/rd` : réservé à `agents-maj`) ; `claude --version` de JARVIS, d'hermes-portail et de Nod ; `sudo hermes-portail etat` ; coffre ouvert ou non ; mémoire et disque libres (il faut 6 Go sur `/home` : copie comprise).
- A, JARVIS 0.218.0 : `sudo -u jarvis git -C /opt/rd pull --ff-only && systemctl restart jarvis`. Contrôles : 0.218.0 servie, journal sans erreur cinq minutes après. `agents-maj` installe ensuite Nod 0.11.4 seul, dans le quart d'heure : relever son résultat (`/var/lib/jarvis-agents-maj/resultats.json`), les 4 routines et leurs horaires, le modèle des routines (Sonnet).
- B, Hermes du portail 1.1.1 : copie d'avant de `/home/hermes-portail/hermes` et `/etc/hermes-portail` dans `/root/avant-hermes-1.1.1/` (700, droits gardés, **sans** la clé du coffre, qui ne vit qu'en mémoire) ; kit extrait de main à part (`git -C /root/rd fetch origin && mkdir -p /root/kit-hermes-1.1.1 && git -C /root/rd archive origin/main jarvis-os/hermes jarvis-os/coffre | tar -x -C /root/kit-hermes-1.1.1`) ; `sudo bash /root/kit-hermes-1.1.1/jarvis-os/hermes/portail/install.sh`. Contrôles : `hermes --version` 1.1.1 (`4f19896`), plugin `4ee5f2e`, Claude Code 2.1.352 **avant et après** un passage (le plugin ne l'a pas changé), politique avec `offline_wait_minutes: 0`, `proactive: false`, `single_query_mode: approve` et `approvals.tools` (terminal, process, execute_code : deny), outils vus : browser, skills, terminal seulement, extensions chargées : celle de l'abonnement seule, minuteries actives, puis **un passage en lecture seule** (`hermes-portail essai`, feuille de temps) réussi. Aucun dépôt, aucune validation, aucune note créée.
- C, Claude Code de JARVIS : noter la version, puis `npm install -g @anthropic-ai/claude-code@2.1.352` ; `systemctl restart jarvis`. Contrôles : la ligne « Claude Code : réglages fermés … ; plafond d'une mission … » du journal inchangée (toutes les options reconnues), une question par l'app ou l'essai du moteur réussi, connecteurs Google toujours annoncés, garde-fou `guard-chat` toujours appliqué. Si la version en place est déjà plus récente : ne rien faire et la donner.
- Retour arrière : A, `/opt/rd` à la révision notée et redémarrage ; B, copie remise (les réglages passent de la version 59 à 61 : l'ancienne version ne les relit pas), kit d'avant ; C, la version notée par `npm install -g`.
- Rendre : versions avant et après, résultat de chaque contrôle, tout écart ; le noter sous cette entrée. Effacer `/root/avant-hermes-1.1.1/` seulement après le CRA du vendredi 1/1 ou du 8/1 réussi.

**FAITE (22/12/2026, 22 h 31, Paris) : demande nᵒ 43, mise en service de la 0.217.0** (`e234aec`). JARVIS redémarré à 19 h 03, `agents-maj` et kit du portail posés depuis `/root/kit-0217` (`/root/rd` reste à `16f381c`), coffre ouvert, note nᵒ 34 d'Hermes remplacée. Preuve : 14 passages d'`agents-maj` depuis, aucune installation, aucun avis, OpenBot et Nod pas redémarrés, leurs demandes parties de `versions.json`. Copies d'avant : `/root/avant-0.217.0/`.

**FAITE (22/12/2026, 18 h 21, Paris) : demande nᵒ 42, dépôt du CRA signé de décembre.** Bouton d'import relevé (icône sans texte, tableau chargé après la page) ; notes fausses d'Hermes oubliées, chemin exact ajouté ; la ligne `reel` coupée par la limite retirée de `tentes.txt` (copie `/root/demande42/`) ; dépôt par `hermes-portail-cra-signe.service` : `depose`, statut passé de « Non signé » à « En attente de validation gestionnaire ».

**FAITE (22/12/2026, 18 h 07, Paris) : demande nᵒ 41, lecture seule.** Le premier dépôt réel (14 h 25) avait été coupé par la limite du forfait après contact, donc jamais relancé ; OpenBot et Nod réinstallés en boucle par `agents-maj`. Les deux sont corrigés en 0.217.0.

**FAITE (comptes rendus de « Serveur JARVIS 6 », 22/12/2026, 14 h 10, Paris) : demande nᵒ 40, CRA du mois et 0.216.0.** A : passage à blanc conforme, portail débloqué. B : kit du portail et JARVIS à `4828fc3` (0.216.0, redémarrage à 13 h 48), date limite lue dans le mail et présente dans `jours.json`, CRA du mois **validé en réel** à 13 h 53. CRA signé : vérifié à blanc à 14 h 09, `pret`, attend son oui dans JARVIS ; à surveiller : Hermes n'a pas vu le bouton de dépôt, la page d'un mois validé s'ouvrant en consultation. `mobile_device` : plugin absent du serveur. Règle « jamais de `send_message` » ajoutée à `/root/serveur/CLAUDE.md` (ligne 13). Retour arrière : `/opt/rd` sur `ce54ba2`, copies de `/root/avant-0.216.0/`.

**FAITE (compte rendu de « Serveur JARVIS 5 », 21/12/2026, 11 h 37, Paris) : demande nᵒ 39, JARVIS 0.214.0 (Sujets).** `f481226` → `0437db6`, redémarrage à 11 h 36 ; `jarvis` actif ; « JARVIS OS serveur 0.214.0 » au démarrage ; journal sans erreur ; `sujet-rapprocher` pas encore passé au moment du compte rendu. Verrou pris et rendu, ligne au journal commun. Plan envoyé (11 h 35) : Étape 0 : hors de l'heure avant une routine, rien en cours ; verrou commun : s'il est encore celui de la demande nᵒ 38, état de l'appairage de l'iPhone (lecture seule, sans nouveau code), ligne de fin au journal commun et verrou rendu ; s'il est à Codex, arrêt. Puis `sudo -u jarvis git -C /opt/rd pull --ff-only && systemctl restart jarvis`. Contrôles : `systemctl is-active jarvis`, commit et `VERSION` 0.214.0, version servie, journal de JARVIS sans erreur, ligne du premier passage `sujet-rapprocher` s'il a déjà eu lieu (sans le provoquer, sans lire de contenu). Retour arrière : `sudo -u jarvis git -C /opt/rd reset --hard <commit d'avant>` puis le même redémarrage. Compte rendu à lire par `list_events`.

**FAITE (19/12/2026, 0 h 52, Paris ; close le 21/12 à 11 h 36 par « Serveur JARVIS 5 ») : demande nᵒ 38, codex-rc en mode démon puis appairage de l'iPhone.** Démon 0.178.0 actif, socket présente, « available for remote control » ; code généré une fois ; iPhone relié (constaté le 21/12). Le verrou était resté pris : rendu le 21/12, ligne de fin au journal commun ; `/root/codex-pair.out` et le kit temporaire `/root/kit-codex-f837c82` effacés. Plan d'origine : Kit extrait à part de `origin/main` (`/root/kit-codex-f837c82`, sans avancer `/root/rd`), unité vérifiée (oneshot, `remote-control start`/`stop`), copie de l'ancienne unité, `install.sh installer`, contrôles (démon « running », socket présente, pas de « connection is errored »), puis `codex remote-control pair` : code tapé dans l'app ChatGPT (Codex, « Je suis connecté sur ordinateur », appairer à la main). Retour arrière : ancienne unité remise, appareil retiré dans l'app.

**FAITE, échec (compte rendu de « Serveur JARVIS 5 », 20/12/2026, 0 h 42, Paris) : demande nᵒ 36.** Codex 0.178.0, « Logged in using ChatGPT », `codex-rc` actif sans redémarrage ; `codex remote-control pair` : « failed to connect to /root/.codex/app-server-control/app-server-control.sock (No such file or directory) » (service en `--no-daemon`, sans démon). Arrêt, rien changé ; `/root/rd` non tiré (docs seulement). Verrou pris et rendu, ligne au journal commun. Côté iPhone : l'onglet Codex montre « Configurer Codex » (connexion à l'app de bureau), le serveur n'y est pas listé. Suite : kit en mode démon, demande nᵒ 38.

**FAITE (20/12/2026, 0 h 51, Paris, par « Serveur JARVIS 5 ») : demande nᵒ 37, Hermes du portail v0.23.3 → v1.0.7** (kit fusionné ; à envoyer à « Serveur JARVIS 5 » quand aucune de ses questions n'attend).

- *Pourquoi* : Hermes v1.0.7 est sortie ; le kit (`jarvis-os/hermes/install.sh`) est épinglé dessus (`364f658`, installeur
  vérifié par son empreinte, plugin de l'abonnement `6e95f2c`, celui du catalogue de la 1.0.7). Relu : mêmes commandes, clés,
  `jobs.json` ; l'installeur n'ouvre aucun hôte ni sudo nouveau. Banc `portail` en installation réelle. Hermes principal est
  arrêté : ne pas le relancer.
- *Quand* : pas pendant un passage de `hermes-portail` (`systemctl list-timers 'hermes-portail*'`, aucune unité
  `hermes-portail*` active), pas dans l'heure d'une routine.
- *Avant* : `hermes-portail etat` ; version installée ; copie :
  `tar -C /home/hermes-portail -czf /root/hermes-portail-avant-1.0.7.tgz --exclude=hermes/tools --exclude=hermes/hermes-agent hermes .claude`
  et `cp -a /etc/hermes-portail /root/etc-hermes-portail-avant-1.0.7`.
- *Faire* (root) : **sans avancer `/root/rd`** (son `HEAD` sert de base au garde-fou d'`agents-maj`), le kit Hermes de main extrait à part :
  `git -C /root/rd fetch -q origin main && rm -rf /root/kit-hermes-1.0.7 && mkdir /root/kit-hermes-1.0.7 && git -C /root/rd archive origin/main jarvis-os/hermes | tar -x -C /root/kit-hermes-1.0.7`,
  vérifier `grep -E '^(HERMES_COMMIT|PLUGIN_COMMIT)=' /root/kit-hermes-1.0.7/jarvis-os/hermes/install.sh` (`364f658…`, `6e95f2c…`), puis
  `bash /root/kit-hermes-1.0.7/jarvis-os/hermes/portail/install.sh`.
- *Contrôle* : la version montre `364f658` ; `hermes config check` (en hermes-portail) ; plugin `6e95f2c` (« remis au commit
  épinglé » attendu dans la sortie : le serveur a `72eb3b8`) et activé ; `hermes plugins auto-update` dit `off` ;
  `hermes-portail etat` ; un essai en lecture seule sur la feuille de temps, adresse lue sur place
  (`hermes-portail essai "$(sed -n 's/^adresse=//p' /etc/hermes-portail/cra.conf)"`), rien de saisi ni soumis.
- *Retour arrière* (si un contrôle échoue) : le kit d'avant, tel que `/root/rd` l'a encore : `bash /root/rd/jarvis-os/hermes/portail/install.sh`
  (v0.23.3, plugin `72eb3b8`), puis remettre la copie (tar et `/etc/hermes-portail`). Les réglages passés en version 59 ne relisent pas en 0.23.3 :
  c'est la copie qui les remet.
- *Attendu en retour* : la sortie de chaque contrôle, et la fin de l'essai (« Résultat : … »).
- **FAITE le 20/12/2026, 0 h 43 → 0 h 51 (Paris), avec son oui** : `/root/rd` inchangé (`1d3a1fe`), kit extrait dans `/root/kit-hermes-1.0.7`,
  copies `/root/hermes-portail-avant-1.0.7.tgz` (313 Mo) et `/root/etc-hermes-portail-avant-1.0.7`. `install.sh` code 0, « Plugin à 72eb3b8… :
  remis au commit épinglé 6e95f2c… ». Contrôles : « Hermes Agent v1.0.7 · local 364f6582025d » ; `config check` « Config version: 59 ✓ » ;
  plugin 0.5.5 activé, révision `6e95f2c` ; « Plugin auto-update: off » ; `hermes-portail etat` bon (coffre ouvert, clé en mémoire, Claude
  relié, relais et règles réseau actifs) ; Hermes principal toujours arrêté. Essai en lecture seule sur la feuille de temps : 102 s, code 0,
  connexion par le coffre du premier coup, rien créé, modifié ni soumis. Écart sans gravité : ce format d'essai n'écrit pas de ligne
  « Résultat : … » (seulement Connexion, Page d'arrivée, « rien créé », Appris).

**ENVOYÉE (Claude, 20/12/2026, Paris, à « Serveur JARVIS 5 » ; main après la PR #568) : demande nᵒ 36, Serveur Codex, appairage de l'iPhone par code** (voie retenue plutôt qu'une connexion SSH depuis l'app ChatGPT ; raisons : skill `codex-serveur`). Étape 0 : `git -C /root/rd pull --ff-only`. Lectures : état et journal de `codex-rc`, `codex --version`, `codex login status`, aide de `codex remote-control pair`. Modification, sous le verrou commun : `codex-rc` relancé s'il est inactif ou « errored » ; `codex remote-control pair` en root, code montré au propriétaire, tapé dans l'app ChatGPT (Codex, ajouter un ordinateur, appairer à la main) ; si `pair` refuse (mode `--no-daemon` ou autre), erreur rendue et arrêt, sans toucher à l'unité ni au kit. Contrôle : ligne d'appairage au journal, serveur visible sur l'iPhone. Retour arrière : appareil retiré dans l'app ChatGPT ; `systemctl stop codex-rc`.

**FAITE (20/12/2026, 0 h 17, Paris, par « Serveur JARVIS 5 ») : demande nᵒ 35, JARVIS 0.211.0** (PR #566 : le mail rangé dans un sujet
notifié tout de suite, sans IA ; la revue lit les brouillons de l'Assistant). `/opt/rd` de `ea57cbe` à `72a8596`, redémarrage à
23:17 UTC, 0.211.0 servie, service actif, journal sans exception, `JARVIS_SUJETS_ALERTE_MAIL` absent (notification active). Écart :
`/opt/rd` avait été avancé à 22:08 et 22:37 UTC sans redémarrage (minuteur agents-maj ou bouton de JARVIS, pas vérifié lequel).
Retour arrière : `sudo -u jarvis git -C /opt/rd reset --hard ea57cbe` puis redémarrage ; ou `JARVIS_SUJETS_ALERTE_MAIL=0` dans l'unité.

**FAITE (19/12/2026, 23 h 03, Paris, par « Serveur JARVIS 5 », lecture seule) : demande nᵒ 34, MESURE en lecture seule : le délai d'un mail jusqu'à sa notification** — sa
remarque du 19/12 : « la notification qui m'indique les emails reçus, surtout le fait de les classer en sujet, arrive tardivement » ; son
choix par QCM : mesurer avant de toucher au code. Délais prévus par le code : relevé 5 min (`guetteur.mjs`), lot d'OpenBot 15 min
(`courrier.mjs`), revue du sujet 20 min après le mail (`sujets.mjs`), une notification de sujet au plus toutes les 20 h (`PUSH_SUJET_MS`).
Questions ouvertes : où le temps se perd en réel ; OpenBot est-il réveillé par le courrier (la nᵒ 12 du 8/12 n'en comptait aucun) ;
OpenBot et la revue préparent-ils deux fois la réponse au même mail ; OpenBot passe-t-il aussi par la notification de JARVIS (doublon).
- Règles : lecture seule, rien écrit hors de `/tmp/mesure` (effacé à la fin) ; base d'OpenBot en lecture seule ; jamais un objet, un
  expéditeur ni un contenu de mail : des heures (Paris), des durées et des nombres seulement. Fenêtre : les 7 derniers jours.
- 1. Repères : commit de `/opt/rd`, version servie.
- 2. File du courrier (état `courrier` de JARVIS) : par entrée, `at` (mail), `recu` (entrée en file), `traiteLe`, `etat`, `auto`,
  `importance` ; délais relevé (`recu − at`) et traitement (`traiteLe − recu`) : nombre, médiane, maximum ; entrées jamais traitées ;
  `depuis`, `erreur`, `lotReveil`.
- 3. Guetteur : son état (`tours`, `reveils`, `erreur`, `dernierTour`, `periode`) et, au journal de `jarvis`, les lignes « guetteur : »
  et « courrier : » par jour (nombres ; erreurs et quota de Gmail).
- 4. Routines d'OpenBot (mêmes sources que la nᵒ 12) : passages par raison (`horaire`, `canal`, `courrier`, `courrier-lot`, `jarvis`)
  et par jour ; heure et durée de chaque `courrier-lot`.
- 5. `sujets.json` : pour chaque entrée « mail » de l'histoire d'un sujet, l'heure de la revue suivante du même sujet (délai : nombre,
  médiane, maximum) ; revues par jour face au plafond de 12 ; revues repoussées (heures calmes, heure avant une routine, plafond,
  limite du forfait) si c'est lisible ; notifications de sujet par jour (`pushLe`) ; mails rangés par fil connu (sans IA) ou par le tri.
- 6. Double travail : fils qui ont reçu un brouillon d'OpenBot (registre des brouillons du profil `courrier`) ET un brouillon de la revue
  du sujet à moins de 2 h d'écart (nombre) ; si ce n'est pas lisible, le dire.
- 7. Doublon de notification : notifications de JARVIS envoyées à la demande d'OpenBot par jour (nombre) ; réglage des notifications de
  fin de tour d'OpenBot (activé ou non).
- Attendu en retour : un tableau par point (nombres, heures, durées), ce qui n'a pas pu être lu et pourquoi ; aucun changement.
- **Résultat (7 jours, 0.210.0, `/opt/rd` à `17dac39`)** : relevé (recu − at) 15 mails, médiane 2,6 min, max 4,7 ; traitement par
  OpenBot des mails écrits par quelqu'un : 12, médiane 15,7 min, max 19,3 (les automatiques, sans réveil depuis la 0.186.0 : jusqu'à
  11 h 30) ; 0 jamais traité. Réveils `courrier-lot` 7 et `courrier` 4 en 7 jours (le courrier réveille bien OpenBot désormais).
  **Mail rangé dans un sujet → revue suivante : 10, médiane 189 min, max 359 min** ; cause lue dans le code : un sujet revu il y a
  moins de 6 h n'est pas revu pour un mail (`REVUE_MEME_SUJET_MS`, raison « mail reçu » hors de `reponse|bloque|demande`). Les 10 mails
  rangés par un fil déjà connu (aucun par le tri, donc sans IA). Revues par jour : 2 à 11 (plafond 12 jamais atteint). **Aucune
  notification de sujet (`pushLe`) en 7 jours.** Double travail : 3 fils avec un brouillon d'OpenBot et un de la revue à moins de 2 h.
  Notifications de JARVIS demandées par OpenBot : 2 en 7 jours ; toutes notifications : 6 à 29 par jour. Quota de Gmail dépassé 2 fois
  le 17/12 (« Units per minute per user ») ; 20 redémarrages de JARVIS en 7 jours. Pas lisibles : l'état du guetteur (en mémoire), le
  détail des revues repoussées, le réglage des notifications de fin de tour d'OpenBot (dans sa base), la durée réelle de ses tours.

**ENVOYÉE (Claude, 19/12/2026, 23 h, Paris, à « Serveur JARVIS 5 » ; main au commit `7bbbb18`, PR #562) : demande nᵒ 33, les mises à jour d'agents faites par le
serveur (`agents-maj`)** — sa décision du 19/12 : son clic « Demander la mise à jour » dans JARVIS suffit. Un seul oui : il pose le minuteur,
ensuite plus rien à faire pour OpenBot et Nod (version seule ; sinon la demande s'arrête et JARVIS dit pourquoi).
- *0. JARVIS à jour* (hors de l'heure avant une routine ; aucune mission ni routine en cours) : `sudo -u jarvis git -C /opt/rd pull --ff-only && systemctl restart jarvis`.
- *1. Le minuteur* : `git -C /root/rd pull --ff-only`, puis `bash /root/rd/jarvis-os/agents/agents-maj-installer.sh`.
- *Contrôles* : `systemctl list-timers agents-maj.timer` (un prochain passage) ; `/root/rd` propre (`git -C /root/rd status --porcelain` vide) ;
  `sudo -u jarvis test -r /var/lib/jarvis-agents-maj && echo lisible` ; un passage tout de suite : `systemctl start agents-maj.service`, puis
  `journalctl -u agents-maj.service -n 20 --no-pager` et `bash /root/rd/jarvis-os/agents/agents-maj-installer.sh etat` (si la demande
  d'OpenBot est déjà « prête » dans JARVIS : OpenBot 0.89.0 installée, `systemctl is-active openbot`) ; sinon « rien à faire ».
- *Retour arrière* : `bash /root/rd/jarvis-os/agents/agents-maj-installer.sh retirer` (une installation ratée revient seule à la version d'avant).
- *Attendu en retour* : la sortie de chaque contrôle.
- **FAITE le 19/12/2026, 22 h 46 → 22 h 55 (Paris), avec son oui** (compte rendu lu par `list_events`) : JARVIS `b5a86d3` → `17dac39`
  (redémarré, 0 erreur), `agents-maj` posé, minuteur actif, `/root/rd` propre, dossier lisible par jarvis. **Premier passage : OpenBot
  0.86.1 → 0.89.0 et Nod 0.10.9 → 0.11.1 installés par le serveur seul** (`ok: true` pour les deux). Contrôles d'après : OpenBot actif,
  plafond 2500M, droits ✓, garde `success`, 7 consignes à jour ; Nod : `nod-ocp` actif, 6 conteneurs sains (`nod-server:0.11.1`), les
  mêmes 4 routines. Écarts : aucune ligne de notification au journal juste après (le premier tour de `versions` vient 30 min après le
  démarrage : à revoir) ; « versions : OpenBot : fetch failed » au journal (déjà vu avant : le regard sur les sorties d'OpenBot échoue
  depuis le serveur) ; OpenBot 0.92.0 déjà sortie. Le serveur n'écrit rien dans le dépôt : ses comptes rendus se lisent par `list_events`.
**ÉCRITE, PAS ENVOYÉE (tâche quotidienne « Mises à jour des agents », 19/12/2026, Paris ; PR #560 pour OpenBot, PR Nod juste après) : demande groupée nᵒ 32, OpenBot 0.86.1 → 0.89.0 et Nod 0.10.9 → 0.11.1.** **Remplacée le 19/12 au soir par l'installation faite par le serveur (nᵒ 33, `agents-maj`)** : il n'a rien à taper ; garder ce plan pour un retour à la main.
- Quand : hors de l'heure qui précède une routine (OpenBot : Veille 7 h 40 en semaine, Réveil 9 h 15, 13 h 15 et 18 h 15, Bilan lundi 8 h 50 ; Nod : Prix suivis dimanche 9 h, Veille IA 9 h 10 certains jours, Jeux ailleurs 18 h 20, Sorties jeudi 19 h) ; aucun passage d'OpenBot ni de Nod en cours.
- Étape 0 : `git -C /root/rd pull --ff-only` (si `/root/rd` est détaché : `fetch` puis `checkout main`) ; `/opt/rd` et redémarrage de JARVIS seulement s'il est en retard sur main (`sudo -u jarvis git -C /opt/rd pull --ff-only && systemctl restart jarvis`). Tout se lance depuis `/root/rd`, jamais depuis `/opt/rd`.
- Lectures d'avant : commit de `/root/rd` ; `bash jarvis-os/openbot/install.sh etat` (version, plafond 2500M, droits) et `bash jarvis-os/openbot/garde.sh etat` ; mémoire d'OpenBot (actuelle et pointe) ; `bash jarvis-os/nod/install.sh --etat` ; `bash jarvis-os/nod/routines.sh --liste` (4 routines, horaires, pauses).
- A, OpenBot : `sudo bash jarvis-os/openbot/install.sh installer` (télécharge la 0.89.0, vérifie le SHA-512 et les 4 scripts root relus, relance OpenBot, garde ses données). Contrôles : « Installed OpenBot 0.89.0 », service actif, plafond 2500M, droits d'openbot inchangés, `garde.sh passer` (mêmes routines, aucune table absente), relevé d'usage toujours écrit, webhooks posés (640 root:jarvis), `managed-settings.json` valide, journal d'OpenBot sans erreur nouvelle cinq minutes après, mémoire (pointe) par rapport au plafond, consignes `a-jour` (`bash jarvis-os/openbot/consignes.sh etat`).
- B, Nod : `sudo bash jarvis-os/nod/install.sh` (commit `ce67fab`, 0.11.1 ; construction de quelques minutes). Contrôles : `install.sh --etat` (services en marche, un seul port publié `127.0.0.1:4310`), `routines.sh --liste` (les mêmes 4 routines, mêmes horaires, mêmes pauses : rien à reposer), jeton de JARVIS accepté (journal de JARVIS), dans Nod Réglages › Models : le modèle des routines est toujours Sonnet (deux réglages fondus en un dans la 0.11.0), statistiques et retours toujours coupés (`.env`). Le kit affiche les étapes d'une première installation : à ignorer.
- Rendre : versions avant et après, sorties des contrôles, mémoire d'OpenBot, tout écart. Le noter ici sous cette entrée (pas de `list_events` : la tâche quotidienne relit ce fichier).
- Retour arrière : OpenBot, dans `/root/rd`, les deux lignes `OB_VERSION`/`OB_SHA512` de la 0.86.1 (notées dans le kit) puis `install.sh installer` ; Nod, `NOD_VERSION`/`NOD_COMMIT` de la 0.10.9 (notés dans `versions.conf`) puis `nod/install.sh`. Les données des deux sont gardées.

**ENVOYÉE (Claude, 18/12/2026, 12 h 32, Paris, à « Serveur JARVIS 5 » ; main au commit `bceb5a2`, PR #548) : demande groupée nᵒ 31, JARVIS 0.208.0 et la note du forfait mobile (sorte `mobile` de hermes-portail ; `docs/hermes-portail.md`, « Le forfait mobile »).** Le texte complet (opérateur, adresses, réglages) part seulement dans la session du serveur, pas ici.
- Étape 0 : `sudo -u jarvis git -C /opt/rd pull --ff-only && systemctl restart jarvis` ; `git -C /root/rd pull --ff-only` ; `install.sh` du portail depuis `/root/rd`. Contrôle : 0.208.0 servie, sorte `mobile` reconnue.
- Étape 1 : `note-mobile.conf` et son modèle de champs (root 600), copiés de ceux de la box ; contrôle : le mail qui annonce la facture de décembre est trouvé.
- Étape 2 : il enregistre lui-même son identifiant dans Termius (`sudo hermes-portail enregistrer`).
- Étape 3 : essai de connexion en lecture seule (hôtes refusés ouverts avec la marge habituelle ; second facteur relevé ; un code par SMS arrête tout).
- Étape 4 : `note mobile --mois 2026-12` : facture téléchargée, à blanc, posée « à valider » dans JARVIS.
- Retour arrière : réglages retirés, hôtes retirés, `reset --hard` des deux copies au commit d'avant, `install.sh` relancé, redémarrage de JARVIS.

**À Serveur Codex — Espaces 0.209.0 (18/12/2026, en attente après fusion).** Vérifier la version servie et installer main si nécessaire selon la procédure habituelle du serveur, en respectant le verrou, les routines et le journal. Cette version inclut les changements de Trafic 0.208.1. Contrôler les illustrations d’Espaces et le masquage d’Argent sans exposer de montant. Consigner le résultat et revenir à la version précédente en cas d’échec.

**Trafic 0.208.1 FAITE le 18/12/2026 à 13 h 25 (Paris) par « Serveur JARVIS 5 » : `665104f` → `61e40f0`, service actif, journal sans erreur, script réel passé (résultat : `docs/jarvis-os.md`, 0.209.1) . **Trafic 0.209.1 FAITE à 14 h 09 : `61e40f0` → `dbbe716` (avec la 0.209.0), service actif, départs à venir en temps réel (résultat : `docs/jarvis-os.md`, 0.209.1). Trafic 0.210.0 FAITE à 15 h 03 : `dbbe716` → `c2a41de`, service actif, `GET /` 200, journal sans erreur, `trafic.json` en 0600.**

**FAITE le 18/12/2026 à 11 h 45 (Paris) par « Serveur JARVIS 5 » : `c95835e` → `6c570b6`, service actif, journal sans erreur, script réel passé (résultat : `docs/jarvis-os.md`, 0.207.0). Les deux demandes Codex 0.205.0 et 0.206.0 ci-dessus sont remplacées (noté au journal commun).** Trafic 0.207.0 (18/12/2026, Claude ; remplace la demande « Trafic 0.205.0 », à faire par la session du serveur qui la reçoit, Serveur JARVIS ou Serveur Codex, une seule fois).** Respecter le verrou et le journal d’administration. Pas dans l’heure qui précède une routine (le vendredi : CRA à midi). Noter la révision servie, puis installer main en avance rapide (`sudo -u jarvis git -C /opt/rd pull --ff-only && systemctl restart jarvis`) ; vérifier que `grep -m1 "const VERSION" /opt/rd/jarvis-os/server/server.mjs` donne 0.207.0. Contrôle en lecture seule sur les vraies données PRIM, sans afficher de clé ni de texte de message : `sudo -u jarvis env JARVIS_PRIM_CLE_FICHIER=<chemin lu dans systemctl show -p Environment jarvis> node /opt/rd/jarvis-os/trafic/essai-reel.mjs` (incidents des deux lignes avec début et gares touchées ; passages du RER A et du T13 depuis Saint-Germain-en-Laye, sans puis avec descente : comptes, types de position, refus et quais manquants). Puis `journalctl -u jarvis -n 50` sans erreur Trafic. Retour arrière en cas d’échec : revenir à la révision notée et redémarrer. Rendre : la révision avant et après, et la sortie du script telle quelle.

**FAITE (compte rendu de « Serveur JARVIS 5 », 17/12/2026, 22 h 38, Paris) : demande nᵒ 30.** Dossier `/root/serveur/transmission-codex/` à jour ; `codex login status` : « Logged in using ChatGPT » (`/root/.codex/auth.json` en 600) ; kit passé (dépôt à `29196fa`) : bubblewrap, AGENTS.md provisoire, `journal-admin.md`, verrou libre, section « Deux administrateurs » au CLAUDE.md du serveur (copie d'avant : `/root/CLAUDE.md.avant-codex-20261217`). Premier démarrage de `codex-rc` refusé (« HTTP 403 Multi-factor authentication required ») ; après la double authentification du compte ChatGPT : service actif et stable, « This machine is available for remote control as <nom de la machine> ». Reste : vérifier le serveur dans l'app ChatGPT, sinon `codex remote-control pair`.

**ENVOYÉE (Claude, 17/12/2026, 19 h, Paris, à « Serveur JARVIS 5 » ; main au commit `32305e9`, PR #540) : demande nᵒ 30, « Serveur Codex » (Codex second administrateur, root, piloté depuis l'app ChatGPT).** Étape 0 : `git -C /root/rd pull --ff-only`. Partie A, en lecture seule sauf un dossier neuf `/root/serveur/transmission-codex/` (root, 700) : inventaire et huit brouillons (AGENTS.md, INFRASTRUCTURE.md, SECURITY.md, MAINTENANCE.md, BACKUP.md, RUNBOOK.md, ROADMAP.md, CHANGELOG.md), sans secret, IP et domaines en alias, jamais le nom du portail ; rien dans ce dépôt ni dans Drive ; contrôle : aucun motif de secret. Partie B : `codex login --device-auth` en root (lien et code montrés au propriétaire, rien collé en retour), puis `sudo bash /root/rd/jarvis-os/codex-serveur/install.sh installer` (bubblewrap, AGENTS.md provisoire, journal, règle du verrou ajoutée au CLAUDE.md du serveur, service `codex-rc` : `codex remote-control --no-daemon` en root dans `/root/serveur`) ; contrôles : `install.sh etat`, journal de `codex-rc`, le serveur visible dans l'espace Codex de l'app ChatGPT (sinon `codex remote-control pair`). Retour arrière : `rm -r /root/serveur/transmission-codex`, `install.sh retirer --oui`, section « Deux administrateurs » ôtée du CLAUDE.md du serveur.

**ENVOYÉE (Claude, 17/12/2026, Paris, à « Serveur JARVIS 5 » ; main au commit `98d83c5`, PR #536) : demande groupée nᵒ 29, JARVIS 0.202.0 (le relais, Hermes des routines) et lectures d'OpenBot**
- Étape 0 : hors de l'heure avant une routine, rien en cours ; `sudo -u jarvis git -C /opt/rd pull --ff-only` ; `git -C /root/rd pull --ff-only`.
- `sudo bash /root/rd/jarvis-os/agents/ia-installer.sh` (copies root d'`ia-basculer` et `ia-partager` à jour) ; `systemctl restart jarvis` (0.202.0 servie) ; `etat.json` dit « Déjà sur claude-subscription-directsdk-experimental » pour `routines`, `/etc/hermes/config.yaml` inchangé (empreinte avant et après), `hermes-gateway` pas redémarré.
- Lectures, sans rien changer : (1) Hermes 0.23.3 : `cron.model_provider: openai-codex` est-il accepté (ses sources : la lecture de `cron.model_provider`) ; (2) OpenBot 0.86.1 : où il garde le fournisseur et le modèle de chaque agent (fichier, base, variable), qui peut l'écrire, et s'il faut le redémarrer : rendre les noms et la forme, jamais une valeur secrète ; (3) Nod 0.10.9 : où se règle sa connexion ChatGPT (même chose).
- Contrôles : journal de JARVIS sans erreur ; Réglages › IA montre « Hermes (routines : Veille, Réveil, Bilan…) ».
- Ne connecte aucun compte toi-même ; aucun jeton dans la conversation.
- Retour arrière : `reset --hard` des deux copies au commit d'avant (`b78dfe9`), `ia-installer.sh` relancé, redémarrage de JARVIS.

**FAITE (compte rendu de « Serveur JARVIS 5 », 17/12/2026, 16 h 59, Paris) : demande groupée nᵒ 28.** `/opt/rd` et `/root/rd` de `d607b50` à `b78dfe9` ; 0.201.2 servie, 0 erreur. `RestrictNamespaces` de JARVIS : `cgroup ipc net mnt pid user uts`. Essai `codex sandbox` sous le bac de JARVIS : « isolé-ok ». `ia-basculer` : tout sur Claude, fichiers de la mémoire et d'Hermes inchangés. `partage.json` sans jeton ; mémoire pas redémarrée. `/etc/jarvis-ia/memoire.env` pas encore créé (normal : rien de connecté ; à vérifier 0600 root après la connexion de Claude).

**Texte d'origine : ENVOYÉE (Claude, 17/12/2026, Paris, à « Serveur JARVIS 5 » ; main au commit `81e1929`, PR #532) : demande groupée nᵒ 28, JARVIS 0.201.2 (bac à sable de Codex, connexion d'agy, jeton de la mémoire)**
- Étape 0 : hors de l'heure avant une routine, rien en cours ; `sudo -u jarvis git -C /opt/rd pull --ff-only` ; `git -C /root/rd pull --ff-only`.
- Installation : `sudo bash /root/rd/jarvis-os/agents/ia-installer.sh` (depuis `/root/rd`) : il réécrit `jarvis.service.d/ia.conf` (`RestrictNamespaces=` puis `RestrictNamespaces=user mnt pid net ipc uts cgroup`, pour le bac à sable de Codex), `memoire.service.d/ia-partage.conf` (`/etc/jarvis-ia/memoire.env`), la surveillance des deux fichiers d'agy, et lance un passage d'`ia-basculer`. Puis `systemctl daemon-reload`, `systemctl restart jarvis` (0.201.2 servie), `systemctl show jarvis -p RestrictNamespaces`.
- Essai du bac à sable, sans connexion : le même essai que le 17/12 (`codex sandbox -- sh -c "echo isolé-ok"`) dans une unité qui reprend le bac de JARVIS avec ce nouveau fichier : il doit répondre « isolé-ok ».
- Contrôles : `/etc/jarvis-ia/memoire.env` existe (0600 root) et est vide tant que Claude n'est pas connecté dans JARVIS ; `partage.json` sans jeton ; la mémoire n'a pas redémarré sans raison ; journal de JARVIS sans erreur.
- Ne connecte aucun compte toi-même ; aucun jeton dans la conversation.
- Retour arrière : `reset --hard` des deux copies au commit d'avant (`d607b50`), `ia-installer.sh` relancé, `systemctl daemon-reload`, redémarrage de JARVIS.
- Ensuite lui : Réglages › IA, une connexion par abonnement ; au premier essai de ChatGPT, regarder si la réponse arrive (le bac à sable de Codex en vrai).

**FAITE (compte rendu de « Serveur JARVIS 5 », 17/12/2026, 16 h 26, Paris) : demande groupée nᵒ 27.** `/opt/rd` et `/root/rd` de `2a89ff5` à `d607b50`, 0.201.1 servie, 0 erreur ; Panier de 1.27.3 à 1.28.1. Fichiers de la mémoire et du portail remis depuis leurs `.avant-ia` (copies effacées) ; `ia-basculer` relancé à la main : « Déjà sur » pour les deux, empreintes identiques, pas de second redémarrage. `ia-partager` posé ; `partage.json` 644 sans jeton ; aucune copie posée (rien de connecté). Lectures : Hermes lit `$CODEX_HOME/auth.json` puis `~/.codex/auth.json`, sans l'écrire ; agy garde sa connexion dans `~/.gemini/antigravity-cli/antigravity-oauth-token` et `~/.config/antigravity/credential-user-scope` (pas d'`oauth_creds.json`) ; Hindsight passe à Claude Code `HINDSIGHT_API_LLM_API_KEY`, pas `CLAUDE_CODE_OAUTH_TOKEN` ; le bac à sable de Codex échoue sous `RestrictNamespaces=true` et marche sans. Corrigé en 0.201.2. Écart : la surveillance ne relance pas `ia-basculer` après une installation si le choix n'a pas changé (l'installeur le lance maintenant).

**Texte d'origine : ENVOYÉE (Claude, 17/12/2026, Paris, à « Serveur JARVIS 5 » ; main au commit `75d85e6`, PR #530) : demande groupée nᵒ 27, JARVIS 0.201.1 (une connexion par abonnement, partagée par root) et Panier 1.28.1**
- Étape 0 : hors de l'heure avant une routine, rien en cours ; `sudo -u jarvis git -C /opt/rd pull --ff-only` ; `git -C /root/rd pull --ff-only` ; Panier : son dépôt à jour par sa méthode habituelle.
- Remettre ce que la nᵒ 26 a changé sans raison : `/etc/memoire/env` et `/etc/hermes-portail/config.yaml` depuis leurs copies `.avant-ia` (puis effacer ces deux copies), redémarrer la mémoire. Le nouvel `ia-basculer` ne réécrit plus un fichier déjà sur Claude (nom court ou long du modèle, commentaires gardés) : le vérifier après l'étape suivante (`etat.json` dit « Déjà sur »).
- Installation : `sudo bash /root/rd/jarvis-os/agents/ia-installer.sh` (depuis `/root/rd`). Il pose en plus `ia-partager`, `/etc/jarvis-ia` et `/var/lib/ia-partage` (0700 root), `/var/lib/jarvis-ia/secret` (0700 jarvis), les ajouts systemd `memoire.service.d/ia-partage.conf`, `panier.service.d/ia-partage.conf`, `jarvis.service.d/ia.conf` (`ReadWritePaths=-/var/lib/jarvis-ia`, qui rend inutile la retouche de `hardening.conf` du 17/12 sans l'annuler) et `ia-basculer.path.d/partage.conf`. Puis `systemctl daemon-reload`, `systemctl restart jarvis` (version 0.201.1), `ia-installer.sh etat`.
- Lectures (rien à changer, rendre le texte) : où Hermes du portail lit sa connexion Codex (`openai-codex` dans ses sources : `~/.codex/auth.json` ou un autre fichier) ; où agy garde sa connexion (`ls -la ~agents/.gemini ~agents/.config 2>/dev/null`, les noms de fichiers seulement, jamais leur contenu) ; si Hindsight lit `CLAUDE_CODE_OAUTH_TOKEN` (ses sources) ; si `codex exec -s read-only` marche sous `jarvis` malgré `RestrictNamespaces` (un essai sans connexion suffit à voir l'erreur d'isolation, s'il y en a une).
- Contrôles : `partage.json` existe (644) et ne contient aucun jeton ; aucune copie posée tant que rien n'est connecté ; journal de JARVIS sans erreur `[moteurs]`.
- Ne connecte aucun compte toi-même ; aucun jeton dans la conversation.
- Retour arrière : `ia-installer.sh retirer` ; `rm -r /etc/jarvis-ia` ; `reset --hard` des deux copies au commit d'avant ; `systemctl daemon-reload` ; redémarrage de JARVIS.
- Ensuite lui, une fois par abonnement, dans Réglages › IA : Claude › Connecter (lien, puis code à coller : jeton d'un an vérifié puis partagé) ; ChatGPT › Connecter (code d'appareil, autorisé d'abord dans ChatGPT) ; Gemini › Connecter. Rien à taper sur le serveur.

**FAITE (compte rendu de « Serveur JARVIS 5 », 17/12/2026, 15 h 10, Paris) : demande groupée nᵒ 26.** `/opt/rd` et `/root/rd` de `78efaa6` à `2a89ff5` ; 0.201.0 servie, aucune erreur. Codex 0.178.0 installé (`/usr/bin/codex`) ; options de `codex exec` et `codex login --device-auth` conformes. agy 1.5.32 : un seul exemplaire à root (`/opt/agy/agy`), liens pour `agents` et `/usr/local/bin` ; options conformes (`login` absent de l'aide mais présent) ; 14 modèles Gemini 4. Nod 0.10.9 et OpenBot 0.86.1 : leurs sources connaissent la connexion ChatGPT. `ecosysteme.json` 644, cinq outils sur Claude. Écarts : (1) `ia-basculer` a réécrit `/etc/memoire/env` (modèle `claude-sonnet-5-5` → `sonnet`, mémoire redémarrée) et effacé un commentaire de `config.yaml` du portail alors que rien n'était choisi : corrigé en 0.201.1 ; (2) le durcissement de `jarvis.service` interdisait `/var/lib/jarvis-ia` : ajouté sur le serveur (copie `/root/hardening.conf.avant-ia-20261217`), prévu par le kit en 0.201.1 ; (3) agy s'est mis à jour seul (1.5.22 → 1.5.32) à sa première lecture, plus possible depuis qu'il appartient à root ; (4) un `agy login --no-browser` d'essai a affiché un lien pour `agents`, rien saisi ; (5) Codex sous `RestrictNamespaces` : pas essayé.

**Texte d'origine : ENVOYÉE (Claude, 17/12/2026, 14 h 50, Paris, à « Serveur JARVIS 5 » ; main au commit `489c7e0`, PR #528) : demande groupée nᵒ 26, JARVIS 0.201.0 (moteurs d'IA) et Panier 1.28.0**
- Étape 0 : hors de l'heure avant une routine, rien en cours ; `sudo -u jarvis git -C /opt/rd pull --ff-only` ; `git -C /root/rd pull --ff-only` ; ne pas redémarrer encore.
- Lecture d'abord : `codex --version`, `agy --version` s'ils existent ; `codex exec --help` et `agy --help` (rendre le texte des options `-c`, `--effort`, `--conversation`, `--output-format`) ; la version de Nod installée et si son code connaît une connexion ChatGPT (`grep -ril "chatgpt\|codex" ` dans ses sources) ; la page de réglages des fournisseurs d'OpenBot (Codex présent ou non). Rien d'autre n'est modifié si l'aide des deux programmes contredit `docs/jarvis-os.md` 0.201.0 : retour du texte, on corrige le code d'abord.
- Installation : Codex (`npm install -g @openai/codex`, même méthode que Claude Code) ; agy : déjà figé par empreinte pour le compte `agents` (`jarvis-os/agents/install.sh`), le rendre exécutable par `jarvis`, `memoire`, `hermes-portail` et `panier` sans le dupliquer. Puis `sudo bash /root/rd/jarvis-os/agents/ia-installer.sh` (depuis `/root/rd`) et `ia-installer.sh etat`.
- Redémarrage : `systemctl restart jarvis` ; version servie 0.201.0 ; `GET /api/moteurs` répond ; `/var/lib/jarvis-ia/ecosysteme.json` existe (644) et dit Claude partout. Panier : son propre redémarrage par l'app (nouvelle version proposée).
- Contrôles : `systemctl status ia-basculer.path` actif ; `cat /var/lib/jarvis-ia/etat.json` ; aucune erreur `[moteurs]` au journal de JARVIS.
- Retour arrière : `ia-installer.sh retirer` ; `reset --hard` des deux copies au commit d'avant ; redémarrage de JARVIS. Les fichiers de la mémoire et du portail retouchés par `ia-basculer` gardent une copie `.avant-ia` à côté.
- Ensuite lui : Réglages › IA › ChatGPT › Connecter (après avoir autorisé la connexion par code d'appareil dans ChatGPT), Tester ; les comptes `memoire`, `hermes-portail` et `panier` se connectent à part, en Termius, avec la commande que l'app affiche.

**À ENVOYER (Claude, 16/12/2026, après la fusion de la 0.194.0) : demande groupée nᵒ 25, JARVIS 0.194.0 et le kit du portail (relancer une note de frais pas créée)**
- Étape 0 : hors de l'heure avant une routine, rien en cours ; `sudo -u jarvis git -C /opt/rd pull --ff-only && systemctl restart jarvis` ; `git -C /root/rd pull --ff-only` ; version servie 0.194.0.
- Kit du portail : `bash /root/rd/jarvis-os/hermes/portail/install.sh` (depuis `/root/rd`) ; contrôle : `grep -c ndf_oui_heure /usr/local/sbin/hermes-portail` = 2 ou plus ; `sudo hermes-portail ndf etat`.
- Ensuite lui : « Réessayer la création » sur la note de la box de décembre dans JARVIS ; lecture du résultat de `hermes-portail-ndf` (« Résultat note : creee » ou « deja »).
- Retour arrière : `reset --hard` des deux copies au commit d'avant, redémarrage de JARVIS, `install.sh` du portail relancé.
- Déjà fait le 16/12 (demande du même chantier, son oui) : ligne `box 2026-12` retirée de `tentees.txt`, copie `/root/tentees.txt.avant-box-20261216`.

**FAITE (8/12/2026, 23 h 04, Paris, « Serveur JARVIS 5 ») : demande groupée nᵒ 24.** `/root/rd` à `976ce6a` ; copie de la nuit `memoire-2026-12-08` (300 souvenirs) ; 3 891 Mo disponibles avant. Relecture : 3 d'essai (1 → 3, 4, 4 souvenirs) puis 44 en 394 s ; coffre 47 → 171 souvenirs, 0 bloc ; 0 erreur au journal ; disponible jamais sous 3 611 Mo ; service 1 251 Mo, pic 2 487 Mo. Rappels 2,7 à 3,5 s. Écart : le script dit « relecture finie », pas « completed » (jugé sur les souvenirs et le journal). Détail : `docs/memoire.md`.

**Texte d'origine : ENVOYÉE (Claude, 8/12/2026, 23 h, Paris, à « Serveur JARVIS 5 » ; main au commit `976ce6a`, PR #504) : demande groupée nᵒ 24, la mémoire mesurée puis les notes du coffre relues par l'IA**
- Étape 0 : `/root/rd` sur `origin/main` (kit de la mémoire seulement ; ni `/opt/rd` ni JARVIS).
- Lecture : `install.sh etat`, `install.sh mesurer`, date de la dernière copie chiffrée de la mémoire, `free -m`. Garde-fou : pas d'étape 2 sous 1 000 Mo disponibles ou sans copie de moins de 36 h.
- Modification (une question) : `install.sh relire-coffre 3`, puis le reste si les trois finissent avec au moins 2 souvenirs ; arrêt sous 800 Mo disponibles ; rien après 6 h 40.
- Contrôles : `mesurer` de nouveau, erreurs du journal de `memoire`, service actif, mémoire du service.
- Retour arrière : pas de retour simple (les souvenirs extraits sont remplacés, le texte des notes est gardé) ; la copie chiffrée de la nuit garde l'état d'avant.
- Compte rendu : à lire par `list_events` et à noter ici.

**ENVOYÉE (8/12/2026, 22 h 25, Paris, « Serveur JARVIS 5 » ; main au commit `f085b05`, PR #501) : demande groupée nᵒ 23, JARVIS 0.192.0 (Gemini) et 0.193.0 (le tableau du Bilan, sans IA)**
Plan : mise à jour de `/opt/rd` et `/root/rd`, redémarrage, version servie 0.193.0 ; consigne de l'Assistant d'OpenBot reposée
(`consignes.sh appliquer --essai`, puis `appliquer`, `etat`) ; contrôles en lecture seule à +15 min : présence et date de
`openbotObserve`, `nodObserve`, `nodVu.at`, 4 routines dans `nodVu.r`, erreurs `[nod]` et `[openbot]` du journal. Retour arrière :
`reset --hard` des deux copies au commit d'avant, redémarrage, `consignes.sh appliquer`. Compte rendu : à lire et à noter ici.

**FAIT (8/12/2026, 18 h 35, Paris, « Serveur JARVIS 5 » ; main au commit `ddf68ef`, PR #494) : demande groupée nᵒ 22, JARVIS 0.191.0, les sujets répondent avec ses mots et sont liés au reste de JARVIS**
Résultat (lu dans la session du serveur) : `/opt/rd` et `/root/rd` de `1c9835c` (0.190.0) à `ddf68ef` ; redémarrage à 18 h 35 min 32 s, sans mission, routine ni revue en cours ; version servie 0.191.0, aucune exception ; `GET /api/sujets` et `GET /api/commandes` sans session : 401. Avant : 34 sujets dont 13 ouverts, aucun avec `reponses` ni `repVu`, inventaire « fini » ; 6 sujets liés à une commande. Quinze minutes après : les 13 sujets ouverts ont `reponses` et `repVu`, 0 erreur au journal. Écart : aucune ligne « sujet-reponses » au journal (le rattrapage n'écrit rien quand il réussit : attendu, il n'a pas de ligne à lui). Retour arrière : `/opt/rd` et `/root/rd` à `1c9835c`, redémarrage.

**FAIT (8/12/2026, 15 h 44, Paris, « Serveur JARVIS 5 » ; main au commit `49bed3e`, PR #493) : demande groupée nᵒ 21, JARVIS 0.190.0 et le ménage de Pilotage**
Résultat (lu dans la session du serveur ; compte rendu écrit à 18 h 15, la session ayant été coupée par la limite de 5 heures juste après l'application) : `/opt/rd` et `/root/rd` de `45235cb` (0.189.0) à `1c9835c` (code de `49bed3e`, le reste n'est que des docs) ; `/opt/rd` mis à jour sans redémarrage pour l'essai à blanc ; plan posé sur le serveur (`/home/jarvis/.jarvis/menage-2026-12-08.json`, 600 `jarvis`, jamais dans le dépôt).
- Essai à blanc conforme : Canal 8 lignes à fermer, Échéances 3, Autonomie 20 à archiver, aucun refus.
- Application : rien en cours ; JARVIS arrêté environ une seconde (15 h 44 min 45 s) ; état d'avant gardé (`pilotage.json.avant-20261208T1444`, 600 `jarvis`) ; version servie 0.190.0, aucune exception ; cinq minutes après, 0 erreur.
- Contrôles : onglet « Archives » créé (20 lignes et l'en-tête), Autonomie réduit à son en-tête ; plan rejoué à blanc : 0 à fermer (8 et 3 déjà closes), 0 à archiver.
- Mesure (`mesurer`), avant → après le ménage : Réveil, Canal rendu 17 → 9 lignes sur 126 ; Réveil 15 852 → 9 147 caractères ; un passage de chaque routine 70 825 → 56 897 ; par semaine 630 265 → 432 194 caractères (environ 180 076 → 123 484 jetons). Depuis l'état d'avant la 0.186.0 : 1 133 065 → 432 194 caractères par semaine (−62 %).
- Clé PRIM : posée (600 `jarvis`), `JARVIS_PRIM_CLE_FICHIER` dans l'environnement du service ; dernier contrôle de l'alerte trafic le 4/12 à 20 h, sans erreur ; pas de preuve plus récente (elle ne contrôle que les jours sur site ; les 7 et 8/12 non vérifiés).
- Retour arrière : arrêt, `pilotage.json.avant-20261208T1444` recopié sur `pilotage.json` (sous `jarvis`, 600), démarrage.
- Réveil de 18 h 15 : parti (ligne du Journal de Pilotage) ; le nombre d'essais du webhook n'a pas été lu au journal du service.

**FAIT (8/12/2026, 15 h 18, Paris, « Serveur JARVIS 5 » ; main au commit `4dc313d`, PR #486) : demande groupée nᵒ 20, JARVIS 0.189.0 (un webhook d'OpenBot coupé se réessaie) ; elle emporte la 0.188.0 des sujets**
Résultat (lu dans la session du serveur) : `/opt/rd` était déjà à `c0c556c` (0.188.0, mis à jour à 14 h 28, sans doute par « Mettre à jour ») ; une mission tournait, la session a attendu sa fin (15 h 18) ; redémarrage à 15 h 18 min 58 s ; `/opt/rd` et `/root/rd` à `45235cb` (le commit de docs qui suit `4dc313d`) ; version servie 0.189.0, aucune exception ; `GET /api/sujets` sans session : 401 ; les 7 consignes « a-jour » ; cinq minutes après : 0 erreur ; sondes de la nᵒ 18 supprimées (aucune adresse ni secret dedans). Aucune routine déclenchée : la preuve en réel vient du Réveil suivant.
- Lectures d'avant : commits de `/opt/rd` et `/root/rd`, version servie.
- Modification 1 (étape 0) : avant 17 h 15, aucune mission, routine ni revue de sujet en cours : `/opt/rd` à main et redémarrage de JARVIS, puis `/root/rd` à main. Contrôles : version servie 0.189.0, journal sans exception ; `GET /api/sujets` sans session : 401 ; `jarvis-openbot-consignes etat` : les 7 « a-jour ».
- Modification 2 : enlever les sondes de la nᵒ 18 (`/tmp/sonde-ob*.js`, `/root/sonde/`).
- Contrôle cinq minutes après : aucune erreur nouvelle au journal. Aucune routine déclenchée : la preuve en réel vient du Réveil suivant (« parti au Nᵉ essai », ou aucune ligne s'il part du premier coup).
- Retour arrière : `/opt/rd` et `/root/rd` au commit noté, redémarrage.
- Compte rendu : à lire par `list_events` (`kinds: ["result"]`) et à noter ici, dans `docs/jarvis-os.md` (0.189.0) et dans `docs/en-cours/LISEZ-MOI.md`.

**FAIT (8/12/2026, 13 h 59, Paris, « Serveur JARVIS 5 », main au commit `ef7cf30`, PR #487) : demande groupée nᵒ 19, JARVIS 0.187.0, inventaire des sujets en deux temps, écran Dossiers retiré de l'app (envoyée sous le nom « nᵒ 17 » : une autre session avait pris les nᵒ 17 et 18 le même jour, pour la 0.186.0 et le Réveil de 13 h 15)**
Résultat (lu dans la session du serveur) : `/opt/rd` et `/root/rd` de `c45333a` (0.186.0, servie depuis 13 h 38) à `ef7cf30` ; JARVIS relancé à 13 h 59 min 55 s, sans mission, routine ni revue en cours ; sert la 0.187.0, aucune exception ; `sujets.json` inchangé (0 sujet, 5 cartes, inventaire « jamais », aucune revue) ; `GET /api/sujets` sans session : 401 ; cinq minutes après : aucune ligne d'erreur au journal. Inventaire non lancé. Écart relevé par la session du serveur, hors de ce chantier : le défaut du Réveil de 13 h 15 (sa demande nᵒ 18, webhook en échec « reseau » sans nouvel essai) reste ouvert.
(`docs/jarvis-os.md`, 0.187.0 ; `docs/sujets.md`.)
- Lectures d'avant : commits de `/opt/rd` et `/root/rd`, version servie ; dans `sujets.json`, des nombres seulement (sujets, cartes, état de l'inventaire).
- Étape 0, la seule action : `/opt/rd` à main et redémarrage de JARVIS (hors de 12 h 15 à 13 h 20 et de 17 h 15 à 18 h 20 ; aucune mission, routine ni revue de sujet en cours), puis `/root/rd` à main.
- Contrôles : version servie 0.187.0, journal sans exception ; `sujets.json` inchangé (mêmes nombres, inventaire au même état) ; `GET /api/sujets` sans session : 401. L'inventaire n'est PAS lancé par la demande.
- Retour arrière : `/opt/rd` et `/root/rd` au commit noté, redémarrage (`apres` est ignoré par la version d'avant).
- Compte rendu : à lire par `list_events` (`kinds: ["result"]`) et à noter ici et dans `docs/jarvis-os.md` (0.187.0).

**FAIT (8/12/2026, vers 13 h 53, Paris, « Serveur JARVIS 5 », lecture seule) : demande nᵒ 18, diagnostic du Réveil de 13 h 15 pas parti (« reseau »)**
Résultat (lu dans la session du serveur ; cause probable, pas prouvée) : l'hôte public des webhooks d'OpenBot coupe la poignée de main TLS environ une fois sur deux (20 essais sans rien envoyer : 10 ok, 10 `ECONNRESET` ; site témoin 20 sur 20 ; mêmes coupures sous root) et JARVIS ne faisait qu'un essai. Passages du 8/12 gardés par JARVIS : Veille 7 h 40 partie et finie, Réveil 7 h 53 (canal) et 9 h 15 partis, Réveil 13 h 15 en échec ; aucun appel réussi après 9 h 46 (un seul tenté) ; un seul échec « reseau » sur 25 passages gardés. OpenBot actif depuis 9 h 46, rien reçu entre 13 h 14 et 13 h 17 ; les trois fichiers de webhook visent le même hôte (inchangés depuis le 3/12) ; DNS et TCP bons ; aucun réglage réseau du service `jarvis` ne bloque (aucun fichier de `jarvis.service.d/` changé le 8/12). OpenBot pas relancé, aucune requête envoyée au webhook. Restent sur le serveur, sans adresse ni secret : `/tmp/sonde-ob*.js` et `/root/sonde/` (à enlever). Suite : JARVIS 0.189.0 (nouveaux essais), demande nᵒ 20.

**FAIT (8/12/2026, 13 h 38 à 13 h 49, Paris, « Serveur JARVIS 5 » ; main au commit `c45333a`, PR #482) : demande groupée nᵒ 17, JARVIS 0.186.0 (Pilotage se lit vivant, tri sans IA des mails automatiques)**
Résultat (lu dans la session du serveur) : `/opt/rd` et `/root/rd` de `6942a67` à `c45333a` ; JARVIS relancé à 13 h 38, sert la 0.186.0, aucune exception ; `appliquer` a écrit la consigne de l'Assistant (les 6 autres déjà à jour), les 7 « a-jour », OpenBot pas relancé ; dix minutes après : aucune erreur (pilotage_lire, courrier, proactif). `mesurer` : Veille Journal 190 lignes, 35 rendues, 24 000 → 17 215 caractères ; Dossiers 21, 0, 19 040 → 0 ; Échéances 72, 6, 11 865 → 1 608 ; À toi 10, 10, 2 825 → 2 825 ; Tâches 2, 2, 258 → 258 ; Réveil Canal 126, 17, 24 000 → 15 852 ; Bilan Journal 24 000 → 17 215, Routines 26, 0, 7 149 → 0, Canal 24 000 → 15 852 ; un passage de chaque : 137 137 → 70 825 ; par semaine : 1 133 065 → 630 265 caractères (environ 323 733 → 180 076 jetons). File du courrier : 1 entrée « traite », 0 `auto`, avant comme après ; aucun réveil « courrier-lot » jamais ; aucun passage d'OpenBot depuis 10 h 41 ; l'Assistant, le 8/12 : 3 appels, tous avant 9 h 46, 1 325 128 jetons. Écarts : le plus gros « lu en cache » par tranche n'a pas été lu (lecture de la base d'OpenBot refusée par les permissions de la session) ; **hors plan : le Réveil de 13 h 15 n'est pas parti (« reseau »), l'appel n'est pas arrivé à OpenBot** (diagnostic : demande nᵒ 18).
- Lectures d'avant : commits de `/opt/rd` et `/root/rd`, version servie ; `jarvis-openbot-consignes etat` ; file du courrier par état et nombre d'entrées `auto` (nombres seulement) ; relevé d'usage de l'Assistant d'OpenBot le 8/12, avant et après 9 h 46 (appels, jetons, plus gros « lu en cache ») ; réveils « courrier-lot » et passages d'OpenBot depuis 10 h 41.
- Modification 1 (étape 0) : `/opt/rd` à main et redémarrage de JARVIS (hors de 17 h 15 à 18 h 20 ; aucune mission ni routine en cours), puis `/root/rd` à main. Contrôle : version servie 0.186.0, journal sans exception.
- Mesure (lecture seule) : `sudo -iu jarvis node /opt/rd/jarvis-os/server/pilotage-vues.mjs mesurer /home/jarvis/.jarvis/pilotage.json` (tableau de nombres, recopié en entier).
- Modification 2 (après la 0.186.0 servie : la consigne emploie `onglets`) : `sudo jarvis-openbot-consignes appliquer` ; contrôle : l'Assistant « a-jour », OpenBot pas relancé.
- Contrôles dix minutes après : aucune erreur nouvelle au journal (pilotage_lire, courrier, proactif) ; file du courrier par état et entrées `auto`.
- Retour arrière : `/opt/rd` et `/root/rd` au commit noté, redémarrage, `jarvis-openbot-consignes appliquer` (l'ancienne consigne marche aussi avec la 0.186.0).
- Pas de ménage de Pilotage dans cette demande. Compte rendu : à lire par `list_events` et à noter ici.

**FAIT (8/12/2026, 10 h 41, Paris, « Serveur JARVIS 5 », main au commit `6942a67`, PR #483) : demande groupée nᵒ 16, JARVIS 0.185.0, les sujets**
Résultat (lu dans la session du serveur) : `/opt/rd` et `/root/rd` de `63a34b6` à `6942a67` ; JARVIS relancé à 10 h 41, sert la 0.185.0, aucune exception ; avant : 5 cartes de côté, `cotePrep` avec 5 entrées, `sujets.json` absent, 7 consignes « a-jour » ; `jarvis-openbot-consignes appliquer` a écrit celles de l'Assistant, Recherche, Voyage, Sorties et Achats (Atelier et Conseiller déjà à jour), OpenBot pas relancé ; après : `cotePrep` disparu, `sujets.json` créé (jarvis, 600, 5 cartes, inventaire « jamais », 0 sujet) ; `GET /api/sujets` sans session : 401 ; dix minutes après : aucune erreur au journal, 0 sujet, 0 revue (aucun mail trié entre-temps). Écart : « Ses sujets » n'a pas pu être cherché dans la consigne posée chez OpenBot (pas de fichier lisible trouvé) ; la preuve est l'état « a-jour », qui compare le texte posé au fichier du kit. Inventaire non lancé.
(`docs/sujets.md` ; `docs/jarvis-os.md`, 0.185.0.)
- Lectures d'avant : commits de `/opt/rd` et `/root/rd`, version servie ; dans `state.json`, des nombres seulement (cartes mises de côté, présence et taille de `cotePrep`) ; présence de `sujets.json` (attendu : absent) ; `jarvis-openbot-consignes etat`.
- Étape 0 : `/opt/rd` à main et redémarrage de JARVIS (hors de 12 h 15 à 13 h 20 et de 17 h 15 à 18 h 20 ; aucune mission ni routine en cours), puis `/root/rd` à main.
- Modification (une question) : `sudo jarvis-openbot-consignes appliquer` (pose tout de suite les consignes de l'Assistant et des bots Voyage, Sorties, Achats, Recherche, sans attendre la minuterie horaire ; OpenBot n'est pas relancé).
- Contrôles : version servie 0.185.0, journal sans exception ; dès le démarrage, `cotePrep` absent de `state.json` et, s'il avait des entrées, `sujets.json` créé (à `jarvis`, 600, autant de cartes, inventaire « jamais », zéro sujet) ; `GET /api/sujets` sans session : 401 ; la consigne de l'Assistant porte « Ses sujets » ; aucune ligne « sujets : » en erreur au journal dix minutes après ; nombre de sujets et de revues (zéro attendu, sauf mail entré entre-temps : nombres seulement).
- L'inventaire des 3 mois n'est PAS lancé par la demande : il se lance de l'écran Sujets, par le propriétaire.
- Retour arrière : `Environment=JARVIS_SUJETS=0` dans `jarvis.service.d/` et redémarrage (la fiche, les relances et les cartes reprennent le chemin d'avant, sans préparation des cartes) ; ou `/opt/rd` et `/root/rd` au commit noté, redémarrage, `jarvis-openbot-consignes appliquer` (`sujets.json` est ignoré par la version d'avant).
- Compte rendu : à lire par `list_events` (`kinds: ["assistant", "result"]`) et à noter ici et dans `docs/jarvis-os.md` (0.185.0).

**FAIT (8/12/2026, vers 10 h 14, Paris, « Serveur JARVIS 5 », lu dans sa session ; après les PR #479 et #481) : demande groupée nᵒ 15, JARVIS 0.184.0 (courrier « tout »), plafond d'OpenBot à 2500M, lecture SSH**
- Étape 0 : `/opt/rd` et `/root/rd` à main, redémarrage de JARVIS (hors de 12 h 15 à 13 h 20 et de 17 h 15 à 18 h 20 ; aucune mission ni routine en cours), version servie 0.184.0.
- Modification 1 (courrier, par le redémarrage) : contrôles dans `state.json` (nombres seulement) : `courrier.toutQ` = la nouvelle requête, `courrier.toutDepuis` = l'heure du redémarrage, `courrier.erreur` vide. Retour : `JARVIS_COURRIER_TOUT=0` dans `jarvis.service.d/`, ou `/opt/rd` au commit d'avant et redémarrage.
- Modification 2 : `sudo bash jarvis-os/openbot/install.sh reglages` depuis `/root/rd` (sans redémarrer OpenBot). Lectures d'avant : mémoire du serveur (totale, disponible), `MemoryCurrent`/`MemoryPeak` d'openbot, `memory.events`. Contrôles : `MemoryMax` 2500M (fichier et en cours), OpenBot pas relancé. Retour : `install.sh reglages-retirer` (2000M).
- Lecture SSH (Veille IA, point `82643c0704d3`, déclaration commune Anthropic et OpenAI du 5/12/2026 ; la phrase de la veille sur un type de clé ECDSA P-384 par défaut n'est pas confirmée par les notes d'OpenSSH lues le 8/12) : `ssh -V`, `sshd -T | grep -E '^(kexalgorithms|hostkeyalgorithms)'`, `ssh -vv -o BatchMode=yes localhost true 2>&1 | grep 'kex: algorithm'`. Rien à changer, aucune clé régénérée.
- Compte rendu : à lire par `list_events` et à noter ici.

**FAIT (8/12/2026, 9 h 46, Paris, « Serveur JARVIS 5 », main au commit `4f1003a`, PR #476) : demande groupée nᵒ 14, OpenBot 0.85.0 → 0.86.1**
Résultat : `/root/rd` et `/opt/rd` à `4f1003a` (`/root/rd` était détaché : mis à jour par `fetch` et `checkout` ; JARVIS pas redémarré, rien de l'app ni du serveur). Avant : 0.85.0, plafond 2000M, droits conformes, garde 3 routines ; mémoire 1405 Mio, **pointe 1986 Mio**. `install.sh installer` : SHA-512 conforme, « Installed OpenBot 0.86.1 », sortie 0. Contrôles : service actif depuis 9 h 46, plafond 2000M, droits inchangés, `garde.sh passer` sans changement, webhooks posés (640 root:jarvis), `managed-settings.json` valide, journal sans erreur nouvelle (code 143 = arrêt de l'ancien processus ; « provider did not start » déjà là avant). **Mémoire 5 minutes après : 1295 Mio, pointe 2000 Mio, `memory.events max` = 804** (freiné au plafond, aucun arrêt forcé) : écart à décider (relever le plafond ou limiter les passages simultanés).
- Étape 0 : `git -C /root/rd pull --ff-only` (et `/opt/rd` + redémarrage de JARVIS seulement s'il est en retard sur main ; hors de 12 h 15 à 13 h 20 et de 17 h 15 à 18 h 20 ; aucun passage d'OpenBot en cours).
- Lecture d'avant : `bash jarvis-os/openbot/install.sh etat` (version, plafond, droits) et `garde.sh etat`.
- Modification (une question) : `sudo bash jarvis-os/openbot/install.sh installer` depuis `/root/rd` (télécharge, vérifie SHA-512 et les 4 scripts root relus, relance OpenBot, garde ses données).
- Contrôles : « Installed OpenBot 0.86.1 », service actif, plafond 2000M, droits d'openbot inchangés, `garde.sh passer` (3 routines, rien de changé), webhooks posés, `managed-settings.json` présent, journal d'OpenBot sans erreur cinq minutes après, mémoire d'OpenBot (pointe) par rapport au plafond.
- Retour arrière : dans `/root/rd`, `OB_VERSION`/`OB_SHA512` de la 0.85.0 (notés dans le kit) puis `install.sh installer`.

**ENVOYÉE (Claude, 8/12/2026, 9 h 12, à « Serveur JARVIS 5 », session neuve ; main au commit `1c307cb`, PR #474) : demande groupée nᵒ 13, JARVIS 0.183.0, relevé d'usage d'OpenBot, lectures du courrier**

**FAITE (compte rendu de « Serveur JARVIS 5 », 8/12/2026, 9 h 26) : demande groupée nᵒ 13.** Étape 0 : `891617c` → `1c307cb`, 0.183.0 servie, redémarrage à 9 h 19 sans mission ni routine en cours ; écart : `/root/rd` n'était sur aucune branche (`pull` refusé), remis par `fetch` puis `checkout`. Garde d'OpenBot : dossier et fichier d'usage aux bons droits, lisibles par jarvis, minuterie active, 3 routines, aucune table absente. Usage relevé (jetons par jour, Assistant en Opus) : 4,46 M le 4/12 (27 appels), 0,90 M le 5/12, 2,20 M le 6/12, 6,69 M le 7/12 (19 appels, plus gros appel 1,12 M), 1,33 M le 8/12 au matin (3 appels) ; les bots en Haiku restent sous 0,76 M par jour. Courrier : actif, sans erreur, interrupteurs par défaut, 7 lignes surveillées, une seule entrée dans la file (du 26/11) ; cause : la recherche « tout » (`in:inbox category:primary`) ne ramène aucun fil dans sa boîte, sur 2 comme sur 10 jours, alors que `in:inbox` sans ce critère en ramène 42 sur 2 jours (réserve de la session : compte Google du connecteur non vérifié). Corrigé dans le dépôt en 0.184.0 (pas encore sur le serveur).

**(texte de la demande) ENVOYÉE (Claude, 8/12/2026, 9 h 12, à « Serveur JARVIS 5 », session neuve ; main au commit `1c307cb`, PR #474) : demande groupée nᵒ 13, JARVIS 0.183.0, relevé d'usage d'OpenBot, lectures du courrier**
- Étape 0 : `sudo -u jarvis git -C /opt/rd pull --ff-only && systemctl restart jarvis`, `git -C /root/rd pull --ff-only`, version servie 0.183.0 (pas entre 12 h 15 et 13 h 20 ; aucune mission ni routine en cours).
- Étape 1 : `sudo bash jarvis-os/openbot/garde.sh installer` depuis `/root/rd` ; contrôles : dossier et fichier du relevé (root:jarvis 750 et 640), lisible par jarvis, minuterie active, passage du service sous l'unité durcie (`Result=success`), `garde.sh usage` (le tableau), `garde.sh etat` (3 routines, rien de changé).
- Étape 2, lectures seules : état du courrier (dates, erreur, nombres, jamais un objet ni un expéditeur), Google relié, nombre de jetons `courrier` et `executant`, interrupteurs de l'unité, lignes du journal, nombre de lignes de l'onglet Expéditeurs par niveau, un tour du guetteur après la mise à jour ; conclusion attendue : le courrier tourne-t-il, depuis quand ne met-il plus rien en file, cause probable.
- Retour arrière : `git reset --hard` au commit noté puis redémarrage ; sans revenir en arrière, `JARVIS_OPENBOT_SAUTS=0` et `JARVIS_COURRIER_GUETTEUR=0` ; garde : réinstallé depuis `891617c`.
- Compte rendu : à lire par `list_events` et à noter ici.

**FAIT (8/12/2026, 8 h 05, « Serveur JARVIS 4 ») : demande groupée nᵒ 12, MESURE en lecture seule**
Résultat (lu dans la session du serveur ; rien écrit hors de `/tmp/mesure`, effacé ; base d'OpenBot en lecture seule) :
- Repères : `/opt/rd` et `/root/rd` à `891617c`, 0.181.0 servie. Demande nᵒ 11 : faite le 7/12 à 23 h 42.
- Routines d'OpenBot, du 4 au 8/12 : 23 passages gardés, 0 échec, 0 sans compte rendu ; raisons : `horaire` 16, `canal` 6,
  `jarvis` 1, **aucun `courrier` ni `courrier-lot`** ; Réveil de l'horaire : 4 à 9 h 15, 4 à 13 h 15, 4 à 18 h 15, durée médiane
  0,2 à 0,3 minute (ils ne trouvent rien à faire) ; Veille 0,6 à 0,9 minute.
- File du courrier : **une seule entrée, du 26/11** ; aucun « rien à faire ». À éclaircir (demande suivante) : le courrier
  tourne-t-il (`depuis`, `lu`, `toutDepuis`, `erreur`, nombre de lignes surveillées, jeton `courrier` actif) ?
- Consommation de JARVIS lui-même (`conso`) : un à deux appels par jour (radar, jeux, commandes, préparation, mission), de
  l'ordre de 20 000 à 200 000 jetons par jour, cache compris : négligeable.
- **OpenBot 0.85.0, Assistant (Opus 5.5, effort moyen)** : jetons lus en cache par appel, médiane par jour : 33 000 (3/12),
  49 000 (4/12), 182 000 (5/12), 241 000 (6/12), 278 000 (7/12), **428 000 (8/12)** ; maximum d'un appel : 1 032 000 (7/12) ;
  le 7/12 : 16 tours, 5,65 millions de jetons lus en cache et 1,0 million écrits ; le 8/12 avant 8 h : 2 tours, 857 000 lus et
  131 000 écrits. La conversation de l'Assistant grossit chaque jour et chaque passage de routine la relit. Aucune réponse
  exactement `[SILENT]` dans la base.
- Nod (pont OCP) : 18 à 154 appels par jour, au plus 297 000 jetons écrits en cache par jour ; passages et jetons par routine non
  mesurables (l'API de Nod rend 404 sur l'historique, le pont journalise des appels).
- Forfait : aucun pourcentage sur le disque ; `hermes-garde-forfait` ne mesure rien tant qu'Hermes est arrêté (0,2 s, aucun
  réseau) ; dernier relevé « forfait » de la santé de JARVIS : 30/11.
- La session du serveur elle-même relit 358 000 jetons à chaque étape (4,9 millions lus pour cette seule mesure) : à remplacer.
- **Ce que ça change** : le premier poste est le contexte de l'Assistant d'OpenBot. OpenBot 0.86.0 (7/12 ; notes de version
  lues le 8/12) compacte une conversation Claude à 200 000 jetons par défaut (400 000 avant), et à 100 000 avant l'expiration du
  cache d'une conversation inactive : la mise à jour 0.85.0 → 0.86.1 est le premier gain. Le « tri léger avant réveil » n'a
  aucune base : aucun réveil n'est encore venu du courrier.
(aucune modification, aucun redémarrage, des nombres seulement). Sur 7 jours : passages des routines d'OpenBot par jour et par
raison (`openbotRoutines` de `state.json`), file du courrier (entrées par jour, part « rien à faire », délai de traitement),
consommation de JARVIS par type (`conso`), réveils du guetteur et erreurs au journal, tours et jetons de l'Assistant d'OpenBot
(sa base ouverte en lecture seule, sans contenu de message ; part de `[SILENT]`), passages de Nod, dernier relevé du forfait
déjà sur le disque, minuteries. Sert à chiffrer avant de construire le tri léger avant réveil et l'écran de consommation.

**FAIT (7/12/2026, 23 h 42, « Serveur JARVIS 4 », main au commit `0ce26da`, PR #471 ; 0.181.0 servie, routine « Veille IA » reposée : dit par la session du serveur le 8/12) : demande groupée nᵒ 11, JARVIS 0.181.0, la « sortie majeure » de la Veille IA**
(`docs/jarvis-os.md`, 0.181.0 ; `docs/nod.md`). Lectures d'avant : commits de `/opt/rd` et `/root/rd`, version servie ;
`nod/routines.sh --liste`. Étape 0 : `/opt/rd` à main et redémarrage de JARVIS (hors de l'heure qui précède une routine), puis
`/root/rd` à main. Modification (une question) : `nod/routines.sh` (repose la routine « Veille IA » avec la nouvelle consigne ;
les autres routines inchangées). Contrôles : version servie 0.181.0, journal sans exception ; la routine « Veille IA » de Nod
porte « Sortie majeure » et `"genre": "sortie"` ; les autres routines identiques ; `veille-ia.json` pas réécrit. Pas de
lancement de la veille (le prochain passage automatique suffit). Retour arrière : `/opt/rd` et `/root/rd` au commit noté et
redémarrage (la marque `majeure` est ignorée par la version d'avant) ; `nod/routines.sh` depuis le kit d'avant.

**FAIT (7/12/2026, 20 h 58 ; envoyée vers 21 h à « Serveur JARVIS 4 », après la fusion, PR #466) : demande groupée nᵒ 10, JARVIS 0.180.0 (envoyée sous le nom « nᵒ 9 » : une autre session a envoyé au même moment sa nᵒ 9, la 0.179.0, ci-dessous ; les deux ne font que l'étape 0)**
Résultat (lu dans la session du serveur) : faite avec la nᵒ 9 en un seul redémarrage ; `/opt/rd` et `/root/rd` à `6baa97a` ; 0.180.0 servie depuis 20 h 58, aucune exception au démarrage ; `GET /api/raccourci/colis` sans clé : 401. Le relevé du journal à dix minutes est dans le compte rendu de la nᵒ 9.
(`docs/jarvis-os.md`, 0.179.0 et 0.180.0). Étape 0 seule : `/opt/rd` à main et redémarrage de JARVIS (pas de redémarrage si la
0.180.0 est déjà servie), puis `/root/rd` à main. Contrôles : version servie 0.180.0, journal sans exception ;
`GET /api/raccourci/colis` sans clé rend 401 ; aucune ligne « préparation : » en erreur (0.179.0). Retour arrière : `reset --hard`
au commit d'avant puis redémarrage. Compte rendu à lire par `list_events` (`kinds: ["assistant", "result"]`), puis à noter ici
et dans `docs/jarvis-os.md`.
**FAIT (7/12/2026, 20 h 58, avec la nᵒ 10 ; envoyée vers 20 h 10 à « Serveur JARVIS 4 », main au commit `78eafb4`, PR #465) : demande groupée nᵒ 9, JARVIS 0.179.0**
Résultat : `/opt/rd` et `/root/rd` de `725c4db` à `6baa97a` ; JARVIS relancé à 20 h 58, sert la 0.180.0 (elle contient la 0.179.0), aucune exception ; une minute après : `cotePrep` créée, amorce posée, 4 entrées dans `fois` (les 4 cartes de côté), file vide ; dix minutes après : aucune ligne « préparation : », aucune exception. Écart à éclaircir : la session du serveur a compté 0 mission « a_approuver » dans `state.json` avant comme après, alors que `jarvis_missions` en listait 4 à 21 h (son comptage n'a pas été relu).
(`docs/jarvis-os.md`, 0.179.0). Lectures d'avant : commits de `/opt/rd` et `/root/rd`, version servie ; dans `state.json`, des
nombres seulement (cartes mises de côté, missions « a_approuver », présence de `cotePrep`). Étape 0, la seule action : `/opt/rd`
à main et redémarrage de JARVIS, puis `/root/rd` à main. Contrôles : version servie 0.179.0, journal sans exception ; une minute
après, `cotePrep` existe, amorce posée, autant d'entrées dans `fois` que de cartes de côté, file vide ; même nombre de missions
« a_approuver » ; dix minutes après, aucune ligne « préparation : » au journal. Retour arrière : `/opt/rd` et `/root/rd` au
commit noté, redémarrage (`cotePrep` est ignorée par la version d'avant). Compte rendu à lire par `list_events`
(`kinds: ["result"]`), puis à noter ici et dans `docs/jarvis-os.md` (0.179.0).

**FAIT (7/12/2026, 18 h 35, avec la nᵒ 7 ; envoyée vers 18 h 30 à « Serveur JARVIS 4 », après la fusion, PR #463) : demande groupée nᵒ 8, JARVIS 0.178.0, la Veille IA**
Résultat : 0.178.0 servie depuis 18 h 35, sans exception ; routine « Veille IA » reposée (code 0, pas lancée), elle porte « D'abord » et `digest_deja_dit` ; 15 lignes dans `outils.conf` ; `veille-ia.json` pas réécrit ; le nombre de points gardés après le tri n'a pas pu être lu (la route demande un appareil relié).
(`docs/jarvis-os.md`, 0.178.0 ; `docs/nod.md`). Elle s'accorde avec la nᵒ 7 (envoyée vers 17 h 30, elle attend 18 h 30) : si la nᵒ 7
n'est pas encore passée, les deux se font ensemble (une seule mise à jour, un seul redémarrage : main contient les deux versions,
JARVIS servira la 0.178.0) et `nod/routines.sh` passe après `nod/install.sh` ; si elle est passée, l'étape 0 suffit avant.
Lectures d'avant : commits de `/opt/rd` et `/root/rd`, version servie ; `nod/routines.sh --liste` ; dans `veille-ia.json` :
nombre de passages, date du dernier, nombre de points par passage (aucun titre) ; temps de réponse de la lecture de la veille.
Étape 0 : `/opt/rd` à main et redémarrage de JARVIS, puis `/root/rd` à main. Modification (une question) : `nod/routines.sh`
(repose la routine « Veille IA » avec la nouvelle consigne ; les autres routines inchangées). Contrôles : version servie 0.178.0,
journal sans exception ; la liste d'outils lue (nombre d'outils, attendu 15) ; dans l'état de la veille, le nombre de points
gardés et laissés de côté par passage après le tri à la lecture (nombres seulement) ; la routine « Veille IA » de Nod porte
« D'abord : appelle `digest_deja_dit` » ; les autres routines identiques. Pas de lancement de la veille (le prochain passage
automatique suffit). Retour arrière : `/opt/rd` au commit noté et redémarrage (les décisions gardées dans `veille-ia.json` sont
ignorées par l'ancienne version) ; `nod/routines.sh` depuis le kit d'avant.

**FAIT (7/12/2026, 18 h 35 à 19 h 11 ; envoyée vers 17 h 30 à « Serveur JARVIS 4 », main au commit `a4788f6`) : demande groupée nᵒ 7, JARVIS 0.177.0 et Nod 0.10.9**
Résultat : `/opt/rd` et `/root/rd` de `ddcd138` à `725c4db` ; JARVIS relancé à 18 h 35, sert la 0.178.0 (elle contient la 0.177.0), sans exception ; « suite écrite » pour Hermes (copie `/root/versions.avant-0177.json`) ; consigne de l'Assistant écrite, les 7 « a-jour » ; Nod `3f8fcd7` (0.10.9), fin à 18 h 40, mêmes 4 routines, jeton accepté à 18 h 40 ; 20 minutes après : 1 proposition au lieu de 3, avec son dossier ; 35 minutes après : Hermes, dernière version 0.23.6 (plus l'étiquette datée), suite « en_cours », sans alerte ; Nod à jour. La demande de Nod reste écrite dans `versions.json` mais n'est plus rendue (`demandeVive` l'écarte une fois la version installée : `jarvis_versions` ne liste plus qu'Hermes, vérifié à 19 h 30). Écarts sans suite : le kit de Nod affiche les étapes d'une première installation après une mise à jour ; pas de contrôle de la liaison sans jeton dans le kit.
(`docs/jarvis-os.md`, 0.177.0 ; `docs/nod.md`, « Mise à jour 0.10.9 »). Lectures d'avant : commits de `/opt/rd` et `/root/rd`,
version servie ; `nod/install.sh --etat`, `nod/routines.sh --liste` ; `initiatives.json` (nombre de propositions, genre, dossier oui
ou non, aucun titre) ; `versions.json` (demandes, dernière version vue pour Hermes) ; les cartes mises de côté de `state.json`.
Étape 0 : `/opt/rd` à main, JARVIS arrêté puis relancé (pas un simple redémarrage : la suite de la demande d'Hermes s'écrit
entre les deux). Modifications (une question) : C, la suite « en_cours » de la demande d'Hermes dans `versions.json`, JARVIS
arrêté, copie gardée (sans elle, la 0.177.0 notifie au premier tour que personne ne l'a prise) ; A, `openbot/consignes.sh
appliquer` ; B, `nod/install.sh` (0.10.6 → 0.10.9). Contrôles : version servie 0.177.0, journal sans exception ; consignes
« a-jour », la phrase « Ce qui est réglé avec toi se dit à JARVIS » dans la consigne gardée par OpenBot ; Nod en 0.10.9, mêmes
routines, liaison acceptée ; 20 minutes après, `initiatives.json` relu (moins de cartes, des dossiers) ; 35 minutes après,
`versions.json` (plus de demande pour Nod ; pour Hermes une dernière version en 0.x et la suite). Retour arrière : `/opt/rd` au
commit noté et redémarrage, copie de `versions.json`, consigne d'avant ; Nod : `versions.conf` d'avant puis `nod/install.sh`.
Après son compte rendu : ouvrir une session neuve pour la tâche quotidienne (elle voit `jarvis_versions_suite`) et y rattacher
la tâche planifiée.

**FAIT (5/12/2026, 21 h 14 ; envoyée le soir à « Serveur JARVIS 4 ») : OpenBot 0.83.0 → 0.85.0** (résultat : `docs/openbot.md`, fin) (`docs/openbot.md`, fin). Lectures : `/root/rd` à
main ; `free -m` ; `openbot/install.sh etat` ; `garde.sh etat` ; `webhook.sh etat`. Modification (une question) : `openbot/install.sh
installer`. Contrôles : `etat` (0.85.0, actif, 2000M), bornes, `garde.sh passer` (3 routines, rien de changé), `webhook.sh etat`,
`/etc/claude-code/managed-settings.json` présent, journal d'OpenBot depuis la relance sans erreur de réglages. Retour arrière : kit au
commit `9307452`, puis `install.sh installer`.

**FAIT (4/12/2026, 20 h 16 ; compte rendu : `docs/openbot.md`, fin) : garde des routines d'OpenBot et verrou de lecture (phase 2)**
(`docs/openbot.md`, « Lectures du serveur (verrou, phase 1) »). Lectures : `/root/rd` à main ; `openbot/install.sh etat`.
Modifications (une question) : `openbot/garde.sh installer` (puis `etat`) ; création de `/etc/claude-code/managed-settings.json`
(n'existait pas). Contrôles : minuterie `openbot-garde.timer` active, référence posée sans avis ; JSON valide ; OpenBot non
redémarré. Essai par lui dans l'app (un bot demande `head -c 15` de la base : refus attendu). Retour arrière : `garde.sh retirer` ;
effacer `/etc/claude-code/managed-settings.json`.


**FAIT (4/12/2026, 19 h 24 ; compte rendu : `docs/openbot.md`, fin) : verrou du jeton d'OpenBot, phase 1 en lecture seule** (`docs/openbot.md`,
« Les bots spécialisés »). Lectures : `/root/rd` à main ; chemin et droits d'`openbot.db` ; la CLI Claude lancée par les agents
d'OpenBot (chemin, version) ; `/etc/claude-code/` (clés de premier niveau de `managed-settings.json` s'il existe) ; `~openbot/.claude/settings.json`
(clés) ; `openbot/install.sh etat`. Aucune modification. La phase 2 (verrou de lecture, essai par un bot, retour arrière) viendra en une demande.

**FAIT (4/12/2026, 18 h 31 ; `docs/mausbot.md`, fin) : MausBot retiré**
(test décisif raté : `docs/mausbot.md`, Journal). Lectures : `/root/rd` à main (kit avec l'effacement vérifié, #423) ; `free -m` ;
`mausbot/install.sh etat`. Modification (une question) : `mausbot/install.sh retirer --oui --compte`. Contrôles : `id mausbot` échoue,
`/home/mausbot` absent, plus de service `mausbot` ni `mausbot-boucle`, plus de table nft `mausbot_jarvis`, règle ufw du port 8799
retirée, rien n'écoute sur 8799 ni 8800, `/opt/mausbot-node` absent ; OpenBot toujours actif (`openbot/install.sh etat`) ; `free -m`.
Paquets bubblewrap et socat gardés (bubblewrap sert à OpenBot). Retour arrière : réinstallation par le kit, seulement avec lui.

**FAIT (4/12/2026, 16 h 30 ; compte rendu : `docs/orca.md`, fin, et `docs/openbot.md`, fin) : Orca retiré, OpenBot relevé à 2000M, mises à jour d'Ubuntu à
3 h 30** (verdict du 4/12 : `docs/orca.md`, `docs/openbot.md`). Lectures : `/root/rd` à main ; mémoire disponible et échange ;
`orca/install.sh etat` ; `openbot/install.sh etat` ; `systemctl list-timers apt-daily-upgrade.timer`. Modification (une question) :
`orca/install.sh retirer --oui --compte`, puis `openbot/install.sh reglages`. Contrôles : plus de service `orca-serve` ni
d'utilisateur `orca`, plus de table nft `orca`, port de l'app fermé ; `memory.max` d'openbot = 2097152000 (sans redémarrage :
`ActiveEnterTimestamp` inchangé) ; prochaine mise à jour d'Ubuntu vers 3 h 30 (heure de Paris) ; mémoire disponible après. Retour
arrière : `openbot/install.sh reglages-retirer` ; Orca : `orca/install.sh installer` puis sa liaison (non fait sans lui). Rien sur
MausBot, JARVIS, Nod ni Hindsight.

**FAIT (4/12/2026, 8 h 42 ; compte rendu : `docs/openbot.md`, fin) : OpenBot, lectures et ménage** (rien à effacer). Lectures : `/root/rd` à main ;
`openbot` (état, version, qui l'a relancé à 7 h 37, l'erreur « OpenBot database is not initialized », minuteries de mise à jour) ;
`openbot/install.sh etat` ; taille de `/var/tmp/openbot-kit.*`. Modification (une question) : effacer `/var/tmp/openbot-kit.*`
(restes de l'installation du 3/12). Rien sur AppArmor (règle remise par l'updater d'OpenBot : gardée), aucun redémarrage.

**CLOSE (revue du 8/12/2026 : Orca arrêté et retiré du serveur le 4/12) — ENVOYÉE (Claude, 4/12/2026, 7 h 40, à « Serveur JARVIS 4 ») : JARVIS 0.160.0, Orca relancé au commit de main (les deux noms
de l'outil d'envoi), MausBot vérifié** (son QCM. Lectures : `/root/rd` à main, `/opt/rd` (`3438f84` attendu),
AppArmor `local/bwrap-userns-restrict` (règle d'OpenBot pour tous, cause probable de `nested-userns-blocked` chez MausBot), essai
bwrap imbriqué sous `mausbot`, journal et environnement du service `mausbot`, passerelle par `box-check.js --exec` avec tout
l'environnement du service. Modification (après la Veille, au plus tard 8 h 15) : copie des réglages d'Orca, `orca/install.sh
installer`, puis `git pull --ff-only` de `/opt/rd` et redémarrage de jarvis. Contrôles : `etat` d'Orca, règle `ask` sur les deux noms,
version 0.160.0, `/mcp` en 401. Retour arrière : `/opt/rd` à `3438f84`, réglages d'Orca remis et kit à `e2965c3`. Rien sur AppArmor ni
sur MausBot.

**CLOSE (revue du 8/12/2026 : Orca retiré le 4/12) — ENVOYÉE (Claude, 4/12/2026, 4 h, à « Serveur JARVIS 4 ») : Orca, accord à chaque envoi** (`docs/orca.md`, Journal, 3 h 30).
`/root/rd` au commit de main, copie de `~orca/.claude/settings.json`, `install.sh installer` (mêmes adresses ; le kit arrête
lui-même son service), contrôle `etat` (« envoi par JARVIS : demandé à chaque mail ») ; retour arrière : la copie remise.

**FAIT (4/12/2026, 2 h 30 ; compte rendu : `docs/orca.md`, Journal) : Orca, connecteurs claude.ai coupés** (`docs/orca.md`, Journal, 2 h).
- Lectures : `/root/rd` au commit de main ; où est `claude` pour `orca` ; `claude mcp list` sous `orca` ; l'entrée `jarvis` de
  `~orca/.claude.json` (adresse, présence de l'en-tête, longueur du jeton : jamais sa valeur) ; dans JARVIS, les jetons fixes (nom et
  profil seulement) et les derniers appels MCP du jeton « Orca » (refus 401 ?).
- Modification (une question à lui) : copie de `~orca/.claude/settings.json`, puis `install.sh installer` avec les adresses de
  `/etc/orca-jarvis/adresse` et `regle-ufw` (relance du service compris).
- Contrôles : `etat` (« connecteurs claude.ai : coupés ») ; `claude mcp list` sous `orca` sans « claude.ai ».
- Retour arrière : la copie des réglages remise, `install.sh installer` d'avant (commit précédent).

**FAIT (4/12/2026, 1 h, Orca 1.4.287 installé et actif ; compte rendu : `docs/orca.md`, « Journal ») : essai d'Orca, second passage** (le premier, 0 h 25, a échoué
sur un défaut du kit, tout retiré : `docs/orca.md`, « Journal »). Même plan, kit corrigé (réglages vides, `--no-remove`, services
locaux coupés par nft). Une question à lui (il avait dit oui pour 1.4.287 ; la règle nft est nouvelle), qui couvre aussi
l'effacement de `/root/nod-essai/orca/o.deb`.

**CLOSE (revue du 8/12/2026 : essai fini, Orca retiré le 4/12) — ENVOYÉE (Claude, 3/12/2026, 00 h 25, à « Serveur JARVIS 3 ») : essai d'Orca** (sa demande ; `docs/orca.md`). Seule, pas groupée :
c'est son chantier du soir, la partie B d'OpenBot est finie (22 h 29) et aucune question n'attend là-bas.
- Lectures : `/root/rd` mis au commit de main (fusion de l'essai) ; `tailscale ip -4` ; l'adresse Tailscale de l'iPhone
  (`/etc/t3code/regle-ufw`, ou la ligne iOS de `tailscale status`) ; `free -m`, `df -h /` ; `ufw status verbose` ; port 6768 libre ;
  `id orca` (absent attendu).
- Modification (une question à lui) : `sudo bash /root/rd/jarvis-os/orca/install.sh installer <Tailscale serveur> <Tailscale iPhone>`.
- Contrôles : `install.sh etat` (écoute sur l'adresse Tailscale seulement, service actif, sans sudo, Claude bridé) ;
  `sudo -u orca -H orca-ide serve service status`.
- Arrêt et retour arrière : écoute sur 0.0.0.0 ou une adresse publique, apt qui veut retirer un paquet, ou toute sortie
  imprévue : `install.sh retirer --oui --compte`.
- Jamais par ce canal : `orca-relier`, sa connexion Claude, le jeton JARVIS (lui, dans Termius).

**FAITE (7/12/2026, 9 h 09, « Serveur JARVIS 4 ») : demande groupée** : OCR prêt, consignes des 7 agents liées et minuterie posée ; aucun écart.
- Prérequis : `/opt/rd` à 7e880a2 ou plus récent (« Mettre à jour » dans JARVIS, par lui) ; `git -C /root/rd pull --ff-only`.
- OCR des papiers : `sudo -iu jarvis bash /opt/rd/jarvis-os/server/install/ocr.sh` (l'élément « OCR » de la demande du 3/12 ci-dessous).
- Consignes d'OpenBot : `bash /root/rd/jarvis-os/openbot/consignes.sh chercher` (lecture), puis `installer`, `etat`, la minuterie et `etat.json` ; retour arrière : `consignes.sh retirer`.
- GG.deals : rien pour la session ; il pose sa clé (`sudo bash /root/rd/jarvis-os/ggdeals/cle.sh poser`) et redémarre JARVIS.
- Réponse : à relire par `list_events` ; résultat à noter ici et dans `docs/en-cours/LISEZ-MOI.md`.

**EN PRÉPARATION (Claude, 3/12/2026 ; à envoyer en UNE fois à « Serveur JARVIS 3 » quand le plan « Nod + outils » est fini) : demande groupée**
- Prérequis : main à jour sur le serveur (« Mettre à jour » dans JARVIS ou `git pull` de `/opt/rd` par le chemin habituel), JARVIS en 0.155.0 (`routines.sh` de Nod garde depuis la 0.155 les horaires choisis dans JARVIS et les pauses : à lancer avec le dépôt à jour).
- **OCR des papiers (0.148.0)** : `sudo -iu jarvis bash /opt/rd/jarvis-os/server/install/ocr.sh` ; attendu en dernière ligne « OCR prêt : {"ok": true, "texte": "QUITTANCE DE LOYER"} » et le fichier `~jarvis/ocr/ok`. Rien à redémarrer (JARVIS voit l'OCR à la lecture suivante). Retour arrière : `rm -rf ~jarvis/ocr`. Lecture : `free -m` avant et après, `du -sh ~jarvis/ocr`.
- **Ménage accepté** : supprimer `parakeet/fine` et `parakeet/fp32` sous le dossier de l'écoute de jarvis (pas `int8`) ; `systemctl reset-failed` de l'unité `run-p587536…` restée en échec. Lecture avant : `du -sh` de chaque dossier.
- **SearXNG (0.149.0)** : `bash /root/rd/jarvis-os/searxng/install.sh installer` (après `git pull` de `/root/rd`) ; attendu « SearXNG répond : N résultats » (N > 0) et « Port 8890 sur 127.0.0.1 seulement » ; lecture : `install.sh etat`, `free -m`. Puis les consignes de Nod : `bash /root/rd/jarvis-os/nod/routines.sh` (comme le 3/12). Retour arrière : `install.sh desinstaller`.
- **Pages surveillées (0.152.0)** : `bash /root/rd/jarvis-os/changedetection/install.sh installer` ; attendu « changedetection.io répond », les pages d'exemple retirées, `/etc/jarvis-changedetection/jarvis.env` (600) et le drop-in `jarvis.service.d/changedetection.conf` ; puis **redémarrer jarvis** (`systemctl restart jarvis`, pour lire la clé) ; contrôle : `install.sh essai`, `GET /api/pages` d'un appareil relié rend `installe: true`. Lecture : `install.sh etat`, `free -m`. Retour arrière : `install.sh desinstaller`, retirer le drop-in, `daemon-reload`, redémarrer jarvis.
- **Colis La Poste (0.153.0)** : rien à faire par la session : il tape lui-même `sudo bash /root/rd/jarvis-os/laposte/cle.sh poser` dans Termius (après `git pull` de `/root/rd`) ; la session redémarre jarvis ensuite, ou une seule fois pour pages surveillées et La Poste. Lecture : `cle.sh etat` (n'affiche jamais la clé).
- **Trafic PRIM (0.150.0, Gemini)** : depuis le 3/12 au soir, **il pose la clé lui-même** par `sudo bash /root/rd/jarvis-os/trafic/cle.sh poser` (clé vérifiée par PRIM, `/home/jarvis/.jarvis/prim.cle` 600 jarvis:jarvis, drop-in `trafic.conf`) : la session ne fait plus que lire `cle.sh etat` et `systemctl show -p Environment jarvis` (chemin seulement), puis le redémarrage commun. Le bloc de Gemini ci-dessous reste la référence des contrôles et du retour arrière (`cle.sh retirer`).
- **Lecture** : `hotesImages` de `commandes.json` (hôtes seulement, sans chemin), pour compléter la liste des domaines d'images vérifiés.
- **Après le redémarrage** : `GET /api/nod/frise` répond (200) par le chemin habituel de la session, et `routines.sh --liste` montre les quatre routines.

**EN PRÉPARATION (Claude, 3/12/2026, autre session : branche `claude/nifty-shannon-6be589`) : installation d'OpenBot** (kit `jarvis-os/openbot/`, `docs/openbot.md`), à ajouter à la demande groupée ci-dessus (même envoi) avec l'essai web (Nod contre Hermes), dans une seule demande, après la fusion et son choix sur l'abonnement Claude.
- Lectures : `install.sh etat` ; mémoire disponible, disque ; version d'Ubuntu (26.04 : la règle AppArmor de bwrap) ; `/root/rd` au commit de la fusion.
- Modification : `sudo bash /root/rd/jarvis-os/openbot/install.sh installer`.
- Contrôles : `install.sh etat` (service actif, `MemoryMax` 1,5 Go, bornes de `openbot`), `openbot status` (déconnecté : normal avant son login).
- Retour arrière : `sudo bash /root/rd/jarvis-os/openbot/install.sh retirer --oui`.
- Lui ensuite (Termius et l'app, jamais par le canal) : `sudo openbot login`, l'app, Claude, statistiques coupées, jeton Courrier, agent « Ask first ».

**CLÉ POSÉE (état lu le 8/12/2026, demande nᵒ 21 : fichier 600 `jarvis`, variable dans l'environnement du service ; dernier contrôle de l'alerte le 4/12, sans erreur) ; le bloc reste la référence des contrôles et du retour arrière.** Demande d'origine (Gemini, 3/12/2026) : mise en place de la clé PRIM IDFM pour l'alerte trafic T13 et RER A (0.150.0).**
- **Prérequis côté propriétaire** (hors conversation, jamais dans un mail ni dans le dépôt) :
  1. Créer ou ouvrir un compte gratuit sur `prim.iledefrance-mobilites.fr` (quota gratuit 1 000 req/jour, largement suffisant pour deux lignes sur les créneaux trajet).
  2. Menu personnel › *Mes jetons d'authentification* › onglet *API* › *Générer un jeton* (vérifier l'accès à l'API *Messages Info Trafic* / `idfm-navitia-line_reports-v2`).
  3. Poser la clé dans `/home/jarvis/.jarvis/prim.cle` (par ex. via Termius), en droits `600`, propriétaire `jarvis:jarvis`.
- **Lectures préalables** :
  - Vérifier que JARVIS est bien en `0.150.0`+ (après « Mettre à jour » dans l'app).
  - Vérifier `/etc/systemd/system/jarvis.service.d/` (`hardening.conf`, `pilotage.conf`, `sources.conf` : ne jamais les écraser).
  - Vérifier la présence, le type (fichier ordinaire, non lien symbolique) et les droits `600` (`jarvis:jarvis`) de `/home/jarvis/.jarvis/prim.cle` — **sans jamais afficher ni journaliser son contenu**.
- **Modification (un seul oui, groupé avec la demande de Claude)** :
  1. Vérifier les droits du fichier de clé posé par le propriétaire : `chown jarvis:jarvis /home/jarvis/.jarvis/prim.cle && chmod 600 /home/jarvis/.jarvis/prim.cle` (dans `/home/jarvis`, déjà accessible en lecture par `hardening.conf`, aucun `ReadWritePaths` à ajouter).
  2. Créer `/etc/systemd/system/jarvis.service.d/trafic.conf` (`root:root`, `644`) contenant :
     ```ini
     [Service]
     Environment=JARVIS_PRIM_CLE_FICHIER=/home/jarvis/.jarvis/prim.cle
     ```
  3. Recharger et redémarrer : `systemctl daemon-reload && systemctl restart jarvis`.
- **Contrôles attendus** :
  - `ls -la /home/jarvis/.jarvis/prim.cle` (`-rw-------`, `jarvis:jarvis`, pas de lien symbolique) ;
  - `systemctl show -p Environment jarvis | grep JARVIS_PRIM_CLE_FICHIER` (chemin seulement, jamais la clé) ;
  - `systemctl is-active jarvis` (`active`) ;
  - `journalctl -u jarvis -n 30` sans erreur trafic ni clé affichée ;
  - depuis l'app JARVIS : ouvrir Espaces › Trafic et cliquer « Vérifier maintenant ».
- **Retour arrière** : `rm -f /etc/systemd/system/jarvis.service.d/trafic.conf && systemctl daemon-reload && systemctl restart jarvis` (et supprimer `/home/jarvis/.jarvis/prim.cle` si souhaité).
- **Note** : ne pas envoyer cette demande seule à la session serveur ; Claude la groupera avec sa demande serveur.

**ENVOYÉE (Claude, 2/12/2026, 23 h 45, à « Serveur JARVIS 3 ») : remise en place de l'essai Antigravity / T3 Code / Tailscale** (sa demande ; détail : `docs/antigravity.md`, « Remise en place »). **FAIT le 3/12 à 0 h 43** (compte rendu : `docs/antigravity.md`, « Remise en place »).

**ENVOYÉE (Claude, 2/12/2026, 12 h 40, à « Serveur JARVIS 2 ») : rangement de fin de l'essai Gemini, puis mises à jour de sécurité et redémarrage** (ses choix du QCM de 12 h 30) : A Gemini retiré (`~/.gemini`, `~/rd-gemini`, agy, caches, `gemini-seance`, `gemini-google`), B T3 Code éteint (`disable --now`, fichiers gardés), C restes de /root (`essai-14.out`, `mesure/`, `t3code.service.ancien`, `sudoers-agents.avant`, les trois `*settings.avant*.json`), D `apt-get clean`, journaux, cache npm d'`agents`, E `ip_forward` à 0 si rien ne le demande, F `apt-get upgrade`, G compte rendu puis redémarrage dans 60 s. **FAIT le 2/12 à 12 h 36, avec son oui** (et trois restes d'Antigravity en plus : `~/.config/antigravity`, `~/.t3/caches/antigravity.json`, `~/.t3/userdata/antigravity-tmp`) : aucun agy ne tournait ; agy était un seul fichier de 280 Mo ; T3 Code `inactive`, port 3773 fermé ; effacés dans /root : `sudoers-agents.avant` et les trois `*settings.avant*.json` (les trois autres n'existaient plus) ; apt 321 Mo → 32 Ko, journaux 1,1 Go → 282 Mo, cache npm (23 Mo) gardé ; `ip_forward` déjà à 0, Tailscale sans route ; 7 paquets (`distro-info`, `python3-distro-info`, `fwupd`, `libfwupd3`, `snapd`, `software-properties-common`, `python3-software-properties`), aucun retenu. Mémoire disponible 1 677 → 2 002 Mo, échange 1,7 → 1,6 Go ; disque 21 → 19 Go sur 38. Redémarrage programmé à 12 h 37 pour le noyau 7.0.0-44. Gardés dans /root, listés sans être effacés : des `.avant*` et `.bak` des kits d'Hermes et du portail ; `/root/jarvis-code.txt` est en 644, mais `/root` est en 700 (personne d'autre n'y entre). **Contrôles d'après le redémarrage : confiés à « Serveur JARVIS 3 »** (la 2 les avait lancés 4 s avant le redémarrage).

**EN RÉSERVE, pas de bascule (son choix du 2/12/2026) : passage de la PWA JARVIS derrière Tailscale HTTPS (à confier à « Serveur JARVIS 2 », après sa mise à jour en `0.132.0` et l'activation de *HTTPS Certificates* dans la console Tailscale).**
- **Prérequis (par lui)** : (1) dans la console admin Tailscale (`DNS → HTTPS Certificates`), activer les certificats HTTPS ; (2) prendre la version `0.132.0` par « Mettre à jour » dans JARVIS.
- **Lectures / sauvegardes préalables** :
  - Vérifier que `tailscale status --json` retourne bien un domaine dans `.CertDomains` (sinon s'arrêter : *HTTPS Certificates* pas encore activé).
  - Relever l'hôte public actuel dans `/etc/caddy/Caddyfile`, l'adresse IP Tailscale du serveur (`tailscale ip -4`), son nom DNS Tailscale (`Self.DNSName` sans le point final), et l'adresse IP Tailscale de son iPhone (déjà présente dans la règle UFW `3773/tcp`).
  - Sauvegarder `/etc/caddy/Caddyfile` dans `/root/Caddyfile.avant-tailscale` et `/etc/default/tailscaled` (s'il existe) dans `/root/tailscaled.avant-tailscale`.
  - Vérifier `jarvis.service.d/` (`hardening.conf`, `pilotage.conf`, `sources.conf` : ne jamais les écraser).
- **Modifications (un seul oui)** :
  1. Autoriser Caddy à demander le certificat Tailscale : ajouter `TS_PERMIT_CERT_UID=caddy` dans `/etc/default/tailscaled` (sans écraser les autres variables), puis `systemctl restart tailscaled`.
  2. Poser `/etc/systemd/system/jarvis.service.d/tailscale.conf` (root 644) contenant `[Service]` et `Environment=JARVIS_APP_URL=https://<hote-tailscale>` (sans toucher `JARVIS_PUBLIC_URL`), puis `systemctl daemon-reload && systemctl restart jarvis`.
  3. Ouvrir `443/tcp` sur `tailscale0` depuis l'iPhone seulement : `ufw allow in on tailscale0 from <ip-iphone-ts> to <ip-serveur-ts> port 443 proto tcp comment 'JARVIS PWA (Tailscale)'`.
  4. Mettre à jour `/etc/caddy/Caddyfile` (valider avant avec `caddy validate --config /etc/caddy/Caddyfile`) :
     - Bloc **privé** `https://<hote-tailscale>` avec `bind <ip-serveur-ts>`, `tls { get_certificate tailscale }`, `encode gzip`, en-têtes de sécurité identiques à l'existant, `reverse_proxy 127.0.0.1:8787 { flush_interval -1 }`.
     - Bloc **public** `<hote-public>` : garder les en-têtes de sécurité, autoriser **uniquement** :
       - `/confidentialite.html` → `reverse_proxy 127.0.0.1:8787` (déclarée à Google) ;
       - `/` exact → petite réponse statique `200` (`text/html`) disant « J.A.R.V.I.S OS — accès privé » avec lien `/confidentialite.html` (pour le branding Google OAuth, aucune app ni API) ;
       - `/courses*` → `reverse_proxy 127.0.0.1:8790 { flush_interval -1 }` (Panier pour un proche sans Tailscale) ;
       - `/invite*`, `/api/invite/tache`, `/api/invite/vocal`, `/api/invite/taches` → `reverse_proxy 127.0.0.1:8787` (page et API d'un proche sans Tailscale) ;
       - `/mcp`, `/.well-known/oauth-*`, `/oauth/*` → `reverse_proxy 127.0.0.1:8787 { flush_interval -1 }` (connecteur JARVIS pour l'app Claude / claude.ai) ;
       - tout le reste (dont `/api/*` privés, PWA, `/maquettes/*`) → `respond 404`.
     - `systemctl reload caddy` (ou `restart caddy`).
- **Contrôles attendus** :
  - `curl -fsS --resolve <hote-tailscale>:443:<ip-serveur-ts> https://<hote-tailscale>/api/health` → `200` avec certificat TLS valide.
  - Sur `<hote-public>` : `/api/status` et `/api/verrou` → `404` ; `/confidentialite.html` → `200` ; `/invite/` → `200` ; `/courses/` → `200` (ou redirection Panier) ; `/.well-known/oauth-protected-resource` → `200`.
  - Services `caddy`, `jarvis`, `panier`, `tailscaled`, `t3code` tous `active` ; `ss -tlnp` montre le site Tailscale lié à `<ip-serveur-ts>:443`.
- **Retour arrière (30 s)** : restaurer `/root/Caddyfile.avant-tailscale` dans `/etc/caddy/Caddyfile`, supprimer `/etc/systemd/system/jarvis.service.d/tailscale.conf`, supprimer la règle UFW `'JARVIS PWA (Tailscale)'`, `systemctl daemon-reload && systemctl restart jarvis && systemctl reload caddy`.
- **De son côté après bascule (une seule fois)** : ajouter `https://<hote-tailscale>/api/google/callback` dans les URI de redirection autorisées de son client OAuth Google Cloud ; ouvrir `https://<hote-tailscale>` dans Safari sur iPhone, ré-appairer avec `sudo -iu jarvis node /opt/rd/jarvis-os/server/server.mjs pair` (ou `verrou --retirer` si verrou déjà actif), ré-enregistrer Face ID, ré-autoriser les notifications push, reposer l'icône sur l'écran d'accueil, et mettre à jour l'URL dans son Raccourci Siri.

**Dernière faite (1/12, 23 h 11) : sudo réduit puis « full-access », FAIT dans le bon ordre** : `/root/rd` en `b1efd19` ; essai à blanc du fichier sudo par `visudo-rs` (sudo-rs : `/usr/bin/sudo` mène à `/usr/lib/cargo/bin/sudo`) et par `visudo` : « parsed OK » ; kit agents (sortie 0) ; `sudo -n -l -U agents` : les 18 lectures seulement ; `sudo -u agents sudo -n true` échoue ; groupes `adm`, `systemd-journal` ; `agents-root` installé, fenêtre fermée ; puis kit T3 Code : « full-access permis » (empreinte 40535d2aab8f), service actif, 200. Reste sur le serveur, à supprimer sur son oui : `/root/sudoers-agents.avant`, `/root/acp-settings.avant-fullaccess.json`, `/root/claude-settings.avant-fullaccess.json`, `/root/acp-settings.avant.json`. Gemini a de son côté relié ses connecteurs à T3 Code (liens vers `~/.gemini`, droits 600 ; son fichier de jetons était en 644, remis en 600), les six répondent.

**Aucune en attente. Le rangement : FAIT (1/12, 18 h 36)**, avec deux corrections à la main de la session du serveur (lanceur de t3 et ancien fichier de service qui citaient `/home/gemini`, linger remis) ; détail : `docs/antigravity.md`, « Organisation ». Reste : `/root/t3code.service.ancien` à supprimer sur son oui. Ce qui précède : le rangement : `gemini` renommé en `agents` (`jarvis-os/agents/install.sh renommer`), page d'Antigravity désinscrite, kit de T3 Code repassé, `/root/essai-meshnet/` supprimé. Avant : la politique de T3 Code qui allume Antigravity et sépare les signatures, **FAITE (18 h 06)** : chargée sans refus (empreinte 2dfd4473a743), construction du fournisseur Antigravity réussie dans le journal ; un `agy` lancé à 14 h 27 tournait encore (159 Mo : la page d'Antigravity).

**Phase B FAITE (17 h 48)** : serveur `serveur-jarvis` 100.84.172.1, iPhone `iphone172` 100.118.70.11 ; aucune règle « ts- » (netfilter coupé), `ip_forward` à 0 ; kit de T3 Code relancé (premier passage arrêté en EACCES sur `/root/serveur` à « Service permanent », second depuis `/tmp` : sortie 0) ; écoute sur 100.84.172.1:3773 seulement ; règle ufw n°14 (3773/tcp sur `tailscale0` depuis l'iPhone ; commentaire encore « T3 Code par Meshnet », corrigé dans le kit depuis) ; 200 par Tailscale, délai dépassé par l'adresse publique ; `tailscale ping` vers l'iPhone : par le relais de Paris (DERP), 51 à 74 ms, pas de chemin direct ; T3 Code 569 Mo ; échange presque plein (1 962 Mo sur 2 047). Kit corrigé ensuite : `t3` part du dossier de `gemini` (banc `t3code` à 38). **Reste à lui** : `sudo -u gemini -H claude auth login`, `t3-relier`, l'app.

**Phase A FAITE (17 h 27), sans erreur** : NordVPN entièrement retiré (rien ne reste : table nft, interface, route, règles de routage ; `ip_forward` à 0 ; l'autoremove a aussi retiré `pollinate`, orphelin, sans conséquence, réinstallable) ; T3 Code arrêté ; Tailscale 1.104.7 installé (Ubuntu 26.04 « resolute » reconnue), « Logged out » ; ufw : `41641/udp` ; tailscaled 35 Mo ; il pose déjà des règles de routage vers une table 52 et deux tables nft `nat` vides avant toute connexion. **EN ATTENTE : lui, `tailscale up`, puis la phase B. Ce qui précède :** **EN ATTENTE (Claude, 1/12/2026, 17 h 22) : passage de Meshnet à Tailscale, phase A** : T3 Code arrêté (sans désinstallation) ; NordVPN retiré (meshnet off, logout, purge, dépôt et clé retirés, `ip_forward` à 0) ; règle ufw « T3 Code par Meshnet » supprimée ; Tailscale installé sans connexion ; `ufw allow 41641/udp`. Puis lui : `sudo tailscale up --hostname=serveur-jarvis --accept-dns=false --netfilter-mode=off`, l'app Tailscale sur l'iPhone ; puis phase B : le kit de T3 Code relancé sur les adresses Tailscale.

**CLOSE (revue du 8/12/2026 : NordVPN entièrement retiré et remplacé par Tailscale, voir « Phase A FAITE » juste au-dessus ; plus rien à envoyer) — texte d'origine : EN ATTENTE (Claude, 1/12/2026) : essai encadré du Meshnet de NordVPN. Phase 1 FAITE et conforme (16 h 16)** : premier essai en échec à 16 h 07 (miroir Ubuntu d'OVH en 503, rien d'installé, dépôt et clé de NordVPN gardés dans apt) ; second essai réussi : **NordVPN 6.1.1** installé avec `--no-install-recommends` (seulement `nordvpn` et `xsltproc` ; ni `nordvpn-gui`, ni `libpam-wtmpdb`, ni `iptables`), VPN déconnecté, analytics coupées, kill switch et autoconnect éteints ; pare-feu (sans compteurs), routes, ports, DNS et PAM identiques à « avant » ; nordvpnd n'écoute sur aucun port (prise locale `/run/nordvpn/nordvpnd.sock`, root:nordvpn 660) ; 56 Mo pour l'unité + 12 Mo (norduserd), +119 Mo de disque ; tous les services actifs, JARVIS répond 200. Réglages d'origine à surveiller en phase 2 : `Firewall: enabled`, `Routing: enabled`. Relevés dans `/root/essai-meshnet/` (dont `avant/nft-s.txt`, sans compteurs, et `retour.sh` corrigé). **Phase 2 FAITE et conforme (16 h 26)** : Meshnet allumé, VPN déconnecté, route par défaut et DNS inchangés ; interface `nordlynx`, adresse Meshnet du serveur 100.90.145.217, iPhone 100.90.57.140 (droits : entrer oui ; routage, réseau local, partage de fichiers non) ; ajouts : route 100.64.0.0/10, deux règles de routage (table 205), une table nft `inet nordvpn` limitée à `nordlynx` (ufw, `hermes_sortie` et `hermes_portail_sortie` inchangés), `nordfileshare` sur 100.90.145.217:49111 (bloqué par NordVPN pour tout pair non autorisé) ; 130 Mo de mémoire pour les trois processus. **Hors plan** : NordVPN a mis `net.ipv4.ip_forward` à 1 (ufw passe alors à « deny (routed) », rien n'est transmis) ; ufw refuse aussi l'entrée par Meshnet tant qu'une règle ne l'ouvre pas. **Installation de T3 Code : FAITE et conforme (1/12, 16 h 32)** : `ip_forward` remis à 0 et tenu ; `/root/rd` en `7c445b7` ; kit d'Antigravity repassé (`gemini-service` posé) ; T3 Code 0.1.13, politique posée **avec** les chemins épinglés (`/usr/bin/claude`, `/home/gemini/.local/bin/agy`) et chargée par le serveur (`t3 policy show`) ; écoute sur `100.90.145.217:3773` seulement ; règle ufw n°13 (`3773/tcp on nordlynx` depuis 100.90.57.140) ; 200 par Meshnet depuis le serveur, délai dépassé par l'adresse publique ; tous les services actifs. **Mémoire** : T3 Code environ 576 Mo (son serveur node 464 Mo) ; `agy` du service permanent 158 Mo ; disponible 2 598 Mo avant, 2 218 après ; **échange plein (2 047 Mo sur 2 047 ; déjà 1 980 avant)** ; T3 Code sans protection contre l'arrêt faute de mémoire (score 100). Claude n'est pas connecté sous `gemini`. **Reste à lui** : `sudo -u gemini -H claude auth login`, l'app T3 Code, `t3-relier`.

**Aucune en attente.** Dernière (Claude, 1/12/2026, 13 h 22) : **l'installation d'Antigravity : FAITE**, sans erreur (kit `jarvis-os/agents/`, `/root/rd` en `12414d6`). `etat` : utilisateur `gemini`, sudo posé (440), linger, **agy 1.5.21**, réglages en 600 (`agentMode=«»`, `request-review`), connecteur `jarvis` posé (adresse trouvée seule), dépôt `~/rd` en `12414d6`, séance fermée. Mémoire disponible : 1 693 Mo avant, 1 831 après ; échange 1 023 puis 1 159 Mo ; `gemini` au repos : 16 Mo (son gestionnaire de services). Aucun paquet installé (tous déjà là). Tous les services sont restés actifs. Ni `agy`, ni `gemini-seance`, ni `gemini-google` n'ont été lancés. La clé publique de `gemini` est dans le compte rendu de la session ; **l'ajouter en clé de déploiement est resté à lui** (l'API des clés est refusée à la session de développement).

**Avant celle-ci :** dernière (1/12/2026, 9 h 39) : vérification de la migration de la 0.128.0, effacement des anciens fichiers, coupure des services inutiles : FAITE (`docs/memoire.md`, « Sur son serveur, après sa mise à jour »). À savoir pour la prochaine : la page de santé de JARVIS répond 401 sans appareil relié (la session du serveur ne peut pas lire les lignes « Mémoire (Hindsight) » et « Copie chiffrée de la mémoire » : les lire dans le journal ou `state.json`) ; fwupd et `multipathd.socket` sont « static » (arrêtés, pas désactivables), `fwupd-refresh.timer` est désactivé.

**Faites avant (1/12/2026, 1 h 38) : l'inventaire de la mémoire (lecture seule) et l'étape « ia » de la mémoire : FAITES.**
- *Étape « ia »* (après son « connexion faite » : `claude auth login` sous `memoire`, par lui) : `/root/rd` en `92a17c3` ; `install.sh ia` en 46 s, sortie 0, « IA active : extraction par Claude (claude-sonnet-5-5, effort medium) » ; contrôle conforme (0,625 contre 0,00005) ; aucune erreur d'appel à l'IA ; une extraction prend 5 à 13 s ; cinq minutes après : 1 506 Mo disponibles, échange 671 Mo, pression nulle, aucun processus Claude au repos. JARVIS y est en **0.125.0** ; `memoire-sync.json` : 47 notes, **versées avant l'IA** (donc sans extraction de faits). Les deux journaux `/root/memoire-*.log` sont supprimés. **À lire par lui** : au démarrage, Hindsight écrit que ce fournisseur « lance des appels automatiques sur l'abonnement Claude, ce qui peut entrer en conflit avec les conditions d'Anthropic », et recommande une clé d'API pour un serveur. Retour arrière : `install.sh sans-ia`.
- *Inventaire* (3 814 Mo ; 1 581 disponibles ; échange 838 Mo ; pression nulle) : memoire 1 512 Mo (pic 1 701) ; la session d'administration environ 300 Mo en permanence (`claude remote-control` 88, sa session 215) ; passerelle d'Hermes 104 Mo + 283 en échange ; jarvis 90 Mo (l'écoute bien déchargée après son redémarrage) ; panier 64 ; caddy 49 ; aucun navigateur ouvert, aucun processus orphelin ; tmpfs moins de 10 Mo ; `vm.swappiness` 10, zswap éteint. **Récupérable** : quatre services du système sans usage ici (fwupd, ModemManager, udisks2, multipathd : environ 15 Mo, et le pic de 200 Mo de fwupd évité). Les connexions PostgreSQL de Hindsight : **rien à gagner** (mesuré dans le bac à sable le 1/12 : 1 629 Mo par défaut, 1 630 avec `HINDSIGHT_API_DB_POOL_MIN_SIZE=1` et `HINDSIGHT_API_READ_DB_POOL_MIN_SIZE=1`). Rien d'autre ne peut se charger à la demande.

Avant : l'installation de la mémoire (kit `jarvis-os/memoire/`, commit `7f2bb86`), sans IA : FAITE le 1/12/2026 à 0 h 50, contrôle conforme.** Déroulé : refusée à 0 h 08 par le pré-requis (1 604 Mo disponibles pour 2 200 : l'écoute encore chargée) ; après son réglage « À la demande », l'écoute restait chargée (défaut de la 0.124.0 : le délai ne s'armait qu'à l'usage ; corrigé en 0.125.0, `reposChange`), d'où un redémarrage de jarvis accepté par lui (1 772 → 2 764 Mo disponibles) ; `install.sh installer` en 177 s. **Relevés** : `/root/rd` en `7f2bb86` ; service `memoire` actif, 127.0.0.1:8791 seulement, 401 sans clé ; droits conformes (`cle` root:jarvis 640, `env` root:memoire 640, `/var/lib/memoire` 700) ; contrôle réel : bonne note 0,566, hors sujet 0,00005 ; premier démarrage en moins de 40 s ; disque : `/opt/memoire` 1,6 Go, `/var/lib/memoire` 793 Mo. **Réserves** : le service occupe **1 650 à 1 700 Mo**, soit sa limite douce (1 700) ; 5 minutes après : **1 431 Mo disponibles**, échange 384 → 555 Mo, pression mémoire faible mais plus nulle, aucun arrêt faute de mémoire ; si l'écoute (1 Go) se recharge pendant une réponse d'Hermes, il ne reste presque rien. **Hors plan** : l'installation de `python3-venv` a relancé `hermes-portail-filtre` (needrestart), revenu aussitôt (le kit suspend needrestart depuis). **Reste là-bas** : `/root/memoire-install.log` (sans la clé), à supprimer à la prochaine demande ; l'étape « ia » n'est pas lancée ; JARVIS y est encore en 0.124.0 (l'écoute ne se décharge pas seule après un premier usage tant qu'il n'a pas pris la 0.125.0). Fait aussi : `/root/essai-14.out`, `/root/mesure/charge.py` et `/root/mesure` supprimés. Avant, le 30/11 : kit du portail installé (16 h 31), deux relevés en lecture seule (mémoire, rechargement de l'écoute).

Avant : aucune (29/11/2026, 0 h 15).

À garder en tête pour la prochaine demande (session « Serveur JARVIS 2 », `session_01JvDfwzJbpLqSKJPKSk65Mq`) :

- un seul plan, un seul oui : lectures, modification, contrôles, retour arrière, ce qui est attendu en retour ; aucun secret (ni nom de portail, ni adresse, ni hôte, ni nom de personne, ni montant, ni valeur de variable) ;
- root lance les kits depuis `/root/rd` (au commit voulu : `e3742b5` depuis le 30/11), jamais depuis `/opt/rd` ;
- le dossier de l'Hermes du portail est `/home/hermes-portail/hermes/` (pas `.hermes`) ; ses notes de frais : `note-box.conf` et `note-claude.conf` seulement ;
- `routines.sh` recrée les trois routines du web : leur « dernier passage » repart à « jamais passée » ;
- le dossier `jarvis.service.d/` contient `hardening.conf`, `pilotage.conf` et `sources.conf` : ne pas les écraser ;
- plus aucun fichier temporaire à supprimer (fait le 30/11 à minuit).

- 7/12/2026, demande groupée nᵒ 3 (JARVIS 0.173.0, consignes `appliquer`, relevé du courrier) : **FAITE** à 10 h 20, aucun écart, aucune erreur.
- 7/12/2026, demande groupée nᵒ 4 (JARVIS 0.174.0, relais `confier.sh`, essai vers Recherche, clé GG.deals) : **FAITE** à 11 h 25 ; verrou `automation` ajouté par la session du serveur (managed-settings).
- 7/12/2026, demande groupée nᵒ 5 (JARVIS 0.175.0, consignes `appliquer`) : **FAITE** à 15 h 16, aucun écart.
- 7/12/2026, demande groupée nᵒ 6 (JARVIS 0.176.0, consignes `appliquer`, lecture du registre `proactif`) : **FAITE** à 16 h 26 ; registre relu à 16 h 34 (premier relevé à 16 h 27, 2 relances à traiter, aucune erreur) ; `/api/proactif` non appelée (accès d'un appareil relié : lu dans l'état).
