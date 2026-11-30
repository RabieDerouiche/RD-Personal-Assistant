# Demandes au serveur en attente

**Une, envoyée le 30/11/2026 au soir à « Serveur JARVIS 2 » (son oui au QCM ; fusion n° 286, commit `e3742b5`) ; réponse à lire par `list_events`.** Garde ajoutée : si JARVIS n'est pas en 0.119.0, la session ne touche à rien (un JARVIS plus ancien lirait le nouveau compte rendu sans garder le détail, qui ne serait pas renvoyé : `detail.fait`). Kit du portail à réinstaller par root pour que la note de télétravail porte son détail (calcul, pièces) : mettre `/root/rd` au commit de la 0.119.0, relancer `jarvis-os/hermes/portail/install.sh` depuis `/root/rd`, vérifier que `teletravail.py detail` existe dans la bibliothèque installée et que `pdfinfo` répond, puis laisser passer `ndf-auto` (5 minutes) : le journal doit dire « détail du calcul et des pièces ajouté pour JARVIS » pour la note de novembre si elle attend encore son oui (sinon rien : normal). Retour arrière : remettre `/root/rd` au commit d'avant et relancer `install.sh`. Rien d'autre n'est touché (ni réglages, ni coffre, ni minuteries). JARVIS, lui, se met à jour par « Mettre à jour » (0.119.0).

Avant : aucune (29/11/2026, 0 h 15).

À garder en tête pour la prochaine demande (session « Serveur JARVIS 2 », `session_01JvDfwzJbpLqSKJPKSk65Mq`) :

- un seul plan, un seul oui : lectures, modification, contrôles, retour arrière, ce qui est attendu en retour ; aucun secret (ni nom de portail, ni adresse, ni hôte, ni nom de personne, ni montant, ni valeur de variable) ;
- root lance les kits depuis `/root/rd` (au commit voulu : `afab003` depuis le 28/11 au soir), jamais depuis `/opt/rd` ;
- le dossier de l'Hermes du portail est `/home/hermes-portail/hermes/` (pas `.hermes`) ; ses notes de frais : `note-box.conf` et `note-claude.conf` seulement ;
- `routines.sh` recrée les trois routines du web : leur « dernier passage » repart à « jamais passée » ;
- le dossier `jarvis.service.d/` contient `hardening.conf`, `pilotage.conf` et `sources.conf` : ne pas les écraser ;
- le fichier temporaire `/root/essai-14.out` attend son oui pour être supprimé.
