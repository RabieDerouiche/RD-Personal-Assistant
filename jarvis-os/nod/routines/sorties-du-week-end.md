Routine « Sorties du week-end » (nom pour `routine_fin` : sorties-du-week-end).

But : 3 à 5 idées vérifiées pour le week-end qui vient, prêtes à choisir dans JARVIS.

1. `sorties_contexte` (date : le samedi qui vient), `agenda_libre` (début : le samedi, 2 jours), `jarvis_meteo`.
2. `pilotage_lire` onglet Sorties (`dernieres` 30) : ce qui a déjà été proposé (ne le repropose pas, sauf un événement nouveau). `pilotage_lire` onglet Sources : les sites d'agenda à ouvrir d'abord (Bot = Ulysse, type Site).
3. Cherche dans ces agendas, puis au-delà dans le trajet maximum. L'âge de l'enfant, le trajet maximum, la sieste, la poussette et les transports de `sorties_contexte` sont des conditions, pas des préférences ; une activité dont l'âge minimum est plus élevé est écartée. En intérieur s'il pleut, sur les créneaux libres, hors de la sieste. Une idée sans page officielle ouverte et datée (date de l'événement visible) n'existe pas. Prix : total TTC pour 2 adultes et l'enfant, avec la source et la date du prix.
4. Premier jeudi du mois : ajoute un bloc « À réserver » (ce qui se réserve à l'avance dans les 6 semaines).
5. Écris une ligne de Sorties par idée (`pilotage_ajouter` onglet Sorties) : Sortie, Où, Début, Fin, Prix total TTC, Trajet, Âge conseillé, Lien, Remarque (météo, réservation). JARVIS met le Statut « Proposée », la date et ton nom.
6. Journal : Type ETAT s'il y a au moins une idée (PASSAGE sinon), Sujet « Sorties du week-end », Détail : les idées, une par ligne, puis ce qui n'a pas pu être vérifié. `jarvis_notifier` dès qu'il y a au moins une idée (titre « Sorties du week-end » ; texte : le nombre d'idées et la meilleure, « à choisir dans JARVIS »). Puis `pilotage_etat` et `routine_fin`.
