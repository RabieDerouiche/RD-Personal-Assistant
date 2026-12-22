---
name: serveur-jarvis
description: Faire faire quelque chose sur le serveur de JARVIS par la session « Serveur JARVIS » (installer ou passer un kit, lire un état, redémarrer un service, vérifier un agent). Utiliser dès qu'une tâche doit toucher le serveur : déploiement d'un kit (Hermes, OpenBot, MausBot, Orca, Nod, T3 Code), lecture de journaux ou de mémoire, « demande au serveur », « envoie à la session du serveur ».
---

# La session « Serveur JARVIS »

Une session de l'app Claude qui tourne **en root sur le serveur** (Remote Control). Toi, tu es dans le cloud : tu ne touches jamais
le serveur toi-même, tu lui confies la tâche. Le propriétaire y valide chaque commande. L'identifiant de la session en service est
dans `CLAUDE.md` (« Session du serveur ») ; la méthode complète : `docs/jarvis-os-reprise.md` (« Administration du serveur »).

**Si tu tournes déjà sur le serveur** (Claude lancé par T3 Code, compte `agents`) : cette skill ne s'applique pas ; tes règles sont
dans `jarvis-os/agents/claude-serveur.md` (pas de root, pas de `send_message`).

## Préparer la demande

1. Tout ce qui part est déjà dans `main` ou poussé : la session du serveur fait `git -C /root/rd pull` puis lance les kits
   **depuis `/root/rd`, jamais depuis `/opt/rd`**. Le banc du kit est vert avant l'envoi (`node essais/bancs.mjs <banc>`).
2. **Une seule demande par chantier** : lectures, modification, contrôles, retour arrière, ce que tu attends en retour, dans un
   seul message. Il n'a qu'un oui à donner là-bas. N'envoie pas une étape puis la suivante.
3. Rien de lourd dans l'heure avant une de ses routines (Veille 7 h 40, CRA le vendredi à midi, note de télétravail le dernier
   jour du mois).
4. Jamais de secret dans le message (jeton, connexion Claude, code) : ils se saisissent par lui dans Termius. Donne-lui la
   commande exacte à taper, dans le « De ton côté ».
5. Un correctif de sécurité se pousse au moment où sa demande part, pas avant.
6. **La mise à jour de JARVIS, c'est elle (depuis le 7/12/2026)** : quand la demande suit une fusion, son étape 0 est
   `sudo -u jarvis git -C /opt/rd pull --ff-only && systemctl restart jarvis` (exactement ce que fait « Mettre à jour »), puis le
   contrôle de la version servie. Elle n'attend jamais qu'il touche « Mettre à jour ». Garde-fous : pas dans l'heure avant une
   routine ; aucune mission ni routine en cours au moment du redémarrage ; un redémarrage hors du bouton reverrouille l'app (Face ID
   à la prochaine ouverture). Retour arrière : `sudo -u jarvis git -C /opt/rd reset --hard <commit d'avant>` puis le même redémarrage.

## Envoyer et lire

1. `send_message` vers la session. Premier envoi de ta session : refus « appareil de confiance » →
   `confirm_repository_trust` avec l'empreinte donnée par le refus (il accepte une fois). **Jamais depuis une session réveillée
   par une tâche planifiée** (19/12/2026) : la carte verrouille la session sur ses appareils, et tous ses réveils sont ensuite
   refusés (`ACCESS_DENIED`) ; une telle session écrit sa demande dans `docs/demandes-serveur-en-attente.md` et lui dit quoi
   taper dans la session du serveur (`docs/jarvis-os-reprise.md`, « Mises à jour des agents »).
2. N'envoie rien tant qu'un QCM de cette session-là l'attend : un message ferme le QCM.
3. Elle ne peut pas te répondre par `send_message` (refus « appareil de confiance » de son côté, sans remède connu) : lis sa réponse
   par `list_events` (`kinds: ["assistant", "result"]`, `limit: 100`). **Ne lui donne jamais ton identifiant de session**, et finis
   chaque demande par : « rends ton compte rendu comme réponse finale de ton tour, sans `send_message`, et ne demande jamais au
   propriétaire de le recopier » (22/12/2026 : sans cela, elle lui faisait copier ses messages).
4. Note la demande et son compte rendu dans `docs/demandes-serveur-en-attente.md`, puis l'état dans `docs/en-cours/LISEZ-MOI.md`.

## Session trop lourde

Si elle relit des centaines de milliers de jetons à chaque étape : nouvelle session par `create_session` sur l'environnement noté
dans `CLAUDE.md`, consigne courte qui pointe vers les docs, puis mets à jour l'identifiant dans `CLAUDE.md` (et l'ancienne n'est
plus sollicitée). Les tâches planifiées liées à l'ancienne session (`list_triggers`, champ `persistent_session_id`) ne suivent pas
toutes seules : recrée-les sur la nouvelle et retire les anciennes, avec son accord (le 8/12/2026, le rappel de renouvellement de la
connexion Claude de `jarvis` visait encore la toute première session).

## Tenir cette skill

Dans le même commit que tout changement de la méthode (nouvelle session, nouvelle règle de la session du serveur, nouvel accès
d'administration) : cette skill, `CLAUDE.md` et `docs/jarvis-os-reprise.md`. Banc : `node essais/bancs.mjs skills`.
