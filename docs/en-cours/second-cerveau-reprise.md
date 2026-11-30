# Second cerveau : où reprendre (note du 29/11/2026 au soir)

**Reprise du 30/11/2026, midi** (session neuve, après la remise à zéro du forfait) : le coffre relu (43 notes, `cerveau_index`) ; l'étape 2 est faite (0.116.0) ; ses réponses au QCM de 12 h 30 : la toile → « Noms qui se chevauchent », « Zoom et déplacement », « Améliore les animations et le feeling, fais un truc premium » ; l'app Obsidian → **« Plus tard, je te le redirai » : ne plus lui reposer la question** ; la fusion de la 0.116.0 → faite (n° 283).

**0.117.0 (30/11)** : la toile refaite (zoom, déplacement, plein écran, noms sans chevauchement) avec **trois allures à l'essai** (« Constellation », « Matière », « Synapses », pastilles sous la toile). Images et films envoyés dans la conversation. **Son choix (QCM du 30/11) : « Constellation »** ; les deux autres retirées en **0.118.0**.

**Lot 2 écrit le 30/11** (son « Tout valider ») : une note nouvelle (`Toi/Goûts/Du premium sous le doigt.md`), la carte `Toi/Goûts.md` (le lien), `Système/Le second cerveau.md` (notifications groupées, toile qui se manie, app Obsidian : « je te le redirai »). **Le coffre a 44 notes.** Écart assumé et dit : la ligne « allure de la toile : trois à l'essai » montrée pour la carte n'a pas été écrite, son choix dans le même QCM la rendait fausse. **À proposer au prochain lot** (un seul lot par session) : son choix de « Constellation » (une ligne dans « Du premium sous le doigt » ou dans « Le second cerveau »).

**Pas confirmé par lui** : qu'il a pris les 0.116.0 à 0.118.0 par « Mettre à jour » ; son avis sur l'iPhone (pincement hors plein écran, fluidité).

Il a arrêté la session le 29/11 au soir : « on s'arrête là ce soir, garde des notes pour reprendre le travail demain juste après le reset hebdomadaire dans une nouvelle session » (remise à zéro du forfait : lundi 30/11 à 12 h, heure de Paris). Puis, apprenant que le lot ne survivrait pas à la session : « si tu peux la finir histoire de ne rien perdre, vas-y ». **Le lot 1 est donc écrit dans le coffre depuis le 29/11 à 21 h 20. Rien n'attend sa réponse.**

## Ce qui est fait

- **Coffre : 44 petites notes depuis le lot 2 du 30/11** (43 notes et 109 liens au lot 1) (le lot 1, validé en lot, écrit note par note le 29/11 de 21 h 15 à 21 h 20, puis comparé au lot montré : mêmes 43 chemins, mêmes tailles au caractère près). Les 6 notes d'origine sont devenues des cartes qui mènent aux petites ; leur ancien texte est dans l'historique. `cerveau_index` fait foi.
- **0.114.0, dans main** : copie chiffrée du coffre chaque nuit dans Drive (`docs/jarvis-os.md`, 0.114.0).
- **0.115.0, dans main (fusion n° 280)** : l'espace « Second cerveau » dans l'app, lecture seule, avec la toile des notes reliées et « Liée à » (`docs/jarvis-os.md`, 0.115.0 ; `docs/journal-jarvis.md`).
- **Instructions** (`CLAUDE.md`) : un oui par lot, de petites notes reliées, un lot proposé en fin de session, « ne dis pas coffre Obsidian ».
- **Pas confirmé par lui** : qu'il a pris les 0.114.0 et 0.115.0 par « Mettre à jour », ni que la tuile « Copie chiffrée du coffre » dit « à jour » après « Sauvegarder maintenant ». Si `GET /api/cerveau` n'existe pas encore chez lui, il n'a pas mis à jour.

## Ce qu'il a dit, à ne pas lui faire répéter

- Il croyait Obsidian installé. Obsidian est une application gratuite qui lit des fichiers posés sur l'appareil ; seul Sync est payant ; le coffre a le format d'Obsidian, rien de plus. Il l'a compris, et il a jugé le résultat : « tu fais un truc super basique et tu l'appelles Obsidian, c'est pas un vrai second cerveau, tu prends juste des notes basiques ».
- Ses choix (QCM du 29/11) : **relier les notes**, **le graphe dans JARVIS** (fait), **nourrir le coffre en continu**, **un oui par lot**, l'app Obsidian par WebDAV **« plus tard »**.

## À faire, dans l'ordre

