---
name: orca
description: Orca (Stably AI), arrêté et retiré le 4/12/2026 ; tenir ce qu'il en reste et savoir le remettre. Essai d'origine sur le serveur de JARVIS — bots qui se parlent (« Chef » confie à « Courrier »), utilisateur orca sans sudo, Tailscale seulement, courrier par JARVIS (brouillons, et envoi avec une carte d’accord dans Orca depuis le 4/12) — et sa comparaison avec OpenBot jusqu'au 10/12/2026. Utiliser pour « Orca », « Orca IDE », ses bots, son kit, sa liaison iPhone, ou le verdict de l'essai.
---

# Orca (arrêté le 4/12/2026)

**Verdict du 4/12/2026, après-midi : Orca arrêté et retiré du serveur** (fait le 4/12 à 16 h 30 : service, paquet, règles,
utilisateur `orca` et ses bots ; compte rendu à la fin de `docs/orca.md`). Reste sur le serveur : 12 paquets installés avec lui
(xdotool, xclip…, gardés : un `apt autoremove` pourrait toucher l'app d'OpenBot) et trois copies de réglages dans `/root/nod-essai/orca/`. Raisons mesurées : faux « Terminé », adresse recopiée sans un
point, heures inventées, pic à 1 174 Mo ; rien que MausBot ou OpenBot ne fasse déjà. Le kit reste dans le dépôt pour le remettre
(`installer`, puis ses étapes de liaison). Ce qui suit décrit l'essai.

**Rôle (au 4/12/2026 ; vérifie dans `docs/orca.md`, « Journal »)** : essai d'une semaine à côté d'OpenBot, **jusqu'au 10/12/2026**,
pour voir des bots qui se passent le travail (OpenBot et MausBot le font aussi : lu dans leur code le 4/12). OpenBot reste en place.
**Kit relancé le 4/12 à 6 h 11 au commit `e2965c3`** : sa règle `ask` vise `courrier_envoyer`, juste tant que JARVIS n'est pas en
0.160.0 ; relancer le kit au commit de main (≥ `39656b3`, les deux noms) avant ou avec « Mettre à jour » de JARVIS. Ce n'est pas T3 Code (Orca a des
bots, une mémoire, des tâches planifiées ; T3 Code ne fait que piloter des agents qui codent).

## Avant d'agir

- `docs/orca.md` : ses choix, ce qu'est Orca (code lu), « Sécurité de l'essai », le kit, ses étapes à lui, le tableau de
  comparaison et le **journal** (défauts déjà vus : connecteurs claude.ai chargés par sa connexion, jeton sans en-tête, faux
  « Terminé » sans brouillon dans Gmail).

## Où sont les pièces

| Quoi | Où |
|---|---|
| Kit (installer, etat, retirer ; version épinglée) | `jarvis-os/orca/install.sh` |
| Liaison de l'iPhone (par lui, dans Termius) | `jarvis-os/orca/orca-relier` |
| Banc | `essais/orca/kit.test.sh` (`node essais/bancs.mjs orca`) |

## Les points qui comptent

- **Jamais le Google d'Orca, jamais le relais** (`orca auth login`) : le courrier passe par JARVIS. Depuis son choix du 4/12
  (QCM : l'envoi « si le bouton est bien dans Orca lui-même ») : jeton fixe « Orca courrier » au profil « Assistant (OpenBot) »
  (`courrier_brouillon`, `courrier_send`, bornes de JARVIS par jeton) ; le kit pose une règle `ask` sur
  `mcp__jarvis__courrier_send` : une carte d'accord dans l'app Orca à chaque envoi, même en « Approuver pour moi ». Le
  SOUL.md de Courrier dit la méthode une fois (`courrier_brouillon`, mail montré en entier, `courrier_send` après son accord) ;
  ensuite il lui parle en langage naturel.
- **Connecteurs claude.ai coupés chez `orca`** : une connexion par abonnement apporte tous les connecteurs du compte (Gmail qui
  envoie compris). `sudo -u orca -H claude mcp list` ne doit montrer que `jarvis`, « connected ».
- « Full access » d'Orca désactivé par le réglage de Claude du kit : le bot passe seul en « Approuver pour moi ».
- Un « Terminé » de bot ne vaut rien sans preuve : vérifier le brouillon dans Gmail (ou la trace dans JARVIS) avant de le noter
  réussi dans la comparaison.
- Fin de l'essai : QCM (garder OpenBot, passer à Orca, garder les deux pour des besoins différents). Non retenu :
  `install.sh retirer --oui --compte` (skill `serveur-jarvis`) et jeton « Orca » suspendu dans JARVIS.

## Tenir cette skill

Dans le même commit que tout changement de son kit, de sa version épinglée, de ses bots ou de l'état de l'essai : cette skill et
`docs/orca.md` (journal daté). Après le verdict : la skill le dit, ou passe en « arrêté » (ce qui reste sur le serveur, comment le
remettre). Banc : `node essais/bancs.mjs skills`.
