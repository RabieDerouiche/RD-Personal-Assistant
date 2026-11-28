# Demandes au serveur en attente (28/11/2026, 23 h 30) : le ton d'Hermes, la note Grok Bot

À exécuter par la session « Serveur JARVIS 2 » (`session_01JvDfwzJbpLqSKJPKSk65Mq`). Un seul plan, un seul oui. `<COMMIT>` = le commit de main donné dans le message. Aucun secret ici ni dans la réponse (ni nom de portail, ni adresse, ni hôte, ni nom de personne, ni montant, ni valeur de variable).

Pourquoi : ses choix au QCM du 28/11 au soir. (1) « Messages d'Hermes » : le ton sarcastique aussi à l'écrit ; sa consigne (`SOUL.md`) est posée par le kit. (2) Note de frais de l'abonnement Grok Bot : « La retirer maintenant » ; JARVIS ne la montre plus (0.111.0), mais la minuterie du portail la refera le 4 tant que `note-grok.conf` existe. L'Hermes du portail n'est pas touché (ni sa consigne, ni ses skills).

## Plan

```text
LECTURES DE DÉPART (sans demander)
- git -C /opt/rd log --oneline -1 ; curl -s http://127.0.0.1:8787/api/health            (dis la version : 0.104.0 à 0.111.0, selon ses « Mettre à jour »)
- git -C /root/rd log --oneline -1
- ls -l /etc/hermes-portail/note-*.conf                                                (lesquelles existent)
- grep -c 'pince-sans-rire' /home/hermes/.hermes/SOUL.md                                (0 attendu avant)
- la liste des routines d'Hermes et leurs prochains passages, comme au contrôle 11 du déploiement de la 0.102.0 (à comparer après)
- aucun passage d'Hermes ni du portail en cours ; rien dans l'heure qui précède une routine

MODIFICATION (un seul oui)
1. git -C /root/rd fetch --quiet && git -C /root/rd checkout --quiet <COMMIT>           (le clone de root, jamais /opt/rd)
2. bash /root/rd/jarvis-os/hermes/install.sh                                            (pose SOUL.md ; relance Hermes si la consigne a changé)
   NE lance PAS routines.sh (il recrée les trois routines du web : inutile ici) ni le kit du portail.
3. S'il existe : mv /etc/hermes-portail/note-grok.conf /etc/hermes-portail/note-grok.conf.arret     (renommé, pas supprimé)

CONTRÔLES (lecture seule)
4. grep -c 'pince-sans-rire' /home/hermes/.hermes/SOUL.md (1 attendu) ; propriétaire et mode du fichier inchangés (hermes, 600)
5. systemctl is-active hermes-gateway hermes-sortie ; aucune erreur dans leur journal depuis l'étape 2
6. les routines : mêmes noms, mêmes modes, mêmes états, mêmes prochains passages qu'aux lectures de départ
7. ls /etc/hermes-portail/note-*.conf : plus de note-grok.conf ; les autres intactes

RETOUR ARRIÈRE
- le ton : git -C /root/rd checkout --quiet <le commit d'avant, lu au départ> && bash /root/rd/jarvis-os/hermes/install.sh
- la note : mv /etc/hermes-portail/note-grok.conf.arret /etc/hermes-portail/note-grok.conf

CE QUE J'ATTENDS EN RETOUR (court, en tableau)
Versions et commits lus ; les notes présentes avant et après ; les contrôles 4 à 7 ; ce qui a surpris ; l'heure de fin.
Ne relance aucune routine, ne pose aucun oui, ne touche ni à jours.json ni aux registres de root.
```

À garder en tête : root lance les kits depuis `/root/rd` ; le dossier de l'Hermes du portail est `/home/hermes-portail/hermes/` ; `jarvis.service.d/` contient `hardening.conf`, `pilotage.conf` et `sources.conf` ; `/root/essai-14.out` attend son oui pour être supprimé.