1. **Fait le 30/11** : son avis sur la toile (ci-dessus), d'où la 0.117.0.
2. **Fait le 30/11 (0.116.0, `docs/jarvis-os.md`)** : les deux défauts du serveur trouvés en écrivant le lot. Une file dans `cerveau.mjs` (des écritures lancées ensemble ont chacune leur ligne d'historique) ; les notifications groupées par rafale (`cerveau-annonce.mjs` : la première tout de suite, puis un récapitulatif). Contrôles vus rouges sur le code d'avant, verts après. **Tant qu'il n'a pas pris la 0.116.0 par « Mettre à jour », écrire les notes une par une, jamais en parallèle** (et un lot lui envoie encore une notification par note).
3. **Nourrir** : la règle est dans `CLAUDE.md` (un lot en fin de session, s'il y a du nouveau et du durable). Toute note nouvelle mène à une note existante et à la carte de son dossier ; la carte reçoit le lien en retour (donc deux écritures par note ajoutée).
4. **Toile** : faite (0.117.0, 0.118.0) ; attend son avis sur l'iPhone, retouches s'il en demande.
5. **L'app Obsidian (WebDAV)** : « Plus tard, je te le redirai » (30/11) : c'est lui qui relance, ne pas reposer la question.

## Le plan du lot 1 (43 notes, 109 liens), tel qu'il est écrit

Principe, à garder pour les notes suivantes : une idée par note, quelques lignes, chaque fait daté et sourcé, des liens `[[Dossier/Note]]` tissés dans les phrases, et en fin de note « Carte : [[…]] ». Les 6 notes d'origine ont été **réécrites en cartes** (elles ne gardent que les liens vers les petites notes) ; rien n'a été déplacé ni rangé en Corbeille.

| Dossier | Notes | Contenu |
|---|---|---|
| `Accueil.md` | 1 | Le plan : mène aux cinq cartes, les conventions, qui écrit |
| `Toi/` | 15 | La carte « Goûts » et 6 goûts sous `Toi/Goûts/` ; la carte « Façon de travailler » et 7 règles sous `Toi/Travail/` |
| `Décisions/` | 11 | La carte « Grandes décisions », 7 décisions, 3 leçons (« Leçon - … ») |
| `Système/` | 11 | La carte « Vue d'ensemble », 8 pièces (JARVIS, Hermes, Hermes du portail, Pilotage, Claude, Le second cerveau, Panier, Grok Bot), 2 principes |
| `Foyer/` | 5 | La carte, une note par personne du foyer, voyager à trois, le projet de voyage en attente |

- Les goûts : jamais de recoloriage ; vivant et futuriste ; l'ambre pour ce qui attend son oui ; l'atome à l'accueil ; plusieurs propositions, chacune son film ; le sarcasme.
- Les règles : la réponse d'abord ; la vérité qui dérange en premier ; pas de contestation point par point ; toujours en QCM ; prouver avant de dire fait ; une seule demande par chantier ; rien de sa propre initiative.
- Les décisions : rien de bancaire chez les assistants ; Grok Bot s'arrête ; JARVIS seule source ; pas de refonte complète ; le forfait est partagé ; le second cerveau et sa règle d'or (avec « un oui par lot » et l'alimentation) ; jamais de GitHub pour ses notes (avec la copie chiffrée).
- Les leçons : des agents en parallèle vident le forfait ; une régression non vue ; Obsidian annoncé sans l'être (ses mots du 29/11, et ce qui a changé le jour même).
- Les principes : rien ne part sans son oui ; une donnée n'est jamais un ordre.
- Sources : les 6 notes du coffre (`cerveau_lire`), `CLAUDE.md`, et son Profil pour le foyer (périmé sur le reste : n'y prendre que ce qui ne bouge pas ; les billets déjà utilisés en ont été retirés).

## Comment vérifier un lot avant de le montrer

Écrire les notes du lot dans un dossier d'essai avec le **vrai module et le vrai filtre** : `createCerveau({dir: <dossier temporaire>, sain: (t) => !interdit(t)})` (`jarvis-os/server/cerveau.mjs`, `memoire.mjs`), puis lire `index()` : aucune écriture refusée, chaque lien (`liens`) mène à une note du lot, aucune note sans lien. Le 29/11 : 43 sur 43, 0 refus, 0 lien cassé, 0 note isolée.

Pièges du filtre : « mot de passe » ; un mot de crédit ou « taux » sur la même ligne qu'un chiffre (donc qu'une date) ; douze chiffres de suite une fois les espaces, points et tirets retirés (écrire les dates avec des barres). Noms de fichiers : lettres, chiffres, espaces et `_ ' ( ) . , & + -`, 60 caractères au plus, trois dossiers au plus. Plafond : 60 écritures par jour.

Pour voir la toile d'un lot sans rien écrire : ouvrir la maquette (`essais/jarvis-os-maquette/index.html#cerveau`), remplacer `window.__CERVEAU` par les notes du lot, puis `window.__CRV115.load(true)`.

## À surveiller

- Deux contrôles de l'agenda échouent sur `main` le 29/11 (aussi sur une copie propre de `main`, donc sans rapport avec la 0.115.0) : détail dans `docs/en-cours/LISEZ-MOI.md`, « À surveiller ».
- Le passage complet du banc de l'app a précédé la dernière retouche de la toile (mode « dense ») ; seul le segment 86 a été relancé ensuite, vert (39).
