---
name: t3code
description: Tenir T3 Code sur le serveur de JARVIS — l'app iPhone qui pilote, par Tailscale, Claude (copie rd-claude) et Gemini (copie rd-gemini) sous le compte agents, sans root — sa politique imposée, sa liaison, ses mises à jour. Utiliser pour « T3 Code », « T3 », le compte agents, « Claude (T3 Code) », une session de code lancée depuis l'iPhone sur le serveur.
---

# T3 Code

**Rôle (au 4/12/2026 ; vérifie dans `docs/antigravity.md`, « Organisation » et « Remise en place »)** : l'app iPhone (programme
libre, T3 Tools) qui pilote, sur le serveur, des agents qui codent : **Claude** (dans `~/rd-claude`, signé « Claude (T3 Code) »)
et **Gemini** (dans `~/rd-gemini`), sous le compte `agents`. Rallumé le 2/12 au soir pour ses tests de Gemini, jusqu'au 1er janvier
(fin de son AI Pro). Ce n'est pas un assistant : ni bots, ni mémoire, ni routines (différence avec Orca).

## Avant d'agir

- `docs/antigravity.md` : « Organisation depuis le 1/12/2026 au soir » (comptes, kits, règles), puis « T3 Code ».
- Les règles du Claude qui tourne là-bas : `jarvis-os/agents/claude-serveur.md` (déjà sur le serveur, pas de root, branche
  `claude-t3/<sujet>`, pas de banc de l'app sur la machine). Celles de Gemini : `GEMINI.md` (ne le modifie pas sans sa demande).

## Où sont les pièces

| Quoi | Où |
|---|---|
| Kit de T3 Code (politique imposée par root, écoute Tailscale) | `jarvis-os/t3code/install.sh`, banc `node essais/bancs.mjs t3code` |
| Liaison de l'iPhone | `jarvis-os/t3code/t3-relier` |
| Compte `agents` (Claude, Gemini, copies signées) | `jarvis-os/agents/install.sh`, banc `node essais/bancs.mjs agents` |

## Garde-fous (ne pas défaire sans son QCM)

- **Politique imposée par root** (`/etc/t3code/policy.json`) : ni T3 Connect (les serveurs de l'éditeur), ni mesures d'usage, ni
  tunnel d'aperçu, ni tâches par webhook, mises à jour coupées, programmes épinglés. T3 Code refuse de démarrer sur une politique
  invalide : passer par le kit, jamais à la main.
- **Pas de root pour les agents** : « full-access » permis (il ne voulait plus d'un accord toutes les 5 secondes) mais `sudo`
  bloqué. Ne pas rouvrir sudo.
- Écoute sur l'adresse Tailscale, port ouvert à l'iPhone seulement. Jamais sous root.

## Tenir cette skill

Dans le même commit que tout changement de son kit, de sa politique, de ses agents ou de son état (rallumé, éteint, fin d'AI Pro
le 1er janvier) : cette skill et `docs/antigravity.md`. Banc : `node essais/bancs.mjs skills`.
