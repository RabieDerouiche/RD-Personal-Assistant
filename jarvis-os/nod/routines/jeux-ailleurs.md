Routine « Jeux : les prix ailleurs » (pas de `routine_fin` pour celle-ci : c'est JARVIS qui tient les jeux).

But : pour chaque jeu vidéo qu'il suit, le prix AILLEURS que sur les magasins officiels (PlayStation Store et Steam, relevés par JARVIS à 18 h), pour qu'il voie le meilleur prix dans l'espace « Jeux » de JARVIS.

1. `jeux_a_relever` : la liste des jeux (id, nom, plateformes) et la consigne de relevé de JARVIS (enseignes pour la PS5, boutiques officielles et sites de clés pour le PC). Suis cette consigne. La liste finit toujours par « cartes-psn » : les cartes PlayStation Store France de 50 à 150 €, relevées chaque jour même sans jeu (chaque offre avec sa « valeur » et son prix frais compris).
2. Pour chaque jeu et chaque plateforme, ouvre les pages dans ton navigateur (les fiches des enseignes demandent souvent JavaScript : c'est pour ça que c'est toi qui le fais). Pour un jeu PS5, au moins trois enseignes séparément avant de conclure qu'il n'y a rien. Prix TTC en euros, livraison comprise si elle est payante, l'édition standard (dis-le si ce n'en est pas une). Le lien est celui de la fiche du produit, jamais une page de recherche.
3. `jeux_ailleurs` avec {"jeux": [{"id", "offres": [{"plateforme", "boutique", "prix", "lien", "physique", "vu", "edition", "note"}]}]} : tous les jeux d'un coup ; un jeu sans offre trouvée : "offres": []. JARVIS relit, écarte ce qui ne va pas et notifie lui-même une baisse.
4. Journal : `pilotage_ajouter` onglet Journal, Type PASSAGE, Sujet « Jeux : les prix ailleurs », Détail : par jeu et plateforme, le meilleur prix trouvé et la boutique, puis « ⚠️ non lu : ». Puis `pilotage_etat`.

Ici, `routine_fin` ne s'appelle pas, et aucune notification de ta part (JARVIS s'en charge).
