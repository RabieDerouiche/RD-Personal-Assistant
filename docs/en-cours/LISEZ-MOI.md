# Travail en cours : à reprendre, pas à refaire

Sa remarque du 26/11/2026 : « tu recommences à chaque session, fais les choses séquentiellement ». **Un chantier à la fois ; chaque chantier fini est fusionné et poussé avant le suivant.**

**Un seul « État » ici, court.** À chaque étape finie, il est **remplacé** (pas empilé : ce fichier se relit à chaque reprise) ; l'ancien part en tête de `docs/en-cours/archives.md`. Les états du 26/11 au 2/12 à midi y sont, texte inchangé.

## Méthode pour ne rien reperdre (sa demande du 27/11/2026)

- Chaque étape finie est commitée et poussée ; cette note est mise à jour dans le même commit.
- Un agent coupé par la limite n'est pas relancé pour finir un reste : la session principale finit à partir du travail sauvegardé.
- Bancs : `node essais/bancs.mjs` ; la CI GitHub Actions (`.github/workflows/bancs.yml`, quatre tâches) passe aussi tous les bancs à chaque poussée sur `main`, `claude/**` et `gemini/**` (hors docs) : la lire avant de relancer un passage complet ici.
- Pas de travail lourd dans l'heure qui précède ses routines (Veille 7 h 40, CRA de la semaine le vendredi à midi).
- À décider et risques du chantier F : `suite-mails.md` (dont la structure de `jours.json` pour le dépôt du CRA signé par Hermes) ; le dépôt du CRA signé : `suite-cra-signe.md`.

## État au 2/12/2026, 16 h (Claude ; branche `claude/great-edison-q5rdzc`)

**Nod en double (sa demande du 2/12 : « VPS-2 fait, vérifie les ressources et commence la mise en place de Nod en double »).**
- Serveur passé en **VPS-2** par lui (relevé de « Serveur JARVIS 3 », lecture seule) : 4 vCPU, 7 745 Mo (5 493 disponibles), disque 75 Go déjà étendu (53 libres) ; deux redémarrages : **le coffre est verrouillé** (à rouvrir dans JARVIS) ; route IPv6 par défaut revenue ; Docker absent ; ports locaux pris : 2019, 5432, 8787, 8790, 8791, 8891 ; règle ufw 3773 (T3 Code éteint) encore là.
- Kit `jarvis-os/nod/` + doc `docs/nod.md` + banc `essais/nod/banc.sh` : **23 sur 23**. Périmètre : Prix suivis, Sorties, Digest en double (jeton JARVIS « Veilleur », signé « Nod Web ») ; Claude par le pont OCP sur l'abonnement.
- **Suite** : une demande à « Serveur JARVIS 3 » (`install.sh`, contrôles, retour arrière) ; puis lui dans Termius : `relier.sh claude`, `relier.sh telegram` (bot BotFather), jeton « Nod Web » (Veilleur) créé dans JARVIS puis `relier.sh jarvis` ; puis `routines.sh`. Deux semaines de double, puis comparaison.
- Étude et décisions d'avant (Hermes, Nod, crédits d'API, coût mesuré d'Hermes ≈ 30 $/mois au prix public) : `docs/hermes.md`, fin du fichier.
