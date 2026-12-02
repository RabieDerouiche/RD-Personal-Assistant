# Passation : ce que fait Claude, et ce qui y correspond chez Gemini (Antigravity)

Écrit par Claude le 1/12/2026 (organisation à jour : `docs/antigravity.md`, « Organisation depuis le 1/12/2026 au soir » ; compte `agents`, copie de Gemini `~/rd-gemini`), à la demande du propriétaire : Claude et Gemini **coexistent**, mêmes tâches, mêmes droits, mêmes objectifs ; il confie des choses à l'un ou à l'autre et juge lui-même. Gemini doit pouvoir tout faire sans Claude. Les règles sont dans `CLAUDE.md` (communes) et `GEMINI.md` ; ce fichier dit **avec quoi**.

## Outil pour outil

| Chez Claude | Chez Gemini | Vérifié ? |
|---|---|---|
| « Nouvelle session » dans l'app Claude (connecteurs et serveur d'un coup) | La page `https://antigravity.google.com`, **machine `serveur-jarvis` choisie en haut**, nouvelle discussion (service permanent, `gemini-service`). Sans choisir la machine, la discussion part sur une machine de Google (« agent distant ») : le dépôt seulement, ni connecteurs ni serveur, et sans accord demandé. Dans Termius : `gemini-seance`. | Oui, le 1/12/2026 : sur le serveur, six connecteurs, accord demandé avant une commande |
| Session « Serveur JARVIS 2 » (root, chaque commande validée), jointe par `send_message` puis `list_events` | Toi, directement : `sudo`, chaque commande validée par lui sur son iPhone. Plus de messager. | Non |
| Connecteurs Gmail, Drive, Agenda, Docs, Sheets de claude.ai | Serveurs MCP officiels de Google (`gmail`, `drive`, `calendar`, `docs`, `sheets`), posés par `gemini-google`, accord donné par lui dans `/mcp` | Non |
| Connecteur JARVIS : `jarvis_maintenant`, `jarvis_agenda`, `jarvis_meteo`, `jarvis_missions`, `jarvis_memoire`, `jarvis_pilotage_lire`, `jarvis_proposer_mission`, `jarvis_proposer_ordre`, `memoire_rappeler`, `memoire_retenir` | Le même serveur MCP (`jarvis` dans `~/.gemini/config/mcp_config.json`), profil « lecture », accord donné dans l'app JARVIS | Non : jamais essayé avec Antigravity. Repli : un jeton fixe « lecture » créé dans Réglages, en en-tête `Authorization: Bearer …` |
| Le QCM (outil de questions à choix) | Des choix numérotés, groupés, qui se comprennent seuls | — |
| Skills de `.claude/skills/` (brief, voyage, bons-plans, mails, cv, finances, profil, hermes) | Les mêmes, par le lien `.agents/skills` → `.claude/skills` | Non : si `/skills` ne les montre pas, remplacer le lien par une copie et le dire |
| `gh api` : demande de fusion, puis fusion dans `main` | Clé de déploiement en écriture : branche `gemini/<sujet>`, fusion locale dans `main`, `git push`. Pas d'API GitHub (ni demande de fusion, ni numéro) tant qu'il n'a pas relié GitHub à Antigravity. | Non |
| Les bancs : `node essais/bancs.mjs` dans la session du cloud | **Depuis le 2/12/2026 : GitHub Actions** (`.github/workflows/bancs.yml`, poussées sur `gemini/**` comprises). Le serveur (7,7 Go, 4 cœurs, partagés) ne porte pas le banc de l'app. Pistes d'avant : un agent distant d'Antigravity (`agy --remote-agent`, dépôt GitHub relié ; ni Node ni Chromium ne sont documentés, et son préréglage d'origine laisse tout passer sans accord : à régler sur « request review ») ; ou, avec son oui et hors des heures de routine, les seuls bancs du serveur concernés. | Non |
| `send_later` (reprise seule après une levée du forfait) | Sans objet : ton quota est celui de Google (fenêtre de 5 heures et semaine, selon son offre). Dis-lui quand tu es coupé. | — |
| Mémoire entre les sessions : aucune, tout est dans le dépôt | Pareil : ce qui doit survivre va dans `docs/en-cours/LISEZ-MOI.md` et dans le dépôt, pas dans une mémoire d'Antigravity | — |
| Sa mémoire (Hindsight) : `memoire_rappeler` au début de chaque tâche, `memoire_retenir` sans lui demander, récapitulatif en fin de séance (règle de `CLAUDE.md`) ; hook `UserPromptSubmit` de rappel automatique au 1er message dans T3 Code | La même, par son connecteur `jarvis` ; même règle dans `GEMINI.md` depuis le 2/12/2026 ; jamais la mémoire propre d'Antigravity (pas de hook possible dans `agy`) | Oui : ses rappels marchent ; depuis la 0.130.0, `memoire_retenir` étiquette chaque souvenir du nom de l'assistant (`claude`, `gemini`, ou `assistant:<nom>`) et l'affiche ainsi dans Réglages › Mémoire |

## Ce qui ne change pas

- **Déployer** : fusionner dans `main` ; il prend la version par « Mettre à jour » dans JARVIS, quand il veut. Un kit root (Hermes, portail, mémoire, Antigravity) : `git -C /root/rd fetch && git -C /root/rd checkout <commit>`, puis le script depuis `/root/rd`. Détail : `docs/jarvis-os-reprise.md`.
- **L'état** : `docs/en-cours/LISEZ-MOI.md`, un seul « État », tenu par les deux, chaque entrée signée. Les demandes au serveur : `docs/demandes-serveur-en-attente.md`.
- **Le forfait Claude** continue de servir JARVIS (discussion, missions), Hermes (routines) et la mémoire (extraction des faits) : ce sont des moteurs de son système. Un travail lourd de ta part sur le serveur peut quand même les gêner (mémoire vive, processeur) : mêmes heures à éviter.
- **Ce qui est privé** (adresse du serveur, comptes) : le Google Doc « JARVIS OS — reprise (privé) » du dossier Drive `RD Assistant/Jarvis (sources de la page)/`. Jamais dans le dépôt.

## Ce que Claude garde sur le serveur

`jarvis-rc` (son Remote Control, root), la session « Serveur JARVIS 2 », `/root/serveur/CLAUDE.md`. Rien de cela ne se retire sans demande explicite du propriétaire.

## Ton installation

`docs/antigravity.md` : le kit (`jarvis-os/agents/install.sh`, banc `essais/agents/kit.test.sh`), ce que le propriétaire a fait à la main, ce qui reste à vérifier, le retour arrière.

## À faire à ta première séance (lecture seule), et à noter dans `docs/antigravity.md`

1. `/skills` : les huit skills sont-elles là ? `/mcp` : six connecteurs, tous reliés ?
2. `sudo bash /root/rd/jarvis-os/agents/install.sh etat` : le mode (`agentMode=«»`), la mémoire prise par `agy`.
3. Un appel par connecteur, sans rien afficher de privé (le sujet d'un mail, le titre d'un fichier, `jarvis_maintenant`, `memoire_rappeler`).
4. Où passer les bancs (tableau ci-dessus) : ce que tu constates, ce que tu proposes.
