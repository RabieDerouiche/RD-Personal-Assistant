---
name: antigravity
description: Tenir Antigravity et Gemini (agy, Gemini 4 Neon) sur le serveur de JARVIS — essai arrêté le 2/12/2026 puis repris pour ses tests jusqu'au 1er janvier (fin de son Google AI Pro) — sa séance, ses connecteurs (client OAuth « Gemini-Jarvis »), ses règles GEMINI.md, sa passation. Utiliser pour « Gemini », « Antigravity », « agy », « gemini-seance », une comparaison Claude contre Gemini.
---

# Antigravity et Gemini

**Rôle (au 4/12/2026 ; vérifie dans `docs/antigravity.md`, d'abord « Remise en place »)** : essai arrêté le 2/12 (« pas encore le
moment de switcher »), **repris le 2/12 au soir pour ses tests, jusqu'au 1er janvier** (fin de son AI Pro). Gemini tourne sous le
compte `agents`, lancé par T3 Code (skill `t3code`) ou par `gemini-seance` en secours. Mêmes tâches et mêmes objectifs que Claude ;
il confie des choses à chacun et choisit plus tard. Un seul agent Gemini (la variante à deux comptes est écartée : ne pas la
reproposer).

**Moteur de JARVIS (17/12/2026)** : agy peut aussi servir de moteur à JARVIS et à Panier (Réglages › IA, sous les comptes `jarvis` et `panier`, chacun connecté à part) ; jamais comme modèle brut d'une autre boucle d'agent. Détail : skill `moteurs-ia`.

## Avant d'agir

- `docs/antigravity.md` : « Remise en place », « Organisation », « Le risque dit une fois, et tranché par lui », « Retour arrière ».
- `docs/passation-gemini.md` (ses outils) ; ses règles : `GEMINI.md` (**ne le modifie pas sans sa demande**).

## Où sont les pièces

| Quoi | Où |
|---|---|
| Kit du compte `agents` (agy figé par empreinte, connecteur JARVIS, copie signée) | `jarvis-os/agents/install.sh`, banc `node essais/bancs.mjs agents` |
| Séance de secours (tmux) | `jarvis-os/agents/gemini-seance` |
| Client OAuth Google (saisi par lui) | `jarvis-os/agents/gemini-google` |

## Les points qui comptent

- Le client OAuth « Gemini-Jarvis » existe encore dans Google Cloud : **ne pas le supprimer** sans sa demande.
- Sans AI Pro payant, Gemini 4 Neon ne répond plus : après le 1er janvier, ne rien « réparer » ; proposer le rangement.
- Un seul agent qui lit Gmail : chaque commande risquée attend son oui ; pas de root (voir skill `t3code`).

## Tenir cette skill

Dans le même commit que tout changement de son état (arrêt, reprise, fin d'AI Pro), de ses accès ou de son kit : cette skill,
`docs/antigravity.md` et la ligne d'Antigravity dans `CLAUDE.md`. Banc : `node essais/bancs.mjs skills`.
