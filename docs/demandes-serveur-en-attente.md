# Demandes au serveur en attente

**Aucune (29/11/2026, 0 h 15).** Le ton d'Hermes est posé (compte rendu : `docs/jarvis-os.md`, « Passage du 28/11/2026 au soir »). Les 0.109.0 à 0.112.0 arrivent par « Mettre à jour » (le serveur était en 0.108.0 le 28/11 à 23 h 43).

À garder en tête pour la prochaine demande (session « Serveur JARVIS 2 », `session_01JvDfwzJbpLqSKJPKSk65Mq`) :

- un seul plan, un seul oui : lectures, modification, contrôles, retour arrière, ce qui est attendu en retour ; aucun secret (ni nom de portail, ni adresse, ni hôte, ni nom de personne, ni montant, ni valeur de variable) ;
- root lance les kits depuis `/root/rd` (au commit voulu : `afab003` depuis le 28/11 au soir), jamais depuis `/opt/rd` ;
- le dossier de l'Hermes du portail est `/home/hermes-portail/hermes/` (pas `.hermes`) ; ses notes de frais : `note-box.conf` et `note-claude.conf` seulement ;
- `routines.sh` recrée les trois routines du web : leur « dernier passage » repart à « jamais passée » ;
- le dossier `jarvis.service.d/` contient `hardening.conf`, `pilotage.conf` et `sources.conf` : ne pas les écraser ;
- le fichier temporaire `/root/essai-14.out` attend son oui pour être supprimé.
