# Le catalogue des vidéos

Une base de notes faite pour durer : des centaines ou des milliers de Shorts et, plus tard, des vidéos longues. Elle dit
ce qui a été fait, ce qui est gardé, ce qui est écarté et pourquoi, et ce qu'on en a appris. Elle sert à ne pas se
répéter et à ne pas reproposer un sujet écarté.

## Les principes

- **Une fiche par vidéo ou par idée** : `fiches/<id>.json`. Un fichier par fiche : un ajout ne touche à rien d'autre, et
  l'historique git montre qui a changé quoi, et quand.
- **Les données sont la seule source.** `../carnet.md` en est généré (`node catalogue/catalogue.mjs carnet`) et ne se
  modifie jamais à la main. Le banc refuse un carnet en retard sur les fiches.
- **Un schéma contrôlé** (`node catalogue/catalogue.mjs valider`, banc `shorts-catalogue`) : statuts et champs connus,
  raison obligatoire pour un écarté, fichiers cités présents, historique cohérent.
- **On ne supprime pas une fiche** : un sujet abandonné passe en `ecarte` avec sa raison. C'est ce qui empêche de le
  reproposer.
- **Un id ne change pas** : il est cité par `voir_aussi`, les leçons et les scripts. Il est court, en minuscules, avec des
  tirets, et dit le sujet (`docker-journaux-disque-plein`), pas la série.
- **Rien de personnel** : le dépôt est public. Les avis du propriétaire, mot pour mot, vont dans la mémoire
  (`memoire_retenir`) ; la fiche ne garde que le statut et une raison technique (« geste évident », « trop spécifique »).
- **Rien de notre installation** : un problème vécu se raconte en général, sans nom de machine, de compte ou d'adresse.

## Une fiche

| Champ | Contenu |
|---|---|
| `id`, `format` | identifiant stable ; `short` ou `video` |
| `titre`, `sujet` | le titre de travail ; le sujet en une ligne |
| `probleme`, `geste` | la situation qui coince ; ce que le spectateur refait chez lui |
| `outils`, `public` | les outils montrés ; D débutant, C confirmé, S senior (un ou plusieurs) |
| `origine` | `vecu` (rencontré ici), `web` (plainte fréquente à prouver), `a-verifier` |
| `serie`, `statut`, `raison` | la série (ou `null`) ; le statut ci-dessous ; pourquoi ce statut |
| `fichiers` | chemins depuis `essais/shorts/` : `script`, `film`, `base` (script d'origine gardé à côté) |
| `ebauche` | quelques lignes de script pour une idée |
| `voir_aussi` | ids voisins (variante, film qui a déjà traité un sujet proche) |
| `historique` | chaque changement de statut : date, statut, note ; le dernier statut est le statut courant |
| `lot`, `publications`, `mesures` | à la sortie : le lot ; où et quand (plateforme, date, adresse) ; les chiffres relevés (vues, rétention) |

Statuts : `idee` → `brouillon` → `base` ou `a-remonter` → `pret` → `publie` ; à tout moment `ecarte`. `essai` désigne ce
qui a servi à tester le format.

## Les gestes du quotidien

```
node catalogue/catalogue.mjs cherche docker disque plein     # avant de proposer un sujet : déjà fait ? écarté ?
node catalogue/catalogue.mjs nouvelle pwa-hors-ligne La PWA qui ne marche pas hors ligne
node catalogue/catalogue.mjs statut telegram pret retouché et rendu
node catalogue/catalogue.mjs liste statut=base
node catalogue/catalogue.mjs liste outil=Nod
node catalogue/catalogue.mjs valider
```

`nouvelle` et `statut` régénèrent le carnet. Si on modifie une fiche à la main, il faut lancer `carnet` ensuite.

## Le cycle d'une série

1. **Avant** : on lit le carnet et on cherche chaque sujet envisagé. Les bases passent d'abord, puis `a-remonter`, puis
   les idées.
2. **On écrit** : la fiche passe en `brouillon`, avec `fichiers.script` et `fichiers.film`. Avant de retoucher une base,
   on copie une fois son script dans `hyper/scripts/bases/`.
3. **Après son avis** : un `statut` par film, avec sa raison, et une leçon dans `lecons.json` pour chaque chose apprise
   (texte, pourquoi, vue sur, date). Son avis mot pour mot va dans la mémoire. Tout part dans le commit de la série.
4. **À la sortie** : `lot`, puis `publications`, puis `mesures`. La sortie se fait par lots.

## Les outils qu'on peut traiter

Claude Code, Nod, n8n, Hermes Agent, OpenBot, MausBot, Orca, Grok et les assistants grand public (ChatGPT, Gemini,
Claude), Grok Bot (un système de bots raconté de l'intérieur, sans détail d'installation), T3 Code, Antigravity et
Gemini, Hark Pro, Instinct ; les PWA ; les VPS. Pour un outil qu'on utilise, on lit d'abord sa doc, sa skill et la
mémoire, et on part du vécu. Pour Muse et Dots, ce qu'on en sait est dans la mémoire.

## Quand ça grandit

- Au-delà de quelques milliers de fiches, ou pour des requêtes croisées (mesures par outil, par public), on charge les
  fiches dans SQLite au moment de la requête. Les fichiers restent la source, et rien n'est à migrer.
- Un champ nouveau s'ajoute dans `CHAMPS` (`catalogue.mjs`) et dans le tableau ci-dessus, dans le même commit, avec
  son contrôle s'il a des valeurs fermées.
