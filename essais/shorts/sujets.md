# Réserve de sujets de Shorts

Avant d'en piocher un : `carnet.md` (déjà fait ? écarté ?). Un sujet tourné passe dans le carnet.

Où piocher le prochain sujet. Rien ici n'est vérifié : chaque fait, commande ou libellé se relit dans la documentation
officielle le jour de l'écriture (skill `shorts`, « Règles du format »), et la fréquence du problème se prouve par des
fils de praticiens avant d'écrire. La série vise tout le monde ; un Short peut viser un seul public (débutant, confirmé,
senior) ou un seul outil. Rien de notre installation : pas de serveur, d'adresse, de chemin réel ; un problème vécu ici
se raconte en général (« un agent sur un petit serveur »), jamais avec nos noms de machines ou de comptes.

Déjà faits (ne pas refaire tel quel) : `essais/shorts/README.md`, tableaux des quatre séries.

## Outils couverts

Claude Code, Nod (n8n Labs, agents hébergés chez soi), n8n, Hermes Agent, OpenBot, MausBot, Orca, Grok et les
assistants grand public (ChatGPT, Gemini, Claude), Grok Bot (système de plusieurs bots spécialisés, raconté de l'intérieur
sans détail d'installation), T3 Code, Antigravity et Gemini, Hark Pro ; les PWA ; les VPS. Instinct : l'assistant
qui vit dans WhatsApp, déjà suivi (la mémoire en garde l'avis). Muse et Dots : agents IA déjà évoqués avec lui ; ce qu'il
en sait est dans la mémoire, à relire (`memoire_rappeler`) avant tout script, pas à redécouvrir par une recherche.

## Sujets, par public

Public : D débutant, C confirmé, S senior. Source : « vécu » = problème rencontré dans ce dépôt (à raconter en général),
« web » = plainte fréquente à prouver par des fils.

| Sujet | Public | Problème → geste | Source |
|---|---|---|---|
| Nod : un agent qui tourne chez toi | C | on veut un agent toujours allumé sans payer une plateforme → l'héberger soi-même (Docker), ce qu'il faut prévoir (mémoire, disque, mises à jour) | vécu |
| Nod veut une clé d'API | C | Nod n'offre Claude que par clé d'API (vécu le 2/12, `docs/nod.md`) ; ses routines appellent Claude des dizaines de fois par passage → plafond du mois, arrêt à 5 $ par tâche, modèle léger pour les routines | vécu |
| Nod ou n8n : lequel pour quoi | D/C | les deux viennent de la même maison → workflow fixe contre agent qui décide ; un exemple de chaque | web |
| Les journaux qui remplissent le disque | C/S | un serveur plein sans raison visible → journaux de Docker bornés (taille, rotation) | vécu |
| Un service qui mange toute la mémoire | S | un agent fait tomber le serveur → plafond de mémoire par service (systemd `MemoryMax`, limites Docker) | vécu |
| Ton agent sur un VPS : fermer les portes | D/C | un petit serveur ouvert sur Internet → SSH par clé, pare-feu, rien d'exposé, accès par réseau privé (Tailscale) | vécu |
| Le VPS trop petit | D | l'agent rame ou plante → mesurer avant d'acheter plus gros (mémoire, cœurs), ce qui compte vraiment | vécu |
| PWA : l'appli qui garde l'ancienne version | C | après une mise à jour, l'iPhone affiche l'ancien écran → le service worker et son cache, forcer la nouvelle version | vécu |
| PWA : ton site sur l'écran d'accueil | D | une appli sans App Store → manifeste, icône, « Sur l'écran d'accueil » dans Safari | web |
| PWA : une page qui ne doit pas être en cache | S | une autre appli du même domaine prise dans le cache → exclure un chemin du service worker | vécu |
| Hermes Agent : choisir son modèle | D/C | un agent trop cher ou trop lent → modèle léger pour les routines, grand modèle pour le reste | web |
| Hermes Agent : un coffre pour les mots de passe | S | l'agent doit se connecter à un site → coffre d'identifiants, jamais le mot de passe dans la consigne | vécu |
| OpenBot : l'assistant qui envoie un mail sans toi | D/C | peur qu'il réponde à ta place → brouillon d'abord, envoi seulement après ton oui | vécu |
| OpenBot : des bots spécialisés plutôt qu'un seul | C | un assistant qui fait tout mal → un bot par métier (recherche, voyage, achats), chacun ses outils | vécu |
| MausBot / Orca : des bots qui se parlent | C/S | un bot en charge un autre et tout part de travers → qui a le droit de quoi, un chef qui confie, un exécutant sans accès sortant | vécu |
| Grok Bot : un système de bots raconté de l'intérieur | C | plusieurs bots qui se marchent dessus → un canal commun, une fiche par bot, une charte | vécu |
| Le bon agent au bon besoin | C/S | on garde un agent parce qu'il est déjà là → comparer besoin par besoin, regrouper si rien n'est perdu | vécu |
| T3 Code : Claude Code depuis l'iPhone | C | coder loin de l'ordinateur → piloter une session sur un serveur depuis le téléphone, par réseau privé | vécu |
| Antigravity : Gemini et Claude sur la même tâche | C | lequel choisir → même tâche, mêmes critères, on compare le résultat et le coût | vécu |
| Claude Code : la limite d'usage atteinte trop vite | D/C | la fenêtre de 5 heures vidée en une heure → agents en parallèle, contexte long ; `/usage`, un agent à la fois | vécu (série 1 : `fenetre`) |
| Claude Code : le mode auto, ce qu'il fait et ne fait pas | C | on croit qu'il autorise tout → ce qu'il bloque encore, comment revenir en manuel | web |
| Claude Code : une tâche longue qui reprend seule | S | la limite coupe le travail → sauvegarder l'étape, note de reprise, relance à la levée | vécu |
| Claude Code : des agents moins chers pour lire | C/S | une session lourde relit tout à chaque appel → la lecture confiée à un agent en lecture seule sur un petit modèle | vécu (série 1 : `eclaireur`) |
| Un secret collé dans le chat | D | mot de passe ou clé collé dans une conversation → le changer tout de suite, où mettre un secret à la place | web |
| Une clé d'API dans un dépôt public | C/S | clé poussée sur GitHub → la révoquer d'abord, puis nettoyer ; l'analyse de secrets de GitHub | web |
| L'agent qui dit « fait » sans preuve | D/C | il annonce une réussite qu'il n'a pas vérifiée → exiger la sortie de la commande | vécu (série 2 : `preuve`) |
| La page web qui donne des ordres | D | un contenu lu qui pilote l'assistant → ce qui est lu est une donnée | vécu (série 2 : `page`) |
| ChatGPT : la mémoire qui retient trop | D | il ressort un vieux détail → voir et effacer ce qu'il a retenu, chat temporaire | web |
| Grok : Grok dans X ou sur grok.com | D | mêmes réglages ? même historique ? → où se règle quoi | web, à vérifier |
| Hark Pro : un assistant de voyage | D | à documenter avant tout script (outil récent, peu de doc) | à vérifier |

## Ébauches de scripts

Quatre lignes chacune : accroche (outil nommé), contexte, geste, limite. À réécrire au moment de l'écriture, après la
recherche et la doc relue.

**Les journaux qui remplissent le disque** (C/S)
- Ton serveur est plein, et tu n'as rien installé de nouveau ?
- Docker garde tout ce que tes conteneurs écrivent, sans limite, tant que tu ne lui en donnes pas.
- Le geste : une taille maximale et un nombre de fichiers pour ses journaux, dans son fichier de réglages, à l'écran.
- Limite : ça vaut pour les conteneurs créés après ; les anciens se recréent.

**PWA : l'appli qui garde l'ancienne version** (C)
- Tu as mis à jour ton appli, et l'iPhone montre toujours l'ancienne ?
- Une PWA garde ses fichiers en cache grâce à son service worker ; tant qu'il ne change pas, rien ne change.
- Le geste : changer le nom du cache à chaque version, et prévenir l'appli quand une nouvelle version attend.
- Limite : l'utilisateur doit encore rouvrir l'appli une fois.

**Ton agent sur un VPS : fermer les portes** (D/C)
- Ton agent tourne sur un VPS à quelques euros, ouvert à tout Internet ?
- Un serveur neuf reçoit des tentatives de connexion dès les premières minutes.
- Le geste : connexion SSH par clé seulement, pare-feu fermé par défaut, et l'accès par un réseau privé.
- Limite : ça ne protège pas une clé d'API laissée dans un fichier lisible.

**OpenBot : l'assistant qui envoie un mail sans toi** (D/C)
- Ton assistant peut répondre à tes mails… mais doit-il le faire seul ?
- Un mail parti ne se rattrape pas, et un contenu lu peut lui dicter quoi écrire.
- Le geste : il écrit un brouillon, te le montre, et n'envoie qu'après ton oui.
- Limite : un oui distrait reste un oui ; relis le destinataire.

**Des bots qui se parlent** (C/S, MausBot, Orca, Grok Bot)
- Deux bots qui se confient du travail, et plus personne ne sait qui a fait quoi ?
- Un bot qui commande un autre hérite de ses accès, et une erreur se propage.
- Le geste : un chef qui confie, des exécutants aux droits limités, un journal commun signé par chacun.
- Limite : plus il y a de bots, plus il y a de consignes à tenir à jour.

**Nod ou n8n : lequel pour quoi** (D/C)
- Nod et n8n viennent de la même maison… mais ne font pas la même chose.
- Un workflow suit des étapes fixes ; un agent choisit lui-même ses étapes.
- Le geste : une tâche qui se répète à l'identique va dans un workflow ; une tâche qui demande de juger va à l'agent.
- Limite : un agent coûte plus cher à chaque passage qu'un workflow fixe.

**Claude Code : une tâche longue qui reprend seule** (S)
- Claude Code s'arrête à la limite d'usage au milieu d'une longue tâche ?
- Sans trace écrite, la session suivante repart de zéro.
- Le geste : chaque étape finie est sauvegardée avec une note de reprise ; au réveil, il reprend là.
- Limite : une étape à moitié faite se refait.
