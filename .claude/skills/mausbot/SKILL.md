---
name: mausbot
description: MausBot, arrêté le 4/12/2026 (test décisif raté) ; tenir ce qu'il en reste et savoir le remettre. Essai d'origine : tenir l'essai de MausBot (OpenMausBot, ex-OpenGrokBot, Supamaus) sur le serveur de JARVIS, à côté d'OpenBot avec les mêmes droits (courrier par JARVIS au profil courrier, recherches web), pour les comparer. Utiliser pour « MausBot », « OpenMausBot », son kit, ses niveaux d'accord, sa liaison iPhone, ou la comparaison MausBot contre OpenBot.
---

# MausBot (arrêté le 4/12/2026)

**Verdict du 4/12/2026, soir : MausBot arrêté, retiré du serveur le 4/12 à 18 h 31 (`retirer --oui --compte`, contrôles bons)** (test décisif raté sur la page officielle, 403 sans
navigateur, et sur la notification, texte des mails sur l'écran verrouillé : `docs/mausbot.md`, Journal). OpenBot reste l'assistant
en service. Le kit reste dans le dépôt pour le remettre. Sur le serveur, il ne reste que bubblewrap, socat et la règle AppArmor de bwrap (servent à OpenBot) ; côté JARVIS, le jeton « MausBot » est à suspendre.

**Rôle (au 4/12/2026)** : en essai à côté d'OpenBot, **mêmes droits** (jeton fixe « MausBot » au profil Courrier, recherches web),
**sans routines** (elles restent dans OpenBot). But : comparer les deux sur les mêmes demandes, le même jour.
**Kit v2 posé sur le serveur le 4/12 (6 h 11)** : bac à sable des bots exigé, bot en « Approuver à ma place », 177 Mo ; pas encore
relié le 4/12 au matin (ni Claude, ni jeton JARVIS ; ses étapes lui sont données dans la session). `nested-userns-blocked`
(self-check 33/34) expliqué et gardé (règle AppArmor d'OpenBot, remise à chaque mise à jour ; « avertissement seulement » pour
MausBot) ; passerelle à prouver à son premier tour. JARVIS en 0.160.0 depuis le 4/12, 7 h 41 : carte à chaque `courrier_send`. Journal : `docs/mausbot.md`. Comparatif écrit des trois outils : Google Doc « Comparatif OpenBot, MausBot, Orca
(4/12/2026) » dans `RD Assistant/`. Sans lien avec
OpenBot (nightly-labs). S'il manque de la mémoire : arrêter Hermes principal, rien d'autre.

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
- Confiance locale en `OMB_LOOPBACK_TRUST=service` ; **bac à sable des bots exigé** (`OMB_BOT_BOX=required`, bubblewrap : chaque
  tour sans le réseau du serveur, sortie vers les adresses publiques seulement ; JARVIS passe par le « broker » de MausBot, Claude
  ne voit pas le jeton) ; règle nft (connexions nouvelles seulement : `mausbot` ne joint ni les services locaux ni les réseaux privés,
  personne d'autre que root ne joint MausBot, IPv4 et IPv6) ; port 8799 ouvert sur Tailscale depuis l'iPhone seulement. Jamais adresse publique, tunnel, relais, Composio.
- La comparaison se mesure (protocole de `docs/mausbot.md`), rien de mémoire ; verdict par QCM à lui.

## Tenir cette skill

Dans le même commit que tout changement de son kit, de ses droits, de sa version ou de l'état de l'essai : cette skill et
`docs/mausbot.md`. À la fin de l'essai : la skill dit le verdict ; si MausBot n'est pas retenu, elle passe en « arrêté »
(`retirer --oui --compte`, jeton suspendu dans JARVIS) ; s'il remplace OpenBot, mettre aussi à jour la skill `openbot`.
Banc : `node essais/bancs.mjs skills`.
