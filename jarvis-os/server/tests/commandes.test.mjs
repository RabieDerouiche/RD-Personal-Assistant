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
  const lu = (objet, texte, o = {}) => lireCommande({id: o.id || 'x', fil: o.fil || 'f', sender: o.sender || 'bonjour@boutique-exemple.fr', nom: o.nom === undefined ? 'Boutique Exemple' : o.nom, objet, texte, date: o.date || '2026-11-30T09:00:00Z'});
  /* ---------- ce qu'un mail dit ---------- */
  const g = (objet, texte, o) => lu(objet, texte || '', o).genre;
  const genres = [g('Confirmation de commande #EX12345', 'Merci pour votre commande.'), g('Your order EX12345 is confirmed !', 'Thank you for your order.'), g('Votre commande est en cours de préparation'), g('Votre commande EX12345 a été expédiée'), g('Your order has shipped'),
    g('Votre colis est en cours de livraison'), g('Votre colis arrive !', 'Votre colis sera livré aujourd’hui.'), g('Votre colis va être mis à disposition en point de retrait !'), g('Nous n’avons pas pu vous remettre votre colis.'),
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
  ok('lecture : un mail piégé (500 articles démesurés, liens javascript:, data:, adresse IP) : 8 articles au plus, noms coupés, aucune adresse de suivi', piege.articles.length <= 8 && piege.articles.every((a) => a.nom.length <= 80) && !piege.suiviUrl, JSON.stringify([piege.articles.length, piege.suiviUrl]));

  /* ---------- le faux Gmail : des fils, une version par fil ---------- */
  let T = Date.parse('2026-11-30T12:00:00Z'); const now = () => T;
  const msg = (id, fil, objet, texte, date, o = {}) => ({id, threadId: fil, sender: o.sender || 'bonjour@jouet-exemple.fr', addressDisplayNames: [{displayName: o.nom === undefined ? 'Jouet Exemple' : o.nom}], subject: objet, plaintextBody: texte, date, labelIds: o.envoye ? ['SENT'] : ['INBOX']});
  const banc = (mails, plus = {}) => { const visibles = () => mails.filter((m) => !m._cache); let quota = plus.quota || 0, appels = 0; const pushs = [], ecrits = [];
    const gmail = {lie: () => true, chercher: async () => { appels++; if (quota > 0) { quota--; throw new Error('Quota exceeded for quota metric'); } const v = visibles(), fils = [...new Set(v.map((m) => m.threadId))]; return {threads: fils.map((f) => ({id: f, historyId: String(v.filter((m) => m.threadId === f).length)}))}; },
      fil: async (id) => ({id, messages: visibles().filter((m) => m.threadId === id)})};
    const fichier = plus.fichier || path.join(DIR, 'c' + Math.random().toString(36).slice(2) + '.json');
    const C = createCommandes({file: fichier, gmail, now, push: async (m) => { pushs.push(m); return []; }, log: () => {}, pauseQuota: 5,
      prix: {suivis: async () => plus.suivis || [], acheter: async (x) => { ecrits.push(x); return plus.refusEcriture ? {ok: false, error: 'Pilotage indisponible.'} : {ok: true}; }}});
    return {C, pushs, ecrits, fichier, appels: () => appels}; };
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
  /* le retour : une date écrite l'emporte sur l'estimation */
  const RET = [...CYCLE(), msg('a5', 'fe', 'Votre commande EX12345 : retours', 'Vous pouvez retourner vos articles jusqu’au 20 décembre 2026.', '2026-11-30T11:30:00Z')];
  const ret = (await jouer(RET, [[0, 1, 2, 3, 4]])).C.etat().commandes[0];
  ok('retour : la date écrite dans un mail remplace l’estimation (20/12, pas estimée)', ret.retour.jusqua === '2026-12-20' && ret.retour.estime === false, JSON.stringify(ret.retour));
  /* ---------- ses gestes ---------- */
  { const m = CYCLE(), b = await jouer(m, [[0, 1]]); let c = b.C.etat().commandes[0];
    const r1 = await b.C.traiter('POST', '/api/commandes/statut', async () => ({id: c.id, statut: 'livree'})); c = b.C.etat().commandes[0];
    m[2]._cache = false; await b.C.lire(); const apres = b.C.etat().commandes[0];
    ok('« C’est livré » : la commande est livrée, marquée « dit par lui », avec son retour estimé ; un mail plus ancien (« en cours de livraison ») lu ensuite ne la fait pas reculer', r1.status === 200 && c.statut === 'livree' && c.main === true && !!c.retour && apres.statut === 'livree', JSON.stringify([r1.status, c.statut, c.main, apres.statut]));
    await b.C.traiter('POST', '/api/commandes/statut', async () => ({id: c.id, statut: 'auto'})); const auto = b.C.etat().commandes[0];
    ok('« Rendre la main à mes mails » : le statut redevient celui du dernier mail (en livraison)', auto.statut === 'en_livraison' && auto.main === false, JSON.stringify([auto.statut, auto.main]));
    const r2 = await b.C.traiter('POST', '/api/commandes/statut', async () => ({id: c.id, statut: 'explosee'})), r3 = await b.C.traiter('POST', '/api/commandes/statut', async () => ({id: 'inconnue', statut: 'livree'}));
    ok('un statut inconnu ou une commande inconnue sont refusés', r2.status === 400 && r3.status === 404, JSON.stringify([r2.status, r3.status]));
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
  /* ---------- un délai qui expire (0.121.0) ---------- */
  { const T0 = T, m = CYCLE(), b = await jouer(m, [[0, 1, 2, 3]]), n0 = b.pushs.length, a0 = b.C.etat().commandes[0].alerte;
    T = Date.parse('2026-12-11T12:00:00Z'); const a1 = b.C.etat().commandes[0].alerte; await b.C.lire(); await b.C.lire(); const ps = b.pushs.slice(n0);
    ok('délai de retour : rien tant qu’il reste du temps ; à trois jours de la fin, la commande porte une alerte (« Retour possible encore 3 jours », la date, et qu’elle est estimée) ; il est prévenu une fois, pas deux, par l’adresse de la commande',
      !a0 && a1 && a1.genre === 'retour' && a1.jours === 3 && /Retour possible encore 3 jours/.test(a1.texte) && /14\/12/.test(a1.texte) && /estim/.test(a1.texte) && ps.length === 1 && /retour/i.test(ps[0].title + ps[0].body) && /^\/#voir-commande-c[0-9a-f]+$/.test(ps[0].url), JSON.stringify([a0, a1, ps]));
    T = Date.parse('2026-12-14T12:00:00Z'); const a2 = b.C.etat().commandes[0].alerte; T = Date.parse('2026-12-15T12:00:00Z'); const a3 = b.C.etat().commandes[0].alerte;
    ok('délai de retour : « Dernier jour » le jour même, plus rien le lendemain', a2 && a2.jours === 0 && /Dernier jour/.test(a2.texte) && !a3, JSON.stringify([a2, a3]));
    T = Date.parse('2026-12-11T12:00:00Z'); const id = b.C.etat().commandes[0].id; await b.C.traiter('POST', '/api/commandes/statut', async () => ({id, statut: 'retournee'}));
    ok('délai de retour : une commande qu’il dit retournée n’a plus d’alerte', !b.C.etat().commandes[0].alerte, JSON.stringify(b.C.etat().commandes[0].alerte));
    /* la nuit : rien ne sonne, l'alerte attend le matin */
    T = T0; const mn = CYCLE(), bn = await jouer(mn, [[0, 1, 2, 3]]), nn = bn.pushs.length; T = Date.parse('2026-12-11T01:00:00Z'); await bn.C.lire(); const nuit = bn.pushs.length - nn; T = Date.parse('2026-12-11T08:30:00Z'); await bn.C.lire(); await bn.C.lire();
    ok('délai : aucune notification la nuit (2 h à Paris), elle part au matin, une seule fois', nuit === 0 && bn.pushs.length - nn === 1, JSON.stringify([nuit, bn.pushs.length - nn]));
    /* le colis qui attend en point de retrait */
    T = Date.parse('2026-11-24T12:00:00Z'); const mr = [msg('r1', 'fr1', 'Confirmation de commande #EX300', '| Puzzle en bois × 1 |', '2026-11-22T10:00:00Z'), msg('r2', 'fr2', 'Votre colis va être mis à disposition en point de retrait !', 'Commande EX300', '2026-11-24T09:00:00Z')];
    const br = await jouer(mr, [[0], [1]]), nr = br.pushs.length, r0 = br.C.etat().commandes[0].alerte; T = Date.parse('2026-11-29T12:00:00Z'); const r1 = br.C.etat().commandes[0].alerte; await br.C.lire(); await br.C.lire(); const pr = br.pushs.slice(nr);
    ok('colis en point de retrait : rien le jour même ; au bout de cinq jours la commande porte une alerte (« t’attend … depuis 5 jours ») et il est prévenu une fois',
      !r0 && r1 && r1.genre === 'retrait' && r1.jours === 5 && /t’attend en point de retrait depuis 5 jours/.test(r1.texte) && pr.length === 1 && /retrait/i.test(pr[0].title + pr[0].body), JSON.stringify([r0, r1, pr]));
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
  const src = fs.readFileSync(new URL('../commandes.mjs', import.meta.url), 'utf8');
  ok('le module n’appelle aucune IA, n’exécute rien et n’ouvre aucune adresse (ni fetch, ni child_process, ni claude)', !/\bfetch\(|child_process|spawn\(|runClaude|claude\(/.test(src));
} catch (e) { ok('exception', false, (e && e.stack) || String(e)); }
fs.rmSync(DIR, {recursive: true, force: true});
fs.writeSync(1, out.join('\n') + '\n' + (fails ? fails + ' échec(s)' : 'Tout passe (' + out.length + ' vérifications).') + '\n');
process.exit(fails ? 1 : 0);
