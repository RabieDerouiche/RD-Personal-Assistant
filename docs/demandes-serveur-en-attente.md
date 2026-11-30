# Demandes au serveur en attente

**Une à renvoyer : l'installation de la mémoire (kit `jarvis-os/memoire/`, commit `7f2bb86`).** Envoyée le 30/11 à minuit (son choix : « Envoie-la dès la fusion ») ; réponse à 0 h 08 : **rien installé, pré-requis manquant** : 1 604 Mo disponibles pour 2 200 exigés, l'écoute vocale encore chargée (le réglage « À la demande » n'était pas fait) ; JARVIS bien en 0.124.0 ; `/root/rd` resté en `e3742b5`. Le texte de la demande est dans l'historique de la session (pré-requis, installation sans IA, contrôles, retour arrière) : **le renvoyer tel quel quand il a réglé l'écoute « À la demande » et laissé passer le délai**. Fait à cette occasion : `/root/essai-14.out`, `/root/mesure/charge.py` et le dossier `/root/mesure` supprimés. Avant, le 30/11 : kit du portail installé (16 h 31), deux relevés en lecture seule (mémoire, rechargement de l'écoute).

Avant : aucune (29/11/2026, 0 h 15).

À garder en tête pour la prochaine demande (session « Serveur JARVIS 2 », `session_01JvDfwzJbpLqSKJPKSk65Mq`) :

- un seul plan, un seul oui : lectures, modification, contrôles, retour arrière, ce qui est attendu en retour ; aucun secret (ni nom de portail, ni adresse, ni hôte, ni nom de personne, ni montant, ni valeur de variable) ;
- root lance les kits depuis `/root/rd` (au commit voulu : `e3742b5` depuis le 30/11), jamais depuis `/opt/rd` ;
- le dossier de l'Hermes du portail est `/home/hermes-portail/hermes/` (pas `.hermes`) ; ses notes de frais : `note-box.conf` et `note-claude.conf` seulement ;
- `routines.sh` recrée les trois routines du web : leur « dernier passage » repart à « jamais passée » ;
- le dossier `jarvis.service.d/` contient `hardening.conf`, `pilotage.conf` et `sources.conf` : ne pas les écraser ;
- plus aucun fichier temporaire à supprimer (fait le 30/11 à minuit).
