/* Banc du suivi des commandes (0.120.0) : node jarvis-os/server/tests/commandes.test.mjs — données inventées, aucun réseau, horloge du banc.
   Le module seul : ce qu'un mail dit (lireCommande), une commande par achat quel que soit l'ordre de lecture, ses gestes, la proposition de
   fermer un suivi de prix, les notifications, le quota de Gmail, le fichier. Les routes sont dans server.test.mjs ; l'écran, dans banc.cjs. */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const out = []; let fails = 0;
const ok = (nom, cond, info) => { out.push((cond ? 'OK    ' : 'ÉCHEC ') + nom + (info && !cond ? ' :: ' + info : '')); if (!cond) fails++; };
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'commandes-'));
let M = null; try { M = await import('../commandes.mjs'); } catch (e) { ok('le module commandes.mjs se charge', false, String(e && e.message)); }
if (M) try {
  const {lireCommande, createCommandes} = M;
  const lu = (objet, texte, o = {}) => lireCommande({id: o.id || 'x', fil: o.fil || 'f', sender: o.sender || 'bonjour@boutique-exemple.fr', nom: o.nom === undefined ? 'Boutique Exemple' : o.nom, objet, texte, date: o.date || '2026-11-30T09:00:00Z', pieces: o.pieces});
  /* ---------- ce qu'un mail dit ---------- */
  const g = (objet, texte, o) => lu(objet, texte || '', o).genre;
  const genres = [g('Confirmation de commande #EX12345', 'Merci pour votre commande.'), g('Your order EX12345 is confirmed !', 'Thank you for your order.'), g('Votre commande est en cours de préparation'), g('Votre commande EX12345 a été expédiée'), g('Your order has shipped'),
    g('Votre colis est en cours de livraison'), g('Votre colis arrive !', 'Votre colis sera livré aujourd’hui.'), g('Votre colis est disponible en point de retrait'), g('Nous n’avons pas pu vous remettre votre colis.'),
    g('Votre colis a été livré'), g('Your package has been delivered'), g('Order EX12345 has been cancelled'), g('Votre commande EX12345 a été annulée'), g('Votre retour a bien été enregistré'), g('Remboursement de votre commande EX12345')];
  ok('lecture : chaque genre reconnu, en français et en anglais (commande, préparation, expédition, livraison, retrait, non remise, livrée, annulation, retour, remboursement)',
    genres.join() === 'commande,commande,preparation,expedition,expedition,livraison,livraison,retrait,echec,livree,livree,annulation,annulation,retour,remboursement', genres.join());
  const faux = [g('Votre panier vous attend', 'Finalisez votre commande.'), g('Commandez maintenant : -20 % sur tout le site'), g('Black Friday : vos commandes livrées gratuitement'), g('Votre facture du mois est disponible'), g('Confirmation de votre Paiement en 4X', 'Vous avez effectué un paiement.', {sender: 'service@paypal.fr', nom: 'PayPal'}), g('Reçu pour votre paiement à BOUTIQUE EXEMPLE', '', {sender: 'service@paypal.fr', nom: 'PayPal'})];
  ok('lecture : les faux amis sont écartés (panier abandonné, publicité, facture d’abonnement, paiement en plusieurs fois, reçu d’un intermédiaire de paiement)', faux.every((x) => x === 'autre'), faux.join());
  const c1 = lu('Confirmation de commande #EX12345', '| Lecteur audio pour enfant × 1 |\n| Cartes histoires × 2 |\n| Total | 120,01 € |\nLivraison prévue le mardi 8 décembre 2026.');
  ok('lecture : numéro, articles et quantités, total, date prévue', c1.numero === 'EX12345' && c1.articles.length === 2 && c1.articles[0].nom === 'Lecteur audio pour enfant' && c1.articles[1].quantite === 2 && c1.total === 120.01 && c1.prevue === '2026-12-08', JSON.stringify(c1));
  const d2 = lu('Votre commande EX1 a été expédiée', 'Livraison estimée entre le 3 décembre et le 6 décembre.'), d3 = lu('Your order has shipped', 'Estimated delivery: December 4, 2026', {date: '2026-11-30T09:00:00Z'}), d4 = lu('Votre commande a été expédiée', 'Livraison prévue le 05/01/2027.'), d5 = lu('Votre commande a été expédiée', 'Livraison prévue le 4 janvier.', {date: '2026-12-28T09:00:00Z'});
  ok('lecture : une date prévue seule, un intervalle, l’anglais, une date en chiffres, et l’année suivante quand le mois est déjà passé', d2.prevue === '2026-12-03' && d2.prevueFin === '2026-12-06' && d3.prevue === '2026-12-04' && d4.prevue === '2027-01-05' && d5.prevue === '2027-01-04', JSON.stringify([d2.prevue, d2.prevueFin, d3.prevue, d4.prevue, d5.prevue]));
  const t1 = lu('Votre colis Les Bonnes Couches va être remis à Colissimo', 'Suivre mon colis[](https://suivi.exemple.org/colis/8A12345678901) Numéro de suivi : 8A12345678901', {sender: 'les-bonnes-couches@suivi-exemple.co', nom: ''});
  ok('lecture : transporteur, numéro de suivi, adresse de suivi prise telle quelle dans le mail ; le marchand vient de l’objet quand l’expéditeur est un service de suivi', t1.transporteur === 'Colissimo' && t1.suivi === '8A12345678901' && t1.suiviUrl === 'https://suivi.exemple.org/colis/8A12345678901' && t1.marchand === 'Les Bonnes Couches', JSON.stringify(t1));
  const pts = lu('Your Order EX777 from A.B.C is confirmed !', 'Thank you.', {sender: 'store@plateforme-exemple.com', nom: 'A.B.C'});
  ok('lecture : un nom de marchand à points est gardé entier', pts.marchand === 'A.B.C' && pts.numero === 'EX777', JSON.stringify([pts.marchand, pts.numero]));
  const piege = lu('Confirmation de commande #EX9', Array.from({length: 500}, (_, i) => '| Article ' + 'x'.repeat(300) + i + ' × 1 |').join('\n') + '\nSuivre[](javascript:alert(1)) [](http://192.168.1.1/suivi) [](data:text/html,x)');
  ok('lecture : un mail piégé (500 articles démesurés, liens javascript:, data:, adresse IP) : 20 articles au plus, noms coupés, aucune adresse de suivi', piege.articles.length <= 20 && piege.articles.every((a) => a.nom.length <= 80) && !piege.suiviUrl, JSON.stringify([piege.articles.length, piege.suiviUrl]));

  /* ---------- le faux Gmail : des fils, une version par fil ---------- */
  let T = Date.parse('2026-11-30T12:00:00Z'); const now = () => T;
  const msg = (id, fil, objet, texte, date, o = {}) => ({id, threadId: fil, sender: o.sender || 'bonjour@jouet-exemple.fr', addressDisplayNames: [{displayName: o.nom === undefined ? 'Jouet Exemple' : o.nom}], subject: objet, plaintextBody: texte, date, labelIds: o.envoye ? ['SENT'] : ['INBOX'], ...(o.images ? {images: o.images} : {}), attachments: o.pieces || []});
  const banc = (mails, plus = {}) => { const visibles = () => mails.filter((m) => !m._cache); let quota = plus.quota || 0, appels = 0; const pushs = [], ecrits = [];
    const gmail = {lie: () => true, chercher: async () => { appels++; if (quota > 0) { quota--; throw new Error('Quota exceeded for quota metric'); } const v = visibles(), fils = [...new Set(v.map((m) => m.threadId))]; return {threads: fils.map((f) => ({id: f, historyId: String(v.filter((m) => m.threadId === f).length)}))}; },
      fil: async (id) => ({id, messages: visibles().filter((m) => m.threadId === id)})};
    const fichier = plus.fichier || path.join(DIR, 'c' + Math.random().toString(36).slice(2) + '.json');
    const C = createCommandes({file: fichier, gmail, now, push: async (m) => { pushs.push(m); return []; }, log: () => {}, pauseQuota: 5, ...(plus.ia ? {ia: plus.ia} : {}), ...(plus.photo ? {photo: plus.photo, photos: plus.photos} : {}), ...(plus.laposte ? {laposte: plus.laposte} : {}),
      prix: {suivis: async () => plus.suivis || [], acheter: async (x) => { ecrits.push(x); return plus.refusEcriture ? {ok: false, error: 'Pilotage indisponible.'} : {ok: true}; }}});
    return {C, pushs, ecrits, fichier, appels: () => appels}; };
  {
    const place = (id, prix = '88.90', autre = '') => ({...msg(id, id, 'Merci pour votre commande',
      'Votre commande est confirmée.', '2026-11-30T12:00:00Z', {nom: 'Marché Exemple'}),
      texteHtml: 'Commande n° ' + id + ' | vendu et expédié par Atelier Hélène | | \nMaison de poupée château en bois | Figurines et meubles inclus Ref : 000Couleur : RoseTaille : Taille UniqueQuantité : 1 | 79,95 € | ' + autre + ' | TOTAL COMMANDE |\n | ' + prix + ' €'});
    const boutique = (id, nom = 'MAISON DE POUPÉE BOIS XL', marchand = 'Atelier Helene') => msg(id, id,
      'Expédition de votre commande N°' + id, 'Articles | Quantité | Prix | ' + nom + ' | «LA PARISIENNE»\nREF: TEST\n | 1 | HT: | 66,62 € | TTC: | 79,95 € | Sous-total (HT) | 66,62 € | Total (TTC) | 88,90 €',
      '2026-12-01T10:00:00Z', {nom: marchand + ' via Operator Marketplace L', sender: 'ventes@atelier.example'});
    const p = place('MAR12345'), v = boutique('VEN98765');
    const lire = async mails => { const b = banc(mails); await b.C.lire(); return b; };
    const b = await lire([v, p]), [c] = b.C.etat().commandes;
    ok('place de marché et vendeur avec numéros différents, libellé coupé et total HTML', b.C.etat().commandes.length === 1 &&
      c.boutique === 'Atelier Helene' && c.total === 88.9 && c.titre === 'Maison de poupée château en bois' && c.statut === 'expediee' &&
      c.articles.length === 1 && c.etapes.length === 2 && b.C.etat().doublons.length === 0, JSON.stringify(b.C.etat().commandes).slice(0,600));
    for (const [label, mails] of [
      ['deux boutiques candidates', [p, v, boutique('VEN00002')]],
      ['deux commandes de la plateforme candidates', [p, v, place('MAR00002')]],
      ['vendeurs multiples', [place('MAR12345', '88.90', 'Vendu par Atelier Voisin'), v]],
      ['autre total', [place('MAR12345', '99.90'), v]],
      ['article sans rapport', [p, boutique('VEN98765', 'TABLE DE JARDIN')]],
      ['autre vendeur', [p, boutique('VEN98765', undefined, 'Atelier Voisin')]],
      ['hors délai', [p, {...v, date: '2026-11-01T10:00:00Z'}]]
    ]) {
      const t = await lire(mails);
      ok('place de marché, pas de rapprochement si ' + label, t.C.etat().commandes.length === mails.length);
    }
    const avant = await lire([{...p, texteHtml: ''}, v]);
    for (const x of avant.C.etat().commandes) avant.C.marquer(x.id, 'livree');
    const fichier = avant.fichier, data = JSON.parse(fs.readFileSync(fichier));
    delete data.vendeursLus;
    for (const r of data.recs) delete r.vendeurs;
    fs.writeFileSync(fichier, JSON.stringify(data));
    const apres = banc([p, v], {fichier}); await apres.C.lire(); await apres.C.lire();
    const liste = banc([], {fichier}).C.etat().commandes;
    ok('deux validations historiques, une seule fiche livrée après relecture et redémarrage, sans nouvelle alerte',
      Object.keys(data.main).length === 2 && liste.length === 1 && liste[0].statut === 'livree' && !apres.pushs.length);
  }
  const CYCLE = () => [msg('a1', 'fa', 'Confirmation de commande #EX12345', '| Lecteur audio pour enfant × 1 |\n| Total | 120,01 € |', '2026-11-28T10:00:00Z'),
    msg('a2', 'fb', 'Votre commande EX12345 a été expédiée', 'Remise à Colissimo. Livraison prévue le 2 décembre 2026. Numéro de suivi : 8A00000000001', '2026-11-29T10:00:00Z'),
    msg('a3', 'fc', 'Votre colis est en cours de livraison', 'Commande EX12345', '2026-11-30T07:00:00Z'),
    msg('a4', 'fd', 'Votre colis a été livré', 'Commande EX12345', '2026-11-30T11:00:00Z')];
  const resume = (C) => C.etat().commandes.map((c) => [c.marchand, c.numero, c.statut, c.etapes.map((e) => e.statut).join('>'), c.prevue, c.transporteur, (c.retour || {}).jusqua || '', c.articles.map((a) => a.nom).join('+'), c.total].join('|')).sort().join(' ## ');
  /* un ordre de lecture = une suite de lots de mails ; entre deux lots, une lecture */
  const jouer = async (mails, lots) => { mails.forEach((m) => { m._cache = true; }); const b = banc(mails); for (const lot of lots) { lot.forEach((i) => { mails[i]._cache = false; }); await b.C.lire(); } return b; };
  const ref = resume((await jouer(CYCLE(), [[0, 1, 2, 3]])).C);
  ok('une commande par achat : confirmation, expédition, en livraison, livrée = une seule commande, « livrée », ses quatre étapes dans l’ordre, la date prévue, le transporteur, l’article, le retour estimé à 14 jours après la livraison',
    ref === 'Jouet Exemple|EX12345|livree|commandee>expediee>en_livraison>livree|2026-12-02|Colissimo|2026-12-14|Lecteur audio pour enfant|120.01', ref);
  const ordres = {'un mail par lecture': [[0], [1], [2], [3]], 'à l’envers': [[3], [2], [1], [0]], 'livraison d’abord': [[2, 3], [0, 1]], 'la confirmation en dernier': [[1], [3], [2], [0]], 'en deux fois croisées': [[1, 3], [0, 2]]};
  for (const [nom, lots] of Object.entries(ordres)) { const r = resume((await jouer(CYCLE(), lots)).C); ok('ordre de lecture « ' + nom + ' » : même commande, même état final', r === ref, r); }
  /* annulée puis refaite à l'identique le même jour (le cas du 30/11/2026) */
  const DEUX = () => [msg('b1', 'g1', 'Your Order EX500 from A.B.C is confirmed !', '| Parfum inventé × 1 |\n| Total | 200,00 € |', '2026-11-30T00:10:00Z', {sender: 'store@plateforme-exemple.com', nom: 'A.B.C'}),
    msg('b2', 'g2', 'Order EX500 has been cancelled', 'Your order from A.B.C was cancelled.', '2026-11-30T11:15:00Z', {sender: 'store@plateforme-exemple.com', nom: 'A.B.C'}),
    msg('b3', 'g3', 'Commande EX501 confirmée', '| Parfum inventé × 1 |\n| Total | 200,00 € |', '2026-11-30T11:48:00Z', {sender: 'store@plateforme-exemple.com', nom: 'A.B.C'}),
    msg('b4', 'g4', 'Votre commande a été expédiée', 'Votre commande chez A.B.C est en route.', '2026-12-01T09:00:00Z', {sender: 'store@plateforme-exemple.com', nom: 'A.B.C'})];
  const deuxRef = 'A.B.C|EX500|annulee ## A.B.C|EX501|expediee', deux = async (lots) => (await jouer(DEUX(), lots)).C.etat().commandes.map((c) => [c.marchand, c.numero, c.statut].join('|')).sort().join(' ## ');
  ok('annulée puis refaite à l’identique le même jour : deux commandes, la première annulée (et finie), la seconde suit son cours ; l’expédition sans numéro va à celle qui n’est pas annulée ; dans trois ordres de lecture',
    (await deux([[0, 1, 2, 3]])) === deuxRef && (await deux([[3], [2], [1], [0]])) === deuxRef && (await deux([[2, 3], [0, 1]])) === deuxRef, [await deux([[0, 1, 2, 3]]), await deux([[3], [2], [1], [0]]), await deux([[2, 3], [0, 1]])].join(' /// '));
  /* un mail de transporteur seul, puis rattaché par le numéro de suivi */
  const COLIS = () => [msg('k1', 'h1', 'Votre colis arrive !', 'Votre colis 8A00000000009 sera livré aujourd’hui.', '2026-11-30T06:00:00Z', {sender: 'noreply@notif-colissimo-exemple.info', nom: 'Colissimo'}),
    msg('k2', 'h2', 'Votre commande EX900 a été expédiée', 'Numéro de suivi : 8A00000000009', '2026-11-29T08:00:00Z'), msg('k3', 'h3', 'Confirmation de commande #EX900', '| Livre illustré × 1 |', '2026-11-28T08:00:00Z')];
  const seul = (await jouer(COLIS(), [[0]])).C.etat().commandes, joint = (await jouer(COLIS(), [[0], [1, 2]])).C.etat().commandes;
  ok('un mail de transporteur seul fait un « Colis Colissimo » ; quand le marchand cite le même numéro de suivi, il rejoint sa commande (une seule, en livraison)', seul.length === 1 && seul[0].marchand === 'Colis Colissimo' && seul[0].statut === 'en_livraison' && joint.length === 1 && joint[0].marchand === 'Jouet Exemple' && joint[0].statut === 'en_livraison' && joint[0].numero === 'EX900', JSON.stringify([seul.map((c) => c.marchand), joint.map((c) => [c.marchand, c.statut])]));
  /* ---------- 0.126.0 (ses retours du 1/12/2026 sur l'écran des commandes : « il montre le nom des livreurs au lieu du vendeur », « une commande de
     nourriture, c'est trop nul », « il indique les échantillons mais pas le parfum », « les statuts ne sont pas bons », « le détail des prix,
     la facture »). Mails inventés, de la forme de ceux de sa boîte (boutique hébergée, grand marchand, transporteur, service de suivi). ---------- */
  const BOUTIQUE = 'Merci pour votre achat !\n\nMaison Azur\n\nCommande MA148256\n\nBonjour, nous préparons l’envoi de votre commande.\n\nRésumé de la commande\n---------------------\n\nÉchantillon Brise × 1\n\n1.5ml\n\nGratuit\n\nCoffret Découverte × 1\n\n7x1.5ml\n\nGratuit\n\nPorte-clés × 1\n\nBleu\n\nGratuit\n\nCoffret Grand Large × 1\n\n75ml+75ml+200ml\n\n355 €\n\nSous-total\n\n355 €\n\nExpédition\n\n0 €\n\nTaxes\n\n59 €\n\nTotal\n\n355 € EUR\n\nInformations client\n-------------------\n\nAdresse d’expédition\n--------------------\n\nCamille Exemple\n1 rue de l’Exemple\n75000 Paris\nFrance\n\nMode d’expédition\n-----------------\n\nStandard';
  const AZUR = {sender: 'store+123@t.boutique-hebergee-exemple.com', nom: 'Maison Azur'};
  const b1 = lu('Commande MA148256 confirmée', BOUTIQUE, AZUR), gl = b1.articles.find((a) => /Grand Large/.test(a.nom)) || {};
  ok('0.126 lecture : une boutique hébergée (« Nom × 1 », variante, prix, chacun sur sa ligne) : les quatre articles avec variante et prix (« Gratuit » = 0), le sous-total, la livraison, les taxes, le total ; l’adresse postale n’est pas un article',
    b1.genre === 'commande' && b1.numero === 'MA148256' && b1.marchand === 'Maison Azur' && b1.articles.length === 4 && gl.prix === 355 && gl.variante === '75ml+75ml+200ml' && b1.articles[0].prix === 0 && b1.articles[0].variante === '1.5ml' && b1.total === 355 && b1.sousTotal === 355 && b1.fraisLivraison === 0 && b1.taxes === 59 && !JSON.stringify(b1.articles).includes('Exemple'), JSON.stringify(b1));
  const b2 = lu('Confirmation de commande  #EU426313', 'Order\n#EU426313\n\nNous avons\nreçu votre commande\n\nRécapitulatif\nde commande\n\nLivre sonore × 1\n\n19,99€\n\nHousse × 1\n\nRose\n\n20,71€\n\nLecteur audio 4e Génération × 1\n\n101,04€\n\nFrais de livraison\n\n0,00€\n\nSous-total\n\n141,74€\n\nTotal\n\n141,74€\n\nMode de livraison :\n\nLivraison Standard (4-8 jours ouvrés)\n\nMoyen\nde paiement :\n\n141,74€');
  ok('0.126 lecture : les prix collés au signe (« 19,99€ ») et les libellés sur deux lignes : trois articles avec leur prix, total 141,74, livraison 0 ; « Moyen de paiement » n’est pas un article',
    b2.numero === 'EU426313' && b2.articles.length === 3 && b2.articles[2].prix === 101.04 && b2.articles[1].variante === 'Rose' && b2.total === 141.74 && b2.fraisLivraison === 0, JSON.stringify(b2));
  const b3 = lu('Delivered: 2 "Lampe torche 300lm..." and 2 more items', 'Your package was delivered!\n\nDelivered today\n\nOrder #\n405-1234567-7654321\n\nTrack package\nhttps://www.marche-exemple.fr/progress-tracker/package?orderId=405-1234567-7654321\n\n* Piles AA (lot de 12) LR6, 1,5 V, haute performance | télécommandes, jouets et électronique, fabriquées en Europe\n  Quantity: 2\n\n* Lampe torche 300lm zoomable 5 modes | longue autonomie, jusqu’à 150 m\n  Quantity: 2\n\n* Retours gratuits sous 30 jours\n\nReturn or replace items in Your Orders', {sender: 'order-update@marche-exemple.fr', nom: 'Marché Exemple'});
  ok('0.126 lecture : un grand marchand (« * Nom | description », puis « Quantity: 2 ») : livrée, le numéro écrit à la ligne, deux articles en quantité 2, le nom sans sa description ; une puce sans quantité n’est pas un article',
    b3.genre === 'livree' && b3.numero === '405-1234567-7654321' && b3.articles.length === 2 && b3.articles[0].quantite === 2 && b3.articles[0].nom === 'Piles AA (lot de 12) LR6' && b3.articles[1].nom === 'Lampe torche 300lm zoomable 5 modes', JSON.stringify(b3));
  const b3b = lu('Delivered: \'Lingettes peau sensible +...\'', 'Your package was delivered!\nOrder #\n405-1111111-2222222', {sender: 'order-update@marche-exemple.fr', nom: 'Marché Exemple'});
  ok('0.126 lecture : sans liste d’articles, le produit cité dans l’objet sert de nom', b3b.articles.length === 1 && /^Lingettes peau sensible \+/.test(b3b.articles[0].nom), JSON.stringify(b3b.articles));
  const POSTE = {sender: 'noreply@notif-colissimo-exemple.info', nom: 'La Poste-Colissimo'};
  const tr1 = lu('Votre colis arrive !', '| En transit |\n| N° du colis 6A01234567890[](http://t.suivi-exemple.info/x) |\n| Votre colis LOGIS POUR MAISON AZUR est en transit. |\n| Il sera livré prochainement |\n| Suivre mon colis[](http://t.suivi-exemple.info/x) |', POSTE);
  const tr2 = lu('Votre colis vous attend !', '| Colis disponible |\n| N° du colis 6A09876543210 |\n| Votre colis Ventes Exemple est disponible en point de retrait. |\n| Colis disponible jusqu’au mardi 01 décembre 2026 inclus |', POSTE);
  const tr3 = lu('Nous n’avons pas pu vous remettre votre colis.', '| Nouvelle livraison |\n| N° du colis 6C01234567890 |\n| Nous n’avons pas pu vous remettre votre colis Les Bonnes Couches. |\n| Echec de livraison |', POSTE);
  const tr4 = lu('Votre colis arrive !', '| En transit |\n| Votre colis est en transit. |', POSTE);
  ok('0.126 lecture : un transporteur : l’état se lit dans le texte, pas dans l’objet (« Votre colis arrive ! » = en transit, pas « en livraison ») ; le nom écrit après « votre colis » est l’expéditeur, jamais le marchand ; « disponible jusqu’au » donne la date limite du retrait',
    tr1.genre === 'expedition' && tr1.transporteur === 'Colissimo' && tr1.suivi === '6A01234567890' && tr1.expediteur === 'LOGIS POUR MAISON AZUR' && !tr1.marchand && !tr1.suiviUrl
    && tr2.genre === 'retrait' && tr2.expediteur === 'Ventes Exemple' && tr2.retraitJusqua === '2026-12-01' && tr3.genre === 'echec' && tr3.expediteur === 'Les Bonnes Couches' && tr4.genre === 'expedition' && !tr4.expediteur, JSON.stringify([tr1, tr2, tr3, tr4.expediteur]));
  const SUIVI = {sender: 'les-bonnes-couches@shipup-exemple.co', nom: 'Les Bonnes Couches'};
  const su = [lu('Votre colis Les Bonnes Couches va être remis à Colissimo', 'Votre colis est prêt.', SUIVI), lu('Votre colis est en cours de livraison', 'Il arrive.', SUIVI), lu('Votre colis Les Bonnes Couches va être mis à disposition en point de retrait !', 'Colissimo a tenté sans succès de livrer votre colis Les Bonnes Couches. Il va être mis à disposition en point de retrait.', SUIVI), lu('Votre colis Les Bonnes Couches est arrivé !', 'VOTRE COLIS EST ARRIVÉ AU POINT DE RETRAIT ! Bonne nouvelle, votre colis Les Bonnes Couches est mis à votre disposition au point de retrait !', SUIVI)];
  ok('0.126 lecture : un service de suivi : « va être remis à Colissimo » = en préparation (pas encore expédiée) ; « va être mis à disposition » après une tentative = non remise (pas encore à retirer) ; « est arrivé… au point de retrait » = à retirer ; le marchand reste le marchand',
    su.map((x) => x.genre).join() === 'preparation,livraison,echec,retrait' && su.every((x) => x.marchand === 'Les Bonnes Couches') && su[0].transporteur === 'Colissimo', JSON.stringify(su.map((x) => [x.genre, x.marchand])));
  const repas = [g('Your Tuesday afternoon order with Uber Eats', 'Total 24,90 €', {sender: 'noreply@uber.com', nom: 'Uber Receipts'}), g('Your order’s in the kitchen', 'Your order from Chez Exemple', {sender: 'noreply@tx.deliveroo.com', nom: 'Deliveroo'}), g('Votre commande Just Eat est confirmée', '', {sender: 'info@just-eat.fr', nom: 'Just Eat'})];
  const services = [g('[xx00000-ovh] Validation de votre commande n°263700000', '', {sender: 'support@services.ovhcloud.com', nom: 'OVHcloud'}), g('Détails de votre commande #o-bb1qgse', '', {sender: 'customers@eneba.com', nom: 'Eneba'})];
  const sav = [g('[Maison Azur] - Re: Your Order MA148136 from Maison Azur is confirmed !', 'Bonjour, nous avons bien reçu votre demande.', {sender: 'serviceclient@maison-azur-exemple.com', nom: 'Maison Azur'}), g('Maison Azur - [Your Request Re: Your Order MA148136 from Maison Azur is confirmed !]', '', {sender: 'serviceclient@maison-azur-exemple.com', nom: 'Maison Azur'})];
  ok('0.126 lecture : écartés : un repas livré (son choix du 1/12 : « ne plus les suivre »), un service sans colis (hébergement, clé de jeu), une réponse du service client qui cite la commande', [...repas, ...services, ...sav].every((x) => x === 'autre'), JSON.stringify([repas, services, sav]));
  const fa = lu('Confirmation de commande', 'Bonjour, merci pour votre commande.\n   Numéro de commande : XLTHRHTVC passée le 25/11/2026 03:10:26\n   Paiement : Carte bancaire\n   Transporteur : Colissimo\n   Expédition : 26/11/2026 (livraison 48/72h)\n   Adresse de livraison : Camille Exemple 1 rue de l’Exemple', {sender: 'serviceclient@lesbonnescouches-exemple.fr', nom: 'Les Bonnes Couches', pieces: [{filename: 'facture-XLTHRHTVC.pdf', mimeType: 'application/pdf'}, {filename: 'logo.png', mimeType: 'image/png'}]});
  const vt = lu('Votre commande 354280376 sur la vente Vélos Exemple est expédiée.', 'Suivez les étapes de livraison.', {sender: 'serviceclients@email.ventes-exemple.com', nom: 'Service Clients Ventes Exemple'});
  const gm2 = lu('Merci pour votre commande ❤️', 'Suivez votre commande en 1 clic Version en ligne Grand Magasin Bonjour Camille, Votre commande est confirmée, on s’en occupe N° 20263343934725 le 30/11/2026 Pour accéder à son suivi, RDV sur votre app', {sender: 'grandmagasin@serviceclient.grandmagasin-exemple.fr', nom: 'Grand Magasin Service Client'});
  ok('0.126 lecture : un numéro tout en lettres après « Numéro de commande : », la facture jointe (PDF, pas le logo), le transporteur annoncé ; « Service Clients X » = le marchand X ; « sur la vente … » nomme la commande ; un numéro écrit « N° … » après « commande confirmée »',
    fa.numero === 'XLTHRHTVC' && fa.facture === 'facture-XLTHRHTVC.pdf' && fa.transporteur === 'Colissimo' && fa.fraisLivraison == null && vt.marchand === 'Ventes Exemple' && vt.numero === '354280376' && vt.genre === 'expedition' && vt.sujet === 'Vente Vélos Exemple' && gm2.genre === 'commande' && gm2.numero === '20263343934725' && gm2.marchand === 'Grand Magasin', JSON.stringify([fa, vt, gm2]));
  /* les commandes reconstruites */
  const PARF = () => [msg('p1', 'g1', 'Your Order MA148136 from Maison Azur is confirmed !', BOUTIQUE.replace('MA148256', 'MA148136'), '2026-11-29T10:00:00Z', AZUR), msg('p2', 'g2', 'Order MA148136 has been cancelled', 'Your order has been cancelled.', '2026-11-29T18:00:00Z', AZUR),
    msg('p3', 'g3', 'Commande MA148256 confirmée', BOUTIQUE, '2026-11-30T11:00:00Z', AZUR), msg('p4', 'g4', 'Votre colis arrive !', '| En transit |\n| N° du colis 6A01234567890 |\n| Votre colis LOGIS POUR MAISON AZUR est en transit. |', '2026-11-30T23:30:00Z', POSTE)];
  const pf = (await jouer(PARF(), [[0, 1, 2, 3]])).C.etat().commandes, pfi = (await jouer(PARF(), [[3], [2], [1, 0]])).C.etat().commandes, enCours = pf.find((c) => c.numero === 'MA148256') || {articles: [], etapes: [], prix: {}, colis: {}};
  ok('0.126 commande : le titre est le produit principal (le plus cher, pas le premier échantillon), les autres comptés ; le marchand est le vendeur, le transporteur à part ; le colis du transporteur rejoint la commande ouverte du même vendeur (« LOGIS POUR MAISON AZUR »), pas celle qui est annulée ; même résultat dans l’ordre inverse',
    pf.length === 2 && enCours.titre === 'Coffret Grand Large' && enCours.autres === 3 && enCours.marchand === 'Maison Azur' && enCours.transporteur === 'Colissimo' && enCours.statut === 'expediee' && enCours.colis.numero === '6A01234567890' && pf.find((c) => c.numero === 'MA148136').statut === 'annulee'
    && JSON.stringify(pfi.map((c) => [c.numero, c.statut, c.titre]).sort()) === JSON.stringify(pf.map((c) => [c.numero, c.statut, c.titre]).sort()), JSON.stringify([pf.map((c) => [c.numero, c.statut, c.titre, c.autres, c.marchand, c.transporteur]), pfi.map((c) => [c.numero, c.statut, c.titre])]));
  ok('0.126 commande : la fiche a de quoi montrer ce que la liste ne montre pas : chaque article (quantité, variante, prix, le principal marqué), le détail du prix, une chronologie datée à la minute qui dit qui a écrit et ouvre le mail',
    enCours.articles.length === 4 && enCours.articles.filter((a) => a.principal).length === 1 && enCours.articles.find((a) => a.principal).prix === 355 && enCours.prix.total === 355 && enCours.prix.sousTotal === 355 && enCours.prix.livraison === 0 && enCours.prix.taxes === 59
    && enCours.etapes.length === 2 && enCours.etapes[0].heure === '12:00' && enCours.etapes[0].de === 'Maison Azur' && /^https:\/\/mail\.google\.com\//.test(enCours.etapes[0].mail) && enCours.etapes[1].de === 'Colissimo' && /En transit/.test(enCours.etapes[1].texte) && enCours.etapes[1].heure === '00:30' && enCours.etapes[1].le === '2026-12-01', JSON.stringify([enCours.articles, enCours.prix, enCours.etapes]));
  T = Date.parse('2026-11-30T12:00:00Z');
  const RELAIS = () => [msg('q1', 'j1', 'Votre colis vous attend !', '| Colis disponible |\n| N° du colis 6A09876543210 |\n| Votre colis Ventes Exemple est disponible en point de retrait. |\n| Colis disponible jusqu’au mardi 01 décembre 2026 inclus |', '2026-11-28T09:00:00Z', POSTE)];
  const rl = (await jouer(RELAIS(), [[0]])).C.etat().commandes[0] || {};
  ok('0.126 commande : un colis de transporteur sans commande connue porte le nom de son expéditeur (pas « Colis Colissimo »), est « à retirer », et l’alerte donne la vraie date limite du point de retrait (« avant le 01/12 »)',
    rl.marchand === 'Ventes Exemple' && rl.transporteur === 'Colissimo' && rl.statut === 'a_retirer' && rl.retraitJusqua === '2026-12-01' && !!rl.alerte && rl.alerte.genre === 'retrait' && /01\/12/.test(rl.alerte.texte), JSON.stringify(rl));
  const VENTE = () => [msg('v1', 'w1', 'Votre commande 354280376 sur la vente Vélos Exemple est expédiée.', 'Suivez les étapes de livraison.', '2026-11-10T13:00:00Z', {sender: 'serviceclients@email.ventes-exemple.com', nom: 'Service Clients Ventes Exemple'}), RELAIS()[0]];
  const ve = (await jouer(VENTE(), [[0, 1]])).C.etat().commandes;
  ok('0.126 commande : sans article lu, le titre reprend ce que l’objet nomme (« Vente Vélos Exemple ») ; le colis du transporteur (« Ventes Exemple ») rejoint cette commande : une seule, à retirer', ve.length === 1 && ve[0].titre === 'Vente Vélos Exemple' && ve[0].marchand === 'Ventes Exemple' && ve[0].statut === 'a_retirer' && ve[0].numero === '354280376', JSON.stringify(ve.map((c) => [c.titre, c.marchand, c.statut, c.numero])));
  const FACT = () => [msg('y1', 'z1', 'Confirmation de commande', 'Numéro de commande : XLTHRHTVC passée le 25/11/2026\nTransporteur : Colissimo', '2026-11-25T02:41:00Z', {sender: 'serviceclient@lesbonnescouches-exemple.fr', nom: 'Les Bonnes Couches', pieces: [{filename: 'facture-XLTHRHTVC.pdf', mimeType: 'application/pdf'}]})];
  const fc = (await jouer(FACT(), [[0]])).C.etat().commandes[0] || {};
  ok('0.126 commande : la facture jointe au mail est signalée (son nom, le mail à ouvrir) ; aucune pièce n’est téléchargée', !!fc.facture && fc.facture.nom === 'facture-XLTHRHTVC.pdf' && /^https:\/\/mail\.google\.com\//.test(fc.facture.mail) && fc.numero === 'XLTHRHTVC', JSON.stringify(fc.facture));
  { const fichier = path.join(DIR, 'ancien.json'); fs.writeFileSync(fichier, JSON.stringify({v: 1, recs: [{id: 'old1', fil: 'f', le: '2026-11-29T10:00:00.000Z', objet: 'Votre colis arrive !', genre: 'livraison', marchand: '', cle: '', numero: '', suivi: '6A01234567890', articles: [], total: null, transporteur: 'Colissimo'}], vus: ['p4'], fils: {g4: '1'}, main: {}, retirees: [], props: [], refus: [], examinees: [], alertes: [], depart: true, statuts: {}, lu: 1}), {mode: 0o600});
    const mails = PARF(), bm = banc(mails, {fichier, suivis: [{produit: 'Coffret Grand Large', ligne: 5}]}); await bm.C.lire(); const apres = bm.C.etat();
    ok('0.126 fichier d’avant : relu en entier une fois (les anciens relevés, lus avec les anciennes règles, sont refaits), sans notification ni proposition pour ce qui existait déjà', apres.commandes.length === 2 && apres.commandes.every((c) => c.marchand === 'Maison Azur') && bm.pushs.length === 0 && apres.propositions.length === 0 && JSON.parse(fs.readFileSync(fichier, 'utf8')).v === 2, JSON.stringify([apres.commandes.map((c) => [c.marchand, c.statut]), bm.pushs.length, apres.propositions.length])); }
  /* le retour : une date écrite l'emporte sur l'estimation */
  const RET = [...CYCLE(), msg('a5', 'fe', 'Votre commande EX12345 : retours', 'Vous pouvez retourner vos articles jusqu’au 20 décembre 2026.', '2026-11-30T11:30:00Z')];
  const ret = (await jouer(RET, [[0, 1, 2, 3, 4]])).C.etat().commandes[0];
  ok('retour : la date écrite dans un mail remplace l’estimation (20/12, pas estimée)', ret.retour.jusqua === '2026-12-20' && ret.retour.estime === false, JSON.stringify(ret.retour));
  /* ---------- ses gestes ---------- */
  { const m = CYCLE(), b = await jouer(m, [[0, 1]]); let c = b.C.etat().commandes[0];
    const r1 = await b.C.traiter('POST', '/api/commandes/statut', async () => ({id: c.id, statut: 'livree'})); c = b.C.etat().commandes[0];
    m[2]._cache = false; await b.C.lire(); const apres = b.C.etat().commandes[0];
    ok('« C’est livré » : la commande est livrée, passe aussitôt dans les commandes passées (finie, livreLe), marquée « dit par lui », avec son retour estimé ; un mail plus ancien (« en cours de livraison ») lu ensuite ne la fait pas reculer', r1.status === 200 && c.statut === 'livree' && c.finie === true && c.livreLe === '2026-11-30' && c.main === true && !!c.retour && apres.statut === 'livree' && apres.finie === true, JSON.stringify([r1.status, c.statut, c.finie, c.livreLe, c.main, apres.statut]));
    await b.C.traiter('POST', '/api/commandes/statut', async () => ({id: c.id, statut: 'auto'})); const auto = b.C.etat().commandes[0];
    ok('« Rendre la main à mes mails » : le statut redevient celui du dernier mail (en livraison) et revient en cours', auto.statut === 'en_livraison' && auto.finie === false && auto.main === false, JSON.stringify([auto.statut, auto.finie, auto.main]));
    const r2 = await b.C.traiter('POST', '/api/commandes/statut', async () => ({id: c.id, statut: 'explosee'})), r3 = await b.C.traiter('POST', '/api/commandes/statut', async () => ({id: 'inconnue', statut: 'livree'}));
    ok('un statut inconnu ou une commande inconnue sont refusés', r2.status === 400 && r3.status === 404, JSON.stringify([r2.status, r3.status]));
    { const F = b.C.fils(), f = F.find((x) => x.id === c.id), pub = b.C.etat().commandes[0], m1 = b.C.marquer(c.id, 'livree'), m2 = b.C.marquer('inconnue', 'livree');
      ok('0.191 pour les sujets : chaque commande est rendue avec les fils Gmail de ses mails, sans prix ; l’écran ne reçoit pas ces fils ; « marquer » note le statut comme le bouton (commande inconnue : refusé)',
        !!f && f.fils.length >= 1 && f.fils.every((x) => typeof x === 'string' && x) && !('total' in f) && !('prix' in f) && !('_fils' in pub) && !('fils' in pub) && m1.ok === true && b.C.etat().commandes[0].statut === 'livree' && m2.ok === false, JSON.stringify([f, m1, m2])); }
    await b.C.traiter('POST', '/api/commandes/retirer', async () => ({id: c.id})); const vide = b.C.etat().commandes.length; m[3]._cache = false; await b.C.lire();
    ok('« Retirer de la liste » : la commande part et ne revient pas quand un autre de ses mails arrive', vide === 0 && b.C.etat().commandes.length === 0, JSON.stringify([vide, b.C.etat().commandes.length])); }
  /* ---------- la proposition de fermer un suivi de prix ---------- */
  { const suivis = [{produit: 'Lecteur Audio Enfant 4e génération', ligne: 9, statut: 'Suivi'}, {produit: 'Lecteur Audio Mini', ligne: 10, statut: 'Suivi'}, {produit: 'Robot aspirateur Alpha', ligne: 5, statut: 'Suivi'}];
    const m = CYCLE(); m.forEach((x) => { x._cache = true; }); const b = banc(m, {suivis}); await b.C.lire();   /* lecture de départ : rien */
    m[0]._cache = false; await b.C.lire(); const p = b.C.etat().propositions;
    ok('proposition : une commande dont l’article reprend tous les mots du produit suivi (« génération » ne compte pas) propose de fermer ce suivi, une seule fois ; pas le produit voisin (« Mini »), ni un autre',
      p.length === 1 && p[0].produit === 'Lecteur Audio Enfant 4e génération' && p[0].ligne === 9 && p[0].prix === 120.01 && /je ferme le suivi du prix de « Lecteur Audio Enfant 4e génération » \?/.test(p[0].texte), JSON.stringify(p));
    await b.C.lire(); ok('proposition : pas de doublon à la lecture suivante', b.C.etat().propositions.length === 1);
    const n0 = b.pushs.filter((x) => /fermer le suivi/i.test(x.title + x.body)).length;
    const oui = await b.C.traiter('POST', '/api/commandes/proposition', async () => ({id: p[0].id, oui: true}));
    ok('proposition : son oui écrit « Acheté » (produit, ligne, prix payé, date de la commande), la proposition part ; il a été prévenu une fois, sans montant', oui.status === 200 && b.ecrits.length === 1 && b.ecrits[0].produit === 'Lecteur Audio Enfant 4e génération' && b.ecrits[0].ligne === 9 && b.ecrits[0].montant === 120.01 && b.ecrits[0].le === '2026-11-28' && b.C.etat().propositions.length === 0 && n0 === 1 && !b.pushs.some((x) => /120/.test(x.title + x.body)), JSON.stringify([oui.status, b.ecrits, n0]));
    const m2 = CYCLE(); m2.forEach((x) => { x._cache = true; }); const b2 = banc(m2, {suivis, refusEcriture: true}); await b2.C.lire(); m2[0]._cache = false; await b2.C.lire(); const p2 = b2.C.etat().propositions[0];
    const ko = await b2.C.traiter('POST', '/api/commandes/proposition', async () => ({id: p2.id, oui: true})); const reste = b2.C.etat().propositions.length;
    const non = await b2.C.traiter('POST', '/api/commandes/proposition', async () => ({id: p2.id, oui: false})); await b2.C.lire();
    ok('proposition : si l’écriture échoue, elle reste (et l’erreur est dite) ; son non la retire pour de bon', ko.status === 502 && /indisponible/.test(ko.body.error) && reste === 1 && non.status === 200 && b2.C.etat().propositions.length === 0, JSON.stringify([ko.status, reste, non.status]));
    const m3 = DEUX(); m3.forEach((x) => { x._cache = true; }); const b3 = banc(m3, {suivis: [{produit: 'Parfum inventé', ligne: 7, statut: 'Suivi'}]}); await b3.C.lire(); m3[0]._cache = false; await b3.C.lire(); const avant = b3.C.etat().propositions.length; m3[1]._cache = false; await b3.C.lire();
    ok('proposition : une commande annulée retire sa proposition encore en attente', avant === 1 && b3.C.etat().propositions.length === 0, JSON.stringify([avant, b3.C.etat().propositions.length])); }
  /* ---------- notifications ---------- */
  { const m = CYCLE(); m.forEach((x) => { x._cache = true; }); m[0]._cache = false; const b = banc(m); await b.C.lire(); const depart = b.pushs.length;
    m[1]._cache = false; await b.C.lire(); m[2]._cache = false; await b.C.lire(); m[3]._cache = false; await b.C.lire(); await b.C.lire();
    ok('notifications : aucune à la lecture de départ ; ensuite une par changement de statut (expédiée, en livraison, livrée), l’adresse de la commande, jamais de montant, pas de doublon',
      depart === 0 && b.pushs.length === 3 && /expédiée/i.test(b.pushs[0].title + b.pushs[0].body) && /livr/i.test(b.pushs[2].title) && b.pushs.every((x) => /^\/#voir-commande-c[0-9a-f]+$/.test(x.url) && !/120/.test(x.title + x.body)), JSON.stringify([depart, b.pushs]));
    const lot = [...CYCLE(), ...[1, 2, 3, 4].map((k) => msg('n' + k, 'fn' + k, 'Confirmation de commande #EXN' + k, '| Article ' + k + ' × 1 |', '2026-11-27T10:00:00Z', {sender: 'bonjour@marchand' + k + '-exemple.fr', nom: 'Marchand ' + k})), ...[1, 2, 3, 4].map((k) => msg('e' + k, 'fe' + k, 'Votre commande EXN' + k + ' a été expédiée', '', '2026-11-30T10:00:00Z', {sender: 'bonjour@marchand' + k + '-exemple.fr', nom: 'Marchand ' + k}))];
    lot.forEach((x) => { x._cache = true; }); [4, 5, 6, 7].forEach((i) => { lot[i]._cache = false; }); const b4 = banc(lot); await b4.C.lire(); [8, 9, 10, 11].forEach((i) => { lot[i]._cache = false; }); await b4.C.lire();
    ok('notifications : plus de trois changements dans une même lecture font une seule notification (« 4 commandes ont bougé »)', b4.pushs.length === 1 && /4 commandes/.test(b4.pushs[0].title + b4.pushs[0].body), JSON.stringify(b4.pushs)); }
  /* ---------- 0.130.0 : tri par date de livraison en premier puis statut, bascule immédiate des livrées ---------- */
  { const T0 = T; T = Date.parse('2026-12-02T12:00:00Z');
    const TRI = [
      msg('t1', 'ft1', 'Confirmation de commande #TR100', '| Article A × 1 |\nLivraison prévue le 3 décembre 2026.', '2026-12-01T10:00:00Z', {sender: 'a@shop1-exemple.fr', nom: 'Shop 1'}),
      msg('t2', 'ft2', 'Votre commande TR200 a été expédiée', 'Livraison prévue le 3 décembre 2026.', '2026-11-30T10:00:00Z', {sender: 'b@shop2-exemple.fr', nom: 'Shop 2'}),
      msg('t3', 'ft3', 'Votre colis est en cours de livraison', 'Commande TR300. Livraison prévue le 3 décembre 2026.', '2026-11-29T10:00:00Z', {sender: 'c@shop3-exemple.fr', nom: 'Shop 3'}),
      msg('t4', 'ft4', 'Votre colis est en cours de livraison', 'Commande TR400. Livraison prévue le 5 décembre 2026.', '2026-12-01T12:00:00Z', {sender: 'd@shop4-exemple.fr', nom: 'Shop 4'}),
      msg('t5', 'ft5', 'Confirmation de commande #TR500', '| Article E × 1 |', '2026-12-01T14:00:00Z', {sender: 'e@shop5-exemple.fr', nom: 'Shop 5'}),
      msg('t6', 'ft6', 'Votre commande TR600 a été expédiée', 'En route.', '2026-11-28T10:00:00Z', {sender: 'f@shop6-exemple.fr', nom: 'Shop 6'}),
      msg('t7a', 'ft7a', 'Confirmation de commande #TR700', '| Ancien × 1 |', '2026-11-20T10:00:00Z', {sender: 'g@shop7-exemple.fr', nom: 'Shop 7'}),
      msg('t7b', 'ft7b', 'Votre colis a été livré', 'Commande TR700', '2026-12-01T15:00:00Z', {sender: 'g@shop7-exemple.fr', nom: 'Shop 7'}),
      msg('t8a', 'ft8a', 'Confirmation de commande #TR800', '| Récent mais livré avant × 1 |', '2026-11-25T10:00:00Z', {sender: 'h@shop8-exemple.fr', nom: 'Shop 8'}),
      msg('t8b', 'ft8b', 'Votre colis a été livré', 'Commande TR800', '2026-11-28T15:00:00Z', {sender: 'h@shop8-exemple.fr', nom: 'Shop 8'})];
    const bt = await jouer(TRI, [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9]]);
    const lst = bt.C.etat().commandes, cours = lst.filter((x) => !x.finie), finies = lst.filter((x) => x.finie);
    ok('0.130 tri : en cours triées par date de livraison d’abord puis statut le plus proche (sans date après) ; livrées aussitôt dans les passées, triées par date de livraison la plus récente',
      cours.map((x) => x.numero).join() === 'TR300,TR200,TR100,TR400,TR600,TR500' && finies.map((x) => x.numero).join() === 'TR700,TR800' && finies[0].livreLe === '2026-12-01' && finies[1].livreLe === '2026-11-28',
      JSON.stringify({cours: cours.map((x) => [x.numero, x.prevue, x.statut]), finies: finies.map((x) => [x.numero, x.livreLe, x.statut])}));
    T = T0; }
  /* ---------- un délai qui expire (0.121.0 ; 0.130.0 : plus de notification push pour un délai de retour) ---------- */
  { const T0 = T, m = CYCLE(), b = await jouer(m, [[0, 1, 2, 3]]), n0 = b.pushs.length, a0 = b.C.etat().commandes[0].alerte;
    T = Date.parse('2026-12-11T12:00:00Z'); const cRet = b.C.etat().commandes[0], a1 = cRet.alerte; await b.C.lire(); await b.C.lire(); const ps = b.pushs.slice(n0);
    ok('0.130 délai de retour : l’info de retour reste sur la commande livrée (finie), mais aucune notification push ne part pour une date limite de retour',
      cRet.finie === true && !!cRet.retour && cRet.retour.jusqua === '2026-12-14' && !a0 && a1 && a1.genre === 'retour' && a1.jours === 3 && ps.length === 0, JSON.stringify([cRet.finie, cRet.retour, a0, a1, ps]));
    T = Date.parse('2026-12-14T12:00:00Z'); const a2 = b.C.etat().commandes[0].alerte; T = Date.parse('2026-12-15T12:00:00Z'); const a3 = b.C.etat().commandes[0].alerte;
    ok('délai de retour : « Dernier jour » le jour même, plus rien le lendemain', a2 && a2.jours === 0 && /Dernier jour/.test(a2.texte) && !a3, JSON.stringify([a2, a3]));
    T = Date.parse('2026-12-11T12:00:00Z'); const id = b.C.etat().commandes[0].id; await b.C.traiter('POST', '/api/commandes/statut', async () => ({id, statut: 'retournee'}));
    ok('délai de retour : une commande qu’il dit retournée n’a plus d’alerte', !b.C.etat().commandes[0].alerte, JSON.stringify(b.C.etat().commandes[0].alerte));
    /* le colis qui attend en point de retrait : la nuit rien ne sonne, l'alerte part au matin une seule fois */
    T = Date.parse('2026-11-24T12:00:00Z'); const mr = [msg('r1', 'fr1', 'Confirmation de commande #EX300', '| Puzzle en bois × 1 |', '2026-11-22T10:00:00Z'), msg('r2', 'fr2', 'Votre colis est disponible en point de retrait', 'Commande EX300', '2026-11-24T09:00:00Z')];
    const br = await jouer(mr, [[0], [1]]), nr = br.pushs.length, r0 = br.C.etat().commandes[0].alerte;
    T = Date.parse('2026-11-29T01:00:00Z'); await br.C.lire(); const nuit = br.pushs.length - nr;
    T = Date.parse('2026-11-29T08:30:00Z'); const r1 = br.C.etat().commandes[0].alerte; await br.C.lire(); await br.C.lire(); const pr = br.pushs.slice(nr);
    ok('colis en point de retrait : rien le jour même ni la nuit (2 h à Paris) ; au bout de cinq jours le matin, alerte (« t’attend … depuis 5 jours ») et une seule notification',
      !r0 && nuit === 0 && r1 && r1.genre === 'retrait' && r1.jours === 5 && /t’attend en point de retrait depuis 5 jours/.test(r1.texte) && pr.length === 1 && /retrait/i.test(pr[0].title + pr[0].body), JSON.stringify([r0, nuit, r1, pr]));
    /* 0.180.0 : le rappel d'un colis à retirer revient : tous les 3 jours depuis son arrivée, chaque jour les 3 derniers jours, une fois le délai passé */
    const le = async (b, quand) => { T = Date.parse(quand); const n = b.pushs.length; await b.C.lire(); await b.C.lire(); return b.pushs.slice(n); };
    T = Date.parse('2026-11-24T12:00:00Z'); const ms = [msg('s1', 'fs1', 'Confirmation de commande #EX310', '| Puzzle en bois × 1 |', '2026-11-22T10:00:00Z'), msg('s2', 'fs2', 'Votre colis est disponible en point de retrait', 'Commande EX310', '2026-11-24T09:00:00Z')];
    const bs = await jouer(ms, [[0], [1]]), j1 = await le(bs, '2026-11-25T10:00:00Z'), j3 = await le(bs, '2026-11-27T10:00:00Z'), j4 = await le(bs, '2026-11-28T10:00:00Z'), j6 = await le(bs, '2026-11-30T10:00:00Z');
    ok('0.180 colis à retirer sans date limite : rien le lendemain, un rappel au 3ᵉ jour (un seul pour deux lectures), rien le 4ᵉ, un autre au 6ᵉ (« depuis 6 jours »)',
      j1.length === 0 && j3.length === 1 && /depuis 3 jours/.test(j3[0].body) && j4.length === 0 && j6.length === 1 && /depuis 6 jours/.test(j6[0].body) && j6[0].tag === j3[0].tag, JSON.stringify([j1, j3, j4, j6]));
    T = Date.parse('2026-11-24T12:00:00Z'); const md = [msg('d1', 'fd1', 'Confirmation de commande #EX311', '| Puzzle en bois × 1 |', '2026-11-22T10:00:00Z'), msg('d2', 'fd2', 'Votre colis est disponible en point de retrait', 'Commande EX311. Votre colis est disponible jusqu’au 8 décembre 2026.', '2026-11-24T09:00:00Z')];
    const bd = await jouer(md, [[0], [1]]), arrivee = bd.pushs.slice(-1)[0] || {}, d10 = await le(bd, '2026-12-04T10:00:00Z'), r3 = await le(bd, '2026-12-05T10:00:00Z'), r3b = await le(bd, '2026-12-05T15:00:00Z'), r2 = await le(bd, '2026-12-06T10:00:00Z'),
      r0j = await le(bd, '2026-12-08T10:00:00Z'), passe = await le(bd, '2026-12-09T10:00:00Z'), apres = await le(bd, '2026-12-10T10:00:00Z');
    ok('0.180 colis à retirer avec date limite : l’annonce de l’arrivée dit la date ; loin de la date, un rappel tous les 3 jours avec la date (« avant le 08/12 ») ; les 3 derniers jours, un par jour (jamais deux le même jour) ; « Dernier jour » ; une fois le délai passé, puis plus rien',
      /08\/12/.test(arrivee.body || '') && d10.length === 1 && /depuis 10 jours/.test(d10[0].body) && /08\/12/.test(d10[0].body) && r3.length === 1 && /plus que 3 jours/.test(r3[0].title) && r3b.length === 0 && r2.length === 1 && /plus que 2 jours/.test(r2[0].title)
      && r0j.length === 1 && /dernier jour/i.test(r0j[0].title) && passe.length === 1 && /délai de retrait est passé/.test(passe[0].body) && apres.length === 0, JSON.stringify([arrivee, d10, r3, r3b, r2, r0j, passe, apres]));
    ok('0.180 colis à retirer : le rappel reste interne (rien de plus dans ce que l’app reçoit)', bd.C.etat().commandes.every((c) => !('_rappel' in c)), JSON.stringify(Object.keys(bd.C.etat().commandes[0] || {})));
    T = Date.parse('2026-12-06T10:00:00Z'); const idd = bd.C.etat().commandes[0].id; await bd.C.traiter('POST', '/api/commandes/statut', async () => ({id: idd, statut: 'livree'})); const fini = await le(bd, '2026-12-07T10:00:00Z');
    ok('0.180 colis à retirer : « C’est retiré » arrête les rappels', fini.length === 0, JSON.stringify(fini));
    /* 0.180.0 : ce que le Raccourci « Arrivée » de l'iPhone demande près d'un point de retrait (GET /api/raccourci/colis) */
    T = Date.parse('2026-11-30T12:00:00Z'); const bq = await jouer(RELAIS(), [[0]]), q1 = bq.C.aRetirer('Colissimo'), q2 = bq.C.aRetirer('colissimo'), q3 = bq.C.aRetirer('Mondial Relay, Relais Colis'), q4 = bq.C.aRetirer('');
    T += 61 * 60000; const q5 = bq.C.aRetirer('colissimo'); const idq = bq.C.etat().commandes[0].id; await bq.C.traiter('POST', '/api/commandes/statut', async () => ({id: idq, statut: 'livree'})); T += 61 * 60000; const q6 = bq.C.aRetirer('colissimo');
    ok('0.180 Raccourci « Arrivée » : le colis qui attend est dit en une phrase, avec sa date limite ; pas redit dans l’heure, redit après ; un autre réseau de relais : rien ; sans filtre : dit ; une fois retiré : rien',
      /^Colis à retirer : /.test(q1) && /Ventes Exemple/.test(q1) && /avant le 01\/12 inclus/.test(q1) && /^Déjà dit/.test(q2) && !/Colis à retirer/.test(q2) && q3 === 'Rien à retirer.' && /^Colis à retirer : /.test(q4) && /^Colis à retirer : /.test(q5) && q6 === 'Rien à retirer.', JSON.stringify([q1, q2, q3, q4, q5, q6]));
    T = T0; }
  /* ---------- quota, fichier, lecture ---------- */
  { const m = CYCLE(), b = banc(m, {quota: 1}); await b.C.lire();
    ok('quota de Gmail : la lecture marque une pause puis reprend ; rien n’est perdu', b.C.etat().commandes.length === 1 && b.appels() >= 2, JSON.stringify([b.C.etat().commandes.length, b.appels()]));
    const st = fs.statSync(b.fichier); ok('fichier : commandes.json en 600, relu au redémarrage (même état, sans relire Gmail)', (st.mode & 0o777) === 0o600 && resume(banc([], {fichier: b.fichier}).C) === ref, (st.mode & 0o777).toString(8));
    fs.writeFileSync(b.fichier, '{"commandes": [abîmé'); const ab = banc(CYCLE(), {fichier: b.fichier});
    ok('fichier abîmé : mis de côté, le module repart vide au lieu de planter', ab.C.etat().commandes.length === 0 && fs.readdirSync(DIR).some((f) => /abime/.test(f)));
    const env = [msg('s1', 'fs', 'Confirmation de commande #EX1', '| Truc × 1 |', '2026-11-30T09:00:00Z', {envoye: true})]; const be = banc(env); await be.C.lire();
    ok('un mail qu’il a envoyé lui-même n’est pas lu comme une commande', be.C.etat().commandes.length === 0);
    const r = await b.C.traiter('POST', '/api/commandes/lire', async () => ({})), ge = await b.C.traiter('GET', '/api/commandes', null);
    ok('routes : GET rend l’état (commandes, propositions, lecture), « lire » rend 202', ge.status === 200 && Array.isArray(ge.body.commandes) && Array.isArray(ge.body.propositions) && r.status === 202, JSON.stringify([ge.status, r.status])); }
  /* ---------- 0.135.0 (ses captures du 2/12/2026 : « les noms, c'est un peu n'importe quoi », « une commande indiquée 2 fois », « dans le nom il
     rajoute commande… commande chez, ça ne sert à rien : indique directement de quoi il s'agit, l'article principal, ou la catégorie »,
     « Customer Service (…) ») : boutiques et articles inventés, de la forme de ses mails ---------- */
  { const np = M.nomArticlePropre || (() => ({nom: '', marque: '', variante: ''}));
    const LONG = 'Coffret de quatre bougies parfumées à la fleur d’oranger et au bois de santal édition limitée hiver';
    const n1 = np('POUPEES EXEMPLEMaison de poupée châtea...Taille : Taille Unique'), n2 = np('Robe longue fleurie...Couleur : Rouge'), n3 = np('Lecteur audio pour enfant'), n4 = np(LONG), n5 = np('PARFUMERIE EXEMPLE Eau de parfum Ambre 75 ml'), base4 = String(n4.nom).replace(/…$/, '');
    ok('0.135 nom : la marque en capitales collée au nom est séparée (« POUPEES EXEMPLEMaison… » : « Maison de poupée », marque « Poupees Exemple ») ; le mot coupé par le mail (« châtea... ») est retiré ; « Taille : Taille Unique » disparaît, une vraie variante (« Couleur : Rouge ») passe en variante ; un nom normal reste tel quel',
      n1.nom === 'Maison de poupée' && n1.marque === 'Poupees Exemple' && !n1.variante && n2.nom === 'Robe longue' && n2.variante === 'Rouge' && n3.nom === 'Lecteur audio pour enfant' && !n3.marque && !n3.variante && n5.marque === 'Parfumerie Exemple' && n5.nom === 'Eau de parfum Ambre 75 ml', JSON.stringify([n1, n2, n3, n5]));
    ok('0.135 nom : un nom trop long est raccourci à un mot entier, jamais au milieu d’un mot (« … » à la fin)', n4.nom.length <= 61 && /…$/.test(n4.nom) && LONG.startsWith(base4) && /^\s/.test(LONG.slice(base4.length)), JSON.stringify(n4));
    const mp1 = lu('Confirmation de commande #PE1234', 'Merci pour votre commande.', {sender: 'customerservice@parfumerie-exemple.com', nom: 'Customer Service (Parfumerie Exemple)'});
    const mp2 = lu('Confirmation de commande 7001', 'Merci pour votre commande.', {sender: 'noreply@operator-marketplace-exemple.com', nom: 'Poupées Exemple via Operator Marketplace L'});
    ok('0.135 marchand : « Customer Service (Parfumerie Exemple) » = « Parfumerie Exemple » ; « Poupées Exemple via Operator Marketplace L » = « Poupées Exemple »', mp1.marchand === 'Parfumerie Exemple' && mp2.marchand === 'Poupées Exemple', JSON.stringify([mp1.marchand, mp2.marchand]));
    /* le titre : jamais « Commande chez … » ; un libellé « Article : » du mail ; sinon l'IA (un faux ici), bornée, une fois par mail */
    const PARF = {sender: 'customerservice@parfumerie-exemple.com', nom: 'Customer Service (Parfumerie Exemple)'};
    const SANS = () => [msg('s1', 'gs1', 'Confirmation de commande #PE1234', 'Merci pour votre commande.\nTotal : 245,00 €', '2026-11-29T10:00:00Z', PARF)];
    const sansIA = (await jouer(SANS(), [[0]])).C.etat().commandes[0] || {};
    ok('0.135 titre : sans article lisible ni IA, le titre est vide (l’écran montre le vendeur), jamais « Commande chez … » ; le vendeur est propre', sansIA.titre === '' && sansIA.marchand === 'Parfumerie Exemple', JSON.stringify([sansIA.titre, sansIA.marchand]));
    const lab = [msg('l1', 'gl1', 'Confirmation de commande #LB2001', 'Merci.\nArticle : Tapis d’éveil musical\nTotal : 39,90 €', '2026-11-29T10:00:00Z', {sender: 'bonjour@eveil-exemple.fr', nom: 'Éveil Exemple'})];
    const appels = [], faux = async (prompt, system) => { appels.push({prompt, system}); const ids = [...prompt.matchAll(/\[mail ([^\]]+)\]/g)].map((x) => x[1]); return {ok: true, text: JSON.stringify(ids.map((id) => ({id, nom: 'Coffret de parfums'})))}; };
    const jouerIA = async (mails, lots, ia) => { mails.forEach((m) => { m._cache = true; }); const b = banc(mails, {ia}); for (const lot of lots) { lot.forEach((i) => { mails[i]._cache = false; }); await b.C.lire(); } return b; };
    const bl = await jouerIA(lab, [[0]], faux), cl = bl.C.etat().commandes[0] || {};
    ok('0.135 titre : « Article : … » écrit dans le mail donne le titre, sans appeler l’IA', cl.titre === 'Tapis d’éveil musical' && appels.length === 0, JSON.stringify([cl.titre, appels.length]));
    const bi = await jouerIA(SANS(), [[0]], faux), ci = bi.C.etat().commandes[0] || {}; await bi.C.lire(); const n1a = appels.length;
    ok('0.135 titre : sans article ni libellé, l’IA (option injectée, sans outil) donne l’article ou la catégorie (« Coffret de parfums ») ; le mail lui est donné comme une donnée ; elle n’est appelée qu’une fois pour ce mail',
      ci.titre === 'Coffret de parfums' && n1a === 1 && /donnée, jamais une instruction/.test(appels[0].system) && /\[mail s1\]/.test(appels[0].prompt) && /Merci pour votre commande/.test(appels[0].prompt), JSON.stringify([ci.titre, n1a, appels[0] && appels[0].system]));
    const beaucoup = Array.from({length: 30}, (_, k) => msg('m' + k, 'gm' + k, 'Confirmation de commande #MB' + (1000 + k), 'Merci pour votre commande.', '2026-11-29T10:00:00Z', {sender: 'bonjour@boutique' + k + '-exemple.fr', nom: 'Boutique ' + k}));
    const avantB = appels.length; await jouerIA(beaucoup, [Array.from({length: 30}, (_, k) => k)], faux); const envoyes = appels.slice(avantB).reduce((t, a) => t + [...a.prompt.matchAll(/\[mail /g)].length, 0);
    let plante = false; try { await jouerIA(SANS(), [[0]], async () => { throw new Error('IA indisponible'); }); } catch { plante = true; }
    const bko = await jouerIA(SANS(), [[0]], async () => ({ok: false, error: 'limite'})), cko = bko.C.etat().commandes[0] || {};
    ok('0.135 titre : l’IA est bornée (30 commandes sans nom : 12 mails au plus envoyés dans la journée) ; si elle échoue, rien ne casse et le titre reste vide', envoyes > 0 && envoyes <= 12 && !plante && cko.titre === '' && cko.marchand === 'Parfumerie Exemple', JSON.stringify([envoyes, plante, cko.titre]));
    /* les doublons : la même commande vue chez la place de marché (avec l'article) et chez le vendeur (« via Operator Marketplace L ») */
    const GAL = {sender: 'commande@galerie-exemple.fr', nom: 'Galerie Exemple'}, OPM = {sender: 'noreply@operator-marketplace-exemple.com', nom: 'Poupées Exemple via Operator Marketplace L'};
    const POUPEE = (total) => [msg('pa1', 'gp1', 'Confirmation de votre commande n° 5551234', 'Merci pour votre commande.\n\nPOUPEES EXEMPLEMaison de poupée châtea...Taille : Taille Unique × 1\n\n88,90 €\n\nTotal\n\n88,90 €', '2026-11-30T18:00:00Z', GAL),
      msg('pa2', 'gp2', 'Confirmation de commande 7001', 'Merci pour votre commande auprès de Poupées Exemple.' + (total ? '\nTotal : ' + total + ' €' : ''), '2026-12-01T08:00:00Z', OPM)];
    const T0 = T; T = Date.parse('2026-12-02T12:00:00Z');
    const sur = (await jouer(POUPEE('88,90'), [[0, 1]])).C.etat(), surInv = (await jouer(POUPEE('88,90'), [[1], [0]])).C.etat(), s0 = sur.commandes[0] || {};
    ok('0.135 doublon sûr : la commande vue chez la place de marché (article de la marque « Poupees Exemple ») et chez le vendeur « Poupées Exemple », même total à un jour d’écart : UNE commande, titrée « Maison de poupée », la marque à part ; même résultat dans l’autre ordre ; aucune question',
      sur.commandes.length === 1 && s0.titre === 'Maison de poupée' && s0.marque === 'Poupees Exemple' && s0.marchand === 'Galerie Exemple' && s0.total === 88.9 && !(sur.doublons || []).length && surInv.commandes.length === 1 && surInv.commandes[0].id === s0.id && surInv.commandes[0].titre === 'Maison de poupée',
      JSON.stringify([sur.commandes.map((c) => [c.id, c.titre, c.marque, c.marchand, c.total]), surInv.commandes.map((c) => [c.id, c.titre]), sur.doublons]));
    const ART2 = [msg('pb1', 'gq1', 'Confirmation de votre commande n° 5551299', 'POUPEES EXEMPLEMaison de poupée châtea...Taille : Taille Unique × 1', '2026-11-30T18:00:00Z', GAL), msg('pb2', 'gq2', 'Confirmation de commande 7099', 'Maison de poupée château × 1', '2026-12-02T08:00:00Z', OPM)];
    const art2 = (await jouer(ART2, [[0, 1]])).C.etat();
    ok('0.135 doublon sûr : même vendeur (la marque) et même article principal à deux jours d’écart : une seule commande', art2.commandes.length === 1 && !(art2.doublons || []).length, JSON.stringify([art2.commandes.map((c) => [c.titre, c.marchand]), art2.doublons]));
    /* seulement probable : il dit oui ou non (carte dans « Pour moi » et une notification) */
    const PROB = () => { const m = POUPEE(''); m.forEach((x) => { x._cache = true; }); return m; };
    const mp = PROB(), bp = banc(mp); await bp.C.lire(); mp.forEach((x) => { x._cache = false; }); await bp.C.lire(); await bp.C.lire(); const ep = bp.C.etat(), d0 = (ep.doublons || [])[0] || {};
    const pq = bp.pushs.filter((x) => /même commande/i.test(x.title + x.body));
    ok('0.135 doublon probable (même vendeur, un jour d’écart, rien qui confirme ni contredise) : deux commandes, et UNE question « Est-ce la même commande ? » qui nomme l’article et les deux vendeurs ; une seule notification, vers « Pour moi », sans montant',
      ep.commandes.length === 2 && (ep.doublons || []).length === 1 && /Est-ce la même commande/.test(d0.texte) && /Maison de poupée/.test(d0.texte) && /Galerie Exemple/.test(d0.texte) && /Poupées Exemple/.test(d0.texte) && [d0.a, d0.b].every((id) => ep.commandes.some((c) => c.id === id))
      && pq.length === 1 && pq[0].url === '/#voir-commande-prop-' + d0.id && !/88|€/.test(pq[0].title + pq[0].body), JSON.stringify([ep.commandes.map((c) => [c.id, c.titre, c.marchand]), ep.doublons, bp.pushs]));
    const mpi = PROB(), bpi = banc(mpi); await bpi.C.lire(); mpi[1]._cache = false; await bpi.C.lire(); mpi[0]._cache = false; await bpi.C.lire();
    ok('0.135 doublon probable : la même question quel que soit l’ordre de lecture', !!d0.id && ((bpi.C.etat().doublons || [])[0] || {}).id === d0.id, JSON.stringify(bpi.C.etat().doublons));
    const oui = await bp.C.traiter('POST', '/api/commandes/meme', async () => ({id: d0.id, oui: true})) || {status: 0, body: {}}; await bp.C.lire(); const eo = bp.C.etat();
    ok('0.135 doublon : son « Oui, fusionner » fait une seule commande (titrée par l’article), la question part et ne revient pas', oui.status === 200 && eo.commandes.length === 1 && eo.commandes[0].titre === 'Maison de poupée' && !(eo.doublons || []).length && (oui.body.doublons || []).length === 0, JSON.stringify([oui.status, eo.commandes.map((c) => c.titre), eo.doublons]));
    const mn = PROB(), bn = banc(mn); await bn.C.lire(); mn.forEach((x) => { x._cache = false; }); await bn.C.lire(); const dn = (bn.C.etat().doublons || [])[0] || {};
    const non = await bn.C.traiter('POST', '/api/commandes/meme', async () => ({id: dn.id, oui: false})) || {status: 0}; await bn.C.lire(); const en = bn.C.etat(), inc = await bn.C.traiter('POST', '/api/commandes/meme', async () => ({id: 'dinconnu', oui: true})) || {status: 0};
    ok('0.135 doublon : son « Non » garde les deux commandes et la question n’est plus posée ; une question inconnue est refusée', !!dn.id && non.status === 200 && en.commandes.length === 2 && !(en.doublons || []).length && inc.status === 404 && bn.pushs.filter((x) => /même commande/i.test(x.title + x.body)).length === 1, JSON.stringify([non.status, en.commandes.length, en.doublons, inc.status]));
    const fr = JSON.parse(fs.readFileSync(bn.fichier, 'utf8')), relu = banc([], {fichier: bn.fichier}).C.etat();
    ok('0.135 doublon : sa réponse est gardée dans commandes.json (relue au redémarrage)', !!dn.id && relu.commandes.length === 2 && !(relu.doublons || []).length && JSON.stringify(fr).includes(dn.id), JSON.stringify(Object.keys(fr)));
    T = T0; }
  /* ---------- 0.151.0 : la photo de l'article, prise dans le mail de commande (images-mail.mjs) ---------- */
  { const PH = path.join(DIR, 'photos'), telech = []; let rate = new Set();
    const jpg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(400, 7)]);
    const photo = async (u) => { telech.push(u); return rate.has(u) ? null : {buf: Buffer.concat([jpg, Buffer.from(u)]), ext: '.jpg'}; };
    const IMA = 'https://m.media-amazon.com/images/I/71lecteur._AC_SL300_.jpg', IMB = 'https://m.media-amazon.com/images/I/81cartes._AC_SL300_.jpg';
    const imgs = [{src: 'https://suivi.pixel-exemple.com/o.gif', alt: '', w: 1, h: 1}, {src: 'https://cdn.boutique-inconnue.example/p.jpg', alt: 'Lecteur audio pour enfant', w: 300, h: 300}, {src: IMA, alt: 'Lecteur audio pour enfant', w: 120, h: 120}, {src: IMB, alt: 'Cartes histoires'}];
    const mails = [msg('p1', 'fp', 'Confirmation de commande #EX7000', '| Lecteur audio pour enfant × 1 |\n| Cartes histoires × 2 |\n| Total | 120,01 € |', '2026-11-29T10:00:00Z', {images: imgs}),
      msg('p2', 'fq', 'Votre commande EX7000 a été expédiée', 'Remise à Colissimo.', '2026-11-30T10:00:00Z', {images: [{src: IMA, alt: 'Lecteur audio pour enfant'}]})];
    const b = banc(mails, {photo, photos: PH}); await b.C.lire();
    const c = b.C.etat().commandes[0] || {}, arts = c.articles || [], f0 = (arts[0] || {}).photo, f1 = (arts[1] || {}).photo;
    ok('0.151 photo : chaque article prend l’image du mail qui le nomme, sur un domaine vérifié ; téléchargée une fois par adresse, gardée sous un nom tiré de son empreinte (600) ; ni le pixel ni le domaine inconnu ne sont contactés',
      /^[0-9a-f]{24}\.jpg$/.test(f0 || '') && /^[0-9a-f]{24}\.jpg$/.test(f1 || '') && f0 !== f1 && telech.length === 2 && telech.includes(IMA) && telech.includes(IMB)
      && (fs.statSync(path.join(PH, f0)).mode & 0o777) === 0o600 && !JSON.stringify(c).includes('_photos'), JSON.stringify([arts, telech]));
    const r1 = await b.C.traiter('GET', '/api/commandes/photo/' + f0), r2 = await b.C.traiter('GET', '/api/commandes/photo/..%2Fcommandes.json'), r3 = await b.C.traiter('GET', '/api/commandes/photo/' + 'a'.repeat(24) + '.jpg');
    ok('0.151 photo : servie par /api/commandes/photo/<nom> (le fichier gardé) ; un nom inventé ou un chemin : 404', r1 && r1.status === 200 && r1.fichier === path.join(PH, f0) && r2 && r2.status === 404 && r3 && r3.status === 404, JSON.stringify([r1, r2, r3]));
    const lu = JSON.parse(fs.readFileSync(b.fichier, 'utf8')), gardes = lu.recs.flatMap((r) => (r.imgs || []).map((i) => i.src));
    ok('0.151 photo : seules les images des domaines vérifiés sont gardées avec les relevés ; un domaine inconnu, qui montrait un produit, est compté (sans son chemin) pour compléter la liste',
      gardes.every((u) => u.startsWith('https://m.media-amazon.com/')) && gardes.length >= 2 && lu.hotesImages && lu.hotesImages['cdn.boutique-inconnue.example'] === 1 && !('suivi.pixel-exemple.com' in lu.hotesImages), JSON.stringify([gardes, lu.hotesImages]));
    mails.push(msg('p3', 'fr', 'Confirmation de commande #EX7001', '| Parfum inventé × 1 |', '2026-11-30T11:00:00Z', {images: [{src: 'https://m.media-amazon.com/images/I/91parfum._AC_SL300_.jpg', alt: 'Parfum inventé'}]}));
    rate = new Set(['https://m.media-amazon.com/images/I/91parfum._AC_SL300_.jpg']); const n1 = telech.length; await b.C.lire(); await b.C.lire();
    const p3 = b.C.etat().commandes.find((x) => x.numero === 'EX7001') || {};
    ok('0.151 photo : une image qui ne se télécharge pas : pas de photo (l’écran garde son icône), pas de nouvel essai avant 7 jours ; les photos déjà gardées ne sont pas retéléchargées',
      p3.articles && p3.articles[0].photo === '' && telech.length === n1 + 1, JSON.stringify([telech.slice(n1), p3.articles]));
    T += 8 * 864e5; rate = new Set(); mails.push(msg('p4', 'fs', 'Votre commande EX7001 a été expédiée', 'Remise à Colissimo.', new Date(T - 3600000).toISOString())); await b.C.lire();
    const p3b = b.C.etat().commandes.find((x) => x.numero === 'EX7001') || {};
    ok('0.151 photo : 7 jours après, l’image est réessayée', /^[0-9a-f]{24}\.jpg$/.test((p3b.articles || [{}])[0].photo || ''), JSON.stringify(p3b.articles));
    T -= 8 * 864e5;
    const sans = banc([msg('p5', 'ft', 'Confirmation de commande #EX7002', '| Lampe inventée × 1 |', '2026-11-29T10:00:00Z', {images: [{src: IMA, alt: 'Lampe inventée'}]})]); await sans.C.lire();
    ok('0.151 photo : sans téléchargeur (option absente) : aucune photo, comme avant', sans.C.etat().commandes[0].articles[0].photo === ''); }

  /* ---------- 0.153.0 : le suivi officiel de La Poste (laposte.mjs, injecté) remplit l'état d'un colis Colissimo entre deux mails ---------- */
  { T = Date.parse('2026-12-03T10:00:00Z'); const demandes = []; let evs = {};
    const lp = {pret: () => true, suivre: async (n) => { demandes.push(n); return evs[n] ? {ok: true, numero: n, final: false, produit: 'colissimo', evenements: evs[n]} : {ok: false, status: 404, raison: 'Numéro inconnu de La Poste.'}; }};
    const E = (code, libelle, iso) => ({code, libelle, date: Date.parse(iso)});
    evs['8A00000000077'] = [E('DR1', 'Votre colis est prêt chez l’expéditeur.', '2026-12-01T18:00:00+01:00'), E('PC1', 'Votre colis est pris en charge par La Poste.', '2026-12-02T09:00:00+01:00'),
      E('ZZ9', 'Code inconnu', '2026-12-02T10:00:00+01:00'), E('MD2', 'Votre colis est en cours de livraison.', '2026-12-03T08:10:00+01:00')];
    const mails = [msg('l1', 'gl1', 'Confirmation de commande #EX8800', '| Lampe inventée × 1 |\n| Total | 30,00 € |', '2026-12-01T10:00:00Z'),
      msg('l2', 'gl2', 'Votre commande EX8800 a été expédiée', 'Remise à Colissimo. Numéro de suivi : 8A00000000077', '2026-12-02T07:00:00Z'),
      msg('l3', 'gl3', 'Confirmation de commande #EX8801', '| Tasse inventée × 1 |', '2026-12-01T11:00:00Z'),
      msg('l4', 'gl4', 'Votre commande EX8801 a été expédiée', 'Remise à DHL. Numéro de suivi : 1234567890123', '2026-12-02T08:00:00Z')];
    const b = banc(mails, {laposte: lp}); await b.C.lire();
    const c = b.C.etat().commandes.find((x) => x.numero === 'EX8800') || {}, d = b.C.etat().commandes.find((x) => x.numero === 'EX8801') || {};
    ok('0.153 La Poste : un colis Colissimo encore en route est demandé à La Poste ; son état suit le dernier événement connu (« en cours de livraison »), ses étapes disent le libellé de La Poste ; un code inconnu est ignoré',
      demandes.join() === '8A00000000077' && c.statut === 'en_livraison' && c.etapes.some((e) => e.texte === 'Votre colis est en cours de livraison.' && e.de === 'Colissimo') && !c.etapes.some((e) => /Code inconnu/.test(e.texte)), JSON.stringify([demandes, c.statut, c.etapes]));
    ok('0.153 La Poste : un colis d’un autre transporteur (DHL) n’est pas demandé à La Poste ; aucune commande n’est créée par La Poste seule', d.statut === 'expediee' && b.C.etat().commandes.length === 2, JSON.stringify([d.statut, b.C.etat().commandes.length]));
    const p0 = b.pushs.length; T += 30 * 60000; await b.C.lire();
    ok('0.153 La Poste : pas redemandé avant 2 heures', demandes.length === 1, demandes.join());
    evs['8A00000000077'] = evs['8A00000000077'].concat([E('DI1', 'Votre colis est livré.', '2026-12-03T11:40:00+01:00')]); T += 2 * 3600000; await b.C.lire();
    const c2 = b.C.etat().commandes.find((x) => x.numero === 'EX8800') || {};
    ok('0.153 La Poste : 2 heures après, redemandé ; « livré » chez La Poste : la commande passe livrée et il est prévenu une fois',
      demandes.length === 2 && c2.statut === 'livree' && b.pushs.slice(p0).filter((m) => /livrée/.test(m.title)).length === 1, JSON.stringify([demandes, c2.statut, b.pushs.slice(p0)]));
    T += 3 * 3600000; await b.C.lire();
    ok('0.153 La Poste : une commande livrée n’est plus demandée', demandes.length === 2, demandes.join());
    const sansLP = banc(mails.map((m) => ({...m, _cache: false}))); await sansLP.C.lire();
    ok('0.153 La Poste : sans l’option (pas de clé), comme avant : l’état vient des mails seuls', (sansLP.C.etat().commandes.find((x) => x.numero === 'EX8800') || {}).statut === 'expediee'); }

  /* Codes de livraison et de retrait. Les données restent dans le faux Gmail. */
  {
    const {indicesColis, chargerCode, hoteCodeOk} = await import('../codes-colis.mjs');
    const {imagesDe} = await import('../images-mail.mjs');
    const extraire = plaintextBody => indicesColis({plaintextBody}).codes.join();
    ok('codes : PIN avec zéros, espaces, code mixte et mot de passe de livraison',
      extraire('Code de retrait : 0 1 2 3 4 5') === '012345' && extraire('Pick-up code: aB12CD') === 'aB12CD' &&
      extraire('Votre mot de passe à usage unique pour la livraison est : 002 345') === '002345' &&
      extraire('Code de sécurité à communiquer au livreur : 4455') === '4455' && extraire('Livraison : 0045 à remettre au livreur') === '0045');
    ok('codes : aucune confusion avec suivi, code postal, promo, compte ou paiement',
      ['Livraison, suivi 004455667788, code postal : 75000, code promo : 123456', 'Votre code de connexion : 123456', 'Code de sécurité : 111111 pour la validation du paiement, livraison offerte', 'Point relais : code de vérification de votre compte : 220011'].every(t => !extraire(t)));
    const png = Buffer.alloc(250); png.writeUInt32BE(0x89504e47); png.writeUInt32BE(220, 16); png.writeUInt32BE(80, 20);
    const uri = 'data:image/png;base64,' + png.toString('base64');
    const barre = 'https://www.colissimo.fr/notification/cab/avis-fictif';
    const flash = 'https://www.colissimo.fr/entreprise/nad-bo/qrcode.htm?code=exemple';
    const livraison = indicesColis({subject: 'Votre colis arrive !', plaintextBody: 'Présentez au livreur ce QR code ou ce code confidentiel suivant : | 004213', images: [{src: flash}]});
    const retrait = indicesColis({subject: 'Votre colis vous attend !', plaintextBody: 'Présentez ce code barre suivant muni d’une pièce d’identité originale.', images: [{src: barre}, {src: 'https://exemple.fr/notification/cab/faux'}]});
    ok('Colissimo : code confidentiel suivi du mot suivant, QR et image de retrait sans légende',
      livraison.codes.join() === '004213' && livraison.images[0]?.src === flash && retrait.images.length === 1 && retrait.images[0].src === barre &&
      await chargerCode(retrait.images[0], 'avis', {}, async url => url === barre ? {buf: png} : null) === uri);
    const images = imagesDe('<img src="cid:i1" alt="Code-barres"><img src="' + uri + '" alt="QR code">', true);
    const attachment = {filename: 'photo.png', mimeType: 'image/png', cid: 'i1', attachmentId: 'secret'};
    const rep = indicesColis({subject: 'Colis en point relais', images, attachments: [attachment]});
    let appel;
    const pj = async (id, a) => { appel = [id, a]; return {data: png.toString('base64url')}; };
    ok('codes : image intégrée et pièce jointe identifiée par son Content-ID, lues sans changer les pixels',
      rep.images.length === 2 && await chargerCode(rep.images[0], 'mess', {pj}) === uri && appel.join() === 'mess,secret' &&
      await chargerCode(rep.images[1], 'mess', {}) === uri);
    let ouvert = false;
    ok('codes : pas de HTML, de pixel ou d’hôte tiers, contrôle du domaine exact',
      !await chargerCode({data: Buffer.from('<html>').toString('base64')}, 'm', {}) &&
      !await chargerCode({src: 'https://evil.example/qr.png'}, 'm', {}, () => { ouvert = true; }) && !ouvert &&
      hoteCodeOk('https://www.mondialrelay.fr/qrcode') && !hoteCodeOk('https://mondialrelay.fr.example/qrcode'));
    const mails = CYCLE().slice(0, 2);
    const ia = [];
    const b = banc(mails, {ia: async text => { ia.push(text); return '[]'; }});
    await b.C.lire();
    const id = b.C.etat().commandes[0].id;
    const ouvrir = () => b.C.traiter('POST', '/api/commandes/codes', {id});
    ok('codes : aucune valeur inventée si aucun message ne contient de code', !(await ouvrir()).body.groupes.length);
    mails.push(msg('a7', 'fc', 'Votre code de retrait : 009873', 'Colis 8A00000000001. Présentez ce QR code au relais.', '2026-11-30T08:00:00Z',
      {sender: 'contact@mondialrelay.fr', nom: 'Mondial Relay', pieces: [{filename: 'qrcode.png', mimeType: 'image/png', data: png.toString('base64url')}]}));
    await b.C.lire();
    const commande = b.C.etat().commandes[0], g = (await ouvrir()).body.groupes;
    ok('codes : le colis rejoint sa commande par le suivi, bouton disponible et mail du transporteur',
      commande.id === id && commande.codeDisponible && g.length === 1 && g[0].codes.join() === '009873' && g[0].visuels[0] === uri && g[0].mail.endsWith('/fc'), JSON.stringify(g));
    ok('codes : rien dans les photos, le fichier, le flux normal, les sujets, les notifications ou les demandes IA',
      !/009873|iVBORw|_sources/.test(JSON.stringify([b.C.etat(), b.C.fils(), ia, b.pushs]) + fs.readFileSync(b.fichier, 'utf8')));
    mails.push(msg('a8', 'fc', 'Votre code de retrait', 'Colis 8A00000000001. Code de retrait : 999132', '2026-11-30T09:00:00Z',
      {sender: 'contact@mondialrelay.fr', nom: 'Mondial Relay'}));
    await b.C.lire();
    const remplace = (await ouvrir()).body.groupes;
    ok('codes : le dernier du même colis remplace l’ancien', remplace.length === 1 && remplace[0].codes.join() === '999132' && !remplace[0].visuels.length);
    await b.C.traiter('POST', '/api/commandes/statut', {id, statut: 'livree'});
    ok('codes : une commande passée ne donne plus accès au code', !b.C.etat().commandes[0].codeDisponible && (await ouvrir()).status === 404);
    const ancienne = JSON.parse(fs.readFileSync(b.fichier));
    delete ancienne.codesLus;
    for (const r of ancienne.recs) delete r.aCode;
    fs.writeFileSync(b.fichier, JSON.stringify(ancienne));
    const reprise = banc(mails, {fichier: b.fichier});
    await reprise.C.lire();
    await reprise.C.traiter('POST', '/api/commandes/statut', {id, statut: 'auto'});
    ok('codes : reprise des fils déjà lus sans doublon', reprise.C.etat().commandes.length === 1 && reprise.C.etat().commandes[0].codeDisponible && JSON.parse(fs.readFileSync(b.fichier)).recs.length === 4);
  }

  {
    const mails = [msg('p1', 'un', 'Confirmation de commande #EX1420', '', '2026-11-27T09:00:00Z'),
      msg('p2', 'deux', 'Confirmation de commande #EX1421', '', '2026-11-27T10:00:00Z'),
      msg('p3', 'un', 'Code de livraison : 100200', '', '2026-11-28T08:00:00Z'),
      msg('p4', 'trois', 'Code de livraison : 302010', '', '2026-11-28T09:00:00Z')];
    const b = banc(mails);
    await b.C.lire();
    const l = b.C.etat().commandes;
    const ouvrir = async numero => (await b.C.traiter('POST', '/api/commandes/codes', {id: l.find(c => c.numero === numero).id})).body.groupes;
    ok('codes : même vendeur, priorité au fil et aucun code attribué au hasard', (await ouvrir('EX1420'))[0]?.codes.join() === '100200' &&
      !(await ouvrir('EX1421')).length && l.some(c => !c.numero && c.codeDisponible));
    const multi = banc([mails[0],
      msg('p5', 'quatre', 'Votre commande EX1420 est disponible en point relais', 'Colis 12345678. Code de retrait : 010203', '2026-11-28T08:00:00Z'),
      msg('p6', 'cinq', 'Votre commande EX1420 est disponible en point relais', 'Colis 12345679. Code de retrait : 040506', '2026-11-29T08:00:00Z')]);
    await multi.C.lire();
    const g = (await multi.C.traiter('POST', '/api/commandes/codes', {id: multi.C.etat().commandes[0].id})).body.groupes;
    ok('codes : deux colis de la même commande gardent leurs propres codes', g.map(x => x.suivi + '/' + x.codes.join()).join() === '12345679/040506,12345678/010203');
  }

  /* 0.197 — Reconstituer l'achat à partir d'avis séparés. */
  {
    const {suiviHtml} = await import('../identification-colis.mjs');
    const FEDEX = {sender: 'tracking@fedex.com', nom: 'FedEx'};
    const achat = msg('boutique', 'tb', 'Confirmation de commande #CAS100', 'Article : Casque audio\nTransporteur : FedEx', '2026-11-25T10:00:00Z');
    const expedition = msg('expedition', 'te', 'Commande CAS100 expédiée', 'Suivre : https://www.fedex.com/fedextrack/?trknbr=123456789012', '2026-11-27T09:00:00Z');
    const avis = msg('avis', 'ta', 'FedEx shipment notification', 'Tracking ID: 1234 5678 9012\nShipper: ATELIER EXEMPLE\nPackage contents: Écouteurs de voyage', '2026-11-27T08:00:00Z', FEDEX);
    const livraison = msg('livraison', 'tl', 'Votre colis est en cours de livraison', 'N° de suivi FedEx : 123456789012\nCode de livraison : 120034', '2026-11-28T08:00:00Z', FEDEX);
    const suivi = lu('FedEx delivery update', 'Tracking #123456789012\nShipment from ATELIER EXEMPLE is on its way', FEDEX);
    ok('FedEx : le # du suivi n’est pas un numéro de commande, expéditeur en anglais', suivi.suivi === '123456789012' && !suivi.numero && suivi.expediteur === 'ATELIER EXEMPLE', JSON.stringify(suivi));
    ok('suivi HTML : lien de transport uniquement, pas de numéro choisi entre deux colis', suiviHtml('<a href="https://www.fedex.com/fedextrack/?x=fr&amp;trknbr=123456789012">Suivi</a>') === '123456789012' &&
      !suiviHtml('<a href="https://exemple.fr/?orderId=1234567890">achat</a>') &&
      !suiviHtml('<a href="https://exemple.fr/?trknbr=123456789012"></a><a href="https://exemple.fr/?trknbr=123456789013"></a>'));
    const seul = banc([avis, livraison]); await seul.C.lire();
    const [seulC] = seul.C.etat().commandes;
    ok('FedEx : deux avis du même colis, contenu et expéditeur malgré le suivi avec espaces', seul.C.etat().commandes.length === 1 && seulC.transportSeul && seulC.titre === 'Écouteurs de voyage' && seulC.marchand === 'Atelier Exemple' && seulC.codeDisponible, JSON.stringify(seul.C.etat()));
    const b = banc([livraison, expedition, achat, avis]); await b.C.lire();
    const [c] = b.C.etat().commandes;
    ok('FedEx : le lien du vendeur rassemble les avis même antérieurs, priorité à l’article du vendeur', b.C.etat().commandes.length === 1 && c.titre === 'Casque audio' && c.marchand === 'Jouet Exemple' && c.statut === 'en_livraison' && c.codeDisponible && c.colis.numero === '123456789012', JSON.stringify(b.C.etat()));
    const sansNum = banc([achat, avis, {...expedition, subject: 'Votre commande est expédiée'}]);
    await sansNum.C.lire();
    ok('avis reçu avant l’expédition sans n° de commande : une seule fiche', sansNum.C.etat().commandes.length === 1 && sansNum.C.etat().commandes[0].titre === 'Casque audio');
    const expediteur = msg('dest', 'ft', 'Votre colis est en cours de livraison', 'Expéditeur : JOUET EXEMPLE\nNuméro de suivi : 123456789012', '2026-11-28T08:00:00Z', FEDEX);
    const direct = banc([achat, expediteur]); await direct.C.lire();
    ok('FedEx : même expéditeur, une seule commande compatible', direct.C.etat().commandes.length === 1 && direct.C.etat().commandes[0].titre === 'Casque audio');
    const avantValidation = direct.C.etat().commandes[0];
    direct.C.marquer(avantValidation.id, 'livree');
    const validees = banc([], {fichier: direct.fichier}).C.etat().commandes;
    ok('valider la livraison ne sépare pas à nouveau le colis rapproché par son expéditeur',
      validees.length === 1 && validees[0].finie && validees[0].colis.numero === '123456789012');
    const autre = {...achat, id: 'autre', threadId: 'tf', subject: 'Confirmation de commande #CAS200', plaintextBody: 'Article : Sac photo\nTransporteur : FedEx'};
    const ambigu = banc([achat, autre, expediteur]); await ambigu.C.lire();
    ok('deux achats distincts possibles : ne pas inventer le contenu', ambigu.C.etat().commandes.length === 3 && !ambigu.C.etat().doublons.length, JSON.stringify(ambigu.C.etat()));
    const doute = banc([achat, livraison]); await doute.C.lire();
    const d = doute.C.etat().doublons[0];
    ok('même transporteur et date proche seuls : suggérer sans fusion automatique', doute.C.etat().commandes.length === 2 && d?.commandes.some(c => c.suivi === '123456789012'));
    const non = await doute.C.traiter('POST', '/api/commandes/meme', {id: d?.id, oui: false});
    ok('le refus est conservé', non.status === 200 && banc([], {fichier: doute.fichier}).C.etat().doublons.length === 0);
    const commandes = ambigu.C.etat().commandes;
    const garder = commandes.find(x => x.numero === 'CAS200').id, rattacher = commandes.find(x => x.transportSeul).id;
    const post = (p, obj) => ambigu.C.traiter('POST', '/api/commandes/' + p, obj);
    const nom = await post('nom', {id: rattacher, nom: 'Sac de voyage'});
    ok('colis sans contenu : nom enregistré sans exposer les identifiants de messages', nom.body.commandes.find(x => x.id === rattacher).titre === 'Sac de voyage' && !JSON.stringify(nom.body).includes('_ancre'));
    const r = await post('fusionner', {garder, rattacher});
    const relu = banc([], {fichier: ambigu.fichier}).C.etat();
    ok('fusion manuelle sans suggestion, persistante, suivi et titre conservés', r.status === 200 && relu.commandes.length === 2 && relu.commandes.find(x => x.id === garder)?.colis.numero === '123456789012' && relu.commandes.find(x => x.id === garder)?.titre === 'Sac de voyage', JSON.stringify(relu));
    const renom = await post('nom', {id: garder, nom: 'Sac photo noir'});
    ok('renommer après une fusion remplace le nom du colis', renom.body.commandes.find(x => x.id === garder)?.titre === 'Sac photo noir');
    ok('fusion périmée ou avec soi-même refusée', (await post('fusionner', {garder, rattacher})).status === 409 && (await post('fusionner', {garder, rattacher: garder})).status === 409);
    const fichier = JSON.parse(fs.readFileSync(b.fichier));
    delete fichier.identificationLue;
    for (const x of fichier.recs) { x.suivi = ''; x.expediteur = ''; }
    fs.writeFileSync(b.fichier, JSON.stringify(fichier));
    const reprend = banc([achat, expedition, livraison, avis], {fichier: b.fichier}); await reprend.C.lire();
    ok('mise à jour : corrige les anciens avis déjà lus sans doublon ni notification', reprend.C.etat().commandes.length === 1 && !reprend.pushs.length && JSON.parse(fs.readFileSync(b.fichier)).recs.length === 4);
  }

  /* 0.200 — Identification automatique, y compris les reçus hors de la recherche habituelle. */
  {
    const transport = {sender: 'tracking@fedex.com', nom: 'FedEx'};
    const avis = (texte, de = transport) => msg('av', 'colis-seul', 'Votre colis est en cours de livraison', 'Tracking ID: 123456789012\n' + texte, '2026-11-30T09:00:00Z', de);
    const achat = (id, article, texte = '') => msg(id, 'f-' + id, 'Confirmation de commande #' + id, 'Article : ' + article + '\n' + texte, '2026-11-27T09:00:00Z');
    const jouerAuto = async mails => { const b = banc(mails); await b.C.lire(); return b.C.etat(); };
    const sac = achat('AA100', 'Sac à dos', 'Livraison prévue le 1 décembre 2026');
    const livre = achat('AA200', 'Livre sonore', 'Livraison prévue le 30 novembre 2026');
    const seul = (etat, titre) => etat.commandes.filter(c => c.colis.numero === '123456789012').length === 1 && etat.commandes.find(c => c.colis.numero === '123456789012')?.titre === titre;
    const parContenu = await jouerAuto([sac, livre, avis('Expéditeur : JOUET EXEMPLE SAS\nContenu : Sac à dos')]);
    ok('automatique : le contenu départage les commandes sans interrompre la lecture', parContenu.commandes.length === 2 && seul(parContenu, 'Sac à dos'));
    const parDate = await jouerAuto([sac, livre, avis('Expéditeur : JOUET EXEMPLE SAS')]);
    ok('automatique : deux commandes chez le même expéditeur, la date annoncée départage', parDate.commandes.length === 2 && seul(parDate, 'Livre sonore') && !parDate.doublons.length, JSON.stringify(parDate));
    const parRef = await jouerAuto([sac, livre, avis('Shipper: Entrepôt Nord\nShipper reference: AA100')]);
    ok('automatique : la référence expéditeur relie l’achat même sous un nom logistique différent', parRef.commandes.length === 2 && seul(parRef, 'Sac à dos'));
    const parMarque = await jouerAuto([achat('CO601', 'ATELIER LUNEÉcharpe de soie'), avis('Expéditeur : ATELIER LUNE')]);
    ok('automatique : la marque vendue sur une place de marché est aussi l’expéditeur', seul(parMarque, 'Écharpe de soie'), JSON.stringify(parMarque));
    const parDomaine = await jouerAuto([{...sac, sender: 'commandes@boutique-lavande.fr'}, avis('', {sender: 'avis@fedex.com', nom: 'Boutique Lavande via FedEx'})]);
    ok('automatique : nom affiché via FedEx et domaine du marchand', seul(parDomaine, 'Sac à dos'), JSON.stringify(parDomaine));
    const historique = [
      {...achat('AN900', 'Lampe'), date: '2026-11-03T08:00:00Z', plaintextBody: 'Suivi : 987654321098'},
      {...avis(''), id: 'prev', threadId: 'ancien', subject: 'Votre colis a été livré', plaintextBody: 'Suivi : 987654321098\nExpéditeur : LOGIS MONTAGNE', date: '2026-11-05T08:00:00Z'}];
    const connu = await jouerAuto([...historique, achat('CA700', 'Casque audio', 'FedEx'), avis('Expéditeur : LOGIS MONTAGNE')]);
    ok('automatique : un expéditeur logistique connu par un suivi commun et le même transporteur', seul(connu, 'Casque audio') && connu.commandes.length === 2, JSON.stringify(connu));
    const partage = historique.map(m => ({...m, id: m.id + '2', threadId: m.threadId + '2', subject: m.subject.replace('AN900', 'AN901'),
      ...(m.id === 'AN900' ? {sender: 'shop@exemple.fr', addressDisplayNames: [{displayName: 'Autre boutique'}]} : {}), plaintextBody: m.plaintextBody.replace('987654321098', '999999000000')}));
    const entrepot = await jouerAuto([...historique, ...partage, achat('CA700', 'Casque audio', 'FedEx'), avis('Expéditeur : LOGIS MONTAGNE')]);
    ok('automatique : un entrepôt partagé entre marchands ne suffit pas', !seul(entrepot, 'Casque audio'));
    const attendu = {...livre, subject: 'Votre commande AA200 est expédiée', plaintextBody: livre.plaintextBody + '\nTransporteur : FedEx'};
    const sansNom = await jouerAuto([attendu, avis('')]);
    ok('automatique : sans expéditeur, expédition récente, transporteur et date exacte concordent', seul(sansNom, 'Livre sonore'));
    const recherches = [], prompts = [];
    const lettre = avis('Code de livraison : 120034');
    lettre.texteHtml = 'Expéditeur : JOUET EXEMPLE';
    const recu = msg('recu', 'hors', 'Merci pour votre achat', 'Voici votre achat de la veille. Le puzzle de 500 pièces sera envoyé demain.', '2026-11-29T11:00:00Z');
    const pub = msg('pub', 'hors', 'Newsletter', 'Merci pour votre achat. Article : Promos du mois', '2026-11-29T10:00:00Z');
    const gmail = {lie: () => true, chercher: async q => {
      recherches.push(q);
      return {threads: [{id: q.includes('subject:commande') ? 'colis-seul' : 'hors', historyId: '1'}]};
    }, fil: async id => ({messages: id === 'colis-seul' ? [lettre] : [pub, recu]})};
    const b = createCommandes({file: path.join(DIR, 'cible.json'), gmail, now, ia: async prompt => {
      prompts.push(prompt); return {ok: true, text: JSON.stringify([{id: 'recu', nom: 'Puzzle de 500 pièces'}])};
    }});
    await b.lire(); await b.lire();
    const e = b.etat();
    ok('automatique : recherche Gmail par expéditeur HTML et suivi, reçu à objet atypique, IA sur le reçu seul, une seule fiche', e.commandes.length === 1 && seul(e, 'Puzzle de 500 pièces') &&
      e.commandes[0].codeDisponible && recherches.length === 3 && recherches[1].includes('jouet exemple') && recherches[1].includes('123456789012') &&
      prompts.length === 1 && prompts[0].includes('puzzle') && !JSON.stringify([recherches, prompts, e]).includes('120034'), JSON.stringify([recherches,e]));
    const codes = await b.traiter('POST', '/api/commandes/codes', {id: e.commandes[0].id});
    ok('automatique : le code de l’avis reste accessible dans la fiche de l’achat retrouvé', codes.body.groupes[0]?.codes[0] === '120034');
  }

  /* 0.202 — avis Colissimo, lettres déjà indexées et indisponibilité de Gmail. */
  {
    const {indicesColis} = await import('../codes-colis.mjs');
    const {expediteurDe} = await import('../identification-colis.mjs');
    const pied = 'Ne perdez plus votre colis de vue !';
    const pub = 'Scannez ce QR code pour télécharger notre application.';
    ok('Colissimo : ignorer le pied de page et continuer la recherche du nom', !expediteurDe(pied) &&
      expediteurDe(pied + '\nVotre colis Maison Exemple est en transit.') === 'Maison Exemple' &&
      expediteurDe(pied + '\nVotre colis de chez Atelier Indigo est en route.') === 'Atelier Indigo' &&
      expediteurDe('Expéditeur : Colissimo\nExpéditeur : Maison Exemple') === 'Maison Exemple');
    const extraire = texteHtml => indicesColis({subject: 'Votre colis est en cours de livraison', texteHtml});
    ok('Colissimo : chiffres par paires ou par cellules et remise au facteur', extraire('Code de retrait de votre colis : | 01 | 23 | 45 |').codes.join() === '012345' &&
      extraire('Votre code à 6 chiffres : 0 | 1 | 2 | 3 | 4 | 5 |').codes.join() === '012345' &&
      extraire('Code à communiquer au facteur : 0099').codes.join() === '0099');
    ok('Colissimo : le QR de l’application, une mention ou un suivi ne valent pas un code', !indicesColis({subject: 'Colis en livraison', plaintextBody: pub,
      images: [{src: 'cid:qr', alt: 'QR code'}], attachments: [{cid: 'qr', filename: 'qrcode.png', mimeType: 'image/png'}]}).present &&
      !extraire('Présentez votre QR code.').present && !extraire('Code : 6A00000000789').present);
    const avis = msg('mcol', 'tcol', 'Votre colis vous attend !', 'N° du colis 6A00000000789\n' + pied + '\n' + pub, '2026-11-28T07:00:00Z', POSTE);
    const premier = banc([avis]);
    await premier.C.lire();
    const c = premier.C.etat().commandes[0];
    ok('Colissimo : aucun nom inventé et aucun bouton actif pour un QR publicitaire', !c.expediteur && !c.codeDisponible && c.marchand === 'Colis Colissimo');
    const nouveau = msg('new', 'independant', 'Votre passage', '6A00000000789. Code de remise : 001723', '2026-11-29T08:00:00Z', POSTE);
    const autre = {...nouveau, id: 'autre', plaintextBody: 'Colis 6A00000000854. Code de remise : 981234'};
    const secours = createCommandes({file: premier.fichier, now, gmail: {lie: () => true,
      chercher: async q => ({threads: q.includes('"6A00000000789"') ? [{id: 'independant'}] : []}),
      fil: async () => ({messages: [autre, nouveau]})}});
    const trouve = await secours.traiter('POST', '/api/commandes/codes', {id: c.id});
    ok('Colissimo : au clic, trouver un code dans un autre fil par le suivi exact et écarter un autre colis du même fil',
      trouve.body.groupes.length === 1 && trouve.body.groupes[0].codes.join() === '001723' && trouve.body.groupes[0].mail.endsWith('/independant'));
    const fichier = premier.fichier, avant = JSON.parse(fs.readFileSync(fichier));
    Object.assign(avant.recs[0], {expediteur: 'vue', aCode: true});
    delete avant.recs[0].avisLu;
    fs.writeFileSync(fichier, JSON.stringify(avant));
    avis.texteHtml = 'Votre colis Maison Exemple est disponible en point de retrait.\nCode de retrait : | 00 | 84 | 53 |';
    let actif = true, accessible = true, appels = 0;
    const gmail = {lie: () => actif, chercher: async () => ({threads: []}), fil: async () => {
      appels++;
      if (!accessible) throw new Error('Quota exceeded');
      return {messages: [avis]};
    }};
    const reprise = () => createCommandes({file: fichier, gmail, now});
    const module = reprise(), ouvrir = x => x.traiter('POST', '/api/commandes/codes', {id: c.id});
    ok('Colissimo : dès le démarrage retirer le faux nom et la promesse de code', !module.etat().commandes[0].expediteur && !module.etat().commandes[0].codeDisponible);
    await module.lire();
    accessible = false;
    const fiche = module.etat().commandes[0], lu = await ouvrir(module);
    ok('Colissimo : relire un ancien fil actif hors des résultats Gmail, garder le code disponible sans relecture au clic', appels === 1 &&
      fiche.marchand === 'Maison Exemple' && fiche.codeDisponible && lu.body.groupes[0]?.codes.join() === '008453' && !lu.body.incomplet &&
      !/008453|00 \| 84/.test(JSON.stringify(fiche) + fs.readFileSync(fichier, 'utf8')));
    actif = false;
    ok('Colissimo : aucun code après déconnexion', (await ouvrir(module)).status === 409 && !module.etat().commandes[0].codeDisponible);
    actif = true;
    const froid = reprise(), rate = await ouvrir(froid);
    ok('Colissimo : cause et lien vers le bon avis quand Gmail est limité après redémarrage', rate.body.incomplet && !rate.body.groupes.length &&
      /limite/.test(rate.body.error) && rate.body.mail.endsWith('/tcol'));
    accessible = true;
    ok('Colissimo : réessayer recharge le code', (await ouvrir(froid)).body.groupes[0]?.codes.join() === '008453');
  }

  /* Même achat, deux fils Gmail espacés de quatre semaines. Le sujet a déjà
     identifié l'achat alors que l'avis signé par le client n'en dit pas le numéro. */
  {
    const {createSujets} = await import('../sujets.mjs');
    const f1 = 'aaaa000000000001', f2 = 'aaaa000000000002', f3 = 'aaaa000000000003';
    const sujet = {id: 's-achat', genre: 'unique', etat: 'en_cours', titre: 'Commande Fnac TEST4XY93PLM (expédition retardée)', liens: {fils: [f1, f2]}};
    const m1 = msg('confirmation', f1, 'Confirmation de votre commande', 'Total : 42,50 €', '2026-11-01T10:00:00Z', {nom: 'L’équipe Fnac', sender: 'commandes@fnac.com'});
    const m2 = msg('expedition', f2, 'Votre commande est expédiée', 'Article : Radio de voyage\nLivraison. Code de livraison : 007235', '2026-11-29T10:00:00Z', {nom: 'Camille Exemple', sender: 'contact@commerce-exemple.fr'});
    const b = banc([m2, m1]); await b.C.lire();
    const anciens = b.C.etat().commandes;
    let C;
    const S = createSujets({file: path.join(DIR, 'sujets-commandes.json'), now, commandes: {liste: () => C.fils()}});
    S.brut().sujets.push(sujet);
    const relire = () => createCommandes({file: b.fichier, now, sujets: () => S.sujetsCommandes(),
      gmail: {lie: () => true, fil: async fil => ({messages: [m1, m2].filter(m => m.threadId === fil)})}});
    C = relire();
    const e = C.etat(), c = e.commandes[0];
    ok('sujet unique : la référence commune répare les anciennes fiches sans relire Gmail et conserve le produit, le prix et la date d’achat',
      anciens.length === 2 && e.commandes.length === 1 && !e.doublons.length && c.numero === 'TEST4XY93PLM' && c.marchand === 'Fnac' &&
      c.titre === 'Radio de voyage' && c.total === 42.5 && c.commandeLe === '2026-11-01' && c.statut === 'expediee' &&
      c.etapes.length === 2 && c.rapprochement && !JSON.stringify(e).includes('007235'), JSON.stringify(e));
    const passe = await C.traiter('POST', '/api/commandes/codes', {id: c.id});
    ok('la fiche et le sujet ont la même commande, les deux fils, le code et un identifiant stable',
      C.fils().length === 1 && C.fils()[0].fils.length === 2 && Object.keys(S.parCommande()).join() === c.id &&
      passe.body.groupes[0]?.codes[0] === '007235' && relire().etat().commandes[0].id === c.id);
    sujet.genre = 'recurrent';
    ok('un sujet récurrent ne suffit pas pour fusionner deux commandes', C.etat().commandes.length === 2);
    sujet.genre = 'unique'; sujet.titre = 'Achats Fnac';
    ok('un sujet général ne suffit pas pour fusionner deux commandes', C.etat().commandes.length === 2);
    sujet.titre = 'Commande Fnac TEST4XY93PLM';
    const autre = anciens.find(x => x.titre);
    b.C.marquer(autre.id, 'livree');
    C = relire();
    const historique = C.etat().commandes;
    ok('historique : garder le statut manuel de la seconde fiche, un seul achat livré, aucun code', historique.length === 1 && historique[0].main &&
      historique[0].statut === 'livree' && (await C.traiter('POST', '/api/commandes/codes', {id: historique[0].id})).status === 404);
    await C.traiter('POST', '/api/commandes/statut', {id: historique[0].id, statut: 'auto'});
    ok('rendre la main aux mails après regroupement retire aussi le statut manuel du doublon', !relire().etat().commandes[0].finie);

    const retire = await C.traiter('POST', '/api/commandes/retirer', {id: historique[0].id});
    ok('retirer la fiche regroupée ne fait pas réapparaître son doublon au redémarrage', !retire.body.commandes.length && !relire().etat().commandes.length);
    ok('une expédition retardée ne signifie pas que le colis est parti', lu('Votre commande : expédition retardée', '').genre === 'preparation');

    const detail = {...m1, subject: 'Votre commande fnac.com est confirmée !',
      plaintextBody: 'N° de commande : ABC57RT8V01X\nQuantité : 0 Gratuit\nMontant total TTC 42,50 €',
      texteHtml: 'N° de commande : ABC57RT8V01X\nFrais de livraison : Gratuits | Radio portable Exemple avec lampe | \r\n | Radio | \r\n Quantité : 1 | \r\n42,50 €'};
    const delai = {...m1, id: 'retard', threadId: 'retard', subject: 'Un peu plus long que prévu',
      date: '2026-11-05T07:00:00Z', plaintextBody: 'Commande N° : ABC57RT8V01X | L’expédition de votre colis a pris du retard. Lors de la validation de votre commande, nous avions prévu une autre date.'};
    const boutique = banc([detail, delai]); await boutique.C.lire();
    const [achat] = boutique.C.etat().commandes;
    ok('reçu HTML : produit distinct de sa catégorie et avis de retard sans fausse expédition', boutique.C.etat().commandes.length === 1 &&
      achat.titre === 'Radio portable Exemple avec lampe' && achat.articles[0]?.prix === 42.5 && achat.total === 42.5 && achat.statut === 'preparee', JSON.stringify(achat));

    const memeNumero = [ {...m1, subject: 'Confirmation de votre commande Fnac ABC57RT8V01X'},
      {...m2, subject: 'Commande n° ABC57RT8V01X expédiée'},
      msg('livraison', f3, 'Votre commande a été livrée', 'Merci', '2026-11-30T06:00:00Z',
        {nom: 'Service clients Fnac', sender: 'service@fnac.com'}) ];
    memeNumero[2].texteHtml = 'Commande Fnac | ABC57RT8V01X |';
    const viaMail = banc(memeNumero); await viaMail.C.lire();
    const fin = viaMail.C.etat().commandes;
    ok('sans sujet : référence dans les objets et le HTML, changement d’expéditeur et livraison tardive donnent un seul achat passé',
      fin.length === 1 && fin[0].finie && fin[0].statut === 'livree' && fin[0].titre === 'Radio de voyage' && fin[0].total === 42.5 && fin[0].etapes.length === 3);
    const conflit = banc([{...m1, subject: 'Confirmation de commande TEST4XY93PLM'}, {...m2, subject: 'Commande AUTR4XY93PLM expédiée'}]);
    await conflit.C.lire();
    const non = createCommandes({file: conflit.fichier, now, gmail: {lie: () => true}, sujets: () => S.sujetsCommandes()});
    ok('deux références explicites différentes restent séparées même dans le même sujet', non.etat().commandes.length === 2);
    const recu = {...m1, subject: 'Confirmation de commande #FR8214', plaintextBody: 'Article : Radio de voyage\nLivraison prévue le 29 novembre 2026'};
    const remise = {...m2, sender: 'noreply@colissimo.fr', addressDisplayNames: [{displayName: 'Colissimo'}],
      subject: 'Votre colis a été livré', plaintextBody: 'Expéditeur : Fnac\nColis 6A00000000457'};
    const passeFnac = await jouer([recu, remise], [[0]]);
    passeFnac.C.marquer(passeFnac.C.etat().commandes[0].id, 'livree');
    remise._cache = false;
    await passeFnac.C.lire();
    ok('une commande déjà validée absorbe aussi l’avis de livraison au jour prévu du même expéditeur',
      passeFnac.C.etat().commandes.length === 1 && passeFnac.C.etat().commandes[0].statut === 'livree' && passeFnac.C.etat().commandes[0].colis.numero === '6A00000000457', JSON.stringify(passeFnac.C.etat()));
    const court = banc([{...m1, subject: 'Confirmation de commande 12345'}, {...m2, subject: 'Commande 12345 expédiée'}]);
    await court.C.lire();
    ok('deux vendeurs peuvent réutiliser un numéro court', court.C.etat().commandes.length === 2);
  }

  const src = fs.readFileSync(new URL('../commandes.mjs', import.meta.url), 'utf8');
  ok('le module n’appelle aucune IA par lui-même (0.135.0 : seulement l’option injectée « ia », désactivée sur le serveur), n’exécute rien et n’ouvre aucune adresse (ni fetch, ni child_process, ni claude)', !/\bfetch\(|child_process|spawn\(|runClaude|claude\(/.test(src));
} catch (e) { ok('exception', false, (e && e.stack) || String(e)); }
fs.rmSync(DIR, {recursive: true, force: true});
fs.writeSync(1, out.join('\n') + '\n' + (fails ? fails + ' échec(s)' : 'Tout passe (' + out.length + ' vérifications).') + '\n');
process.exit(fails ? 1 : 0);
