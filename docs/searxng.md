# SearXNG : la recherche web privée du serveur (0.149.0, 3/12/2026)

Son choix du QCM du 2/12/2026 (« SearXNG ») ; plan « Nod + outils » du 3/12. Kit : `jarvis-os/searxng/` ; module : `jarvis-os/server/recherche.mjs` ; bancs : `recherche` (9) et `server` (outil MCP).

## Ce que c'est

- SearXNG interroge plusieurs moteurs à la fois (DuckDuckGo, Brave, Google, Wikipédia…) sans compte ni clé, et rend les résultats en JSON.
- Il tourne dans un conteneur Docker, **lié à 127.0.0.1:8890** : seul JARVIS l'interroge. 384 Mo au plus (110 Mo mesurés au repos le 3/12).
- JARVIS le sert par l'outil MCP **`web_rechercher`**, au **profil veilleur seulement** (« Nod Web »). Ses consignes (`jarvis-os/nod/routines/_commun.md`) lui disent de chercher par là d'abord, puis d'ouvrir les pages trouvées dans son navigateur : les pages de résultats des moteurs affichent des captchas aux navigateurs automatiques.

## Pourquoi pas pour les autres

- **L'exécutant (Hermes, qui lit les mails) ne l'a pas** : le texte d'une recherche sort vers des moteurs extérieurs. Un mail piégé pourrait lui faire chercher « <une donnée privée> » et la faire sortir ainsi.
- Le connecteur en lecture (l'app Claude) a déjà sa propre recherche.
- Ce que ça n'enlève pas : Reddit bloque souvent les adresses de serveurs ; SearXNG n'y change rien (pas vérifié sur son serveur).

## Garde-fous (`recherche.mjs`)

Requête d'une ligne, 2 à 300 caractères ; 60 recherches par heure ; 12 s au plus ; adresses http(s) sans identifiants ; titres et extraits coupés, sans caractères de contrôle ni d'inversion ; résultats présentés comme des données. Pas de journal des recherches (limiteur coupé, journaux Docker bornés à 2 × 2 Mo).

## Installer, vérifier, retirer (root, depuis `/root/rd`)

- `bash /root/rd/jarvis-os/searxng/install.sh installer` : image épinglée (`versions.conf`), clé secrète tirée au sort dans `/etc/jarvis-searxng/env` (600), essai à la fin (« SearXNG répond : N résultats »).
- `… etat`, `… essai`, `… desinstaller` (JARVIS répond alors « pas installée » et Nod revient à son navigateur).
- Défaut trouvé à l'essai du 3/12 : granian (le serveur web de SearXNG) écoute en IPv6 par défaut et le réseau Docker par défaut n'en a pas : redémarrages en boucle. `GRANIAN_HOST=0.0.0.0` le règle.
- Nod voit l'outil au passage qui suit l'expiration de son catalogue (10 min, `docs/nod.md`) ; ses consignes changent par `routines.sh` (relancé dans la même demande).
