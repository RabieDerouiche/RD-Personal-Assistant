/* Banc des initiatives de JARVIS (0.121.0) : node jarvis-os/server/tests/initiatives.test.mjs — données inventées, aucun réseau, horloge du banc.
   Ce qu'un fil de mails déclenche (une réponse attendue, une date, un document demandé), les propositions, son oui et son non, les
   notifications, le quota, le fichier. Les délais qui expirent (retour, colis à retirer) sont dans commandes.test.mjs. */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const out = []; let fails = 0;
const ok = (nom, cond, info) => { out.push((cond ? 'OK    ' : 'ÉCHEC ') + nom + (info && !cond ? ' :: ' + info : '')); if (!cond) fails++; };
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'initiatives-'));
let M = null; try { M = await import('../initiatives.mjs'); } catch (e) { ok('le module initiatives.mjs se charge', false, String(e && e.message)); }
if (M) try {
  const {lireFil, createInitiatives} = M;
  let T = Date.parse('2026-11-30T12:00:00Z'); const now = () => T, MOI = 'moi@exemple.fr';
  const msg = (id, fil, objet, texte, date, o = {}) => ({id, threadId: fil, sender: o.envoye ? MOI : o.sender || 'claire@syndic-exemple.fr', addressDisplayNames: [{displayName: o.envoye ? 'Moi' : o.nom === undefined ? 'Claire Exemple' : o.nom}], subject: objet, plaintextBody: texte, date, labelIds: o.envoye ? ['SENT'] : ['INBOX']});
  const lu = (ms) => lireFil(ms, {moi: MOI, auj: T}).map((p) => p.genre + ':' + (p.date || '') + (p.heure ? ' ' + p.heure : '') + ':' + (p.de || '')).join(' | ');
  /* ---------- ce qu'un fil déclenche ---------- */
  ok('réponse attendue : il a écrit, quelqu’un lui répond ensuite → « réponse », avec qui',
    lu([msg('a1', 'fa', 'Fuite au plafond', 'Bonjour, pouvez-vous passer ?', '2026-11-28T09:00:00Z', {envoye: true}), msg('a2', 'fa', 'Re: Fuite au plafond', 'Bonjour, c’est noté.', '2026-11-30T10:00:00Z')]) === 'reponse::Claire Exemple');
  ok('pas de « réponse » : un mail reçu sans qu’il ait écrit avant ; un fil où il a le dernier mot ; une réponse automatique (no-reply)',
    lu([msg('b1', 'fb', 'Bonjour', 'Un mail reçu.', '2026-11-30T10:00:00Z')]) === '' && lu([msg('c1', 'fc', 'Question', 'Bonjour', '2026-11-29T10:00:00Z'), msg('c2', 'fc', 'Re: Question', 'Ma réponse.', '2026-11-30T10:00:00Z', {envoye: true})]) === ''
    && lu([msg('d1', 'fd', 'Demande', 'Bonjour', '2026-11-29T10:00:00Z', {envoye: true}), msg('d2', 'fd', 'Re: Demande', 'Nous avons bien reçu votre message.', '2026-11-30T10:00:00Z', {sender: 'no-reply@service-exemple.fr', nom: 'Service Exemple'})]) === '');
  ok('une date : « rendez-vous le mardi 8 décembre 2026 à 14h30 » → date et heure ; « reporté au 10/12/2026 » aussi ; une date passée ne propose rien',
    lu([msg('e1', 'fe', 'Confirmation de rendez-vous', 'Votre rendez-vous est confirmé pour le mardi 8 décembre 2026 à 14h30 au cabinet.', '2026-11-30T10:00:00Z')]) === 'date:2026-12-08 14:30:' && lu([msg('e2', 'ff', 'Intervention', 'L’intervention du technicien a été reportée au 10/12/2026.', '2026-11-30T10:00:00Z')]) === 'date:2026-12-10:'
    && lu([msg('e3', 'fg', 'Rappel', 'Votre rendez-vous a eu lieu le 3 novembre 2026.', '2026-11-30T10:00:00Z')]) === '', [lu([msg('e1', 'fe', 'Confirmation de rendez-vous', 'Votre rendez-vous est confirmé pour le mardi 8 décembre 2026 à 14h30 au cabinet.', '2026-11-30T10:00:00Z')]), lu([msg('e2', 'ff', 'Intervention', 'L’intervention du technicien a été reportée au 10/12/2026.', '2026-11-30T10:00:00Z')])].join(' / '));
  const doc = lireFil([msg('g1', 'fh', 'Votre dossier', 'Merci de nous faire parvenir votre attestation d’assurance avant le 15 décembre 2026.', '2026-11-30T10:00:00Z')], {moi: MOI, auj: T});
  ok('un document demandé : « merci de nous faire parvenir … avant le 15 décembre 2026 » → une tâche avec son échéance (et pas en plus une date d’agenda)', doc.length === 1 && doc[0].genre === 'document' && doc[0].date === '2026-12-15' && /Votre dossier/.test(doc[0].titre), JSON.stringify(doc));
  ok('une publicité (« avant le 5 décembre, profitez… ») et un mail de commande ne déclenchent rien', lu([msg('h1', 'fi', 'Black Friday : -30 % avant le 5 décembre', 'Profitez-en avant le 5 décembre 2026.', '2026-11-30T10:00:00Z', {sender: 'news@boutique-exemple.fr', nom: 'Boutique'})]) === '' && lu([msg('h2', 'fj', 'Votre commande EX123 a été expédiée', 'Livraison prévue le 4 décembre 2026.', '2026-11-30T10:00:00Z')]) === '');
  const piege = lireFil([msg('p1', 'fp', 'x'.repeat(600), 'Rendez-vous le 9 décembre 2026. ' + '<script>'.repeat(3000), '2026-11-30T10:00:00Z', {nom: 'N'.repeat(500)})], {moi: MOI, auj: T});
  ok('un mail démesuré : titre et nom coupés, rien ne casse', piege.length === 1 && piege[0].titre.length <= 120 && (piege[0].de || '').length <= 60, JSON.stringify(piege.map((p) => [p.titre.length, (p.de || '').length])));

  /* ---------- le module ---------- */
  const banc = (mails, plus = {}) => { let quota = plus.quota || 0, appels = 0; const pushs = [], agenda = [], taches = [];
    const visibles = () => mails.filter((m) => !m._cache);
    const gmail = {lie: () => true, chercher: async () => { appels++; if (quota > 0) { quota--; throw new Error('Quota exceeded'); } const v = visibles(), fils = [...new Set(v.map((m) => m.threadId))]; return {threads: fils.map((f) => ({id: f, historyId: String(v.filter((m) => m.threadId === f).length)}))}; }, fil: async (id) => ({id, messages: visibles().filter((m) => m.threadId === id)})};
    const fichier = plus.fichier || path.join(DIR, 'i' + Math.random().toString(36).slice(2) + '.json');
    const I = createInitiatives({file: fichier, gmail, now, push: async (m) => { pushs.push(m); return []; }, log: () => {}, moi: () => MOI, pauseQuota: 5,
      agir: {agenda: async (x) => { agenda.push(x); return plus.refus ? {ok: false, error: 'Agenda indisponible.'} : {ok: true}; }, tache: async (x) => { taches.push(x); return {ok: true}; }}});
    return {I, pushs, agenda, taches, fichier, appels: () => appels}; };
  const LOT = () => [msg('a1', 'fa', 'Fuite au plafond', 'Bonjour, pouvez-vous passer ?', '2026-11-28T09:00:00Z', {envoye: true}), msg('a2', 'fa', 'Re: Fuite au plafond', 'Bonjour, c’est noté.', '2026-11-30T10:00:00Z'),
    msg('e1', 'fe', 'Confirmation de rendez-vous', 'Votre rendez-vous est confirmé pour le mardi 8 décembre 2026 à 14h30 au cabinet.', '2026-11-30T10:05:00Z', {sender: 'accueil@cabinet-exemple.fr', nom: 'Cabinet Exemple'}),
    msg('g1', 'fh', 'Votre dossier', 'Merci de nous faire parvenir votre attestation d’assurance avant le 15 décembre 2026.', '2026-11-30T10:10:00Z', {sender: 'gestion@agence-exemple.fr', nom: 'Agence Exemple'})];
  { const m = LOT(); m.forEach((x) => { x._cache = true; }); m[0]._cache = false; const b = banc(m); await b.I.lire(); const d0 = [b.I.etat().propositions.length, b.pushs.length];
    m.forEach((x) => { x._cache = false; }); await b.I.lire(); const p = b.I.etat().propositions, g = p.map((x) => x.genre).sort().join();
    ok('lecture de départ : rien de proposé ni de notifié ; ensuite les trois mails font trois propositions (réponse, date, document), chacune notifiée une fois, sans contenu du mail', d0.join() === '0,0' && g === 'date,document,reponse' && b.pushs.length === 3 && b.pushs.every((x) => /^\/#voir-initiative-i[0-9a-f]+$/.test(x.url) && !/attestation|plafond|14h30/.test(x.body)), JSON.stringify([d0, g, b.pushs]));
    await b.I.lire(); ok('pas de doublon à la lecture suivante', b.I.etat().propositions.length === 3 && b.pushs.length === 3);
    const de = (k) => b.I.etat().propositions.find((x) => x.genre === k);
    const texte = p.map((x) => x.texte).join(' || ');
    ok('chaque proposition dit ce que JARVIS a remarqué et ce que fera son oui', /Claire Exemple t’a répondu/.test(texte) && /mardi 8 décembre.*14 h 30.*agenda/i.test(texte) && /te demande un document.*15\/12/i.test(texte), texte);
    const r1 = await b.I.traiter('POST', '/api/initiatives/repondre', async () => ({id: de('date').id, oui: true}));
    ok('son oui sur une date : l’événement est demandé à l’agenda (titre, date, heure), la proposition part', r1.status === 200 && b.agenda.length === 1 && b.agenda[0].date === '2026-12-08' && b.agenda[0].heure === '14:30' && /rendez-vous/i.test(b.agenda[0].titre) && !de('date'), JSON.stringify([r1.status, b.agenda]));
    const r2 = await b.I.traiter('POST', '/api/initiatives/repondre', async () => ({id: de('document').id, oui: true}));
    ok('son oui sur un document demandé : une tâche avec son échéance', r2.status === 200 && b.taches.length === 1 && b.taches[0].pour === '2026-12-15' && /Votre dossier/.test(b.taches[0].texte) && !de('document'), JSON.stringify([r2.status, b.taches]));
    const r3 = await b.I.traiter('POST', '/api/initiatives/repondre', async () => ({id: de('reponse').id, oui: false})); await b.I.lire();
    ok('son non : la proposition part et ne revient pas à la lecture suivante ; une proposition inconnue est refusée', r3.status === 200 && b.I.etat().propositions.length === 0 && (await b.I.traiter('POST', '/api/initiatives/repondre', async () => ({id: 'inconnue', oui: true}))).status === 404); }
  { const m = LOT(); m.forEach((x) => { x._cache = true; }); const b = banc(m, {refus: true}); await b.I.lire(); m[2]._cache = false; await b.I.lire(); const p = b.I.etat().propositions[0];
    const r = await b.I.traiter('POST', '/api/initiatives/repondre', async () => ({id: p.id, oui: true}));
    ok('si l’agenda refuse, la proposition reste et l’erreur est dite', r.status === 502 && /indisponible/.test(r.body.error) && b.I.etat().propositions.length === 1, JSON.stringify(r));
    T += 9 * 864e5; ok('une date passée retire sa proposition toute seule', b.I.etat().propositions.length === 0); T -= 9 * 864e5; }
  { const m = [...LOT(), ...[1, 2, 3, 4].map((k) => msg('r' + k, 'fr' + k, 'Rendez-vous ' + k, 'Votre rendez-vous est fixé au ' + (9 + k) + ' décembre 2026.', '2026-11-30T11:00:00Z', {sender: 'accueil@cabinet' + k + '-exemple.fr', nom: 'Cabinet ' + k}))];
    m.forEach((x) => { x._cache = true; }); const b = banc(m, {quota: 1}); await b.I.lire(); [4, 5, 6, 7].forEach((i) => { m[i]._cache = false; }); await b.I.lire();
    ok('plus de trois propositions dans une même lecture : une seule notification ; le quota de Gmail est repris après une pause', b.pushs.length === 1 && /4 /.test(b.pushs[0].title + b.pushs[0].body) && b.appels() >= 3, JSON.stringify([b.pushs, b.appels()]));
    ok('fichier en 600, relu au redémarrage', (fs.statSync(b.fichier).mode & 0o777) === 0o600 && banc([], {fichier: b.fichier}).I.etat().propositions.length === 4);
    const ge = await b.I.traiter('GET', '/api/initiatives', null), li = await b.I.traiter('POST', '/api/initiatives/lire', async () => ({}));
    ok('routes : GET rend les propositions, « lire » rend 202', ge.status === 200 && ge.body.propositions.length === 4 && li.status === 202); }
  /* ---------- 0.177.0 : une carte par sujet, refermée quand c'est réglé (7/12/2026 : deux cartes pour un même mail ; cartes restées après un sujet réglé avec OpenBot) ---------- */
  const banc2 = (mails, plus = {}) => { const pushs = [], agenda = [], vis = () => mails.filter((m) => !m._cache);
    const gmail = {lie: () => true, chercher: async () => { const v = vis(), fils = [...new Set(v.map((m) => m.threadId))]; return {threads: fils.map((f) => ({id: f, historyId: String(v.filter((m) => m.threadId === f).length)}))}; }, fil: async (id) => ({id, messages: vis().filter((m) => m.threadId === id)})};
    const I = createInitiatives({file: path.join(DIR, 'j' + Math.random().toString(36).slice(2) + '.json'), gmail, now, push: async (m) => { pushs.push(m); return []; }, log: () => {}, moi: () => MOI, pauseQuota: 5,
      suivi: plus.suivi, lien: plus.lien,
      agir: {agenda: async (x) => { agenda.push(x); return {ok: true}; }, tache: async () => ({ok: true}), ...(plus.dansAgenda ? {dansAgenda: plus.dansAgenda} : {})}});
    return {I, pushs, agenda}; };
  const amorce = () => msg('z0', 'fz', 'Amorce', 'Rien.', '2026-11-20T09:00:00Z');
  const CESU = () => [amorce(), msg('k1', 'fk', 'Chèques de garde', 'Bonjour, quand passer ?', '2026-11-28T09:00:00Z', {envoye: true}),
    msg('k2', 'fk', 'Re: Chèques de garde', 'Bonjour, rendez-vous le mardi 15 décembre 2026 pour les récupérer.', '2026-11-30T10:00:00Z', {nom: 'Tiphaine Exemple', sender: 'tiphaine@creche-exemple.fr'})];
  { const m = CESU(); m[1]._cache = m[2]._cache = true; const b = banc2(m); await b.I.lire(); m[1]._cache = m[2]._cache = false; await b.I.lire(); const p = b.I.etat().propositions;
    ok('une réponse qui donne une date : UNE carte pour le fil (pas deux), qui dit les deux ; une seule notification', p.length === 1 && p[0].genre === 'date' && p[0].repondu === true && /Tiphaine Exemple t’a répondu/.test(p[0].texte) && /mardi 15 décembre/.test(p[0].texte) && /agenda/.test(p[0].texte) && b.pushs.length === 1, JSON.stringify([p.map((x) => [x.genre, x.repondu, x.texte]), b.pushs.length]));
    const r = await b.I.traiter('POST', '/api/initiatives/repondre', async () => ({id: p[0].id, oui: true})); await b.I.lire();
    ok('son oui sur cette carte : l’événement est demandé, et plus rien ne reste du fil (ni « réponse » ni « date »), même après une lecture', r.status === 200 && b.agenda.length === 1 && b.agenda[0].date === '2026-12-15' && b.I.etat().propositions.length === 0, JSON.stringify([r.status, b.agenda, b.I.etat().propositions.map((x) => x.genre)])); }
  { const m = CESU(); m[1]._cache = m[2]._cache = true; const b = banc2(m); await b.I.lire(); m[1]._cache = m[2]._cache = false; await b.I.lire();
    m.push({...msg('k3', 'fk', 'Re: Chèques de garde', 'Brouillon pas parti.', '2026-11-30T11:00:00Z', {envoye: true}), labelIds: ['DRAFT']}); await b.I.lire(); const avant = b.I.etat().propositions.length;
    m.push(msg('k4', 'fk', 'Re: Chèques de garde', 'Parfait, à mardi.', '2026-11-30T11:30:00Z', {envoye: true})); await b.I.lire();
    ok('il répond dans le fil (depuis OpenBot, Gmail ou JARVIS) : la carte se referme seule ; un brouillon pas parti ne la referme pas', avant === 1 && b.I.etat().propositions.length === 0, JSON.stringify([avant, b.I.etat().propositions.length])); }
  { const m = CESU(); m[1]._cache = m[2]._cache = true; let dans = false; const b = banc2(m, {dansAgenda: async (x) => dans && x.date === '2026-12-15'}); await b.I.lire(); m[1]._cache = m[2]._cache = false; await b.I.lire(); const avant = b.I.etat().propositions.length;
    dans = true; await b.I.lire();
    ok('la date est déjà dans son agenda (ajoutée ailleurs, par OpenBot ou par lui) : la carte du fil se referme', avant === 1 && b.I.etat().propositions.length === 0, JSON.stringify([avant, b.I.etat().propositions]));
    const m2 = CESU(); m2[1]._cache = m2[2]._cache = true; const b2 = banc2(m2, {dansAgenda: async () => true}); await b2.I.lire(); m2[1]._cache = m2[2]._cache = false; await b2.I.lire();
    ok('une date déjà dans son agenda à l’arrivée du mail n’est pas proposée', b2.I.etat().propositions.every((x) => x.genre !== 'date'), JSON.stringify(b2.I.etat().propositions.map((x) => x.genre))); }
  { const m = CESU(); m[1]._cache = m[2]._cache = true; let etat = {regle: false, lignes: ['OpenBot a préparé une réponse (brouillon prêt).']}; const b = banc2(m, {suivi: (fil) => (fil === 'fk' ? etat : null)}); await b.I.lire(); m[1]._cache = m[2]._cache = false; await b.I.lire(); const p = b.I.etat().propositions;
    etat = {regle: true, lignes: []}; const apres = b.I.etat().propositions.length; await b.I.lire(); m.push(msg('k5', 'fk', 'Re: Chèques de garde', 'Un mot de plus.', '2026-11-30T12:00:00Z', {nom: 'Tiphaine Exemple', sender: 'tiphaine@creche-exemple.fr'})); etat = null;
    ok('ce qu’OpenBot a fait sur le fil se lit sur la carte ; réglé avec OpenBot : la carte part aussitôt, et ne revient pas', p.length === 1 && (p[0].suivi || []).join() === 'OpenBot a préparé une réponse (brouillon prêt).' && apres === 0 && b.I.etat().propositions.length === 0, JSON.stringify([p.map((x) => x.suivi), apres, b.I.etat().propositions.length])); }
  { const m = [amorce(), msg('q1', 'fq1', 'Dossier de prêt', 'Rendez-vous le 9 décembre 2026.', '2026-11-30T10:00:00Z', {sender: 'a@banque-exemple.fr', nom: 'Banque Exemple'}), msg('q2', 'fq2', 'Visite du plombier', 'Rendez-vous le 10 décembre 2026.', '2026-11-30T10:01:00Z', {sender: 'p@plombier-exemple.fr', nom: 'Plombier'}),
      msg('q3', 'fq3', 'Assurance du prêt', 'Rendez-vous le 11 décembre 2026.', '2026-11-30T10:02:00Z', {sender: 'b@assureur-exemple.fr', nom: 'Assureur Exemple'}), msg('q4', 'fq4', 'Dossier de prêt', 'Rendez-vous le 9 décembre 2026.', '2026-11-30T10:03:00Z', {sender: 'a@banque-exemple.fr', nom: 'Banque Exemple'})];
    m.slice(1).forEach((x) => { x._cache = true; }); const b = banc2(m, {lien: async (p) => (/pret/i.test(p.titre.normalize('NFD').replace(/[̀-ͯ]/g, '')) ? 'Prêt immobilier' : '')}); await b.I.lire(); m.forEach((x) => { x._cache = false; }); await b.I.lire(); const p = b.I.etat().propositions;
    ok('le même sujet reçu dans deux fils (même objet, même expéditeur) : une seule carte, qui le dit', p.length === 3 && p.filter((x) => x.titre === 'Dossier de prêt').length === 1 && p.find((x) => x.titre === 'Dossier de prêt').mails === 2, JSON.stringify(p.map((x) => [x.titre, x.mails])));
    ok('les cartes d’un même dossier portent son nom et se suivent', p.filter((x) => x.dossier === 'Prêt immobilier').length === 2 && Math.abs(p.findIndex((x) => x.titre === 'Dossier de prêt') - p.findIndex((x) => x.titre === 'Assurance du prêt')) === 1 && !p.find((x) => x.titre === 'Visite du plombier').dossier, JSON.stringify(p.map((x) => [x.titre, x.dossier])));
    const r = await b.I.traiter('POST', '/api/initiatives/repondre', async () => ({id: p.find((x) => x.titre === 'Dossier de prêt').id, oui: false})); await b.I.lire();
    ok('son non sur la carte regroupée : les deux fils sont clos', r.status === 200 && b.I.etat().propositions.length === 2 && !b.I.etat().propositions.some((x) => x.titre === 'Dossier de prêt')); }
  { const m = CESU(); m[1]._cache = m[2]._cache = true; const recus = []; const b = banc2(m, {dansAgenda: async (x) => { recus.push(x.adresse || ''); return false; }}); await b.I.lire(); m[1]._cache = m[2]._cache = false; await b.I.lire();
    ok('la règle « déjà suivie » reçoit aussi l’adresse de l’expéditeur (pour retrouver la ligne d’Échéances par son domaine)', recus.length >= 1 && recus.every((a) => a === 'tiphaine@creche-exemple.fr'), JSON.stringify(recus)); }
  /* une carte gardée d'avant la 0.177.0 (ni dossier ni adresse) : son dossier est cherché une fois, pas à chaque lecture */
  { const f = path.join(DIR, 'ancien.json'), le = new Date(now() - 864e5).toISOString(); let appels = 0;
    fs.writeFileSync(f, JSON.stringify({v: 1, depart: true, lu: 1, vus: [], fils: {}, refus: [], props: [{id: 'iancienne1', fil: 'fa', mail: 'a1', le, titre: 'Dossier de prêt', genre: 'reponse', de: 'Banque Exemple'}, {id: 'iancienne2', fil: 'fb', mail: 'b1', le, titre: 'Visite du plombier', genre: 'reponse', de: 'Plombier'}]}));
    const I = createInitiatives({file: f, gmail: {lie: () => true, chercher: async () => ({threads: []}), fil: async () => ({messages: []})}, now, log: () => {}, moi: () => MOI, lien: async (p) => { appels++; return /prêt/.test(p.titre) ? 'Prêt immobilier' : ''; }});
    await I.lire(); const p1 = I.etat().propositions, n1 = appels; await I.lire(); await I.lire();
    ok('une carte d’avant la 0.177.0 reçoit son dossier à la lecture suivante ; la recherche n’est faite qu’une fois par carte', p1.length === 2 && p1.find((x) => x.titre === 'Dossier de prêt').dossier === 'Prêt immobilier' && !p1.find((x) => x.titre === 'Visite du plombier').dossier && n1 === 2 && appels === 2, JSON.stringify([p1.map((x) => [x.titre, x.dossier]), n1, appels])); }
  const src = fs.readFileSync(new URL('../initiatives.mjs', import.meta.url), 'utf8');
  ok('le module n’appelle aucune IA, n’exécute rien, n’envoie aucun mail et n’importe rien du Radar', !/\bfetch\(|child_process|spawn\(|runClaude|claude\(|send_message|radar\.mjs/.test(src));
} catch (e) { ok('exception', false, (e && e.stack) || String(e)); }
fs.rmSync(DIR, {recursive: true, force: true});
fs.writeSync(1, out.join('\n') + '\n' + (fails ? fails + ' échec(s)' : 'Tout passe (' + out.length + ' vérifications).') + '\n');
process.exit(fails ? 1 : 0);
