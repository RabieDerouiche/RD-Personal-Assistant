/* Banc du Radar : node tests/radar.test.mjs (aucun vrai Google, aucun vrai Claude, aucun coût). Mails et montants inventés. */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import {J, ymd, feries, occurrences, paies, resteA, trouverMontant, trouverDate, genre, avantApres, lireMail, regrouper, nomService, categorie, montantDe, createRadar, domaine, montantPdf, rythmeDe, sansPub, prelevementsPdf, calendrierPdf, montantPalier, courantes, depenseEntre, HISTO_MOIS} from '../radar.mjs';
import {textOf} from '../google.mjs';
import {texteDePdf} from '../pdf.mjs';
import zlib from 'node:zlib';
import {interdit} from '../memoire.mjs';
const results = []; let fails = 0;
const ok = (name, cond, info) => { results.push((cond ? 'OK   ' : 'ÉCHEC') + ' ' + name + (info ? ' :: ' + info : '')); if (!cond) fails++; };
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'radar-'));
const eurTxt = (n) => Number(n).toLocaleString('fr-FR', {minimumFractionDigits: 2, maximumFractionDigits: 2}).replace(/\u202f/g, ' ') + ' €';   /* comme `eur` du Radar */
try {
  /* ---------- calendrier : le même que la page (lundi 23/11/2026, paie le 28 = un samedi) ---------- */
  const F = [['Crédit immobilier', 1150, 5], ['Assurance emprunteur', 38.4, 5], ['Assurance habitation', 16.9, 10], ['Électricité', 48.2, 12], ['Box internet', 29.99, 8], ['Forfait mobile', 9.99, 3],
    ['Navigo Liberté+', 36.72, 10], ['Assurance auto', 52.3, 15], ['Complémentaire santé', 24.5, 25], ['Plateforme vidéo', 9.99, 15], ['Musique en famille', 17.99, 20], ['Livraison de repas, abonnement', 5.99, 22],
    ['Assistant IA', 21.6, 29], ['Stockage photos', 2.99, 5]].map(([service, montant, jour], i) => ({id: 'f' + i, service, montant, jour, rythme: 'mensuel'}))
    .concat([{id: 'fa', service: 'Console de jeux, abonnement en ligne', montant: 79.99, jour: 26, mois: 11, rythme: 'annuel'}, {id: 'fb', service: 'Plateforme d’animation', montant: 69.99, jour: 3, mois: 1, rythme: 'annuel'}]);
  const lundi = J(2026, 10, 23), rev = {jour: 28, avance: true};
  ok('Radar : jours fériés 2026 (Pâques le 5 avril : lundi 6, Ascension 14 mai, Pentecôte 25 mai, 11 novembre)', ['2026-04-06', '2026-05-14', '2026-05-25', '2026-11-11', '2026-12-25'].every((d) => feries(2026).has(d)) && !feries(2026).has('2026-04-05'));
  const P = paies(rev, lundi);
  ok('Radar : la paie du samedi 28 novembre arrive le vendredi 27 ; la précédente, le mercredi 28 octobre', ymd(P.apres) === '2026-11-27' && ymd(P.avant) === '2026-10-28', ymd(P.avant) + ' ' + ymd(P.apres));
  const r1 = resteA(F, rev, lundi, 'paie'), r2 = resteA(F, rev, lundi, 'mois');
  ok('Radar : reste à payer 110,48 € d’ici la paie (le dimanche 22 passe au lundi 23) et 132,08 € d’ici la fin du mois, comme la page', r1.total === 110.48 && r2.total === 132.08 && ymd(r1.liste[0].le) === '2026-11-23' && ymd(r1.liste[0].brut) === '2026-11-22', r1.total + ' / ' + r2.total);
  ok('Radar : un prélèvement prévu un 11 novembre (férié) part le 12', ymd(occurrences({jour: 11, montant: 1}, J(2026, 10, 1), J(2026, 10, 30))[0].le) === '2026-11-12');
  ok('Radar : une dépense du 31 tombe le 30 en novembre (et celle du samedi 31 octobre part le lundi 2) ; une trimestrielle de janvier revient en avril, juillet, octobre', occurrences({jour: 31, montant: 1}, J(2026, 10, 1), J(2026, 10, 30)).map((o) => ymd(o.le)).join() === '2026-11-02,2026-11-30'
    && occurrences({jour: 15, montant: 1, rythme: 'trimestriel', mois: 1}, J(2026, 0, 1), J(2026, 11, 31)).map((o) => o.le.getUTCMonth()).join() === '0,3,6,9');
  ok('Radar : paie au dernier jour du mois (31 janvier 2027, un dimanche) avancée au vendredi 29', ymd(paies({jour: 'dernier', avance: true}, J(2027, 0, 10)).apres) === '2027-01-29');
  /* ---------- lecture d'un mail sans IA (textes inventés) ---------- */
  const m1 = lireMail({id: 'a', sender: 'facturation@energie-exemple.fr', nom: 'Énergie Exemple', objet: 'Votre facture de décembre', texte: "Bonjour,\nVotre facture est disponible.\nMontant TTC : 48,20 €\nIl sera prélevé le 12/12/2026 sur votre compte.", date: '2026-12-02T08:00:00Z'});
  ok('Radar : une facture lue sans IA (montant 48,20 €, prélèvement le 12/12/2026, service et domaine)', m1.genre === 'facture' && m1.montant === 48.2 && m1.datePrel === '2026-12-12' && m1.dom === 'energie-exemple.fr' && m1.service === 'Énergie Exemple' && m1.sur, JSON.stringify(m1));
  const m2 = lireMail({id: 'b', sender: 'info@account.video-exemple.com', nom: 'Video Exemple', objet: 'Your payment failed', texte: "We couldn't process your payment of €9.99. Please update your payment method to keep watching.", date: '2026-11-17T08:00:00Z'});
  ok('Radar : un paiement échoué en anglais (« payment failed », 9,99 €)', m2.genre === 'echec' && m2.montant === 9.99 && m2.sur, JSON.stringify(m2));
  const m3 = lireMail({id: 'c', sender: 'no-reply@notes-exemple.app', nom: '', objet: 'Votre essai gratuit', texte: 'Votre essai gratuit se termine le 15 décembre. Vous serez ensuite facturé 7,99 € par mois.', date: '2026-11-20T08:00:00Z'});
  ok('Radar : une fin d’essai (15 décembre, année déduite du mail ; nom tiré du domaine quand l’expéditeur est générique)', m3.genre === 'essai' && m3.datePrel === '2026-12-15' && m3.montant === 7.99 && m3.service === 'Notes Exemple', JSON.stringify(m3));
  const m4 = lireMail({id: 'd', sender: 'club@anim-exemple.com', nom: 'Anim Exemple', objet: 'Évolution de votre tarif', texte: "Le prix de votre abonnement passera de 59,99 € à 69,99 € à partir du 3 janvier 2027.", date: '2026-11-01T08:00:00Z'});
  ok('Radar : une hausse (de 59,99 € à 69,99 €, à partir du 3 janvier 2027)', m4.genre === 'hausse' && m4.avant === 59.99 && m4.montant === 69.99 && m4.datePrel === '2027-01-03', JSON.stringify(m4));
  const m5 = lireMail({id: 'e', sender: 'store@jeux-exemple.com', nom: 'Jeux Exemple', objet: 'Renouvellement de votre abonnement', texte: 'Votre abonnement sera renouvelé automatiquement le 26/11/2026 pour 79,99 €.', date: '2026-11-19T08:00:00Z'});
  ok('Radar : un renouvellement annoncé (26/11/2026, 79,99 €)', m5.genre === 'renouvellement' && m5.datePrel === '2026-11-26' && m5.montant === 79.99, JSON.stringify(m5));
  const m6 = lireMail({id: 'f', sender: 'news@boutique-exemple.fr', nom: 'Boutique', objet: 'Nos offres de la semaine', texte: 'Découvrez nos offres à partir de 9,99 €. Gérer mon abonnement à la lettre.', date: '2026-11-19T08:00:00Z'});
  ok('Radar : une lettre d’information (prix et « abonnement » à la lettre) n’est pas une facture', m6.genre === 'autre' && !m6.sur, JSON.stringify(m6));
  ok('Radar : montants écrits de toutes les façons (1 150,00 € ; €1,234.56 ; EUR 12.50 ; 1.150,00 EUR)', trouverMontant('Mensualité : 1 150,00 €') === 1150 && trouverMontant('Total charged: €1,234.56') === 1234.56 && trouverMontant('Amount EUR 12.50') === 12.5 && trouverMontant('Total : 1.150,00 EUR') === 1150 && montantDe('9.99') === 9.99);
  ok('Radar : pas de date prise au hasard (une référence « 12/2024 » ou un montant « 15.11 € » loin d’un mot de prélèvement)', trouverDate('Facture n° 12/2024, total 15.11 €', J(2026, 10, 1)) === null && trouverDate('Votre prélèvement aura lieu le 5 décembre 2026', J(2026, 10, 1)) === '2026-12-05');
  ok('Radar : catégories (énergie, téléphone, assurance, abonnement) et nom d’un expéditeur « no-reply »', categorie('edf.fr', 'EDF') === 'Logement' && categorie('free-mobile.fr', 'Free Mobile') === 'Télécoms' && categorie('macif.fr', '') === 'Assurances' && categorie('netflix.com', 'Netflix') === 'Abonnements'
    && nomService('no-reply', 'no-reply@mon-operateur.fr') === 'Mon Operateur');
  const m7 = lireMail({id: 'g', sender: 'service@paypal.fr', nom: 'PayPal', objet: "L'échéance de votre Paiement en 4X approche", texte: '| Votre prochaine échéance de 29,55 € EUR sera due le 24 octobre 2026. |\n| Marchand |\n| BOUTIQUE EXEMPLE |', date: '2026-10-20T08:00:00Z'});
  ok('Radar : l’échéance d’un paiement en 4 fois (29,55 € le 24 octobre, marchand lu dans le mail) est un prélèvement ponctuel', m7.genre === 'echeance' && m7.montant === 29.55 && m7.datePrel === '2026-10-24' && m7.service === 'BOUTIQUE EXEMPLE' && m7.cle === 'paypal.fr:boutiqueexemple', JSON.stringify(m7));
  ok('Radar : de l’argent reçu (virement, paiement reçu, remboursement) n’est pas une dépense', ['Vous avez reçu un virement de 1 000,00 €', 'Vous avez reçu un paiement de 3 200,00 EUR', 'Votre remboursement a été effectué : 19,90 €'].every((x) => genre('Notification', x) === 'autre'));
  const ms = lireMail({id: 'h', sender: 'receipts+acct_1@stripe.com', nom: 'Service A', objet: 'Your Service A receipt [#1]', texte: 'Receipt from Service A\nAmount paid\n€16.00\n', date: '2026-11-03T08:00:00Z'});
  ok('Radar : un reçu d’intermédiaire de paiement est rangé au nom du marchand (pas « Stripe »)', ms.genre === 'facture' && ms.montant === 16 && ms.service === 'Service A' && ms.cle === 'stripe.com:servicea', JSON.stringify(ms));
  /* ---------- les dépenses récurrentes trouvées dans les factures ---------- */
  const rel = (dom, service, montant, date, datePrel) => ({id: dom + date, dom, service, montant, date, datePrel: datePrel || null, genre: 'facture'});
  const props = regrouper([rel('energie-exemple.fr', 'Énergie Exemple', 48.2, '2026-08-02', '2026-08-12'), rel('energie-exemple.fr', 'Énergie Exemple', 48.2, '2026-09-02', '2026-09-12'), rel('energie-exemple.fr', 'Énergie Exemple', 48.2, '2026-10-02', '2026-10-12'), rel('energie-exemple.fr', 'Énergie Exemple', 48.2, '2026-11-02', '2026-11-12'),
    rel('jeux-exemple.com', 'Jeux Exemple', 59.99, '2025-11-26'), rel('jeux-exemple.com', 'Jeux Exemple', 79.99, '2026-11-19', '2026-11-26'),
    rel('boutique-exemple.fr', 'Boutique', 12.5, '2026-09-03'), rel('boutique-exemple.fr', 'Boutique', 89.9, '2026-10-03'), rel('boutique-exemple.fr', 'Boutique', 34, '2026-11-03'),
    rel('ancien-exemple.fr', 'Ancien', 9.99, '2026-01-05'), rel('ancien-exemple.fr', 'Ancien', 9.99, '2026-02-05'), rel('ancien-exemple.fr', 'Ancien', 9.99, '2026-03-05')], lundi);
  const relc = (cle, dom, service, montant, date) => ({id: cle + date, dom, cle, service, montant, date, datePrel: null, genre: 'facture'});
  const props2 = regrouper([...['2026-07', '2026-08', '2026-09', '2026-10', '2026-11'].map((m) => relc('stripe.com:servicea', 'stripe.com', 'Service A', 16, m + '-03')), ...['2026-08', '2026-09', '2026-10', '2026-11'].map((m) => relc('stripe.com:serviceb', 'stripe.com', 'Service B', 5, m + '-15')),
    ...['2026-06', '2026-07', '2026-08', '2026-09', '2026-11'].map((m) => relc('tel-exemple.fr', 'tel-exemple.fr', 'Tel Exemple', 15.99, m + '-08')), relc('tel-exemple.fr', 'tel-exemple.fr', 'Tel Exemple', 120, '2026-10-08')], lundi);
  ok('Radar : deux marchands payés par le même intermédiaire font deux dépenses ; un mois exceptionnel (120 € au lieu de 15,99 €) ne change pas le montant habituel',
    props2.filter((p) => p.dom === 'stripe.com').map((p) => p.service + ' ' + p.montant).sort().join() === 'Service A 16,Service B 5' && props2.find((p) => p.service === 'Tel Exemple').montant === 15.99 && !props2.find((p) => p.service === 'Tel Exemple').estime, JSON.stringify(props2.map((p) => [p.service, p.montant, p.estime])));
  const pe = props.find((p) => p.dom === 'energie-exemple.fr'), pj = props.find((p) => p.dom === 'jeux-exemple.com');
  ok('Radar : 4 factures mensuelles → une dépense proposée (le 12 de chaque mois, 48,20 €, depuis 08/2026)', !!pe && pe.rythme === 'mensuel' && pe.jour === 12 && pe.montant === 48.2 && pe.cat === 'Autres' && pe.depuis === '08/2026', JSON.stringify(pe));
  ok('Radar : un abonnement annuel repéré (dernier montant, mois de novembre) ; des achats variables et un service arrêté ne sont pas proposés', !!pj && pj.rythme === 'annuel' && pj.mois === 11 && pj.montant === 79.99 && !props.some((p) => /boutique|ancien/.test(p.dom)), JSON.stringify(props.map((p) => p.dom)));
  /* ---------- le serveur : lecture de départ, Claude pour l'illisible, propositions, réglages, notifications ---------- */
  const FIL = {}, mail = (id, from, nom, objet, texte, date) => { FIL['t' + id] = {id: 't' + id, messages: [{id, threadId: 't' + id, sender: from, addressDisplayNames: [{displayName: nom, emailAddress: from}], subject: objet, plaintextBody: texte, date, labelIds: ['INBOX']}]}; };
  ['2026-08', '2026-09', '2026-10', '2026-11'].forEach((m, i) => mail('ef' + i, 'facturation@energie-exemple.fr', 'Énergie Exemple', 'Votre facture', 'Montant TTC : 48,20 €. Il sera prélevé le 12/' + m.slice(5) + '/' + m.slice(0, 4) + '.', m + '-02T08:00:00Z'));
  ['2026-09', '2026-10', '2026-11'].forEach((m, i) => mail('ob' + i, 'compte@obscur-exemple.fr', 'Obscur', 'Votre document du mois', 'Votre facture est disponible dans votre espace client (pièce jointe).', m + '-07T08:00:00Z'));
  mail('ec', 'info@video-exemple.com', 'Video Exemple', 'Your payment failed', "We couldn't process your payment of €9.99.", '2026-11-20T08:00:00Z');
  const appels = {chercher: [], claude: [], push: []};
  const gmail = {lie: () => true, chercher: async (q) => { appels.chercher.push(q); const m = q.match(/after:(\d{4})\/(\d{2})/); const ids = Object.keys(FIL).filter((k) => (m ? FIL[k].messages[0].date.startsWith(m[1] + '-' + m[2]) : /newer_than/.test(q))); return {threads: ids.map((k) => ({id: k, messages: FIL[k].messages.map((x) => ({id: x.id}))}))}; },
    fil: async (id) => FIL[id]};
  const claude = async (prompt) => { appels.claude.push(prompt); const ids = [...prompt.matchAll(/\[mail (\w+)\]/g)].map((x) => x[1]); return {ok: true, text: 'Voici : ' + JSON.stringify(ids.map((id) => ({id, genre: 'facture', service: 'Obscur', montant: 24.5, date_prelevement: null})))}; };
  let maintenant = Date.parse('2026-11-23T09:00:00Z');
  const push = async (m) => { appels.push.push(m); return [{ok: true}]; };
  const file = path.join(DIR, 'radar.json'), RD = createRadar({file, gmail, claude, push, now: () => maintenant, moisDepart: 4});
  const e0 = (await RD.traiter('GET', '/api/radar', null)).body; await RD.attendre();
  const e1 = RD.etat();
  ok('Radar : la première ouverture lance la lecture de ses mois (un mois à la fois, catégories promotions et réseaux sociaux écartées)', e0.scan && e0.scan.enCours && e1.scan.fini && e1.scan.mois === 4 && appels.chercher.filter((q) => /after:\d{4}\/\d{2}\/01 before:/.test(q)).length === 8 && appels.chercher.every((q) => /-category:promotions/.test(q))
    && appels.chercher.some((q) => /^from:\(energie-exemple\.fr/.test(q) && /newer_than:4m/.test(q)), JSON.stringify([e1.scan, appels.chercher.length]));
  ok('Radar : les factures lisibles par les règles → proposition « Énergie Exemple », 48,20 € le 12 ; l’illisible part à Claude, sans pièce jointe, et donne « Obscur » 24,50 €', e1.propositions.some((p) => p.service === 'Énergie Exemple' && p.montant === 48.2 && p.jour === 12) && e1.propositions.some((p) => p.service === 'Obscur' && p.montant === 24.5)
    && appels.claude.length >= 1 && appels.claude.every((pr) => !/energie-exemple/.test(pr) && /espace client/.test(pr)), JSON.stringify(e1.propositions.map((p) => p.service + ' ' + p.montant)));
  ok('Radar : un paiement échoué de l’historique devient une alerte, sans notification (seulement pour les nouveaux mails)', e1.alertes.some((a) => a.type === 'echec' && a.service === 'Video Exemple' && /mail\.google\.com/.test(a.url)) && appels.push.length === 0);
  const pid = e1.propositions.find((p) => p.service === 'Énergie Exemple').id, pob = e1.propositions.find((p) => p.service === 'Obscur').id;
  let r = await RD.traiter('POST', '/api/radar/proposition', async () => ({id: pid, oui: true, modif: {service: 'Électricité', cat: 'Logement'}}));
  r = await RD.traiter('POST', '/api/radar/proposition', async () => ({id: pob, oui: false}));
  const e2 = r.body;
  ok('Radar : « Ajouter » en fait une dépense fixe (renommée par lui) ; « Pas une dépense fixe » l’écarte pour de bon', e2.fixes.length === 1 && e2.fixes[0].service === 'Électricité' && e2.fixes[0].source === 'mail' && e2.fixes[0].dom === 'energie-exemple.fr' && !e2.propositions.length && RD.brut().refus.includes('obscur-exemple.fr'), JSON.stringify(e2.fixes));
  const bad = await RD.traiter('POST', '/api/radar/set', async () => ({cle: 'fixes', valeur: [{service: '', montant: 'x', jour: 40}]}));
  r = await RD.traiter('POST', '/api/radar/set', async () => ({cle: 'fixes', valeur: e2.fixes.concat([{service: 'Crédit immobilier', cat: 'Logement', montant: '1150', jour: 24, rythme: 'mensuel'}])}));
  await RD.traiter('POST', '/api/radar/set', async () => ({cle: 'revenus', valeur: {jour: 28, avance: true}}));
  ok('Radar : réglages vérifiés (une dépense incomplète est refusée) ; sa mensualité ajoutée par lui est gardée', bad.status === 400 && r.status === 200 && r.body.fixes.length === 2 && r.body.fixes[1].montant === 1150 && r.body.fixes[1].source === 'toi' && r.body.revenus.defaut && !RD.etat().revenus.defaut && RD.etat().revenus.jour === 28, JSON.stringify(bad.body));
  ok('Radar : le fichier est sur le serveur seulement, lisible par lui seul (600)', (fs.statSync(file).mode & 0o777) === 0o600);
  /* la veille à 19 h : lundi 23/11, le crédit part le mardi 24 */
  maintenant = Date.parse('2026-11-23T18:05:00Z'); RD.tic(); await new Promise((z) => setTimeout(z, 50));
  const v = appels.push.find((m) => /^Demain/.test(m.title));
  ok('Radar : à 19 h, la notification de la veille (« Demain : Crédit immobilier, 1 150,00 € », reste à payer d’ici la paie du ven. 27/11), qui ouvre les prélèvements de demain (0.69.0)', !!v && v.title === 'Demain : Crédit immobilier' && /Crédit immobilier : 1\s150,00 €/.test(v.body) && /Reste à payer d’ici ta paie du ven\. 27\/11 : 1\s150,00 €\./.test(v.body) && v.url === '/#voir-radar-veille', JSON.stringify(v));
  RD.tic(); await new Promise((z) => setTimeout(z, 50));
  ok('Radar : une seule notification de la veille par jour', appels.push.filter((m) => /^Demain/.test(m.title)).length === 1);
  await RD.traiter('POST', '/api/radar/set', async () => ({cle: 'notif', valeur: {veille: true, seuil: 2000, echec: true}}));
  ok('Radar : sous le seuil choisi (2 000 €), pas de notification', (await RD.veille()) === null);
  /* chaque matin : un nouveau paiement échoué notifie tout de suite */
  mail('ec2', 'info@video-exemple.com', 'Video Exemple', 'Payment declined', 'Your payment of €9.99 was declined. Update your payment method.', '2026-11-24T05:00:00Z');
  maintenant = Date.parse('2026-11-24T06:00:00Z'); RD.tic(); await RD.attendre(); await new Promise((z) => setTimeout(z, 50));
  ok('Radar : à 6 h 50, un nouveau paiement échoué → notification tout de suite, qui ouvre son alerte (0.69.0)', appels.push.some((m) => m.title === 'Paiement échoué : Video Exemple' && /^\/#voir-radar-a\w+$/.test(m.url) && RD.etat().alertes.some((a) => '/#voir-radar-' + a.id === m.url)), JSON.stringify(appels.push.map((m) => m.title)));
  mail('ech', 'service@paypal.fr', 'PayPal', "L'échéance de votre Paiement en 4X approche", '| Votre prochaine échéance de 29,55 € EUR sera due le 25/11/2026. |\n| Marchand |\n| BOUTIQUE EXEMPLE |', '2026-11-24T05:10:00Z');
  maintenant = Date.parse('2026-11-24T07:00:00Z'); await RD.lireMaintenant(); await RD.traiter('POST', '/api/radar/set', async () => ({cle: 'notif', valeur: {veille: true, seuil: 20, echec: true}}));
  const e3 = RD.etat();
  maintenant = Date.parse('2026-11-24T18:10:00Z'); const v2 = await RD.veille();
  ok('Radar : une échéance de paiement en 4 fois devient un prélèvement ponctuel (À venir), annoncé la veille avec le reste à payer qui le compte', e3.ponctuels.length === 1 && e3.ponctuels[0].montant === 29.55 && e3.avenir.some((v) => v.type === 'echeance' && v.date === '2026-11-25')
    && !!v2 && /BOUTIQUE EXEMPLE : 29,55 €/.test(v2.body) && /d’ici ta paie du ven\. 27\/11 : 29,55 €/.test(v2.body), JSON.stringify([e3.ponctuels, v2 && v2.body]));
  const RD2 = createRadar({file, gmail, claude, push, now: () => maintenant, moisDepart: 4});
  ok('Radar : tout est relu après un redémarrage (dépenses, paie, réglages)', RD2.etat().fixes.length === 2 && RD2.etat().revenus.jour === 28 && RD2.etat().notif.seuil === 20 && RD2.etat().ponctuels.length === 1);
  /* 0.46.0 : Google limitait la lecture (« Quota exceeded … Units per minute per user ») et la lecture de départ s'arrêtait */
  { let horloge = 0; const attentes = [], vu = {pause: ''}, appelsT = [];
    const FIL2 = {}; ['2026-08', '2026-09', '2026-10', '2026-11'].forEach((m, i) => { FIL2['q' + i] = {id: 'q' + i, messages: [{id: 'qm' + i, threadId: 'q' + i, sender: 'facturation@eau-exemple.fr', addressDisplayNames: [{displayName: 'Eau Exemple', emailAddress: 'facturation@eau-exemple.fr'}], subject: 'Votre facture', plaintextBody: 'Montant TTC : 21,30 €. Il sera prélevé le 6/' + m.slice(5) + '/' + m.slice(0, 4) + '.', date: m + '-02T08:00:00Z', labelIds: ['INBOX']}]}; });
    let refus = 1;
    const g2 = {lie: () => true,
      chercher: async (q) => { appelsT.push(horloge); if (refus-- > 0) throw new Error("Quota exceeded for quota metric 'Total Query Cost' and limit 'Units per minute per user' of service 'gmail.googleapis.com'");
        const m = q.match(/after:(\d{4})\/(\d{2})/); if (!m) return {threads: []}; return {threads: Object.keys(FIL2).filter((k) => FIL2[k].messages[0].date.startsWith(m[1] + '-' + m[2])).map((k) => ({id: k, historyId: 'h' + k}))}; },
      fil: async (id) => { appelsT.push(horloge); return FIL2[id]; }};
    const f2 = path.join(DIR, 'radar2.json');
    const RQ = createRadar({file: f2, gmail: g2, now: () => Date.parse('2026-11-23T09:00:00Z'), moisDepart: 4, budget: 30, horloge: () => horloge, pauseQuota: 65000,
      attente: async (ms) => { attentes.push(ms); if (ms === 65000) vu.pause = RQ.brut().scan.pause; horloge += ms; }});
    await RQ.traiter('GET', '/api/radar', null); await RQ.attendre();
    const e = RQ.etat(), fenetre = appelsT.every((t) => appelsT.filter((u) => u > t - 60000 && u <= t).length * 10 <= 30);
    ok('Radar : une limite de Google atteinte → une minute de pause annoncée en français, puis la lecture reprend et finit', attentes.includes(65000) && /Google limite les lectures par minute/.test(vu.pause) && !!e.scan.fini && !e.scan.erreur && e.propositions.some((x) => x.service === 'Eau Exemple' && x.montant === 21.3), JSON.stringify([attentes, vu, e.scan]));
    ok('Radar : jamais plus que le budget de Gmail sur une minute glissante (30 unités ici, 4 000 en service)', fenetre && attentes.filter((ms) => ms !== 65000).length >= 1, JSON.stringify(appelsT));
    const n0 = appelsT.length; await RQ.lireMaintenant();
    ok('Radar : un fil déjà lu et inchangé n’est pas relu (seules les listes du jour sont demandées : objet, phrases de prélèvement, fournisseurs connus)', appelsT.length - n0 === 3, (appelsT.length - n0) + ' appels');
    /* une lecture interrompue reprend au mois où elle s'était arrêtée ; un ancien message anglais de Google est montré en français */
    fs.writeFileSync(path.join(DIR, 'radar3.json'), JSON.stringify({version: 7, scan: {enCours: false, debut: 0, mois: 2, total: 4, lus: 5, fini: null, erreur: "Quota exceeded for quota metric 'Total Query Cost'"}}));
    const qs = [], RR = createRadar({file: path.join(DIR, 'radar3.json'), gmail: {lie: () => true, chercher: async (q) => { qs.push(q); return {threads: []}; }, fil: async () => ({messages: []})}, now: () => Date.parse('2026-11-23T09:00:00Z'), moisDepart: 4});
    const msg = RR.etat().scan.erreur; await RR.traiter('GET', '/api/radar', null); await RR.attendre();
    ok('Radar : la lecture interrompue reprend au mois suivant (2 mois restants sur 4), puis cherche ses contrats (0.66.0) ; l’ancien message de Google est traduit', qs.length === 5 && /after:2026\/10\/01/.test(qs[0]) && /^has:attachment filename:pdf .*newer_than:4y$/.test(qs[4]) && RR.etat().scan.fini && /Google a limité la lecture de tes mails/.test(msg), JSON.stringify([qs, msg])); }
  /* 0.49.0 (« les dépenses relevées n'ont pas de sens ») : des achats fréquents n'en sont pas ; une facture sans montant compte ; le jour annoncé d'abord */
  { const rr = (cle, service, montant, date, datePrel) => ({id: cle + date + Math.random(), dom: cle, cle, service, montant, date, datePrel: datePrel || null, genre: 'facture'});
    const pp = regrouper([...['2026-08', '2026-09', '2026-10', '2026-11'].map((m) => rr('creche-exemple.fr', 'Crèche Exemple', null, m + '-01')),
      ...['2026-08', '2026-09', '2026-10', '2026-11'].flatMap((m) => ['-03', '-12', '-21'].map((d) => rr('jeu-exemple.com', 'Jeu Exemple', 9.99, m + d))),
      ...['2026-08', '2026-09', '2026-10', '2026-11'].map((m) => rr('tel2-exemple.fr', 'Tel Deux', 23.99, m + '-29', (m === '2026-11' ? '2026-12' : m.slice(0, 5) + String(+m.slice(5) + 1).padStart(2, '0')) + '-09')),
      ...['2026-08', '2026-09', '2026-10', '2026-11'].map((m) => rr('energie2-exemple.fr', 'Énergie Deux', 62.88, m + '-09'))], lundi);
    const pc = pp.find((x) => x.service === 'Crèche Exemple'), pt = pp.find((x) => x.service === 'Tel Deux'), pn = pp.find((x) => x.service === 'Énergie Deux');
    ok('Radar : une facture dont le montant n’est que dans la pièce jointe → dépense proposée « montant à compléter », vers le 11 (facture du 1er + 10 jours, le délai habituel de ses autres factures, 0.56.0)', !!pc && pc.montant === null && pc.jour === 11 && pc.jourApprox === true && pc.decalage === 10, JSON.stringify(pc));
    const seule = regrouper(['2026-08', '2026-09', '2026-10', '2026-11'].map((m) => rr('creche-exemple.fr', 'Crèche Exemple', null, m + '-01')), lundi)[0];
    ok('Radar 0.56 : sans au moins 3 factures datées pour apprendre le délai, le jour reste celui du mail (vers le 1er)', !!seule && seule.jour === 1 && seule.jourApprox === true && !seule.decalage, JSON.stringify(seule));
    ok('Radar : des achats plusieurs fois par mois (3 reçus de jeu par mois) ne font pas une dépense fixe', !pp.some((x) => x.service === 'Jeu Exemple'), JSON.stringify(pp.map((x) => x.service)));
    ok('Radar : le jour annoncé (« prélevé le 9 ») passe avant le jour d’arrivée du mail (le 29) ; sans jour annoncé, « vers le 19 » (facture du 9 + le délai habituel de 10 jours)', !!pt && pt.jour === 9 && !pt.jourApprox && !!pn && pn.jour === 19 && pn.jourApprox === true, JSON.stringify([pt, pn]));
    const pn2 = regrouper([rr('communication-navigo.fr', 'Navigo Liberté + sur passe', 64.88, '2026-09-08', '2026-09-15'), rr('communication-navigo.fr', 'Navigo Liberté + sur passe', 58.10, '2026-10-08', '2026-10-15'), rr('iledefrance-mobilites.fr', 'Navigo Liberté + sur passe', 61.20, '2026-11-08', '2026-11-15')], lundi);
    ok('Radar : un même service qui écrit depuis deux adresses reste une seule dépense (le 15, 3 mois)', pn2.length === 1 && pn2[0].jour === 15 && pn2[0].preuves === 3, JSON.stringify(pn2));
    ok('Radar : un achat, une livraison ou une notification (« vous avez reçu un message ») n’est pas une facture ; une facture de commande, si', genre('Votre commande n° 123 est expédiée', 'Total : 39,90 €') === 'autre' && genre('Vous avez reçu un message', 'Votre conseiller vous a écrit.') === 'autre' && genre('Votre facture pour la commande 123', 'Montant : 39,90 €') === 'facture');
    /* une facture que ni les règles ni Claude ne chiffrent reste comptée */
    const F3 = {}; ['2026-09', '2026-10', '2026-11'].forEach((m, i) => { F3['c' + i] = {id: 'c' + i, messages: [{id: 'cm' + i, threadId: 'c' + i, sender: 'noreply@creche-exemple.fr', addressDisplayNames: [{displayName: 'Crèche Exemple', emailAddress: 'noreply@creche-exemple.fr'}], subject: 'Votre FACTURE n° 4311-' + i, plaintextBody: 'Bonjour,\nVeuillez trouver ci-joint votre facture.', date: m + '-01T11:00:00Z', labelIds: ['INBOX']}]}; });
    const RC = createRadar({file: path.join(DIR, 'radar4.json'), gmail: {lie: () => true, chercher: async (q) => { const m = q.match(/after:(\d{4})\/(\d{2})/); return {threads: Object.keys(F3).filter((k) => m && F3[k].messages[0].date.startsWith(m[1] + '-' + m[2])).map((k) => ({id: k}))}; }, fil: async (id) => F3[id]},
      claude: async (prompt) => ({ok: true, text: JSON.stringify([...prompt.matchAll(/\[mail (\w+)\]/g)].map((x) => ({id: x[1], genre: 'facture', service: 'Crèche Exemple', montant: null})))}), now: () => Date.parse('2026-11-23T09:00:00Z'), moisDepart: 4});
    await RC.traiter('GET', '/api/radar', null); await RC.attendre();
    const ec = RC.etat().propositions.find((x) => x.service === 'Crèche Exemple');
    ok('Radar : une facture sans montant, ni pour les règles ni pour Claude, est gardée et proposée « à compléter »', !!ec && ec.montant === null, JSON.stringify(RC.etat().propositions));
    /* la lecture d'avant 0.49.0 est oubliée (relevés, propositions), ses dépenses validées, sa paie et ses refus restent */
    fs.writeFileSync(path.join(DIR, 'radar5.json'), JSON.stringify({fixes: [{id: 'f1', service: 'Crédit', montant: 900, jour: 5, rythme: 'mensuel', source: 'toi'}], revenus: {jour: 27, avance: true}, refus: ['x.fr'], releves: [{id: 'r', dom: 'x.fr', montant: 1, date: '2026-11-01', genre: 'facture'}], propositions: [{id: 'p1', service: 'Bruit'}], scan: {fini: 1}}));
    const RV = createRadar({file: path.join(DIR, 'radar5.json'), gmail: {lie: () => false}, now: () => Date.parse('2026-11-23T09:00:00Z')}), bv = RV.brut();
    ok('Radar : la lecture faite avec les anciennes règles est refaite (relevés et propositions oubliés) ; dépenses, paie et refus gardés', !bv.releves.length && !bv.propositions.length && !bv.scan && bv.fixes.length === 1 && bv.revenus.jour === 27 && bv.refus.includes('x.fr') && bv.version === 7); }
  /* 0.50.0 : catégories enfants et impôts ; la proposition montre son dernier mail */
  ok('Radar : catégories « Enfants » (crèche, couches) et « Impôts » (DGFiP)', categorie('creche-exemple.fr', 'Crèche Les Lutins') === 'Enfants' && categorie('couches-exemple.fr', 'Couches Exemple') === 'Enfants' && categorie('dgfip.finances.gouv.fr', '') === 'Impôts');
  { const px = regrouper(['2026-09', '2026-10', '2026-11'].map((m) => ({id: 'x' + m, fil: 'f' + m, objet: 'Votre facture de ' + m, dom: 'tel3-exemple.fr', cle: 'tel3-exemple.fr', service: 'Tel Trois', montant: 9.99, date: m + '-05', datePrel: null, genre: 'facture'})), lundi)[0];
    ok('Radar : une dépense proposée garde son dernier mail (objet, date, lien vers Gmail)', !!px && px.exemple.objet === 'Votre facture de 2026-11' && px.exemple.date === '2026-11-05' && /#all\/f2026-11$/.test(px.exemple.url), JSON.stringify(px && px.exemple)); }
  /* 0.51.0 : règles revues sur une vraie boîte (mails réécrits ici, noms et montants inventés) */
  { ok('Radar 0.51 : « n’a pas fonctionné » (apostrophe typographique) et « erreur de paiement » = paiement échoué', genre('Oups : erreur de paiement', 'Le renouvellement de votre abonnement n’a pas fonctionné en raison d’une protection de votre carte.') === 'echec');
    ok('Radar 0.51 : « modification de votre abonnement » (la date d’une livraison) n’est pas une hausse ; un reçu fiscal de dons n’est pas une facture', genre('Modification de votre abonnement - la date de votre prochain départ', 'Nouveau départ prévu le : 12/12/2026') === 'autre' && genre('Téléchargez le reçu fiscal de vos dons 2025', 'Merci pour votre soutien régulier') === 'autre');
    ok('Radar 0.51 : un essai sans moyen de paiement enregistré se termine sans rien prélever (pas d’alerte) ; avec carte, il reste une alerte', genre('Your Pro free trial is ending soon', 'Your free trial will end on Friday, December 4th. Add a payment method now.') === 'autre' && genre('Votre essai gratuit se termine', 'Votre essai gratuit se termine le 30/11 : votre carte sera débitée de 9,99 €.') === 'essai');
    ok('Radar 0.51 : dates anglaises « will end on Friday, December 4th » et « 5 December 2026 »', trouverDate('Your free trial will end on Friday, December 4th.', J(2026, 11, 1)) === '2026-12-04' && trouverDate('Your plan renews on 5 December 2026.', J(2026, 10, 20)) === '2026-12-05');
    ok('Radar 0.51 : « Espace Client Opérateur » devient « Opérateur » ; un expéditeur des impôts garde son service (finances.gouv.fr, pas gouv.fr)', nomService('Espace Client Opérateur Exemple', 'x@op-exemple.fr') === 'Opérateur Exemple' && domaine('a@dgfip.finances.gouv.fr') === 'finances.gouv.fr' && domaine('b@info.swile.co') === 'swile.co' && domaine('c@mail.exemple.co.uk') === 'exemple.co.uk');
    const tab = lireMail({id: 'k1', sender: 'conseiller@paiement-exemple.fr', nom: 'Paiement Exemple', objet: 'Consultez l’échéancier de vos achats financés', date: '2026-11-03',
      texte: "Suite à votre achat en 4 fois par carte bancaire sur le site BOUTIQUE réalisé le 02/11/2026 d'un montant de 120,00 €, nous vous informons du prélèvement de votre 1ère échéance :\n| MONTANT | DATE DE PRÉLÈVEMENT(1) |\n| 30,00 € | 05/11/2026 |\n| 30,00 € | 05/12/2026 |\n| 30,00 € | 05/01/2027 |\n| 30,00 € | 05/02/2027 |\nTOTAL À PAYER : 120,00 € dont 0,00 € de frais\n(2) Le saviez-vous : tout impayé peut engendrer une indemnité de retard de 8 % ?"});
    ok('Radar 0.51 : un échéancier en tableau (4 × 30 €) est lu en entier ; la mention « tout impayé peut engendrer… » n’en fait pas un paiement échoué', tab.genre === 'echeance' && tab.fois === 4 && JSON.stringify(tab.echeances) === JSON.stringify(['2026-11-05', '2026-12-05', '2027-01-05', '2027-02-05'].map((date) => ({date, montant: 30}))), JSON.stringify(tab));
    const pp4 = lireMail({id: 'k2', sender: 'service@paypal.fr', nom: 'PayPal', objet: 'Votre Paiement en 4X est prêt', date: '2026-11-03',
      texte: "| Votre achat de 80,00 € EUR auprès de BOUTIQUE EXEMPLE a été divisé en 4 échéances. |\n| * 20,00 € EUR dus aujourd'hui * 20,00 € EUR le 3 décembre 2026 * 20,00 € EUR le 2 janvier 2027 * 20,00 € EUR le 1 février 2027 |"});
    const fe = lireMail({id: 'k5', sender: 'factures@energie-exemple.fr', nom: 'Énergie Exemple', objet: 'Votre facture', date: '2026-11-20', texte: 'Montant : 45,00 € à régler le 15/12/2026. Rappel : 12,00 € réglés le 15/11/2026. Date d’échéance indiquée sur la facture.'});
    ok('Radar 0.51 : une facture qui cite deux montants datés et sa « date d’échéance » reste une facture (pas un échéancier)', fe.genre === 'facture' && !fe.echeances && fe.montant === 45, JSON.stringify(fe));
    ok('Radar 0.51 : « divisé en 4 échéances » (aujourd’hui, puis 3 dates) : 4 échéances de 20 €, chez le marchand nommé (pas « PayPal »)', pp4.genre === 'echeance' && pp4.fois === 4 && pp4.service === 'BOUTIQUE EXEMPLE' && pp4.echeances.length === 4 && pp4.echeances[0].date === '2026-11-03' && pp4.echeances[3].date === '2027-02-01', JSON.stringify(pp4));
    ok('Radar 0.51 : une facture « dont 144,00 € de supplément ponctuel » garde sa part habituelle ; un refus de titres-restaurant n’est pas un abonnement en échec',
      lireMail({id: 'k3', sender: 'noreply@tel-exemple.fr', objet: 'Comprendre votre supplément', texte: 'Montant total de votre facture : 160,00 € Dont 144,00 € de supplément ponctuel', date: '2026-10-08'}).hors === 144
      && lireMail({id: 'k4', sender: 'hello@info.swile.co', nom: 'Swile', objet: 'Votre paiement a échoué', texte: 'Votre paiement de 8 € a échoué car il ne reste que 0 € sur votre compte.', date: '2026-11-20'}).genre === 'autre');
    /* une facture prélevée chaque mois au montant qui change (transports au trajet) : proposée, estimée ; des achats sans prélèvement annoncé : non */
    const rv = (cle, montant, date, datePrel, hors) => ({id: cle + date, dom: cle, cle, service: cle.split('.')[0], montant, date, datePrel, genre: 'facture', ...(hors ? {hors} : {})});
    const pv = regrouper([rv('transport-exemple.fr', 21.1, '2026-09-08', '2026-09-15'), rv('transport-exemple.fr', 63.4, '2026-10-08', '2026-10-15'), rv('transport-exemple.fr', 47.8, '2026-11-08', '2026-11-16'),
      rv('achats-exemple.fr', 21.1, '2026-09-08', null), rv('achats-exemple.fr', 63.4, '2026-10-09', null), rv('achats-exemple.fr', 47.8, '2026-11-07', null),
      rv('tel-exemple.fr', 160, '2026-09-08', null, 144), rv('tel-exemple.fr', 160, '2026-09-12', '2026-09-18'), rv('tel-exemple.fr', 16, '2026-10-12', '2026-10-18'), rv('tel-exemple.fr', 16.2, '2026-11-12', '2026-11-18')], J(2026, 10, 23));
    const vt = pv.find((x) => x.cle === 'transport-exemple.fr'), vtel = pv.find((x) => x.cle === 'tel-exemple.fr');
    ok('Radar 0.51 : transports au trajet (21,10 / 63,40 / 47,80 €, prélevés le 15) proposés « environ 47,80 € », variables ; les mêmes montants sans prélèvement annoncé, non', !!vt && vt.montant === 47.8 && vt.variable && vt.estime && vt.jour === 15 && !pv.some((x) => x.cle === 'achats-exemple.fr'), JSON.stringify(pv));
    ok('Radar 0.51 : un mois gonflé par un supplément expliqué (160 € dont 144 €) compte pour sa part habituelle : téléphone proposé à 16,20 €, non variable', !!vtel && vtel.montant === 16.2 && !vtel.variable, JSON.stringify(vtel));
    /* le calendrier : une dépense qui commence plus tard ; la facture du mois connue */
    const oc = occurrences({service: 'Impôts exemple', montant: 100, jour: 15, rythme: 'mensuel', debut: '2027-01-15'}, J(2026, 10, 23), J(2027, 1, 28)).map((o) => ymd(o.le));
    const rp = resteA([{service: 'Tel', montant: 16, jour: 26, rythme: 'mensuel', prochain: {date: '2026-11-26', montant: 160}}], {jour: 28, avance: true}, J(2026, 10, 23), 'mois');
    ok('Radar 0.51 : une dépense qui commence en janvier ne compte pas avant (15/01 et 15/02 seulement) ; la facture du mois annoncée (160 €) remplace l’habituel (16 €)', JSON.stringify(oc) === '["2027-01-15","2027-02-15"]' && rp.total === 160 && rp.liste[0].f.exact === true, JSON.stringify([oc, rp.total]));
    /* de bout en bout, dans le serveur : échéancier, rappel et échéance déjà payée ; impôts mensualisés ; facture du mois d'une dépense connue ; faux échecs */
    const F5 = {}, m5 = (id, from, nom, objet, texte, date) => { F5['t' + id] = {id: 't' + id, messages: [{id, threadId: 't' + id, sender: from, addressDisplayNames: [{displayName: nom, emailAddress: from}], subject: objet, plaintextBody: texte, date: date + 'T08:00:00Z', labelIds: []}]}; };
    m5('a1', 'service@paypal.fr', 'PayPal', 'Votre Paiement en 4X est prêt', "Votre achat de 80,00 € EUR auprès de BOUTIQUE EXEMPLE a été divisé en 4 échéances. * 20,00 € EUR dus aujourd'hui * 20,00 € EUR le 3 décembre 2026 * 20,00 € EUR le 2 janvier 2027 * 20,00 € EUR le 1 février 2027", '2026-11-03');
    m5('a2', 'service@paypal.fr', 'PayPal', 'L’échéance de votre Paiement en 4X approche', 'Votre prochaine échéance de 20,00 € EUR sera due le 3 décembre 2026, auprès de BOUTIQUE EXEMPLE.', '2026-11-22');
    m5('a3', 'service@paypal.fr', 'PayPal', 'Confirmation de votre Paiement en 4X', 'Vous avez effectué un paiement de 15,00 € EUR pour votre Paiement en 4X auprès de MAGASIN. Le paiement a été débité de votre carte le 23 novembre 2026.', '2026-11-23');
    m5('a4', 'ne-pas-repondre@dgfip.finances.gouv.fr', 'Direction générale des Finances publiques', 'ADHÉSION AU PRÉLÈVEMENT MENSUEL : TAXES FONCIÈRES', "Type de prélèvement | Prélèvement mensuel\nType d'impôt | Taxes foncières\nDate de premier prélèvement | 15 janvier 2027", '2026-11-02');
    m5('a5', 'noreply@tel-exemple.fr', 'Tel Exemple', 'Votre facture est arrivée', "Votre facture du 20/11/2026 d'un montant de 160,00 € est arrivée. Ce montant sera prélevé le 28/11/2026.", '2026-11-20');
    m5('a6', 'conseiller@paiement-exemple.fr', 'Paiement Exemple', 'Consultez l’échéancier de vos achats', 'Votre achat en 4 fois : | 30,00 € | 05/11/2026 | | 30,00 € | 05/12/2026 | (2) Tout impayé peut engendrer une indemnité de retard.', '2026-11-04');
    m5('a7', 'hello@info.swile.co', 'Swile', 'Échec de paiement chez Boulangerie', 'Vos titres-resto ne fonctionnent pas les dimanches. Votre paiement a échoué.', '2026-11-22');
    const pushs5 = [], R5 = createRadar({file: path.join(DIR, 'radar7.json'), gmail: {lie: () => true, chercher: async () => ({threads: Object.values(F5).map((x) => ({id: x.id}))}), fil: async (id) => F5[id]},
      now: () => Date.parse('2026-11-23T09:00:00Z'), moisDepart: 1, push: async (m) => { pushs5.push(m); return []; }});
    R5.regler('fixes', [{id: 'f1', service: 'Tel Exemple', cat: 'Télécoms', montant: 16, jour: 28, rythme: 'mensuel', source: 'mail', dom: 'tel-exemple.fr', cle: 'tel-exemple.fr'}]);
    await R5.traiter('GET', '/api/radar', null); await R5.attendre();
    const e5 = R5.etat(), pc5 = e5.ponctuels.map((x) => x.date + ' ' + x.service + ' ' + x.montant), tf = e5.propositions.find((x) => x.service === 'Taxe foncière');
    ok('Radar 0.51 (serveur) : l’échéancier donne ses 3 échéances à venir, le rappel n’en ajoute pas, l’échéance déjà débitée aujourd’hui ne compte pas ; plus 30 € le 05/12 de l’autre échéancier',
      JSON.stringify(pc5) === JSON.stringify(['2026-12-03 Paiement en 4 fois : BOUTIQUE EXEMPLE 20', '2026-12-05 Paiement en 4 fois : Paiement Exemple 30', '2027-01-02 Paiement en 4 fois : BOUTIQUE EXEMPLE 20', '2027-02-01 Paiement en 4 fois : BOUTIQUE EXEMPLE 20']), JSON.stringify(pc5));
    ok('Radar 0.51 (serveur) : l’adhésion au prélèvement mensuel des impôts est proposée tout de suite : Taxe foncière, le 15, à partir du 15/01/2027, montant à compléter, catégorie Impôts', !!tf && tf.debut === '2027-01-15' && tf.jour === 15 && tf.montant === null && tf.cat === 'Impôts' && /échéancier/.test(tf.aide), JSON.stringify(tf));
    ok('Radar 0.51 (serveur) : la facture du mois d’une dépense fixe (160 € le 28/11) remplace l’habituel dans le reste à payer', JSON.stringify(R5.brut().fixes[0].prochain) === '{"date":"2026-11-28","montant":160}' && resteA(R5.brut().fixes, {jour: 28, avance: true}, J(2026, 10, 23), 'mois').total === 160, JSON.stringify(R5.brut().fixes[0]));
    ok('Radar 0.51 (serveur) : aucune alerte « paiement échoué » (ni la mention légale, ni les titres-restaurant), aucune notification', !e5.alertes.some((a) => a.type === 'echec') && !pushs5.length, JSON.stringify(e5.alertes));
    R5.regler('fixes', R5.brut().fixes.concat([{service: 'Impôts', montant: 90, jour: 15, rythme: 'mensuel', debut: '2027-01-15'}]));
    ok('Radar 0.51 (serveur) : la page renvoie les dépenses : la facture du mois et le début sont gardés', !!R5.brut().fixes[0].prochain && R5.brut().fixes[1].debut === '2027-01-15'); }
  { const b = (s) => Buffer.from(s, 'utf8').toString('base64');
    const tx = textOf({mimeType: 'multipart/alternative', parts: [{mimeType: 'text/plain', body: {data: b('Votre client de messagerie ne prend pas en charge le format HTML.')}}, {mimeType: 'text/html', body: {data: b('<html><head><style>td{color:red}</style></head><body><table><tr><td>Montant</td><td>4,50&nbsp;&euro;</td></tr></table><p>Merci &amp; &#224; bient&ocirc;t</p></body></html>')}}]});
    ok('Mails 0.51 : une partie texte qui renvoie au HTML est remplacée par le HTML lu (sans styles, entités traduites, cases séparées)', /Montant \| 4,50 € \|/.test(tx) && /Merci & à bientôt/.test(tx) && !/color/.test(tx), JSON.stringify(tx));
    const tx2 = textOf({mimeType: 'multipart/alternative', parts: [{mimeType: 'text/plain', body: {data: b('Bonjour, votre facture de 12,00 € est disponible. Version HTML : voir en ligne.')}}, {mimeType: 'text/html', body: {data: b('<p>autre</p>')}}]});
    ok('Mails 0.51 : une vraie partie texte reste la partie texte', /12,00 €/.test(tx2), tx2); }
  /* 0.52.0 : les PDF des factures lus sur le serveur, sans IA (factures inventées : l'une produite par Chromium, l'autre écrite lettre par lettre
     comme le logiciel d'une crèche, en Courier et en Helvetica sans largeurs) ; la paie « entre le 5 et le 10 » */
  { const chrome = texteDePdf(fs.readFileSync(new URL('./fixtures/facture-exemple.pdf', import.meta.url)));
    ok('PDF 0.52 : une facture produite par Chromium (police composée, table ToUnicode) se lit, lignes et montants intacts', /Total à payer : 412,50 €/.test(chrome) && /Facture n° 2026-11 du 05\/11\/2026/.test(chrome) && /Prélèvement le 10\/11\/2026/.test(chrome), JSON.stringify(chrome));
    ok('PDF 0.52 : le montant retenu est celui « à payer » (pas une ligne de la facture), la date celle du prélèvement', montantPdf(chrome) === 412.5 && trouverDate(chrome, J(2026, 10, 5)) === '2026-11-10');
    const HV = {M: 833, o: 556, n: 556, t: 278, a: 556, ' ': 278, '\xe0': 556, r: 333, '\xe9': 556, g: 556, l: 222, e: 556, ':': 278, '2': 556, '6': 556, '8': 556, ',': 278, '4': 556, '0': 556, '\x80': 556};
    const pdfMain = (lignes) => {   /* lignes : [police, taille, texte (octets WinAnsi)] ; chaque lettre placée par « (x)' avance 0 Td » */
      let c = 'BT /F1 12 Tf ET\n', y = 700;
      for (const [f, z, tx] of lignes) { c += 'BT /' + f + ' ' + z + ' Tf ET\nBT 60 ' + y + ' Td '; for (const ch of tx) c += '(' + (ch === '(' || ch === ')' || ch === '\\' ? '\\' + ch : ch) + ")' " + ((f === 'F1' ? 600 : HV[ch] || 556) * z / 1000).toFixed(2) + ' 0 Td '; c += 'ET\n'; y -= 20; }
      const flux = zlib.deflateSync(Buffer.from(c, 'latin1')), o = [];
      o.push('1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj', '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
        '3 0 obj << /Type /Page /Parent 2 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> /Contents 4 0 R >> endobj');
      const debut = '%PDF-1.4\n' + o.join('\n') + '\n4 0 obj << /Length ' + flux.length + ' /Filter /FlateDecode >>\nstream\n';
      const fin = '\nendstream\nendobj\n5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >> endobj\n6 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n';
      return Buffer.concat([Buffer.from(debut, 'latin1'), flux, Buffer.from(fin, 'latin1')]);
    };
    const main = texteDePdf(pdfMain([['F1', 12, 'Facture de novembre'], ['F2', 12, 'Montant \xe0 r\xe9gler : 268,40 \x80'], ['F1', 10, 'Ech\xe9ance : 15/12/2026']]));
    ok('PDF 0.52 : une facture écrite lettre par lettre (polices standard sans largeurs) se lit sans blancs inventés (« Montant », pas « M ontant »)', /Montant à régler : 268,40 €/.test(main) && /Echéance : 15\/12\/2026/.test(main) && montantPdf(main) === 268.4, JSON.stringify(main));
    ok('PDF 0.52 : un fichier qui n’est pas un PDF, ou un PDF chiffré, ne donne rien (pas d’erreur)', texteDePdf(Buffer.from('bonjour')) === '' && texteDePdf(Buffer.from('%PDF-1.4\n1 0 obj << >> endobj\ntrailer << /Encrypt 9 0 R >>\n%%EOF')) === '');
    /* de bout en bout : 3 factures mensuelles de crèche, montant seulement dans le PDF → proposées avec leur montant et leur jour, sans Claude */
    const F6 = {}, pjs = {};
    ['09', '10', '11'].forEach((mm, i) => { const id = 'pf' + i; pjs[id] = pdfMain([['F2', 12, 'Montant \xe0 r\xe9gler : 268,40 \x80'], ['F1', 10, 'Ech\xe9ance : 05/' + mm + '/2026']]).toString('base64').replace(/\+/g, '-').replace(/\//g, '_');
      F6['t' + id] = {id: 't' + id, messages: [{id, threadId: 't' + id, sender: 'noreply@creche-exemple.fr', addressDisplayNames: [{displayName: 'Crèche Exemple', emailAddress: 'noreply@creche-exemple.fr'}], subject: 'Votre facture', plaintextBody: 'Veuillez trouver ci-joint votre facture.', date: '2026-' + mm + '-01T08:00:00Z', labelIds: [], attachments: [{filename: 'facture.pdf', mimeType: 'application/pdf', size: 900, attachmentId: 'a' + id}]}]}; });
    let appelsClaude = 0; const appelsPj = [];
    const R6 = createRadar({file: path.join(DIR, 'radar8.json'), gmail: {lie: () => true, chercher: async () => ({threads: Object.values(F6).map((x) => ({id: x.id}))}), fil: async (id) => F6[id], pj: async (mid, aid) => { appelsPj.push(mid + '/' + aid); return {data: pjs[mid]}; }},
      claude: async () => { appelsClaude++; return {ok: false, error: 'non'}; }, now: () => Date.parse('2026-11-23T09:00:00Z'), moisDepart: 1});
    await R6.traiter('GET', '/api/radar', null); await R6.attendre();
    const p6 = R6.etat().propositions.find((x) => x.cle === 'creche-exemple.fr');
    ok('Radar 0.52 (serveur) : 3 factures dont le montant n’est que dans le PDF → proposée à 268,40 € le 5, lue dans les PDF, sans Claude', !!p6 && p6.montant === 268.4 && p6.jour === 5 && !p6.jourApprox && appelsPj.length === 3 && appelsClaude === 0 && R6.brut().scan.pdf === 3, JSON.stringify([p6, appelsPj.length, appelsClaude]));
    /* 0.66.0 (sa remarque du 22/11/2026, données inventées) : ce qui est vraiment prélevé, écrit dans l'échéancier d'un appel de charges,
       l'emporte sur « montant de l'appel » ; un relevé annuel « reporté sur votre appel » n'est pas un prélèvement ; le tableau des cotisations
       d'un contrat donne le montant de chaque mois */
    { const appel = 'APPEL PREVISIONNEL Période du 01/01/2027 au 31/03/2027 Montant de l\'appel de fonds400,00€ ALUR31,93 ECHEANCIER DES PRELEVEMENTS Id. Créancier SEPA FR00ZZZ000000 Votre RUM 2023000LeMONTANTLeMONTANTPAR PRELEVEMENT10/01/2027431.93Sur votre compte BANQUE EXEMPLE Solde au 01/12/2026546.22';
      ok('Radar 0.66 : l’échéancier des prélèvements d’un appel de charges donne la date et le montant prélevés (431,93 €, pas l’appel de 400,00 € ni le solde)', JSON.stringify(prelevementsPdf(appel)) === JSON.stringify([{date: '2027-01-10', montant: 431.93}]) && montantPdf(appel) !== 431.93, JSON.stringify(prelevementsPdf(appel)));
      ok('Radar 0.66 : prélevé en trois fois (« 10/01/2027 143,98 10/02/2027 143,98 10/03/2027 143,97 ») : trois prélèvements ; un solde daté sans « prélèvement » : rien',
        prelevementsPdf('PAR PRELEVEMENT 10/01/2027 143,98 10/02/2027 143,98 10/03/2027 143,97 Sur votre compte').length === 3 && prelevementsPdf('Solde au 01/12/2026 546,22 € Appel 400,00 €').length === 0);
      ok('Radar 0.66 : un relevé de charges annuel dont le solde « sera reporté sur votre appel de fonds » n’est pas un prélèvement ; l’appel l’est',
        genre('Votre relevé de charges annuel', 'Il fait suite à l\'approbation des comptes. Ce montant sera reporté sur votre appel de fonds du 3ème trimestre.') === 'autre' && genre('Votre appel de charges du 1er trimestre', 'Nous vous prions de trouver votre appel de charges du trimestre.') === 'facture');
      /* un contrat : 15 mois de cotisations (frais de dossier le premier mois, cotisation d'association en septembre, baisse en octobre) */
      const lignes = [['2025-09', 61.2], ...['10', '11', '12'].map((m) => ['2025-' + m, 31.2]), ...['01', '02', '03', '04', '05', '06', '07'].map((m) => ['2026-' + m, 31.2]), ['2026-08', 32.5], ['2026-09', 35.9], ['2026-10', 30.9], ['2026-11', 30.9]];
      const tableau = 'Cotisations\nPériodes\nDate Paiement\nTotal\nDébut\nFin\n' + lignes.map(([k, v]) => '02/' + k.slice(5) + '/' + k.slice(0, 4) + '\n01/' + String(+k.slice(5) % 12 + 1).padStart(2, '0') + '/' + (+k.slice(5) === 12 ? +k.slice(0, 4) + 1 : k.slice(0, 4)) + '\n' + k.slice(5) + '/' + k.slice(0, 4) + '\n' + String(v.toFixed(2)).replace('.', ',') + ' €').join('\n');
      const cal = calendrierPdf('Contrat EXEMPLE EMPRUNTEUR. Assurance de prêt. Cotisation qui sera prélevée le 05/09/2025.\n' + tableau);
      ok('Radar 0.66 : le tableau des cotisations d’un contrat → un montant par mois, en paliers (15 mois, 5 paliers, total juste)', !!cal && cal.debut === '2025-09' && cal.fin === '2026-11' && cal.mois === 15 && cal.paliers.length === 5 && cal.total === 503.4
        && montantPalier(cal.paliers, '2026-03') === 31.2 && montantPalier(cal.paliers, '2026-09') === 35.9 && montantPalier(cal.paliers, '2025-08') === null, JSON.stringify(cal));
      ok('Radar 0.66 : des dates éparses (moins de 12 mois, ou qui ne se suivent pas) ne font pas un tableau de cotisations', calendrierPdf(tableau.split('\n').slice(0, 30).join('\n')) === null);
      const fPal = {jour: 5, montant: 31.2, rythme: 'mensuel', paliers: cal.paliers, fin: '2026-11-05'};
      ok('Radar 0.66 : une dépense à paliers compte le montant de chaque mois (août 32,50 €, septembre 35,90 €, octobre 30,90 €), rien après la fin',
        occurrences(fPal, J(2026, 7, 1), J(2026, 11, 31)).map((o) => o.f.montant).join() === '32.5,35.9,30.9,30.9');
      /* de bout en bout : appels de charges trimestriels (PDF), un relevé annuel reporté, un certificat d'adhésion ; une assurance saisie à la main */
      const AP = (q, d, v) => pdfMain([['F1', 10, 'APPEL PREVISIONNEL ' + q], ['F1', 10, 'Montant de l\'appel de fonds 400,00 \x80'], ['F1', 10, 'ECHEANCIER DES PRELEVEMENTS'], ['F1', 10, 'PAR PRELEVEMENT ' + d + ' ' + v]]).toString('base64').replace(/\+/g, '-').replace(/\//g, '_');
      const CE = (() => { const l = [['F1', 9, 'Certificat d\'adh\xe9sion - Assurance de pr\xeat'], ['F1', 9, 'Cotisation qui sera pr\xe9lev\xe9e le 05/09/2025'], ['F1', 9, 'Nom du cr\xe9ancier : EXEMPLE ASSUR']];
        for (const [k, v] of lignes) l.push(['F1', 9, '02/' + k.slice(5) + '/' + k.slice(0, 4) + ' 01/' + String(+k.slice(5) % 12 + 1).padStart(2, '0') + '/' + (+k.slice(5) === 12 ? +k.slice(0, 4) + 1 : k.slice(0, 4)) + ' ' + k.slice(5) + '/' + k.slice(0, 4) + ' ' + String(v.toFixed(2)).replace('.', ',') + ' \x80']);
        return pdfMain(l).toString('base64').replace(/\+/g, '-').replace(/\//g, '_'); })();
      const M = (id, sujet, d, texte, pj, nom) => ({id: 't' + id, messages: [{id, threadId: 't' + id, sender: id.startsWith('c') ? 'gestion@courtier-exemple.fr' : 'comptabilite@syndic-exemple.fr', addressDisplayNames: [{displayName: '', emailAddress: ''}], subject: sujet, plaintextBody: texte, date: d + 'T09:00:00Z',
        attachments: pj ? [{filename: 'CG-exemple.pdf', mimeType: 'application/pdf', attachmentId: 'cg'}, {filename: nom || 'appel.pdf', mimeType: 'application/octet-stream', attachmentId: 'a' + id}] : []}]});
      const PJ = {s1: AP('2T 2026', '10/04/2026', '431.93'), s2: AP('3T 2026', '10/07/2026', '512.50'), s3: AP('4T 2026', '10/10/2026', '431.93'), c1: CE};
      const F9 = {ts1: M('s1', 'Votre appel de charges du 2E TRIMESTRE 2026', '2026-03-16', 'Veuillez trouver votre appel de charges du trimestre.', true), ts2: M('s2', 'Votre appel de charges du 3E TRIMESTRE 2026', '2026-06-25', 'Veuillez trouver votre appel de charges du trimestre.', true),
        tr: M('r1', 'Votre releve de charges annuel', '2026-06-25', 'Votre relevé de charges annuel. Ce montant sera reporté sur votre appel de fonds du 3ème trimestre 2026.', false), ts3: M('s3', 'Votre appel de charges du 4E TRIMESTRE 2026', '2026-09-15', 'Veuillez trouver votre appel de charges du trimestre.', true),
        tc1: M('c1', 'Votre contrat pour votre changement d\'assurance', '2025-07-30', 'Vous trouverez ci-joint votre contrat d\'assurance de prêt.', true, 'Certificat d\'adhésion.pdf')};
      const pjLus = [], R10 = createRadar({file: path.join(DIR, 'radar20.json'), gmail: {lie: () => true, chercher: async (q) => ({threads: Object.values(F9).filter((t) => /has:attachment/.test(q) || t.messages[0].date >= '2025-09').map((x) => ({id: x.id}))}), fil: async (id) => F9[id],
        pj: async (mid, aid) => { pjLus.push(aid); return {data: PJ[mid]}; }}, now: () => Date.parse('2026-11-04T09:00:00Z'), moisDepart: 13});
      R10.regler('fixes', [{service: 'Mon assurance de prêt', montant: 31.2, jour: 5, rythme: 'mensuel'}]);
      await R10.traiter('GET', '/api/radar', null); await R10.attendre();
      const e10 = R10.etat(), sy = e10.propositions.find((x) => x.cle === 'syndic-exemple.fr'), al = e10.alertes.find((a) => a.type === 'calendrier');
      ok('Radar 0.66 (serveur) : appels de charges → le montant prélevé (431,93 €, le 10, trimestriel), l’historique des vrais prélèvements (431,93 / 512,50 / 431,93), sans le relevé annuel',
        !!sy && sy.montant === 431.93 && sy.jour === 10 && sy.rythme === 'trimestriel' && sy.historique.map((h) => h.montant).join() === '431.93,512.5,431.93' && sy.historique.every((h) => /-10$/.test(h.datePrel)), JSON.stringify(sy));
      ok('Radar 0.66 (serveur) : le certificat d’adhésion (son PDF, pas les conditions générales) → une alerte sur l’assurance saisie à la main : 30,90 € ce mois-ci, « Appliquer ces montants ? »',
        !!al && al.fixe && al.montant === 30.9 && /30,90 € ce mois-ci/.test(al.texte) && /Appliquer/.test(al.texte) && al.calendrier.jour === 5 && al.calendrier.paliers.length === 5 && pjLus.includes('ac1') && !pjLus.includes('cg') && !e10.propositions.some((p) => p.paliers), JSON.stringify(al));
      R10.alerte(al.id, 'appliquer'); const fx10 = R10.brut().fixes[0], r10 = resteA(R10.brut().fixes, {jour: 28, avance: true}, J(2026, 10, 4), 'mois');
      ok('Radar 0.66 : « Appliquer » : sa dépense suit le tableau du contrat (paliers, fin en novembre 2026, le 5), le reste à payer compte 30,90 €',
        fx10.paliers.length === 5 && fx10.fin === '2026-11-05' && fx10.jour === 5 && fx10.montant === 30.9 && r10.liste.some((o) => o.f.service === 'Mon assurance de prêt' && o.f.montant === 30.9), JSON.stringify([fx10, r10.liste.map((o) => [o.f.service, o.f.montant])]));
      const garde = R10.regler('fixes', R10.brut().fixes.concat([{service: 'Autre', montant: 1, jour: 2, rythme: 'mensuel', paliers: [{du: '2026-13', montant: 1}, {du: 'x', montant: 2}]}]));
      ok('Radar 0.66 : les paliers d’une dépense restent quand la page renvoie la liste ; des paliers illisibles sont écartés', garde.ok && R10.brut().fixes[0].paliers.length === 5 && !('paliers' in R10.brut().fixes[1]));
      /* une dépense du syndic déjà acceptée avec l'ancien montant (celui de l'appel) : relue, elle prend le montant prélevé, et le dit */
      fs.writeFileSync(path.join(DIR, 'radar23.json'), JSON.stringify({version: 5, fixes: [{id: 'fsy', service: 'Syndic Exemple', cat: 'Logement', montant: 400, jour: 10, rythme: 'trimestriel', mois: 1, source: 'mail', dom: 'syndic-exemple.fr', cle: 'syndic-exemple.fr'},
        {id: 'fmain', service: 'Loyer à la main', montant: 700, jour: 3, rythme: 'mensuel', source: 'toi'}]}));
      const R13 = createRadar({file: path.join(DIR, 'radar23.json'), gmail: {lie: () => true, chercher: async (q) => ({threads: /has:attachment/.test(q) ? [] : Object.values(F9).filter((t) => t.messages[0].date >= '2025-09' && !t.id.startsWith('tc')).map((x) => ({id: x.id}))}), fil: async (id) => F9[id], pj: async (mid) => ({data: PJ[mid]})},
        now: () => Date.parse('2026-11-04T09:00:00Z'), moisDepart: 13});
      await R13.traiter('GET', '/api/radar', null); await R13.attendre();
      const fs13 = R13.brut().fixes, ac = R13.etat().alertes.find((a) => a.type === 'corrige');
      ok('Radar 0.66 : relue avec les nouvelles règles, la dépense du syndic déjà acceptée passe de 400,00 € (l’appel) à 431,93 € (le prélèvement), avec l’alerte « Montant corrigé » ; une dépense saisie à la main n’est pas touchée',
        fs13[0].montant === 431.93 && !!ac && ac.avant === 400 && ac.montant === 431.93 && fs13[1].montant === 700 && !R13.brut().revise, JSON.stringify([fs13, ac]));
      /* sans dépense à la main : proposée, avec ses paliers ; « Garder mon montant » : plus de question */
      const R11 = createRadar({file: path.join(DIR, 'radar21.json'), gmail: {lie: () => true, chercher: async (q) => ({threads: /has:attachment/.test(q) ? [{id: 'tc1'}] : []}), fil: async (id) => F9[id], pj: async (mid) => ({data: PJ[mid]})}, now: () => Date.parse('2026-11-04T09:00:00Z'), moisDepart: 2});
      await R11.traiter('GET', '/api/radar', null); await R11.attendre();
      const p11 = R11.etat().propositions.find((x) => x.paliers);
      ok('Radar 0.66 : sans dépense saisie, l’assurance est proposée : « Assurance de prêt (Exemple Assur) », 30,90 €, le 5, catégorie Assurances, avec ses paliers et sa fin',
        !!p11 && p11.service === 'Assurance de prêt (Exemple Assur)' && p11.montant === 30.9 && p11.jour === 5 && p11.cat === 'Assurances' && p11.paliers.length === 5 && p11.fin === '2026-11-05', JSON.stringify(p11));
      const R12 = createRadar({file: path.join(DIR, 'radar22.json'), gmail: {lie: () => true, chercher: async (q) => ({threads: /has:attachment/.test(q) ? [{id: 'tc1'}] : []}), fil: async (id) => F9[id], pj: async (mid) => ({data: PJ[mid]})}, now: () => Date.parse('2026-11-04T09:00:00Z'), moisDepart: 2});
      R12.regler('fixes', [{service: 'Assurance emprunteur', montant: 40, jour: 5, rythme: 'mensuel'}]); await R12.traiter('GET', '/api/radar', null); await R12.attendre();
      const a12 = R12.etat().alertes.find((a) => a.type === 'calendrier'); R12.alerte(a12.id, 'garder');
      R12.brut().fils = {}; R12.brut().vus = []; R12.brut().scan = null; await R12.traiter('GET', '/api/radar', null); await R12.attendre();
      ok('Radar 0.66 : « Garder mon montant » : sa dépense garde 40 €, et la question ne revient pas à la relecture', R12.brut().fixes[0].montant === 40 && !R12.brut().fixes[0].paliers && !R12.etat().alertes.some((a) => a.type === 'calendrier'), JSON.stringify(R12.etat().alertes)); }
    /* la paie « entre le 5 et le 10 » : le reste à payer court jusqu'au 10 ; la notification de la veille le dit */
    const R7 = createRadar({file: path.join(DIR, 'radar9.json'), gmail: {lie: () => false}, now: () => Date.parse('2026-12-03T18:00:00Z'), push: async (m) => { R7m.push(m); return []; }}), R7m = [];
    const ok1 = R7.regler('revenus', {jour: 10, des: 5, avance: true}).ok, ok2 = R7.regler('fixes', [{service: 'Loyer exemple', montant: 50, jour: 4, rythme: 'mensuel'}]).ok;
    const msg7 = await R7.veille();
    ok('Radar 0.52 : la paie « entre le 5 et le 10 » est gardée ; la veille dit « d’ici ta paie (au plus tard le jeu. 10/12) »', ok1 && ok2 && R7.brut().revenus.des === 5 && R7.brut().revenus.jour === 10 && !!msg7 && /au plus tard le jeu\. 10\/12/.test(msg7.body), JSON.stringify([R7.brut().revenus, msg7]));
    R7.regler('revenus', {jour: 10, des: 12});
    ok('Radar 0.52 : une fenêtre à l’envers (dès le 12, au plus tard le 10) est ignorée', R7.brut().revenus.des === undefined, JSON.stringify(R7.brut().revenus)); }
  /* 0.56.0 : détection plus fine (sa demande : « il manque des dépenses », « montants ou jours faux ») ; noms et montants inventés */
  { ok('Radar 0.56 : une résiliation confirmée est reconnue ; « pour résilier, rendez-vous… » ne l’est pas', genre('Confirmation de résiliation', 'Nous avons bien pris en compte votre demande de résiliation. Votre abonnement prendra fin le 30/11/2026.') === 'resiliation'
      && genre('Your subscription has been canceled', 'We’re sorry to see you go.') === 'resiliation' && genre('Votre facture', 'Montant : 20,00 €. Pour résilier, rendez-vous dans votre espace client.') === 'facture'
      && genre('Your new subscription', 'You will continue to get deliveries until your subscription is cancelled. Cancel anytime.') !== 'resiliation' && genre('Votre abonnement', 'Si votre abonnement est résilié, vos données sont gardées 30 jours.') !== 'resiliation');
    ok('Radar 0.56 : le rythme d’un prix est celui écrit près du montant (« 59,88 € par an, soit 4,99 € par mois » = annuel ; « 9,99 €/mois » = mensuel)', rythmeDe('Votre abonnement : 59,88 € par an, soit 4,99 € par mois.', 59.88) === 'annuel' && rythmeDe('Votre abonnement : 9,99 €/mois, sans engagement.', 9.99) === 'mensuel');
    const av = lireMail({id: 'c1', sender: 'contrats@assur-exemple.fr', nom: 'Assur Exemple', objet: 'Votre avis d’échéance 2027', date: '2026-11-20', texte: 'Avis d’échéance de votre assurance habitation. Cotisation annuelle : 312,00 €, payable en 12 mensualités de 26,00 €. Premier prélèvement le 05/01/2027.'});
    ok('Radar 0.56 : un avis d’échéance d’assurance (312 € par an, 12 mensualités de 26 €) devient un contrat mensuel de 26 €, dès janvier', av.genre === 'contrat' && av.montant === 26 && av.rythme === 'mensuel' && av.datePrel === '2027-01-05', JSON.stringify(av));
    const ab = lireMail({id: 'c2', sender: 'hello@stream-exemple.com', nom: 'Stream Exemple', objet: 'Bienvenue chez Stream Exemple', date: '2026-11-18', texte: 'Merci pour votre abonnement : 13,49 € par mois, prélevé chaque mois à partir du 18/12/2026.'});
    ok('Radar 0.56 : une souscription (« 13,49 € par mois ») devient un contrat mensuel proposé tout de suite', ab.genre === 'contrat' && ab.montant === 13.49 && ab.rythme === 'mensuel', JSON.stringify(ab));
    const ec = lireMail({id: 'c3', sender: 'clients@energie-exemple.fr', nom: 'Énergie Exemple', objet: 'Votre échéancier 2027', date: '2026-12-20', texte: "Voici l'échéancier de votre mensualisation : | 85,00 € | 15/01/2027 | | 85,00 € | 15/02/2027 | | 85,00 € | 15/03/2027 | | 85,00 € | 15/04/2027 | | 85,00 € | 15/05/2027 | | 85,00 € | 15/06/2027 |"});
    ok('Radar 0.56 : un échéancier de mensualisation (6 × 85 €, chaque mois) devient une dépense fixe du 15/01 au 15/06/2027, pas 6 prélèvements isolés', ec.genre === 'mensualisation' && ec.montant === 85 && ec.debut === '2027-01-15' && ec.fin === '2027-06-15', JSON.stringify(ec));
    const oc = occurrences({service: 'Fin exemple', montant: 10, jour: 10, rythme: 'mensuel', fin: '2026-12-31'}, J(2026, 10, 23), J(2027, 2, 31)).map((o) => ymd(o.le));
    ok('Radar 0.56 : une dépense qui s’arrête ne compte plus après sa fin (10/12 seulement)', JSON.stringify(oc) === '["2026-12-10"]', JSON.stringify(oc));
    /* de bout en bout : contrats d'un seul mail, renouvellement annuel, mensualisation, résiliation d'une dépense fixe (il répond Retirer), factures qui ont cessé (il répond Garder) */
    const F8 = {}, m8 = (id, from, nom, objet, texte, date) => { F8['t' + id] = {id: 't' + id, messages: [{id, threadId: 't' + id, sender: from, addressDisplayNames: [{displayName: nom, emailAddress: from}], subject: objet, plaintextBody: texte, date: date + 'T08:00:00Z', labelIds: []}]}; };
    m8('b1', 'contrats@assur-exemple.fr', 'Assur Exemple', 'Votre avis d’échéance 2027', 'Avis d’échéance. Cotisation annuelle : 312,00 €, payable en 12 mensualités de 26,00 €. Premier prélèvement le 05/01/2027.', '2026-11-20');
    m8('b2', 'no-reply@cloud-exemple.com', 'Cloud Exemple', 'Votre abonnement sera renouvelé le 14 mars 2027', 'Votre abonnement annuel de 19,99 € par an sera automatiquement renouvelé le 14 mars 2027.', '2026-11-15');
    m8('b3', 'clients@energie-exemple.fr', 'Énergie Exemple', 'Votre échéancier 2027', "Échéancier de votre mensualisation : | 85,00 € | 15/01/2027 | | 85,00 € | 15/02/2027 | | 85,00 € | 15/03/2027 | | 85,00 € | 15/04/2027 | | 85,00 € | 15/05/2027 |", '2026-11-21');
    m8('b4', 'service@box-exemple.fr', 'Box Exemple', 'Confirmation de résiliation', 'Nous avons bien pris en compte votre demande de résiliation. Votre contrat prendra fin le 30/11/2026.', '2026-11-19');
    ['2026-06', '2026-07', '2026-08'].forEach((mm, i) => m8('g' + i, 'factures@gym-exemple.fr', 'Gym Exemple', 'Votre facture', 'Montant : 29,90 €. Il sera prélevé le 05/' + mm.slice(5) + '/2026.', mm + '-01'));
    const R8 = createRadar({file: path.join(DIR, 'radar10.json'), gmail: {lie: () => true, chercher: async (q) => ({threads: /from:\(|newer_than/.test(q) ? [] : Object.values(F8).map((x) => ({id: x.id}))}), fil: async (id) => F8[id]},
      now: () => Date.parse('2026-11-23T09:00:00Z'), moisDepart: 6});
    R8.regler('fixes', [{id: 'fb', service: 'Box Exemple', cat: 'Télécoms', montant: 30, jour: 28, rythme: 'mensuel', source: 'mail', dom: 'box-exemple.fr', cle: 'box-exemple.fr'},
      {id: 'fg', service: 'Gym Exemple', cat: 'Autres', montant: 29.9, jour: 5, rythme: 'mensuel', source: 'mail', dom: 'gym-exemple.fr', cle: 'gym-exemple.fr'}]);
    await R8.traiter('GET', '/api/radar', null); await R8.attendre();
    const e8 = R8.etat(), pa = e8.propositions.find((x) => x.cle === 'assur-exemple.fr'), pc = e8.propositions.find((x) => x.cle === 'cloud-exemple.com'), pm = e8.propositions.find((x) => x.cle === 'energie-exemple.fr');
    ok('Radar 0.56 (serveur) : proposées dès un seul mail : l’assurance (26 € le 5, dès janvier), l’abonnement annuel (19,99 €, le 14 mars), la mensualisation (85 € le 15, de janvier à mai)',
      !!pa && pa.montant === 26 && pa.jour === 5 && pa.rythme === 'mensuel' && pa.debut === '2027-01-05' && !!pc && pc.montant === 19.99 && pc.rythme === 'annuel' && pc.mois === 3 && pc.jour === 14
      && !!pm && pm.montant === 85 && pm.jour === 15 && pm.debut === '2027-01-15' && pm.fin === '2027-05-15' && !e8.ponctuels.some((x) => x.montant === 85), JSON.stringify([pa, pc, pm]));
    const ar = e8.alertes.find((a) => a.type === 'resiliation'), as = e8.alertes.find((a) => a.type === 'silence');
    ok('Radar 0.56 (serveur) : la résiliation de la box (fin le 30/11) et le silence de la salle de sport (plus de facture depuis août) font chacune une alerte, sans rien changer seules',
      !!ar && ar.fixe === 'fb' && ar.fin === '2026-11-30' && !!as && as.fixe === 'fg' && as.dernier === '2026-08-05' && R8.brut().fixes.length === 2 && !R8.brut().fixes[0].fin, JSON.stringify(e8.alertes));
    const r1 = await R8.traiter('POST', '/api/radar/alerte', async () => ({id: ar.id, action: 'retirer'})), r2 = await R8.traiter('POST', '/api/radar/alerte', async () => ({id: as.id, action: 'garder'}));
    const fb = R8.brut().fixes.find((f) => f.id === 'fb');
    ok('Radar 0.56 (serveur) : « Retirer » arrête la box à sa date de fin (30/11, encore comptée d’ici là) ; « Garder » garde la salle de sport et plus d’alerte pour ce silence', r1.status === 200 && r2.status === 200 && !!fb && fb.fin === '2026-11-30'
      && R8.brut().fixes.some((f) => f.id === 'fg' && !f.fin) && !R8.etat().alertes.some((a) => a.type === 'silence' || a.type === 'resiliation') && resteA(R8.brut().fixes, {jour: 28, avance: true}, J(2026, 10, 23), 'mois').liste.some((o) => o.f.service === 'Box Exemple'), JSON.stringify(R8.brut().fixes));
    await R8.lireMaintenant();
    ok('Radar 0.56 (serveur) : après « Garder », une nouvelle lecture ne refait pas l’alerte du même silence', !R8.etat().alertes.some((a) => a.type === 'silence'), JSON.stringify(R8.etat().alertes));
    R8.regler('fixes', R8.brut().fixes.filter((f) => f.id !== 'fg'));
    ok('Radar 0.56 (serveur) : une dépense lue dans les mails qu’il retire ne lui est plus proposée', R8.brut().refus.includes('gym-exemple.fr'));
    const q8 = []; const R9 = createRadar({file: path.join(DIR, 'radar11.json'), gmail: {lie: () => true, chercher: async (q) => { q8.push(q); return {threads: []}; }, fil: async () => ({messages: []})}, now: () => Date.parse('2026-11-23T09:00:00Z'), moisDepart: 1});
    R9.regler('fixes', [{id: 'f1', service: 'Box', montant: 30, jour: 28, rythme: 'mensuel', source: 'mail', dom: 'box-exemple.fr', cle: 'box-exemple.fr'}, {id: 'f2', service: 'Ami', montant: 5, jour: 2, rythme: 'mensuel', source: 'mail', dom: 'gmail.com', cle: 'gmail.com'},
      {id: 'f3', service: 'Paiement', montant: 5, jour: 2, rythme: 'mensuel', source: 'mail', dom: 'paypal.fr', cle: 'paypal.fr:boutique'}]);
    await R9.traiter('GET', '/api/radar', null); await R9.attendre();
    ok('Radar 0.56 : la lecture cherche aussi les phrases d’un prélèvement et tout ce qu’envoient ses fournisseurs connus (jamais une messagerie personnelle ni un intermédiaire)', q8.some((q) => /"sera prélevé"/.test(q) && /after:/.test(q)) && q8.some((q) => /^from:\(box-exemple\.fr\)/.test(q)) && !q8.some((q) => /from:\([^)]*(gmail\.com|paypal\.fr)/.test(q)), JSON.stringify(q8)); }
  /* 0.56.0, suite : formats relevés sur une vraie boîte (exemples réécrits, noms et montants inventés) */
  { ok('Radar 0.56 : « 15359€ » collé (virgule perdue) = 153,59 € ; « SAS au capital de 56 800 € » n’est pas un prix', montantDe('15359') === 153.59 && trouverMontant(sansPub('Votre facture est disponible.\nSAS au capital de 56 800 € - RCS Paris')) === null);
    ok('Radar 0.56 : un montant « en votre faveur » (régularisation) n’est pas une dépense ; « paiement réussi » est un paiement', genre('Votre facture de régularisation', 'D’un montant de 167,60 € en votre faveur. Cette somme sera créditée sur votre compte.') === 'autre' && genre('Paiement réussi', 'Votre paiement de 16,50 € a bien été reçu.') === 'facture');
    const mz = lireMail({id: 'm1', sender: 'hello@gaz-exemple.fr', nom: 'Gaz Exemple', objet: 'Vos mensualités évoluent', date: '2026-06-01', texte: 'Votre mensualité s’élèvera désormais à 12204€ par mois, jusqu’à votre prochaine facture.'});
    ok('Radar 0.56 : « Votre mensualité s’élèvera désormais à 12204€ par mois » : une nouvelle mensualité de 122,04 €', mz.genre === 'mensualite' && mz.montant === 122.04, JSON.stringify(mz));
    const pubm = lireMail({id: 'm2', sender: 'contact@assur2-exemple.fr', nom: 'Assur Deux', objet: 'Un nouveau document est disponible', date: '2026-11-20', texte: 'Votre avis d’échéance est disponible dans votre espace. Regroupez vos contrats et recevez en moyenne 108 €. ET SI VOUS REGROUPIEZ ? 12,39 € par mois, c’est notre estimation.'});
    ok('Radar 0.56 : les montants publicitaires (« recevez en moyenne 108 € », « 12,39 € par mois, c’est notre estimation ») ne font ni un prix ni un contrat', pubm.genre !== 'contrat' && !pubm.montant, JSON.stringify(pubm));
    const sous = lireMail({id: 'm3', sender: 'clients@elec-exemple.fr', nom: 'Élec Exemple', objet: 'Confirmation de votre souscription chez Élec Exemple', date: '2025-11-24', texte: 'Prix garanti jusqu’au 30/11/2027. Mensualité : non applicable. Votre date de prélèvement : le 20 de chaque mois.'});
    ok('Radar 0.56 : une souscription sans prix n’est pas une facture ; elle donne le jour de prélèvement (le 20) ; une date à 2 ans n’est pas un prélèvement', sous.genre === 'autre' && sous.jourMois === 20 && !sous.datePrel, JSON.stringify(sous));
    ok('Radar 0.56 : « Maya from Exemple » devient « Exemple » ; un syndic va dans Logement, un assureur en ligne dans Assurances', nomService('Léa from Luko', 'hello@luko.eu') === 'Luko' && categorie('foncia.fr', 'Foncia') === 'Logement' && categorie('luko.eu', 'Luko') === 'Assurances');
    /* une facture d'énergie au montant qui change, sans jour écrit : proposée, au jour donné par sa souscription ; un achat qui varie, non */
    const rv = (cle, service, montant, date, datePrel) => ({id: cle + date, dom: cle, cle, service, montant, date, datePrel: datePrel || null, genre: 'facture'});
    const pe = regrouper(['2026-07', '2026-08', '2026-09', '2026-10', '2026-11'].map((m, i) => rv('elec-exemple.fr', 'Élec Exemple', [52.8, 63.56, 58.1, 61.2, 62.88][i], m + '-07')), J(2026, 10, 23), {'elec-exemple.fr': 20})[0];
    ok('Radar 0.56 : électricité au montant qui change, sans jour écrit dans les factures : proposée « environ », le 20 (jour écrit à la souscription)', !!pe && pe.rythme === 'mensuel' && pe.estime && pe.jour === 20 && !pe.jourApprox, JSON.stringify(pe));
    /* de bout en bout : mensualité qui change (dépense fixe mise à jour), renouvellements, mensualisation qui remplace l'annuel, commande + rappel du même mois */
    const F9 = {}, m9 = (id, from, nom, objet, texte, date, pj) => { F9['t' + id] = {id: 't' + id, messages: [{id, threadId: 't' + id, sender: from, addressDisplayNames: [{displayName: nom, emailAddress: from}], subject: objet, plaintextBody: texte, date: date + 'T08:00:00Z', labelIds: [], ...(pj ? {attachments: [{filename: 'f.pdf', mimeType: 'application/pdf', size: 900, data: pj}]} : {})}]}; };
    m9('n1', 'hello@gaz-exemple.fr', 'Gaz Exemple', 'Vos mensualités évoluent', 'Votre mensualité s’élèvera désormais à 13360€ par mois, jusqu’à votre prochaine facture.', '2026-11-05');
    m9('n2', 'no-reply@assur3-exemple.com', 'Lea from Assur3', 'Votre police est sur le point de se renouveler', 'Votre police sera renouvelée le 28/12/2026. Prix : 15,17 € par mois.', '2026-11-10');
    m9('n3', 'no-reply@shop-exemple.fr', 'Shop Exemple', 'Your membership renews soon', 'Your annual membership will renew automatically on 19 August 2027.', '2026-11-12');
    m9('n4', 'ne-pas-repondre@dgfip.finances.gouv.fr', 'Finances publiques', 'ADHÉSION AU PRÉLÈVEMENT MENSUEL : TAXES FONCIÈRES', "Type d'impôt | Taxes foncières\nDate de premier prélèvement | 15 janvier 2027", '2026-11-02');
    ['2025-10-27', '2026-10-26'].forEach((d, i) => m9('tf' + i, 'ne-pas-repondre@dgfip.finances.gouv.fr', 'Finances publiques', 'Votre avis de taxes foncières', 'Taxes foncières : montant 980,00 €, prélevé le ' + d.slice(8) + '/10/' + d.slice(0, 4) + '.', d.slice(0, 8) + '05'));
    const R9 = createRadar({file: path.join(DIR, 'radar12.json'), gmail: {lie: () => true, chercher: async (q) => ({threads: /from:\(|newer_than/.test(q) ? [] : Object.values(F9).map((x) => ({id: x.id}))}), fil: async (id) => F9[id]}, now: () => Date.parse('2026-11-23T09:00:00Z'), moisDepart: 14});
    R9.regler('fixes', [{id: 'fz', service: 'Gaz Exemple', cat: 'Logement', montant: 122.04, jour: 13, rythme: 'mensuel', source: 'mail', dom: 'gaz-exemple.fr', cle: 'gaz-exemple.fr'}]);
    await R9.traiter('GET', '/api/radar', null); await R9.attendre();
    const e9 = R9.etat(), am = e9.alertes.find((a) => a.type === 'mensualite'), pl = e9.propositions.find((x) => x.cle === 'assur3-exemple.com'), ps = e9.propositions.find((x) => x.cle === 'shop-exemple.fr'), pt = e9.propositions.filter((x) => /Taxe foncière/.test(x.service));
    ok('Radar 0.56 (serveur) : la nouvelle mensualité (133,60 €) met à jour la dépense fixe et le dit (avant : 122,04 €)', !!am && am.montant === 133.6 && am.avant === 122.04 && R9.brut().fixes[0].montant === 133.6, JSON.stringify([am, R9.brut().fixes[0]]));
    ok('Radar 0.56 (serveur) : un renouvellement chiffré (15,17 € par mois, le 28) est proposé ; un abonnement annuel sans prix (le 19 août) aussi, « montant à compléter »', !!pl && pl.montant === 15.17 && pl.rythme === 'mensuel' && pl.jour === 28 && pl.service === 'Assur3' && !!ps && ps.montant === null && ps.rythme === 'annuel' && ps.mois === 8 && ps.jour === 19, JSON.stringify([pl, ps]));
    ok('Radar 0.56 (serveur) : la mensualisation d’un impôt remplace son paiement annuel (une seule proposition : le 15, dès janvier)', pt.length === 1 && pt[0].rythme === 'mensuel' && pt[0].debut === '2027-01-15', JSON.stringify(pt)); }
  { const b = (s) => Buffer.from(s, 'utf8').toString('base64');
    const tx = textOf({mimeType: 'multipart/alternative', parts: [{mimeType: 'text/plain', body: {data: b('Votre assurance de prêt : prélèvement')}}, {mimeType: 'text/html', body: {data: b('<p>Votre assurance de prêt : prélèvement</p><p>Votre cotisation de 31,20 € sera prélevée le 05 de chaque mois.</p><p>Merci de votre confiance, à bientôt sur votre espace.</p>')}}]});
    ok('Mails 0.56 : une partie texte qui n’a que l’objet cède la place au HTML (le montant et le jour y sont)', /31,20 € sera prélevée le 05 de chaque mois/.test(tx), tx);
    /* PDF : flux en ASCII85 puis compressé (générateur courant), texte dans un formulaire interne, longueur indirecte ; « Total » et son montant sur deux lignes */
    const a85 = (buf) => { let o = '<~'; for (let i = 0; i < buf.length; i += 4) { const c = [0, 1, 2, 3].map((k) => buf[i + k] || 0), n = Math.min(4, buf.length - i); let v = ((c[0] * 256 + c[1]) * 256 + c[2]) * 256 + c[3]; if (v === 0 && n === 4) { o += 'z'; continue; } const d = []; for (let k = 0; k < 5; k++) { d.unshift(String.fromCharCode(33 + (v % 85))); v = Math.floor(v / 85); } o += d.join('').slice(0, n + 1); } return o + '~>'; };
    const forme = zlib.deflateSync(Buffer.from('BT /F1 10 Tf 60 700 Td (Total) Tj ET BT /F1 10 Tf 60 680 Td (412,50 \x80) Tj ET', 'latin1')), page = Buffer.from(a85(zlib.deflateSync(Buffer.from('q /Fm1 Do Q', 'latin1'))), 'latin1');
    const pdf = Buffer.concat([Buffer.from('%PDF-1.4\n1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n3 0 obj << /Type /Page /Parent 2 0 R /Resources << /XObject << /Fm1 5 0 R >> >> /Contents 4 0 R >> endobj\n4 0 obj << /Length 9 0 R /Filter [/ASCII85Decode /FlateDecode] >>\nstream\n', 'latin1'), page,
      Buffer.from('\nendstream\nendobj\n5 0 obj << /Type /XObject /Subtype /Form /BBox [0 0 600 800] /Resources << /Font << /F1 6 0 R >> >> /Length ' + forme.length + ' /Filter /FlateDecode >>\nstream\n', 'latin1'), forme,
      Buffer.from('\nendstream\nendobj\n6 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >> endobj\n9 0 obj ' + page.length + ' endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n', 'latin1')]);
    const tp = texteDePdf(pdf);
    ok('PDF 0.56 : ASCII85 + compression, texte dans un formulaire interne, longueur indirecte : lu ; « Total » puis « 412,50 € » donne 412,50 €', /Total\n412,50 €/.test(tp) && montantPdf(tp) === 412.5, JSON.stringify(tp)); }
  /* ---------- 0.68.0 (ses retours du 23/11/2026, exemples inventés) : la relecture qui se relance, des alertes sans doublon et récupérables,
     les paiements en plusieurs fois suivis par achat ---------- */
  { const th = (id, sender, nom, objet, texte, date) => ({id, messages: [{id: 'm' + id, threadId: id, sender, addressDisplayNames: [{displayName: nom, emailAddress: sender}], subject: objet, plaintextBody: texte, date, labelIds: ['INBOX']}]});
    const lien = (pid) => '\n| Se connecter[](https://www.paypal.com/myaccount/paylater/planDetails?cpi=PAY_LATER_FR&plan_id=' + pid + '&paylater_source=email) |';
    const PID = '11111111-2222-3333-4444-555555555555';
    const planB = th('pb', 'service@paypal.fr', 'PayPal', 'Votre plan de paiements Paiement en 4X est prêt', '| Voici votre nouveau plan de paiements Paiement en 4X. |\n| Votre achat de 80,00 € EUR auprès de BOUTIQUE EXEMPLE a été divisé en 4 paiements plus petits. |\n| Mensualité |\n| 20,00 € EUR/mois |\n| Montant de la transaction |\n| 80,00 € EUR |\n| * 20,00 € EUR à régler aujourd\'hui * 20,00 € EUR le 3 novembre 2026 * 20,00 € EUR le 3 décembre 2026 * 20,00 € EUR le 2 janvier 2027 * 20,00 € EUR le 1 février 2027 |' + lien(PID), '2026-11-02T23:40:00Z');
    const confB = th('cb', 'service@paypal.fr', 'PayPal', 'Confirmation de votre Paiement en 4X', '| Le remboursement de votre échéance Paiement en 4X a été reçu. |\n| Vous avez effectué un paiement de 20,00 € EUR pour votre Paiement en 4X auprès de BOUTIQUE EXEMPLE. Le paiement a été débité de votre carte le 3 novembre 2026. |\n| Montant du paiement |\n| 20,00 € EUR |\n| Marchand |\n| BOUTIQUE EXEMPLE |\n| Montant restant |\n| 60,00 € EUR |' + lien(PID), '2026-11-03T08:10:00Z');
    const retB = th('rb', 'service@paypal.fr', 'PayPal', 'Paiement en 4X : Concernant votre droit de rétractation', '| Votre délai de rétractation a commencé |\n| Le 3 novembre 2026, vous avez accepté un prêt de 80,00 € EUR pour votre achat chez BOUTIQUE EXEMPLE en utilisant Paiement en 4X. Vous pouvez vous rétracter jusqu\'au 1 décembre 2026. |', '2026-11-20T08:00:00Z');
    const planM = th('pm', 'conseiller@cofidis.fr', 'Conseiller', 'Consultez l’échéancier de vos achats financés', 'Suite à votre achat en 4 fois par carte bancaire sur le site MAGASIN EXEMPLE réalisé le 02/11/2026 d\'un montant de 80,00 €, nous vous informons du prélèvement de votre 1ère échéance :\n| MONTANT | DATE DE PRÉLÈVEMENT |\n| 20,00 € | 03/11/2026 |\n| 20,00 € | 03/12/2026 |\n| 20,00 € | 03/01/2027 |\n| 20,00 € | 03/02/2027 |\n| TOTAL À PAYER : 80,00 € |', '2026-11-03T09:00:00Z');
    const dix = ['10/12/2026', '10/01/2027', '10/02/2027', '10/03/2027', '10/04/2027', '10/05/2027', '10/06/2027', '10/07/2027', '10/08/2027', '10/09/2027'].map((d) => '| 30,00 € | ' + d + ' |').join('\n');
    const plan10 = th('p10', 'service@oney.fr', 'Oney', 'Votre paiement en 10 fois est accepté', 'Votre achat de 300,00 € auprès de MEUBLE EXEMPLE en 10 fois :\n' + dix, '2026-11-05T09:00:00Z');
    const rapL = th('rl', 'service@paypal.fr', 'PayPal', 'L\'échéance de votre Paiement en 4X approche', '| Votre prochaine échéance de 15,00 € EUR sera due le 28 novembre 2026. |\n| Marchand |\n| LIBRAIRIE EXEMPLE |', '2026-11-21T08:00:00Z');
    const facts = ['2026-08', '2026-09', '2026-10', '2026-11'].flatMap((m, i) => [th('fe' + i, 'factures@eau-exemple.fr', 'Eau Exemple', 'Votre facture', 'Montant TTC : 21,30 €. Il sera prélevé le 6/' + m.slice(5) + '/' + m.slice(0, 4) + '.', m + '-01T08:00:00Z'),
      th('fc' + i, 'factures@club-exemple.fr', 'Club Exemple', 'Votre facture', 'Montant : 29,90 €. Prélèvement le 10/' + m.slice(5) + '/' + m.slice(0, 4) + '.', m + '-02T08:00:00Z')]).filter((t) => !/^fc[23]$/.test(t.id));   /* le club : plus de facture depuis septembre */
    const echecs = ['2026-11-10', '2026-11-14', '2026-11-18'].map((d, i) => th('ev' + i, 'info@video-exemple.com', 'Video Exemple', 'Payment failed', 'We couldn\'t process your payment of €9.99. Please update your payment method.', d + 'T08:00:00Z'));
    const obscur = th('fo', 'factures@obscur-exemple.fr', 'Obscur Exemple', 'Votre facture', 'Votre facture est disponible dans votre espace client.', '2026-10-05T08:00:00Z');   /* illisible par les règles : pour Claude */
    const F = Object.fromEntries([planB, confB, retB, planM, plan10, rapL, ...facts, ...echecs, obscur].map((t) => [t.id, t]));
    let porte = null; const fichier = path.join(DIR, 'radar68.json'), appelsC = [];
    const gmail68 = {lie: () => true, chercher: async (q) => { if (porte) await porte.p; const m = q.match(/after:(\d{4})\/(\d{2})/); if (!m) return {threads: []};
      return {threads: Object.values(F).filter((t) => t.messages[0].date.startsWith(m[1] + '-' + m[2])).map((t) => ({id: t.id}))}; }, fil: async (id) => F[id]};
    const claude68 = async (prompt) => { appelsC.push(prompt); const ids = [...prompt.matchAll(/\[mail (\w+)\]/g)].map((x) => x[1]); return {ok: true, text: JSON.stringify(ids.map((id) => ({id, genre: 'facture', service: 'Obscur', montant: 12.5, date_prelevement: null})))}; };
    /* le club et l'eau sont déjà des dépenses fixes lues dans ses mails (avant la relecture) */
    fs.writeFileSync(fichier, JSON.stringify({version: 7, fixes: [{id: 'fclub', service: 'Club Exemple', cat: 'Autres', montant: 29.9, jour: 10, rythme: 'mensuel', source: 'mail', dom: 'club-exemple.fr', cle: 'club-exemple.fr'}], revenus: {jour: 5, avance: true}}));
    let maintenant68 = Date.parse('2026-11-23T09:00:00Z');
    const R68 = createRadar({file: fichier, gmail: gmail68, claude: claude68, now: () => maintenant68, moisDepart: 4});
    await R68.traiter('GET', '/api/radar', null); await R68.attendre();
    let e = R68.etat();
    const pB = e.plans.find((p) => p.service === 'BOUTIQUE EXEMPLE'), pM = e.plans.find((p) => p.service === 'MAGASIN EXEMPLE'), p10 = e.plans.find((p) => p.service === 'MEUBLE EXEMPLE'), pL = e.plans.find((p) => p.service === 'LIBRAIRIE EXEMPLE');
    ok('Radar 0.68 : un plan par achat : 4 échéances (« aujourd’hui » écrit deux fois par un mail de 0 h 40 ne fait pas une cinquième), la première payée d’après sa confirmation, 60 € restants comme écrit dans le mail',
      !!pB && pB.via === 'PayPal' && pB.fois === 4 && pB.total === 80 && pB.echeances.length === 4 && pB.payees === 1 && pB.reste === 60 && pB.restant === 60 && pB.prochaine.date === '2026-12-03' && !pB.partiel, JSON.stringify(pB));
    ok('Radar 0.68 : l’avis de rétractation (« un prêt de 80,00 € … jusqu’au 1 décembre ») ne compte pas l’achat entier comme un prélèvement ; ni comme une échéance', !e.ponctuels.some((x) => x.montant === 80) && e.plans.filter((p) => p.service === 'BOUTIQUE EXEMPLE').length === 1, JSON.stringify(e.ponctuels));
    ok('Radar 0.68 : deux achats différents avec une échéance de 20 € le même jour comptent tous les deux (avant : la seconde était effacée)', !!pM && pM.via === 'Cofidis' && e.ponctuels.filter((x) => x.date === '2026-12-03' && x.montant === 20).length === 2
      && resteA([], {jour: 5, avance: true}, J(2026, 10, 23), 'paie', e.ponctuels).total === 55, JSON.stringify(e.ponctuels.filter((x) => x.date <= '2026-12-04')));
    ok('Radar 0.68 : un paiement en 10 fois reste un paiement en plusieurs fois (ses 10 échéances), pas une « dépense fixe » à valider', !!p10 && p10.fois === 10 && p10.reste === 300 && p10.echeances.length === 10 && !e.propositions.some((x) => /meuble/i.test(x.service)), JSON.stringify(p10));
    ok('Radar 0.68 : un rappel seul (sans le mail du plan) donne un plan partiel avec son échéance', !!pL && pL.partiel && pL.reste === 15 && pL.prochaine.date === '2026-11-28', JSON.stringify(pL));
    ok('Radar 0.68 : « À venir » range les échéances par plan (« Échéance 2 sur 4 »)', e.avenir.some((v) => v.type === 'echeance' && v.plan === pB.id && v.date === '2026-12-03' && /Échéance 2 sur 4/.test(v.note)), JSON.stringify(e.avenir.filter((v) => v.type === 'echeance').slice(0, 3)));
    /* « Plus de facture » : une seule alerte, après la lecture (avant : une par mois relu et par dépense, toutes fausses) */
    const sil = e.alertes.filter((a) => a.type === 'silence');
    ok('Radar 0.68 : « Plus de facture » : une seule alerte pour le club (plus de facture depuis septembre), aucune pour ce qui est facturé chaque mois', sil.length === 1 && sil[0].fixe === 'fclub' && sil[0].dernier === '2026-09-10', JSON.stringify(e.alertes.map((a) => [a.type, a.service, a.dernier])));
    const ech = e.alertes.filter((a) => a.type === 'echec');
    ok('Radar 0.68 : trois mails pour le même paiement échoué font une seule alerte, la plus récente, « 3 mails »', ech.length === 1 && ech[0].n === 3 && ech[0].date === '2026-11-18', JSON.stringify(ech));
    /* « Vu » gardé sur le serveur, et « Remettre » */
    let r = await R68.traiter('POST', '/api/radar/alerte', async () => ({id: ech[0].id, action: 'vu'}));
    const vuOk = r.status === 200 && !!r.body.alertes.find((a) => a.id === ech[0].id).vu;
    r = await R68.traiter('POST', '/api/radar/alerte', async () => ({id: ech[0].id, action: 'revoir'}));
    ok('Radar 0.68 : « Vu » est gardé sur le serveur (plus seulement dans un iPhone) ; « Remettre » le défait', vuOk && !r.body.alertes.find((a) => a.id === ech[0].id).vu);
    await R68.traiter('POST', '/api/radar/alerte', async () => ({id: ech[0].id, action: 'vu'}));
    /* « Retirer » par erreur, puis « Annuler » : la dépense revient, elle n'est plus écartée */
    r = await R68.traiter('POST', '/api/radar/alerte', async () => ({id: sil[0].id, action: 'retirer'}));
    const apres = r.body, ecOk = apres.ecartees.some((x) => x.cle === 'club-exemple.fr' && x.service === 'Club Exemple') && apres.traitees.some((x) => x.id === sil[0].id && x.action === 'retirer') && !apres.fixes.some((f) => f.id === 'fclub');
    r = await R68.traiter('POST', '/api/radar/alerte', async () => ({id: sil[0].id, action: 'annuler'}));
    ok('Radar 0.68 : « Retirer » est noté (« Écartées », réponse gardée) ; « Annuler » remet la dépense, la retire des écartées et l’alerte revient', ecOk && r.status === 200 && r.body.fixes.some((f) => f.id === 'fclub' && f.montant === 29.9) && !r.body.ecartees.length && !r.body.traitees.length && r.body.alertes.some((a) => a.id === sil[0].id), JSON.stringify(apres.ecartees));
    /* « Pas une dépense fixe » par erreur, puis « Reproposer » */
    const eau = r.body.propositions.find((p) => p.service === 'Eau Exemple');
    r = await R68.traiter('POST', '/api/radar/proposition', async () => ({id: eau.id, oui: false}));
    const ecarteeEau = r.body.ecartees.find((x) => x.service === 'Eau Exemple');
    r = await R68.traiter('POST', '/api/radar/reproposer', async () => ({cle: ecarteeEau.cle}));
    ok('Radar 0.68 : une dépense écartée garde son nom et revient dans « À valider » avec « Reproposer »', !!ecarteeEau && r.status === 200 && r.body.revenue === true && r.body.propositions.some((p) => p.service === 'Eau Exemple') && !r.body.ecartees.length);
    /* un plan « plus à payer » (achat annulé, remboursé) et « Remettre » */
    r = await R68.traiter('POST', '/api/radar/plan', async () => ({id: p10.id, action: 'retirer'}));
    const sans10 = r.body.ponctuels.length, retireOk = r.body.plans.find((p) => p.id === p10.id).retire;
    r = await R68.traiter('POST', '/api/radar/plan', async () => ({id: p10.id, action: 'remettre'}));
    ok('Radar 0.68 : « Plus à payer » sort les échéances d’un plan du reste à payer ; « Remettre » les rend', retireOk && sans10 === r.body.ponctuels.length - 10 && !r.body.plans.find((p) => p.id === p10.id).retire, sans10 + ' / ' + r.body.ponctuels.length);
    /* un rappel qui décale une échéance : la date change, rien n'est compté deux fois */
    F.rb2 = th('rb2', 'service@paypal.fr', 'PayPal', 'L\'échéance de votre Paiement en 4X approche', '| Votre prochaine échéance de 20,00 € EUR sera due le 5 décembre 2026. |\n| Marchand |\n| BOUTIQUE EXEMPLE |' + lien(PID), '2026-11-28T08:00:00Z');
    gmail68.chercher = async (q) => (/newer_than:3d/.test(q) && /subject:/.test(q) ? {threads: [{id: 'rb2'}]} : {threads: []});
    maintenant68 = Date.parse('2026-11-28T09:00:00Z'); await R68.traiter('POST', '/api/radar/lire', async () => ({tout: false})); await R68.attendre();
    e = R68.etat(); const pB2 = e.plans.find((p) => p.id === pB.id);
    ok('Radar 0.68 : un rappel qui décale une échéance (3 → 5 décembre) la déplace, sans la compter deux fois', pB2.prochaine.date === '2026-12-05' && e.ponctuels.filter((x) => x.plan === pB.id).length === 3 && !e.ponctuels.some((x) => x.plan === pB.id && x.date === '2026-12-03'), JSON.stringify(pB2.echeances));
    /* « Tout relire » : relit ses mois avec les règles du jour, montre ce qu'il voyait pendant ce temps, garde ses réponses ; Claude ne relit pas les mêmes mails */
    gmail68.chercher = async (q) => { if (porte) await porte.p; const m = q.match(/after:(\d{4})\/(\d{2})/); if (!m) return {threads: []}; return {threads: Object.values(F).filter((t) => t.id !== 'rb2' && t.messages[0].date.startsWith(m[1] + '-' + m[2])).map((t) => ({id: t.id}))}; };
    maintenant68 = Date.parse('2026-11-23T09:00:00Z');
    const nAlertes = R68.etat().alertes.length, nC = appelsC.length; let ouvrir; porte = {p: new Promise((z) => { ouvrir = z; })};
    r = await R68.traiter('POST', '/api/radar/lire', async () => ({}));
    const pendant = R68.etat();
    ok('Radar 0.68 : « Tout relire » démarre aussitôt (202), lecture complète en cours ; ce qu’il voyait reste affiché pendant ce temps', r.status === 202 && pendant.scan.enCours && pendant.scan.complet && pendant.relecture && pendant.alertes.length === nAlertes && pendant.plans.length === 4, JSON.stringify(pendant.scan));
    const debut0 = R68.brut().scan.debut, deux = await R68.traiter('POST', '/api/radar/lire', async () => ({}));
    ok('Radar 0.68 : un second appui pendant la lecture ne la relance pas (la même lecture continue)', deux.status === 202 && R68.brut().scan.enCours && R68.brut().scan.debut === debut0);
    porte = null; ouvrir(); await R68.attendre();
    e = R68.etat();
    ok('Radar 0.68 : relu jusqu’au bout : la nouvelle lecture remplace l’ancienne, un bilan est donné ; ses dépenses, sa paie, ses refus et son « Vu » restent ; Claude ne relit pas les mêmes mails',
      !e.relecture && !R68.brut().avant && e.scan.fini && e.scan.bilan && e.scan.bilan.plans === 4 && e.fixes.some((f) => f.id === 'fclub') && e.revenus.jour === 5 && !!e.alertes.find((a) => a.type === 'echec').vu && nC >= 1 && appelsC.length === nC, JSON.stringify([e.scan.bilan, nC, appelsC.length - nC]));
    /* le même paiement échoué, deux mails le même matin : une seule notification */
    const pushs = []; F.ex1 = th('ex1', 'billing@jeu-exemple.com', 'Jeu Exemple', 'Payment declined', 'Your payment of €4.99 was declined. Update your payment method.', '2026-11-29T05:00:00Z'); F.ex2 = th('ex2', 'billing@jeu-exemple.com', 'Jeu Exemple', 'Payment failed', 'We could not process your payment of €4.99.', '2026-11-29T05:30:00Z');
    const Rn = createRadar({file: path.join(DIR, 'radar68n.json'), gmail: {lie: () => true, chercher: async (q) => (/newer_than:3d/.test(q) && /subject:/.test(q) ? {threads: [{id: 'ex1'}, {id: 'ex2'}]} : {threads: []}), fil: async (id) => F[id]}, push: async (m) => { pushs.push(m); return []; }, now: () => Date.parse('2026-11-29T06:00:00Z')});
    Rn.brut().scan = {fini: 1}; await Rn.lireMaintenant();
    ok('Radar 0.68 : deux mails le même matin pour le même paiement échoué : une alerte, une seule notification', pushs.filter((m) => /Paiement échoué/.test(m.title)).length === 1 && Rn.etat().alertes.filter((a) => a.type === 'echec').length === 1, JSON.stringify(pushs.map((m) => m.title))); }
  /* 0.68.0 : une lecture qui ne répond plus ne bloque plus rien ; une version d'avant (6) est relue sans perdre ce qu'il voyait */
  { const lents = [], F2 = {ok1: {id: 'ok1', messages: [{id: 'mo1', threadId: 'ok1', sender: 'factures@eau-exemple.fr', addressDisplayNames: [{displayName: 'Eau Exemple'}], subject: 'Votre facture', plaintextBody: 'Montant TTC : 21,30 €.', date: '2026-11-02T08:00:00Z'}]}};
    const Rb = createRadar({file: path.join(DIR, 'radar68b.json'), gmail: {lie: () => true, chercher: async (q) => (/after:2026\/11/.test(q) && /subject:/.test(q) ? {threads: [{id: 'bloque'}, {id: 'ok1'}]} : {threads: []}), fil: (id) => (id === 'bloque' ? (lents.push(id), new Promise(() => {})) : Promise.resolve(F2[id]))},
      now: () => Date.parse('2026-11-23T09:00:00Z'), moisDepart: 1, delaiGmail: 40});
    await Rb.lireMaintenant();
    ok('Radar 0.68 : un fil que Gmail ne rend jamais est abandonné au bout du délai (90 s en service) : la lecture continue et finit', lents.length === 1 && !!Rb.etat().scan.fini && !Rb.etat().scan.erreur && Rb.brut().releves.length === 1, JSON.stringify(Rb.etat().scan));
    let horloge = Date.parse('2026-11-23T09:00:00Z'), bloquer = true; const qs = [];
    const Rf = createRadar({file: path.join(DIR, 'radar68f.json'), gmail: {lie: () => true, chercher: (q) => { qs.push(q); return bloquer ? new Promise(() => {}) : Promise.resolve({threads: []}); }, fil: async () => ({messages: []})},
      now: () => horloge, moisDepart: 2, delaiGmail: 3600e3, bloquee: 15 * 60e3});
    Rf.traiter('GET', '/api/radar', null); await new Promise((z) => setTimeout(z, 20));
    const avantFig = Rf.etat().scan.enCours; horloge += 20 * 60e3; bloquer = false;
    const rf = await Rf.traiter('POST', '/api/radar/lire', async () => ({})); await Rf.attendre();
    ok('Radar 0.68 : une lecture figée (rien de Gmail depuis 20 min) est abandonnée et « Relire » en lance une nouvelle, qui finit (avant : le bouton renvoyait la lecture bloquée)', avantFig && rf.status === 202 && !!Rf.etat().scan.fini && !Rf.etat().scan.erreur && qs.length > 1, JSON.stringify([Rf.etat().scan, qs.length]));
    /* version 6 (0.66.0/0.67.0) : relue avec les règles de 0.68.0 ; ce qu'il voyait reste affiché, sans les « Plus de facture » répétées (fausses) */
    const f6 = path.join(DIR, 'radar68v6.json'), sil6 = [1, 2, 3].map((i) => ({id: 'zf1202608' + i, date: '2026-11-22', type: 'silence', titre: 'Plus de facture', service: 'Club Exemple', fixe: 'f1', dernier: '2026-0' + (5 + i) + '-10'}));
    fs.writeFileSync(f6, JSON.stringify({version: 6, fixes: [{id: 'f1', service: 'Club Exemple', montant: 29.9, jour: 10, rythme: 'mensuel', source: 'mail', cle: 'club-exemple.fr'}], scan: {fini: 1, mois: 13, total: 13},
      alertes: sil6.concat([{id: 'ax', date: '2026-11-20', type: 'echec', titre: 'Paiement échoué', service: 'Video Exemple'}]), propositions: [{id: 'pz', service: 'Eau Exemple', montant: 21.3, jour: 6, rythme: 'mensuel', cle: 'eau-exemple.fr'}], ponctuels: [{id: 'e1', date: '2026-12-03', service: 'Paiement en 4 fois : BOUTIQUE EXEMPLE', montant: 20}]}));
    let ouvre6; const porte6 = new Promise((z) => { ouvre6 = z; });
    const R6b = createRadar({file: f6, gmail: {lie: () => true, chercher: async () => { await porte6; return {threads: []}; }, fil: async () => ({messages: []})}, now: () => Date.parse('2026-11-23T09:00:00Z'), moisDepart: 2});
    const v0 = R6b.etat();
    R6b.traiter('GET', '/api/radar', null); await new Promise((z) => setTimeout(z, 10)); const v1 = R6b.etat(); ouvre6(); await R6b.attendre(); const v2 = R6b.etat();
    ok('Radar 0.68 : une lecture de 0.66/0.67 est refaite avec les nouvelles règles ; pendant ce temps, ses propositions et ses échéances restent affichées, sans les 3 « Plus de facture » fausses', R6b.brut().version === 7 && v0.relecture && v0.propositions.length === 1 && v0.ponctuels.length === 1
      && v0.alertes.length === 1 && v0.alertes[0].type === 'echec' && v1.scan.enCours && v1.scan.complet && !v2.relecture && v2.scan.fini && v2.fixes.length === 1, JSON.stringify([v0.alertes, v1.scan, v2.scan])); }
  /* 0.77.0 : le rappel de PayPal redonne « votre prochain échéancier » (les échéances restantes) : ce n'est pas un autre achat. Montants inventés. */
  { const fil = (id, objet, texte, date) => ({id, messages: [{id: 'm' + id, threadId: id, sender: 'service@paypal.fr', addressDisplayNames: [{displayName: 'PayPal', emailAddress: 'service@paypal.fr'}], subject: objet, plaintextBody: texte, date, labelIds: []}]});
    const rappel = (id, prochaine, solde, suite, date) => fil(id, "L'échéance de votre Paiement en 4X approche", '| Votre prochaine échéance de 25,00 € EUR sera due le ' + prochaine + '. Nous débiterons automatiquement votre carte. |\n| Montant du paiement |\n| 25,00 € EUR |\n| Date d\'échéance |\n| ' + prochaine + ' |\n| Marchand |\n| ATELIER EXEMPLE |\n| Solde actuel |\n| ' + solde + ' € EUR |\n' + (suite ? '| Pour rappel, voici votre prochain échéancier de paiement. |\n| ' + suite + ' |\n' : '') + '| Ces montants n\'incluent pas les paiements manqués. |', date);
    const plan = fil('pa', 'Votre Paiement en 4X est prêt', "| Votre achat de 100,00 € EUR auprès de ATELIER EXEMPLE a été divisé en 4 échéances. |\n| * 25,00 € EUR dus aujourd'hui * 25,00 € EUR le 26 août 2026 * 25,00 € EUR le 25 septembre 2026 * 25,00 € EUR le 24 octobre 2026 |", '2026-07-27T09:05:00Z');
    const r1 = rappel('ra', '26 août 2026', '75,00', '* 25,00 € EUR le 25 septembre 2026 * 25,00 € EUR le 24 octobre 2026', '2026-08-22T23:34:00Z'), r2 = rappel('rb', '25 septembre 2026', '50,00', '* 25,00 € EUR le 24 octobre 2026', '2026-09-21T23:30:00Z'), r3 = rappel('rc', '24 octobre 2026', '25,00', '', '2026-10-20T23:30:00Z');
    const boite = (liste) => { const F = Object.fromEntries(liste.map((t) => [t.id, t])); return {lie: () => true, chercher: async (q) => { const m = q.match(/after:(\d{4})\/(\d{2})/); return {threads: m ? Object.values(F).filter((t) => t.messages[0].date.startsWith(m[1] + '-' + m[2])).map((t) => ({id: t.id})) : []}; }, fil: async (id) => F[id]}; };
    const muet = async () => ({ok: true, text: '[]'});
    const f1 = path.join(DIR, 'radar77a.json'), Ra = createRadar({file: f1, gmail: boite([plan, r1, r2, r3]), claude: muet, now: () => Date.parse('2026-11-24T09:00:00Z'), moisDepart: 5});
    await Ra.traiter('GET', '/api/radar', null); await Ra.attendre();
    const pa = Ra.etat().plans.filter((p) => p.service === 'ATELIER EXEMPLE');
    ok('Radar 0.77 : un achat en 4 fois et ses trois rappels (qui redonnent les 3, puis 2 échéances restantes) font UN plan de 100 €, 4 échéances, pas trois achats de 100, 75 et 50 €',
      pa.length === 1 && pa[0].total === 100 && pa[0].echeances.length === 4 && pa[0].fois === 4, JSON.stringify(pa.map((p) => [p.total, p.echeances.length])));
    /* les rappels lus avant le plan (le plan arrive en dernier) : même résultat */
    const f2 = path.join(DIR, 'radar77b.json'), tard = {...plan, messages: [{...plan.messages[0], date: '2026-11-20T09:05:00Z', plaintextBody: plan.messages[0].plaintextBody.replace("dus aujourd'hui", 'le 27 juillet 2026')}]};
    const Rb = createRadar({file: f2, gmail: boite([r1, r2, tard]), claude: muet, now: () => Date.parse('2026-11-24T09:00:00Z'), moisDepart: 5});
    await Rb.traiter('GET', '/api/radar', null); await Rb.attendre();
    const pb = Rb.etat().plans.filter((p) => p.service === 'ATELIER EXEMPLE');
    ok('Radar 0.77 : les rappels lus avant le mail du plan le rejoignent quand il arrive (un seul plan de 4 échéances)', pb.length === 1 && pb[0].echeances.length === 4 && pb[0].total === 100, JSON.stringify(pb.map((p) => [p.total, p.echeances.length, p.partiel])));
    /* les doublons déjà enregistrés par une version d'avant s'en vont au démarrage ; deux vrais achats chez le même marchand restent deux */
    const e4 = [['2026-07-27', true], ['2026-08-26', true], ['2026-09-25', true], ['2026-10-24', true]].map(([date, payee]) => ({date, montant: 25, payee})), p0 = {cle: 'paypal:atelier exemple', dom: 'paypal.fr', service: 'ATELIER EXEMPLE', via: 'PayPal', fil: '', objet: '', fois: 4, date: '2026-07-27', maj: '2026-10-24'};
    const f3 = path.join(DIR, 'radar77c.json');
    fs.writeFileSync(f3, JSON.stringify({version: 7, scan: {fini: true}, plans: {plA: {...p0, id: 'plA', total: 100, echeances: e4}, plB: {...p0, id: 'plB', total: 75, echeances: e4.slice(1).map((e) => ({...e, payee: false}))}, plC: {...p0, id: 'plC', total: 50, echeances: e4.slice(2).map((e) => ({date: e.date, montant: 25}))},
      plD: {...p0, id: 'plD', total: 180, echeances: [['2026-08-02'], ['2026-09-02'], ['2026-10-02'], ['2026-11-02']].map(([date]) => ({date, montant: 45}))}}}));
    const Rc = createRadar({file: f3, gmail: boite([]), claude: muet, now: () => Date.parse('2026-11-24T09:00:00Z'), moisDepart: 1});
    const brut = JSON.parse(fs.readFileSync(f3, 'utf8')).plans;
    ok('Radar 0.77 : au démarrage, trois plans enregistrés pour un seul achat (100, 75 et 50 €) n\'en font plus qu\'un, ses échéances payées gardées ; un autre achat chez le même marchand (4 × 45 €) reste',
      Object.keys(brut).sort().join() === 'plA,plD' && brut.plA.echeances.length === 4 && brut.plA.echeances.every((e) => e.payee) && Rc.etat().plans.filter((p) => p.service === 'ATELIER EXEMPLE').length === 2, JSON.stringify(Object.keys(brut)));
  }
  /* 0.80.0 : les dépenses courantes (montants inventés) : ce qui reste à dépenser selon la façon de compter */
  { const D = (j, m = 10) => J(2026, m, j), fin = J(2026, 10, 30), de = (c, a, b = fin) => courantes([c], a, b)[0];
    const env = {service: 'Courses', mode: 'enveloppe', montant: 400}, r = [1, 7, 8, 14, 15, 16, 21, 22, 30].map((j) => de(env, D(j)).montant);
    ok('Radar 0.80 : un budget de 400 € par mois, un quart par semaine : tout le 1er et le 7, les trois quarts du 8 au 14, la moitié du 15 au 21 (« il reste deux semaines »), un quart du 22 à la fin',
      r.join() === '400,400,300,300,200,200,200,100,100', r.join());
    const p1 = de(env, D(16), D(28)).montant, p2 = de(env, D(25), J(2026, 11, 5)).montant, p3 = de({...env, montant: 100.03}, D(1)).montant;
    ok('Radar 0.80 : jusqu\'à une paie le 28 : la moitié (la dernière semaine a commencé avant) ; du 25 novembre au 5 décembre : le dernier quart et le premier du mois suivant ; les centimes ne se perdent pas',
      p1 === 200 && p2 === 200 && p3 === 100.03, [p1, p2, p3].join());
    const men = {service: 'Ménage', mode: 'semaine', montant: 50, jour: 4}, s1 = de(men, D(1)), s2 = de(men, D(20)), s3 = de(men, D(27));
    ok('Radar 0.80 : 50 € chaque jeudi : 4 passages du 1er au 30 novembre 2026, 1 seul à partir du 20 (le 26), plus aucun le 27', s1.n === 4 && s1.montant === 200 && s2.n === 1 && s2.montant === 50 && s3.n === 0 && s3.montant === 0, JSON.stringify([s1.n, s2.n, s3.n]));
    const coif = {service: 'Coiffeur', mode: 'mois', montant: 30, jour: 12}, bou = {service: 'Boucherie', mode: 'mois', montant: 120, faits: []};
    const m = [de(coif, D(10)).montant, de(coif, D(13)).montant, de(coif, D(13), J(2026, 11, 15)).montant, de(bou, D(29)).montant, de({...bou, faits: ['2026-11']}, D(3)).montant, de(bou, D(29), J(2026, 11, 5)).montant];
    ok('Radar 0.80 : une fois par mois : avec un jour, elle compte jusqu\'à ce jour (puis au mois suivant si la période y va) ; sans jour, elle compte ce mois-ci jusqu\'au bout, plus du tout une fois dite faite, et pas pour le mois d\'après',
      m.join() === '30,0,30,120,0,120', m.join());
    const fc = path.join(DIR, 'radar80.json'), Rc = createRadar({file: fc, gmail: {lie: () => true, chercher: async () => ({threads: []}), fil: async () => ({messages: []})}, claude: async () => ({ok: true, text: '[]'}), now: () => Date.parse('2026-11-16T09:00:00Z'), moisDepart: 1});
    const set = (valeur) => Rc.traiter('POST', '/api/radar/set', async () => ({cle: 'courantes', valeur}));
    const bon = await set([{service: 'Courses', type: 'courses', mode: 'enveloppe', montant: '400'}, {service: 'Ménage', type: 'menage', mode: 'semaine', montant: 50, jour: 4}, {service: 'Boucherie', type: 'boucherie', mode: 'mois', montant: 120, faits: ['2026-11', 'n\'importe quoi']}]);
    const mauvais = [await set([{service: '', mode: 'enveloppe', montant: 10}]), await set([{service: 'X', mode: 'autre', montant: 10}]), await set([{service: 'X', mode: 'semaine', montant: 10}]), await set([{service: 'X', mode: 'mois', montant: 0}]), await set('rien')].map((x) => x.status);
    const lu = JSON.parse(fs.readFileSync(fc, 'utf8')).courantes;
    ok('Radar 0.80 : la liste s\'enregistre (identifiant donné, jour et « fait ce mois-ci » nettoyés), une ligne incomplète est refusée sans rien changer (nom vide, façon inconnue, jour manquant, montant nul)',
      bon.status === 200 && bon.body.courantes.length === 3 && bon.body.courantes.every((c) => /^dc/.test(c.id)) && bon.body.courantes[2].faits.join() === '2026-11' && mauvais.join() === '400,400,400,400,400' && lu.length === 3 && lu[1].jour === 4, JSON.stringify([bon.status, mauvais]));
  }
  /* 0.81.0 : suivi du réel, reste à vivre, le mois complet, six mois (montants inventés) */
  { const D = (j) => J(2026, 10, j), fin = J(2026, 10, 30), de = (c, a, b = fin) => courantes([c], a, b)[0].montant;
    const env = {service: 'Courses', type: 'courses', mode: 'enveloppe', montant: 400};
    const r = [de({...env, reels: [{d: '2026-11-03', m: 350}]}, D(16)), de({...env, reels: [{d: '2026-11-03', m: 20}]}, D(16)), de({...env, reels: [{d: '2026-11-03', m: 500}]}, D(16)), de({...env, reels: [{d: '2026-10-20', m: 390}]}, D(16)),
      de({service: 'Boucherie', mode: 'mois', montant: 120, reels: [{d: '2026-11-08', m: 95}]}, D(16)), de({service: 'Boucherie', mode: 'mois', montant: 120, reels: [{d: '2026-10-08', m: 95}]}, D(16))];
    ok('Radar 0.81 : ce qu\'il a noté borne ce qui reste d\'un budget (350 € notés sur 400 : 50 au lieu de 200 ; 20 € notés : toujours 200 ; 500 € : 0), les notes d\'un autre mois ne comptent pas ; une dépense « une fois par mois » notée ce mois-ci est faite',
      r.join() === '50,200,0,200,0,120', r.join());
    let quand = Date.parse('2026-11-16T09:00:00Z');
    const fc = path.join(DIR, 'radar81.json'), Rm = createRadar({file: fc, gmail: {lie: () => true, chercher: async () => ({threads: []}), fil: async () => ({messages: []})}, claude: async () => ({ok: true, text: '[]'}), now: () => quand, moisDepart: 1});
    const set = (cle, valeur) => Rm.traiter('POST', '/api/radar/set', async () => ({cle, valeur}));
    await set('fixes', [{service: 'Loyer exemple', cat: 'Logement', montant: 100, jour: 10, rythme: 'mensuel'}]);
    const sc = await set('courantes', [{...env, reels: [{d: '2026-11-03', m: 60.5}, {d: '2026-11-10', m: '39,50'}, {d: 'pas une date', m: 5}, {d: '2025-01-01', m: 5}, {d: '2026-11-12', m: -3}]}, {service: 'Ménage', type: 'menage', mode: 'semaine', montant: 50, jour: 4}, {service: 'Boucherie', type: 'boucherie', mode: 'mois', montant: 120}]);
    const sr = await set('revenus', {jour: 28, avance: true, montant: '3000'}), m = sr.body.mois, ev = m.evolution;
    ok('Radar 0.81 : les notes s\'enregistrent nettoyées (date valable, moins de 13 mois, montant positif) ; le montant de la paie aussi, facultatif',
      sc.status === 200 && sc.body.courantes[0].reels.length === 2 && sc.body.courantes[0].reels[1].m === 39.5 && sr.body.revenus.montant === 3000 && !('montant' in (await set('revenus', {jour: 28, montant: 'abc'})).body.revenus) && (await set('revenus', {jour: 28, avance: true, montant: 3000})).status === 200, JSON.stringify(sc.body.courantes[0].reels));
    ok('Radar 0.81 : le mois complet : prélèvements 100 € + dépenses courantes 720 € (400 + 4 jeudis à 50 + 120) = 820 € ; postes « Alimentation » 520 € et « Maison » 200 € marqués estimés ; 100 € notés dépensés ; reste à vivre 3 000 − 820 = 2 180 €',
      m.totalFixes === 100 && m.totalCourantes === 720 && m.total === 820 && m.reel === 100 && m.paie === 3000 && m.resteAVivre === 2180 && m.postes.find((x) => x.label === 'Alimentation').montant === 520 && m.postes.find((x) => x.label === 'Alimentation').courant === true
      && /Courses, Boucherie · estimé/.test(m.postes.find((x) => x.label === 'Alimentation').note) && m.postes.find((x) => x.label === 'Maison').montant === 200 && m.postes.find((x) => x.label === 'Logement').montant === 100, JSON.stringify([m.totalFixes, m.totalCourantes, m.total, m.reel, m.resteAVivre, m.postes.map((x) => [x.label, x.montant])]));
    ok('Radar 0.81 : six mois : novembre 2026 en dernier (100 + 720), les mois d\'avant la saisie n\'ont que leurs prélèvements (dépenses courantes inconnues)',
      ev.length === 6 && ev[5].mois === '2026-11' && ev[5].fixes === 100 && ev[5].courantes === 720 && ev[5].total === 820 && ev[5].reel === 100 && ev[4].mois === '2026-10' && ev[4].courantes === null && ev[4].total === 100 && ev[0].mois === '2026-06', JSON.stringify(ev.map((x) => [x.mois, x.fixes, x.courantes])));
    quand = Date.parse('2026-12-03T09:00:00Z'); const dec = Rm.etat().mois, garde = JSON.parse(fs.readFileSync(fc, 'utf8')).evolution;
    ok('Radar 0.81 : un mois plus tard, novembre garde le total de ses dépenses courantes (720 €, retenu au fil de l\'eau) et sert de comparaison ; décembre a 5 jeudis',
      dec.evolution[4].mois === '2026-11' && dec.evolution[4].courantes === 720 && dec.precedent === 820 && dec.totalCourantes === 770 && garde['2026-11'] === 720 && garde['2026-12'] === 770, JSON.stringify([dec.evolution[4], dec.totalCourantes, garde]));
  }
  /* 0.93.0 : « déjà dépensé ce mois » et l'historique mois par mois (services et montants inventés) */
  { const fx = [{id: 'fa', service: 'Loyer exemple', cat: 'Logement', montant: 100, jour: 10, rythme: 'mensuel'}, {id: 'fb', service: 'Box exemple', cat: 'Télécoms', montant: 30, jour: 20, rythme: 'mensuel'},
      {id: 'fc', service: 'Salle exemple', cat: 'Autres', montant: 25, jour: 5, rythme: 'mensuel', fin: '2026-10-31'}, {id: 'fd', service: 'Assurance exemple', cat: 'Assurances', montant: 40, jour: 16, rythme: 'mensuel'}];
    const cr = [{id: 'dca', service: 'Courses', type: 'courses', mode: 'enveloppe', montant: 400, reels: [{d: '2026-11-03', m: 60.5}, {d: '2026-11-10', m: 39.5}, {d: '2026-10-28', m: 15}]},
      {id: 'dcb', service: 'Boucherie', type: 'boucherie', mode: 'mois', montant: 120, faits: ['2026-11']}, {id: 'dcc', service: 'Ménage', type: 'menage', mode: 'semaine', montant: 50, jour: 4}];
    const plans = {pl1: {id: 'pl1', service: 'Boutique exemple', fois: 3, total: 88.65, date: '2026-10-05', maj: '2026-10-05', echeances: [{date: '2026-10-05', montant: 29.55, payee: true}, {date: '2026-11-05', montant: 29.55}, {date: '2026-12-05', montant: 29.55}]},
      pl2: {id: 'pl2', service: 'Magasin exemple', fois: 2, total: 155.54, date: '2026-11-08', maj: '2026-11-08', echeances: [{date: '2026-11-08', montant: 77.77}, {date: '2026-12-08', montant: 77.77}]}};
    /* la fonction seule : du 1er au 15 novembre, les notes de tout le mois */
    const d0 = depenseEntre({fixes: fx, courantes: cr, plans, plansRetires: ['pl2']}, J(2026, 10, 1), J(2026, 10, 15), {notesJusqua: J(2026, 10, 30)});
    ok('Radar 0.93 : déjà dépensé du 1er au 15 novembre : le loyer du 10 (100 €) ; pas la box du 20, ni l’assurance du 16, ni la salle finie en octobre ; l’échéance du 5 d’un paiement en 3 fois (29,55 €), pas celle d’un paiement « plus à payer » ; les notes de novembre (60,50 + 39,50) et la boucherie cochée « Fait ce mois-ci » (120 €) ; 0.99 : le ménage du jeudi, jamais noté, compte pour ses deux passages écoulés d’après le budget (2 × 50 €, « estimé »), pas les courses, qu’il note ; 449,55 € en tout',
      d0.fixes === 100 && d0.nFixes === 1 && d0.plans === 29.55 && d0.nPlans === 1 && d0.courantes === 320 && d0.nNotes === 5 && d0.courantesBudget === 100 && d0.nBudget === 2 && d0.lignes.filter((l) => l.budget).every((l) => l.estime && l.service === 'Ménage' && l.montant === 50) && d0.lignes.filter((l) => l.budget).map((l) => l.date).join() === '2026-11-05,2026-11-12' && !d0.lignes.some((l) => l.budget && l.service === 'Courses') && d0.total === 449.55 && d0.lignes.length === 7 && d0.lignes.find((l) => l.fait).service === 'Boucherie'
      && JSON.stringify(d0.postes.map((x) => [x.label, x.montant, !!x.courant])) === JSON.stringify([['Alimentation', 220, true], ['Logement', 100, false], ['Maison', 100, true], ['Paiements en plusieurs fois', 29.55, false]]), JSON.stringify([d0.fixes, d0.plans, d0.courantes, d0.total, d0.postes]));
    const dv = depenseEntre({fixes: fx, courantes: cr, plans}, J(2026, 10, 1), J(2026, 9, 31), {notesJusqua: J(2026, 10, 30)}), dp = depenseEntre({fixes: [], courantes: [], plans: {p: {id: 'p', service: 'x', echeances: [{date: '2026-11-25', montant: 10, payee: true}, {date: '2026-11-26', montant: 10}]}}}, J(2026, 10, 1), J(2026, 10, 15), {notesJusqua: J(2026, 10, 30)});
    ok('Radar 0.93 : le 1er du mois, aucune dépense fixe n’est encore passée (les notes du mois comptent) ; une échéance qu’un mail dit payée compte même avant sa date, une échéance à venir non',
      dv.fixes === 0 && dv.plans === 0 && dv.courantes === 220 && dp.plans === 10 && dp.nPlans === 1, JSON.stringify([dv.fixes, dv.plans, dv.courantes, dp.plans]));
    /* le Radar : lundi 16 novembre 2026 */
    let quand = Date.parse('2026-11-16T09:00:00Z'); const pushes = [], logs = [];
    const fh = path.join(DIR, 'radar93.json');
    fs.writeFileSync(fh, JSON.stringify({version: 7, fixes: fx, courantes: cr, plans, plansRetires: ['pl2'], scan: {fini: quand, lus: 0, mois: 1, total: 1}, revenus: {jour: 28, avance: true}}), {mode: 0o600});
    const Rh = createRadar({file: fh, gmail: {lie: () => true, chercher: async () => ({threads: []}), fil: async () => ({messages: []})}, claude: async () => ({ok: true, text: '[]'}), now: () => quand, moisDepart: 1, push: async (m) => { pushes.push(m); return []; }, log: (t) => logs.push(t)});
    const lu = () => JSON.parse(fs.readFileSync(fh, 'utf8')), set = (cle, valeur) => Rh.traiter('POST', '/api/radar/set', async () => ({cle, valeur}));
    const m1 = Rh.etat().mois, r1 = resteA(fx, {jour: 28, avance: true}, J(2026, 10, 16), 'mois');
    ok('Radar 0.93 : la page reçoit « déjà dépensé ce mois » (349,55 € : 100 de dépenses fixes, 29,55 d’échéances, 220 de dépenses courantes), jusqu’à hier (15/11), avec le détail ; les dépenses fixes déjà passées et le reste à payer d’ici la fin du mois font le mois entier (100 + 70 = 170)',
      m1.depense.total === 449.55 && m1.depense.fixes === 100 && m1.depense.plans === 29.55 && m1.depense.courantes === 320 && m1.depense.courantesBudget === 100 && m1.depense.jusqua === '2026-11-15' && m1.depense.mois === '2026-11' && m1.depense.lignes.length === 7 && m1.depense.postes.length === 4
      && r1.total === 70 && m1.depense.fixes + r1.total === m1.totalFixes, JSON.stringify([m1.depense.total, m1.depense.fixes, r1.total, m1.totalFixes]));
    Rh.plan('pl2', 'remettre'); const remis = Rh.etat().mois.depense.plans; Rh.plan('pl2', 'retirer'); const redit = Rh.etat().mois.depense.plans, jourDit = Rh.brut().plansRetiresLe.pl2;
    delete Rh.brut().plansRetiresLe.pl2;   /* la suite du banc garde un paiement retiré sans jour connu (comme avant la 0.99) */
    await set('fixes', fx.filter((f) => f.id !== 'fa')); const retiree = Rh.etat().mois.depense; await set('fixes', fx);
    ok('Radar 0.93 puis 0.99 : un paiement remis « à payer » recompte son échéance passée (29,55 + 77,77) ; redit « plus à payer » aujourd’hui, il GARDE ses échéances déjà passées (son choix du 27/11/2026) ; retiré sans jour connu (avant la 0.99), il ne les comptait pas ; une dépense fixe retirée de la liste n’est plus comptée',
      remis === 107.32 && m1.depense.plans === 29.55 && redit === 107.32 && jourDit === '2026-11-16' && Rh.etat().mois.depense.plans === 29.55 && retiree.fixes === 0 && retiree.total === 349.55 && Rh.etat().mois.depense.fixes === 100, JSON.stringify([remis, retiree.fixes, retiree.total]));
    const h1 = m1.historique, f1 = lu();
    ok('Radar 0.93 : avant la première clôture, l’historique montre les cinq mois d’avant, « estimés » d’après les dépenses fixes d’aujourd’hui (octobre : 170 + 25 de la salle + 15 notés), rien de clos ; le fichier retient le mois suivi (2026-11), droits 600',
      h1.length === 5 && h1[0].mois === '2026-10' && h1[0].libelle === 'octobre 2026' && h1[0].estime === true && h1[0].fixes === 195 && h1[0].courantes === 15 && h1[0].total === 210 && h1[4].mois === '2026-06' && h1.every((x) => x.estime && !x.clos)
      && f1.historique.suivi === '2026-11' && Object.keys(f1.historique.mois).length === 0 && (fs.statSync(fh).mode & 0o777) === 0o600, JSON.stringify([h1.map((x) => [x.mois, x.total]), f1.historique]));
    await set('revenus', {jour: 28, avance: true, montant: 3000});
    /* le premier tic de décembre (00 h 05 à Paris) clôt novembre : aucune notification, rien au journal */
    const nP = pushes.length, nL = logs.length; quand = Date.parse('2026-11-30T23:05:00Z'); Rh.tic(); await Rh.attendre();
    const f2 = lu(), nov = f2.historique.mois['2026-11'];
    ok('Radar 0.93 : le premier tic de décembre garde le bilan de novembre : 170 € de dépenses fixes, 29,55 € d’échéances, 220 € de dépenses courantes notées (419,55 €), par poste, le budget retenu (720 €), le reste à vivre (3 000 − 419,55 = 2 580,45 €), la date de clôture ; aucune notification, aucune ligne de journal',
      !!nov && nov.fixes === 170 && nov.plans === 29.55 && nov.courantes === 420 && nov.total === 619.55 && nov.prevu === 720 && nov.paie === 3000 && nov.resteAVivre === 2380.45 && nov.clos === '2026-12-01' && !nov.reconstitue && nov.postes.find((x) => x.label === 'Alimentation').montant === 220
      && nov.postes.find((x) => x.label === 'Logement').n === 1 && f2.historique.suivi === '2026-12' && pushes.length === nP && logs.length === nL && (fs.statSync(fh).mode & 0o777) === 0o600, JSON.stringify([nov, pushes.length - nP, logs.slice(nL)]));
    /* le bilan gardé ne bouge plus : le loyer passe à 999 €, la paie change, une note est ajoutée en novembre après coup */
    quand = Date.parse('2026-12-03T09:00:00Z');
    await set('fixes', fx.map((f) => (f.id === 'fa' ? {...f, montant: 999} : f))); await set('revenus', {jour: 28, avance: true, montant: 4000});
    const m3 = Rh.etat().mois, n3 = m3.historique.find((x) => x.mois === '2026-11');
    ok('Radar 0.93 : le mois clos ne bouge plus (le loyer passé à 999 € et la paie à 4 000 € changent décembre, pas novembre) ; les « six mois » lisent le bilan gardé ; octobre, jamais suivi, reste « estimé » ; le mois en cours est calculé en direct (déjà dépensé au 2/12 : rien de passé)',
      n3.fixes === 170 && n3.total === 619.55 && n3.resteAVivre === 2380.45 && n3.libelle === 'novembre 2026' && !n3.estime && m3.historique[0].mois === '2026-11' && m3.historique[1].mois === '2026-10' && m3.historique[1].estime === true && m3.historique[1].fixes === 1094
      && m3.evolution[4].mois === '2026-11' && m3.evolution[4].fixes === 170 && m3.evolution[4].courantes === 720 && m3.evolution[4].total === 890 && m3.precedent === 890 && m3.depense.mois === '2026-12' && m3.depense.fixes === 0 && m3.depense.total === 0 && m3.paie === 4000,
      JSON.stringify([n3, m3.historique.slice(0, 2).map((x) => [x.mois, x.fixes, x.estime]), m3.evolution[4], m3.depense.total]));
    await set('fixes', fx);
    /* rattrapage : le serveur est resté arrêté de décembre à mars */
    quand = Date.parse('2027-03-10T09:00:00Z'); const m4 = Rh.etat().mois, f4 = lu().historique;
    ok('Radar 0.93 : serveur arrêté de décembre à mars : au premier calcul, décembre (le dernier mois suivi) est clos, janvier et février sont rattrapés et dits « reconstitués » ; novembre est toujours là ; du plus récent au plus ancien',
      Object.keys(f4.mois).sort().join() === '2026-11,2026-12,2027-01,2027-02' && !f4.mois['2026-12'].reconstitue && f4.mois['2027-01'].reconstitue === true && f4.mois['2027-02'].reconstitue === true && f4.mois['2027-02'].clos === '2027-03-10' && f4.suivi === '2027-03'
      && f4.mois['2026-12'].fixes === 170 && f4.mois['2026-12'].plans === 29.55 && m4.historique.slice(0, 4).map((x) => x.mois).join() === '2027-02,2027-01,2026-12,2026-11' && m4.historique[4].mois === '2026-10' && m4.historique[4].estime === true,
      JSON.stringify([Object.keys(f4.mois), m4.historique.map((x) => x.mois)]));
    /* l'horloge recule : rien n'est clos ni effacé */
    quand = Date.parse('2027-01-15T09:00:00Z'); Rh.etat(); const f5 = lu().historique; quand = Date.parse('2027-03-10T09:00:00Z');
    ok('Radar 0.93 : une horloge qui recule ne clôt ni n’efface rien', Object.keys(f5.mois).length === 4 && f5.suivi === '2027-03', JSON.stringify(f5.suivi));
    /* 40 mois de suite : au moins 24 mois gardés */
    for (let k = 1; k <= 40; k++) { quand = Date.UTC(2027, 2 + k, 1, 3, 0, 0); Rh.tic(); }
    await Rh.attendre(); const f6 = lu().historique, cles = Object.keys(f6.mois).sort(), m6 = Rh.etat().mois;
    ok('Radar 0.93 : quarante mois plus tard, l’historique garde les ' + HISTO_MOIS + ' derniers mois clos (24 au moins), un par mois, sans trou ; la page les reçoit du plus récent au plus ancien ; toujours aucune notification',
      HISTO_MOIS >= 24 && cles.length === HISTO_MOIS && cles[cles.length - 1] === '2030-06' && cles[0] === '2027-07' && m6.historique.length === HISTO_MOIS && m6.historique[0].mois === '2030-06' && m6.historique[23].mois === '2028-07' && m6.historique.every((x, i, l) => !i || l[i - 1].mois > x.mois)
      && m6.historique.every((x) => !x.estime && x.fixes === 170) && pushes.length === nP, JSON.stringify([cles.length, cles[0], cles[cles.length - 1], pushes.length - nP]));
    /* un fichier d'avant 0.93.0 est relu tel quel : rien n'est perdu, l'historique s'ajoute seul */
    const fv = path.join(DIR, 'radar-avant93.json'), vieux = {version: 7, fixes: fx, courantes: cr, revenus: {jour: 28, avance: true, montant: 3000}, notif: {veille: true, seuil: 20, echec: true}, evolution: {'2026-10': 500, '2026-11': 720}, plans, plansRetires: ['pl2'], scan: {fini: 1, lus: 3, mois: 1, total: 1}, refus: ['exemple.fr'], alertesVues: {a1: 5}};
    fs.writeFileSync(fv, JSON.stringify(vieux), {mode: 0o600}); quand = Date.parse('2026-11-26T09:00:00Z');
    const Rv = createRadar({file: fv, gmail: {lie: () => true, chercher: async () => ({threads: []}), fil: async () => ({messages: []})}, claude: async () => ({ok: true, text: '[]'}), now: () => quand, moisDepart: 1});
    const mv = Rv.etat().mois, apres = JSON.parse(fs.readFileSync(fv, 'utf8'));
    ok('Radar 0.93 : un radar.json d’avant est relu tel quel (dépenses fixes, dépenses courantes et leurs notes, paie, budgets retenus, paiements en plusieurs fois, refus : rien de perdu) ; octobre, dont le budget avait été retenu, est clos « reconstitué » ; novembre continue en direct',
      Object.keys(vieux).every((k) => JSON.stringify(apres[k]) === JSON.stringify(vieux[k])) && apres.historique.suivi === '2026-11' && Object.keys(apres.historique.mois).join() === '2026-10' && apres.historique.mois['2026-10'].reconstitue === true && apres.historique.mois['2026-10'].prevu === 500
      && apres.historique.mois['2026-10'].courantes === 265 && mv.depense.mois === '2026-11' && mv.depense.fixes === 170 && mv.historique[0].mois === '2026-10' && !mv.historique[0].estime && mv.historique[1].estime === true, JSON.stringify([Object.keys(vieux).filter((k) => JSON.stringify(apres[k]) !== JSON.stringify(vieux[k])), apres.historique]));
    /* un historique abîmé (édition à la main) : remis à neuf sans erreur, le reste intact */
    const fa = path.join(DIR, 'radar-abime93.json'); fs.writeFileSync(fa, JSON.stringify({version: 7, fixes: fx, historique: ['pas', 'un', 'objet']}), {mode: 0o600});
    const Ra = createRadar({file: fa, gmail: {lie: () => false}, now: () => quand}); let jete = null; try { Ra.etat(); Ra.tic(); } catch (e) { jete = e; }
    ok('Radar 0.93 : un historique illisible dans le fichier repart de zéro sans erreur ; les dépenses fixes restent', !jete && JSON.parse(fs.readFileSync(fa, 'utf8')).historique.suivi === '2026-11' && Ra.etat().fixes.length === 4, String(jete));
    /* sur le serveur seulement : rien ne sort du Radar que par ses adresses /api/radar (appareil relié) ; ni le serveur MCP, ni la mémoire, ni la
       sauvegarde de Pilotage, ni Pilotage, ni les notifications, ni le journal d'activité ne lisent le Radar */
    const src = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), sansCom = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    const autres = fs.readdirSync(new URL('../', import.meta.url)).filter((f) => /\.mjs$/.test(f) && !['radar.mjs', 'server.mjs'].includes(f));
    /* un autre module peut prendre au Radar son calendrier (jours fériés, jours ouvrés), rien d'autre */
    const CALENDRIER = ['feries', 'ouvre', 'J', 'ymd', 'parisJour'];
    const fuites = autres.filter((f) => { const t = sansCom(src(f)), imp = [...t.matchAll(/import\s*\{([^}]*)\}\s*from\s*'\.\/radar\.mjs'/g)].flatMap((m) => m[1].split(',').map((x) => x.trim().split(/\s+as\s+/)[0]).filter(Boolean));
      return imp.some((n) => !CALENDRIER.includes(n)) || /import\s*\(\s*'\.\/radar\.mjs'|import\s+\*[^;]*radar\.mjs|createRadar|radar\.json|depenseEntre|historique\.mois|\bRADAR\b/.test(t) || /radar/i.test(t.replace(/import\s*\{[^}]*\}\s*from\s*'\.\/radar\.mjs';?/g, '')); });
    const srv = sansCom(src('server.mjs')).split('\n').filter((l) => /\bRADAR\b|createRadar|radar\.json/.test(l)), permis = [/^import \{createRadar\} from '\.\/radar\.mjs';$/, /^const RADAR = createRadar\(\{file: path\.join\(DATA, 'radar\.json'\)/, /^\s*if \(p\.startsWith\('\/api\/radar'\)\) \{ const r = await RADAR\.traiter\(req\.method, p, \(\) => readBody\(req\)\); if \(r\) return json\(res, r\.status, r\.body\); \}/, /^\s*RADAR\.demarrer\(/];
    ok('Radar 0.93 : l’historique ne peut sortir ni par le serveur MCP ni par la mémoire : aucun autre module du serveur (mcp.mjs, memoire.mjs, sauvegarde.mjs, pilotage-local.mjs, notify.mjs…) ne lit le Radar, et server.mjs ne s’en sert que pour /api/radar (appareil relié), son minuteur et le réveil du guetteur (0.134.0, sans rien recevoir)',
      autres.includes('mcp.mjs') && autres.includes('memoire.mjs') && autres.includes('sauvegarde.mjs') && autres.includes('pilotage-local.mjs') && autres.length >= 20 && fuites.length === 0 && srv.length === 5 && srv.every((l) => permis.concat([/^\s*modules: \[\{nom: 'Radar', lire: \(\) => RADAR\.lireMaintenant\(\)\}, /]).some((re) => re.test(l)))
      /* 0.134.0 : le guetteur réveille la lecture du Radar (lireMaintenant) sans rien recevoir en retour */
      && /await m\.lire\(\);/.test(src('guetteur.mjs')) && !/=\s*await m\.lire|\.then\(/.test(sansCom(src('guetteur.mjs'))), JSON.stringify({fuites, srv: srv.map((l) => l.trim().slice(0, 90))}));
    /* ce que le Radar pousse lui-même : la notification de la veille ne porte ni « déjà dépensé » ni un bilan de l'historique */
    quand = Date.parse('2030-07-09T18:00:00Z'); pushes.length = 0; const v = await Rh.veille(), H = lu().historique.mois, interdits = [...new Set(Object.values(H).flatMap((g) => [g.total, g.courantes, g.resteAVivre]).concat([Rh.etat().mois.depense.total]).filter((x) => x > 0).map((x) => eurTxt(x)))];
    ok('Radar 0.93 : la notification de la veille (le loyer de demain) ne porte ni « déjà dépensé » ni un montant de l’historique', !!v && pushes.length === 1 && /Loyer exemple/.test(v.body) && !/dépensé|historique|bilan/i.test(v.title + v.body) && interdits.length > 0 && interdits.every((x) => !(v.title + v.body).includes(x)), JSON.stringify([v, interdits]));
  }
  /* la mémoire de JARVIS (lue par le serveur MCP, que Grok Bot peut joindre) refuse les chiffres d'un crédit */
  ok('Mémoire : refuse les chiffres d’un crédit (règle du 12/11/2026), garde le reste', interdit('Ma mensualité de crédit immobilier est de 1150 €') && interdit('Il reste 180 000 € à rembourser sur le prêt immobilier') && !interdit("J'ai un crédit immobilier à la banque") && !interdit('Je suis prêt à 8h'));
  /* ---------- 0.119.0 (son retour du 30/11/2026 ; marchands, montants et identifiants inventés) : un achat en 4 fois chez un marchand dont le nom a
     des points, annulé et remboursé le jour même, puis refait à l'identique. Avant : « A » au lieu de « A.B.C », les deux plans fondus en un, la
     seconde confirmation rangée dans un plan « partiel » aux dates estimées, et le remboursement ignoré. Les mails ont la forme des vrais mails
     « Paiement en 4X » ; les plans sont dans un fil, les confirmations dans un autre. ---------- */
  { const lien = (pid) => '\n| Se connecter[](https://www.paypal.com/myaccount/paylater/planDetails?cpi=PAY_LATER_FR&plan_id=' + pid + '&paylater_source=email) |';
    const P0 = 'cccccccc-1111-2222-3333-444444444444', P1 = 'aaaaaaaa-1111-2222-3333-444444444444', P2 = 'bbbbbbbb-1111-2222-3333-444444444444';
    const planT = (mar, tot, e, pid) => ' Votre plan de paiements Paiement en 4X est prêt #### Prénom NOM, payer en plusieurs fois devient plus simple.\n\n| Bonjour Prénom NOM, |\n\n| Voici votre nouveau plan de paiements Paiement en 4X. |\n\n| Votre achat de ' + tot + ' € EUR auprès de ' + mar + ' a été divisé en 4 paiements plus petits. |\n\n| Voici la synthèse de votre prêt ainsi que votre échéancier de paiement : |\n\n| Mensualité |\n| ' + e + ' € EUR/mois |\n\n| Montant de la transaction |\n| ' + tot + ' € EUR |\n\n| Total |\n| ' + tot + ' € EUR |\n\n| * ' + e + ' € EUR à régler aujourd\'hui * ' + e + ' € EUR le 30 novembre 2026 * ' + e + ' € EUR le 30 décembre 2026 * ' + e + ' € EUR le 29 janvier 2027 * ' + e + ' € EUR le 27 février 2027 |\n\n| Nous ne débiterons pas votre compte tant que le marchand n\'aura pas traité votre commande. |' + lien(pid);
    const confT = (mar, e, reste, pid) => ' Confirmation de votre Paiement en 4X #### Prénom NOM, nous avons reçu votre paiement.\n\n| Parfait ! Le remboursement de votre échéance Paiement en 4X a été reçu. |\n\n| Vous avez effectué un paiement de ' + e + ' € EUR pour votre Paiement en 4X auprès de ' + mar + '. Le paiement a été débité de votre Carte de débit se terminant par x-0000 le 30 novembre 2026. |\n\n| Voici les détails |\n\n| Montant du paiement |\n| ' + e + ' € EUR |\n\n| Mode de paiement |\n| BANQUE EXEMPLE Carte de débit x-0000 |\n\n| Date |\n| 30 novembre 2026 |\n\n| Marchand |\n| ' + mar + ' |\n\n| Montant restant |\n| ' + reste + ' € EUR |' + lien(pid).replace('Se connecter', 'Connexion à PayPal');
    const rembT = (mar, tot, rendu = tot, compte = 'Paiement en 4X') => ' Vous avez reçu un remboursement de ' + mar + ' #### ' + mar + ' vous a envoyé un remboursement de ' + rendu + ' € EUR.\n\n| ' + mar + ' a émis un remboursement de ' + rendu + ' € EUR. |\n\n| L\'argent a été remboursé sur votre compte ' + compte + '. Il est possible qu\'il n\'apparaisse qu\'au bout de quelques jours sur votre compte. |\n\n| Récapitulatif de votre remboursement |\n\n| Numéro de transaction 00X00000X0000000X | Date de la transaction 30 novembre 2026 12:15:10 CET |\n\n| Montant total de l\'achat |\n| ' + tot + ' € EUR |\n\n| Montant remboursé |\n| ' + rendu + ' € EUR |\n\n| Remboursement payé par |\n\n| ' + mar + ' |\n\n| Détails du remboursement |\n\n| Remboursement sur ' + compte + ' |\n| ' + rendu + ' € EUR |';
    const msg = (id, fil, objet, texte, date, sender = 'service@paypal.fr') => ({id, threadId: fil, sender, addressDisplayNames: [{displayName: 'Prénom NOM', emailAddress: 'x@exemple.fr'}], subject: objet, plaintextBody: texte, date, labelIds: ['INBOX']});
    const OP = 'Votre plan de paiements Paiement en 4X est prêt', OC = 'Confirmation de votre Paiement en 4X', OR = 'Vous avez reçu un remboursement de A.B.C';
    const M = {
      p0: msg('p0', 'fp', OP, planT('Jouet Exemple Limited', '120,01', '30,00', P0), '2026-11-29T23:51:05Z'),
      p1: msg('p1', 'fp', OP, planT('A.B.C', '200,00', '50,00', P1), '2026-11-30T00:12:19Z'),
      p2: msg('p2', 'fp', OP, planT('A.B.C', '200,00', '50,00', P2), '2026-11-30T11:48:06Z'),
      c0: msg('c0', 'fc', OC, confT('Jouet Exemple Limited', '30,00', '90,01', P0), '2026-11-30T00:38:25Z'),
      c1: msg('c1', 'fc', OC, confT('A.B.C', '50,00', '150,00', P1), '2026-11-30T01:16:31Z'),
      c2: msg('c2', 'fc', OC, confT('A.B.C', '50,00', '150,00', P2), '2026-11-30T11:54:35Z'),
      r1: msg('r1', 'fr', OR, rembT('A.B.C', '200,00'), '2026-11-30T11:15:31Z')};
    /* à part : un remboursement partiel, le remboursement d'un achat ordinaire (pas en plusieurs fois), un reçu ordinaire, un plan chez un autre organisme */
    const AUTRES = {
      rp: msg('rp', 'fr', OR, rembT('A.B.C', '200,00', '60,00'), '2026-11-30T11:15:31Z'),
      ro: msg('ro', 'fr', OR, rembT('A.B.C', '200,00', '200,00', 'PayPal'), '2026-11-30T11:15:31Z'),
      v1: msg('v1', 'fv', 'Reçu pour votre paiement à VIDEO EXEMPLE', '| Vous avez envoyé un paiement de 9,99 € EUR à VIDEO EXEMPLE. |\n| Marchand |\n| VIDEO EXEMPLE |\n| Montant |\n| 9,99 € EUR |', '2026-11-12T08:00:00Z'),
      x1: msg('x1', 'fx', 'Consultez l’échéancier de vos achats financés', 'Suite à votre achat en 4 fois par carte bancaire sur le site exemple.com réalisé le 02/11/2026 d\'un montant de 80,00 €, nous vous informons du prélèvement de votre 1ère échéance :\n| MONTANT | DATE DE PRÉLÈVEMENT |\n| 20,00 € | 03/11/2026 |\n| 20,00 € | 03/12/2026 |\n| 20,00 € | 03/01/2027 |\n| 20,00 € | 03/02/2027 |\n| TOTAL À PAYER : 80,00 € |', '2026-11-03T09:00:00Z', 'conseiller@cofidis.fr')};
    const lm = (m) => lireMail({id: m.id, fil: m.threadId, sender: m.sender, nom: 'Prénom NOM', objet: m.subject, texte: m.plaintextBody, date: m.date});
    /* --- la lecture d'un mail --- */
    const lp1 = lm(M.p1), lc1 = lm(M.c1), lp0 = lm(M.p0);
    ok('Radar 0.119 : « auprès de A.B.C a été divisé » : le nom du marchand garde ses points (avant : « A »), avec la même clé que sa confirmation ; un nom sans point ne change pas',
      lp1.service === 'A.B.C' && lp1.cle === 'paypal.fr:abc' && lc1.cle === lp1.cle && lc1.service === 'A.B.C' && lp1.planId === P1 && lp1.echeances.length === 4 && lp0.service === 'Jouet Exemple Limited' && lp0.cle === 'paypal.fr:jouetexemplelimited', JSON.stringify([lp1.service, lp1.cle, lc1.cle, lp0.service]));
    const nomDe = (phrase, sender = 'service@paypal.fr') => lireMail({id: 'n', sender, nom: 'PayPal', objet: OC, texte: phrase, date: '2026-11-30T10:00:00Z'}).service;
    const noms = [nomDe('| Votre achat de 80,00 € EUR auprès de St. Exemple a été divisé en 4 paiements plus petits. |'), nomDe('| Votre achat de 80,00 € EUR auprès de exemple.com a été divisé en 4 paiements plus petits. |'),
      nomDe('| Vous avez effectué un paiement de 50,00 € EUR pour votre Paiement en 4X auprès de A.B.C. Le paiement a été débité de votre carte le 30 novembre 2026. |'),
      nomDe('| Vous avez effectué un paiement de 20,00 € EUR pour votre Paiement en 4X auprès de MAGASIN EXEMPLE. Le paiement a été débité de votre carte le 30 novembre 2026. |'),
      nomDe('| Votre achat de 80,00 € EUR auprès de BOUTIQUE EXEMPLE Inc. a été divisé en 4 paiements plus petits. |'), lm(AUTRES.x1).service];
    ok('Radar 0.119 : un nom avec des points internes est gardé entier (« St. Exemple », « exemple.com », « sur le site exemple.com »), le point qui finit la phrase n’en fait pas partie (« auprès de A.B.C. Le paiement a été débité », « auprès de MAGASIN EXEMPLE. Le paiement… », « BOUTIQUE EXEMPLE Inc. »)',
      noms.join(' | ') === 'St. Exemple | exemple.com | A.B.C | MAGASIN EXEMPLE | BOUTIQUE EXEMPLE | exemple.com', noms.join(' | '));
    const lr = lm(M.r1), lrp = lm(AUTRES.rp), lro = lm(AUTRES.ro);
    ok('Radar 0.119 : le remboursement d’un paiement en plusieurs fois est reconnu (genre « remboursement », marchand et non destinataire, montant remboursé, total de l’achat, heure du mail), un remboursement partiel aussi ; celui d’un achat ordinaire reste ignoré, et la confirmation d’une échéance (« Le remboursement de votre échéance… a été reçu ») reste une échéance payée',
      lr.genre === 'remboursement' && lr.service === 'A.B.C' && lr.cle === 'paypal.fr:abc' && lr.montant === 200 && lr.total === 200 && lr.date === '2026-11-30' && lr.recu === '2026-11-30T11:15:31.000Z' && lr.sur === true
      && lrp.genre === 'remboursement' && lrp.montant === 60 && lrp.total === 200 && lro.genre === 'autre' && !lro.sur && lc1.genre === 'echeance' && lc1.paye === true && lp1.recu === '2026-11-30T00:12:19.000Z',
      JSON.stringify([[lr.genre, lr.service, lr.cle, lr.montant, lr.total, lr.recu, lr.sur], [lrp.genre, lrp.montant, lrp.total], [lro.genre, lro.sur], lc1.genre]));
    /* --- le Radar : un faux Gmail dont on choisit les mails visibles ; `panne` fait échouer les recherches (limite de Google) --- */
    const T0 = Date.parse('2026-11-30T14:00:00Z'), FINI = {scan: {fini: T0 - 3600e3, lus: 0, mois: 1, total: 1}, reparPlans: 2};
    const monter = (nom, {etat = {}, cles = [], boite = M} = {}) => {
      const fichier = path.join(DIR, 'radar119-' + nom + '.json'), pushs = [], qs = [], h = {t: T0, visibles: new Set(cles), panne: 0};
      fs.writeFileSync(fichier, JSON.stringify({version: 7, fixes: [], revenus: {jour: 5, avance: true}, ...etat}));
      const vis = () => Object.values(boite).filter((m) => h.visibles.has(m.id)).sort((a, b) => (a.date < b.date ? -1 : 1));
      const gmail = {lie: () => true, fil: async (id) => ({id, messages: vis().filter((m) => m.threadId === id)}),
        chercher: async (q) => { qs.push(q); if (h.panne > 0) { h.panne--; throw new Error("Quota exceeded for quota metric 'Queries' and limit 'Queries per minute per user'"); }
          const v = vis(); return {threads: [...new Set(v.map((m) => m.threadId))].map((f) => ({id: f, historyId: String(v.filter((m) => m.threadId === f).length), messages: v.filter((m) => m.threadId === f).map((m) => ({id: m.id}))}))}; }};
      const R = createRadar({file: fichier, gmail, claude: async () => ({ok: true, text: '[]'}), push: async (m) => { pushs.push(m); return []; }, now: () => h.t, moisDepart: 1, attente: async () => {}, pauseQuota: 1});
      return {R, h, pushs, qs, fichier};
    };
    const jouer = async (nom, lots, o = {}) => { const x = monter(nom, {etat: FINI, ...o}); for (const lot of lots) { lot.forEach((k) => x.h.visibles.add(k)); await x.R.lireMaintenant(); await x.R.attendre(); } return x; };
    const DATES = '2026-11-30,2026-12-30,2027-01-29,2027-02-27';
    /* le résultat attendu, quel que soit l'ordre : '' si tout y est, sinon ce qui cloche */
    const juge = (e, {plans = 3, reste = 240, remis = false} = {}) => { const a = e.plans.find((p) => p.id === 'pp' + P1), b = e.plans.find((p) => p.id === 'pp' + P2), j = e.plans.find((p) => p.id === 'pp' + P0), def = [];
      if (e.plans.length !== plans) def.push(e.plans.length + ' plans : ' + e.plans.map((p) => p.service).join(', '));
      if (e.plans.some((p) => p.service === 'A')) def.push('un plan nommé « A »');
      if (e.plans.some((p) => p.partiel)) def.push('un plan partiel');
      if (!a || a.service !== 'A.B.C' || a.echeances.length !== 4 || !a.echeances[0].payee || !!a.retire === remis || !a.rembourse || a.rembourse.le !== '2026-11-30' || a.rembourse.montant !== 200 || a.rembourse.partiel || Object.keys(a.rembourse).sort().join() !== 'le,montant')
        def.push('achat remboursé : ' + JSON.stringify(a && [a.service, a.echeances.length, a.payees, a.retire, a.rembourse]));
      if (!b || b.service !== 'A.B.C' || b.echeances.map((x) => x.date).join() !== DATES || b.payees !== 1 || b.reste !== 150 || b.partiel || b.retire || b.rembourse || b.echeances.some((x) => x.estime))
        def.push('achat refait : ' + JSON.stringify(b && [b.service, b.echeances.map((x) => x.date.slice(5) + (x.estime ? '~' : '')).join(' '), b.payees, b.reste, b.partiel, b.retire, b.rembourse]));
      if (!j || j.service !== 'Jouet Exemple Limited' || j.fois !== 4 || j.payees !== 1 || j.reste !== 90 || j.retire || j.rembourse) def.push('autre marchand : ' + JSON.stringify(j && [j.service, j.fois, j.payees, j.reste, j.retire]));
      const som = Math.round(e.ponctuels.reduce((s, x) => s + x.montant * 100, 0)) / 100, deP1 = (l) => l.some((x) => x.plan === 'pp' + P1);
      if (som !== reste || deP1(e.ponctuels) === !remis || deP1(e.avenir) === !remis) def.push('reste à payer ' + som + ' (attendu ' + reste + ')');
      return def.join(' ; '); };
    const ORDRES = [['les plans, puis les confirmations, puis le remboursement', [['p0', 'p1', 'p2'], ['c0', 'c1', 'c2'], ['r1']]],
      ['les confirmations et le remboursement avant les plans', [['c0', 'c1', 'c2'], ['r1'], ['p0', 'p1', 'p2']]],
      ['le remboursement d’abord, puis le plan refait (arrivé après lui : jamais retiré), puis le reste', [['r1'], ['p2'], ['p1', 'p0'], ['c2', 'c1', 'c0']]],
      ['tout en une seule lecture', [['p0', 'p1', 'p2', 'c0', 'c1', 'c2', 'r1']]],
      ['une lecture entre chaque mail, dans l’ordre d’arrivée', [['p0'], ['p1'], ['c0'], ['c1'], ['r1'], ['p2'], ['c2']]],
      ['une lecture entre chaque mail, du plus récent au plus ancien', [['c2'], ['p2'], ['r1'], ['c1'], ['c0'], ['p1'], ['p0']]]];
    let x5 = null;
    for (const [nom, lots] of ORDRES) { const x = await jouer('ordre' + ORDRES.findIndex((o) => o[0] === nom), lots), d = juge(x.R.etat()); if (lots.length === 7 && lots[0][0] === 'p0') x5 = x;
      ok('Radar 0.119 : deux achats identiques le même jour, le premier remboursé (remboursé et retiré du reste à payer : 4 échéances, la 1re payée ; le second : ses 4 vraies dates, 1 payée, 150 € ; l’autre marchand inchangé ; ni plan « A » ni plan partiel) : ' + nom, !d, d); }
    /* 0.133.0 (son retour du 2/12/2026 : l'achat refait n'apparaît pas) : ses vrais mails n'ont PAS l'identifiant du plan PayPal (les sept plans de
       son Radar sont des « pl… »). Sans lui, le mail du plan refait était fondu dans le plan remboursé (même marchand, même total, même jour) puis
       retiré avec lui. Les mêmes mails, sans le lien qui porte l'identifiant, dans les mêmes ordres de lecture. */
    const sansId = (m) => ({...m, plaintextBody: m.plaintextBody.replace(/\n\| Se connecter\[\]\([^)]*\) \|/g, '')});
    const MS = Object.fromEntries(Object.entries(M).map(([k, m]) => [k, sansId(m)]));
    const jugeS = (e) => { const ps = e.plans.filter((p) => p.service === 'A.B.C'), a = ps.find((p) => p.rembourse), b = ps.find((p) => !p.rembourse), j = e.plans.find((p) => p.service === 'Jouet Exemple Limited'), def = [];
      if (e.plans.length !== 3 || ps.length !== 2) def.push(e.plans.length + ' plans : ' + e.plans.map((p) => p.service + (p.retire ? ' (retiré)' : '')).join(', '));
      if (e.plans.some((p) => p.partiel)) def.push('un plan partiel');
      if (!a || a.echeances.length !== 4 || !a.echeances[0].payee || !a.retire || a.rembourse.le !== '2026-11-30' || a.rembourse.montant !== 200 || a.rembourse.partiel) def.push('achat remboursé : ' + JSON.stringify(a && [a.echeances.length, a.retire, a.rembourse]));
      if (!b || b.echeances.map((x) => x.date).join() !== DATES || b.payees !== 1 || b.reste !== 150 || b.retire || b.echeances.some((x) => x.estime)) def.push('achat refait : ' + JSON.stringify(b && [b.echeances.map((x) => x.date.slice(5)).join(' '), b.payees, b.reste, b.retire]));
      if (!j || j.payees !== 1 || j.reste !== 90 || j.retire) def.push('autre marchand : ' + JSON.stringify(j && [j.payees, j.reste, j.retire]));
      const som = Math.round(e.ponctuels.reduce((x, y) => x + y.montant * 100, 0)) / 100; if (som !== 240) def.push('reste à payer ' + som + ' (attendu 240)');
      return def.join(' ; '); };
    for (const [nom, lots] of ORDRES) { const k = ORDRES.findIndex((o) => o[0] === nom), x = monter('sansid' + k, {etat: FINI, boite: MS}); for (const lot of lots) { lot.forEach((c) => x.h.visibles.add(c)); await x.R.lireMaintenant(); await x.R.attendre(); }
      const d = jugeS(x.R.etat());
      ok('Radar 0.133 : sans identifiant PayPal (ses vrais mails), deux achats identiques le même jour, le premier remboursé : le second reste, ses 4 échéances, 150 € à payer : ' + nom, !d, d); }
    /* 0.133.0 : son Radar, déjà faussé (l'achat refait fondu puis retiré ; réparation déjà passée en version 1) : au tic, la réparation repasse une
       fois (version 2), relit les mails des intermédiaires dans l'ordre d'arrivée, et l'achat refait revient ; le plan remboursé reste retiré. */
    { const x = monter('sansid-repar', {etat: FINI, boite: MS}); ['p0', 'p1', 'p2', 'c0', 'c1', 'c2', 'r1'].forEach((c) => x.h.visibles.add(c)); await x.R.lireMaintenant(); await x.R.attendre();
      const B = x.R.brut(), ab = Object.values(B.plans).filter((p) => p.service === 'A.B.C'), refait = ab.find((p) => !p.rembourse);
      if (refait) delete B.plans[refait.id];
      B.reparPlans = 1; const avant = Object.values(B.plans).filter((p) => p.service === 'A.B.C').length, nq = x.qs.length, np = x.pushs.length;
      x.R.tic(); await x.R.attendre(); const d = jugeS(x.R.etat());
      ok('Radar 0.133 : son Radar faussé (l’achat refait absent, réparation en version 1) : la réparation repasse une fois, l’achat refait revient (ses 4 échéances, 150 €), le remboursé reste retiré ; une seule relecture des intermédiaires',
        avant === 1 && !d && x.R.brut().reparPlans === 2 && x.qs.slice(nq).filter((q) => /from:\(paypal OR/.test(q)).length === 1 && x.pushs.length === np, JSON.stringify({avant, d, rp: x.R.brut().reparPlans, n: x.qs.slice(nq).filter((q) => /from:\(paypal OR/.test(q)).length, pushs: x.pushs.slice(np)})); }
    /* 0.134.0 (son choix : « carte et notification ») : une lecture qui trouve une dépense à valider ou une résiliation le prévient, une fois, en journée */
    { const F = {}, mm = (id, from, nom, objet, texte, date) => { F['t' + id] = {id: 't' + id, historyId: '1', messages: [{id, threadId: 't' + id, sender: from, addressDisplayNames: [{displayName: nom, emailAddress: from}], subject: objet, plaintextBody: texte, date: date + 'T08:00:00Z', labelIds: []}]}; };
      const vis = new Set(), h = {t: Date.parse('2026-12-02T13:00:00Z')}, pushs = [];
      const RP = createRadar({file: path.join(DIR, 'radar134.json'), gmail: {lie: () => true, chercher: async () => ({threads: Object.values(F).filter((x) => vis.has(x.id)).map((x) => ({id: x.id, historyId: x.historyId}))}), fil: async (id) => F[id]},
        push: async (m) => { pushs.push(m); return []; }, now: () => h.t, moisDepart: 1});
      RP.brut().scan = {fini: h.t - 3600e3, lus: 0, mois: 1, total: 1}; RP.brut().reparPlans = 2;
      RP.regler('fixes', [{id: 'fb', service: 'Box Exemple', cat: 'Télécoms', montant: 30, jour: 28, rythme: 'mensuel', source: 'mail', dom: 'box-exemple.fr', cle: 'box-exemple.fr'}]);
      mm('x0', 'no-reply@vieux-exemple.com', 'Vieux Exemple', 'Votre abonnement sera renouvelé le 10 mai 2027', 'Votre abonnement annuel de 9,99 € par an sera automatiquement renouvelé le 10 mai 2027.', '2026-11-30'); vis.add('tx0');
      await RP.lireMaintenant(); await RP.attendre(); const n0 = pushs.length;
      mm('b2', 'no-reply@cloud-exemple.com', 'Cloud Exemple', 'Votre abonnement sera renouvelé le 14 mars 2027', 'Votre abonnement annuel de 19,99 € par an sera automatiquement renouvelé le 14 mars 2027.', '2026-12-01');
      mm('b4', 'service@box-exemple.fr', 'Box Exemple', 'Confirmation de résiliation', 'Nous avons bien pris en compte votre demande de résiliation. Votre contrat prendra fin le 31/12/2026.', '2026-12-02');
      vis.add('tb2'); vis.add('tb4'); await RP.lireMaintenant(); await RP.attendre(); const p1 = pushs.slice(n0);
      await RP.lireMaintenant(); await RP.attendre(); const n2 = pushs.length;
      h.t = Date.parse('2026-12-02T22:30:00Z'); mm('b5', 'no-reply@musique-exemple.com', 'Musique Exemple', 'Votre abonnement sera renouvelé le 3 avril 2027', 'Votre abonnement annuel de 49,99 € par an sera automatiquement renouvelé le 3 avril 2027.', '2026-12-02'); vis.add('tb5');
      await RP.lireMaintenant(); await RP.attendre(); const nuit = pushs.length - n2;
      h.t = Date.parse('2026-12-03T08:30:00Z'); F.tb5.historyId = '2'; await RP.lireMaintenant(); await RP.attendre(); const matin = pushs.slice(n2);
      ok('Radar 0.134 : ce qui existait avant la mise à jour n’est pas annoncé ; une lecture qui trouve un abonnement nouveau et une résiliation prévient une fois (une seule notification, les deux dedans, vers Argent) ; relue, rien de plus ; la nuit rien, le matin suivant la nouveauté de la nuit',
        n0 === 0 && p1.length === 1 && /Cloud Exemple/.test(p1[0].body) && /Résiliation : Box Exemple/.test(p1[0].body) && /2 choses à voir/.test(p1[0].title) && p1[0].url === '/#argent' && n2 === n0 + 1 && nuit === 0 && matin.length === 1 && /Musique Exemple/.test(matin[0].title + matin[0].body) && !/Cloud/.test(matin[0].body),
        JSON.stringify({n0, p1, n2, nuit, matin})); }
    /* --- la notification, « Remettre », la relecture du même mail --- */
    const nr = x5.pushs.filter((m) => /^Remboursé/.test(m.title));
    ok('Radar 0.119 : un remboursement intégral lu un matin → une seule notification (« Remboursé : A.B.C », « Le paiement en 4 fois de 200,00 € ne compte plus dans ton reste à payer. »), qui ouvre le Radar ; son jour est celui du remboursement (ce qui était payé avant reste compté)',
      nr.length === 1 && x5.pushs.length === 1 && nr[0].title === 'Remboursé : A.B.C' && nr[0].body === 'Le paiement en 4 fois de ' + eurTxt(200) + ' ne compte plus dans ton reste à payer.' && nr[0].url === '/#argent' && nr[0].tag === 'radar-remb-r1' && x5.R.brut().plansRetiresLe['pp' + P1] === '2026-11-30', JSON.stringify([x5.pushs, x5.R.brut().plansRetiresLe]));
    const xd = monter('depart', {cles: Object.keys(M)}); await xd.R.traiter('GET', '/api/radar', null); await xd.R.attendre();
    const dd = juge(xd.R.etat()), nq = xd.qs.length; xd.R.tic(); await xd.R.attendre();
    ok('Radar 0.119 : à la lecture de départ, le remboursement est appliqué sans notification ; un Radar lu en entier avec ces règles n’a rien à réparer (aucune relecture des intermédiaires de paiement au tic)',
      !dd && xd.pushs.length === 0 && xd.R.brut().reparPlans === 2 && xd.qs.length > nq && !xd.qs.some((q) => /from:\(paypal OR/.test(q)), JSON.stringify([dd, xd.pushs, xd.R.brut().reparPlans, xd.qs.slice(nq).map((q) => q.slice(0, 40))]));
    const rm = x5.R.plan('pp' + P1, 'remettre'), dm = juge(x5.R.etat(), {remis: true, reste: 390});
    await x5.R.relireTout(); await x5.R.attendre(); const dm2 = juge(x5.R.etat(), {remis: true, reste: 390});
    x5.R.brut().reparPlans = 0; const nq5 = x5.qs.length; x5.R.tic(); await x5.R.attendre(); const dm3 = juge(x5.R.etat(), {remis: true, reste: 390});
    const rr = x5.R.plan('pp' + P1, 'retirer'), dm4 = juge(x5.R.etat());
    ok('Radar 0.119 : « Remettre » sur un paiement remboursé marche (ses 3 échéances recomptent, « remboursé » reste écrit) et n’est défait ni par « Tout relire » ni par la réparation, qui relisent le même mail ; aucune autre notification ; « Plus à payer » le retire de nouveau',
      rm.ok === true && !dm && !dm2 && !dm3 && rr.ok === true && !dm4 && x5.qs.slice(nq5).some((q) => /from:\(paypal OR/.test(q)) && x5.R.brut().reparPlans === 2 && x5.pushs.length === 1, JSON.stringify([rm, dm, dm2, dm3, dm4, x5.pushs.length]));
    /* --- un remboursement partiel ; le remboursement d'un achat ordinaire chez le même marchand --- */
    const xp = await jouer('partiel', [['p1', 'c1', 'rp']], {boite: {...M, ...AUTRES}}), pp = xp.R.etat().plans.find((p) => p.id === 'pp' + P1);
    ok('Radar 0.119 : un remboursement partiel (60 € sur 200 €) ne retire rien : il est noté sur le plan (partiel), ses échéances restent, aucune notification',
      !!pp && !pp.retire && JSON.stringify(pp.rembourse) === JSON.stringify({le: '2026-11-30', montant: 60, partiel: true}) && pp.payees === 1 && pp.reste === 150 && xp.R.etat().ponctuels.length === 3 && xp.pushs.length === 0, JSON.stringify(pp && [pp.retire, pp.rembourse, pp.reste, xp.pushs]));
    const xo = await jouer('ordinaire', [['p1', 'c1', 'ro']], {boite: {...M, ...AUTRES}}), po = xo.R.etat().plans.find((p) => p.id === 'pp' + P1);
    ok('Radar 0.119 : le remboursement d’un achat ordinaire (pas en plusieurs fois) chez le même marchand ne touche pas son paiement en 4 fois (ignoré comme avant)',
      !!po && !po.retire && !po.rembourse && po.reste === 150 && !(xo.R.brut().rembAttente || []).length && xo.pushs.length === 0, JSON.stringify(po && [po.retire, po.rembourse, po.reste, xo.R.brut().rembAttente]));
    /* --- la réparation de ce qui est déjà enregistré : le mauvais résultat d'avant, tous les mails « déjà lus » --- */
    const e4 = (dates, m, payees) => dates.map((date, i) => ({date, montant: m, ...(i < payees ? {payee: true, exact: true} : {})})), D4 = DATES.split(',');
    const MAUVAIS = () => ({scan: {fini: T0 - 3600e3, lus: 9, mois: 1, total: 1}, jours: {matin: '2026-11-30', soir: '2026-11-30'}, vus: Object.keys(M).concat(['v1', 'x1']), fils: {fp: '3', fc: '3', fr: '1', fv: '1', fx: '1'},
      releves: [{id: 'v1', fil: 'fv', objet: 'Reçu pour votre paiement à VIDEO EXEMPLE', dom: 'paypal.fr', cle: 'paypal.fr:videoexemple', service: 'VIDEO EXEMPLE', montant: 9.99, date: '2026-11-12', datePrel: null, genre: 'facture'}],
      plans: {['pp' + P0]: {cle: 'paypal.fr:jouetexemplelimited', dom: 'paypal.fr', service: 'Jouet Exemple Limited', via: 'PayPal', fil: 'fp', objet: OP, id: 'pp' + P0, fois: 4, total: 120.01, echeances: e4(D4, 30, 1), date: '2026-11-30', maj: '2026-11-30', restant: 90.01, restantLe: '2026-11-30'},
        ['pp' + P1]: {cle: 'paypal.fr:a', dom: 'paypal.fr', service: 'A', via: 'PayPal', fil: 'fp', objet: OP, id: 'pp' + P1, fois: 4, total: 200, echeances: e4(D4, 50, 1), date: '2026-11-30', maj: '2026-11-30', restant: 150, restantLe: '2026-11-30'},
        ['pp' + P2]: {cle: 'paypal.fr:abc', dom: 'paypal.fr', service: 'A.B.C', via: 'PayPal', fil: 'fc', objet: OC, id: 'pp' + P2, fois: 4, total: null, partiel: true, date: '2026-11-30', maj: '2026-11-30', restant: 150, restantLe: '2026-11-30',
          echeances: [{date: '2026-11-30', montant: 50, exact: true, payee: true}, {date: '2026-12-30', montant: 50, estime: true}, {date: '2027-01-30', montant: 50, estime: true}, {date: '2027-02-28', montant: 50, estime: true}]},
        /* un plan de plus de 60 jours qu'il a dit « plus à payer » ; un plan récent dont le mail n'est plus dans sa boîte ; un plan récent au nom coupé au point, dit « plus à payer » */
        plVieux: {cle: 'oney.fr:meubleexemple', dom: 'oney.fr', service: 'MEUBLE EXEMPLE', via: 'Oney', fil: 'fo', objet: '', id: 'plVieux', fois: 4, total: 400, echeances: e4(['2026-09-05', '2026-10-05', '2026-11-05', '2026-12-05'], 100, 3), date: '2026-09-05', maj: '2026-09-05'},
        plAilleurs: {cle: 'alma.eu:veloexemple', dom: 'alma.eu', service: 'VELO EXEMPLE', via: 'Alma', fil: 'fa', objet: '', id: 'plAilleurs', fois: 3, total: 300, echeances: e4(['2026-11-10', '2026-12-10', '2027-01-10'], 100, 1), date: '2026-11-10', maj: '2026-11-10'},
        plPoint: {cle: 'cofidis.fr:exemple', dom: 'cofidis.fr', service: 'exemple', via: 'Cofidis', fil: 'fx', objet: '', id: 'plPoint', fois: 4, total: 80, echeances: e4(['2026-11-03', '2026-12-03', '2027-01-03', '2027-02-03'], 20, 0), date: '2026-11-03', maj: '2026-11-03'}},
      plansRetires: ['plVieux', 'plPoint'], plansRetiresLe: {plVieux: '2026-11-20', plPoint: '2026-11-15'}});
    const BOITE = {...M, v1: AUTRES.v1, x1: AUTRES.x1}, lisP = (x) => JSON.parse(fs.readFileSync(x.fichier, 'utf8')), estRepar = (q) => /^from:\(paypal OR cofidis OR alma OR oney OR klarna OR floa OR scalapay OR younited OR cetelem OR sofinco OR franfinance OR pledg\) newer_than:60d -in:spam -in:trash -in:sent/.test(q);
    const xr = monter('repar', {etat: MAUVAIS(), cles: Object.keys(BOITE), boite: BOITE}), avantR = juge(xr.R.etat(), {plans: 6, reste: 440});
    xr.R.tic(); await xr.R.attendre(); const eR = xr.R.etat(), dR = juge(eR, {plans: 6, reste: 440}), nR = xr.qs.filter(estRepar).length;
    xr.R.tic(); await xr.R.attendre(); await xr.R.traiter('GET', '/api/radar', null); await xr.R.attendre();
    ok('Radar 0.119 : le mauvais résultat déjà enregistré (plan « A », plan partiel, mails « déjà lus ») est réparé une seule fois, au premier tic, par une relecture des intermédiaires de paiement sur 60 jours ; sans notification ; les factures déjà comptées ne sont pas doublées',
      !!avantR && !dR && nR === 1 && xr.qs.filter(estRepar).length === 1 && xr.R.brut().reparPlans === 2 && lisP(xr).reparPlans === 2 && xr.pushs.length === 0 && xr.R.brut().releves.length === 1 && xr.R.brut().plansRetiresLe['pp' + P1] === '2026-11-30', JSON.stringify([avantR.slice(0, 80), dR, nR, xr.qs.filter(estRepar).length, xr.R.brut().reparPlans, xr.pushs, xr.R.brut().releves.length]));
    const vx = eR.plans.find((p) => p.id === 'plVieux'), al = eR.plans.find((p) => p.id === 'plAilleurs'), pt = eR.plans.filter((p) => p.via === 'Cofidis');
    ok('Radar 0.119 : la réparation ne perd rien de ce qu’il a dit : un plan de plus de 60 jours « plus à payer » reste tel quel, un plan récent dont le mail n’a pas été relu est gardé, et un plan « plus à payer » dont le nom change (« exemple » → « exemple.com ») le reste',
      !!vx && vx.retire === true && vx.payees === 3 && xr.R.brut().plansRetiresLe.plVieux === '2026-11-20' && !!al && al.reste === 200 && !al.retire && pt.length === 1 && pt[0].service === 'exemple.com' && pt[0].retire === true && pt[0].echeances.length === 4
      && xr.R.brut().plansRetiresLe[pt[0].id] === '2026-11-15', JSON.stringify([vx && [vx.retire, vx.payees], al && [al.reste, al.retire], pt.map((p) => [p.id, p.service, p.retire]), xr.R.brut().plansRetiresLe]));
    /* Google limite la relecture : rien n'est touché, le drapeau n'est pas posé ; elle repart au tic du matin suivant */
    const xq = monter('repar-quota', {etat: MAUVAIS(), cles: Object.keys(BOITE), boite: BOITE}); xq.h.panne = 99;
    xq.R.tic(); await xq.R.attendre(); const plansQ = JSON.stringify(xq.R.brut().plans), drapQ = xq.R.brut().reparPlans, nQ = xq.qs.filter(estRepar).length;
    xq.R.tic(); await xq.R.attendre(); const nQ2 = xq.qs.filter(estRepar).length;
    xq.h.panne = 0; xq.h.t = Date.parse('2026-12-01T06:00:00Z'); xq.R.tic(); await xq.R.attendre(); const dQ = juge(xq.R.etat(), {plans: 6, reste: 440});
    ok('Radar 0.119 : une réparation coupée par la limite de Google ne change rien (plans intacts, drapeau non posé, pas de nouvel essai à chaque minute) et repart au tic du matin suivant',
      plansQ === JSON.stringify(MAUVAIS().plans) && !drapQ && nQ >= 1 && nQ2 === nQ && !dQ && xq.R.brut().reparPlans === 2 && xq.pushs.length === 0, JSON.stringify([plansQ === JSON.stringify(MAUVAIS().plans), drapQ, nQ, nQ2, dQ, xq.R.brut().reparPlans]));
  }
  /* ---------- 0.120.0 (sa remarque du 30/11/2026 : « je vois un seul abonnement, j'en ai pas mal ; les catégories ne sont pas bien gérées ») ---------- */
  { const cats = [['ovh.com', 'OVH'], ['basic-fit.com', 'Basic-Fit'], ['x.ai', 'SuperGrok'], ['github.com', 'GitHub'], ['1password.com', '1Password'], ['yotoplay.com', 'Yoto Club']].map(([d, n]) => categorie(d, n));
    ok('Radar 0.120 : des services d’abonnement courants (hébergeur, salle de sport, IA, outils, coffre de mots de passe, club) sont rangés dans « Abonnements », plus dans « Autres »', cats.every((c) => c === 'Abonnements'), JSON.stringify(cats));
    const fichier = path.join(DIR, 'radar120.json');
    fs.writeFileSync(fichier, JSON.stringify({version: 7, scan: {fini: 1}, revenus: {jour: 5, avance: true}, fixes: [
      {id: 'f1', service: 'Video Exemple', cat: 'Abonnements', montant: 9.99, jour: 4, rythme: 'mensuel', source: 'mail', dom: 'netflix.com'},
      {id: 'f2', service: 'Service Inconnu Exemple', cat: 'Autres', montant: 12, jour: 9, rythme: 'mensuel', source: 'mail', dom: 'inconnu-exemple.fr'},
      {id: 'f3', service: 'Forfait Exemple', cat: 'Télécoms', montant: 15.99, jour: 12, rythme: 'mensuel', source: 'mail', dom: 'free.fr'},
      {id: 'f4', service: 'Loyer', cat: 'Autres', montant: 800, jour: 5, rythme: 'mensuel', source: 'toi'},
      {id: 'f5', service: 'Assurance Exemple', cat: 'Assurances', montant: 30, jour: 2, rythme: 'mensuel', source: 'mail', dom: 'maif.fr'},
      {id: 'f6', service: 'OVH', cat: 'Autres', montant: 13.71, jour: 16, rythme: 'mensuel', source: 'mail', dom: 'ovh.com'},
      {id: 'f7', service: 'GitHub', cat: 'Autres', catMain: true, montant: 4, jour: 20, rythme: 'mensuel', source: 'mail', dom: 'github.com'},
      {id: 'f8', service: 'Ancien Exemple', cat: 'Abonnements', montant: 5, jour: 1, rythme: 'mensuel', source: 'mail', dom: 'spotify.com', fin: '2026-01-31'}]}));
    const R120 = createRadar({file: fichier, gmail: {lie: () => false, chercher: async () => ({threads: []}), fil: async () => null}, now: () => Date.parse('2026-11-30T09:00:00Z')}), e = R120.etat(), ab = e.abonnements || [], de = (n) => ab.find((x) => x.service === n);
    ok('Radar 0.120 : « Abonnements » compte tout ce qui en est un : l’abonnement reconnu, un service récurrent lu dans ses mails que les règles ne connaissent pas, le forfait de téléphone ; pas le loyer saisi à la main, ni l’assurance, ni un abonnement terminé',
      !!de('Video Exemple') && !!de('Service Inconnu Exemple') && !!de('Forfait Exemple') && !de('Loyer') && !de('Assurance Exemple') && !de('Ancien Exemple'), JSON.stringify(ab.map((x) => x.service + ':' + x.cat)));
    ok('Radar 0.120 : chacun dans son genre (vidéo et musique, téléphone et internet, hébergement et cloud, autres services), avec son identifiant pour l’ouvrir', de('Video Exemple').cat === 'Vidéo et musique' && de('Forfait Exemple').cat === 'Téléphone et internet' && (de('OVH') || {}).cat === 'Hébergement et cloud' && de('Service Inconnu Exemple').cat === 'Autres services' && de('OVH').id === 'f6', JSON.stringify(ab));
    const fx = (id) => (e.fixes || []).find((f) => f.id === id) || {};
    ok('Radar 0.120 : une dépense restée dans « Autres » que les règles savent maintenant ranger change de catégorie (OVH) ; celle qu’il a rangée lui-même ne bouge pas (GitHub reste « Autres »), une saisie à la main non plus (Loyer)', fx('f6').cat === 'Abonnements' && fx('f7').cat === 'Autres' && fx('f4').cat === 'Autres', JSON.stringify([fx('f6').cat, fx('f7').cat, fx('f4').cat])); }

  /* 0.185.0 : ce qu'un sujet suivi a encore à payer est montré avec les paiements ponctuels à venir (sur son serveur seulement) */
  { const t0 = Date.parse('2026-12-08T09:00:00Z'), RS = createRadar({file: path.join(DIR, 'radar-sujets.json'), gmail: {lie: () => false, chercher: async () => ({threads: []}), fil: async () => ({messages: []})}, now: () => t0,
      sujets: () => [{id: 'sujet-s-1', sujet: 's-1', service: 'Cantine, novembre', montant: 86.4, date: '2026-12-14'}, {id: 'sujet-s-2', sujet: 's-2', service: 'Déjà passé', montant: 10, date: '2026-12-01'}, {id: 'x', service: 'Sans sujet', montant: 5, date: '2026-12-20'}, {id: 'sujet-s-3', sujet: 's-3', service: 'Sans montant', montant: 0, date: '2026-12-20'}]});
    const pc = RS.etat().ponctuels, RS0 = createRadar({file: path.join(DIR, 'radar-sujets0.json'), gmail: {lie: () => false, chercher: async () => ({threads: []}), fil: async () => ({messages: []})}, now: () => t0, sujets: () => { throw new Error('panne'); }});
    ok('Radar 0.185 : ce qu’un sujet a encore à payer (montant, date à venir, son sujet) est dans les paiements ponctuels ; ni une date passée, ni une ligne sans sujet ou sans montant ; une panne des sujets ne casse pas le Radar',
      pc.length === 1 && pc[0].sujet === 's-1' && pc[0].montant === 86.4 && pc[0].date === '2026-12-14' && pc[0].service === 'Cantine, novembre' && RS0.etat().ponctuels.length === 0, JSON.stringify(pc)); }

} catch (e) { ok('exception', false, e.stack); }
fs.rmSync(DIR, {recursive: true, force: true});
console.log(results.join('\n')); console.log(fails ? fails + ' échec(s)' : 'Tout passe (' + results.length + ' vérifications).');
process.exit(fails ? 1 : 0);
