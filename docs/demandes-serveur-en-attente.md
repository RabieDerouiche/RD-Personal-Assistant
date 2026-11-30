# Demandes au serveur en attente

**Aucune (30/11/2026, nuit).** La demande du 30/11 (kit du portail pour le détail de la note de télétravail) est **faite** : compte rendu de « Serveur JARVIS 2 » à 16 h 31 (Paris) : JARVIS en 0.119.0 (`e3742b5`), clone de root passé de `afab003` à `e3742b5`, `install.sh` du portail lancé depuis `/root/rd` (sortie 0), `detail_de` présent, `pdfinfo` répond, la minuterie est passée seule et le compte rendu de la note de novembre porte `detail` ; note toujours `a_valider` ; aucun retour arrière. La 0.120.0 et la 0.121.0 ne demandent rien à root (il les prend par « Mettre à jour »).

Avant : aucune (29/11/2026, 0 h 15).

À garder en tête pour la prochaine demande (session « Serveur JARVIS 2 », `session_01JvDfwzJbpLqSKJPKSk65Mq`) :

- un seul plan, un seul oui : lectures, modification, contrôles, retour arrière, ce qui est attendu en retour ; aucun secret (ni nom de portail, ni adresse, ni hôte, ni nom de personne, ni montant, ni valeur de variable) ;
- root lance les kits depuis `/root/rd` (au commit voulu : `e3742b5` depuis le 30/11), jamais depuis `/opt/rd` ;
- le dossier de l'Hermes du portail est `/home/hermes-portail/hermes/` (pas `.hermes`) ; ses notes de frais : `note-box.conf` et `note-claude.conf` seulement ;
- `routines.sh` recrée les trois routines du web : leur « dernier passage » repart à « jamais passée » ;
- le dossier `jarvis.service.d/` contient `hardening.conf`, `pilotage.conf` et `sources.conf` : ne pas les écraser ;
- les fichiers temporaires `/root/essai-14.out` et `/root/mesure/charge.py` (script de mesure du 30/11, root, 700) attendent son oui pour être supprimés.
