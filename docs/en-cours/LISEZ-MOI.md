# Travail en cours : à reprendre, pas à refaire

Sa remarque du 26/11/2026 : « tu recommences à chaque session, fais les choses séquentiellement ». **Un chantier à la fois ; chaque chantier fini est fusionné et poussé avant le suivant.**

**Un seul « État » ici, court.** À chaque étape finie, il est **remplacé** (pas empilé : ce fichier se relit à chaque reprise) ; l'ancien part en tête de `docs/en-cours/archives.md`. Les états du 26/11 au 2/12 à midi y sont, texte inchangé.

## Méthode pour ne rien reperdre (sa demande du 27/11/2026)

- Chaque étape finie est commitée et poussée ; cette note est mise à jour dans le même commit.
- Un agent coupé par la limite n'est pas relancé pour finir un reste : la session principale finit à partir du travail sauvegardé.
- Bancs : `node essais/bancs.mjs` ; la CI GitHub Actions (`.github/workflows/bancs.yml`, quatre tâches) passe aussi tous les bancs à chaque poussée sur `main`, `claude/**` et `gemini/**` (hors docs) : la lire avant de relancer un passage complet ici.
- Pas de travail lourd dans l'heure qui précède ses routines (Veille 7 h 40, CRA de la semaine le vendredi à midi).
- À décider et risques du chantier F : `suite-mails.md` (dont la structure de `jours.json` pour le dépôt du CRA signé par Hermes) ; le dépôt du CRA signé : `suite-cra-signe.md`.

## État au 3/12/2026 (Claude ; branche `claude/nifty-shannon-6be589`)

L'état d'avant (2/12, 17 h, avec 0.137.0 à 0.150.0) est en tête de `archives.md`.

**Sa demande du 3/12** : ses mails « comme Grok Bot » (il dit à qui et pourquoi, l'assistant trouve l'adresse, écrit dans son ton, il lit et envoie). Outil : **OpenBot de nightly-labs** (pas OpenClaw, pas celui de CopilotKit). Ses choix et l'étude : `docs/openbot.md`. Sa règle pour la répartition des rôles : chacun fait ce sur quoi il est le meilleur ; regrouper si rien n'est perdu (qualité, efficacité, fluidité, sécurité).

**Ordre choisi (QCM) : OpenBot d'abord**, puis les essais comparés. **Risque à lui faire trancher avant la connexion de Claude** : l'abonnement Claude dans OpenBot (sa propre doc le classe « pas clair », Anthropic demande une clé d'API aux produits de l'Agent SDK ; `docs/openbot.md`, dernière partie).
1. **0.151.0, profil « Courrier »** (fait, bancs serveur verts ; `docs/jarvis-os.md`, 0.151.0) : les outils et les bornes d'envoi côté JARVIS.
2. **Kit `jarvis-os/openbot/`** (fait, banc 21/21 ; `docs/openbot.md`, « Le kit ») : installation `--user openbot`, `MemoryMax` vers 1500M, mises à jour automatiques et statistiques coupées, agent « Courrier » en « Ask first » (en « Full access », OpenBot répond lui-même aux accords), connecteur JARVIS par un jeton au profil courrier, retrait. Lui ensuite : `openbot login`, l'app iPhone.
3. **Essai web : Nod contre Hermes** (préparé) : les trois routines du web existent des deux côtés (Hermes en pause, outils `web` sans navigateur ; Nod en réel, navigateur). Un passage de chaque côté : Hermes en « en double » (`routines.sh --double` puis `--lancer`, n'écrit que le Journal), Nod par son API ; leurs textes relus par la session du serveur et notés ici (exactitude, sources, prix TTC datés, oublis). Hermes avec navigateur exige l'outil terminal (Hermes 0.23.3) : une cage à part comme hermes-portail, pas faite tant que l'essai ne le justifie pas ; puis Veille, Réveil et Bilan (Claude Code de JARVIS contre OpenBot contre Hermes). Il veut le meilleur résultat, mesuré.
4. **Une seule demande au serveur** pour tout (avec celle de la 0.150.0 dans `docs/demandes-serveur-en-attente.md`), après le passage complet des bancs et la fusion.

**Reste d'avant, inchangé** : voir « Reste, non commencé » de l'état du 2/12 dans `archives.md`.
