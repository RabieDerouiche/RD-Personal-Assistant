---
name: mausbot
description: Tenir l'essai de MausBot (OpenMausBot, ex-OpenGrokBot, Supamaus) sur le serveur de JARVIS, à côté d'OpenBot avec les mêmes droits (courrier par JARVIS au profil courrier, recherches web), pour les comparer. Utiliser pour « MausBot », « OpenMausBot », son kit, ses niveaux d'accord, sa liaison iPhone, ou la comparaison MausBot contre OpenBot.
---

<!-- pas-encore-dans-main: docs/mausbot.md jarvis-os/mausbot/ jarvis-os/mausbot/install.sh jarvis-os/mausbot/consigne-courrier.md essais/mausbot/kit.test.sh -->

# MausBot (essai)

**Rôle (au 4/12/2026)** : en essai à côté d'OpenBot, **mêmes droits** (jeton fixe « MausBot » au profil Courrier, recherches web),
**sans routines** (elles restent dans OpenBot). But : comparer les deux sur les mêmes demandes, le même jour. Sans lien avec
OpenBot (nightly-labs). Sa décision du 4/12 : s'il manque de la mémoire, arrêter Hermes principal, rien d'autre.

**Pas encore dans `main` au 4/12/2026** : le travail est sur la branche `claude/youthful-wright-ousjgo`. Tant que `docs/mausbot.md`
manque à ta copie : `git fetch origin claude/youthful-wright-ousjgo` puis
`git show origin/claude/youthful-wright-ousjgo:docs/mausbot.md`. Une fois fusionné, retire la ligne `pas-encore-dans-main` en tête
de cette skill (le banc `skills` le demande) et ce paragraphe.

## Avant d'agir

- `docs/mausbot.md` : ce qu'il est (code lu), ce qui a été vérifié en vrai, la table « Les mêmes droits qu'OpenBot », le kit,
  le protocole de l'étude comparative (11 essais) et le journal.
- `docs/openbot.md` (l'agent de référence) et la skill `openbot`.

## Où sont les pièces

| Quoi | Où |
|---|---|
| Kit (installer, etat, niveaux, retirer) | `jarvis-os/mausbot/install.sh` |
| Consigne (celle d'OpenBot mot pour mot, sans les routines) | `jarvis-os/mausbot/consigne-courrier.md` |
| Banc | `essais/mausbot/kit.test.sh` (`node essais/bancs.mjs mausbot`) |

## Les points qui comptent

- **Défaut de MausBot : « Accès complet »** pour tout nouveau bot. Le kit a `install.sh niveaux` pour passer tout bot en
  « Approuver à ma place » ; `etat` doit dire « aucun bot en Accès complet ». À revérifier après chaque bot créé.
- Un envoi est reconnu par **un verbe anglais dans le nom de l'outil** : c'est pourquoi l'outil d'envoi de JARVIS s'appelle
  `courrier_send` (0.160.0). Un outil d'envoi renommé sans ce verbe passerait sans carte.
- Confiance locale en `OMB_LOOPBACK_TRUST=service` ; services locaux du serveur coupés pour `mausbot` (règle nft) ; port 8799
  ouvert sur Tailscale depuis l'iPhone seulement. Jamais adresse publique, tunnel, relais, Composio.
- La comparaison se mesure (protocole de `docs/mausbot.md`), rien de mémoire ; verdict par QCM à lui.

## Tenir cette skill

Dans le même commit que tout changement de son kit, de ses droits, de sa version ou de l'état de l'essai : cette skill et
`docs/mausbot.md`. À la fin de l'essai : la skill dit le verdict ; si MausBot n'est pas retenu, elle passe en « arrêté »
(`retirer --oui --compte`, jeton suspendu dans JARVIS) ; s'il remplace OpenBot, mettre aussi à jour la skill `openbot`.
Banc : `node essais/bancs.mjs skills`.
