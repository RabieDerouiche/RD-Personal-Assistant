# Demandes au serveur en attente

**Une en cours : l'installation de la mémoire (kit `jarvis-os/memoire/`, commit `7f2bb86`), sans IA.** Envoyée le 30/11 à minuit ; refusée à 0 h 08 par le pré-requis (1 604 Mo disponibles pour 2 200 : l'écoute vocale encore chargée). Renvoyée le 1/12 après son réglage « À la demande » (5 min) : à 0 h 26, 1 787 Mo, l'écoute toujours chargée (défaut de la 0.124.0 : le délai ne s'armait qu'à l'usage ; corrigé sur la branche, `reposChange()`), d'où un redémarrage de jarvis accepté par lui là-bas ; **à 0 h 40, installation lancée** (premier démarrage : deux modèles à télécharger, base à créer, jusqu'à 7 minutes). **Compte rendu final pas encore lu** : `list_events` sur la session, `kinds: ["result"]`, après `5d13b8ad-0bc3-48c3-b9ce-bd4979aa3b15`. Fait à cette occasion : `/root/essai-14.out`, `/root/mesure/charge.py` et `/root/mesure` supprimés. Avant, le 30/11 : kit du portail installé (16 h 31), deux relevés en lecture seule (mémoire, rechargement de l'écoute).

Avant : aucune (29/11/2026, 0 h 15).

À garder en tête pour la prochaine demande (session « Serveur JARVIS 2 », `session_01JvDfwzJbpLqSKJPKSk65Mq`) :

- un seul plan, un seul oui : lectures, modification, contrôles, retour arrière, ce qui est attendu en retour ; aucun secret (ni nom de portail, ni adresse, ni hôte, ni nom de personne, ni montant, ni valeur de variable) ;
- root lance les kits depuis `/root/rd` (au commit voulu : `e3742b5` depuis le 30/11), jamais depuis `/opt/rd` ;
- le dossier de l'Hermes du portail est `/home/hermes-portail/hermes/` (pas `.hermes`) ; ses notes de frais : `note-box.conf` et `note-claude.conf` seulement ;
- `routines.sh` recrée les trois routines du web : leur « dernier passage » repart à « jamais passée » ;
- le dossier `jarvis.service.d/` contient `hardening.conf`, `pilotage.conf` et `sources.conf` : ne pas les écraser ;
- plus aucun fichier temporaire à supprimer (fait le 30/11 à minuit).
