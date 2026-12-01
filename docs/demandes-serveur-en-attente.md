# Demandes au serveur en attente

**Aucune en attente. Dernière : l'installation de la mémoire (kit `jarvis-os/memoire/`, commit `7f2bb86`), sans IA : FAITE le 1/12/2026 à 0 h 50, contrôle conforme.** Déroulé : refusée à 0 h 08 par le pré-requis (1 604 Mo disponibles pour 2 200 : l'écoute encore chargée) ; après son réglage « À la demande », l'écoute restait chargée (défaut de la 0.124.0 : le délai ne s'armait qu'à l'usage ; corrigé en 0.125.0, `reposChange()`), d'où un redémarrage de jarvis accepté par lui (1 772 → 2 764 Mo disponibles) ; `install.sh installer` en 177 s. **Relevés** : `/root/rd` en `7f2bb86` ; service `memoire` actif, 127.0.0.1:8791 seulement, 401 sans clé ; droits conformes (`cle` root:jarvis 640, `env` root:memoire 640, `/var/lib/memoire` 700) ; contrôle réel : bonne note 0,566, hors sujet 0,00005 ; premier démarrage en moins de 40 s ; disque : `/opt/memoire` 1,6 Go, `/var/lib/memoire` 793 Mo. **Réserves** : le service occupe **1 650 à 1 700 Mo**, soit sa limite douce (1 700) ; 5 minutes après : **1 431 Mo disponibles**, échange 384 → 555 Mo, pression mémoire faible mais plus nulle, aucun arrêt faute de mémoire ; si l'écoute (1 Go) se recharge pendant une réponse d'Hermes, il ne reste presque rien. **Hors plan** : l'installation de `python3-venv` a relancé `hermes-portail-filtre` (needrestart), revenu aussitôt (le kit suspend needrestart depuis). **Reste là-bas** : `/root/memoire-install.log` (sans la clé), à supprimer à la prochaine demande ; l'étape « ia » n'est pas lancée ; JARVIS y est encore en 0.124.0 (l'écoute ne se décharge pas seule après un premier usage tant qu'il n'a pas pris la 0.125.0). Fait aussi : `/root/essai-14.out`, `/root/mesure/charge.py` et `/root/mesure` supprimés. Avant, le 30/11 : kit du portail installé (16 h 31), deux relevés en lecture seule (mémoire, rechargement de l'écoute).

Avant : aucune (29/11/2026, 0 h 15).

À garder en tête pour la prochaine demande (session « Serveur JARVIS 2 », `session_01JvDfwzJbpLqSKJPKSk65Mq`) :

- un seul plan, un seul oui : lectures, modification, contrôles, retour arrière, ce qui est attendu en retour ; aucun secret (ni nom de portail, ni adresse, ni hôte, ni nom de personne, ni montant, ni valeur de variable) ;
- root lance les kits depuis `/root/rd` (au commit voulu : `e3742b5` depuis le 30/11), jamais depuis `/opt/rd` ;
- le dossier de l'Hermes du portail est `/home/hermes-portail/hermes/` (pas `.hermes`) ; ses notes de frais : `note-box.conf` et `note-claude.conf` seulement ;
- `routines.sh` recrée les trois routines du web : leur « dernier passage » repart à « jamais passée » ;
- le dossier `jarvis.service.d/` contient `hardening.conf`, `pilotage.conf` et `sources.conf` : ne pas les écraser ;
- plus aucun fichier temporaire à supprimer (fait le 30/11 à minuit).
