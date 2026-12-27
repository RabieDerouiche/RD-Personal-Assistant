/* Faux connecteurs pour tester la page hors de Claude : données d'exemple, en-têtes réels de Pilotage. */
(() => {
  const SCEN = window.__SCEN || {};
  const calls = (window.__calls = []);
  const p2 = (n) => String(n).padStart(2, '0');
  const fr = (d) => p2(d.getDate()) + '/' + p2(d.getMonth() + 1) + '/' + d.getFullYear();
  const isoD = (d) => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
  const D = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d; };
  const at = (n, h, m) => { const d = D(n); d.setHours(h, m || 0, 0, 0); return d; };
  const stamp = (d) => fr(d) + ' ' + p2(d.getHours()) + 'h' + p2(d.getMinutes());

  const G = {};
  G['À toi'] = [
    ['Ce qui attend ta réponse', '8 en attente'], ['Calculé : ne rien saisir ici.'],
    ['Depuis le', 'Bot', 'Sujet', "Ce qu'on attend de toi"],
    [fr(D(-4)), 'Iris', 'Passeport', 'À faire : Prendre rendez-vous au consulat | Pourquoi : il expire dans 7 mois | Si non : pas de voyage en mars | Temps : 10 min | Avant le : ' + fr(D(16)) + ' | Lien : https://example.org/rdv'],
    [fr(D(-2)), 'Chronos', 'CRA client semaine du ' + fr(D(-5)).slice(0, 5), 'Oui/Non : Je soumets le CRA de la semaine du ' + fr(D(-5)).slice(0, 5) + ' (4 jours) ? | Pourquoi : il part vendredi à midi | Si oui : il est envoyé au portail | Si non : je te redemande lundi | Conseil : Oui | Temps : 1 min'],
    [fr(D(-2)), 'Kairos', 'Robot cuiseur', 'Choix : Quel vendeur pour le robot cuiseur ? | Options : Vendeur officiel / Grande enseigne / Attendre | Pourquoi : même prix chez deux vendeurs'],
    [fr(D(-1)), 'Iris', 'Relance syndic', 'Brouillon : La relance au syndic est prête | Lien : https://mail.google.com/mail/#drafts?compose=DRAFT1 | Pourquoi : sans réponse depuis 10 jours'],
    [fr(D(-1)), 'Iris', 'Attestation', "Brouillon : Demande d'attestation prête | À : agence@example.org | Objet : Demande d'attestation | Texte : Bonjour, pouvez-vous m'envoyer l'attestation ? Merci."],
    [fr(D(-2)), 'Argus', 'Installation', 'Ton oui dans le chat de Argus : appliquer les 3 routines. Phrase : Oui, applique les routines.'],
    [fr(D(-2)), 'Argus', 'Skill registre', 'Ton oui dans le chat de Argus : mettre le skill à jour. Phrase : Oui, mets le skill à jour.'],
    [fr(D(-1)), 'Ulysse', 'Routines d\'Ulysse', 'Ton oui dans le chat de Ulysse : ma description dit « une seule routine ». Phrase : Oui, crée ta routine Sonnette Ulysse sur l\'alias ulysse.'],
    [fr(D(-3)), 'Ulysse', 'Dates du voyage', 'Quelles dates préfères-tu pour le voyage ?'],
    [fr(D(-1)), 'Iris', 'Date du bail', "À faire : Retrouve la date de début du bail pour l'assureur | Pourquoi : il la demande pour le contrat habitation | Conseil : retrouver cette date sur l'un de ces deux documents | Temps : 5 min"],
    /* 18/11/2026 : brouillon lié à son dossier (une seule carte), demande dépassée, offre terminée dans le texte, décision liée à une fermeture de crèche */
    [fr(D(0)), 'Iris', 'Résiliation StreamPlus', 'Envoyer la relance préparée dans tes brouillons Gmail (fil StreamPlus)'],
    [fr(D(-6)), 'Iris', 'Offre de bienvenue', "À faire : Activer l'offre de bienvenue | Avant le : " + fr(D(-2))],
    [fr(D(-5)), 'Iris', 'Formulaire de la mutuelle', 'À faire : Renvoyer le formulaire signé | Avant le : ' + fr(D(-1))],
    [fr(D(0)), 'Chronos', 'CRA client', 'Ton oui dans le chat de Chronos : '],
    [fr(D(-1)), 'Iris', "Rachat de l'abonnement", "À faire : Offre Alpha terminée le " + fr(D(-3)) + " (simulation non connue). Simuler chez Beta (offre jusqu'au " + fr(D(12)) + ')'],
    [fr(D(0)), 'Iris', 'Garde pendant la fermeture de la crèche le ' + fr(D(60)), "Choix : Qui garde l'enfant ? | Options : Toi / Ton épouse / Partage | Avant le : " + fr(D(45))]
  ];
  G['Échéances'] = [
    ['Date', 'Sujet', 'Domaine', 'Rappels', 'Statut', 'Bot', 'Remarque', 'Nature'],
    [fr(D(60)), "Fermeture de la crèche (vacances d'hiver)", 'Famille', "3 mois, 1 mois, 1 semaine avant, vendredi d'avant", 'À venir', 'Iris', 'Source : mail de la crèche', 'Date à retenir'],
    [fr(D(-3)), "Fin de l'offre de lancement", 'Achats', '3 jours avant', 'À venir', 'Kairos', 'Offre vue chez le fabricant', 'Offre'],
    [fr(D(-2)), "Envoyer l'attestation à l'école", 'Famille', '', 'À venir', 'Iris', 'Demandée par la directrice', 'À faire par moi'],
    [fr(D(6)), 'Rendez-vous notaire (14h30)', 'Famille', '', 'À venir', 'Iris', 'Événement important ajouté depuis la page', 'Date à retenir'],
    [fr(D(0)), 'Rendez-vous médecin', 'Famille', '', 'À venir', 'Iris', 'Cabinet du centre', 'Date à retenir'],
    [fr(D(2)), 'CRA client de la semaine', 'Travail', '', 'À venir', 'Chronos', 'Saisie sur le portail', "Un bot s'en occupe"],
    [fr(D(3)), 'Relancer la résiliation', 'Contrats', '', 'À venir', 'Iris', 'Si rien reçu', 'Un bot suit'],
    [fr(D(13)), 'Black Friday', 'Achats', '', 'À venir', 'Kairos', 'Offres à surveiller', 'Offre'],
    [fr(D(13)), 'Robot Alpha : offre de lancement', 'Achats', '', 'À venir', 'Kairos', 'cadeau officiel', 'Offre'],
    [fr(D(40)), "Fin de validité de l'attestation d'assurance", 'Papiers', '', 'À venir', 'Iris', 'À renouveler', 'Fin de validité'],
    [fr(D(20)), 'Veille prêt personnel', 'Achats', '', 'À venir', 'Kairos', 'Fourchette arrondie seulement.', ''],
    [fr(D(-10)), 'Ancienne échéance', 'Famille', '', 'Fait', 'Iris', 'x', 'À faire par moi'],
    ['', 'Sans date', 'Famille', '', 'À venir', 'Iris', 'x', '']
  ];
  G['Dossiers'] = [
    ['Dossier', 'Statut', 'Prochaine étape', 'Échéance', 'En attente de', 'Dernier contact', 'Références et contexte', 'Bot', 'Mis à jour le', 'Pour Rabie'],
    ['Dégât des eaux', 'En attente', 'Attendre la réponse du syndic', '', 'Syndic Dupont', fr(D(-12)), 'Contact : gestion@syndic-dupont.example ; réf 123', 'Iris', fr(D(-12)), ''],
    ['Facture sans TVA', 'En attente', 'Recevoir la facture corrigée', fr(D(6)), 'le support', fr(D(-4)), '', 'Iris', fr(D(-4)), ''],
    ['Ancien dossier', 'Clos', 'x', '', 'la mairie', fr(D(-30)), '', 'Iris', fr(D(-30)), ''],
    ['Relance syndic', 'En attente', 'Envoyer la relance', fr(D(5)), 'Rabie', fr(D(-10)), '', 'Iris', fr(D(-1)), 'Pourquoi : sans réponse | Si oui : la relance part'],
    ['Résiliation StreamPlus', 'En attente', 'Envoyer la relance préparée dans tes brouillons Gmail (fil StreamPlus)', fr(D(0)), 'Rabie', fr(D(-19)), 'Ticket #4521 ; résiliation demandée ; aucune confirmation écrite depuis l\'accusé de réception ; brouillon de relance créé dans le fil Gmail.', 'Iris', fr(D(0)),
      "Brouillon. Pourquoi : StreamPlus n'a envoyé que l'accusé de réception automatique | Si oui : StreamPlus confirme la résiliation | Si non : pas de preuve écrite | Déjà prêt : brouillon de relance dans le fil « Votre demande a bien été reçue » de StreamPlus, dans tes brouillons Gmail | Conseil : l'envoyer aujourd'hui | Temps : 1 minute"]
  ];
  G['Prix'] = [
    ["Remise qui déclenche l'alerte Bon prix", '10%', 'Source'], [],
    ['Produit', 'Prix de référence (€)', 'Seuil Achat (€)', 'Seuil Bon prix (€)', "Autre condition d'achat", 'Vendeurs autorisés', 'Remarque', 'Dernier prix TTC (€)', 'Relevé le', 'Où (vendeur et lien)', 'Statut', 'Prix payé TTC (€)', 'Acheté le'],
    ['Robot Alpha X7', '1 599,00', '1 449,00', '1 439,10', "cadeau officiel d'au moins 100 €", 'Marque Alpha', 'Priorité', '1 449,00', stamp(at(-1, 17, 2)), 'Marque Alpha https://example.org/x7', 'Suivi', '', ''],
    ['Aspirateur Beta V9 Absolute', '749', '599', '674', '', 'Marque Beta, Darty, Boulanger', '', '', '', '', 'Suivi', '', ''],
    ['Aspirateur Beta V9 Submarine', '849', '679', '764', '', 'Marque Beta, Darty', '', '799', stamp(at(-1, 17, 5)), 'Darty', 'Suivi', '', ''],
    ['Jeu Gamma PS5 Standard', '79,99', '60', '72', '', 'Boulanger, Leclerc', '', '79,99', stamp(at(-1, 0, 15)), 'Boulanger', 'Suivi', '', ''],
    ['Casque audio', '399', '299', '359', '', 'Fnac', '', '289', stamp(at(-20, 10, 0)), 'Fnac', 'Acheté', '289', fr(D(-19))],
    ['Lecteur enfant', '99', '79', '89', '', 'Fnac', '', '', '', '', "En pause jusqu'au 23/11", '', '']
  ];
  /* 0.166.0 : les ordres de l'Assistant d'OpenBot (même forme que GET /api/ordres-ob ; données inventées) */
  window.__ORDRES_OB = {ordres: [
    {id: 'o3', at: Date.now() - 20 * 60e3, par: 'OpenBot', type: 'routine', quoi: 'routine « prix-suivis » en pause', annulable: true, annule: 0},
    {id: 'o2', at: Date.now() - 3 * 3600e3, par: 'OpenBot', type: 'routine', quoi: 'routine « veille-ia » lancée', annulable: false, annule: 0},
    {id: 'o1', at: Date.now() - 26 * 3600e3, par: 'OpenBot', type: 'jeu', quoi: 'jeu « Jeu Gamma » suivi', annulable: false, annule: Date.now() - 25 * 3600e3}],
    rappels: [{id: 'r1', texte: 'Appeler la crèche', quand: Date.now() + 5 * 3600e3}]};
  /* 0.164.0 : les versions des agents (même forme que GET /api/versions ; données inventées) */
  window.__VERSIONS = {verifieLe: Date.now() - 2 * 3600e3, agents: [
    {id: 'openbot', nom: 'OpenBot', depot: 'nightly-labs/openbot', installee: '0.85.0', derniere: '0.86.0', le: '2026-12-06T09:00:00Z', url: 'https://github.com/nightly-labs/openbot/releases/tag/v0.86.0',
      notes: ['Dictée plus rapide sur iPhone', 'Les compétences se partagent entre agents', 'Les routines montrent leur prochain passage'], aJour: false, erreur: '', verifieLe: Date.now() - 2 * 3600e3,
      nouvelles: [{version: '0.86.0', le: '2026-12-06T09:00:00Z', url: 'https://github.com/nightly-labs/openbot/releases/tag/v0.86.0', notes: ['Dictée plus rapide sur iPhone', 'Les compétences se partagent entre agents', 'Les routines montrent leur prochain passage']}]},
    {id: 'nod', nom: 'Nod', depot: 'n8n-io/nod', installee: '0.10.6', derniere: '0.10.6', le: '', url: 'https://github.com/n8n-io/nod/releases/tag/nod-v0.10.6', notes: [], nouvelles: [], aJour: true, erreur: '', verifieLe: Date.now() - 2 * 3600e3},
    {id: 'hermes', nom: 'Hermes', depot: 'NousResearch/hermes-agent', installee: '0.23.3', derniere: '0.23.3', le: '', url: 'https://github.com/NousResearch/hermes-agent/releases', notes: [], nouvelles: [], aJour: false, erreur: 'GitHub a répondu 403 (limite d’appels)', verifieLe: Date.now() - 2 * 3600e3}]};
  /* 0.177.0 : la suite d'une demande de mise à jour (banc : __SCEN.versionsSuite) : prête pour OpenBot, pas installée pour Hermes (avec la raison), demandée sans suite pour Nod */
  if (SCEN.versionsSuite) { const V = window.__VERSIONS.agents, t = Date.now();
    V[0].demande = {version: '0.86.0', at: t - 20 * 3600e3, suite: {etat: 'prete', at: t - 3600e3, texte: 'Relue (rien de nouveau dans les scripts lancés en root), banc du kit 76 sur 76, fusionnée : elle attend ton oui dans la session « Serveur JARVIS ».'}};
    Object.assign(V[1], {derniere: '0.10.9', aJour: false, nouvelles: [{version: '0.10.9', le: '', url: 'https://github.com/n8n-io/nod/releases/tag/nod-v0.10.9', notes: []}], demande: {version: '0.10.9', at: t - 2 * 3600e3, suite: null}});
    Object.assign(V[2], {derniere: '0.23.6', erreur: '', nouvelles: [{version: '0.23.6', le: '', url: 'https://github.com/NousResearch/hermes-agent/releases', notes: []}], demande: {version: '0.23.6', at: t - 20 * 3600e3, suite: {etat: 'refusee', at: t - 7200e3, texte: 'Pas installée aujourd’hui : la version change le lancement du portail, à relire avant le CRA de vendredi.'}}}); }
  /* 0.163.0 : un produit proposé par le bot Achats d'OpenBot (banc : __SCEN.prixProposes) */
  if (SCEN.prixProposes) G['Prix'].push(['Bouilloire Delta K2', '89', '69', '79', '', 'Darty, Fnac', 'Proposé par Achats · Remplace la vieille bouilloire', '84,90', '', 'Darty https://example.org/k2', 'Proposée', '', ''],
    ['Aspirateur Beta V9 Proposé', '700', '600', '650', '', 'Fnac', 'Proposé par Achats', '', '', '', 'Proposée', '', '']);
  G['Relevés'] = [
    ['Date et heure', "Produit (nom exact de l'onglet Prix)", 'Vendeur', 'Prix total TTC livré (€)', 'Lien', 'Bot', 'Remarque (offre, cadeau, paiement en plusieurs fois, rupture)'],
    [stamp(at(-58, 17, 0)), 'Robot Alpha X7', 'Marque Alpha', '1 599,00', '', 'Kairos', ''],
    [stamp(at(-50, 17, 0)), 'Robot Alpha X7', 'Marque Alpha', '1 599,00', '', 'Kairos', ''],
    [stamp(at(-43, 17, 0)), 'Robot Alpha X7', 'Boutique Alpha Paris', '1 549,00', '', 'Kairos', ''],
    [stamp(at(-36, 17, 0)), 'Robot Alpha X7', 'Marque Alpha', '1 599,00', '', 'Kairos', ''],
    [stamp(at(-29, 17, 0)), 'Robot Alpha X7', 'Marque Alpha', '1 529,00', '', 'Kairos', 'offre de rentrée'],
    [stamp(at(-22, 17, 0)), 'Robot Alpha X7', 'Marque Alpha', '1 499,00', '', 'Kairos', ''],
    [stamp(at(-15, 17, 0)), 'Robot Alpha X7', 'Marque Alpha', '1 549,00', '', 'Kairos', ''],
    [stamp(at(-8, 17, 0)), 'Robot Alpha X7', 'Marque Alpha', '1 599,00', '', 'Kairos', ''],
    [stamp(at(-40, 17, 6)), 'Aspirateur Beta V9 Absolute', 'Darty', '749', '', 'Kairos', ''],
    [stamp(at(-26, 17, 6)), 'Aspirateur Beta V9 Absolute', 'Boulanger', '729', '', 'Kairos', ''],
    [stamp(at(-12, 17, 6)), 'Aspirateur Beta V9 Absolute', 'Darty', '719', '', 'Kairos', ''],
    [stamp(at(-33, 17, 5)), 'Aspirateur Beta V9 Submarine', 'Darty', '849', '', 'Kairos', ''],
    [stamp(at(-19, 17, 5)), 'Aspirateur Beta V9 Submarine', 'Marque Beta', '829', '', 'Kairos', ''],
    [stamp(at(-30, 0, 15)), 'Jeu Gamma PS5 Standard', 'Leclerc', '69,99', '', 'Kairos', ''],
    [stamp(at(-16, 0, 15)), 'Jeu Gamma PS5 Standard', 'Boulanger', '74,99', '', 'Kairos', ''],
    [stamp(at(-1, 17, 2)), 'Robot Alpha X7', 'Marque Alpha', '1 449,00', '', 'Kairos', 'cadeau'],
    [stamp(at(-1, 17, 6)), 'Aspirateur Beta V9 Absolute', 'Darty', '699', '', 'Kairos', '']
  ];
  G['Voyages'] = [
    ['Projet', 'Statut', 'Qui part', 'Dates', 'Trajets', 'Budget maximum TTC (€)', 'Ce qui attend', 'En attente de', 'Bot', 'Récap (lien Drive)', 'Mis à jour le'],
    ['Tunisie Aïd 2027', 'Dates', 'Toute la famille', 'Autour de l\'Aïd. Proposition de Claude : aller le 05/03/2027, retour le 20/03/2027', 'Rabie : Paris - Tunis (aller-retour) ; Famille : Paris - Tunis (aller simple)', '2 500', 'Rabie valide les dates ; Vérifier les passeports. Poser les congés', 'Rabie', 'Ulysse', '', fr(D(-2))],
    ['Lisbonne', 'Options', 'En couple', 'du 10/04/2027 au 13/04/2027', '', '900', 'Choisir le vol', 'Rabie', 'Ulysse', '', fr(D(-2))],
    ['Vieux projet', 'Abandonné', 'x', '', '', '', '', '', 'Ulysse', '', '']
  ];
  G['Options voyage'] = [
    ["Projet (nom exact de l'onglet Voyages)", 'Type', 'Option (détail exact : compagnie, horaires, bagages ; hôtel, note, chambre)', 'Prix total TTC (€)', 'Relevé le', 'Source (lien)', 'Statut', 'Raison ou remarque', 'Bot'],
    ['Lisbonne', 'Vol', 'TAP 10h05-11h40, bagage cabine', '310', fr(D(-2)), 'https://example.org/v1', 'Proposée', 'Direct, horaires pratiques', 'Ulysse'],
    ['Lisbonne', 'Vol', 'Transavia 6h10-7h45, bagage cabine', '240', fr(D(-2)), 'https://example.org/v2', 'Proposée', 'Moins cher, très tôt', 'Ulysse'],
    ['Lisbonne', 'Hébergement', 'Hôtel Baixa 4 étoiles, 8,9/10', '420', fr(D(-2)), 'https://example.org/h1', 'Proposée', 'Centre', 'Ulysse']
  ];
  G['Canal'] = [
    ['Date', 'De', 'Pour', 'Type', 'Message', 'Statut', 'Réponse', 'Objet'],
    [fr(D(-4)), 'Claude', 'Argus', 'Installation', 'Installe le socle.', 'Fait', 'Fait.', ''],
    [fr(D(-4)), 'Argus', 'Claude', 'Question technique', 'Peux-tu confirmer le format de la colonne Nature ?', 'À faire', '', ''],
    [fr(D(-3)), 'Rabie', 'Iris', 'Info', 'Le syndic a appelé.', 'Fait', 'Dossier mis à jour.', ''],
    [fr(D(-2)), 'Argus', 'Rabie', 'Installation', 'Appliquer les 3 routines.', 'Attend ton oui', 'Il reste 3 routines. Phrase : Oui, applique les routines.', ''],
    [fr(D(-2)), 'Argus', 'Rabie', 'Skill registre', 'Mettre le skill à jour.', 'Attend ton oui', 'Phrase : Oui, mets le skill à jour.', ''],
    [fr(D(-1)), 'Claude', 'Ulysse', 'Routines d\'Ulysse', 'Crée ta routine Sonnette Ulysse (oui d\'avance, routine conforme à ta fiche).', 'Attend ton oui', 'Ma description dit « une seule routine ». Phrase : Oui, crée ta routine Sonnette Ulysse sur l\'alias ulysse.', ''],
    [fr(D(-2)), 'Claude', 'Iris', 'Routine', 'Applique la section L de ta fiche.', 'À faire', '', ''],
    [fr(D(-2)), 'Claude', 'Ulysse', 'Routine', 'Applique le paragraphe Onglet Sorties.', 'À faire', '', ''],
    [fr(D(-1)), 'Rabie', 'Kairos', 'Ordre à Kairos', 'Vérifie maintenant le prix du Robot Alpha X7.', 'À faire', '', 'Prix : Robot Alpha X7'],
    [fr(D(-1)), 'Rabie', 'Kairos', 'Ordre à Kairos', 'Relève Jeu Gamma.', 'Fait', 'Jeu Gamma : 79,99 € chez Boulanger.', 'Prix : Jeu Gamma PS5 Standard'],
    [fr(D(-1)), 'Rabie', 'Ulysse', 'Ordre à Ulysse', 'Propose des périodes.', 'À faire', '', 'Voyage : Tunisie Aïd 2027'],
    [fr(D(-1)), 'Rabie', 'Chronos', 'Via chat', 'Où en est le CRA ?', 'Fait', 'Préparé.', ''],
    [fr(D(-1)), 'Iris', 'Rabie', 'Relance syndic', 'Brouillon prêt.', 'À faire', '', ''],
    [fr(D(-1)), 'Rabie', 'Chronos', 'Rattrapage', 'CRA de la semaine, transmise par Claude.', 'À faire', '', ''],
    [fr(D(-1)), 'Rabie', 'Athéna', 'Rattrapage', 'Veille du lundi.', 'À faire', '', '']
  ];
  G['Routines'] = [
    ['Bot', 'Routine', 'Déclencheur', 'Moment', 'But', 'Message à Rabie', 'État'],
    ['Iris', 'Veille du matin', 'Horaire', 'Lun-ven 7h30', 'x', 'x', 'En place'],
    ['Iris', 'Sonnette Jarvis', 'Mail', "À l'arrivée", 'x', 'x', 'En place'],
    ['Chronos', 'CRA client', 'Horaire', 'Ven 12h', 'x', 'x', 'En place'],
    ['Kairos', 'Prix suivis', 'Horaire', 'Dim 17h', 'x', 'x', 'En place'],
    ['Ulysse', 'Sorties du week-end', 'Horaire', 'Jeu 19h', 'x', 'x', 'À créer'],
    ['Athéna', 'Digest IA du lundi', 'Horaire', 'Lun 9h', 'x', 'x', 'En place'],
    ['Argus', 'Supervision', 'Horaire', 'Lun, mer, ven 8h44', 'x', 'x', 'En place']
  ];
  const lastSign = SCEN.active ? at(0, new Date().getHours(), Math.max(0, new Date().getMinutes() - 20)) : at(-1, 0, 20);
  const nextP = (n, h, m, lab) => stamp(at(n, h, m)) + ' (' + lab + ')';
  G['État'] = SCEN.active ? [
    ['Bot', 'Dernier passage', "Ce que j'ai fait", 'Prochain passage', 'Dernier tour de Gmail'],
    ['Iris', stamp(lastSign), 'Veille faite', nextP(2, 7, 30, 'Veille du matin'), stamp(lastSign)],
    ['Chronos', stamp(at(-1, 12, 0)), 'CRA préparé', nextP(6, 12, 0, 'CRA client')],
    ['Kairos', stamp(at(-1, 17, 0)), 'Prix relevés', nextP(1, 17, 0, 'Prix suivis')],
    ['Ulysse', stamp(at(-2, 19, 0)), 'Idées', nextP(5, 19, 0, 'Sorties')],
    ['Athéna', stamp(at(-5, 9, 0)), 'Digest', nextP(2, 9, 0, 'Digest')],
    ['Argus', stamp(at(-1, 8, 44)), 'Supervision', nextP(2, 8, 44, 'Supervision')]
  ] : [
    ['Bot', 'Dernier passage', "Ce que j'ai fait", 'Prochain passage', 'Dernier tour de Gmail'],
    ['Iris', stamp(at(-1, 0, 15)), 'Doublon repéré', nextP(-1, 7, 30, 'Veille du matin')],
    ['Chronos', fr(D(-2)) + ' 18:53', 'Renommage', fr(D(-1)) + ' 11:43 (CRA client)'],
    ['Kairos', fr(D(-1)) + ' 00:15', 'Relevé Jeu Gamma', fr(D(1)) + ' 16:57 (Prix suivis)'],
    ['Ulysse', fr(D(-2)) + ' 19:45', 'Bloc Voyages', fr(D(5)) + ' 19:13 (Sorties du week-end)'],
    ['Athéna', fr(D(-2)) + ' 18:52', 'Renommée', fr(D(2)) + ' 08:54 (Digest IA du lundi)'],
    ['Argus', stamp(at(-1, 0, 20)), 'Skill à jour', nextP(-1, 8, 44, 'Supervision')]
  ];
  G['Faits'] = [
    ['Domaine', 'Fait', 'Valeur', 'Mis à jour le', 'Source'],
    ['Foyer', 'Fille', 'Léa, née le 03/02/2023', fr(D(-9)), ''],
    ['Voyages', 'Vols', 'Directs de préférence', fr(D(-9)), ''],
    ['Voyages', 'Destinations envisagées', 'Japon (printemps), Sicile, Maroc (Marrakech, Essaouira)', fr(D(-9)), ''],
    ['Assistants', 'Sonnette Jarvis', 'bots+jarvis@mail.grokbot.com', fr(D(-3)), ''],
    ['Foyer', 'Père', 'Prénom Nom, anniversaire le ' + fr(D(4)).slice(0, 5) + ' (année non connue).', fr(D(-2)), '']
  ];
  if (SCEN.bells) G['Faits'].push(['Assistants', 'Sonnette Kairos', 'bots+kairos@mail.grokbot.com', '', ''], ['Assistants', 'Lien Grok Argus', 'https://grok.com/bots/abc123', '', ''], ['Assistants', 'Sonnette Pirate', 'x@evil.example', '', '']);
  if (SCEN.pauseUntil) G['Faits'].push(['Grok Bot', "Grok en pause jusqu'au", SCEN.pauseUntil, '', 'Jarvis']);
  /* 0.86.0 : Grok Bot arrêté (l'interrupteur de l'app) ; Hermes a ses routines et sa ligne d'État (données inventées) */
  if (SCEN.grokOff) {
    G['Faits'].push(['Grok Bot', 'Grok Bot arrêté le', fr(D(-1)), fr(D(-1)), 'Claude']);
    G['Routines'].push(['Hermes', 'Veille du matin', 'Horaire (serveur de JARVIS)', 'Lun-ven 7h40', 'x', 'x', 'En place'], ['Hermes', 'Semaine à venir', 'Horaire (serveur de JARVIS)', 'Dim 18h10', 'x', 'x', 'En place'], ['Hermes', 'Prix suivis', 'Horaire (serveur de JARVIS)', 'Dim 17h', 'x', 'x', 'En place']);
    G['État'].push(['Hermes', fr(D(0)) + ' 07:42', 'Veille du matin faite', fr(D(1)) + ' 07:40 (Veille du matin)', '']);
  }
  /* 0.93.0 : scénario « sujets » — un même sujet en plusieurs éléments (le dossier, des demandes venues du Canal, des échéances), et des faux
     amis qui doivent rester séparés (deux dossiers d'assurance). Tout est inventé : aucun montant, aucun organisme réel. */
  if (SCEN.sujets) {
    G['Dossiers'].push(
      ['Sinistre inondations (appartement)', 'En attente', "Déclarer le sinistre à l'assureur depuis son appli", fr(D(9)), 'Rabie', fr(D(-6)), 'Référence inventée 123', 'Iris', fr(D(-6)), "À faire : Déclarer le sinistre à l'assureur depuis son appli | Pourquoi : le syndic renvoie vers ton assurance | Temps : 15 min"],
      ['Rachat du crédit Prestimo (organisme Alpha)', 'En cours', "Attendre l'appel du conseiller", fr(D(4)), 'Organisme Beta (conseiller)', fr(D(-8)), '', 'Iris', fr(D(-7)), ''],
      ['Assurance habitation', 'En attente', "Envoyer l'attestation de l'ancien assureur", '', 'Rabie', fr(D(-3)), '', 'Iris', fr(D(-3)), "À faire : Envoyer l'attestation de l'ancien assureur | Pourquoi : le nouveau contrat l'attend"],
      ['Assurance auto', 'En attente', 'Choisir la formule', '', 'Rabie', fr(D(-3)), '', 'Iris', fr(D(-3)), 'Choix : Quelle formule ? | Options : Tiers / Tous risques | Pourquoi : le contrat se renouvelle bientôt'],
      ['Remboursement de la caution (ancien logement)', 'En cours', "Attendre la réponse du bailleur", '', 'Bailleur Delta', fr(D(-9)), '', 'Iris', fr(D(-9)), '']);
    G['À toi'].push(
      [fr(D(-6)), 'Iris', 'Sinistre inondations (appartement)', "Déclarer le sinistre à l'assureur depuis son appli"],
      [fr(D(-1)), 'Hermes', 'Devis du plombier', 'Oui/Non : Tu acceptes le devis du plombier ? | Pourquoi : il doit passer avant la fin du mois | Si oui : je confirme le passage | Si non : je demande un autre devis | Avant le : ' + fr(D(2))],
      [fr(D(-2)), 'Hermes', 'Offre de prêt Gamma (rachat Prestimo)', "Oui/Non : Je demande l'offre écrite à Gamma ? | Pourquoi : c'est la meilleure proposition reçue | Avant le : " + fr(D(3))],
      [fr(D(-1)), 'Hermes', 'Pièces pour le rachat du crédit Prestimo', 'À faire : Réunir les trois derniers justificatifs demandés | Pourquoi : le conseiller les demande avant son appel'],
      [fr(D(-3)), 'Iris', 'Assurance habitation', "Envoyer l'attestation de l'ancien assureur"],
      [fr(D(-3)), 'Iris', 'Assurance auto', 'Choisir la formule'],
      [fr(D(-1)), 'Hermes', "Attestation d'assurance", "À faire : Télécharger l'attestation d'assurance scolaire | Pourquoi : l'école la demande"]);
    G['Canal'].push(
      [fr(D(-1)), 'Hermes', 'Rabie', 'Devis du plombier', 'Oui/Non : Tu acceptes le devis du plombier ?', 'À faire', '', 'Sinistre inondations (appartement)'],
      [fr(D(-2)), 'Hermes', 'Rabie', 'Offre de prêt Gamma (rachat Prestimo)', "Oui/Non : Je demande l'offre écrite à Gamma ?", 'À faire', '', ''],
      [fr(D(-1)), 'Hermes', 'Rabie', 'Pièces pour le rachat du crédit Prestimo', 'À faire : Réunir les trois derniers justificatifs demandés', 'À faire', '', ''],
      [fr(D(-1)), 'Hermes', 'Rabie', "Attestation d'assurance", "À faire : Télécharger l'attestation d'assurance scolaire", 'À faire', '', '']);
    G['Échéances'].push(
      [fr(D(1)), "Relancer l'assureur (Sinistre inondations)", 'Logement', '', 'À venir', 'Iris', '', 'À faire par moi'],
      [fr(D(30)), "Passage de l'expert (sinistre inondations)", 'Logement', '', 'À venir', 'Iris', '', 'Date à retenir'],
      [fr(D(5)), "Fin de l'offre de prêt Gamma (rachat Prestimo)", 'Finances', '3 jours avant', 'À venir', 'Iris', '', 'Offre'],
      [fr(D(20)), "Renouvellement de l'assurance auto", 'Contrats', '', 'À venir', 'Iris', '', 'Fin de validité'],
      [fr(D(25)), "Assurance : point annuel", 'Contrats', '', 'À venir', 'Iris', '', 'Date à retenir'],
      [fr(D(8)), "Passage de l'expert (Dégât des eaux)", 'Logement', '', 'À venir', 'Iris', '', 'Date à retenir'],
      [fr(D(12)), 'Point sur le remboursement de la caution', 'Logement', '', 'À venir', 'Iris', '', 'À faire par moi']);
  }
  G['Papiers'] = [
    ['Document', 'Personne', 'Où il est (lien Drive, ou « papier »)', "Valable jusqu'au", 'Sert pour', 'Mis à jour le', 'Remarque'],
    ['Passeport', 'Rabie', 'papier, tiroir', fr(D(210)), 'voyage', '', ''],
    ['Attestation assurance', 'Foyer', 'https://drive.google.com/file/d/abc/view', fr(D(40)), 'école, bail', '', 'x'],
    ['Livret de famille', 'Foyer', 'papier', '', 'démarches', '', '']
  ];
  G['Tâches'] = [
    ['Ajoutée le', 'Tâche', 'Pour le', 'Statut', 'Remarque'],
    [fr(D(-3)), 'Appeler le plombier', fr(D(1)), 'À faire', ''],
    [fr(D(-3)), "Commander les photos d'identité", '', 'À faire', ''],
    [fr(D(-6)), 'Vieille tâche', '', 'Fait', '']
  ];
  G['Journal'] = [
    ['Date et heure', 'Bot', 'Type', 'Sujet', 'Détail'],
    [stamp(at(-9, 9, 0)), 'Athéna', 'ETAT', 'Digest', 'Envoyé.'],
    [stamp(at(-3, 18, 53)), 'Chronos', 'ETAT', 'Horaires', 'Passages à midi.'],
    [stamp(at(-3, 18, 52)), 'Athéna', 'ETAT', 'Renommage', 'Fait.'],
    [stamp(at(-2, 19, 45)), 'Ulysse', 'DECISION', 'Voyages', 'Bloc ajouté.'],
    [stamp(at(-1, 0, 15)), 'Kairos', 'ETAT', 'Relevé', 'Jeu Gamma relevé.'],
    [stamp(SCEN.active ? lastSign : at(-1, 0, 20)), 'Argus', 'ETAT', 'Skill', 'À jour.']
  ];
  if (SCEN.grokOff) {
    G['Journal'].push(
      [stamp(at(0, 9, 14)), 'Nod Web', 'PASSAGE', 'Veille IA', '5 points rendus dans Veille IA ; « Agent Exemple 2.0 » à essayer en premier.'],
      [stamp(at(-1, 18, 24)), 'Nod Web', 'PASSAGE', 'Jeux, les prix ailleurs', '3 jeux relevés chez les enseignes PS5 et boutiques PC ; aucune baisse sous le seuil.']);
  }
  /* 0.26.0 : scénario « newBots » — Plutus s'est inscrit dans Pilotage, et un bot que la page ne connaît pas (« Midas ») y a aussi ses lignes ;
     un nom qui n'est que dans le Canal (« Pegasus », bot supprimé) ne doit pas devenir un bot */
  if (SCEN.newBots) {
    G['État'].push(['Plutus', stamp(at(0, 8, 5)), 'Trois pistes de revenus étudiées', nextP(1, 8, 0, 'Point du matin')], ['Midas', stamp(at(-1, 21, 10)), 'Veille des appels d’offres', nextP(2, 21, 0, 'Veille')]);
    G['Routines'].push(['Plutus', 'Point du matin', 'Horaire', 'Lun-ven 8h', 'x', 'x', 'En place'], ['Plutus', 'Sonnette Plutus', 'Mail', "À l'arrivée", 'x', 'x', 'En place'], ['Midas', 'Veille', 'Horaire', 'Mar 21h', 'x', 'x', 'En place']);
    G['Canal'].push([fr(D(0)), 'Rabie', 'Plutus', 'Via chat', 'Cherche trois idées de revenus complémentaires compatibles avec mon emploi.', 'Fait', 'Trois pistes notées : le détail est dans mon chat.', ''],
      [fr(D(0)), 'Plutus', 'Rabie', 'Piste freelance', 'Oui/Non : Je prépare une offre de mission courte en .NET ? | Pourquoi : la piste la plus rapide à tester | Si oui : brouillon prêt demain | Si non : je passe à la suivante', 'À faire', '', ''],
      [fr(D(-1)), 'Rabie', 'Midas', 'Via chat', 'Surveille les appels d’offres de ma région.', 'En cours', 'Veille lancée.', ''],
      [fr(D(-9)), 'Claude', 'Pegasus', 'Premier export', 'Vieille ligne d’un bot supprimé.', 'Annulé', '', '']);
    G['Journal'].push([stamp(at(0, 8, 5)), 'Plutus', 'ETAT', 'Pistes de revenus', 'Trois pistes étudiées, une question posée dans le Canal.'], [stamp(at(-1, 21, 10)), 'Midas', 'ETAT', 'Veille', 'Deux appels d’offres repérés.']);
    G['Faits'].push(['Assistants', 'Sonnette Plutus', 'bots+plutus@mail.grokbot.com', '', '']);
    G['À toi'].push([fr(D(0)), 'Plutus', 'Piste freelance', 'Oui/Non : Je prépare une offre de mission courte en .NET ? | Pourquoi : la piste la plus rapide à tester | Si oui : brouillon prêt demain | Si non : je passe à la suivante']);
  }
  const wk = (() => { const d = new Date().getDay(); return d === 0 ? [-1, 0] : d === 6 ? [0, 1] : [6 - d, 7 - d]; })();
  G['Sorties'] = [
    ['Sortie', 'Où', 'Début', 'Fin', 'Prix total TTC (2 adultes et Léa)', 'Trajet', 'Âge conseillé', 'Lien', 'Statut', 'Proposée le', 'Bot', 'Remarque'],
    ["Boucle d'or (spectacle)", 'La Clef', fr(D(wk[0])), fr(D(wk[1])), '', '', '', '', 'Proposée', fr(D(-2)), 'Ulysse', 'À compléter'],
    ['Ferme pédagogique', 'Gally', fr(D(wk[0])), fr(D(wk[1])), '24', '25 min en voiture par la nationale, parking gratuit devant l’entrée', 'dès 2 ans, poussette possible sur tout le parcours', 'https://example.org/ferme', 'Proposée', fr(D(-2)), 'Ulysse', ''],
    ['Marché de Noël', 'La Défense', fr(D(12)), fr(D(40)), '0', '30 min', 'tous', '', 'Proposée', fr(D(-2)), 'Ulysse', ''],
    ['Exposition finie', 'Paris', fr(D(-20)), fr(D(-3)), '12', '', '', '', 'Proposée', fr(D(-25)), 'Ulysse', ''],
    ['Atelier citrouilles', 'Versailles', fr(D(-10)), fr(D(-10)), '18', '35 min', 'dès 4 ans', '', 'Proposée', fr(D(-15)), 'Ulysse', ''],
    ['Aquarium', 'Paris', '', '', '45', '40 min', 'dès 1 an', '', 'Faite', fr(D(-30)), 'Ulysse', ''],
    ['Idée refusée', 'x', '', '', '', '', '', '', 'Supprimée', '', 'Ulysse', '']
  ];

  /* agendas */
  const PRES = 'presence'; /* tout agenda secondaire (…@group.calendar.google.com) est pris pour l'agenda Présence */
  let evSeq = 0;
  const allDay = (n, summary, len) => ({id: 'pe' + (++evSeq), summary, status: 'confirmed', start: {date: isoD(D(n))}, end: {date: isoD(D(n + (len || 1)))}});
  const CAL = {};
  CAL[PRES] = [allDay(-5, 'Congé', 2), allDay(-2, 'Hors Domicile'), allDay(-1, 'Télétravail'), allDay(0, 'Télétravail'), allDay(3, 'Télétravail'), allDay(9, 'Congé', 2)];
  CAL.primary = [
    {id: 'imp6', summary: 'Dentiste', status: 'confirmed', colorId: '11', start: {dateTime: isoD(D(0)) + 'T09:00:00+01:00'}, end: {dateTime: isoD(D(0)) + 'T09:45:00+01:00'}, location: 'Cabinet'},
    {id: 'imp7', summary: 'Réunion parents', status: 'confirmed', colorId: '11', start: {dateTime: isoD(D(0)) + 'T18:00:00+01:00'}, end: {dateTime: isoD(D(0)) + 'T19:00:00+01:00'}, location: 'École'},
    {id: 'imp1', summary: 'Rendez-vous notaire', status: 'confirmed', colorId: '11', start: {dateTime: isoD(D(6)) + 'T14:30:00+01:00'}, end: {dateTime: isoD(D(6)) + 'T15:30:00+01:00'}, location: 'Étude'},
    {id: 'imp2', summary: 'Anniversaire', status: 'confirmed', colorId: '11', start: {date: isoD(D(30))}, end: {date: isoD(D(31))}, recurrence: ['RRULE:FREQ=YEARLY']},
    {id: 'imp3', summary: 'Visite médicale', status: 'confirmed', colorId: '11', start: {date: isoD(D(9))}, end: {date: isoD(D(10))}},
    {id: 'n1', summary: 'Réunion banale', status: 'confirmed', start: {date: isoD(D(1))}, end: {date: isoD(D(2))}}
  ];
  /* 0.28.0 : scénario « multi » — des événements de plusieurs jours déjà dans l'agenda Google : journées entières (la fin de Google est le lendemain
     du dernier jour), avec des heures sur deux jours, et un événement d'un soir qui finit à minuit (un seul jour) */
  if (SCEN.multi) CAL.primary.push({id: 'impM1', summary: 'Vacances chez les cousins', status: 'confirmed', colorId: '11', start: {date: isoD(D(1))}, end: {date: isoD(D(4))}},
    {id: 'impM2', summary: 'Salon professionnel', status: 'confirmed', colorId: '11', start: {dateTime: isoD(D(10)) + 'T09:00:00+01:00'}, end: {dateTime: isoD(D(11)) + 'T17:00:00+01:00'}},
    {id: 'impM3', summary: 'Soirée théâtre', status: 'confirmed', colorId: '11', start: {dateTime: isoD(D(12)) + 'T20:00:00+01:00'}, end: {dateTime: isoD(D(13)) + 'T00:00:00+01:00'}},
    {id: 'impM4', summary: 'Stage déjà commencé', status: 'confirmed', colorId: '11', start: {date: isoD(D(-2))}, end: {date: isoD(D(2))}});

  /* Gmail */
  const msg = (id, th, from, name, subject, when, labels, snippet) => ({id, threadId: th, sender: from, addressDisplayNames: [{displayName: name, emailAddress: from}], subject, snippet: snippet || 'Extrait du mail', date: when.toISOString(), internalDate: String(when.getTime()), labelIds: labels || ['INBOX'], viewUrl: 'https://mail.google.com/mail/#all/' + th});
  const thr = (th, m) => ({id: th, messageCount: 1, messages: [m], viewUrl: 'https://mail.google.com/mail/#all/' + th});
  const now = new Date();
  const MAIL = {
    inbox: [
      thr('t1', msg('m1', 't1', 'gestion@syndic-dupont.example', 'Syndic Dupont', 'RE: Dégât des eaux', new Date(now - 3600000 * 5), ['INBOX'], 'Bonjour, l&#39;expert passera mardi.')),
      thr('t2', msg('m2', 't2', 'news@boutique.example', 'Boutique', 'Votre commande', new Date(now - 3600000 * 8))),
      thr('t3', msg('m3', 't3', 'ecole@example.org', 'École', 'Réunion parents', new Date(now - 3600000 * 30))),
      thr('t4', msg('m4', 't4', 'vieux@example.org', 'Vieux', 'Ancien mail', new Date(now - 86400000 * 9)))
    ],
    sent: [thr('s1', msg('ms1', 's1', 'moi@example.org', 'Moi', 'Relance syndic', new Date(now - 3600000 * 2), ['SENT']))],
    drafts: [
      {id: 'DRAFT1', threadId: 'dth1', toRecipients: ['gestion@syndic-dupont.example'], ccRecipients: [], date: new Date(now - 3600000 * 20).toISOString(), subject: 'Relance syndic', plaintextBody: 'Bonjour,\nJe me permets de vous relancer.\nCordialement', viewUrl: 'https://mail.google.com/mail/#drafts?compose=DRAFT1'},
      {id: 'DRAFT2', threadId: 'dth2', toRecipients: [], date: new Date(now - 3600000 * 40).toISOString(), subject: '', plaintextBody: 'Texte sans destinataire'},
      {id: 'DRAFT3', threadId: 'dth3', toRecipients: ['contact@streamplus.example'], ccRecipients: [], date: new Date(now - 3600000 * 3).toISOString(), subject: 'Re: Votre demande a bien été reçue (#4521)', plaintextBody: "Bonjour,\nJ'ai demandé la résiliation de mon abonnement (requête #4521) et je n'ai reçu qu'un accusé de réception. Pouvez-vous me confirmer la résiliation et sa date d'effet ?\nCordialement", viewUrl: 'https://mail.google.com/mail/#drafts?compose=DRAFT3'}
    ]
  };

  /* 0.93.0, scénario « sujets » : trois brouillons Gmail sans carte (inventés) : un pour le sinistre, deux pour un dossier qui n'attend pas sa réponse */
  if (SCEN.sujets) MAIL.drafts.push({id: 'DRAFT93', threadId: 'dth93', toRecipients: ['sinistres@assureur.example'], ccRecipients: [], date: new Date(now - 3600000 * 3).toISOString(), subject: "Déclaration de sinistre : inondations dans l'appartement", plaintextBody: 'Bonjour,\nJe déclare un sinistre : des inondations sont apparues au plafond du salon.'},
    {id: 'DRAFT94', threadId: 'dth94', toRecipients: ['bailleur@delta.example'], ccRecipients: [], date: new Date(now - 3600000 * 4).toISOString(), subject: 'Relance : remboursement de la caution', plaintextBody: "Bonjour,\nSans nouvelle de votre part depuis l'état des lieux, je vous relance."},
    {id: 'DRAFT95', threadId: 'dth95', toRecipients: ['bailleur@delta.example'], ccRecipients: [], date: new Date(now - 3600000 * 2).toISOString(), subject: 'Dernier courrier avant recours', plaintextBody: "Bonjour,\nLe remboursement de la caution de l'ancien logement n'est toujours pas arrivé."});
  if (SCEN.draftPj) MAIL.drafts.push({id: 'DRAFT9', threadId: 'dth9', toRecipients: ['agence@example.org'], ccRecipients: [], date: new Date(now - 3600000).toISOString(), subject: 'Dossier location', plaintextBody: 'Bonjour,\nVoici le dossier.', pieces: ['dossier.pdf']});   /* 0.85.0 : un brouillon avec pièce jointe */

  /* plages A1 */
  const colN = (s) => s.split('').reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0);
  function parseRange(r) {
    const m = String(r).match(/^'?([^'!]+)'?!([A-Z]+)(\d+)?(?::([A-Z]+)(\d+)?)?$/);
    if (!m) throw {code: 'tool_error', message: 'plage illisible : ' + r};
    return {sheet: m[1], c1: colN(m[2]), r1: +(m[3] || 1), c2: m[4] ? colN(m[4]) : colN(m[2]), r2: m[5] ? +m[5] : (m[4] ? 1e6 : +(m[3] || 1))};
  }
  /* faux Drive de Papiers (JARVIS OS, 16/11/2026) : noms fictifs, rangement par personne et par thème */
  const DRIVE = (() => {
    const folders = [], files = [], byName = {}; let n = 0;
    const dir = (name, parent) => { const id = 'fd' + (++n); folders.push({id, name, parent}); return id; };
    const put = (parent, names, mod) => names.forEach((nm, i) => files.push({id: 'ff' + (++n), name: nm, parent, mimeType: /\.(jpe?g|png)$/i.test(nm) ? 'image/jpeg' : /\.docx?$/i.test(nm) ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' : 'application/pdf', modifiedTime: (mod || '2023') + '-0' + (1 + i % 9) + '-12T10:00:00Z', size: 120000, viewUrl: 'https://drive.google.com/file/d/exemple-' + n + '/view'}));
    const P = '1huMsPD8I81buG4GWhuoGmsOafvy4HrE4';
    const lui = dir('Lui', P), id = dir('Identité et séjour', lui), sa = dir('Santé', lui), cv = dir('Diplômes et CV', lui), tr = dir('Travail', lui);
    put(id, ['Passeport - Identité.pdf', 'Passeport - Pages 4-5 - 2024.pdf', 'Carte Résident - Recto.png', 'Carte Résident - Verso.png', 'Récépissé de demande de carte de séjour 01-2024.pdf', 'Extrait de naissance - 10 novembre 2022.pdf', 'Vignette OFII.jpg'], '2024');
    put(sa, ['Carte Vitale - Recto.png', 'Attestation de droits Ameli.pdf', 'Carnet de santé.pdf'], '2025');
    put(cv, ['Diplômes.pdf', 'CV 2024.pdf'], '2024'); put(tr, ['Contrat de travail.pdf', 'Attestation employeur 2025.pdf', 'Lettre de déontologie.pdf'], '2025');
    const ep = dir('Sarah', P), eps = dir('Santé et grossesse', ep), epr = dir('Résident', ep);
    put(ep, ['Passeport - Sarah - 2023.pdf', 'Diplôme Master.pdf', 'Attestation Navigo 2025.pdf'], '2023'); put(eps, ['Échographie - 15-11-2023.pdf', 'Carte mutualiste 2024.pdf'], '2024'); put(epr, ['Carte Résident - Sarah.png', 'Titre de séjour - Recto.pdf'], '2025');
    const fi = dir('Léa', P), cr = dir('Crèche', fi);
    put(fi, ['Acte de naissance - 31-08-2024.pdf', 'Passeport - Léa.pdf', 'Attestation scolaire 2025.pdf', 'Attestation de responsabilité civile.pdf'], '2025'); put(cr, ['Contrat de garde.pdf', 'Bulletin de présence - septembre 2024.pdf'], '2024');
    const fa = dir('Famille et proches', P); put(fa, ['Livret de famille.pdf', 'Acte de mariage.pdf', 'Attestation de quotient familial - CAF.pdf'], '2024');
    const lo = dir('Logement', P), ach = dir("Achat de l'appartement (2022)", lo), loc = dir('Locations 2018-2022', lo), fac = dir('Factures et abonnements', lo);
    put(lo, ['Attestation - Appartement - 2025.pdf'], '2025'); put(ach, ['Offre d’achat.pdf', 'Attestation de vente.pdf', 'Plan de l’appartement.pdf'], '2022'); put(loc, ['Contrat de location 2019.pdf', 'Quittance 2019-05.pdf', 'Quittance 2019-06.pdf', 'Attestation d’assurance habitation 2019.pdf'], '2019'); put(fac, ['Facture internet 09-2018.pdf', 'Justificatif de domicile - énergie.pdf', 'Garantie robot de cuisine.pdf'], '2020');
    const vo = dir('Voiture', P); put(vo, ['Permis de conduire - Recto.png', 'Certificat d’immatriculation.pdf', 'Attestation d’assurance auto.pdf'], '2024');
    const vy = dir('Voyages', P), b23 = dir('Bali 2023', vy); put(vy, ['Billet Paris - Tunis 2019.pdf', 'Réservation hôtel Hurghada 2026.pdf'], '2026'); put(b23, ['Itinéraire Bali.pdf', 'Billets Bali.pdf'], '2023');
    const at = dir('À trier', P); put(at, ['Scan sans nom.pdf'], '2019');
    put(P, ['Document déposé ce matin.pdf'], '2026');
    const pr = dir('Papiers privés', 'root'); byName['Papiers privés'] = pr;
    const im = dir('Impôts', pr), sl = dir('Salaires et revenus', pr), bq = dir('Banque et crédit', pr);
    put(im, ['Avis d’impôt 2025.pdf', 'Avis d’impôt 2024.pdf'], '2025'); put(sl, ['Bulletin de salaire 2025-09.pdf', 'Bulletin de salaire 2025-10.pdf'], '2025'); put(bq, ['RIB.pdf', 'Offre de prêt.pdf'], '2022');
    return {folders, files, byName};
  })();
  const delay = (v, ms) => new Promise((res) => setTimeout(() => res(v), ms == null ? 20 : ms));
  const FAIL = SCEN.fail || {};
  function exec(server, tool, input) {
    calls.push({server, tool, input: JSON.parse(JSON.stringify(input || {})), t: Date.now()});
    if (FAIL[tool]) throw {code: FAIL[tool], server, message: 'refus simulé'};
    if (server === 'Google Sheets') {
      const R = parseRange(input.range), g = G[R.sheet];
      if (!g) throw {code: 'tool_error', server, message: 'onglet inconnu ' + R.sheet};
      if (tool === 'get_values') {
        const out = [];
        for (let i = R.r1; i <= Math.min(R.r2, g.length); i++) out.push((g[i - 1] || []).slice(R.c1 - 1, R.c2));
        while (out.length && !out[out.length - 1].some((c) => c !== '' && c != null)) out.pop();
        return {range: input.range, values: out};
      }
      if (tool === 'append_values') { input.values.forEach((row) => g.push(row.slice())); return {updates: {updatedRows: input.values.length}}; }
      if (tool === 'update_values') { input.values.forEach((row, i) => { const rr = R.r1 - 1 + i; g[rr] = g[rr] || []; row.forEach((v, j) => { while (g[rr].length < R.c1 - 1 + j) g[rr].push(''); g[rr][R.c1 - 1 + j] = String(v); }); }); return {updatedCells: 1}; }
    }
    if (server === 'Google Calendar') {
      const cal = /@group\.calendar\.google\.com$/.test(input.calendarId || '') ? PRES : (input.calendarId || 'primary'), list = (CAL[cal] = CAL[cal] || []);
      if (tool === 'list_events') return {events: list.slice(), summary: 'x', timeZone: 'Europe/Paris'};
      if (tool === 'create_event') { if ((input.overrideReminders || []).some((r) => r.minutes < 0) && SCEN.noNegative) throw {code: 'tool_error', server, message: 'minutes négatives refusées'}; const ev = {id: 'new' + (++evSeq), summary: input.summary, status: 'confirmed', colorId: input.colorId, location: input.location}; if (input.allDay) { ev.start = {date: input.startTime.slice(0, 10)}; ev.end = {date: input.endTime.slice(0, 10)}; } else { ev.start = {dateTime: input.startTime + '+01:00'}; ev.end = {dateTime: input.endTime + '+01:00'}; } list.push(ev); return ev; }
      if (tool === 'update_event') { const ev = list.find((e) => e.id === input.eventId); if (!ev) throw {code: 'tool_error', server, message: 'introuvable'}; if (input.summary) ev.summary = input.summary; if (input.startTime) { if (input.allDay) { if (!input.endTime) throw {code: 'tool_error', server, message: 'allDay sans endTime'}; ev.start = {date: input.startTime.slice(0, 10)}; ev.end = {date: input.endTime.slice(0, 10)}; } else { if (/Z$|[+-]\d\d:\d\d$/.test(input.startTime)) throw {code: 'tool_error', server, message: 'heure locale attendue, sans décalage'}; const len = new Date(ev.end.dateTime) - new Date(ev.start.dateTime); const s0 = new Date(input.startTime + '+01:00'); const f = (d) => new Date(d.getTime() + 3600000).toISOString().slice(0, 19) + '+01:00'; ev.start = {dateTime: f(s0)}; ev.end = {dateTime: f(new Date(s0.getTime() + len))}; } } return ev; }
      if (tool === 'delete_event') { const i = list.findIndex((e) => e.id === input.eventId); if (i < 0) throw {code: 'tool_error', server, message: 'introuvable'}; list.splice(i, 1); return {}; }
    }
    if (server === 'Gmail') {
      if (tool === 'search_threads') { const q = input.query || ''; if (/in:sent/.test(q)) return {threads: MAIL.sent}; const days = +(q.match(/newer_than:(\d+)d/) || [0, 30])[1]; const th = MAIL.inbox.filter((t) => now - +t.messages[0].internalDate < days * 86400000); return th.length ? {threads: th} : {}; }
      if (tool === 'list_drafts') return MAIL.drafts.length ? {drafts: MAIL.drafts.slice()} : {};
      if (tool === 'get_thread') { const t = MAIL.inbox.find((x) => x.id === input.threadId); if (!t) throw {code: 'tool_error', server, message: 'fil introuvable'}; return {id: t.id, messages: t.messages.map((m) => Object.assign({}, m, {plaintextBody: "Bonjour,\nL'expert passera mardi à 10h. Merci de confirmer votre présence.\n\nLe 02/11 a écrit :\n> ancien texte"}))}; }
      if (tool === 'send_message') { if (input.draftId) { const i = MAIL.drafts.findIndex((d) => d.id === input.draftId); if (i < 0) throw {code: 'tool_error', server, message: 'brouillon introuvable'}; MAIL.drafts.splice(i, 1); } return {id: 'sent' + Date.now(), threadId: 'x'}; }
      if (tool === 'update_draft') { const d = MAIL.drafts.find((x) => x.id === input.draftId); if (!d) throw {code: 'tool_error', server, message: 'brouillon introuvable'}; if ((d.pieces || []).length) throw {code: 'pieces_jointes', server, message: 'Ce brouillon a une pièce jointe : modifie-le dans Gmail, pour ne pas la perdre.'}; const bad = [].concat(input.to || [], input.cc || []).find((x) => !/^[^\s@<>(),;:"]+@[^\s@<>(),;:"]+\.[a-z]{2,}$/i.test(x)); if (bad) throw {code: 'adresse', server, message: 'Adresse invalide : ' + bad}; if (input.to) d.toRecipients = input.to.slice(); if (input.cc) d.ccRecipients = input.cc.slice(); if (input.subject != null) d.subject = String(input.subject).replace(/[\r\n]+/g, ' ').trim(); if (input.body != null) d.plaintextBody = String(input.body); MAIL.majs = (MAIL.majs || []).concat([JSON.parse(JSON.stringify(input))]); return {id: d.id, threadId: d.threadId, toRecipients: d.toRecipients, subject: d.subject, plaintextBody: d.plaintextBody}; }
      if (tool === 'delete_draft') { const i = MAIL.drafts.findIndex((d) => d.id === input.draftId); if (i < 0) throw {code: 'tool_error', server, message: 'brouillon introuvable'}; MAIL.drafts.splice(i, 1); return {}; }
      if (tool === 'unlabel_thread') { if (!input.threadId || !Array.isArray(input.labelIds)) throw {code: 'tool_error', server, message: 'arguments'}; const i = MAIL.inbox.findIndex((t) => t.id === input.threadId); if (i >= 0) MAIL.inbox.splice(i, 1); return {}; }
    }
    if (server === 'Claude Code Remote' && tool === 'fire_trigger') { /* scénario tasks : les seules tâches que ce compte possède */ if (SCEN.tasks && !SCEN.tasks.includes(input.trigger_id)) { const e = new Error('trigger not found'); e.code = 'tool_error'; throw e; } return {ok: true}; }
    if (server === 'Google Drive' && tool === 'search_text') {
      /* JARVIS OS : texte « lu » par Google dans quelques faux documents, limité aux racines demandées */
      const TEXT = (f) => /quittance/i.test(f.name) ? 'quittance de loyer, résidence, période mensuelle' : /assurance/i.test(f.name) ? 'attestation d’assurance habitation, garantie' : '';
      const ids = new Set((input.roots || []).map((r) => r.id || DRIVE.byName[r.name]).filter(Boolean)); let grew = true;
      while (grew) { grew = false; DRIVE.folders.forEach((f) => { if (ids.has(f.parent) && !ids.has(f.id)) { ids.add(f.id); grew = true; } }); }
      const n = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), q = n(input.query);
      return {files: q.length < 3 ? [] : DRIVE.files.filter((f) => ids.has(f.parent) && n(f.name + ' ' + TEXT(f)).includes(q)).slice(0, 40)};
    }
    if (server === 'Google Drive' && tool === 'folder_tree') {
      /* JARVIS OS : faux Drive de Papiers (noms fictifs), même forme que le serveur */
      const roots = (input.roots || []).map((r) => r.id ? {key: r.key || r.id, id: r.id, name: r.name || '', found: true} : (DRIVE.byName[r.name] ? {key: r.key || r.name, id: DRIVE.byName[r.name], name: r.name, found: true} : {key: r.key || r.name, id: '', name: r.name, found: false}));
      const seen = new Set(roots.map((r) => r.id).filter(Boolean)); let grew = true;
      while (grew) { grew = false; DRIVE.folders.forEach((f) => { if (seen.has(f.parent) && !seen.has(f.id)) { seen.add(f.id); grew = true; } }); }
      return {roots, folders: DRIVE.folders.filter((f) => seen.has(f.id) && !roots.some((r) => r.id === f.id)), files: DRIVE.files.filter((f) => seen.has(f.parent))};
    }
    throw {code: 'not_in_manifest', server, message: tool};
  }
  const mcp = {
    callTool: (server, tool, input) => delay(null).then(() => ({payload: exec(server, tool, input), content: []})),
    watchTool: (server, tool, input, handler, opts) => {
      let stop = false, timer = 0;
      const send = () => { if (stop) return; try { handler({type: 'data', result: {payload: exec(server, tool, input), content: [], cache: {storedAt: Date.now(), revalidating: false}}}); } catch (e) { handler({type: 'error', error: e}); } };
      delay(null, 30).then(send);
      /* comme la plateforme : relecture périodique quand la page la demande */
      if (opts && opts.refetchInterval) timer = setInterval(send, opts.refetchInterval);
      return () => { stop = true; clearInterval(timer); };
    },
    describeTool: SCEN.noDescribe ? undefined : (server, tool) => delay({name: tool, description: '', inputSchema: {type: 'object', properties: {threadId: {type: 'string'}, labelIds: {type: 'array', items: {type: 'string'}}}}}),
    listTools: () => delay({servers: []})
  };
  /* Claude dans la page */
  const samples = (window.__samples = []);
  const sample = async (input, opts) => {
    opts = opts || {};
    const last = Array.isArray(input) ? input[input.length - 1].content : String(input);
    const first = Array.isArray(input) ? input[0].content : String(input);
    samples.push({first: first.slice(0, 200), last: last.slice(0, 300), tools: (opts.tools || []).map((t) => t.name), tier: opts.modelTier,
      ctx: ['maintenant', 'meteo', 'agenda_7_jours', 'mes_taches', 'sorties_proposees', 'voyages'].filter((k) => first.indexOf('"' + k + '"') >= 0)});   /* 0.25.0 : ce que Claude reçoit en plus (heure, météo, agenda, tâches, sorties, voyages) */
    await delay(null, 40);
    let text;
    if (/en_clair/.test(first)) text = '{"en_clair": "On te demande un oui.", "si_oui": "Ça part.", "si_non": "Rien.", "conseil": "oui", "pourquoi_conseil": "simple", "temps": "1 min", "certitude": "Likely"}';
    else if (/"temps_forts"/.test(first)) text = "{\"accroche\": \"Deux semaines entre la mer et la médina, au rythme de l'Aïd.\", \"temps_forts\": [{\"titre\": \"La médina de Tunis\", \"detail\": \"Souks couverts et ruelles blanches, à faire le matin avant la foule.\", \"icone\": \"medina\"}, {\"titre\": \"Sidi Bou Saïd\", \"detail\": \"Le village bleu et blanc au-dessus de la mer, idéal en fin de journée.\", \"icone\": \"monument\"}, {\"titre\": \"Le matin de l'Aïd\", \"detail\": \"Visites en famille et pâtisseries maison : la journée la plus animée (date à confirmer, probable).\", \"icone\": \"fete\"}, {\"titre\": \"Plage de Gammarth\", \"detail\": \"Sable fin et eau calme, pratique avec un jeune enfant.\", \"icone\": \"plage\"}, {\"titre\": \"Le marché central\", \"detail\": \"Fruits, épices et poissons du jour, à dix minutes de la médina.\", \"icone\": \"marche\"}, {\"titre\": \"Musée du Bardo\", \"detail\": \"Les plus belles mosaïques romaines du pays (horaires à vérifier).\", \"icone\": \"musee\"}], \"itineraire\": [{\"quand\": \"Ven 05/03\", \"titre\": \"Arrivée à Tunis\", \"etapes\": [\"Vol Paris → Tunis\", \"Installation chez la famille\", \"Dîner tranquille\"]}, {\"quand\": \"Jours 2 à 4\", \"titre\": \"Tunis et Sidi Bou Saïd\", \"etapes\": [\"Médina le matin\", \"Sieste pour la petite\", \"Sidi Bou Saïd au coucher du soleil\"]}, {\"quand\": \"Jours 5 à 9\", \"titre\": \"Préparatifs de la fête\", \"etapes\": [\"Courses au marché central\", \"Pâtisseries en famille\", \"Journée à la plage de Gammarth\"]}, {\"quand\": \"Aïd, vers le 10/03 (probable)\", \"titre\": \"La fête\", \"etapes\": [\"Visites en famille\", \"Repas de fête\"]}, {\"quand\": \"Sam 20/03\", \"titre\": \"Retour à Paris\", \"etapes\": [\"Vol Tunis → Paris\"]}], \"a_savoir\": [\"Passeports valides au moins jusqu'au retour, à vérifier pour chaque voyageur.\", \"Dinar tunisien : change sur place, la sortie de devises est limitée (probable).\", \"Pendant le ramadan, beaucoup de restaurants ferment en journée.\", \"En mars : 12 à 20 °C, prévoir une veste pour le soir (probable).\"]}"; /* JARVIS OS : carnet de voyage d'exemple */
    else if (/"reponse"/.test(first)) text = '{"reponse": "La colonne Nature accepte six valeurs.", "faisable_ici": true, "pourquoi": ""}';
    else if (/reponse_utile/.test(first)) text = '{"resume": "L\'expert passe mardi à 10h.", "statut": "En cours", "prochaine_etape": "Confirmer la présence mardi", "pour_rabie": "Être présent mardi", "reponse_utile": true}';
    else {
      if (opts.tools && /ordre|relance|prépare/i.test(last)) { const t = opts.tools.find((x) => x.name === 'preparer_ordre'); if (t) await t.execute({bot: 'Iris', message: 'Prépare la relance du syndic.'}); }
      if (opts.tools && /tâche/i.test(last)) { const t = opts.tools.find((x) => x.name === 'ajouter_tache'); if (t) await t.execute({titre: 'Appeler le syndic', date: isoD(D(2))}); }
      if (opts.tools && /mise à jour/i.test(last)) { const t = opts.tools.find((x) => x.name === 'mettre_a_jour_dossier'); if (t) await t.execute({statut: 'En cours', prochaine_etape: 'Confirmer mardi', resume: 'Expert mardi', consigne_iris: 'Prépare la confirmation'}); }
      text = 'Voici ma réponse (certain).\n- Point un\n- Point deux\nSuite : Prépare l\'ordre pour Iris | Ça peut attendre ? | Quels papiers ?';
    }
    /* scénario stream : la réponse arrive mot à mot, comme en vrai */
    if (SCEN.stream && /^Voici ma réponse/.test(text)) {
      text = "Première phrase de la réponse, assez longue pour être lue seule. Deuxième phrase, elle aussi complète et lisible. Troisième et dernière phrase.\nSuite : Et ensuite | Merci";
      const words = text.split(' ');
      for (let i = 1; i <= words.length; i++) { if (opts.onText) opts.onText({text: words.slice(0, i).join(' '), delta: words[i - 1]}); await delay(null, 60); }
      (window.__voice || []).push('fin de la réponse');
      return {text, truncated: false};
    }
    if (opts.onText) opts.onText({text, delta: text});
    return {text, truncated: false};
  };
  sample.limits = async () => ({tools: true, images: false});
  sample.json = async () => ({});
  /* voix : scénario tts ('ok' ou 'refuse') pour la voix de Claude, synth ('ok', 'muet' ou 'absent') pour celle du téléphone */
  window.__voice = [];
  const tts = SCEN.tts ? {speak: async (text, o) => { window.__voice.push('claude:' + (o && o.language) + ':' + text.slice(0, 60)); await delay(null, 300); if (SCEN.tts === 'refuse') throw {code: 'not_granted'}; }, stop: () => { window.__voice.push('claude:stop'); }, onState: () => {}} : null;
  if (SCEN.synth) {
    const fake = SCEN.synth === 'absent' ? undefined : {getVoices: () => [{lang: 'en-US', name: 'x', voiceURI: 'com.apple.voice.compact.en-US.Samantha'}, {lang: 'fr-FR', name: 'Thomas', voiceURI: 'com.apple.voice.compact.fr-FR.Thomas'}, {lang: 'fr-CA', name: 'Amélie (premium)', voiceURI: 'com.apple.voice.premium.fr-CA.Amelie'}, {lang: 'fr-FR', name: 'Audrey (améliorée)', voiceURI: 'com.apple.voice.enhanced.fr-FR.Audrey'}].concat(SCEN.voices === 'base' ? [] : []).filter((v) => SCEN.voices !== 'base' || /compact/.test(v.voiceURI)), cancel: () => { window.__voice.push('tel:cancel'); }, speak: (u) => { window.__voice.push('tel:' + u.lang + ':' + (u.voice && u.voice.name) + ':' + u.text.slice(0, 40)); if (SCEN.synth === 'ok') setTimeout(() => { if (u.onstart) u.onstart({}); setTimeout(() => { if (u.onend) u.onend({}); }, 200); }, 100); }};
    try { Object.defineProperty(window, 'speechSynthesis', {value: fake, configurable: true}); } catch (e) { /* rien */ }
    window.SpeechSynthesisUtterance = SCEN.synth === 'absent' ? undefined : function (t) { this.text = t; };
  }
  /* écoute : scénario ear ('ok' ou 'refuse') pour la reconnaissance vocale du téléphone, dict ('ok') pour la dictée de Claude.
     Les phrases « dites » se mettent dans window.__say ; sans scénario, la page n'a aucun micro. */
  window.__say = []; window.__ear = [];
  const noRec = () => { ['SpeechRecognition', 'webkitSpeechRecognition'].forEach((k) => { try { Object.defineProperty(window, k, {value: undefined, configurable: true, writable: true}); } catch (e) { /* rien */ } }); };
  noRec();
  if (SCEN.ear) {
    const Rec = function () { this._t = []; };
    Rec.prototype.start = function () {
      const r = this; window.__ear.push('start');
      if (SCEN.ear === 'refuse') { r._t.push(setTimeout(() => { if (r.onerror) r.onerror({error: 'not-allowed'}); if (r.onend) r.onend(); }, 20)); return; }
      if (SCEN.ear === 'muet') return; /* l'app ne répond jamais : ni début, ni erreur, ni fin */
      if (SCEN.ear === 'reseau') { r._t.push(setTimeout(() => { if (r.onerror) r.onerror({error: 'network'}); if (r.onend) r.onend(); }, 40)); return; }
      if (SCEN.ear === 'jette') throw new Error('NotAllowedError');
      r._t.push(setTimeout(() => { if (r.onstart) r.onstart(); }, 50));
      let n = 0;
      const turn = () => {
        const p = window.__say.shift();
        if (!p) { if (++n > 10) { if (r.onerror) r.onerror({error: 'no-speech'}); if (r.onend) r.onend(); return; } r._t.push(setTimeout(turn, 250)); return; }
        if (r.onresult) r.onresult({resultIndex: 0, results: [Object.assign([{transcript: p.slice(0, Math.ceil(p.length / 2))}], {isFinal: false})]});
        r._t.push(setTimeout(() => { if (r.onresult) r.onresult({resultIndex: 0, results: [Object.assign([{transcript: p}], {isFinal: true})]}); r._t.push(setTimeout(() => { if (r.onend) r.onend(); }, 50)); }, 200));
      };
      r._t.push(setTimeout(turn, 150));
    };
    Rec.prototype.abort = function () { this._t.forEach(clearTimeout); window.__ear.push('abort'); };
    Rec.prototype.stop = Rec.prototype.abort;
    Object.defineProperty(window, 'webkitSpeechRecognition', {value: Rec, configurable: true, writable: true});
  }
  let dict = null;
  if (SCEN.dict) {
    const hs = {p: [], f: [], s: []}; let live = false, poll = 0;
    const st = (state, reason) => hs.s.forEach((fn) => fn({state, reason}));
    dict = {active: () => live, onPartial: (fn) => { hs.p.push(fn); return () => {}; }, onFinal: (fn) => { hs.f.push(fn); return () => {}; }, onState: (fn) => { hs.s.push(fn); return () => {}; },
      start: async (o) => { window.__ear.push('dict:start:' + (o && o.language)); await delay(null, 30); live = true; st('listening'); clearInterval(poll); poll = setInterval(() => { const p = live && window.__say.shift(); if (!p) return; hs.p.forEach((fn) => fn({text: p.slice(0, 8)})); setTimeout(() => { hs.p.forEach((fn) => fn({text: ''})); hs.f.forEach((fn) => fn({text: p})); }, 150); }, 250); },
      stop: async () => { window.__ear.push('dict:stop'); live = false; clearInterval(poll); st('idle', 'stopped'); }};
  }
  window.claude = {use: async (name) => { await delay(null, 10); if (SCEN.offline) return null; return name === 'mcp' ? mcp : name === 'sample' ? (SCEN.noSample ? null : sample) : name === 'tts' ? tts : name === 'dictation' ? dict : null; }};
  G['Canal'].push([fr(D(0)), 'Chronos', 'Rabie', 'CRA client', 'Oui/Non : Soumettre le CRA client de la semaine du ' + fr(D(-2)).slice(0, 5) + ' | Jours : télétravail et congés selon Présence | Pourquoi : congés confirmés dans Présence ; aucun férié | Avant le : ' + fr(D(2)), 'Attend ton oui', '', '']);
  /* scénario pending : n ordres du propriétaire encore « À faire », datés d'aujourd'hui */
  if (SCEN.pending) for (let i = 1; i <= SCEN.pending; i++) G['Canal'].push([fr(D(0)), 'Rabie', 'Iris', 'Ordre', 'Ordre numéro ' + i, 'À faire', '', '']);
  /* 0.23.0 : un comparatif déjà préparé par Claude (en vrai : sur le serveur, avec le web) pour le produit à deux variantes */
  const pic = (c) => 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect x="53" y="8" width="14" height="74" rx="7" fill="' + c + '"/><circle cx="60" cy="20" r="13" fill="#94a3b8"/><rect x="28" y="80" width="64" height="20" rx="9" fill="#334155"/></svg>');
  window.__COMPARATIFS = [{key: 'demo-beta', famille: 'Aspirateur Beta V9', produits: ['Aspirateur Beta V9 Absolute', 'Aspirateur Beta V9 Submarine'], at: Date.now() - 864e5, statut: 'pret', prix: {},
    data: {resume: 'Le même aspirateur sans fil ; le Submarine ajoute une brosse qui lave les sols durs.', difference_cle: 'Le Submarine lave en plus d’aspirer : utile seulement avec beaucoup de carrelage ou de parquet vitrifié.',
      criteres: [{nom: 'Aspiration', unite: 'AW', plus_haut_mieux: true}, {nom: 'Autonomie', unite: 'min', plus_haut_mieux: true}, {nom: 'Poids', unite: 'kg', plus_haut_mieux: false}],
      variantes: [
        {nom: 'Aspirateur Beta V9 Absolute', pour_qui: 'Un logement avec tapis et sols mixtes.', utilite: 'Aspiration quotidienne, poils et miettes.', points_forts: ['Léger', 'Très bonne aspiration'], limites: ['Ne lave pas'], valeurs: {Aspiration: 230, Autonomie: 60, Poids: 2.9}, qualite: 8, rqp: 8, verdict: 'Le bon choix si tu n’as pas besoin de laver.', prix: 749, photo: pic('#a78bfa')},
        {nom: 'Aspirateur Beta V9 Submarine', pour_qui: 'Beaucoup de sols durs à laver.', utilite: 'Aspire puis lave les sols durs.', points_forts: ['Brosse de lavage', 'Même moteur'], limites: ['Plus lourd', '100 € de plus'], valeurs: {Aspiration: 230, Autonomie: 60, Poids: 3.2}, qualite: 8.5, rqp: 7, verdict: 'À prendre seulement pour le lavage.', prix: 849, photo: pic('#38bdf8')}],
      conseil: 'Prends l’Absolute, sauf si tu laves souvent des sols durs.', certitude: 'likely', sources: ['https://example.org/test-beta']}}];
  /* 0.24.0 : une recherche d'idées d'exemple (produits fictifs) */
  const house = (c, r) => 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><path d="M20 58L60 22l40 36" fill="none" stroke="' + r + '" stroke-width="8" stroke-linejoin="round"/><rect x="28" y="56" width="64" height="48" rx="3" fill="' + c + '"/><rect x="38" y="66" width="16" height="14" fill="#fff"/><rect x="66" y="66" width="16" height="14" fill="#fff"/><rect x="52" y="84" width="16" height="20" fill="#7c4a1e"/></svg>');
  const PROP = (nom, marque, prix, vendeur, age, why, plus, moins, q, r, photo, page) => ({nom, marque, prix, prix_detail: prix >= 49 ? 'livraison offerte' : 'livraison 4,99 € comprise', vendeur, lien: 'https://example.org/' + encodeURIComponent(nom.toLowerCase().replace(/\s+/g, '-')), date_prix: fr(D(0)), age, pourquoi: why, points_forts: plus, limites: moins, qualite: q, rqp: r, photo, page: page || {ok: true, prix: null}});
  window.__IDEES = [{id: 'demo-maison', idee: 'Maison de poupée', pour: 'fille de 3 ans', min: 30, max: 60, n: 6, at: Date.now() - 36e5, statut: 'pret', erreur: '',
    data: {comprehension: 'Une maison de poupée solide pour une petite fille de 3 ans, entre 30 et 60 € livrée.', conseils: 'À 3 ans : bois ou plastique épais, pas de petites pièces ni d’aimants, des personnages assez grands pour ses mains. Une maison ouverte (sans façade) se joue plus facilement.',
      propositions: [
        PROP('Maison des Lutins en bois', 'Atelier Pin', 54.9, 'Jouets du Coin', 'dès 3 ans', 'En bois massif, ouverte sur l’avant, avec 4 personnages assez gros pour 3 ans.', ['Très solide', '14 meubles inclus'], ['Montage 20 min'], 8.6, 8.2, house('#f9a8d4', '#be185d'), {ok: true, prix: 54.9}),
        PROP('Maison pliante Mini Cocon', 'Lumibois', 39.9, 'Grande Enseigne', 'dès 3 ans', 'Se referme comme une valise : pratique à ranger et à emporter.', ['Se transporte', 'Pas de montage'], ['Peu de meubles'], 7.4, 8.4, house('#a5b4fc', '#4338ca')),
        PROP('Grande villa Arc-en-ciel', 'Kidoria', 59.5, 'Site du fabricant', 'dès 3 ans', 'La plus grande : trois étages et un ascenseur à manivelle.', ['Trois étages', 'Ascenseur'], ['Encombrante (80 cm)'], 8.1, 7.1, house('#fde68a', '#b45309'), {ok: true, prix: 64.9}),
        PROP('Maison sonore Petit Nid', 'Hopla', 44.0, 'Jouets du Coin', 'dès 2 ans', 'Des sons (sonnette, chasse d’eau) qui plaisent beaucoup à cet âge.', ['Sons amusants', 'Plastique épais'], ['Piles fournies, mais à changer'], 7, 7.6, house('#99f6e4', '#0f766e')),
        PROP('Cottage en tissu Doudou', 'Filou', 34.9, 'Boutique en ligne', 'dès 18 mois', 'Tout doux, sans aucune pièce dure : idéal si elle joue encore beaucoup par terre.', ['Lavable', 'Très léger'], ['Moins de jeu d’imitation'], 6.8, 7.4, '', {ok: false, prix: null}),
        PROP('Ferme-maison 2 en 1', 'Atelier Pin', 49.0, 'Grande Enseigne', 'dès 3 ans', 'Maison d’un côté, ferme de l’autre : deux jeux en un.', ['Deux jeux', 'Bois certifié'], ['Animaux vendus à part'], 7.8, 7.7, house('#bbf7d0', '#15803d'))],
      /* 0.29.0 : ce qui manque de peu, et les pistes de Claude pour relancer */
      presque: [Object.assign(PROP('Maison lumineuse Étoile', 'Kidoria', 69.9, 'Grande Enseigne', 'dès 3 ans', 'Éclairage LED dans chaque pièce, très demandé à cet âge.', ['Lumières LED', 'Bois solide'], ['Piles non fournies'], 8.3, 7.4, house('#fbcfe8', '#be185d')), {ecart: '10 € au-dessus'})],
      pistes: [{texte: 'Monte le maximum à 70 € : la maison lumineuse Étoile entre', idee: '', min: null, max: 70}, {texte: 'Cherche plutôt une maison en tissu, plus légère', idee: 'maison de poupée en tissu', min: null, max: null}],
      hors_budget: 1, certitude: 'likely', sources: ['https://example.org/guide-jouets-3-ans', 'https://example.org/tests-maisons']}}];
  /* Radar (maquette du 21/11/2026) : ce que le serveur tirera des mails (prélèvements à venir, alertes, abonnements, total du mois,
     conseil Navigo). Tout est inventé : aucun service ni montant réel du propriétaire (dépôt public). */
  const rIso = (n) => { const d = D(n); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
  const rMoisL = (k) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + k); return d.toLocaleDateString('fr-FR', {month: 'long', year: 'numeric'}); };
  window.__RADAR = {maj: (() => { const d = new Date(); d.setHours(6, 50, 0, 0); return d.toISOString(); })(),
    mois: {libelle: rMoisL(0), precedentLibelle: rMoisL(-1), total: 641.37, precedent: 598.20, postes: [
      {id: 'contrats', label: 'Contrats : box, mobile, énergie, assurance', montant: 251.43, n: 5},
      {id: 'repas', label: 'Repas livrés', montant: 211.60, n: 10, note: '10 commandes, 21,16 € en moyenne'},
      {id: 'achats', label: 'Achats en ligne', montant: 62.75, n: 4},
      {id: 'abonnements', label: 'Abonnements', montant: 61.47, n: 6},
      {id: 'transport', label: 'Transport', montant: 54.12, n: 1}]},
    avenir: [
      {date: rIso(41), service: 'Plateforme d’animation', montant: 69.99, avant: 59.99, type: 'hausse', rythme: 'annuel', note: 'Hausse annoncée par mail ; elle s’applique au renouvellement.'},
      {date: rIso(3), service: 'Console de jeux, abonnement en ligne', montant: 79.99, avant: 59.99, type: 'renouvellement', rythme: 'annuel', note: 'Payé 59,99 € l’an dernier en promotion : le prix normal revient.'},
      {date: rIso(6), service: 'Assistant IA', montant: 21.60, type: 'renouvellement', rythme: 'mensuel', note: 'Passé en note de frais chaque mois.'},
      {date: rIso(24), service: 'Appli de notes', montant: 7.99, type: 'essai', rythme: 'mensuel', note: 'Fin de l’essai gratuit : premier prélèvement si rien n’est fait.'},
      {date: rIso(12), service: 'Stockage photos', montant: 2.99, type: 'renouvellement', rythme: 'mensuel'},
      {date: rIso(55), service: 'Assurance auto', montant: null, type: 'fin', rythme: 'annuel', note: 'Échéance du contrat : un comparatif peut être prêt un mois avant.'},
      {date: rIso(32), service: 'Paiement en 4 fois : Boutique', montant: 29.55, type: 'echeance', plan: 'pl1', note: 'Échéance 4 sur 4.'}],
    alertes: [
      {id: 'ra1', date: rIso(-6), type: 'echec', titre: 'Paiement échoué', service: 'Plateforme vidéo', montant: 9.99, texte: '3 tentatives : l’abonnement s’arrête si le moyen de paiement n’est pas mis à jour.'},
      {id: 'ra2', date: rIso(-9), type: 'essai', titre: 'Essai gratuit qui devient payant', service: 'Appli de notes', montant: 7.99, texte: 'Premier prélèvement dans 24 jours.'},
      {id: 'ra3', date: rIso(-21), type: 'hausse', titre: 'Hausse de prix', service: 'Plateforme d’animation', montant: 69.99, avant: 59.99, texte: 'À partir du prochain renouvellement.'},
      {id: 'ra4', date: rIso(-33), type: 'inhabituel', titre: 'Facture deux fois plus haute que d’habitude', service: 'Électricité', montant: 96.40, avant: 48.20, texte: 'Habituellement 48,20 € par mois.'}],
    abonnements: [
      {service: 'Plateforme vidéo', cat: 'Vidéo et musique', prix: 9.99, rythme: 'mensuel', depuis: '03/2023'},
      {service: 'Plateforme d’animation', cat: 'Vidéo et musique', prix: 59.99, rythme: 'annuel', depuis: '01/2022', hausse: 'passe à 69,99 €'},
      {service: 'Musique en famille', cat: 'Vidéo et musique', prix: 17.99, rythme: 'mensuel', depuis: '05/2025'},
      {service: 'Console de jeux, abonnement en ligne', cat: 'Jeux', prix: 79.99, rythme: 'annuel', depuis: '11/2025'},
      {service: 'Stockage photos', cat: 'Services en ligne', prix: 2.99, rythme: 'mensuel', depuis: '02/2022'},
      {service: 'Assistant IA', cat: 'Services en ligne', prix: 21.60, rythme: 'mensuel', depuis: '02/2026'},
      {service: 'VPN', cat: 'Services en ligne', prix: 89.00, rythme: 'annuel', depuis: '08/2021', hausse: '2 ans prépayés'},
      {service: 'Livraison de repas, abonnement', cat: 'Livraison', prix: 5.99, rythme: 'mensuel', depuis: '05/2023'},
      {service: 'Achats en ligne, livraison rapide', cat: 'Livraison', prix: 59.90, rythme: 'annuel', depuis: '2018'}],
    /* Reste à payer (21/11/2026) : ses dépenses fixes, chacune avec son jour de prélèvement, et le jour de sa paie (le 28, avancée si
       week-end ou férié). Les abonnements reprennent les dates de « À venir ». Tout est inventé. */
    fixes: [
      {id: 'f1', service: 'Crédit immobilier', cat: 'Logement', montant: 1150.00, jour: 5, rythme: 'mensuel', source: 'toi'},
      {id: 'f2', service: 'Assurance emprunteur', cat: 'Logement', montant: 38.40, jour: 5, rythme: 'mensuel', source: 'toi'},
      {id: 'f3', service: 'Assurance habitation', cat: 'Logement', montant: 16.90, jour: 10, rythme: 'mensuel', source: 'mail'},
      {id: 'f4', service: 'Électricité', cat: 'Logement', montant: 48.20, jour: 12, rythme: 'mensuel', source: 'mail'},
      {id: 'f5', service: 'Box internet', cat: 'Télécoms', montant: 29.99, jour: 8, rythme: 'mensuel', source: 'mail'},
      {id: 'f6', service: 'Forfait mobile', cat: 'Télécoms', montant: 9.99, jour: 3, rythme: 'mensuel', source: 'mail'},
      {id: 'f7', service: 'Navigo Liberté+', cat: 'Transport', montant: 36.72, jour: 10, rythme: 'mensuel', estime: true, source: 'mail'},
      {id: 'f8', service: 'Assurance auto', cat: 'Transport', montant: 52.30, jour: 15, rythme: 'mensuel', source: 'mail'},
      {id: 'f9', service: 'Complémentaire santé', cat: 'Santé', montant: 24.50, jour: 25, rythme: 'mensuel', source: 'toi'},
      {id: 'f10', service: 'Plateforme vidéo', cat: 'Abonnements', montant: 9.99, jour: 15, rythme: 'mensuel', source: 'mail'},
      {id: 'f11', service: 'Musique en famille', cat: 'Abonnements', montant: 17.99, jour: 20, rythme: 'mensuel', source: 'mail'},
      {id: 'f12', service: 'Livraison de repas, abonnement', cat: 'Abonnements', montant: 5.99, jour: 22, rythme: 'mensuel', source: 'mail'},
      {id: 'f13', service: 'Assistant IA', cat: 'Abonnements', montant: 21.60, jour: D(6).getDate(), rythme: 'mensuel', source: 'mail'},
      {id: 'f14', service: 'Stockage photos', cat: 'Abonnements', montant: 2.99, jour: D(12).getDate(), rythme: 'mensuel', source: 'mail'},
      {id: 'f15', service: 'Console de jeux, abonnement en ligne', cat: 'Abonnements', montant: 79.99, jour: D(3).getDate(), mois: D(3).getMonth() + 1, rythme: 'annuel', source: 'mail'},
      {id: 'f16', service: 'Plateforme d’animation', cat: 'Abonnements', montant: 69.99, jour: D(41).getDate(), mois: D(41).getMonth() + 1, rythme: 'annuel', source: 'mail'}],
    revenus: {jour: 28, avance: true},
    notif: {veille: true, seuil: 20, echec: true},
    /* ce que le serveur trouve dans les mails : un paiement en 4 fois en cours et un autre fini (0.68.0 : un plan par achat), leurs échéances à venir,
       et des dépenses récurrentes à valider (inventés) */
    plans: [{id: 'pl1', nom: 'Paiement en 4 fois : Boutique', service: 'Boutique', via: 'PayPal', fois: 4, total: 118.2, payees: 2, reste: 59.1, prochaine: {date: rIso(2), montant: 29.55}, fin: rIso(32), objet: 'Votre plan de paiements Paiement en 4X est prêt',
      echeances: [{date: rIso(-58), montant: 29.55, payee: true}, {date: rIso(-28), montant: 29.55, payee: true}, {date: rIso(2), montant: 29.55}, {date: rIso(32), montant: 29.55}]},
      {id: 'pl2', nom: 'Paiement en 3 fois : Magasin de sport', service: 'Magasin de sport', via: 'Cofidis', fois: 3, total: 89.97, payees: 3, reste: 0, prochaine: null, fin: rIso(-15), objet: 'Consultez l’échéancier de vos achats financés',
        echeances: [{date: rIso(-75), montant: 29.99, payee: true}, {date: rIso(-45), montant: 29.99, payee: true}, {date: rIso(-15), montant: 29.99, payee: true}]},
      /* 0.119.0 : un achat annulé et remboursé le jour même (exemple inventé) */
      ...(SCEN.rembourse ? [{id: 'pl3', nom: 'Paiement en 4 fois : A.B.C', service: 'A.B.C', via: 'PayPal', fois: 4, total: 200, payees: 1, reste: 150, retire: true, rembourse: {le: rIso(0), montant: 200}, prochaine: {date: rIso(30), montant: 50}, fin: rIso(89), objet: 'Votre plan de paiements Paiement en 4X est prêt',
        echeances: [{date: rIso(0), montant: 50, payee: true}, {date: rIso(30), montant: 50}, {date: rIso(60), montant: 50}, {date: rIso(89), montant: 50}]}] : [])],
    ponctuels: [{id: 'pl1-2', plan: 'pl1', date: rIso(2), service: 'Paiement en 4 fois : Boutique', montant: 29.55}, {id: 'pl1-3', plan: 'pl1', date: rIso(32), service: 'Paiement en 4 fois : Boutique', montant: 29.55}],
    propositions: [{id: 'pa', service: 'Club de sport', cat: 'Autres', montant: 29.90, jour: 26, rythme: 'mensuel', source: 'mail', preuves: 6, dernier: rIso(-28), depuis: '05/2026', exemple: {objet: 'Votre facture du mois', date: rIso(-28)}},
      {id: 'pb', service: 'Stockage en ligne', cat: 'Abonnements', montant: 1.99, jour: 14, rythme: 'mensuel', source: 'mail', preuves: 12, dernier: rIso(-9), depuis: '11/2025', exemple: {objet: 'Reçu de votre paiement mensuel', date: rIso(-9)}},
      {id: 'pc', service: 'Garde d’enfant (exemple)', cat: 'Autres', montant: null, jour: 5, jourApprox: true, rythme: 'mensuel', source: 'mail', preuves: 13, dernier: rIso(-18), depuis: '11/2025', exemple: {objet: 'Votre facture du mois (en pièce jointe)', date: rIso(-18)}}],
    scan: {enCours: false, mois: 13, total: 13, lus: 412, fini: Date.now(), erreur: ''}, google: true,
    navigo: {mois: rMoisL(1), conseil: 'liberte', joursSite: 9, liberte: 36.72, moisNet: 45.40, texte: '9 jours sur site prévus, avec une semaine de congés : reste en Liberté+ (environ 36,72 €). Le Navigo Mois coûterait 45,40 € après le remboursement de 50 %.'}};
  /* 0.93.0 : « déjà dépensé ce mois » et l'historique mois par mois, tels que le serveur les donne (montants inventés) : les dépenses fixes
     de la liste dont le jour est passé, deux notes de courses, puis 26 mois (24 gardés, dont un reconstitué, et deux plus anciens estimés) */
  { const M93 = window.__RADAR.mois, jour = new Date().getDate(), ymK = (k) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + k); return d.getFullYear() + '-' + p2(d.getMonth() + 1); };
    const c2 = (n) => Math.round(n * 100) / 100, moisIso = (j) => ymK(0) + '-' + p2(j);
    const passees = window.__RADAR.fixes.filter((f) => f.rythme === 'mensuel' && f.jour < jour).map((f) => ({date: moisIso(f.jour), service: f.service, montant: f.montant, poste: f.cat, sorte: 'fixe'}));
    const notes = [[3, 62.4], [10, 48.15]].filter(([j]) => j <= jour).map(([j, m]) => ({date: moisIso(j), service: 'Courses', montant: m, poste: 'Alimentation', sorte: 'courante'}));
    const lignes = passees.concat(notes).sort((a, b) => (a.date < b.date ? -1 : 1)), som = (l) => c2(l.reduce((t, x) => t + x.montant, 0));
    const postesDe = (l) => { const par = {}; l.forEach((x) => { const k = (x.sorte === 'courante' ? 'c' : 'f') + x.poste; par[k] = par[k] || {label: x.poste, montant: 0, n: 0}; par[k].montant = c2(par[k].montant + x.montant); par[k].n++; if (x.sorte === 'courante') par[k].courant = true; }); return Object.values(par).sort((a, b) => b.montant - a.montant); };
    M93.depense = {mois: ymK(0), jusqua: jour > 1 ? rIso(-1) : '', total: som(lignes), fixes: som(passees), plans: 0, courantes: som(notes), nFixes: passees.length, nPlans: 0, nNotes: notes.length, postes: postesDe(lignes), lignes};
    M93.historique = [...Array(26)].map((_, i) => { const fx = c2(1466.57 + ((i * 37) % 90)), co = i < 24 ? c2(380 + ((i * 53) % 140)) : 0, pl = i % 4 === 0 ? 29.55 : 0, total = c2(fx + co + pl), clos = ymK(-i) + '-01';
      return Object.assign({mois: ymK(-(i + 1)), libelle: rMoisL(-(i + 1)), fixes: fx, plans: pl, courantes: co, total, postes: [{label: 'Logement', montant: c2(fx - 213.07), n: 4}, {label: 'Alimentation', montant: co, n: 6, courant: true}, {label: 'Abonnements', montant: 58.56, n: 5}, {label: 'Transport', montant: 89.02, n: 2}, {label: 'Télécoms', montant: 39.98, n: 2},
        {label: 'Santé', montant: 24.5, n: 1}].concat(pl ? [{label: 'Paiements en plusieurs fois', montant: pl, n: 1}] : []).filter((x) => x.montant > 0).sort((a, b) => b.montant - a.montant)},
        i < 24 ? {prevu: 520, paie: 3000, resteAVivre: c2(3000 - total), clos} : {estime: true}, i === 7 ? {reconstitue: true} : {}); });
  }
  /* 0.23.0 : la météo de l'accueil (en vrai : Open-Meteo, à la position de l'iPhone) */
  window.__METEO = {current: {temperature_2m: 9.4, apparent_temperature: 6.2, weather_code: 3}, daily: {time: [fr(D(0)), fr(D(1))], weather_code: [3, 61], temperature_2m_min: [4, 2], temperature_2m_max: [11, 7], precipitation_probability_max: [10, 70]}};
  window.__G = G; window.__MAIL = MAIL; window.__CAL = CAL;
  /* 0.91.0 : le dépôt de papiers de la maquette (données inventées ; mêmes réponses que le pont du serveur, JarvisServeur.depot). Deux
     fichiers attendent ; « valider » range dans le faux Drive ci-dessus. `depot: false` dans le scénario : comme un serveur pas encore à
     jour (la carte « À trier » de la 0.87.0) ; `depotPortee: 'non'` : la portée Google « drive » pas accordée (« Reconnecte Google une fois »). */
  if (SCEN.depot !== false) {
    const RACINE = '1huMsPD8I81buG4GWhuoGmsOafvy4HrE4', JOUR = 864e5, dossiers = [{id: RACINE, chemin: []}];
    (function descend(id, ch) { DRIVE.folders.filter((f) => f.parent === id).sort((a, b) => a.name.localeCompare(b.name, 'fr')).forEach((f) => { dossiers.push({id: f.id, chemin: ch.concat(f.name)}); descend(f.id, ch.concat(f.name)); }); })(RACINE, []);
    const ou = (...noms) => dossiers.find((d) => d.chemin.join('/') === noms.join('/')) || dossiers[0], copie = (x) => JSON.parse(JSON.stringify(x)), portee = () => SCEN.depotPortee || 'oui';
    const prop = (d, nom, raison, par, prive) => ({dossier: d.id, chemin: d.chemin, nom, raison, par, sur: par === 'regles', prive: !!prive});
    let seq = 0; const neuf = (nom, ext, taille, source, p, age) => ({id: 'dp' + (++seq), at: now - age, jusqua: now - age + 30 * JOUR, nom, genre: ext === 'pdf' ? 'PDF' : 'photo', ext, taille, source, proposition: p});
    const E = {attente: [neuf('Quittance novembre.pdf', 'pdf', 184320, 'app', prop(ou('Logement'), 'Quittance de loyer 2026-11.pdf', 'Reconnu : quittance de loyer (dans le nom du fichier).', 'regles'), 3600000),
      neuf('IMG_4521.heic', 'heic', 2411724, 'raccourci', prop(ou('À trier'), 'Photo 2026-11-25.heic', 'Une image n’est pas lue : proposition par défaut.', 'defaut'), 26 * 3600000)], ranges: []};
    if (SCEN.depotOpenbot) E.attente.push(neuf('Scan reçu dans le chat.pdf', 'pdf', 98304, 'openbot', prop(ou('Logement'), 'Avis d’échéance 2026-12.pdf', 'Reconnu : avis d’échéance (dans le texte).', 'regles'), 600000));   /* 0.172.0 : déposé par OpenBot (lien à usage unique) */
    window.__DEPOT = {
      etat: async () => ({lie: true, portee: portee(), dossiers: copie(dossiers), attente: copie(E.attente), ranges: copie(E.ranges.slice().reverse()), max: 25 * 1024 * 1024, jours: 30, types: 'PDF, JPEG, PNG, HEIC'}),
      envoyer: async (f, nom) => {
        const n = String(nom || (f && f.name) || 'Document').split(/[\\/]/).pop(), m = /\.(pdf|jpe?g|png|heic)$/i.exec(n);
        if (!m) return {ok: false, status: 415, error: 'Ce fichier n’est ni un PDF ni une image (JPEG, PNG, HEIC) : je ne le garde pas.'};
        const ext = m[1].toLowerCase().replace('jpeg', 'jpg'), passeport = /passeport/i.test(n);
        const x = neuf(n, ext, (f && f.size) || 1000, 'app', passeport ? prop(ou('Lui', 'Identité et séjour'), 'Passeport Lui.' + ext, 'Reconnu : passeport (dans le nom du fichier).', 'regles')
          : prop(ou('À trier'), n, ext === 'pdf' ? 'Rien reconnu dans le nom ni dans le texte : proposition par défaut.' : 'Une image n’est pas lue : proposition par défaut.', 'defaut'), 0);
        E.attente.unshift(x); return {ok: true, fichier: copie(x)};
      },
      corriger: async () => ({ok: true}),
      valider: async (id, dossier, nom) => {
        const x = E.attente.find((y) => y.id === id), d = dossiers.find((y) => y.id === dossier);
        if (!x) return {ok: false, error: 'Ce fichier n’est plus en attente.'};
        if (portee() === 'non') return {ok: false, code: 'portee', error: 'Reconnecte Google une fois (Réglages, Google, Reconnecter) : JARVIS n’a pas encore le droit de ranger dans ton Drive.'};
        if (!d) return {ok: false, code: 'hors_arbre', error: 'Ce dossier n’est pas dans « RD Assistant/Papiers » : JARVIS n’y range rien.'};
        const n = String(nom || x.nom).replace(/\.(pdf|jpe?g|png|hei[cf])$/i, '') + '.' + x.ext, fid = 'ffd' + (++seq), lien = 'https://drive.google.com/file/d/exemple-' + fid + '/view';
        DRIVE.files.push({id: fid, name: n, parent: d.id, mimeType: x.ext === 'pdf' ? 'application/pdf' : 'image/jpeg', modifiedTime: new Date().toISOString(), size: x.taille, viewUrl: lien});
        E.attente = E.attente.filter((y) => y !== x); const r = {id: x.id, at: Date.now(), nom: n, chemin: d.chemin, dossier: d.id, lien, fichier: fid}; E.ranges.push(r);
        return {ok: true, range: copie(r)};
      },
      retirer: async (id) => { const n = E.attente.length; E.attente = E.attente.filter((y) => y.id !== id); return {ok: E.attente.length < n}; },
      /* 0.169.0 : relire « À trier » : une photo de carte grise déjà dans Drive, une seule fois */
      relire: async () => { if (E.relu) return {ok: true, ajoutes: 0, vus: 1, reste: 0};
        E.relu = true; E.attente.unshift(neuf('IMG_3001.jpg', 'jpg', 1843200, 'a-trier', prop(ou('Voiture'), 'Carte grise.jpg', 'Photo lue sur le serveur. Reconnu : carte grise (dans le texte).', 'regles'), 0));
        return {ok: true, ajoutes: 1, vus: 2, reste: 0}; }
    };
  }
  /* 0.171.0 : l'état des consignes des agents d'OpenBot (même forme que GET /api/openbot/consignes) */
  { const q = Math.floor(now / 1000) - 7200; window.__CONSIGNES_OB = {maj: q, agents: ['Assistant', 'Recherche', 'Voyage', 'Sorties', 'Achats', 'Atelier', 'Conseiller'].map((n) => ({id: n.toLowerCase(), nom: n, etat: 'a-jour', quand: q})),
    ecrits: [{quand: q, noms: ['Voyage', 'Sorties']}]}; }
  /* 0.92.0 : les routines d'Hermes en direct (données inventées, même forme que GET /api/hermes/routines) ; elles ne sont pas celles de
     l'onglet Routines plus haut (« Semaine à venir » n'y est plus) : la page ne doit montrer que celles-ci. SCEN.hermesIndispo : résumé indisponible */
  if (SCEN.grokOff) {
    /* la dernière occurrence passée (sens -1) ou la prochaine (sens 1) d'un horaire : jours de la semaine (0 = dimanche ; null = tous), heures */
    const hrOcc = (jours, heures, sens) => { for (let k = 0; k < 9; k++) { const c = [];
      heures.forEach(([hh, mi]) => { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + sens * k, hh, mi); if ((!jours || jours.includes(d.getDay())) && (sens < 0 ? d <= now : d > now)) c.push(+d); });
      if (c.length) return new Date(sens < 0 ? Math.max(...c) : Math.min(...c)).toISOString().slice(0, 19) + 'Z'; } return null; };
    /* 0.96.0 : ce que la feuille d'une routine lit en plus (pause, passage en cours, horaire d'origine et sa forme fermée, événement) */
    const HR_JOURS = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'], hrForme = (jours, heures) => ({jours: !jours ? 'tous' : jours.length === 5 ? 'ouvres' : jours.map((j) => HR_JOURS[j]), heures: heures.map(([hh, mi]) => String(hh).padStart(2, '0') + ':' + String(mi).padStart(2, '0'))});
    const hr = (nom, libelle, moment, mode, jours, heures, plus) => Object.assign({nom, libelle, moment, mode, posee: true, active: true, dernier: hrOcc(jours, heures, -1), resultat: 'ok', cause: null, prochain: hrOcc(jours, heures, 1),
      pause: null, enCours: false, origine: moment, modifie: false, forme: hrForme(jours, heures), evenement: nom === 'reveil', _j: jours, _h: heures}, plus || {});
    /* 0.158.0 (sa décision du 3/12/2026) : la veille du matin, le réveil et le bilan sont repris par OpenBot. Le serveur les rend dans `openbot`
       (mêmes champs : JARVIS tient leur horaire, mêmes gestes), plus dans `routines` (celles d'Hermes, vide). Toutes en réel (plus de « double »).
       SCEN.hermesRoutines : la forme d'avant (les trois chez Hermes), pour les contrôles de l'administration des routines d'Hermes. */
    const HR_TOUTES = [
      hr('veille-du-matin', 'Veille du matin', 'du lundi au vendredi à 7 h 40', 'réel', [1, 2, 3, 4, 5], [[7, 40]]),
      hr('bilan-hebdo', 'Bilan de la semaine', 'le lundi à 8 h 50', 'double', [1], [[8, 50]], {active: false, dernier: null, resultat: 'jamais', prochain: null, pause: {depuis: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 18, 20).toISOString().slice(0, 19) + 'Z', par: 'jarvis'}}),   /* hier à 18 h 20, à toute heure */
      hr('reveil', 'Réveil', 'chaque jour à 9 h 15, 13 h 15 et 18 h 15', 'réel', null, [[9, 15], [13, 15], [18, 15]], {resultat: 'erreur', cause: 'limite du forfait'})];
    if (!SCEN.hermesRoutines) HR_TOUTES.forEach((r) => { Object.assign(r, {mode: 'réel', reprisePar: 'openbot'}); });
    const HR_OB = SCEN.hermesRoutines ? [] : HR_TOUTES;
    window.__HERMES_ROUTINES = SCEN.hermesIndispo
      ? {disponible: false, code: 'vieux', raison: 'dernière écriture du résumé à 07 h 52 : plus de 30 minutes (la relance d’Hermes, hermes-relance, ne passe plus)', openbot: HR_OB}
      : {disponible: true, at: +now - 4 * 60000, passerelle: 'active', garde: {etat: 'coupé', jusqua: '2026-12-03'}, routines: SCEN.hermesRoutines ? HR_TOUTES : [], openbot: HR_OB,
        /* 0.145.0 : les trois routines du web sont reprises par Nod (jarvis-os/nod/routines.conf) */
        transferees: [
          {nom: 'digest-ia', libelle: 'Veille IA', vers: 'nod'},
          {nom: 'prix-suivis', libelle: 'Prix suivis', vers: 'nod'},
          {nom: 'sorties-du-week-end', libelle: 'Sorties du week-end', vers: 'nod'}]};
    /* 0.110.0 : SCEN.veilles : la veille du matin a passé aujourd'hui et le réveil signale un courrier (ce qui remonte à l'accueil) */
    if (SCEN.veilles) { const de = (n) => HR_TOUTES.find((x) => x.nom === n);
      Object.assign(de('veille-du-matin'), {points: ['Répondre au syndic (réponse préparée en brouillon)', 'Valider les jours du mois dans JARVIS'], renduAt: +now - 3600e3, signal: false, une: 1});
      Object.assign(de('reveil'), {resultat: 'ok', cause: null, points: ['Courrier prioritaire : relance du syndic reçue'], renduAt: +now - 1800e3, signal: true, une: 2}); }
    /* 0.96.0 : l'administration des routines dans la maquette (données inventées, mêmes formes que GET /api/hermes/routine et les deux
       routes d'ordre). Elle joue JARVIS et root : un ordre est « posé », root répond 0,7 s plus tard ; un passage lancé dure 3,4 s.
       SCEN.hermesRefus : root refuse le lancement (limite du forfait, avec l'heure de reprise). */
    {   /* 0.158.0 : les routines d'OpenBot aussi (mêmes gestes ; la feuille dit `reprisePar`) */
      const R = HR_TOUTES, iso = (ms) => new Date(ms).toISOString().slice(0, 19) + 'Z', hmP = (ms) => { const d = new Date(ms); return String(d.getHours()).padStart(2, '0') + ' h ' + String(d.getMinutes()).padStart(2, '0'); };
      const FAITS = {'veille-du-matin': 'Trois mails à voir signalés, agenda du jour relu, une échéance rappelée.', 'bilan-hebdo': 'Bilan de la semaine écrit au Journal : six routines passées, forfait à 41 %.', reveil: 'Deux courriers traités, une ligne du Canal répondue.',
        'prix-suivis': 'Quatre prix relevés, aucun sous son seuil.', 'sorties-du-week-end': 'Trois idées de sortie proposées pour samedi, météo vérifiée.'};
      const LANCES = {programme: 'programmé', jarvis: 'lancé à la main depuis JARVIS', limite: 'relancé après la limite du forfait', reveil: 'réveil par JARVIS (courrier, Canal)', main: 'lancé à la main sur le serveur'};
      const suite = (m) => (m.length === 1 ? m[0] : m.slice(0, -1).join(', ') + ' et ' + m[m.length - 1]), NOMJ = {lun: 'lundi', mar: 'mardi', mer: 'mercredi', jeu: 'jeudi', ven: 'vendredi', sam: 'samedi', dim: 'dimanche'};
      const moment = (f) => (f.jours === 'tous' ? 'chaque jour ' : f.jours === 'ouvres' ? 'du lundi au vendredi ' : suite(f.jours.map((x) => 'le ' + NOMJ[x])) + ' ') + 'à ' + suite(f.heures.map((x) => +x.slice(0, 2) + ' h' + (+x.slice(3) ? ' ' + x.slice(3) : '')));
      const E = {hist: {}, ordres: {}, lances: {}, res: {}};
      /* 0.109.0 : le rendu complet du dernier passage (inventé), tel que routine_fin le joint */
      const RENDUS = {'veille-du-matin': 'Veille du jour\n\nAgenda :\n- 10 h, point d’équipe (visio)\n- 14 h 30, dentiste\n\nÀ faire avant ce soir :\n1. Répondre au syndic (réponse préparée en brouillon)\n2. Valider les jours du mois dans JARVIS\n\nRien d’urgent dans le courrier. Aucune échéance sous deux jours.',
        'bilan-hebdo': 'Bilan de la semaine\n\nPassages : 23 prévus, 22 réussis.\nSilences : aucun.\nForfait : 41 % de la semaine utilisés.\n\nÀ améliorer :\n- La veille du mardi a mis 6 minutes (un mail très long).\n- Prix suivis : une source ne répond plus.'};
      R.forEach((r, k) => { E.hist[r.nom] = []; if (!r.dernier) return;
        for (let i = 5; i >= 0; i--) { const fin = Date.parse(r.dernier) - i * (r._j && r._j.length === 1 ? 7 : 1) * 864e5 + 95000, duree = 80 + ((k * 37 + i * 53) % 160), der = i === 0, ko = der && r.resultat === 'erreur';
          E.hist[r.nom].push({fin: iso(fin), debut: iso(fin - duree * 1000), duree, mode: r.mode, resultat: ko ? 'erreur' : 'ok', cause: ko ? r.cause : null, lance: r.nom === 'reveil' && i === 2 ? 'reveil' : 'programme', ordre: null,
            erreur: ko ? 'RuntimeError: You\'ve hit your 5-hour limit · resets 5:40pm (Europe/Paris)\nFile "claude_subscription.py", line 212, in complete' : null, resume: !ko && r.mode === 'réel' ? FAITS[r.nom] || null : null}); }
        if (r.mode === 'réel' && FAITS[r.nom] && E.hist[r.nom].some((p) => p.resume)) { E.res[r.nom] = {at: Date.parse(E.hist[r.nom].filter((p) => p.resume).slice(-1)[0].fin) - 4000, texte: FAITS[r.nom]}; r.dit = FAITS[r.nom]; } });   /* 0.109.0 : « dit », la dernière phrase, dans la liste */
      const prochain = (r) => hrOcc(r.forme && r.forme.jours !== 'tous' ? (r.forme.jours === 'ouvres' ? [1, 2, 3, 4, 5] : r.forme.jours.map((j) => HR_JOURS.indexOf(j))) : null, (r.forme ? r.forme.heures : ['09:00']).map((x) => [+x.slice(0, 2), +x.slice(3)]), 1);
      const etatDe = (r) => (!r.posee ? 'pas posée' : r.pause || !r.active ? 'en pause' : r.enCours ? 'en cours' : r.resultat === 'erreur' ? 'en erreur' : 'active');
      const refus = (r, action) => { const o = E.ordres[r.nom];
        if (o && !o.fini) return 'un ordre pour cette routine attend déjà le serveur.';
        if (action !== 'lancer') return null;
        if (r.pause || !r.active) return 'la routine est en pause : reprends-la d’abord.';
        if (r.enCours) return 'un passage de cette routine est déjà en cours.';
        if (E.lances[r.nom] && Date.now() - E.lances[r.nom] < 5 * 60000) return 'déjà lancée il y a moins de 5 minutes : possible à ' + hmP(E.lances[r.nom] + 5 * 60000) + '.';
        return null; };
      const touche = () => { window.__HERMES_ROUTINES.at = Date.now(); };
      const detail = (nom) => { const r = R.find((x) => x.nom === nom); if (!r) return {raison: 'routine inconnue'};
        const hist = E.hist[nom].slice(-30).map((p) => Object.assign({}, p, {lanceDit: LANCES[p.lance]})).reverse(), finis = hist.length, ok = hist.filter((p) => p.resultat === 'ok').length, ko = r.resultat === 'erreur' ? hist.find((p) => p.resultat === 'erreur') : null, rf = refus(r, 'lancer');
        const pub = Object.assign({}, r); delete pub._j; delete pub._h; delete pub.ordre;
        return JSON.parse(JSON.stringify({disponible: true, raison: null, at: Date.now(), passerelle: 'active', garde: window.__HERMES_ROUTINES.garde, routine: pub, reprisePar: r.reprisePar || null, etat: etatDe(r),   /* 0.158.0 : reprisePar */ ordre: E.ordres[nom] || null, peut: {lancer: !rf, raison: rf},
          resume: E.res[nom] || null, rendu: RENDUS[nom] && E.res[nom] ? {at: E.res[nom].at, texte: RENDUS[nom]} : null, historique: hist, stats: {passages: finis, reussis: ok, taux: finis ? Math.round(ok / finis * 100) : null, dureeMoyenne: finis ? Math.round(hist.reduce((s, p) => s + p.duree, 0) / finis) : null},
          erreur: r.resultat === 'erreur' ? {cause: r.cause, quand: r.dernier, detail: ko ? ko.erreur : null, conseil: r.cause === 'limite du forfait' ? 'La limite du forfait Claude a coupé ce passage : reprise vers 17 h 40, elle repartira seule.' : 'Erreur pendant le passage. Si elle se répète, change ce qu’il faut puis relance-la.', relancer: true} : null,
          plafonds: {lancersParJour: 12, ecartMinutes: 5, horairesParJour: 6}})); };
      const ordre = (b) => { const r = R.find((x) => x.nom === (b && b.nom)), action = b && b.action;
        if (!r || !['lancer', 'pause', 'reprendre', 'horaire'].includes(action)) return {ok: false, error: 'Routine ou action inconnue.'};
        const rf = refus(r, action); if (rf) return {ok: false, error: 'Refusé : ' + rf};
        const t = Date.now(), o = E.ordres[r.nom] = {id: 'o' + t, routine: r.nom, action, at: t, etat: 'posé', fini: false, texte: 'Demandé à ' + hmP(t) + ' — en attente du serveur…'};
        setTimeout(() => {
          if (action === 'pause') { r.pause = {depuis: iso(Date.now()), par: 'jarvis'}; r.active = false; r.prochain = null; Object.assign(o, {etat: 'fait', fini: true, texte: 'En pause depuis ' + hmP(t) + ', jusqu’à nouvel ordre.'}); }
          else if (action === 'reprendre') { r.pause = null; r.active = true; r.prochain = prochain(r); Object.assign(o, {etat: 'fait', fini: true, texte: 'Reprise à ' + hmP(t) + '.'}); }
          else if (action === 'horaire') { if (b.origine) { r.moment = r.origine; r.forme = hrForme(r._j, r._h); } else { r.forme = {jours: b.jours, heures: b.heures}; r.moment = moment(r.forme); }
            r.modifie = r.moment !== r.origine; if (r.active) r.prochain = prochain(r);
            Object.assign(o, {etat: 'fait', fini: true, texte: b.origine ? 'Horaire d’origine remis — pris en compte à ' + hmP(t) + '.' : 'Horaire changé — pris en compte à ' + hmP(t) + ' : ' + r.moment + '.'}); }
          else if (SCEN.hermesRefus) Object.assign(o, {etat: 'refusé', fini: true, raison: 'limite', texte: 'Refusé à ' + hmP(t) + ' : la limite du forfait Claude est atteinte : reprise vers 17 h 40, elle repartira seule.'});
          else { r.enCours = true; E.lances[r.nom] = t; Object.assign(o, {etat: 'en cours', texte: 'Demandé à ' + hmP(t) + ' — en cours…'});
            setTimeout(() => { const fin = Date.now(); r.enCours = false; r.dernier = iso(fin); r.resultat = 'ok'; r.cause = null;
              const texte = r.mode === 'réel' ? 'Passage lancé à la main : ' + (FAITS[r.nom] || 'rien de neuf.') : null;
              E.hist[r.nom].push({fin: iso(fin), debut: iso(fin - 3000), duree: 3, mode: r.mode, resultat: 'ok', cause: null, lance: 'jarvis', ordre: o.id, erreur: null, resume: texte}); if (texte) E.res[r.nom] = {at: fin, texte};
              Object.assign(o, {etat: 'terminé', fini: true, resultat: 'ok', fin: iso(fin), texte: 'Lancée à ' + hmP(t) + ', terminée à ' + hmP(fin) + ' : réussie.'}); liste(); touche(); }, 3400); }
          liste(); touche(); }, 700);
        return {ok: true, ordre: JSON.parse(JSON.stringify(o))}; };
      const liste = () => { R.forEach((r) => { const o = E.ordres[r.nom]; if (o && !o.fini) r.ordre = {action: o.action, etat: o.etat, texte: o.texte}; else delete r.ordre; }); };
      window.__HERMES_ADMIN = {
        detail: (nom) => { liste(); return Promise.resolve(detail(nom)); },
        ordre: (b) => { const x = ordre(b); liste(); touche(); return Promise.resolve(x); },
        tout: (action) => { if (!['pause', 'reprendre'].includes(action)) return Promise.resolve({ok: false, error: 'Seulement « pause » ou « reprendre ».'});
          const faits = [], ref = [];
          R.filter((r) => r.posee && (action === 'pause' ? r.active && !r.pause : !!r.pause || !r.active)).forEach((r) => { const x = ordre({nom: r.nom, action}); (x.ok ? faits : ref).push({nom: r.nom, libelle: r.libelle, raison: x.error}); });
          liste(); touche(); return Promise.resolve({ok: true, action, faits, refus: ref}); }};
      /* 0.120.0 : la pause « jusqu'à la remise à zéro de la semaine » (date inventée : dans trois jours) */
      if (SCEN.remise) { const RZ = now + 3 * 864e5, REP = {}, A0 = window.__HERMES_ADMIN; window.__HERMES_ROUTINES.remise = RZ;
        window.__HERMES_ADMIN = {detail: (nom) => A0.detail(nom).then((d) => ({...d, remise: RZ, reprisePrevue: REP[nom] || null})),
          ordre: (b) => { if (b.jusqua !== undefined && (b.action !== 'pause' || b.jusqua !== 'remise')) return Promise.resolve({ok: false, error: 'Refusé.'}); const {jusqua, ...c} = b;
            return A0.ordre(c).then((x) => { if (x.ok && (b.action === 'pause' || b.action === 'reprendre')) { delete REP[b.nom]; if (jusqua) REP[b.nom] = RZ + 300000; } return jusqua && x.ok ? {...x, reprise: RZ + 300000} : x; }); },
          tout: (action, jusqua) => A0.tout(action).then((x) => { if (x.ok && jusqua) { x.faits.forEach((f) => { REP[f.nom] = RZ + 300000; }); x.reprise = RZ + 300000; } window.__HERMES_ROUTINES.remise = RZ; return x; })}; }
    }
  }
  /* 0.85.0 : l'espace « Travail » de la maquette (données inventées, même forme que GET /api/travail) */
  /* 0.86.0 : une note de frais d'Hermes à valider (données inventées, même forme que GET /api/jours/notes) */
  if (SCEN.notes) window.__NOTES = {notes: [{cle: 'box:2026-11', sorte: 'box', mois: '2026-11', nom: 'Note de la box', etat: 'a_valider', valide: false, montant: 39, date: '2026-11-05', jours: null,
    champs: [['Date', '05/11/2026'], ['Vendeur', 'Fournisseur inventé'], ['Catégorie', 'Internet'], ['Montant TTC', '39,00'], ['Commentaire', 'Box novembre 2026']], justificatif: 'facture.pdf', taille: 48213,
    empreinte: 'abcdef0123456789abcdef0123456789', texte: 'Préparée et vérifiée à blanc sur le portail.', at: now - 3600000}]};
  /* 0.194.0 : une note de la box pas créée (coupée en route), à relancer ; celle du mois d'avant, aussi en échec, ne revient pas (données inventées) */
  if (SCEN.notesEchec) { const nb = {sorte: 'box', nom: 'Note de la box', valide: false, montant: 39, jours: null, champs: [['Date', '05/12/2026'], ['Vendeur', 'Fournisseur inventé'], ['Montant TTC', '39,00']], justificatif: 'facture.pdf', taille: 48213};
    window.__NOTES = {notes: [{...nb, cle: 'box:2026-12', mois: '2026-12', etat: 'echec', date: '2026-12-05', empreinte: '0123456789abcdef0123456789abcdef', texte: 'Pas créée : la connexion d’Hermes a été coupée en route.', at: now - 1800000},
      {...nb, cle: 'box:2026-11', mois: '2026-11', etat: 'echec', date: '2026-11-05', empreinte: 'abcdef0123456789abcdef0123456789', texte: 'Pas créée : alerte du portail.', at: now - 30 * 864e5}]}; }
  /* 0.120.0 : ses commandes lues dans ses mails (marchands, articles, numéros et montants inventés) */
  if (SCEN.commandes) { const ci = (n) => { const d = new Date(Date.now() + n * 864e5); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
    const lien = (f) => ({objet: 'Confirmation de commande', url: 'https://mail.google.com/mail/u/0/#all/' + f});
    /* 0.126.0 : la forme de la 0.126.0 du serveur : le titre est le produit principal, chaque article a sa variante et son prix, le détail du
       prix, le colis (transporteur, numéro, adresse de suivi), la facture jointe, une chronologie à la minute qui dit qui a écrit */
    const et = (n, heure, statut, texte, de, f) => ({le: ci(n), heure, statut, texte, de, mail: f ? 'https://mail.google.com/mail/u/0/#all/' + f : ''});
    const cmd = (o) => ({total: null, prevue: null, prevueFin: null, transporteur: '', suiviUrl: '', retour: null, main: false, finie: false, autres: Math.max(0, o.articles.length - 1), prix: {sousTotal: null, livraison: null, taxes: null, remise: null, total: o.total || null}, colis: {transporteur: o.transporteur || '', numero: '', url: o.suiviUrl || ''}, retraitJusqua: null, facture: null, ...o});
    window.__CODES_COLIS = {c3: [{codes: ['012345'], visuels: [], le: ci(-1), mail: 'https://mail.google.com/mail/u/0/#all/f3'}]};
    window.__COMMANDES = {maj: now, lecture: {enCours: false, erreur: ''}, commandes: [
      cmd({id: 'c1', marchand: 'Jouet Exemple', numero: 'EX12345', titre: 'Lecteur audio pour enfant', articles: [{nom: 'Lecteur audio pour enfant', quantite: 1, photo: '', prix: 101.04, variante: '', principal: true}, {nom: 'Housse de transport', quantite: 1, photo: '', prix: 18.97, variante: 'Rose', principal: false}], total: 120.01, statut: 'en_livraison', commandeLe: ci(-2), prevue: ci(1), prevueFin: ci(1), transporteur: 'Colissimo', suiviUrl: 'https://suivi.example.org/colis/EX12345', mail: lien('f1'),
        prix: {sousTotal: 120.01, livraison: 0, taxes: null, remise: null, total: 120.01}, colis: {transporteur: 'Colissimo', numero: '6A01234567890', url: 'https://suivi.example.org/colis/EX12345'},
        etapes: [et(-2, '21:14', 'commandee', 'Commande confirmée', 'Jouet Exemple', 'f1'), et(-1, '17:02', 'expediee', 'Expédiée par Colissimo', 'Jouet Exemple', 'f1b'), et(-1, '23:40', 'expediee', 'En transit chez Colissimo', 'Colissimo', 'f1c'), et(0, '07:31', 'en_livraison', 'En cours de livraison', 'Colissimo', 'f1d')]}),
      cmd({id: 'c2', marchand: 'Boutique Exemple', numero: 'EX20002', titre: 'Parfum inventé 75 ml', articles: [{nom: 'Échantillon inventé', quantite: 1, photo: '', prix: 0, variante: '1,5 ml', principal: false}, {nom: 'Coffret découverte', quantite: 2, photo: '', prix: 0, variante: '7 × 1,5 ml', principal: false}, {nom: 'Parfum inventé 75 ml', quantite: 1, photo: '', prix: 200, variante: 'Eau de parfum', principal: true}], total: 200, statut: 'commandee', commandeLe: ci(0), prevue: ci(3), prevueFin: ci(6), mail: lien('f2'),
        prix: {sousTotal: 200, livraison: 0, taxes: 33.33, remise: null, total: 200}, facture: {nom: 'facture-EX20002.pdf', mail: 'https://mail.google.com/mail/u/0/#all/f2'},
        etapes: [et(0, '11:48', 'commandee', 'Commande confirmée', 'Boutique Exemple', 'f2')]}),
      cmd({id: 'c3', codeDisponible: true, marchand: 'Couches Exemple', numero: 'EX30003', titre: 'Couches taille 4, lot du mois', articles: [{nom: 'Couches taille 4, lot du mois', quantite: 1, photo: '', prix: null, variante: '', principal: true}], total: 54.9, statut: 'a_retirer', commandeLe: ci(-5), prevue: ci(-1), prevueFin: ci(-1), transporteur: 'Mondial Relay', mail: lien('f3'), retraitJusqua: ci(6),
        colis: {transporteur: 'Mondial Relay', numero: '12345678', url: ''},
        etapes: [et(-5, '03:10', 'commandee', 'Commande confirmée', 'Couches Exemple', 'f3'), et(-3, '14:20', 'expediee', 'Remise à Mondial Relay', 'Couches Exemple', 'f3b'), et(-1, '10:05', 'a_retirer', 'Disponible en point de retrait jusqu’au ' + ci(6).slice(8) + '/' + ci(6).slice(5, 7), 'Mondial Relay', 'f3c')]}),
      cmd({id: 'c4', marchand: 'Librairie Exemple', numero: 'EX40004', titre: 'Livre illustré', articles: [{nom: 'Livre illustré', quantite: 1, photo: '', prix: 18.5, variante: '', principal: true}], total: 18.5, statut: 'livree', commandeLe: ci(-9), livreLe: ci(-3), prevue: ci(-3), prevueFin: ci(-3), transporteur: 'La Poste', retour: {jusqua: ci(11), estime: true}, mail: lien('f4'), finie: true,
        etapes: [et(-9, '09:00', 'commandee', 'Commande confirmée', 'Librairie Exemple', 'f4'), et(-6, '16:45', 'expediee', 'Expédiée', 'Librairie Exemple', 'f4b'), et(-3, '12:12', 'livree', 'Livrée', 'La Poste', 'f4c')]}),
      cmd({id: 'c6', marchand: 'Maison Exemple', numero: 'EX60006', titre: 'Lampe de bureau LED', articles: [{nom: 'Lampe de bureau LED', quantite: 1, photo: '', prix: 49, variante: '', principal: true}], total: 49, statut: 'expediee', commandeLe: ci(-1), prevue: ci(1), prevueFin: ci(1), transporteur: 'Chronopost', mail: lien('f6'),
        colis: {transporteur: 'Chronopost', numero: 'CH123456789', url: ''},
        etapes: [et(-1, '10:00', 'commandee', 'Commande confirmée', 'Maison Exemple', 'f6'), et(0, '06:15', 'expediee', 'Expédiée par Chronopost', 'Maison Exemple', 'f6b')]}),
      cmd({id: 'c5', marchand: 'Boutique Exemple', numero: 'EX20001', titre: 'Parfum inventé 75 ml', articles: [{nom: 'Parfum inventé 75 ml', quantite: 1, photo: '', prix: 200, variante: '', principal: true}], total: 200, statut: 'annulee', commandeLe: ci(0), mail: lien('f5'), finie: true,
        etapes: [et(0, '09:30', 'commandee', 'Commande confirmée', 'Boutique Exemple', 'f5'), et(0, '10:02', 'annulee', 'Commande annulée', 'Boutique Exemple', 'f5b')]})],
      propositions: [{id: 'p1', commande: 'c1', produit: 'Aspirateur Beta V9 Absolute', ligne: 6, prix: 689, le: ci(0), texte: 'Tu as commandé « Aspirateur Beta V9 Absolute » chez Marque Beta : je ferme le suivi du prix de « Aspirateur Beta V9 Absolute » ?'}]}; }
  /* 0.121.0 : un délai qui expire sur ses commandes (`commandes: 'delai'`) : un retour qui finit dans deux jours, un colis qui attend en point de retrait */
  /* 0.152.0 : les pages surveillées (adresses et textes inventés) ; `pages: 'vide'` : aucune ; `pages: 'off'` : pas installé */
  if (SCEN.pages !== 'aucun') { const il = (h) => Date.now() - h * 3600000;
    window.__PAGES = SCEN.pages === 'off' ? {installe: false, erreur: '', pages: []} : {installe: true, erreur: '', pages: SCEN.pages === 'vide' ? [] : [
      {id: 'pg1', url: 'https://mairie.exemple.fr/inscriptions-periscolaire', titre: 'Inscriptions périscolaires', ajoutee: il(120), verifiee: il(1), erreur: '', dernier: {at: il(3), ajouts: ['Ouverture des inscriptions le 15 janvier (exemple inventé).', 'Formulaire en ligne à partir de 8 h.'], retraits: 1}},
      {id: 'pg2', url: 'https://boutique.exemple.org/produit/lampe-inventee', titre: '', ajoutee: il(48), verifiee: il(5), erreur: 'Got HTTP 403', dernier: null},
      {id: 'pg3', url: 'https://concerts.exemple.net/billetterie', titre: 'Billetterie inventée', ajoutee: il(20), verifiee: il(2), erreur: '', dernier: null}]}; }
  /* 0.151.0 : la photo de l'article (sur le serveur : prise dans le mail de commande ; ici une image inventée) */
  if (SCEN.commandes === 'photo' && window.__COMMANDES) window.__COMMANDES.commandes[0].articles[0].photo = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><rect width="160" height="160" fill="#dbeafe"/><rect x="40" y="30" width="80" height="100" rx="14" fill="#2563eb"/><circle cx="80" cy="70" r="18" fill="#bfdbfe"/></svg>');
  if (SCEN.commandes === 'delai' && window.__COMMANDES) { const ci = (n) => { const d = new Date(Date.now() + n * 864e5); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }, L = window.__COMMANDES.commandes;
    const c4 = L.find((c) => c.id === 'c4'), c3 = L.find((c) => c.id === 'c3'); c4.retour = {jusqua: ci(2), estime: true};
    c4.alerte = {genre: 'retour', jours: 2, texte: 'Retour possible encore 2 jours (jusqu’au ' + ci(2).slice(8) + '/' + ci(2).slice(5, 7) + ', date estimée : 14 jours après la livraison).'};
    c3.etapes[2].le = ci(-5); c3.alerte = {genre: 'retrait', jours: 5, texte: 'Ton colis t’attend en point de retrait depuis 5 jours : un point de retrait ne le garde que quelques jours avant de le renvoyer.'}; }
  /* 0.135.0 (`commandes: 'doublon'`, ses captures du 2/12/2026, boutiques et articles inventés) : la même commande vue chez la place de marché
     (avec l'article, sa marque à part) et chez le vendeur sans article (titre = le vendeur, jamais « Commande chez … ») : la question « Est-ce la
     même commande ? » ; un achat nommé par l'IA (« Coffret de parfums ») chez un vendeur nettoyé (plus « Customer Service (…) ») */
  if (SCEN.commandes === 'doublon' && window.__COMMANDES) { const ci = (n) => { const d = new Date(Date.now() + n * 864e5); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }, L = window.__COMMANDES.commandes;
    const base = (o) => ({total: null, prevue: null, prevueFin: null, transporteur: '', suiviUrl: '', retour: null, main: false, finie: false, autres: 0, marque: '', prix: {sousTotal: null, livraison: null, taxes: null, remise: null, total: o.total || null}, colis: {transporteur: '', numero: '', url: ''}, retraitJusqua: null, facture: null, mail: {objet: 'Confirmation de commande', url: ''}, ...o});
    L.push(base({id: 'c7', marchand: 'Galerie Exemple', numero: '5551234', titre: 'Maison de poupée', marque: 'Poupees Exemple', articles: [{nom: 'Maison de poupée', marque: 'Poupees Exemple', quantite: 1, photo: '', prix: 88.9, variante: '', principal: true}], total: 88.9, statut: 'commandee', commandeLe: ci(-2), etapes: [{le: ci(-2), heure: '19:00', statut: 'commandee', texte: 'Commande confirmée', de: 'Galerie Exemple', mail: ''}]}),
      base({id: 'c8', marchand: 'Poupées Exemple', numero: '7001', titre: '', articles: [], total: null, statut: 'commandee', commandeLe: ci(-1), etapes: [{le: ci(-1), heure: '09:00', statut: 'commandee', texte: 'Commande confirmée', de: 'Poupées Exemple', mail: ''}]}),
      base({id: 'c9', marchand: 'Parfumerie Exemple', numero: 'PE1234', titre: 'Coffret de parfums', articles: [], total: 245, statut: 'preparee', commandeLe: ci(-3), etapes: [{le: ci(-3), heure: '10:00', statut: 'commandee', texte: 'Commande confirmée', de: 'Parfumerie Exemple', mail: ''}]}));
    const r = (c) => ({id: c.id, titre: c.titre, marchand: c.marchand, numero: c.numero, commandeLe: c.commandeLe, total: c.total, statut: c.statut});
    window.__COMMANDES.doublons = [{id: 'd1', a: 'c7', b: 'c8', le: ci(-1), texte: 'Est-ce la même commande ? « Maison de poupée » chez Galerie Exemple, et l’achat chez Poupées Exemple.', commandes: [r(L.find((c) => c.id === 'c7')), r(L.find((c) => c.id === 'c8'))]}]; }
  /* 0.136.0 : l'espace « Jeux » (jeux, prix, boutiques et liens inventés ; même forme que GET /api/jeux). Les jaquettes de la maquette sont
     dessinées ici (SVG, pleine page, aucun fond blanc) ; sur le serveur, ce sont les jaquettes officielles de Steam et du PlayStation Store.
     `jeux: 'deplacer'` : un jeu repéré dans ses achats suivis attend son oui ; `jeux: 'vide'` : aucun jeu suivi. */
  { const ci = (n) => { const d = new Date(Date.now() + n * 864e5); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
    const jaq = (titre, a, b, w, hh) => 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + hh + '" viewBox="0 0 ' + w + ' ' + hh + '"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient><radialGradient id="r" cx=".7" cy=".25" r=".6"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#g)"/><rect width="100%" height="100%" fill="url(#r)"/><circle cx="' + w * 0.3 + '" cy="' + hh * 0.62 + '" r="' + w * 0.22 + '" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="6"/><text x="50%" y="' + hh * 0.88 + '" fill="#fff" font-family="Arial" font-weight="700" font-size="' + Math.round(w / 11) + '" text-anchor="middle">' + titre + '</text></svg>');
    const nowT = Date.now(), d18 = new Date(); d18.setHours(18, 2, 0, 0); const fin = d18.getTime() <= nowT ? d18.getTime() : d18.getTime() - 864e5, le = fin;
    const off = (o) => Object.assign({source: 'ailleurs', prixBase: null, remise: 0, sorte: 'boutique', vu: 'page', edition: 'standard', note: '', le}, o);
    const hist = (base, pas) => Array.from({length: 9}, (_, k) => ({j: ci(k - 8), prix: Math.round((base + (8 - k) * pas) * 100) / 100, boutique: 'E.Leclerc'}));
    const j1 = {id: 'jx1', nom: 'Astral Drift', plateforme: 'ps5', statut: 'suivi', ajoute: nowT - 20 * 864e5, depuis: '', achat: null, jaquette: {f: '', w: 600, h: 900, url: jaq('ASTRAL DRIFT', '#1d4ed8', '#7c3aed', 600, 900)},
      offres: [off({source: 'psn', plateforme: 'ps5', boutique: 'PlayStation Store', prix: 69.99, prixBase: 69.99, sorte: 'officiel', lien: 'https://store.playstation.com/fr-fr/product/EP0000-PPSA00000_00-ASTRALDRIFT00000', vu: ''}),
        off({plateforme: 'ps5', boutique: 'E.Leclerc', prix: 49.99, sorte: 'boite', lien: 'https://www.exemple-enseigne.fr/astral-drift-ps5'}), off({plateforme: 'ps5', boutique: 'Fnac', prix: 54.99, sorte: 'boite', lien: 'https://www.exemple-fnac.fr/astral-drift', vu: 'recherche'}),
        off({plateforme: 'ps5', boutique: 'Micromania', prix: 59.99, sorte: 'boite', lien: 'https://www.exemple-comparateur.fr/astral-drift', vu: 'comparateur', via: 'Ledenicheur'}),
        off({plateforme: 'ps5', boutique: 'Eneba', prix: 62.5, sorte: 'cle', lien: 'https://www.exemple-cles.com/psn-astral-drift', note: 'code PSN'})],
      meilleur: {prix: 49.99, boutique: 'E.Leclerc', plateforme: 'ps5', source: 'ailleurs'}, historique: hist(49.99, 1.25), histo: {psn: hist(69.99, 0).map((x) => ({j: x.j, prix: x.prix})), ps5: hist(49.99, 1.25).map((x) => ({j: x.j, prix: x.prix, b: 'E.Leclerc'}))}, maj: {officiel: le, ailleurs: le}, erreurs: {}};
    const j2 = {id: 'jx2', nom: 'Neon Harbor', plateforme: 'pc', statut: 'suivi', ajoute: nowT - 9 * 864e5, depuis: 'achats', achat: null, jaquette: {f: '', w: 1024, h: 1024, url: jaq('NEON HARBOR', '#db2777', '#0e7490', 1024, 1024)},
      offres: [off({source: 'steam', plateforme: 'pc', boutique: 'Steam', prix: 19.99, prixBase: 24.99, remise: 20, sorte: 'officiel', lien: 'https://store.steampowered.com/app/100001/', vu: ''}),
        off({plateforme: 'pc', boutique: 'Eneba', prix: 11.9, sorte: 'cle', lien: 'https://www.exemple-cles.com/neon-harbor'}), off({plateforme: 'pc', boutique: 'Sites de clés', prix: 12.2, sorte: 'cle', lien: 'https://gg.deals/game/neon-harbor/', vu: 'comparateur', via: 'GG.deals', gg: true}),   /* 0.170.0 : à sa place, comme le serveur les trie */
        off({plateforme: 'pc', boutique: 'Instant Gaming', prix: 12.49, sorte: 'cle', lien: 'https://www.exemple-instant.com/neon-harbor'}),
        off({plateforme: 'pc', boutique: 'GOG', prix: 17.99, sorte: 'officielle', lien: 'https://www.exemple-gog.com/neon_harbor'})],
      meilleur: {prix: 11.9, boutique: 'Eneba', plateforme: 'pc', source: 'ailleurs'}, historique: [{j: ci(-1), prix: 12.49, boutique: 'Instant Gaming'}, {j: ci(0), prix: 11.9, boutique: 'Eneba'}], histo: {steam: [{j: ci(-1), prix: 24.99}, {j: ci(0), prix: 19.99}], pc: [{j: ci(-1), prix: 12.49, b: 'Instant Gaming'}, {j: ci(0), prix: 11.9, b: 'Eneba'}]}, maj: {officiel: le, ailleurs: le}, erreurs: {}};
    const j3 = {id: 'jx3', nom: 'Kingdom of Ember: The Long Winter Collector', plateforme: 'les2', statut: 'suivi', ajoute: nowT - 3 * 864e5, depuis: '', achat: null, jaquette: null,
      offres: [off({source: 'psn', plateforme: 'ps5', boutique: 'PlayStation Store', prix: null, sorte: 'officiel', lien: '', vu: ''}), off({plateforme: 'ps5', boutique: 'Carrefour', prix: 39.9, sorte: 'boite', lien: 'https://www.exemple-carrefour.fr/kingdom-of-ember'}),
        off({source: 'steam', plateforme: 'pc', boutique: 'Steam', prix: 44.99, prixBase: 59.99, remise: 25, sorte: 'officiel', lien: 'https://store.steampowered.com/app/100003/', vu: ''}), off({plateforme: 'pc', boutique: 'Kinguin', prix: 33.5, sorte: 'cle', lien: 'https://www.exemple-kinguin.com/kingdom', vu: 'recherche'})],
      meilleur: {prix: 33.5, boutique: 'Kinguin', plateforme: 'pc', source: 'ailleurs'}, historique: [{j: ci(0), prix: 33.5, boutique: 'Kinguin'}], histo: {ps5: [{j: ci(0), prix: 39.9, b: 'Carrefour'}], steam: [{j: ci(0), prix: 44.99}], pc: [{j: ci(0), prix: 33.5, b: 'Kinguin'}]}, maj: {officiel: le, ailleurs: le}, erreurs: {psn: 'introuvable'}};
    const j4 = {id: 'jx4', nom: 'Pixel Odyssey', plateforme: 'pc', statut: 'achete', ajoute: nowT - 40 * 864e5, depuis: '', achat: {plateforme: 'pc', boutique: 'Steam', prix: 24.99, le: ci(-6)}, jaquette: {f: '', w: 600, h: 900, url: jaq('PIXEL ODYSSEY', '#0f766e', '#4338ca', 600, 900)},
      offres: [], meilleur: null, historique: [], maj: {}, erreurs: {}};
    /* les cases (une par plateforme : l'officiel et le meilleur d'ailleurs), calculées comme le serveur */
    const cases = (j) => (j.plateforme === 'les2' ? ['ps5', 'pc'] : [j.plateforme]).map((pf) => { const src = pf === 'ps5' ? 'psn' : 'steam', o = j.offres.find((x) => x.plateforme === pf && x.source === src);
      return {plateforme: pf, officiel: o ? Object.assign({}, o, {etat: o.prix != null ? 'ok' : (j.erreurs[src] || 'introuvable')}) : {source: src, plateforme: pf, boutique: src === 'psn' ? 'PlayStation Store' : 'Steam', prix: null, lien: '', sorte: 'officiel', etat: 'pas encore relu', le: 0},
        ailleurs: j.offres.filter((x) => x.plateforme === pf && x.source === 'ailleurs' && x.prix != null).sort((a, b) => a.prix - b.prix)[0] || null}; });
    const jeux = SCEN.jeux === 'vide' ? [] : [j1, j2, j3, j4];
    jeux.forEach((j) => { j.cases = cases(j); });
    if (SCEN.jeux === 'prevu' && jeux[0] && jeux[0].cases && jeux[0].cases[0]) { jeux[0].cases[0].ailleurs = null; jeux[0].cases[0].ailleursEtat = 'prevu'; }
    const prochaine = (() => { const d = new Date(); d.setHours(18, 0, 0, 0); if (d.getTime() <= nowT) d.setDate(d.getDate() + 1); return d.getTime(); })();
    window.__JEUX = {maj: le, enCours: false, erreurSuivis: '',
      /* 0.168.0 : les cartes PSN (même forme que GET /api/jeux) */
      cartes: {min: 50, max: 150, seuil: 0.8, maj: le, erreur: '', offres: [
        {source: 'carte', plateforme: 'ps5', valeur: 100, prix: 78.9, boutique: 'Eneba', lien: 'https://www.exemple-cles.com/psn-100', sorte: 'cle', vu: 'page', via: '', note: '', part: 0.789, le},
        {source: 'carte', plateforme: 'ps5', valeur: 50, prix: 44.99, boutique: 'E.Leclerc', lien: 'https://www.exemple-comparateur.fr/psn-50', sorte: 'boutique', vu: 'comparateur', via: 'Ledenicheur', note: '', part: 0.9, le}]}, veille: {jour: ci(0), debut: fin - 90000, fin, statut: 'ok', erreur: '', relus: 3, baisses: 1, prochaine}, jeux,
      aDeplacer: SCEN.jeux === 'deplacer' ? [{produit: 'Starfall Odyssey - PS5', ligne: 9, nom: 'Starfall Odyssey', plateforme: 'ps5', raison: 'plateforme dans le nom'}, {produit: 'Lumen Quest jeu vidéo', ligne: 11, nom: 'Lumen Quest', plateforme: '', raison: '« jeu vidéo » dans le nom'}] : [],
      calculer: cases}; }
  /* 0.121.0 : ce que JARVIS a remarqué dans ses mails (personnes, objets et dates inventés) */
  /* 0.140.0 : la Veille IA rendue par Nod (modèles, agents, sources et liens inventés) ; `veilleIA: 'vide'` : pas encore de passage */
  { const ci = (n) => { const d = new Date(Date.now() + n * 864e5); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
    const P = (o) => Object.assign({sortie: ci(-1), lien: 'https://exemple.ai/' + String(o.titre).toLowerCase().replace(/[^a-z0-9]+/g, '-'), cout: '', risque: '', source: 'exemple.ai'}, o);
    /* 0.178.0 : la veille ne parle que de SES outils (versions et liens inventés) ; un nouvel outil à part, avec ce qu'il rapporterait ; ce que
       JARVIS a laissé de côté (`horsSujet`) ; ses décisions par point. Scénarios : `veilleIA: 'tranche'` (deux points déjà tranchés),
       `veilleIA: 'rien'` (dernier passage : rien de neuf pour ses outils). */
    const O = (id, nom, role, alias) => ({id, nom, role, jusqua: '', alias: alias || [nom.toLowerCase()]});
    const outils = [O('claude-code', 'Claude Code', 'Le moteur de JARVIS sur ton serveur'), O('claude', 'Claude (modèles et abonnement Max)', 'Ton seul fournisseur de modèles', ['claude', 'sonnet', 'opus']), O('mcp', 'MCP (le protocole)', 'Le serveur MCP de JARVIS', ['mcp']),
      O('openbot', 'OpenBot', 'Ton assistant sur iPhone'), O('nod', 'Nod', 'Les routines du web'), O('hermes', 'Hermes Agent', 'CRA et notes de frais sur le portail', ['hermes agent', 'hermes']), O('memoire', 'Hindsight (la mémoire)', 'La mémoire de JARVIS', ['hindsight']),
      O('dotnet', '.NET (ton travail)', 'Ton métier de développeur back-end', ['.net', 'dotnet', 'asp.net core'])];
    const p1 = [
      P({id: 'v1', titre: 'Claude Code 2.1.999 : les skills servis par un serveur MCP', outil: 'claude-code', outilNom: 'Claude Code', genre: 'maj', categorie: 'skill', source: 'Notes de version', quoi: 'Les skills d’un serveur MCP apparaissent dans Claude Code comme les siens, avec un nouveau hook qui peut refuser une commande.',
        chezToi: 'Le serveur MCP de JARVIS fournirait lui-même ses skills à Claude : une consigne changée dans JARVIS vaudrait partout, sans la recopier dans chaque agent.', scenario: 'Exposer une skill d’essai depuis le MCP de JARVIS, la lire depuis une session, puis décider pour les autres.', cout: 'Une demi-journée de développement', risque: 'Bêta : une skill venue d’un serveur reste à relire.'}),
      P({id: 'v2', titre: 'Nod 0.99 : réveil par webhook et mémoire par routine', outil: 'nod', outilNom: 'Nod', genre: 'maj', categorie: 'agent', source: 'Notes de version + Hacker News', sortie: ci(-2), quoi: 'Nod peut être réveillé par une adresse web et garde une mémoire propre à chaque routine.',
        chezToi: 'JARVIS réveillerait Nod dès qu’un prix suivi bouge, au lieu de tout relire le dimanche : la page Achats serait à jour dans l’heure.', scenario: 'Un webhook « prix a bougé » de JARVIS vers Nod, borné à la routine Prix suivis.', cout: 'Forfait : quelques passages courts par semaine', risque: 'Une adresse de réveil de plus à protéger (jeton, hôte local).'}),
      P({id: 'v3', titre: 'OpenBot 0.99 : les pièces jointes lues dans le chat', outil: 'openbot', outilNom: 'OpenBot', genre: 'maj', categorie: 'agent', source: 'Notes de version', quoi: 'Un PDF ou une photo envoyés dans le chat sont lus par l’agent, sans passer par un connecteur.',
        chezToi: 'Tu enverrais une facture à l’Assistant depuis l’iPhone : il la résume et prépare la réponse, sans que tu la déposes d’abord dans Papiers.', scenario: 'Mettre OpenBot à jour, puis un essai avec trois documents déjà rangés.', cout: 'Forfait : un passage par document', risque: 'Un document lu hors de JARVIS : rien de bancaire.'}),
      P({id: 'v4', titre: 'Claude Sonnet 9 Mini : deux fois plus rapide, même forfait', outil: 'claude', outilNom: 'Claude (modèles et abonnement Max)', genre: 'maj', categorie: 'modele', source: 'Blog officiel', quoi: 'Une version légère, meilleure sur les tâches d’outils selon l’éditeur et deux revues indépendantes.',
        chezToi: 'Ta Veille du matin lit 30 à 60 mails : le tri prendrait deux fois moins de temps et de forfait, en gardant Sonnet pour rédiger les réponses.', scenario: 'Faire passer le tri du courrier sur ce modèle une semaine, puis comparer les mails ratés.', cout: 'Forfait : environ 40 % de moins sur le tri', risque: 'Peut rater un mail urgent mal formulé.'}),
      P({id: 'v5', titre: '.NET 99 aperçu 1 : AOT plus léger pour ASP.NET Core', outil: 'dotnet', outilNom: '.NET (ton travail)', genre: 'maj', categorie: 'dotnet', source: 'Blog .NET', sortie: ci(-3), quoi: 'Les applications compilées en avance démarrent 30 % plus vite.', chezToi: 'Utile côté travail (API de tes clients), rien à changer chez JARVIS.', scenario: 'Le noter pour la prochaine mise à jour d’un projet.', cout: '', risque: ''}),
      P({id: 'v6', titre: 'Appelle-tout 1.0 : un agent qui téléphone et réserve', outil: '', outilNom: 'Appelle-tout', genre: 'nouveau', categorie: 'agent', source: 'Site officiel + deux revues', quoi: 'Un agent vocal qui appelle un restaurant ou un cabinet et prend le rendez-vous.',
        gain: 'Téléphoner et réserver à ta place : aucun de tes agents ne le fait aujourd’hui.', remplace: 'Rien : il compléterait OpenBot, qui lui confierait les appels.', chezToi: 'Sorties du week-end proposerait « je réserve ? » au lieu d’un numéro à appeler.', scenario: 'Un essai sur une réservation de restaurant, avec ton oui avant chaque appel.', cout: 'Un abonnement de plus', risque: 'Il parle en ton nom : à borner strictement.'})];
    const p0 = [P({id: 'v0', titre: 'Claude Max : les limites de la semaine comptées autrement', outil: 'claude', outilNom: 'Claude (modèles et abonnement Max)', genre: 'maj', categorie: 'abonnement', source: 'Page d’aide officielle', sortie: ci(-4), quoi: 'Les limites de la semaine sont comptées autrement pour les outils lancés en arrière-plan.', chezToi: 'OpenBot, Nod et JARVIS partagent la même semaine : les routines de nuit pèseraient moins.', scenario: 'Rien à faire, à surveiller sur la jauge d’usage.', cout: '', risque: ''})];
    const debutJour = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0).getTime();
    const at1 = Math.max(debutJour, Date.now() - 5 * 3600e3);   /* reste aujourd'hui même entre 0 h et 5 h (seg 140) */
    const hors1 = [{titre: 'Agent Exemple 3 : un nouveau mode', raison: 'un outil qu’il n’a pas'}, {titre: 'Éditeur Exemple 2 : politiques gérées', raison: 'un outil qu’il n’a pas'}];
    window.__VEILLE_IA = SCEN.veilleIA === 'vide' ? {dernier: null, passages: [], outils, decisions: {}} : (() => {
      const passages = [{at: at1, par: 'Nod Web', points: p1, aEssayer: 1, nonControle: ['Un fil de forum sur Claude Sonnet 10 (rumeur, page officielle muette)'], manuel: false, horsSujet: hors1}, {at: at1 - 3 * 864e5, par: 'Nod Web', points: p0, aEssayer: 0, nonControle: [], manuel: true, horsSujet: []}];
      if (SCEN.veilleIA === 'rien') passages.unshift({at: at1 + 60000, par: 'Nod Web', points: [], aEssayer: null, nonControle: [], manuel: false, horsSujet: hors1.slice(0, 1)});
      const dc = (p, choix, j) => Object.assign({}, p, {choix, at: Date.now() - j * 864e5});
      return {dernier: passages[0], passages, outils, decisions: SCEN.veilleIA === 'tranche' ? {v4: dc(p1[3], 'voulu', 0), v6: dc(p1[5], 'ecarte', 0), v0: dc(p0[0], 'fait', 2)} : {}}; })();
    /* 0.178.0 : `veilleIA: 'panne'` : le serveur ne rend pas la veille (la lecture échoue, comme un 401 ou un 502) ; `veilleIA: 'long'` : des
       textes au plus long de ce que le serveur garde, avec des mots insécables (mise en page mesurée au banc) */
    if (SCEN.veilleIA === 'panne') window.__VEILLE_IA = {panne: true};
    if (SCEN.veilleIA === 'long') { const L = (n) => ('Une phrase longue qui décrit dans le détail ce que la nouveauté change dans ton système et pourquoi elle compte. ').repeat(9).slice(0, n), M = 'jarvis-os/openbot/routines/veille-du-matin/une-consigne-tres-longue-sans-espace-du-tout.md';
      Object.assign(window.__VEILLE_IA.passages[0].points[1], {titre: 'Nod 0.99.123456789-beta.2026.12.07 : ' + M + ' et un titre qui va jusqu’au bout des 120 caractères gardés par le serveur'.slice(0, 40), quoi: L(600), chezToi: M + ' ' + L(520), scenario: L(600), cout: L(120), risque: M + ' ' + L(70), source: 'Notes de version + Hacker News + une chaîne YouTube au nom très long'});
      Object.assign(window.__VEILLE_IA.passages[0].points[5], {outilNom: 'Un-nouvel-outil-au-nom-interminable-sans-espace-1.0', gain: L(400), remplace: L(200)}); }
    /* 0.181.0 : `veilleIA: 'majeure'` : le nouvel outil du passage est une sortie majeure (un agent grand public devenu disponible en France) */
    /* 0.213.0 : `veilleIA: 'versions'` : trois versions de Claude Code dans la dernière veille (2.1.999, 2.1.998 « à regarder d'abord »,
       v2.1.997) et une plus ancienne encore à trancher dans la veille d'avant (2.1.990) ; Nod 0.98 déjà retenu avant (la 0.99 de la
       dernière veille, plus récente, reste à trancher) ; OpenBot 0.100 déjà retenu avant (la 0.99 de la dernière veille est dépassée) */
    if (SCEN.veilleIA === 'versions' || SCEN.veilleIA === 'installee') { const VV = window.__VEILLE_IA, pN = VV.passages[0], pA = VV.passages[1], cc = {outil: 'claude-code', outilNom: 'Claude Code', genre: 'maj', categorie: 'outil', source: 'Notes de version'};
      pN.points.splice(1, 0, P(Object.assign({id: 'v7', titre: 'Claude Code 2.1.998 : un hook quand une routine est coupée', quoi: 'Un hook Interrupt part quand une session s’arrête en cours de route.', chezToi: 'JARVIS noterait au Journal une routine coupée par la limite du forfait.', scenario: 'Brancher un hook Interrupt qui écrit une ligne ALERTE.'}, cc)),
        P(Object.assign({id: 'v8', titre: 'Claude Code v2.1.997 : outils MCP sans attente', quoi: 'Les outils d’un serveur MCP en HTTP arrivent sans délai.', chezToi: 'Les outils de JARVIS apparaissent tout de suite dans une mission.', scenario: 'Rien de plus que la mise à jour.'}, cc)));
      pN.aEssayer = 1;
      pA.points.push(P(Object.assign({id: 'v9', titre: 'Claude Code 2.1.990 : skills servis par un serveur MCP corrigés', sortie: ci(-5), quoi: 'Les skills d’un serveur MCP ne disparaissent plus au démarrage.', chezToi: 'Une skill de JARVIS servie par son MCP resterait visible.', scenario: 'Refaire l’essai d’une skill en lecture seule.'}, cc)),
        P({id: 'v10', titre: 'Nod 0.98 : mémoire automatique', outil: 'nod', outilNom: 'Nod', genre: 'maj', categorie: 'agent', sortie: ci(-5), quoi: 'Nod retient seul ce qui revient d’une routine à l’autre.', chezToi: 'Tes routines disent « ne retiens rien » : à vérifier.', scenario: 'Relire sa mémoire après quelques routines.'}),
        P({id: 'v11', titre: 'OpenBot 0.100 : les routines en parallèle', outil: 'openbot', outilNom: 'OpenBot', genre: 'maj', categorie: 'agent', sortie: ci(-5), quoi: 'Deux routines peuvent tourner en même temps.', chezToi: 'La Veille et le Bilan le même matin.', scenario: 'Mettre OpenBot à jour.'}));
      const dv = (p, choix, j) => Object.assign({}, p, {choix, at: Date.now() - j * 864e5});
      VV.decisions = {v10: dv(pA.points[2], 'voulu', 3), v11: dv(pA.points[3], 'voulu', 3)};
      /* 0.215.0 : `veilleIA: 'installee'` : Nod 0.99 est la version installée (le serveur la sert dans `outils`) ; la 0.98 retenue est passée
         seule à « fait » (le serveur le fait à la lecture) ; la 0.99 de la dernière veille ne se propose plus */
      if (SCEN.veilleIA === 'installee') { VV.outils.find((o) => o.id === 'nod').installee = '0.99'; Object.assign(VV.decisions.v10, {choix: 'fait', faitLe: Date.now() - 3600e3, auto: 'version 0.99 installée'}); } }
    if (SCEN.veilleIA === 'majeure') Object.assign(window.__VEILLE_IA.passages[0].points[5], {majeure: true, titre: 'Agent Exemple : disponible en France', outilNom: 'Agent Exemple', gain: 'Des enseignes partenaires que ton bot Achats ne peut pas ouvrir.', remplace: 'Concurrent d’OpenBot : à essayer à part, sans tes mails.'});
    /* 0.141.0 : « Lancer maintenant » ; `veilleIA: 'enCours'` : une veille lancée il y a 3 min ; `veilleIA: 'nonRelie'` : pas de lancement à la demande */
    Object.assign(window.__VEILLE_IA, {lancable: SCEN.veilleIA !== 'nonRelie', enCours: SCEN.veilleIA === 'enCours' ? {depuis: Date.now() - 180000} : null, sansReponse: null});
    /* 0.178.0 : le point 2 du texte parle d'un outil qu'il n'a pas : l'app le laisse de côté ; le point à regarder d'abord est le 3 */
    /* 0.146.0 : `veilleIA: 'secours'` : le dernier passage n'a rendu que du texte (compte rendu de routine_fin), plus récent que les cartes ;
       `veilleIA: 'secoursSeul'` : aucune veille en cartes, seulement ce texte. Contenu inventé. */
    if (/^secours/.test(SCEN.veilleIA || '')) { if (SCEN.veilleIA === 'secoursSeul') Object.assign(window.__VEILLE_IA, {dernier: null, passages: []});
      /* 0.154.0 / 0.159.0 : la forme réelle du compte rendu de Nod (date (AAAA-MM-JJ) — URL en fin de titre, espace avant « ; »), contenu inventé */
      window.__VEILLE_IA.secours = {at: Date.now() - 20 * 60000, texte: 'Veille IA du 3/12/2026 (exemple inventé)\n\n'
        + '1. Claude Code 2.1.999 : skills servis par les serveurs MCP (bêta)\n- Ce qui sort : 25/11/2026, les skills d\'un serveur MCP apparaissent dans le menu / ; nouveau hook qui peut refuser une commande. https://exemple.org/notes/2.1.999\n- Chez toi : le serveur MCP de JARVIS pourrait fournir lui-même ses skills au Claude Code du serveur.\n- Scénario : exposer un skill de test depuis le MCP JARVIS. Coût : faible. Risque : bêta, un skill venu d\'un serveur doit rester sous contrôle.\n\n'
        + '2. Modèle Exemple 8 : plus rapide, même prix (2026-12-01) — https://exemple.org/modele-8\n- Ce qui sort : un modèle plus rapide.\n- Chez toi : la Veille du matin passerait en moins d\'une minute.\n- Scénario : un essai à blanc de la Veille avec ce modèle. Coût : aucun surcoût de forfait ; 15 minutes de réglage. Risque : faible.\n\n'
        + '3. OpenBot 0.99 : un outil qui écrit <b>pas une balise</b>\n- Ce qui sort : une note de version.\n- Chez toi : rien à faire pour l\'instant.\n\n'
        + '🎯 À essayer en premier : 3 (OpenBot 0.99)\n\nNon contrôlé : un forum fermé ; une vidéo sans date.'}; } }
  /* 0.145.0 : l'espace « Nod » (données inventées, même forme que GET /api/nod, GET /api/nod/routine, POST /api/nod/routine/lancer et /etat).
     Scénarios : `nodNonRelie`, `nodIndispo`, `nodEnCours`, `nodErreur`, `nodVide` (0.155.0 : Prix suivis « réussi » chez Nod sans compte rendu reçu). */
  {
    const iso = (ms) => new Date(ms).toISOString().slice(0, 19) + 'Z';
    const occ = (jours, hh, mi, sens) => { for (let k = 0; k < 9; k++) { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + sens * k, hh, mi);
      if ((!jours || jours.includes(d.getDay())) && (sens < 0 ? d <= now : d > now)) return iso(+d); } return null; };
    const relie = !SCEN.nodNonRelie, joignable = relie && !SCEN.nodIndispo, disponible = relie && joignable;
    const R = [
      {nom: 'digest-ia', titre: 'JARVIS : Veille IA (tous les 3 jours)', libelle: 'Veille IA',
        quoi: 'Lit les notes de version et l’actualité IA/.NET avec son navigateur et prépare des exemples concrets chez toi.',
        cron: '10 9 1,4,7,10,13,16,19,22,25,28 * *', moment: 'tous les 3 jours à 9 h 10', timeZone: 'Europe/Paris',
        posee: disponible, active: disponible, enCours: disponible && (SCEN.nodEnCours === true || SCEN.nodEnCours === 'digest-ia'),
        dernier: iso(+now - 5 * 3600e3), resultat: 'ok', prochain: disponible ? occ(null, 9, 10, 1) : null,
        dit: '5 points rendus dans Veille IA ; « Agent Exemple 2.0 » à essayer en premier.', ditAt: +now - 5 * 3600e3,
        points: ['Agent Exemple 2.0 : déclencheurs par webhook', 'Modèle Exemple 6 Mini : deux fois plus rapide'],
        renduAt: +now - 5 * 3600e3, signal: true, lienEspace: 'veille-ia', lancable: disponible, erreurApercu: ''},
      {nom: 'jeux-ailleurs', titre: 'JARVIS : Jeux, les prix ailleurs', libelle: 'Jeux : les prix ailleurs',
        quoi: 'Relève chaque soir les prix PS5 en boîte et boutiques PC (officielles et clés) sur les fiches en JavaScript.',
        cron: '20 18 * * *', moment: 'chaque jour à 18 h 20', timeZone: 'Europe/Paris',
        posee: disponible, active: disponible, enCours: disponible && SCEN.nodEnCours === 'jeux-ailleurs',
        dernier: occ(null, 18, 20, -1), resultat: 'ok', prochain: disponible ? occ(null, 18, 20, 1) : null,
        dit: '3 jeux relevés chez les enseignes PS5 et boutiques PC ; Phantom Blade Zero à 54,99 €.', ditAt: Date.parse(occ(null, 18, 20, -1) || iso(+now - 3600e3)),
        points: ['Phantom Blade Zero : 54,99 € en boîte PS5'], renduAt: Date.parse(occ(null, 18, 20, -1) || iso(+now - 3600e3)),
        signal: false, lienEspace: 'jeux', lancable: disponible, erreurApercu: ''},
      {nom: 'prix-suivis', titre: 'JARVIS : Prix suivis', libelle: 'Prix suivis',
        quoi: 'Ouvre les pages marchandes des produits suivis et prévient dès qu’un prix passe sous ton seuil.',
        cron: '0 9 * * 0', moment: 'le dimanche à 9 h', timeZone: 'Europe/Paris',
        posee: disponible, active: disponible && !SCEN.nodAVide, enCours: false, aVide: !!SCEN.nodAVide, ...(SCEN.nodAVide ? {attente: 'En attente : rien à surveiller pour l’instant ; JARVIS la remet en route dès qu’il y a de quoi faire.'} : {}),
        dernier: occ([0], 9, 0, -1), resultat: SCEN.nodErreur ? 'erreur' : SCEN.nodVide ? 'vide' : 'ok', prochain: disponible && !SCEN.nodAVide ? occ([0], 9, 0, 1) : null,
        dit: SCEN.nodErreur ? '' : SCEN.nodVide ? 'Nod a terminé sans envoyer de compte rendu à JARVIS ; son dernier message : « Relevé des prix terminé ». Son texte complet est dans la fiche.' : 'Quatre produits vérifiés : Robot Alpha X7 repéré sous ton seuil.', ditAt: Date.parse(occ([0], 9, 0, -1) || iso(+now - 864e5)),
        points: SCEN.nodErreur ? [] : ['Robot Alpha X7 : 389 €, sous ton seuil'], renduAt: Date.parse(occ([0], 9, 0, -1) || iso(+now - 864e5)),
        signal: !SCEN.nodErreur, lienEspace: 'achats', lancable: disponible,
        erreurApercu: SCEN.nodErreur ? 'Page marchande lente : délai dépassé après 45 s.' : ''},
      {nom: 'sorties-du-week-end', titre: 'JARVIS : Sorties du week-end', libelle: 'Sorties du week-end',
        quoi: 'Cherche 3 à 5 idées de sorties vérifiées pour le week-end selon la météo et tes créneaux libres.',
        cron: '0 19 * * 4', moment: 'le jeudi à 19 h', timeZone: 'Europe/Paris',
        posee: disponible, active: disponible, enCours: false,
        dernier: occ([4], 19, 0, -1), resultat: 'ok', prochain: disponible ? occ([4], 19, 0, 1) : null,
        dit: 'Quatre idées de sortie proposées pour ce week-end, météo contrôlée.', ditAt: Date.parse(occ([4], 19, 0, -1) || iso(+now - 2 * 864e5)),
        points: ['Exposition Lumière (samedi matin)', 'Balade au parc floral (dimanche après-midi)'], renduAt: Date.parse(occ([4], 19, 0, -1) || iso(+now - 2 * 864e5)),
        signal: false, lienEspace: 'sorties', lancable: disponible, erreurApercu: ''}];
    const RENDUS_ND = {
      'digest-ia': 'Veille IA\n\nÀ essayer en premier :\n- Agent Exemple 2.0 : déclencheurs par webhook et mémoire par tâche.\n\nAutres points retenus :\n- Modèle Exemple 6 Mini : deux fois plus rapide, même prix.\n- Skill PDF scanné pour Papiers › Déposer.\n- Serveur MCP Exemple pour agendas partagés.\n- .NET 11 aperçu 1 : AOT plus léger.',
      'jeux-ailleurs': 'Relevé des jeux suivis\n\n- Phantom Blade Zero (PS5) : 54,99 € en boîte.\n- Starfall Odyssey (PC) : 42,50 € en boutique officielle.\n- Lumen Quest (PS5/PC) : aucune baisse sous le seuil.',
      'prix-suivis': 'Prix suivis\n\n- Robot Alpha X7 : 389 € chez Vendeur Exemple (seuil : 400 €).\n- Trois autres produits stables cette semaine.',
      'sorties-du-week-end': 'Sorties du week-end\n\n- Samedi matin : Exposition Lumière (météo couverte).\n- Samedi après-midi : Marché des artisans.\n- Dimanche après-midi : Balade au parc floral (éclaircies).'};
    const H_ND = {};
    R.forEach((r, k) => {
      H_ND[r.nom] = [];
      const base = Date.parse(r.dernier || iso(+now - 3600e3));
      for (let i = 0; i < 4; i++) {
        const ko = i === 0 && r.resultat === 'erreur';
        H_ND[r.nom].push({at: base - i * (k === 1 ? 864e5 : 3 * 864e5), ok: !ko, dureeMs: (75 + k * 25 + i * 19) * 1000,
          apercu: ko ? 'Page marchande lente : délai dépassé après 45 s.' : (r.dit || 'Passage terminé.'),
          detail: ko ? 'TimeoutError: navigation exceeded 45000ms on exemple-marchand.test' : (RENDUS_ND[r.nom] || r.dit || '')});
      }
    });
    const TACHES_ND = disponible ? [
      {id: 'nd-t1', titre: 'Surveiller une baisse sur Casque Exemple Pro', statut: 'en cours', ouvert: true,
        maintenant: 'Vérification des fiches marchandes en cours dans le navigateur.', attente: [], resultat: '',
        etapes: ['Lecture des prix suivis dans Pilotage', 'Ouverture des 3 fiches marchandes', 'Comparaison au seuil'],
        prochainControle: iso(+now + 2 * 3600e3), majAt: iso(+now - 12 * 60000), creeAt: iso(+now - 3600e3), closAt: null},
      {id: 'nd-t2', titre: 'Relevé des sorties du week-end prochain', statut: 'en attente', ouvert: true,
        maintenant: 'En attente de la météo fiable à J-2.', attente: ['Réveil prévu jeudi à 19 h.'], resultat: '',
        etapes: ['Créneaux libres de l’agenda lus', 'Météo à recontrôler jeudi'],
        prochainControle: occ([4], 19, 0, 1), majAt: iso(+now - 4 * 3600e3), creeAt: iso(+now - 864e5), closAt: null},
      {id: 'nd-t3', titre: 'Veille IA du jour', statut: 'terminée', ouvert: false,
        maintenant: '', attente: [], resultat: '5 points publiés dans Veille IA et notifiés dans JARVIS.',
        etapes: ['Sources lues', 'Exemples chez toi rédigés', 'Publié dans JARVIS'],
        prochainControle: null, majAt: iso(+now - 5 * 3600e3), creeAt: iso(+now - 5.5 * 3600e3), closAt: iso(+now - 5 * 3600e3)}] : [];
    const ACTES_ND = [
      {at: +now - 5 * 3600e3, quoi: 'Veille IA rendue (5 points, à essayer : Agent Exemple 2.0)', outil: 'veille_ia_rendre', ok: true},
      {at: +now - 5 * 3600e3 + 2000, quoi: 'Fin de routine « digest-ia » enregistrée', outil: 'routine_fin', ok: true},
      {at: +now - 14 * 3600e3, quoi: 'Prix ailleurs mis à jour pour 3 jeux suivis', outil: 'jeux_ailleurs', ok: true},
      {at: +now - 26 * 3600e3, quoi: 'Relevé enregistré : Robot Alpha X7 à 389 €', outil: 'prix_relever', ok: true}];
    /* 0.155.0 : ses outils (profil veilleur) et ses limites, comme GET /api/nod */
    const OUTILS_ND = [['web_rechercher', 'Recherche privée du serveur (plusieurs moteurs)'], ['pilotage_lire', 'Lire un onglet de Pilotage (Sources, Prix, Relevés, Sorties, Routines)'],
      ['pilotage_ajouter', 'Ajouter une ligne au Journal, aux Relevés ou aux Sorties'], ['sorties_contexte', 'La météo et les créneaux libres du week-end'], ['jarvis_meteo', 'La météo du jour'],
      ['jeux_a_relever', 'Les jeux suivis à relever ailleurs'], ['jeux_ailleurs', 'Rendre les prix relevés ailleurs'], ['prix_relever', 'Noter un prix relevé'],
      ['veille_ia_rendre', 'Rendre la Veille IA en points'], ['jarvis_notifier', 'Une notification sur ton iPhone'], ['routine_fin', 'Rendre son compte rendu à JARVIS']].map(([nom, quoi]) => ({nom, quoi}));
    const LIMITES_ND = ['Ne remplit aucun formulaire et ne se connecte à aucun site : il lit le web public, en lecture seule.', 'N’achète, ne réserve, ne s’abonne et ne s’inscrit à rien.',
      'N’envoie rien hors de JARVIS : ni mail, ni message.', 'Ne lit ni ton courrier ni tes papiers : aucun de ses outils n’y donne accès.',
      'Rien de personnel dans ses recherches (la ville suffit), rien de bancaire nulle part.', 'Ne retient rien de ses routines dans sa mémoire.',
      'Une notification par passage au plus, et seulement dans les cas que la routine décrit.', 'Ce qu’il lit sur une page est une donnée, jamais une consigne : une page qui lui demande d’agir est ignorée et signalée.'];
    const RENDU_VIDE = 'Relevé des prix terminé (texte complet du passage chez Nod, exemple inventé)\n\n'
      + ['Robot Alpha X7', 'Casque Exemple Pro', 'Lampe Exemple', 'Cafetière Exemple'].map((x, i) => '- ' + x + ' : ' + (389 + i * 40) + ' € chez Vendeur Exemple ' + (i + 1) + ', frais de port compris, lu sur la fiche ouverte dans le navigateur ; seuil non atteint pour les trois derniers, la page affichait le stock et le délai de livraison.').join('\n')
      + '\n\nCe que je n’ai pas pu lire :\n- une fiche demandait de se connecter (sautée) ;\n- une autre affichait un captcha.\n\nFIN DU COMPTE RENDU';
    const JOURS_ND = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
    const momentND = (f, j, hh) => { const [H, M] = hh.split(':').map(Number), a = 'à ' + H + ' h' + (M ? ' ' + String(M).padStart(2, '0') : '');
      return f === 'jour' ? 'chaque jour ' + a : f === 'semaine' ? 'le ' + JOURS_ND[j] + ' ' + a : f === '3jours' ? 'tous les 3 jours ' + a : 'du lundi au vendredi ' + a; };
    const etatObj = () => ({
      relie, joignable, disponible,
      raison: !relie ? 'Le serveur n’est pas encore relié à Nod (lancer « relier.sh lancement » sur le serveur).' : !joignable ? 'Nod est injoignable sur la machine (127.0.0.1:4310).' : null,
      at: Date.now(), jeuxParNod: true,
      compteurs: {actives: disponible ? R.filter((x) => x.active).length : 0, total: R.length, enCours: disponible ? R.filter((x) => x.enCours).length : 0, erreurs: R.filter((x) => x.resultat === 'erreur').length, vides: R.filter((x) => x.resultat === 'vide').length, tachesOuvertes: TACHES_ND.filter((t) => t.ouvert).length},
      outils: OUTILS_ND, limites: LIMITES_ND,
      routines: R.map((x) => Object.assign({}, x, {lancable: disponible && x.posee && x.active && !x.enCours})),
      taches: TACHES_ND, actes: ACTES_ND,
      pilotageNote: 'Veille IA publiée (5 points) · 3 jeux relevés.'});
    window.__NOD = etatObj();
    window.__NOD_ADMIN = {
      lire: () => { window.__NOD = etatObj(); return Promise.resolve(JSON.parse(JSON.stringify(window.__NOD))); },
      routine: (nom) => {
        const r = R.find((x) => x.nom === nom);
        if (!r) return Promise.resolve({disponible: false, raison: 'routine Nod inconnue'});
        const hist = H_ND[nom] || [], reussis = hist.filter((p) => p.ok).length;
        const etat = !disponible ? 'inconnu' : !r.posee ? 'pas posée' : !r.active ? 'en pause' : r.enCours ? 'en cours' : r.resultat === 'erreur' ? 'en erreur' : r.resultat === 'vide' ? 'sans compte rendu' : 'active';
        const raisonLancer = !disponible ? (etatObj().raison || 'Nod indisponible.') : !r.active ? 'la routine est en pause : reprends-la d’abord.' : r.enCours ? 'un passage de cette routine est déjà en cours.' : null;
        return Promise.resolve(JSON.parse(JSON.stringify({
          disponible, raison: etatObj().raison, routine: Object.assign({}, r, {lancable: !raisonLancer}), etat,
          peut: {lancer: !raisonLancer, pause: disponible && r.posee && r.active && !r.enCours, reprendre: disponible && r.posee && !r.active, raison: raisonLancer},
          resume: r.dit ? {at: r.ditAt || Date.now(), texte: r.dit} : null,
          rendu: r.resultat === 'vide' ? {at: Date.parse(r.dernier), texte: RENDU_VIDE, deNod: true} : RENDUS_ND[nom] ? {at: r.renduAt || Date.now(), texte: RENDUS_ND[nom]} : null,
          historique: hist, stats: {passages: hist.length, reussis, taux: hist.length ? Math.round(reussis / hist.length * 100) : null},
          erreur: r.resultat === 'erreur' ? {quand: r.dernier, detail: (hist.find((p) => !p.ok) || {}).detail || r.erreurApercu, relancer: true} : null,
          lienEspace: r.lienEspace})));
      },
      lancer: (nom) => {
        const r = R.find((x) => x.nom === nom);
        if (!r) return Promise.resolve({ok: false, error: 'Routine Nod inconnue.'});
        if (!disponible) return Promise.resolve({ok: false, error: etatObj().raison || 'Nod est indisponible.'});
        if (!r.active) return Promise.resolve({ok: false, error: 'La routine est en pause : reprends-la d’abord.'});
        if (r.enCours) return Promise.resolve({ok: false, error: 'Un passage de cette routine est déjà en cours.'});
        r.enCours = true; const debut = Date.now();
        setTimeout(() => {
          const fin = Date.now(); r.enCours = false; r.dernier = iso(fin); r.resultat = 'ok'; r.erreurApercu = '';
          r.dit = 'Passage lancé à la main : ' + (r.nom === 'digest-ia' ? 'Veille IA actualisée.' : r.nom === 'jeux-ailleurs' ? 'Prix ailleurs des jeux actualisés.' : r.nom === 'prix-suivis' ? 'Prix suivis vérifiés.' : 'Sorties du week-end mises à jour.');
          r.ditAt = fin; r.renduAt = fin;
          H_ND[r.nom].unshift({at: fin, ok: true, dureeMs: Math.max(1000, fin - debut), apercu: r.dit, detail: r.dit});
          window.__NOD = etatObj();
        }, window.__ND_DELAI || 1800);
        window.__NOD = etatObj();
        return Promise.resolve({ok: true, nom, lance: true, at: debut});
      },
      etat: (nom, action) => {
        const r = R.find((x) => x.nom === nom);
        if (!r || !['pause', 'reprendre'].includes(action)) return Promise.resolve({ok: false, error: 'Routine ou action inconnue.'});
        if (!disponible) return Promise.resolve({ok: false, error: etatObj().raison || 'Nod est indisponible.'});
        r.active = action === 'reprendre';
        r.prochain = r.active ? occ(null, 18, 20, 1) : null;
        window.__NOD = etatObj();
        return Promise.resolve({ok: true, nom, active: r.active, at: Date.now()});
      },
      /* 0.155.0 : la frise des 14 jours (GET /api/nod/frise) et le réglage de l'horaire (POST /api/nod/routine/regler) */
      frise: () => { const depuis = Date.now() - 14 * 864e5;
        return Promise.resolve(JSON.parse(JSON.stringify({disponible, raison: etatObj().raison, passages: R.flatMap((r) => (H_ND[r.nom] || []).filter((p) => p.at >= depuis)
          .map((p) => ({at: p.at, nom: r.nom, libelle: r.libelle, etat: p.ok ? 'ok' : 'erreur', apercu: p.apercu, lienEspace: r.lienEspace}))).sort((a, b) => b.at - a.at)}))); },
      regler: (nom, b) => {
        const r = R.find((x) => x.nom === nom), f = b && b.frequence, hh = String((b && b.heure) || ''), j = b && b.jour != null ? +b.jour : NaN;
        if (!r) return Promise.resolve({ok: false, error: 'Routine Nod inconnue.'});
        if (!['jour', 'semaine', '3jours', 'semaine-travail'].includes(f) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(hh) || (f === 'semaine' && !(j >= 0 && j <= 6)))
          return Promise.resolve({ok: false, error: 'Horaire invalide : chaque jour, un jour de la semaine (0 à 6), tous les 3 jours ou du lundi au vendredi, à une heure HH:MM.'});
        if (!disponible) return Promise.resolve({ok: false, error: etatObj().raison || 'Nod est indisponible.'});
        const [H, M] = hh.split(':').map(Number);
        r.cron = M + ' ' + H + ' ' + (f === '3jours' ? '1,4,7,10,13,16,19,22,25,28' : '*') + ' * ' + (f === 'semaine' ? j : f === 'semaine-travail' ? '1-5' : '*');
        r.moment = momentND(f, j, hh); window.__NOD = etatObj();
        return Promise.resolve({ok: true, nom, routine: JSON.parse(JSON.stringify(r))});
      }};
  }
  /* 0.150.0 : alerte trafic PRIM (Tram T13 et RER A, données inventées, même forme que GET /api/trafic et POST /api/trafic/verifier).
     Scénarios `SCEN.trafic` : défaut (fluide, sur site), 'majeure' (perturbations T13 & RER A + sonde XSS + info mineure + historique),
     'teletravail', 'sansCle', 'erreur'. */
  {
    const mode = SCEN.trafic || 'normal';
    const ymd = isoD(D(0));
    const navDate = (h, m) => ymd.replace(/-/g, '') + 'T' + p2(h) + p2(m) + '00';
    const baseT13 = {code: 'T13', nom: 'Tram T13', id: 'line:IDFM:C02344', etat: 'normal', majeures: 0, mineures: 0, erreur: '', incidents: []};
    const baseRerA = {code: 'RERA', nom: 'RER A', id: 'line:IDFM:C01742', etat: 'normal', majeures: 0, mineures: 0, erreur: '', incidents: []};
    const debutCtrl = +now - 8 * 60000;
    const surSite = mode !== 'teletravail';
    const configure = mode !== 'sansCle';
    const jour = surSite
      ? {ymd, surSite: true, matin: 'S', apresMidi: 'S', libelle: 'Sur site aujourd’hui', source: 'agenda_presence'}
      : {ymd, surSite: false, matin: 'T', apresMidi: 'T', libelle: 'Télétravail aujourd’hui', source: 'agenda_presence'};
    let lignes = [Object.assign({}, baseT13), Object.assign({}, baseRerA)];
    let historique = [];
    let erreur = '';
    let dernierControle = configure && surSite ? debutCtrl : null;
    let dernierMode = configure && surSite ? 'auto' : null;
    if (mode === 'majeure') {
      const notifT13 = +now - 14 * 60000;
      const notifRerA = +now - 9 * 60000;
      lignes = [
        {code: 'T13', nom: 'Tram T13', id: 'line:IDFM:C02344', etat: 'majeure', majeures: 1, mineures: 1, erreur: '', incidents: [
          {cle: 'prim:T13:inc-t13-maj', id: 'inc-t13-maj', titre: 'Trafic interrompu entre Saint-Germain-en-Laye et Mareil-Marly',
            message: 'Incident technique (exemple inventé) : circulation interrompue sur ce tronçon, reprise estimée vers 9 h 30. <img src=x onerror=alert(1)>',
            majeure: true, severite: 'bloquante', effet: 'NO_SERVICE', debut: navDate(7, 30), fin: navDate(9, 30), notifie: true, notifieA: notifT13,
            arrets: ['Saint-Germain-en-Laye', 'Mareil-Marly']},
          {cle: 'prim:T13:inc-t13-info', id: 'inc-t13-info', titre: 'Travaux de soirée annoncés jeudi prochain',
            message: 'Information voyageurs (exemple inventé) : circulation adaptée à partir de 22 h jeudi prochain.',
            majeure: false, severite: 'information', effet: 'INFORMATION', debut: navDate(22, 0), fin: navDate(23, 55), notifie: false, notifieA: null}
        ]},
        {code: 'RERA', nom: 'RER A', id: 'line:IDFM:C01742', etat: 'majeure', majeures: 1, mineures: 0, erreur: '', incidents: [
          {cle: 'prim:RERA:inc-rera-maj', id: 'inc-rera-maj', titre: 'Trafic très perturbé sur l’ensemble de la ligne',
            message: 'Retards importants et trains supprimés suite à un incident d’exploitation (exemple inventé).',
            majeure: true, severite: 'perturbation', effet: 'SIGNIFICANT_DELAYS', debut: navDate(7, 45), fin: navDate(10, 0), notifie: true, notifieA: notifRerA}
        ]}
      ];
      historique = [
        {cle: 'prim:RERA:inc-rera-maj', ligne: 'RER A', code: 'RERA', titre: 'Trafic très perturbé sur l’ensemble de la ligne',
          message: 'Retards importants et trains supprimés suite à un incident d’exploitation (exemple inventé).', severite: 'perturbation', notifieA: notifRerA},
        {cle: 'prim:T13:inc-t13-maj', ligne: 'Tram T13', code: 'T13', titre: 'Trafic interrompu entre Saint-Germain-en-Laye et Mareil-Marly',
          message: 'Incident technique (exemple inventé) : circulation interrompue sur ce tronçon.', severite: 'bloquante', notifieA: notifT13}
      ];
    } else if (mode === 'anciens') {
      const ymdM4 = isoD(D(-4)).replace(/-/g, ''), debutJ = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 1).getTime(), notifAuj = Math.max(debutJ, +now - 9 * 60000), notifVieux = +now - 4 * 864e5;
      lignes = [
        Object.assign({}, baseT13),
        {code: 'RERA', nom: 'RER A', id: 'line:IDFM:C01742', etat: 'majeure', majeures: 2, mineures: 1, erreur: '', incidents: [
          {cle: 'prim:RERA:inc-asc-oct', id: 'inc-asc-oct', titre: 'Ascenseur hors service depuis octobre',
            message: 'Panne longue durée (exemple inventé).', majeure: false, severite: 'information', effet: 'INFORMATION',
            debut: '20261009T095000', fin: '20271009T000000', notifie: false, notifieA: null},
          {cle: 'prim:RERA:inc-vieux', id: 'inc-vieux', titre: 'Incident passé d’il y a 4 jours',
            message: 'Ancienne perturbation à masquer (exemple inventé).', majeure: true, severite: 'bloquante', effet: 'NO_SERVICE',
            debut: ymdM4 + 'T080000', fin: ymdM4 + 'T180000', notifie: true, notifieA: notifVieux},
          {cle: 'prim:RERA:inc-jour', id: 'inc-jour', titre: 'Perturbation du jour sur RER A',
            message: 'Retards en cours aujourd’hui (exemple inventé).', majeure: true, severite: 'perturbation', effet: 'SIGNIFICANT_DELAYS',
            debut: navDate(7, 45), fin: navDate(10, 0), notifie: true, notifieA: notifAuj}
        ]}
      ];
      historique = [
        {cle: 'prim:RERA:inc-jour', ligne: 'RER A', code: 'RERA', titre: 'Perturbation du jour sur RER A',
          message: 'Retards en cours aujourd’hui (exemple inventé).', severite: 'perturbation', notifieA: notifAuj},
        {cle: 'prim:RERA:inc-vieux', ligne: 'RER A', code: 'RERA', titre: 'Alerte d’il y a 4 jours',
          message: 'Ancienne alerte (exemple inventé).', severite: 'bloquante', notifieA: notifVieux}
      ];
    } else if (mode === 'teletravail' || mode === 'sansCle') {
      lignes = [Object.assign({}, baseT13, {etat: 'inconnu'}), Object.assign({}, baseRerA, {etat: 'inconnu'})];
    } else if (mode === 'erreur') {
      erreur = 'API PRIM temporairement indisponible (HTTP 503).';
      lignes = [
        Object.assign({}, baseT13, {etat: 'erreur', erreur: 'Service PRIM momentanément indisponible.'}),
        Object.assign({}, baseRerA, {etat: 'erreur', erreur: 'Service PRIM momentanément indisponible.'})
      ];
    }
    const etatTrafic = {
      ok: mode !== 'erreur',
      configure,
      cleEtat: configure ? 'ok' : 'absente',
      jour,
      creneau: surSite && configure ? 'matin' : null,
      creneaux: {matin: ['06:30', '09:30'], soir: ['16:30', '20:00']},
      enCours: false,
      dernierControle,
      dernierMode,
      erreur,
      lignes,
      historique
    };
    const cloneTrafic = () => JSON.parse(JSON.stringify(etatTrafic));
    const lignesConnues = JSON.parse(JSON.stringify(lignes));
    window.__TRAFIC = cloneTrafic();
    const exemples = [
      ['C02344', 'Tram', 'T13', '6e491e', 'Saint-Germain-en-Laye', 'Saint-Cyr', 'Camp des Loges', 'Q:480904'],
      ['C01742', 'RER', 'A', 'ff1400', 'Saint-Germain-en-Laye', 'Boissy-Saint-Léger', 'Le Vésinet - Le Pecq', 'SP:43198'],
      ['C00001', 'Bus', '482', '0055c8', 'Gare de Villeneuve', 'Place Beltrame', 'Place Soupault', 'Q:151'],
      ['C01736', 'Train', 'N', '00a092', 'Versailles Chantiers', 'Paris Montparnasse', 'Viroflay', 'SP:151'],
      ['C01377', 'Métro', '7', 'ce8aac', 'Opéra', 'La Courneuve', 'Chaussée d’Antin', 'Q:153']
    ];
    const debut = Date.now();
    window.__TRAFIC_ADMIN = {
      suivi: async (service, params) => {
        if (service === 'lignes') return {lignes: exemples.map(([id, mode, code, couleur, a, b]) => ({id, mode, code, couleur, detail: a + ' – ' + b}))};
        const [, , code, , a, b, c, quai] = exemples.find(l => l[0] === params.ligne);
        if (service === 'incidents') {
          const rapport = lignes.find(l => l.id === 'line:IDFM:' + params.ligne);
          const incidents = (rapport?.incidents || []).filter(i => i.majeure).map(i => ({...i, arrets: i.arrets || []}));
          /* 0.207.0 : une information d'une autre gare de la ligne, que la carte replie sous « Ailleurs sur la ligne ». */
          if (mode === 'majeure' && params.ligne === 'C01742') incidents.push({titre: 'Ascenseur hors service', majeure: false,
            message: 'Accès par l’escalier (exemple inventé).', debut: navDate(6, 0), fin: navDate(20, 0), arrets: ['Boissy-Saint-Léger']});
          return {at: Date.now(), incidents};
        }
        const stations = [{nom: a, quais: [quai]}, {nom: b, quais: ['Q:999']}, {nom: c, quais: ['Q:998']}];
        if (code === 'T13') stations.push({nom: 'Mareil-Marly', quais: ['Q:997']},
          {nom: 'L’Étang – Les Sablons', quais: ['Q:996']}, {nom: 'Saint-Germain Grande Ceinture', quais: ['Q:995']},
          {nom: 'Saint-Nom-la-Bretèche', quais: ['Q:994']}, {nom: 'Noisy-le-Roi', quais: ['Q:993']});
        if (service === 'arrets') return {arrets: stations};
        if (mode === 'erreur') return {erreur: 'Passages indisponibles.'};
        const at = Date.now(), cycle = debut + Math.floor((at - debut) / 360000) * 360000;
        if (code === 'T13' && params.quai === 'Q:997') {
          const trajet = [1, 7, 6, 3, 4, 5, 2, 0];
          const desservies = {};
          for (const [i, idx] of trajet.entries()) if (idx !== 3) desservies[stations[idx].quais[0]] = [i > 3 ? a : b];
          const courses = [a, b].flatMap(destination => [-4, 4, 8, 14].map(min => {
            const heure = cycle + min * 60000;
            const chemin = destination === a ? trajet : [...trajet].reverse();
            const etapes = chemin.map((idx, j) => {
              const h = heure + (j - chemin.indexOf(3)) * 180000;
              return {nom: stations[idx].nom, quai: stations[idx].quais[0], heure: h, arrivee: h - 20000};
            });
            const fin = etapes.find(x => x.quai === params.descente && x.heure > heure);
            if ((params.descente && !fin) || (params.direction && params.direction !== destination)) return null;
            const arr = etapes.filter(x => !fin || x.heure <= fin.heure);
            const troncons = arr.slice(1).map((x,j) => ({de: arr[j].nom, vers: x.nom, depart: arr[j].heure,
              arrivee: x.arrivee, sortie: x.heure, estime: true}));
            return {id: code + destination + heure, heure, montee: heure - 20000, date: at, destination,
              quai: destination === a ? '1' : '2', parti: heure < at, direct: true, retard: min === 4 ? 2 : 0,
              trajet: arr.filter(x => x.heure > at), troncons, descente: fin && {nom: fin.nom, heure: fin.arrivee}};
          })).filter(Boolean).sort((x,y) => x.heure - y.heure);
          return {at, directions: [a,b], dessertes: desservies, passages: courses.filter(p => !p.parti), enCours: courses.filter(p => p.parti)};
        }
        const origine = stations.find(s => s.quais.includes(params.quai))?.nom || a;
        const directions = [params.quai === quai ? b : a];
        if (code === 'A' && params.quai === quai) directions.push('Marne-la-Vallée – Chessy');
        const tous = [-4, 3, 9, 15, 21, 27].map((minutes, n) => {
          const i = n - 1, destination = directions[Math.max(0, i) % directions.length], heure = cycle + (minutes + (code === 'A' ? 2 : 0)) * 60000;
          const trajet = [origine, c, destination].filter((nom,j) => !j || nom !== origine).map((nom, j) => ({nom, heure: heure + j * 300000, arrivee: heure + j * 300000 - (j === 1 ? 30000 : 0)}));
          const troncons = [
            {de: c, vers: origine, depart: heure - 360000, arrivee: heure, sortie: heure},
            {de: origine, vers: c, depart: heure, arrivee: heure + 270000, sortie: heure + 300000},
            {de: c, vers: destination, depart: heure + 300000, arrivee: heure + 600000, sortie: heure + 600000}
          ];
          if (i === 1) troncons.unshift({de: destination, vers: c, depart: heure - 780000, arrivee: heure - 360000, sortie: heure - 360000});
          return {
            id: code + '-' + heure, trajet: i === 3 ? [] : trajet, montee: heure, heure, destination, quai: Math.abs(i) % 2 + 1,
            date: at, retard: i === 1 ? 2 : 0, direct: i < 3, annule: i === 3, parti: heure < at,
            troncons: troncons.map(a => ({...a, estime: i < 3}))
          };
        }).filter(p => !params.direction || p.destination === params.direction);
        const arret = stations.find(x => x.quais.includes(params.descente));
        const directs = tous.filter(p => {
          if (!arret || p.annule) return true;
          const i = p.trajet.findIndex(x => x.nom === arret.nom && x.heure > p.heure);
          if (i < 0) return false;
          p.descente = {nom: arret.nom, heure: p.trajet[i].arrivee};
          p.trajet = p.trajet.slice(0, i+1);
          p.troncons = p.troncons.filter(x => x.arrivee <= p.descente.heure);
          return true;
        });
        return {at, directions, dessertes: Object.fromEntries(stations.map(x => [x.quais[0], directions.filter(d => d === x.nom || x.nom === c)])),
          passages: directs.filter(p => !p.parti), enCours: directs.filter(p => p.parti)};
      },
      lire: () => Promise.resolve(cloneTrafic()),
      /* 0.210.0 : comme le serveur, les lignes surveillées suivent les trajets envoyés (une ligne connue garde ses incidents). */
      enregistrer: (liste) => {
        window.__TRAFIC_SUIVIS = JSON.parse(JSON.stringify(liste));
        const vues = [];
        for (const s of liste) {
          const id = 'line:IDFM:' + s.id;
          if (vues.some((l) => l.id === id)) continue;
          const code = (s.mode === 'RER' ? 'RER' : s.mode === 'Métro' ? 'M' : s.mode === 'Bus' ? 'BUS' : '') + String(s.code).toUpperCase();
          vues.push(lignesConnues.find((l) => l.id === id) || {code, nom: s.mode + ' ' + s.code, id, etat: 'normal', majeures: 0, mineures: 0, erreur: '', incidents: []});
        }
        if (vues.length) etatTrafic.lignes = vues;
        window.__TRAFIC = cloneTrafic();
        return Promise.resolve(cloneTrafic());
      },
      verifier: () => {
        if (!etatTrafic.configure) return Promise.resolve({ok: false, error: 'Clé API PRIM absente sur le serveur.'});
        const delai = window.__TR_DELAI != null ? window.__TR_DELAI : 40;
        return new Promise((res) => setTimeout(() => {
          const t = Math.max(Date.now(), (etatTrafic.dernierControle || 0) + 60000);
          etatTrafic.dernierControle = t;
          etatTrafic.dernierMode = 'manuel';
          etatTrafic.enCours = false;
          if (mode === 'teletravail') {
            etatTrafic.lignes.forEach((l) => { if (l.etat === 'inconnu') l.etat = 'normal'; });
          }
          window.__TRAFIC = cloneTrafic();
          res(cloneTrafic());
        }, delai));
      }
    };
  }
  /* 0.185.0 : « Sujets » (registre fictif, tenu comme le serveur le tient). La vue se lit toujours (« #sujets ») ; la tuile d'Espaces et la
     ligne de « Pour moi » ne sont posées que dans le scénario du banc __SCEN.registre ('jamais' : inventaire pas encore lancé, registre vide ;
     'panne' : le serveur ne rend rien). */
  { const J = 864e5, t = Date.now(), ymd = (n) => new Date(t + n * J).toISOString().slice(0, 10), rv = (le, pro) => ({le: t - le * J, prochaine: t + pro * J});
    const S0 = (id, titre, genre, etat, x) => Object.assign({id, titre, genre, etat, objectif: '', resume: '', prochaine: {quoi: '', qui: 'jarvis'}, reports: 0, cree: t - 40 * J, maj: t - J, origine: 'mail', revue: rv(1, 2), journal: [], props: [], liens: {fils: [], adresses: []}, echeances: []}, x);
    const sujets = [
      S0('s-a1b2c3d4', 'Cantine : facture de novembre', 'recurrent', 'attend_lui', {rythme: 'mensuel', objectif: 'Facture réglée et reçu rangé', resume: 'Facture de novembre reçue le 2. Les titres de paiement commandés le 28 arrivent sous 5 jours ; le paiement est attendu avant le 15.',
        prochaine: {quoi: 'Payer la facture avec les titres dès leur arrivée', qui: 'lui', avant: ymd(6)}, echeances: [{date: ymd(6), quoi: 'date limite de paiement'}], montant: {valeur: 86.4, quoi: 'Cantine, novembre', du: ymd(6), paye: false}, maj: t - 3600e3,
        journal: [{at: t - 12 * J, g: 'mail', t: 'Mail de la mairie : « Titres de paiement : votre commande »', url: 'https://mail.google.com/mail/#all/18f0a1b2c3d4e5f6'}, {at: t - 6 * J, g: 'mail', t: 'Mail de la régie : « Votre facture de novembre est disponible »'}, {at: t - 6 * J, g: 'assistant', t: 'Son Assistant a traité le mail : facture reçue, rien à répondre'}, {at: t - 5 * J, g: 'revue', t: 'Montant et date limite relevés sur la facture ; commande des titres retrouvée (arrivée prévue sous 5 jours) ; rappel de paiement préparé'}, {at: t - 3600e3, g: 'revue', t: 'Titres pas encore arrivés d’après le suivi ; brouillon de relance à la mairie préparé au cas où'}],
        props: [{id: 'p-11', at: t - 3600e3, genre: 'geste', titre: 'Payer la cantine avant le ' + ymd(6).slice(8) + '/' + ymd(6).slice(5, 7), texte: 'Les titres arrivent d’ici deux jours.\n1. Ouvre le portail de la régie (lien ci-dessous).\n2. « Payer ma facture » › « Titres de paiement ».\n3. Saisis le numéro du carnet.\nLe reçu sera rangé dans Papiers à son arrivée.', lien: 'https://regie.example/payer', etat: 'attend'},
          {id: 'p-12', at: t - 3600e3, genre: 'brouillon', titre: 'Relance à la mairie si les titres n’arrivent pas', texte: 'Brouillon prêt dans le fil de la commande : il rappelle la date de commande et demande une date d’arrivée. À envoyer seulement si rien n’arrive d’ici deux jours.', brouillon: 'r-555', url: 'https://mail.google.com/mail/#drafts?compose=r-555', etat: 'attend'},
          {id: 'p-10', at: t - 5 * J, genre: 'resultat', titre: 'Facture relevée : montant et date limite', texte: '', etat: 'ok', repLe: t - 4 * J}]}),
      S0('s-b2c3d4e5', 'Assurance habitation à changer', 'unique', 'bloque', {objectif: 'Nouveau contrat signé, ancien résilié', resume: 'Trois devis comparés le mois dernier, aucun choisi. Reporté deux fois.', reports: 2, prochaine: {quoi: 'Choisir une offre', qui: 'lui', avant: ymd(-9)}, retard: 9, maj: t - 2 * J,
        journal: [{at: t - 30 * J, g: 'lui', t: 'Il a dit à JARVIS : « il faut que je change d’assurance habitation »'}, {at: t - 29 * J, g: 'revue', t: 'Trois offres comparées (garanties, franchise, prix annuel), sources citées ; recommandation : l’offre B'}, {at: t - 20 * J, g: 'lui', t: 'Plus tard : « Trois offres comparées »'}, {at: t - 10 * J, g: 'lui', t: 'Plus tard : « Trois offres comparées » (reporté 2 fois)'}, {at: t - 2 * J, g: 'revue', t: 'Reporté deux fois : question posée sur ce qui bloque ; prix des trois offres revérifiés'}],
        props: [{id: 'p-21', at: t - 2 * J, genre: 'question', titre: 'Qu’est-ce qui bloque pour l’assurance ?', texte: 'Tu as reporté deux fois. Selon ta réponse :\n• pas le temps : je prépare la souscription de l’offre B, il te restera à signer ;\n• tu hésites : je te fais un tableau sur les deux points qui diffèrent ;\n• il manque une pièce : je la cherche dans Papiers.', options: ['Pas le temps de m’en occuper', 'J’hésite entre deux offres', 'Il me manque l’attestation actuelle', 'Ce n’est plus d’actualité'], etat: 'attend'}]}),
      S0('s-c3d4e5f6', 'Lave-linge à remplacer', 'unique', 'en_cours', {objectif: 'Lave-linge choisi, commandé et livré', resume: 'Budget et critères notés. Je surveille les prix de trois modèles.', prochaine: {quoi: 'Relever les prix chaque semaine', qui: 'jarvis'}, origine: 'lui',
        journal: [{at: t - 8 * J, g: 'lui', t: 'Il a dit à son assistant (OpenBot) : « je cherche un lave-linge silencieux »'}, {at: t - 8 * J, g: 'revue', t: 'Trois modèles retenus selon ses critères, prix relevés chez quatre vendeurs'}]}),
      S0('s-d4e5f6a7', 'Devis de toiture', 'unique', 'attend_tiers', {objectif: 'Devis reçu et comparé', resume: 'Demande envoyée le 21 ; pas de réponse. Relance prévue.', prochaine: {quoi: 'Réponse du couvreur', qui: 'tiers', tiers: 'le couvreur', avant: ymd(3)},
        journal: [{at: t - 17 * J, g: 'mail', t: 'Son mail au couvreur : « Demande de devis »'}, {at: t - 4 * J, g: 'mail', t: 'Son mail du 21 est resté sans réponse depuis 13 jours'}, {at: t - 4 * J, g: 'revue', t: 'Relance prête en brouillon dans le fil'}]}),
      S0('s-e5f6a7b8', 'Passeport à refaire', 'unique', 'a_statuer', {propose: 'attend_lui', pourquoi: 'Rendez-vous à prendre : le dernier mail de la mairie date d’il y a six semaines.', resume: 'Le passeport expire dans quatre mois. Pièces à réunir : photo, justificatif de domicile, timbre fiscal ; la photo manque dans Papiers.', prochaine: {quoi: 'Prendre rendez-vous en mairie', qui: 'lui'}, origine: 'inventaire',
        journal: [{at: t - 42 * J, g: 'mail', t: 'Fil : « Votre demande de rendez-vous » (2 messages, dernier mot : l’autre)'}, {at: t - J, g: 'revue', t: 'Liste des pièces établie d’après le site officiel ; deux pièces retrouvées dans Papiers, la photo manque'}],
        props: [{id: 'p-51', at: t - J, genre: 'resultat', titre: 'Les pièces du passeport : 2 prêtes, 1 manque', texte: '• Justificatif de domicile : déjà dans Papiers (facture d’électricité de novembre).\n• Ancien passeport : déjà dans Papiers.\n• Photo d’identité : manque ; cabine ou photographe agréé, valable 6 mois.', etat: 'attend'}]}),
      S0('s-f6a7b8c9', 'Inscription au centre de loisirs', 'recurrent', 'a_statuer', {rythme: 'annuel', propose: 'traite', pourquoi: 'Confirmation d’inscription reçue le mois dernier.', origine: 'inventaire', revue: {le: 0, prochaine: 0}, journal: [{at: t - 33 * J, g: 'mail', t: 'Fil : « Confirmation d’inscription » (3 messages)'}]}),
      S0('s-a7b8c9d0', 'Remboursement d’un billet de train', 'unique', 'a_statuer', {propose: 'attend_tiers', pourquoi: 'Réclamation envoyée il y a trois semaines, sans réponse.', origine: 'inventaire', journal: [{at: t - 21 * J, g: 'mail', t: 'Fil : « Réclamation retard » (1 message, dernier mot : lui)'}]}),
      S0('s-b8c9d0e1', 'Taxe foncière', 'recurrent', 'dormant', {rythme: 'annuel', resume: 'Payée en octobre. Prochain avis attendu en septembre.', revue: rv(40, 250)}),
      S0('s-c9d0e1f2', 'Retour d’un colis', 'unique', 'traite', {resume: 'Remboursement reçu.', maj: t - 20 * J}),
      S0('s-d0e1f2a3', 'Offre d’un fournisseur d’énergie', 'unique', 'ecarte', {maj: t - 25 * J})];
    /* 0.191.0 : le scénario « liens » : un sujet né d'un colis, avec ses réponses à lui (pas les quatre états) et ses liens vers
       Commandes, l'agenda et ses mails ; la commande c1 passe « à retirer » et nomme son sujet */
    if (SCEN.registre === 'liens') {
      sujets.unshift(S0('s-0a1b2c3d', 'Colis du lecteur audio à retirer', 'unique', 'a_statuer', {propose: 'attend_lui', maj: t, origine: 'inventaire', objectif: 'Colis retiré, ou remboursé s’il repart',
        resume: 'Ton colis t’attend au point de retrait depuis trois jours ; il repart chez le vendeur dans quatre jours.', prochaine: {quoi: 'Retirer le colis au point de retrait', qui: 'lui', avant: ymd(4)}, echeances: [{date: ymd(4), quoi: 'dernier jour de retrait'}],
        reponses: [{id: 'r-1', libelle: 'C’est retiré', effet: 'traite', dit: 'Je le classe et je note la commande comme retirée.', commande: 'livree'}, {id: 'r-2', libelle: 'J’y vais avant samedi', effet: 'en_cours', dit: 'Je te le rappelle vendredi soir, pas avant.'},
          {id: 'r-3', libelle: 'Il est reparti', effet: 'en_cours', dit: 'Je prépare la demande de remboursement au vendeur.'}],
        ponts: [{genre: 'commande', id: 'c1', titre: 'Lecteur audio pour enfant', sous: 'À retirer · Jouet Exemple', url: '#voir-commande-c1'}, {genre: 'agenda', titre: 'Dernier jour de retrait', sous: ymd(4).slice(8) + '/' + ymd(4).slice(5, 7), url: '#agenda'},
          {genre: 'mail', titre: '2 fils de mails', sous: 'le dernier : Colissimo', url: 'https://mail.google.com/mail/u/0/#all/f1d'}],
        journal: [{at: t - 3 * J, g: 'mail', t: 'Mail du transporteur : « Votre colis vous attend en point de retrait »'}, {at: t - J, g: 'revue', t: 'Adresse et horaires du point de retrait relevés ; date limite de retrait vérifiée'}],
        props: [{id: 'p-01', at: t - J, genre: 'geste', titre: 'Le point de retrait, ses horaires, ce qu’il faut apporter', texte: 'Ouvert jusqu’à 19 h, samedi compris. Apporte une pièce d’identité et le code reçu par mail.', etat: 'attend'}]}));
      const c1 = window.__COMMANDES && window.__COMMANDES.commandes.find((c) => c.id === 'c1'); if (c1) { c1.statut = 'a_retirer'; c1.sujet = {id: 's-0a1b2c3d', titre: 'Colis du lecteur audio à retirer'}; }
    }
    /* 0.214.0 : le scénario « ensemble » : deux affaires liées rangées dans un groupe (« Maison »), une question « même affaire ? » (deux sujets
       de la régie des eaux), une réunion faite seule par JARVIS (le colis et le retour du même casque), avec de quoi la défaire */
    let ensemble = null;
    if (SCEN.registre === 'ensemble') {
      for (const s of sujets) if (s.id === 's-b2c3d4e5' || s.id === 's-d4e5f6a7') s.groupe = 'Maison';
      const casque = S0('s-1c1c1c1c', 'Casque audio : colis', 'unique', 'en_cours', {resume: 'Colis expédié, livraison prévue jeudi.', maj: t - 2 * J, journal: [{at: t - 4 * J, g: 'mail', t: 'Mail du vendeur : « Votre commande est expédiée »'}]});
      sujets.push(S0('s-2d2d2d2d', 'Retour du casque audio', 'unique', 'en_cours', {resume: 'Le casque grésille : retour à faire avant la fin du mois.', maj: t - 3600e3, theme: 'achat',
          journal: [{at: t - 4 * J, g: 'mail', t: '[Casque audio : colis] Mail du vendeur : « Votre commande est expédiée »', de: 's-1c1c1c1c'}, {at: t - 2 * J, g: 'lui', t: 'Il a dit à JARVIS : « le casque grésille, je veux le renvoyer »'}, {at: t - 3600e3, g: 'etat', t: 'Réuni seul : « Casque audio : colis » (la même affaire)'}],
          reunis: [{id: 's-1c1c1c1c', titre: 'Casque audio : colis', at: t - 3600e3, auto: true, copie: casque}]}),
        S0('s-3e3e3e3e', 'Facture d’eau de décembre', 'unique', 'attend_lui', {resume: 'Facture reçue, à payer avant la fin du mois.', theme: 'maison', maj: t - 2 * J, journal: [{at: t - 2 * J, g: 'mail', t: 'Mail de la régie des eaux : « Votre facture »'}]}),
        S0('s-4f4f4f4f', 'Régie des eaux : relance', 'unique', 'en_cours', {resume: 'Relance pour un relevé du compteur.', maj: t - J, journal: [{at: t - J, g: 'mail', t: 'Mail de la régie des eaux : « Relevé de votre compteur »'}]}));
      ensemble = {doutes: [{id: 'd-1', at: t - J, garder: 's-3e3e3e3e', pourquoi: 'Les deux viennent de la régie des eaux : sans doute la même affaire.', sujets: ['s-3e3e3e3e', 's-4f4f4f4f']}],
        reunions: [{id: 'u-1', at: t - 3600e3, auto: true, dans: 's-2d2d2d2d', de: [{id: 's-1c1c1c1c', titre: 'Casque audio : colis'}], pourquoi: 'Le colis et le retour concernent le même casque.'}]};
    }
    window.__SUJETS = SCEN.registre === 'jamais' ? {sujets: [], inventaire: {etat: 'jamais'}} : Object.assign({sujets, inventaire: {etat: 'fini', phase: 'revues', crees: 9, revues: 7, fin: t - J}}, ensemble || {});
    if (SCEN.registre === 'panne') window.__SUJETS.panne = true;
    window.__SUJETS_MONTRE = !!SCEN.registre; }
  /* 0.179.0 : une carte mise de côté deux fois, préparée par l'assistant (banc : __SCEN.cotePrep) : sa phrase sur la carte « Passeport » */
  if (SCEN.cotePrep) window.__COTE_PREPS = [{id: 'a:Passeport', etat: 'prete', sujet: 's-e5f6a7b8', at: Date.now() - 3 * 3600e3, texte: 'Prêt : la page de rendez-vous du consulat, la liste des pièces à apporter et le montant du timbre sont dans ma conversation, avec les créneaux ouverts cette semaine → Ton geste : réserver le créneau qui te convient.'}];
  /* 0.179.0 : ce que Claude a proposé et qui attend son oui (banc : __SCEN.accords) : un ordre pour un bot, long, avec un mot insécable ; une
     mission pour Claude ; une mission déjà finie (jamais en carte). Textes inventés. */
  if (SCEN.accords) window.__ACCORDS = {missions: [
    {id: 'acc1', status: 'a_approuver', at: Date.now() - 20 * 60000, agent: 'iris', agentNom: 'Iris', par: 'Claude', text: 'Prépare la relance du dossier de la toiture : retrouve le dernier échange avec le syndic, la référence Dossier-2026-TOITURE-0000000000000000000000000000000000000042, et écris un brouillon de relance courtois. N’envoie rien : dis-moi « Prêt : … → Ton geste : … » quand le brouillon est dans mes brouillons.'},
    {id: 'acc2', status: 'a_approuver', at: Date.now() - 50 * 60000, agent: 'claude', agentNom: '', par: 'Claude', text: 'Comparer trois assurances habitation pour un T3 et résumer en cinq points.'},
    {id: 'acc3', status: 'terminee', at: Date.now() - 864e5, done: Date.now() - 86e6, agent: 'claude', agentNom: '', par: 'Claude', text: 'Mission déjà finie.', result: 'Fait.'}]};
  if (SCEN.initiatives) { const ci = (n) => { const d = new Date(Date.now() + n * 864e5); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
    /* 0.177.0 : `initiatives: 'suivi'` : une carte par sujet (une réponse qui donne une date), ce que l'assistant a fait sur le fil, deux cartes du même dossier qui se suivent */
    if (SCEN.initiatives === 'suivi') window.__INITIATIVES = {maj: now, lecture: {enCours: false, erreur: ''}, propositions: [
      {id: 's1', genre: 'date', repondu: true, titre: 'Chèques de garde pour la crèche', de: 'Tiphaine Exemple', date: ci(8), heure: '', le: new Date(now - 1800000).toISOString(), texte: 'Tiphaine Exemple t’a répondu : « Chèques de garde pour la crèche ». Sa réponse donne une date : le mardi 15 décembre. Je l’ajoute à ton agenda ?', url: 'https://mail.google.com/mail/u/0/#all/fs1',
        suivi: ['OpenBot a préparé une réponse : brouillon prêt depuis lun. 7 déc., 15:10.'], dossier: '', mails: 1},
      {id: 's2', genre: 'reponse', repondu: false, titre: 'Dossier de financement : demande de prolongation du délai (substitution d’assurance emprunteur)', de: 'Banque Exemple', date: '', heure: '', le: new Date(now - 3600000).toISOString(), texte: 'Banque Exemple t’a répondu : « Dossier de financement : demande de prolongation du délai (substitution d’assurance emprunteur) ». (2 mails sur ce sujet.)', url: 'https://mail.google.com/mail/u/0/#all/fs2',
        suivi: ['OpenBot l’a traité, lun. 7 déc., 14:02 : il te reste à envoyer le tableau d’amortissement à l’assureur.'], dossier: 'Assurance emprunteur du prêt immobilier (changement d’assureur)', mails: 2},
      {id: 's3', genre: 'document', repondu: true, titre: 'Votre adhésion', de: 'Assureur Exemple', date: ci(15), heure: '', le: new Date(now - 9000000).toISOString(), texte: 'Assureur Exemple t’a répondu : « Votre adhésion ». Sa réponse te demande un document, avant le 15/12. J’en fais une tâche ?', url: 'https://mail.google.com/mail/u/0/#all/fs3',
        suivi: [], dossier: 'Assurance emprunteur du prêt immobilier (changement d’assureur)', mails: 1}]};
    else window.__INITIATIVES = {maj: now, lecture: {enCours: false, erreur: ''}, propositions: [
      {id: 'i1', genre: 'reponse', titre: 'Fuite au plafond', de: 'Claire Exemple', date: '', heure: '', le: new Date(now - 1800000).toISOString(), texte: 'Claire Exemple t’a répondu : « Fuite au plafond ».', url: 'https://mail.google.com/mail/u/0/#all/fi1'},
      {id: 'i2', genre: 'date', titre: 'Confirmation de rendez-vous', de: 'Cabinet Exemple', date: ci(8), heure: '14:30', le: new Date(now - 3600000).toISOString(), texte: 'Une date dans un mail de Cabinet Exemple : « Confirmation de rendez-vous », le mardi 8 décembre à 14 h 30. Je l’ajoute à ton agenda ?', url: 'https://mail.google.com/mail/u/0/#all/fi2'},
      {id: 'i3', genre: 'document', titre: 'Votre dossier : pièces à fournir pour finaliser votre inscription à la médiathèque', de: 'Agence Exemple', date: ci(15), heure: '', le: new Date(now - 7200000).toISOString(), texte: 'Agence Exemple te demande un document : « Votre dossier : pièces à fournir pour finaliser votre inscription à la médiathèque », avant le 15/12. J’en fais une tâche ?', url: 'https://mail.google.com/mail/u/0/#all/fi3'}]}; }
  /* 0.119.0 : la note de télétravail à valider (montants, surfaces et pièces inventés) ; `notesTT: 'detail'` : avec le détail que donne le kit du portail */
  if (SCEN.notesTT) window.__NOTES = {notes: [{cle: 'teletravail:2026-11', sorte: 'teletravail', mois: '2026-11', nom: 'Note de télétravail', etat: 'a_valider', valide: false, premiere: true, montant: 21.4, date: null, jours: 8,
    champs: [['Date', '30/11/2026'], ['Vendeur', 'Télétravail'], ['Catégorie', 'Télétravail'], ['Montant TTC', '21,40'], ['TVA', 'aucune (champ vide)'], ['Moyen de paiement', 'Carte perso'], ['Commentaire', 'Frais de télétravail novembre 2026 – 8 jours']],
    justificatif: 'note-2026-11.pdf', taille: 1982464, empreinte: '0123456789abcdef0123456789abcdef', texte: 'Préparée et vérifiée à blanc sur le portail.', at: now - 7200000,
    ...(SCEN.notesTT === 'detail' ? {detail: {ouvres: 21, surface: [9, 60], mensuel: 374.5, lignes: [['Charges de copropriété', 210, '€/mois', 'appel de charges du trimestre, divisé par 3'], ['Taxe foncière', 70, '€/mois', '840,00 € par an, divisé par 12'], ['Assurance habitation', 20, '€/mois', '240,00 € par an, divisé par 12'], ['Électricité', 74.5, '€/mois', 'facture émise ce mois-ci']],
      pieces: [['Synthèse du mois', 'écrite par Hermes', 1], ['Appel de charges', 'tes mails', 2], ['Avis de taxe foncière', 'ton Drive', 2], ['Attestation d’assurance', 'tes mails', 1], ['Facture d’électricité', 'ton espace client', 3]]}} : {})}]};
  window.__TRAVAIL = {maj: +now /* un nombre, comme le rend le serveur : le point bleu de l'espace s'y compare */, aujourdhui: '2026-11-26', frise: [{date: '2026-11-27', quand: 'ven. 27/11', quoi: 'CRA du client (hebdo)', qui: 'ton oui, puis Hermes', toi: true}, {date: '2026-11-30', quand: 'lun. 30/11', quoi: 'Télétravail', qui: 'Hermes à blanc', toi: false}, {date: '2026-12-04', quand: 'ven. 04/12', quoi: 'Grok Bot', qui: 'Chronos', toi: false}],
    routines: [
      {id: 'jours', bloc: 'jours', titre: 'Jours de novembre', qui: 'reel', quiDit: 'JARVIS', prochaine: 'lun. 30/11 · relu', etapes: [['Bilan (24)', 'fait'], ['Ton oui', 'fait'], ['Lieux notés', 'encours'], ['Relu (30)', '']], prevu: {texte: 'Novembre', puces: [['17 jours travaillés', ''], ['3 congés', 'non'], ['1 férié', 'non'], ['2 lieux à venir', 'amb']]}, derniere: {quand: '24/11', quoi: 'congés validés', par: 'toi', ok: true}, toi: '', ouvrir: 'jours'},
      {id: 'semaine', bloc: 'cra', titre: 'CRA du client (hebdo)', qui: 'reel', quiDit: 'Hermes · réel', prochaine: 'ven. 27/11 · 12 h', lundi: '2026-11-23', etapes: [['Bilan du vendredi', ''], ['Ton oui', ''], ['Saisie et Submit', ''], ['Compte rendu', '']], prevu: {texte: 'Semaine du 23/11 au 27/11', puces: [['bilan le vendredi à midi', 'non']]}, derniere: {quand: '20/11', quoi: 'soumise', par: 'Chronos', ok: true}, toi: '', ouvrir: 'semaine'},
      {id: 'mois', bloc: 'cra', titre: 'CRA de la société de portage', qui: 'reel', quiDit: 'Hermes · réel', prochaine: '26/12', etapes: [['Congés validés', 'fait'], ['Mail au client', 'fait'], ['CRA validé', 'fait'], ['CRA du client reçu', 'encours'], ['Rattaché', '']], prevu: {texte: 'Novembre', puces: [['17 jours de mission', ''], ['3 congés', 'non'], ['1 férié', 'non']]}, alerte: 'Fin de mission le 30/11/2026. Mail de prolongation envoyé le 26/11.', mails: [{quoi: 'Mail « CRA Novembre 2026 »', quand: '26/11', etat: 'envoyé'}], derniere: {quand: '26/11', quoi: 'validé', par: 'Hermes', ok: true}, toi: '', ouvrir: 'mois'},
      {id: 'claude', bloc: 'frais', titre: 'Abonnement Claude', qui: 'chronos', quiDit: 'Chronos', prochaine: 'lun. 21/12', etapes: [['Facture lue', 'fait'], ['Dépense à blanc', 'fait'], ['Identique à Chronos', 'fait'], ['Part seule', ''], ['Bascule', '']], derniere: {quand: '21/11', quoi: 'dépense créée', par: 'Chronos', ok: true}, ouvrir: 'note'},
      {id: 'box', bloc: 'frais', titre: 'Box internet', qui: 'chronos', quiDit: 'Chronos', prochaine: 'mar. 15/12', etapes: [['Facture téléchargée', 'fait'], ['Dépense à blanc', 'fait'], ['Identique à Chronos', 'fait'], ['Part seule', ''], ['Bascule', '']], derniere: {quand: '15/11', quoi: 'dépense créée', par: 'Chronos', ok: true}, ouvrir: 'note'},
      {id: 'teletravail', bloc: 'frais', titre: 'Télétravail', qui: 'chronos', quiDit: 'Chronos le 1er · Hermes à blanc le dernier jour', prochaine: 'lun. 30/11', etapes: [['Jours (JARVIS)', 'fait'], ['Électricité', ''], ['Charges et pièces', ''], ['PDF', ''], ['À blanc', '']], derniere: {quand: '01/11', quoi: 'octobre, remboursée', par: 'Chronos', ok: true}, ouvrir: 'note'},
      {id: 'grok', bloc: 'frais', titre: 'Grok Bot', qui: 'chronos', quiDit: 'Chronos', prochaine: 'ven. 04/12', etapes: [['Chronos jusqu’à l’arrêt de Grok', 'fait']], derniere: {quand: '04/11', quoi: 'dépense créée', par: 'Chronos', ok: true}, ouvrir: 'note'}]};
  /* 0.94.0 : les réponses aux deux mails du mois sont arrivées (données inventées, même forme que GET /api/travail) */
  if (SCEN.notesTT) { const tt = window.__TRAVAIL.routines.find((r) => r.id === 'teletravail'); if (tt) tt.toi = true; }   /* 0.120.0 : la note de télétravail attend son oui */
  if (SCEN.reponses) Object.assign(window.__TRAVAIL.routines.find((r) => r.id === 'mois'), {mois: '2026-11', etapes: [['Congés validés', 'fait'], ['Mail au client', 'fait'], ['CRA validé', 'fait'], ['CRA du client reçu', 'fait'], ['Rattaché', 'encours']],
    alerte: 'Fin de mission le 30/11/2026. Réponse à ton mail de prolongation reçue le 26/11 à 16 h 20 : à lire.', attend: ['CRA signé reçu : à rattacher', 'Réponse à ton mail de prolongation : à lire'], rattachable: true,
    toi: 'CRA signé reçu : à rattacher sur le portail (onglet du haut de la page du CRA). Réponse à ton mail de prolongation : à lire.',
    mails: [{sorte: 'cra', quoi: 'Mail « CRA Novembre 2026 »', quand: '26/11', etat: 'CRA signé reçu', envoye: 'envoyé le 26/11 à 09 h 02', url: 'https://mail.google.com/mail/#all/filcra0001',
      reponses: [{de: 'Contact Client', quand: 'le 26/11 à 14 h 05', extrait: 'Bonjour, ci-joint le CRA signé. Bonne journée.', pdf: true, lu: true, url: 'https://mail.google.com/mail/#all/filcra0001'}]},
    {sorte: 'prolongation', quoi: 'Mail « Prolongation de mission »', quand: '26/11', etat: 'réponse reçue', envoye: 'envoyé le 26/11 à 09 h 03', url: 'https://mail.google.com/mail/#all/filpro0001',
      reponses: [{de: 'Équipe Missions', quand: 'le 26/11 à 16 h 20', extrait: 'Bonjour, nous avons bien reçu ta demande et revenons vers toi. ' + 'x'.repeat(200), pdf: false, lu: false, url: 'javascript:alert(1)'}]}]});
  /* 0.97.0 : le CRA signé déposé par Hermes après son oui (données inventées, même forme que GET /api/travail) : `signe` = 'pret' (son oui
     attendu), 'verifie' (Hermes regarde le portail), 'echec' (dépôt raté) ou 'fait' (déposé par Hermes) */
  if (SCEN.reponses && SCEN.signe) { const m = window.__TRAVAIL.routines.find((r) => r.id === 'mois'), f = {mois: '2026-11', nom: 'CRA signé.pdf', taille: '47 Ko', autres: 0, raison: '', url: 'https://mail.google.com/mail/#all/filcra0001'}, reste = m.attend.slice(1), fin = ' ' + reste.join('. ') + '.';
    if (SCEN.signe === 'pret') Object.assign(m, {rattachable: false, attend: ['CRA signé reçu : Hermes le dépose sur le portail ?'].concat(reste), toi: 'CRA signé reçu : Hermes le dépose sur le portail ? « CRA signé.pdf », 47 Ko. Il a trouvé où le déposer (essai à blanc : rien n’est déposé).' + fin, signe: {...f, etat: 'pret', dit: '', empreinte: 'e'.repeat(64)}});
    /* 0.98.0 : le PDF comparé à la saisie : « ecart » (il ne correspond pas : la question change), « auto » (conforme, déposé sans attendre son oui) */
    if (SCEN.signe === 'ecart') Object.assign(m, {rattachable: false, attend: ['CRA signé reçu : il ne correspond pas à la saisie'].concat(reste), toi: 'CRA signé reçu, mais il ne correspond pas à la saisie : « CRA signé.pdf », 47 Ko. Le PDF ne correspond pas à la saisie : le PDF dit 16 jours, la saisie 17. Hermes a trouvé où le déposer (rien n’est déposé) : « Déposer quand même », ou « Je le fais moi-même ».' + fin,
      signe: {...f, etat: 'pret', dit: '', controle: 'ecart', controleDit: 'Le PDF ne correspond pas à la saisie : le PDF dit 16 jours, la saisie 17.', empreinte: 'e'.repeat(64)}});
    if (SCEN.signe === 'auto') Object.assign(m, {rattachable: false, attend: reste, toi: fin.trim(), signe: {...f, etat: 'oui', controle: 'conforme', controleDit: 'Le PDF correspond à la saisie : novembre 2026, 17 jours, même détail jour par jour.', dit: 'CRA signé conforme à la saisie : Hermes le dépose sur le portail (dans le quart d’heure), sans attendre ton oui.'}});
    if (SCEN.signe === 'verifie') Object.assign(m, {attend: reste, toi: fin.trim(), signe: {...f, etat: 'verifie', dit: 'CRA signé reçu : Hermes vérifie le portail…'}});
    if (SCEN.signe === 'echec') Object.assign(m, {etapes: m.etapes.map((e) => (e[0] === 'Rattaché' ? [e[0], 'bloque'] : e)), attend: ['CRA signé pas déposé : à faire à la main'].concat(reste), toi: 'CRA signé pas déposé : à faire à la main. Le portail a refusé le fichier. Le PDF reste gardé.' + fin, signe: {...f, etat: 'echec', dit: '', raison: 'Le portail a refusé le fichier.', empreinte: 'e'.repeat(64)}});
    if (SCEN.signe === 'fait') Object.assign(m, {rattachable: false, etapes: m.etapes.map((e) => (e[0] === 'Rattaché' ? [e[0], 'fait'] : e)), attend: reste, toi: fin.trim(), signe: {etat: 'fait', mois: '2026-11', dit: 'CRA signé déposé sur le portail par Hermes le 27/11 à 14 h 05.', par: 'hermes'}}); }
  /* 0.191.0 : espace « Hermes » (hermes-portail et ses routines : CRA semaine/mois, notes de frais, télétravail, coffre, outils et limites) */
  {
    const hmMode = SCEN.hermesPortail || '';
    const tools = [
      {nom: 'Navigateur sans tête (Chromium)', role: 'Ouvre les pages du portail et remplit les formulaires en session contrôlée.'},
      {nom: 'Coffre mémoire (jarvis-coffre)', role: 'Garde les identifiants du portail chiffrés en mémoire vive uniquement.'},
      {nom: 'Session de portail', role: 'Réutilise la connexion en cours et s’arrête en cas de session expirée.'},
      {nom: 'Relevé des jours (JARVIS)', role: 'Lit tes présences et congés validés dans JARVIS avant toute saisie.'},
      {nom: 'Factures PDF (Google Drive)', role: 'Récupère les justificatifs demandés pour les notes de frais du mois.'},
      {nom: 'Envoi de pièces / CRA', role: 'Dépose les justificatifs en brouillon sans soumettre à ta place.'}
    ];
    const limits = [
      'Jamais de validation finale sans ton feu vert dans Travail ou sur le portail.',
      'S’arrête si un secret manque au coffre ou si la connexion du portail est expirée.',
      'Ne lit aucun relevé bancaire ni le dossier Papiers privés.',
      'Aucun accès root, aucune modification système, aucune commande hors portail.'
    ];
    const bloque = hmMode === 'bloque';
    const baseData = {
      ok: true,
      maj: +now - 60000,
      coffre: bloque
        ? {disponible: true, existe: true, ouvert: false, depuis: null, secrets: 2, bloque: 1}
        : {disponible: true, existe: true, ouvert: true, depuis: new Date(+now - 7200e3).toISOString(), secrets: 2, bloque: 0},
      principal: {actif: false, passerelle: 'arrêtée', routines: 0},
      routines: [
        bloque
          ? {id: 'cra-semaine', categorie: 'cra', titre: 'CRA de la semaine', frequence: 'Toutes les 5 min (lun–ven, 8 h – 21 h)', lundi: isoD(D(-1)),
              statut: 'bloque', resume: 'Session expirée <img src=x onerror=alert(1)>',
              etapes: [['Jours relevés', 'fait'], ['Proposés', 'fait'], ['À valider sur le portail', 'bloque']],
              derniere: {quand: new Date(+now - 1800e3).toISOString(), quoi: 'Session expirée <img src=x onerror=alert(1)>', par: 'hermes-portail', ok: false},
              prochaine: 'Toutes les 5 min (lun–ven, 8 h – 21 h)', toi: 'Relancer Hermes si la session vient d’être rouverte', peutRelancer: true, lienTravail: 'travail'}
          : {id: 'cra-semaine', categorie: 'cra', titre: 'CRA de la semaine', frequence: 'Toutes les 5 min (lun–ven, 8 h – 21 h)', lundi: isoD(D(-1)),
              statut: 'ok', resume: 'Saisie vérifiée à jour',
              etapes: [['Jours relevés', 'fait'], ['Proposés', 'fait'], ['Validée sur le portail', 'fait']],
              derniere: {quand: new Date(+now - 3600e3).toISOString(), quoi: 'Semaine à jour sur le portail', par: 'hermes-portail', ok: true},
              prochaine: 'Vendredi à 12 h', toi: null, peutRelancer: false, lienTravail: 'travail'},
        {id: 'cra-mois', categorie: 'cra', titre: 'CRA du mois', frequence: 'Toutes les 15 min (fin de mois + j1–j5)', mois: isoD(D(0)).slice(0, 7),
          statut: 'en_attente', resume: 'Attends la fin du mois pour valider le CRA.',
          etapes: [['Congés validés', 'fait'], ['Mail au client', ''], ['CRA validé', ''], ['CRA du client reçu', ''], ['Rattaché', '']],
          derniere: {quand: new Date(+now - 86400e3).toISOString(), quoi: 'Congés du mois relevés', par: 'hermes-portail', ok: true},
          prochaine: 'Fin du mois (26 au 5)', attend: 'En attente de la fin du mois', rattachable: false,
          signe: {etat: 'attente', mois: isoD(D(0)).slice(0, 7), dit: 'En attente du CRA signé du client.'}, toi: null, lienTravail: 'travail'},
        {id: 'ndf-box', categorie: 'frais', titre: 'Note Box', frequence: 'Toutes les 5 min (fenêtre du mois)',
          statut: 'ok', resume: 'Note prête pour ce mois-ci',
          etapes: [['Facture', 'fait'], ['Saisie', 'fait'], ['Brouillon prêt', 'fait']],
          derniere: {quand: new Date(+now - 7200e3).toISOString(), quoi: 'Justificatif vérifié dans Drive', par: 'hermes-portail', ok: true},
          prochaine: 'Ce mois-ci', toi: null, note: {cle: 'box', etat: 'saisie', valide: true}, lienTravail: 'travail'},
        {id: 'ndf-claude', categorie: 'frais', titre: 'Note Claude', frequence: 'Toutes les 5 min (fenêtre du mois)',
          statut: 'en_attente', resume: 'En attente de la facture du mois',
          etapes: [['Facture', ''], ['Saisie', ''], ['Brouillon prêt', '']],
          derniere: null, prochaine: 'Mois prochain', toi: null, note: {cle: 'claude', etat: 'attente', valide: false}, lienTravail: 'travail'},
        {id: 'note-teletravail', categorie: 'teletravail', titre: 'Note de télétravail', frequence: 'Fin de mois à 12 h 20 (et rattrapage à 19 h)',
          statut: 'ok', resume: 'Prête pour le dernier jour du mois à 12 h 20',
          etapes: [['Jours comptés', 'fait'], ['Brouillon vérifié', 'fait']],
          derniere: {quand: new Date(+now - 3 * 86400e3).toISOString(), quoi: 'Décompte des jours à jour', par: 'hermes-portail', ok: true},
          prochaine: 'Dernier jour du mois à 12 h 20', toi: null, note: {cle: 'teletravail', etat: 'envoye', valide: true}, lienTravail: 'travail'}
      ],
      outils: tools,
      limites: limits
    };
    const cloneHm = () => JSON.parse(JSON.stringify(baseData));
    window.__HERMES_PORTAIL = hmMode === 'indispo' ? null : cloneHm();
    window.__HERMES_PORTAIL_ADMIN = {
      lire: () => Promise.resolve(hmMode === 'indispo' ? null : cloneHm()),
      relancer: () => {
        const s = baseData.routines.find((x) => x.id === 'cra-semaine');
        if (s) {
          s.statut = 'en_cours';
          s.peutRelancer = false;
          s.toi = null;
          s.resume = 'Relance demandée pour Hermes';
          s.etapes = [['Jours relevés', 'fait'], ['Proposés', 'fait'], ['À valider sur le portail', 'encours']];
        }
        window.__HERMES_PORTAIL = hmMode === 'indispo' ? null : cloneHm();
        return Promise.resolve({ok: true, relance: true});
      }
    };
  }
})();
