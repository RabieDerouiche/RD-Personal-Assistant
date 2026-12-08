/* Banc du courrier traité à son arrivée et du réveil d'Hermes (routines de Grok Bot reprises, 26/11/2026) :
   node jarvis-os/server/tests/courrier.test.mjs — données inventées */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import crypto from 'node:crypto';
import {adressesDe, surveilles, automatique, COURRIER_TOUT_Q, createCourrier, createReveil, createReveilOpenBot, lireReglageOpenBot, declencherOpenBot} from '../courrier.mjs';
const results = []; let fails = 0;
const ok = (name, cond, info) => { results.push((cond ? 'OK   ' : 'ÉCHEC') + ' ' + name + (info ? ' :: ' + info : '')); if (!cond) fails++; };
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'courrier-'));
try {
  ok('adresses : mails et domaines d\'une case, sans doublon ni texte autour', JSON.stringify(adressesDe('noreply@exemple.fr ; agence-exemple.com (filtre prio) et alerts@keepa.com, keepa.com')) === JSON.stringify(['noreply@exemple.fr', 'alerts@keepa.com', 'agence-exemple.com', 'keepa.com']), JSON.stringify(adressesDe('noreply@exemple.fr ; agence-exemple.com (filtre prio) et alerts@keepa.com, keepa.com')));
  const EXP = [['Qui', 'Adresse ou domaine', 'Sujet', 'Bot', 'Alias', 'Urgence', 'Remarque'],
    ['Agence inventée', 'agence-exemple.fr', 'Logement', 'Iris', 'prio', 'Immédiat (à l\'arrivée)', ''],
    ['Alertes inventées', 'alertes@prix-exemple.com', 'Prix', 'Kairos', 'prix', 'Immédiat', ''],
    ['Factures inventées', 'factures@exemple.com', 'Facture', 'Chronos', 'ndf', 'Immédiat', ''],
    ['Lettre inventée', 'lettre@exemple.org', 'Lettre', 'Iris', '', 'Lot du matin', '']];
  const sv = surveilles(EXP);
  ok('surveillés : Iris et Kairos en « Immédiat » seulement (ni Chronos, ni le lot du matin)', sv.length === 2 && sv[0].bot === 'Iris' && sv[0].adresses[0] === 'agence-exemple.fr' && sv[1].bot === 'Kairos' && sv[1].qui === 'Alertes inventées', JSON.stringify(sv));
  let t = Date.parse('2026-11-26T09:00:00Z'); const S = {}; let sauve = 0, reveils = [], requetes = [], lus = 0, fils = [];
  const msg = (id, de, objet, at, labelIds = ['INBOX']) => ({id, threadId: 'f' + id, sender: de, subject: objet, internalDate: String(at), labelIds});
  const C = createCourrier({S, save: () => { sauve++; }, now: () => t, chercher: async (q) => { requetes.push(q); return {threads: fils}; }, lireExpediteurs: async () => { lus++; return EXP; }, reveiller: (r) => reveils.push(r)});
  fils = [{id: 'fA', messages: [msg('a1', 'contact@agence-exemple.fr', 'Ancien', t - 3600e3)]}];
  let r = await C.tic();
  ok('premier passage : rien d\'ancien n\'est repris, la requête cherche les expéditeurs surveillés des 2 derniers jours', r.nouveaux === 0 && C.aTraiter().length === 0 && /^newer_than:2d \{from:agence-exemple\.fr from:alertes@prix-exemple\.com\}$/.test(requetes[0]) && reveils.length === 0 && S.courrier.depuis === t, JSON.stringify([r, requetes]));
  t += 300e3;
  fils = [{id: 'fA', messages: [msg('a1', 'contact@agence-exemple.fr', 'Ancien', t - 3900e3), msg('a2', 'Agence <gestion@agence-exemple.fr>'.replace(/^.*</, '').replace('>', ''), 'Avis d\'échéance', t - 60e3)]},
    {id: 'fB', messages: [msg('b1', 'alertes@prix-exemple.com', 'Baisse de prix', t - 30e3)]},
    {id: 'fC', messages: [msg('c1', 'contact@agence-exemple.fr', 'Question', t - 50e3), msg('c2', 'proprietaire@example.org', 'Re: Question', t - 20e3, ['SENT'])]},
    {id: 'fD', messages: [msg('d1', 'pirate@autre-exemple.net', 'Faux', t - 10e3)]}];
  r = await C.tic(); const l = C.aTraiter();
  ok('nouveaux : le dernier message d\'un fil d\'un expéditeur surveillé (sous-domaine compris), avec le bot dont c\'était le travail ; ni sa propre réponse, ni un inconnu ; Hermes réveillé une fois', r.nouveaux === 2 && l.length === 2 && l[0].id === 'a2' && l[0].bot === 'Iris' && l[0].objet === 'Avis d\'échéance' && l[1].id === 'b1' && l[1].bot === 'Kairos' && reveils.join() === 'courrier' && lus === 1, JSON.stringify([r, l, reveils]));
  t += 300e3; r = await C.tic();
  ok('un mail déjà repéré ne revient pas ; Expéditeurs relu au plus toutes les 30 minutes', r.nouveaux === 0 && C.aTraiter().length === 2 && reveils.length === 1 && lus === 1, JSON.stringify([r, lus]));
  /* 0.94.0 : le fil lu message par message : un brouillon ou un tiers en dernier ne cache plus le mail de l'expéditeur surveillé */
  { t += 300e3; const n0 = C.aTraiter().length;
    fils = [{id: 'fE', messages: [msg('e1', 'contact@agence-exemple.fr', 'Relance', t - 200e3), msg('e2', 'proprietaire@example.org', 'Re: Relance', t - 60e3, ['DRAFT'])]},                 /* un brouillon de réponse, dernier du fil */
      {id: 'fF', messages: [msg('f1', 'contact@agence-exemple.fr', 'À tous', t - 190e3), msg('f2', 'voisin@autre-exemple.net', 'Re: À tous', t - 50e3)]},                                 /* un tiers en copie a répondu après */
      {id: 'fG', messages: [msg('g1', 'contact@agence-exemple.fr', 'Déjà répondu', t - 180e3), msg('g2', 'moi@example.org', 'Re: Déjà répondu', t - 40e3, [])]},                          /* sa réponse, reconnue à son adresse (sans étiquette) */
      {id: 'fH', messages: [msg('h1', 'contact@agence-exemple.fr', 'Suite', t - 170e3), msg('h2', 'proprietaire@example.org', 'Re: Suite', t - 100e3, ['SENT']), msg('h3', 'contact@agence-exemple.fr', 'Re: Suite', t - 30e3)]}];   /* il a répondu, l'expéditeur a réécrit */
    const C4 = createCourrier({S, save: () => {}, now: () => t, chercher: async () => ({threads: fils}), lireExpediteurs: async () => EXP, reveiller: (z) => reveils.push(z), moi: () => 'Moi@example.org'});
    const r4 = await C4.tic(), l4 = C4.aTraiter().slice(n0).map((z) => z.id); t += 300e3; const r5 = await C4.tic();
    ok('fil lu message par message : un brouillon ou un tiers en dernier ne cache plus le mail surveillé ; sa propre réponse après (étiquette SENT ou son adresse) veut dire « déjà répondu » ; l’expéditeur qui réécrit après sa réponse revient ; rien deux fois', r4.nouveaux === 3 && l4.join() === 'e1,f1,h3' && r5.nouveaux === 0, JSON.stringify([r4, l4, r5]));
    C4.traite('e1', 'vu'); C4.traite('f1', 'vu'); C4.traite('h3', 'vu'); t -= 600e3; }
  const x = C.traite('a2', 'Dossier mis à jour, échéance posée.'), y = C.traite('inconnu', 'x');
  ok('traité : il sort de la file, avec ce qui a été fait ; un identifiant inconnu ne change rien', x && x.etat === 'traite' && /Dossier mis à jour/.test(x.resume) && y === null && C.aTraiter().length === 1 && C.aTraiter()[0].id === 'b1', JSON.stringify([x, C.aTraiter()]));
  t += 31 * 60e3; await C.tic();
  ok('Expéditeurs relu après 30 minutes', lus === 2);
  const C2 = createCourrier({S: {}, save: () => {}, now: () => t, chercher: async () => { throw new Error('Gmail indisponible'); }, lireExpediteurs: async () => EXP}), r2 = await C2.tic();
  const C3 = createCourrier({S: {}, save: () => {}, now: () => t, chercher: async () => { throw new Error('jamais'); }, lireExpediteurs: async () => EXP, actif: () => false}), r3 = await C3.tic();
  ok('une erreur de Gmail est gardée (dite à Hermes), sans planter ; inactif (Google non relié, aucun exécutant) : rien n\'est cherché', r2.nouveaux === 0 && /Gmail indisponible/.test(C2.etat().erreur) && r3.nouveaux === 0 && !('erreur' in r3), JSON.stringify([r2, C2.etat().erreur, r3]));
  /* 0.173.0 : CHAQUE mail reçu (boîte principale) est mis dans la file pour l'Assistant d'OpenBot, pas seulement les expéditeurs « Immédiat ».
     Un « Immédiat » réveille tout de suite ; les autres sont groupés (un réveil au plus par lot, après LOT minutes), pour ménager le forfait. */
  { let t6 = Date.parse('2026-12-07T09:00:00Z'); const S6 = {}, rv6 = [], rq6 = []; let f6 = [];
    const C6 = createCourrier({S: S6, save: () => {}, now: () => t6, chercher: async (q) => { rq6.push(q); return {threads: /-category:promotions/.test(q) ? f6.filter((x) => x.prim) : f6.filter((x) => !x.prim)}; }, lireExpediteurs: async () => EXP,
      reveiller: (z) => rv6.push(z), moi: () => 'moi@example.org', tout: () => true, lotMs: 15 * 60e3});
    f6 = [{id: 'fV', prim: true, messages: [msg('v1', 'ami@exemple.net', 'Vieux mail', t6 - 3600e3)]}];
    await C6.tic();
    ok('0.173 tout : premier passage, rien d’ancien ; la boîte principale est cherchée (ni promotions ni réseaux), sans ses propres mails', C6.aTraiter().length === 0 && rq6.some((q) => /^in:inbox -category:promotions -category:social -category:updates -category:forums newer_than:2d -from:me$/.test(q)) && !rq6.some((q) => /category:primary/.test(q)) && rv6.length === 0, JSON.stringify(rq6));
    t6 += 300e3;
    f6 = [{id: 'fN', prim: true, messages: [msg('n1', 'Ami <ami@exemple.net>'.replace(/^.*</, '').replace('>', ''), 'Dîner samedi ?', t6 - 60e3)]},
      {id: 'fR', prim: true, messages: [msg('r1', 'ami@exemple.net', 'Déjà répondu', t6 - 90e3), msg('r2', 'moi@example.org', 'Re: Déjà répondu', t6 - 30e3, ['SENT'])]},
      {id: 'fQ', prim: true, messages: [msg('q1', 'contact@agence-exemple.fr', 'Avis', t6 - 40e3)]},
      {id: 'fQ', messages: [msg('q1', 'contact@agence-exemple.fr', 'Avis', t6 - 40e3)]}];
    await C6.tic(); const l6 = C6.aTraiter();
    ok('0.173 tout : un mail nouveau de la boîte principale entre dans la file (« à traiter », pour OpenBot) ; un « Immédiat » aussi, une seule fois, marqué immédiat, et réveille tout de suite ; un fil déjà répondu, non',
      l6.length === 2 && l6.some((x) => x.id === 'n1' && x.importance === 'normal' && x.bot === 'OpenBot') && l6.some((x) => x.id === 'q1' && x.importance === 'immediat' && x.bot === 'Iris') && !l6.some((x) => x.id === 'r1') && JSON.stringify(rv6) === '["courrier"]', JSON.stringify([l6, rv6]));
    C6.traite('q1', 'vu');
    t6 += 300e3; f6 = f6.concat([{id: 'fM', prim: true, messages: [msg('m1', 'banque-exemple@exemple.net', 'Votre rendez-vous', t6 - 20e3)]}]); await C6.tic();
    ok('0.173 tout : un mail ordinaire ne réveille pas tout de suite : il attend le lot (le réveil immédiat d’avant avait déjà pris ce qui attendait)', JSON.stringify(rv6) === '["courrier"]' && C6.aTraiter().some((x) => x.id === 'm1'), JSON.stringify(rv6));
    t6 += 16 * 60e3; await C6.tic(); const apres = rv6.length; t6 += 300e3; await C6.tic();
    ok('0.173 tout : passé le délai du lot, UN réveil pour tout ce qui attend ; pas un second tant que rien de neuf n’arrive', apres === 2 && rv6[1] === 'courrier-lot' && rv6.length === 2, JSON.stringify(rv6));
    { /* 0.186.0 : le tri sans IA. Un mail automatique (expéditeur « noreply », lettre d'information, catégorie de Gmail) entre dans la file
         mais n'éveille pas l'Assistant à lui seul : il est pris au réveil suivant. Un mail écrit par quelqu'un garde son lot. */
      ok('0.186 automatique : « noreply », « no-reply », « ne-pas-repondre », « newsletter », « notifications », « mailer-daemon », ou une catégorie Gmail (promotions, réseaux, notifications, forums) ; une personne, « info@ », « contact@ » : non',
        ['noreply@boutique-exemple.com', 'no-reply@exemple.fr', 'ne-pas-repondre@exemple.fr', 'newsletter@exemple.org', 'notifications@exemple.io', 'mailer-daemon@exemple.net', 'commande.noreply@exemple.com'].every((de) => automatique({sender: de}))
        && automatique({sender: 'ami@exemple.net', labelIds: ['INBOX', 'CATEGORY_UPDATES']}) && ![{sender: 'ami@exemple.net', labelIds: ['INBOX', 'CATEGORY_PERSONAL']}, {sender: 'info@exemple.fr'}, {sender: 'contact@agence-exemple.fr'}, {sender: 'renoir.reply@exemple.fr'}, {}].some(automatique));
      let t8 = Date.parse('2026-12-08T09:00:00Z'); const S8 = {}, rv8 = []; let f8 = [];
      const C8 = createCourrier({S: S8, save: () => {}, now: () => t8, chercher: async (q) => ({threads: /^in:inbox /.test(q) ? f8 : []}), lireExpediteurs: async () => EXP, reveiller: (z) => rv8.push(z), moi: () => 'moi@example.org', tout: () => true, lotMs: 15 * 60e3});
      await C8.tic(); t8 += 300e3;
      f8 = [{id: 'fA1', messages: [msg('au1', 'noreply@boutique-exemple.com', 'Votre commande est expédiée', t8 - 60e3)]}, {id: 'fA2', messages: [msg('au2', 'lettre@exemple.org', 'Les nouveautés', t8 - 50e3, ['INBOX', 'CATEGORY_PROMOTIONS'])]}];
      await C8.tic(); t8 += 20 * 60e3; await C8.tic(); t8 += 60 * 60e3; await C8.tic();
      const l8 = C8.aTraiter();
      ok('0.186 tri : deux mails automatiques entrent dans la file, marqués « auto », et n’éveillent personne, même une heure après', l8.length === 2 && l8.every((x) => x.auto === true && x.importance === 'normal') && rv8.length === 0, JSON.stringify([l8, rv8]));
      f8 = f8.concat([{id: 'fP', messages: [msg('p1', 'ami@exemple.net', 'On se voit samedi ?', t8 - 30e3)]}]); await C8.tic(); t8 += 16 * 60e3; await C8.tic();
      ok('0.186 tri : un mail écrit par quelqu’un garde son lot (un réveil après 15 minutes), qui prend aussi les automatiques en attente', C8.aTraiter().length === 3 && !C8.aTraiter().find((x) => x.id === 'p1').auto && JSON.stringify(rv8) === '["courrier-lot"]', JSON.stringify(rv8));
    }
    const C7 = createCourrier({S: {}, save: () => {}, now: () => t6, chercher: async (q) => { rq6.push('C7 ' + q); return {threads: []}; }, lireExpediteurs: async () => EXP});
    await C7.tic();
    ok('0.173 sans « tout » : seuls les expéditeurs « Immédiat » sont cherchés, comme avant', !rq6.some((q) => /^C7 .*category:/.test(q)) && rq6.some((q) => /^C7 newer_than:2d \{from:/.test(q)), JSON.stringify(rq6.filter((q) => /^C7/.test(q)))); }
  /* 8/12/2026 : « category:primary » ne ramenait rien dans sa boîte (onglets de Gmail coupés) : rien n'entrait dans la file depuis le 26/11.
     La requête change ; un état écrit avec l'ancienne ne doit pas faire entrer d'un coup tout ce qui est arrivé depuis son « toutDepuis ». */
  { let t8 = Date.parse('2026-12-08T10:00:00Z'); const S8 = {courrier: {depuis: Date.parse('2026-11-26T09:42:00Z'), toutDepuis: Date.parse('2026-12-07T09:25:00Z'), file: [], vus: [], lu: 0, lignes: [], erreur: ''}}, rv8 = [];
    const f8 = [{id: 'fA', messages: [msg('a1', 'ami@exemple.net', 'Arrivé hier', t8 - 20 * 3600e3)]}];
    const C8 = createCourrier({S: S8, save: () => {}, now: () => t8, chercher: async (q) => ({threads: /^in:inbox -category:promotions/.test(q) ? f8 : []}), lireExpediteurs: async () => EXP,
      reveiller: (z) => rv8.push(z), moi: () => 'moi@example.org', tout: () => true, lotMs: 15 * 60e3});
    await C8.tic();
    ok('8/12 tout : la requête a changé, rien d’arrivé avant le changement n’entre dans la file (toutDepuis repart de maintenant)', C8.aTraiter().length === 0 && S8.courrier.toutDepuis === t8 && rv8.length === 0, JSON.stringify(S8.courrier));
    t8 += 300e3; f8.push({id: 'fB', messages: [msg('b1', 'ami@exemple.net', 'Nouveau', t8 - 60e3)]}); await C8.tic();
    ok('8/12 tout : un mail arrivé après le changement entre dans la file', C8.aTraiter().some((x) => x.id === 'b1') && !C8.aTraiter().some((x) => x.id === 'a1'), JSON.stringify(C8.aTraiter()));
    const t9 = S8.courrier.toutDepuis; t8 += 300e3; await C8.tic();
    ok('8/12 tout : la même requête ensuite ne remet pas toutDepuis à zéro', S8.courrier.toutDepuis === t9, String(S8.courrier.toutDepuis)); }
  /* le réveil : un fichier touché, une fois par minute au plus, sans consigne */
  const F = path.join(DIR, 'sonnette'); let tr = 1000; const notes = [];
  const R = createReveil({fichier: F, fs, now: () => tr, log: (m) => notes.push(m)});
  const a = R('courrier'), b = R('canal'); tr += 61e3; const c = R('canal'), lu = JSON.parse(fs.readFileSync(F, 'utf8'));
  const R2 = createReveil({fichier: path.join(DIR, 'absent', 'sonnette'), fs, now: () => tr, log: (m) => notes.push(m)}), d = R2('courrier'), e = R2('courrier');
  ok('réveil : le fichier porte la raison et l\'heure seulement, une fois par minute au plus ; un dossier absent est dit une fois dans le journal, sans planter', a === true && b === false && c === true && lu.raison === 'canal' && lu.at === tr && Object.keys(lu).join() === 'raison,at' && d === false && e === false && notes.length === 1 && /réveil d’Hermes impossible/.test(notes[0]), JSON.stringify([a, b, c, lu, notes]));
  /* 0.158.0 : le réveil d'OpenBot (sa routine « Réveil » par webhook) ; la signature est vérifiée comme OpenBot la vérifie
     (src/main/webhook-security.ts, verifyWebhookSignature : HMAC-SHA256, clé = le secret tel quel, « horodatage.identifiant.corps ») */
  const SECRET = 'whsec_' + 'QUJDREVGR0hJSktMTU5PUFFSU1RVVldYWVowMTIzNDU=', envois = [], journal = [];
  let to = Date.parse('2026-12-03T18:00:00Z');
  const faux = async (url, o) => { envois.push({url, o}); return {ok: true, status: 202}; };
  const RO = createReveilOpenBot({config: () => ({url: 'https://relais.exemple/hooks/abc', secret: SECRET}), fetch: faux, now: () => to, id: () => 'jarvis-1', log: (m) => journal.push(m)});
  const ro1 = RO('courrier'), ro2 = RO('canal'); await new Promise((z) => setTimeout(z, 20));
  const e0 = envois[0] || {o: {headers: {}}}, h = e0.o.headers, corps = JSON.parse(e0.o.body || '{}');
  const attendu = crypto.createHmac('sha256', SECRET).update(h['x-openbot-timestamp'] + '.' + h['x-openbot-delivery-id'] + '.').update(Buffer.from(e0.o.body || '')).digest('hex');
  ok('0.158 réveil d’OpenBot : un POST JSON signé comme OpenBot le vérifie (horodatage en secondes, identifiant, sha256=), une fois par minute au plus', ro1 === true && ro2 === false && envois.length === 1 && e0.url === 'https://relais.exemple/hooks/abc' && e0.o.method === 'POST' && h['content-type'] === 'application/json' && h['x-openbot-timestamp'] === String(to / 1000) && h['x-openbot-delivery-id'] === 'jarvis-1' && h['x-openbot-signature'] === 'sha256=' + attendu && e0.o.redirect === 'error', JSON.stringify(h));
  ok('0.158 réveil d’OpenBot : le corps ne porte que le type et la raison (jamais un mail), et le secret n’y est pas', corps.type === 'jarvis.reveil' && JSON.stringify(corps.data) === '{"raison":"courrier"}' && !String(e0.o.body).includes(SECRET) && !JSON.stringify(h).includes(SECRET), e0.o.body);
  const RN = createReveilOpenBot({config: () => null, fetch: faux, now: () => to}); const n0 = envois.length;
  ok('0.158 réveil d’OpenBot : sans réglage, rien ne part', RN('courrier') === false && envois.length === n0);
  const RK = createReveilOpenBot({config: () => ({url: 'https://relais.exemple/x', secret: SECRET}), fetch: async () => ({ok: false, status: 401}), now: () => to, log: (m) => journal.push(m)});
  RK('courrier'); await new Promise((z) => setTimeout(z, 20)); to += 61e3; RK('courrier'); await new Promise((z) => setTimeout(z, 20));
  ok('0.158 réveil d’OpenBot : un refus est dit une seule fois dans le journal, sans le secret', journal.filter((m) => /refusé \(401\)/.test(m)).length === 1 && !journal.join(' ').includes(SECRET), JSON.stringify(journal));
  /* 0.158.0 (JARVIS tient l'horaire) : le déclenchement d'une routine rend son résultat (pour « n'est pas partie ») ; le corps : la routine et la raison */
  const vus = [], dk = await declencherOpenBot({url: 'https://relais.exemple/v', secret: SECRET}, 'jarvis.routine', {routine: 'veille-du-matin', raison: 'horaire'}, {fetch: async (u, o) => { vus.push(JSON.parse(o.body)); return {ok: true}; }});
  const dr = await declencherOpenBot({url: 'https://relais.exemple/v', secret: SECRET}, 'jarvis.routine', {routine: 'reveil', raison: 'jarvis'}, {fetch: async () => ({ok: false, status: 404})});
  const dn = await declencherOpenBot({url: 'https://relais.exemple/v', secret: SECRET}, 'jarvis.routine', {routine: 'reveil', raison: 'jarvis'}, {fetch: async () => { throw new TypeError('fetch failed'); }, attendre: async () => {}});
  ok('0.158 déclencher une routine d’OpenBot : {ok} si accepté, le statut s’il est refusé, « reseau » s’il ne répond pas ; le corps ne porte que la routine et la raison', dk.ok === true && dr.ok === false && dr.code === '404' && dn.code === 'reseau' && vus[0].type === 'jarvis.routine' && JSON.stringify(vus[0].data) === '{"routine":"veille-du-matin","raison":"horaire"}', JSON.stringify([dk, dr, dn, vus]));
  const cause = (code, msg) => Object.assign(new TypeError('fetch failed'), {cause: Object.assign(new Error(msg), {code})});
  const dc = await declencherOpenBot({url: 'https://relais.exemple/v', secret: SECRET}, 'jarvis.routine', {routine: 'reveil', raison: 'horaire'}, {fetch: async () => { throw cause('ECONNREFUSED', 'connect ECONNREFUSED relais.exemple:443'); }, attendre: async () => {}});
  const dm = await declencherOpenBot({url: 'https://relais.exemple/v', secret: SECRET}, 'jarvis.routine', {routine: 'reveil', raison: 'horaire'}, {fetch: async () => { throw cause('getaddrinfo relais.exemple', 'x'); }, attendre: async () => {}});
  ok('0.187 webhook d’OpenBot injoignable : le code de l’erreur du réseau est rendu (ECONNREFUSED), jamais son message ni l’adresse ; un code qui n’en est pas un est tu', dc.code === 'reseau' && dc.detail === 'ECONNREFUSED' && !/exemple/.test(JSON.stringify(dc)) && dm.code === 'reseau' && !('detail' in dm) && !('detail' in dn), JSON.stringify([dc, dm, dn]));
  /* 0.187 : l'hôte du webhook coupe la poignée de main une fois sur deux (8/12/2026) : nouveaux essais, même envoi */
  const e1 = [], p1 = []; let k1 = 0;
  const d3 = await declencherOpenBot({url: 'https://relais.exemple/v', secret: SECRET}, 'jarvis.routine', {routine: 'reveil', raison: 'horaire'}, {fetch: async (u, o) => { e1.push(o.headers); if (++k1 < 3) throw cause('ECONNRESET', 'read ECONNRESET'); return {ok: true, status: 200}; }, attendre: async (ms) => { p1.push(ms); }, id: () => 'envoi-' + e1.length});
  ok('0.187 webhook coupé deux fois puis accepté : parti au 3ᵉ essai, après deux pauses ; le même envoi les trois fois (identifiant, horodatage, signature)', d3.ok === true && d3.essais === 3 && e1.length === 3 && p1.length === 2 && p1[0] > 0 && p1[1] > p1[0] && new Set(e1.map((h) => h['x-openbot-delivery-id'] + h['x-openbot-timestamp'] + h['x-openbot-signature'])).size === 1, JSON.stringify([d3, p1, e1.length]));
  let k2 = 0; const d4 = await declencherOpenBot({url: 'https://relais.exemple/v', secret: SECRET}, 'jarvis.routine', {routine: 'reveil', raison: 'horaire'}, {fetch: async () => { k2++; throw cause('ECONNRESET', 'read ECONNRESET'); }, attendre: async () => {}});
  let k3 = 0; const d5 = await declencherOpenBot({url: 'https://relais.exemple/v', secret: SECRET}, 'jarvis.routine', {routine: 'reveil', raison: 'horaire'}, {fetch: async () => { k3++; throw Object.assign(new Error('abandon'), {name: 'AbortError'}); }, attendre: async () => {}});
  let k4 = 0; const d6 = await declencherOpenBot({url: 'https://relais.exemple/v', secret: SECRET}, 'jarvis.routine', {routine: 'reveil', raison: 'horaire'}, {fetch: async () => { k4++; return {ok: false, status: 401}; }, attendre: async () => {}});
  ok('0.187 webhook toujours coupé : cinq essais puis « reseau, ECONNRESET » ; un délai dépassé ou un refus (401) ne se réessaie pas (le premier envoi a pu arriver)', d4.ok === false && d4.code === 'reseau' && d4.detail === 'ECONNRESET' && d4.essais === 5 && k2 === 5 && d5.code === 'delai' && k3 === 1 && d6.code === '401' && k4 === 1, JSON.stringify([d4, k2, d5, k3, d6, k4]));
  const FR = path.join(DIR, 'openbot-reveil.json'), ecrire = (o) => { fs.writeFileSync(FR, JSON.stringify(o)); const d = new Date(Date.now() + Math.random() * 1e6); fs.utimesSync(FR, d, d); };
  ecrire({url: 'https://relais.exemple/h', secret: SECRET}); const g1 = lireReglageOpenBot(fs, FR);
  ecrire({url: 'http://relais.exemple/h', secret: SECRET}); const g2 = lireReglageOpenBot(fs, FR);
  ecrire({url: 'https://relais.exemple/h', secret: 'pas-un-secret'}); const g3 = lireReglageOpenBot(fs, FR);
  ecrire({url: 'https://moi:mdp@relais.exemple/h', secret: SECRET}); const g4 = lireReglageOpenBot(fs, FR);
  ok('0.158 réglage du réveil d’OpenBot : https et secret « whsec_… » seulement ; http, autre secret, identifiants dans l’adresse ou fichier absent : rien', g1 && g1.url === 'https://relais.exemple/h' && g2 === null && g3 === null && g4 === null && lireReglageOpenBot(fs, path.join(DIR, 'absent.json')) === null);
  /* 0.182.0 : le courrier branché sur le guetteur (`guet` : le compte de ses réveils, ou null quand il ne sait pas). Sans fil qui bouge,
     Gmail n'est pas interrogé ; le réveil en lot, lui, tombe quand même à son heure ; un filet de 30 minutes ; dans le doute, comme avant. */
  {
    let t3 = Date.parse('2026-12-08T09:00:00Z'), jeton = 1, panne = false; const S3 = {}, q3 = [], rev3 = []; let fils3 = [];
    const m3 = (id, de, at) => ({id, threadId: 'f' + id, sender: de, subject: 'Objet inventé', internalDate: String(at), labelIds: ['INBOX']});
    const C3 = createCourrier({S: S3, save: () => {}, now: () => t3, chercher: async (q) => { q3.push(q); if (panne) throw new Error('Quota exceeded'); return {threads: fils3}; }, lireExpediteurs: async () => EXP, reveiller: (r) => rev3.push(r), tout: () => true, guet: () => jeton});
    await C3.tic();
    ok('guetteur : premier passage, Gmail est interrogé (expéditeurs surveillés, puis la boîte principale)', q3.length === 2, JSON.stringify(q3));
    t3 += 300e3; await C3.tic(); t3 += 300e3; await C3.tic();
    ok('guetteur : aucun fil n’a bougé, deux passages sans une seule recherche Gmail', q3.length === 2, String(q3.length));
    fils3 = [{id: 'fN', messages: [m3('n1', 'quelquun@exemple.net', t3 - 30e3)]}]; jeton = 2; t3 += 60e3; await C3.tic();
    ok('guetteur : un fil a bougé, la recherche repart et le mail entre dans la file (lot : pas de réveil tout de suite)', q3.length === 4 && C3.aTraiter().length === 1 && rev3.length === 0, JSON.stringify([q3.length, C3.aTraiter().length, rev3]));
    t3 += 16 * 60e3; await C3.tic();
    ok('guetteur : le réveil en lot tombe à 15 minutes sans nouvelle recherche Gmail', rev3.join() === 'courrier-lot' && q3.length === 4, JSON.stringify([rev3, q3.length]));
    t3 += 15 * 60e3; await C3.tic();
    ok('guetteur : filet, 30 minutes sans recherche → une recherche même si rien n’a bougé', q3.length === 6, String(q3.length));
    jeton = 3; panne = true; t3 += 300e3; await C3.tic(); const apres = q3.length; panne = false; t3 += 300e3; await C3.tic();
    ok('guetteur : une recherche en erreur n’use pas le signal, le passage suivant recommence', apres === 7 && q3.length === 9 && !S3.courrier.erreur, JSON.stringify([apres, q3.length, S3.courrier.erreur]));
    jeton = null; t3 += 300e3; await C3.tic(); t3 += 300e3; await C3.tic();
    ok('guetteur muet (en panne, pas démarré) : comme avant, une recherche à chaque passage', q3.length === 13, String(q3.length));
  }
} catch (err) { ok('exception', false, (err && err.stack) || String(err)); }
fs.rmSync(DIR, {recursive: true, force: true});
console.log(results.join('\n'));
console.log((fails ? 'ÉCHECS : ' + fails : 'Tout est bon') + ' (' + results.length + ' vérifications)');
process.exit(fails ? 1 : 0);
