/* Banc de la Veille IA (0.140.0, sa demande du 2/12/2026 : « qu'elle soit bien affichée, surtout les exemples ») :
   Nod rend des points structurés ; JARVIS les relit avec méfiance, les garde (30 passages), et les sert à l'app. */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import {createVeilleIA} from '../veille-ia.mjs';
let n = 0, ko = 0; const ok = (t, c, d) => { n++; if (c) console.log('OK    ' + t); else { ko++; console.log('ÉCHEC ' + t + (d !== undefined ? ' :: ' + d : '')); } };
const J_ = (x) => JSON.stringify(x);
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'veille-ia-')), FILE = path.join(DIR, 'veille-ia.json');
let t = Date.parse('2026-12-04T08:10:00Z'), pushs = [];
const V = createVeilleIA({file: FILE, now: () => t, push: async (m) => { pushs.push(m); return []; }, interdit: (s) => /solde|IBAN/i.test(s)});
const point = (k, x = {}) => ({titre: 'Nouveauté ' + k, sortie: '2026-12-03', lien: 'https://exemple.ai/n' + k, quoi: 'Ce qui sort ' + k, chez_toi: 'Ta Veille du matin pourrait ' + k, scenario: 'Brancher ' + k, cout: 'faible', risque: 'aucun', categorie: 'agent', ...x});
const r1 = V.recevoir({points: [point(1), point(2, {lien: 'javascript:alert(1)'}), point(3, {categorie: 'inventee'}), {titre: ''}], a_essayer: 'Nouveauté 1', non_controle: ['un forum']}, 'Nod Web');
const e1 = V.etat();
ok('reçu : les points valides gardés (titre, date, lien http(s), quoi, chez toi, scénario, coût, risque, catégorie) ; un point sans titre écarté',
  r1.ok && e1.dernier && e1.dernier.points.length === 3 && e1.dernier.points[0].chezToi === 'Ta Veille du matin pourrait 1' && e1.dernier.points[0].lien === 'https://exemple.ai/n1', J_([r1, e1.dernier && e1.dernier.points]));
ok('un lien qui n’est pas http(s) est retiré (le point reste) ; une catégorie inconnue devient « autre »', e1.dernier.points[1].lien === '' && e1.dernier.points[2].categorie === 'autre', J_(e1.dernier.points.map((p) => [p.lien, p.categorie])));
ok('« À essayer en premier » désigne un point existant ; « non contrôlé » gardé ; signé par celui qui a rendu', e1.dernier.aEssayer === 0 && J_(e1.dernier.nonControle) === J_(['un forum']) && e1.dernier.par === 'Nod Web', J_(e1.dernier));
ok('une notification : « Veille IA » avec le nombre de points et « À essayer », lien vers la vue', pushs.length === 1 && pushs[0].title === 'Veille IA' && /3 points/.test(pushs[0].body) && /Nouveauté 1/.test(pushs[0].body) && pushs[0].url === '/#veille-ia', J_(pushs));
const r2 = V.recevoir({points: [point(9, {quoi: 'Voir ton solde du compte'})]}, 'Nod Web');
ok('rien de bancaire : un point qui en parle est refusé (rien n’est gardé de ce passage)', !r2.ok && /bancaire/.test(r2.error) && V.etat().passages.length === 1, J_(r2));
ok('vide ou illisible : refusé sans rien changer', !V.recevoir({points: []}, 'Nod Web').ok && !V.recevoir('pas du json', 'Nod Web').ok && V.etat().passages.length === 1);
const long = Array.from({length: 20}, (_, k) => point(10 + k, {quoi: 'x'.repeat(2000)}));
V.recevoir({points: long}, 'Nod Web');
const d = V.etat().dernier;
ok('au plus 12 points par passage ; chaque texte coupé (quoi 600, chez toi 600, scénario 600, titre 120)', d.points.length === 12 && d.points[0].quoi.length <= 600, J_([d.points.length, d.points[0].quoi.length]));
for (let k = 0; k < 40; k++) { t += 3 * 864e5; V.recevoir({points: [point('h' + k)]}, 'Nod Web'); }
ok('l’historique garde les 30 derniers passages, le plus récent d’abord', V.etat().passages.length === 30 && V.etat().passages[0].at === t, J_(V.etat().passages.length));
ok('fichier écrit en 600', (fs.statSync(FILE).mode & 0o777) === 0o600);
const api = await V.traiter('GET', '/api/veille-ia');
ok('API : GET /api/veille-ia rend le dernier passage et l’historique', api.status === 200 && api.body.dernier && Array.isArray(api.body.passages), J_(api && api.status));
const V2 = createVeilleIA({file: FILE, now: () => t, push: async () => []});
ok('relu au redémarrage', V2.etat().passages.length === 30);
fs.writeFileSync(FILE, '{abîmé'); const V3 = createVeilleIA({file: FILE, now: () => t, push: async () => []});
ok('fichier abîmé : mis de côté, la veille repart vide (rien ne plante)', V3.etat().passages.length === 0 && fs.readdirSync(DIR).some((f) => /\.abime-/.test(f)));
/* 0.141.0 (sa demande du 2/12/2026 : « donne la possibilité de lancer cette veille à volonté depuis l'écran, et garde le résultat de la dernière
   exécution, qu'elle soit manuelle ou auto ») : « Lancer maintenant » réveille la routine de Nod ; le passage qui suit est marqué « lancé par toi » */
{ const F2 = path.join(DIR, 'v2.json'); let tt = Date.parse('2026-12-04T10:00:00Z'), appels = 0, rep = {ok: true};
  const L = createVeilleIA({file: F2, now: () => tt, push: async () => [], lancer: async () => { appels++; return rep; }});
  const e0 = L.etat();
  ok('0.141 : la veille se dit lançable quand Nod est relié ; rien en cours au départ', e0.lancable === true && !e0.enCours, J_(e0));
  const l1 = await L.traiter('POST', '/api/veille-ia/lancer');
  ok('0.141 : « Lancer maintenant » réveille Nod une fois ; la veille est « en cours » depuis l’heure du geste', l1.status === 200 && l1.body.ok && appels === 1 && L.etat().enCours && L.etat().enCours.depuis === tt, J_(l1));
  const l2 = await L.traiter('POST', '/api/veille-ia/lancer');
  ok('0.141 : un second geste pendant qu’elle tourne ne relance pas Nod (409, la phrase le dit)', l2.status === 409 && appels === 1 && /déjà en cours/.test(l2.body.error), J_(l2));
  tt += 20 * 60000; L.recevoir({points: [point('m')]}, 'Nod Web');
  const e1 = L.etat();
  ok('0.141 : le passage rendu ensuite est gardé comme les autres, marqué « lancé par toi » ; plus rien en cours', e1.dernier.manuel === true && !e1.enCours && e1.passages.length === 1, J_(e1.dernier));
  tt += 3 * 864e5; L.recevoir({points: [point('a')]}, 'Nod Web');
  ok('0.141 : un passage automatique (sans geste) n’est pas marqué « lancé par toi » ; le dernier est toujours en tête', L.etat().dernier.manuel === false && L.etat().passages.length === 2 && L.etat().passages[1].manuel === true, J_(L.etat().passages.map((p) => p.manuel)));
  rep = {ok: false, status: 409, error: 'Nod fait déjà cette routine.'};
  const l3 = await L.traiter('POST', '/api/veille-ia/lancer');
  ok('0.141 : Nod déjà en train de la faire (sa routine automatique) : 409, rien n’est marqué en cours', l3.status === 409 && /déjà/.test(l3.body.error) && !L.etat().enCours, J_(l3));
  rep = {ok: true}; await L.traiter('POST', '/api/veille-ia/lancer'); tt += 46 * 60000;
  const e2 = L.etat();
  ok('0.141 : sans rendu au bout de 45 min, la veille n’est plus « en cours » : « sans réponse » est dit, et on peut relancer', !e2.enCours && e2.sansReponse && e2.sansReponse.depuis === tt - 46 * 60000 && (await L.traiter('POST', '/api/veille-ia/lancer')).status === 200, J_(e2));
  const L2 = createVeilleIA({file: F2, now: () => tt, push: async () => []});
  ok('0.141 : l’état « en cours » survit au redémarrage de JARVIS', !!L2.etat().enCours, J_(L2.etat().enCours));
  const r = await L2.traiter('POST', '/api/veille-ia/lancer');
  ok('0.141 : Nod pas relié (réglage absent) : pas lançable, 503 et la phrase le dit', L2.etat().lancable === false && r.status === 503 && /pas encore relié/.test(r.body.error), J_(r)); }
/* 0.146.0 (3/12/2026, premier « Lancer maintenant » : Nod ne voyait pas encore veille_ia_rendre, ses 7 points sont restés dans routine_fin) :
   sa demande du 2/12 (« garder le résultat de la dernière exécution ») vaut aussi sans cartes : le dernier compte rendu de la routine, s'il est
   plus récent que la dernière veille structurée, est donné en secours ; une veille lancée qui rend ce compte rendu n'est plus « en cours ». */
{ let tt = Date.parse('2026-12-03T00:10:00Z'), sec = null;
  const S = createVeilleIA({file: path.join(DIR, 'v-secours.json'), now: () => tt, push: async () => [], lancer: async () => ({ok: true}), secours: () => sec});
  sec = {at: tt - 1000, texte: 'Veille IA en texte\n- Un point'};
  ok('0.146 : sans veille structurée, le dernier compte rendu de la routine est donné en secours (date et texte)', S.etat().secours && S.etat().secours.at === tt - 1000 && S.etat().secours.texte === 'Veille IA en texte\n- Un point', J_(S.etat().secours));
  S.recevoir({points: [{titre: 'Une carte'}]}, 'Nod Web');
  ok('0.146 : une veille structurée plus récente que le compte rendu : pas de secours', S.etat().secours === null, J_(S.etat().secours));
  tt += 60000; await S.traiter('POST', '/api/veille-ia/lancer'); tt += 60000; sec = {at: tt, texte: 'Rendu sans cartes'};
  const e = S.etat();
  ok('0.146 : lancée, puis un compte rendu sans cartes arrive : il est donné en secours, la veille n’est plus « en cours »', e.secours && e.secours.texte === 'Rendu sans cartes' && !e.enCours && !e.sansReponse, J_(e));
  tt += 46 * 60000;
  ok('0.146 : 45 min plus tard, pas de « sans réponse » : elle a répondu (en texte)', !S.etat().sansReponse && !!S.etat().secours, J_(S.etat()));
  sec = {at: 'hier', texte: 3}; const e2 = S.etat();
  const S2 = createVeilleIA({file: path.join(DIR, 'v-secours2.json'), now: () => tt, secours: () => { throw new Error('x'); }});
  ok('0.146 : un compte rendu illisible ou une erreur en le lisant : pas de secours, l’état reste servi', e2.secours === null && S2.etat().secours === null && Array.isArray(S2.etat().passages), J_([e2.secours]));
}
/* 0.159.0 : digest-ia appelle veille_ia_rendre puis routine_fin quelques secondes plus tard dans le même passage ; ce compte rendu du même
   passage ne doit pas masquer les cartes structurées ni créer un second onglet, tout en gardant un vrai secours plus tardif ou après relance. */
{ let tt = Date.parse('2026-12-03T17:21:50Z'), sec = null;
  const S3 = createVeilleIA({file: path.join(DIR, 'v-meme-passage.json'), now: () => tt, push: async () => [], lancer: async () => ({ok: true}), secours: () => sec});
  S3.recevoir({points: [{titre: 'Carte structurée'}]}, 'Nod Web');
  sec = {at: tt + 20000, texte: '1. Même passage en texte (20 s)'};
  const e20 = S3.etat();
  sec = {at: tt + 60000, texte: '1. Même passage en texte (60 s)'};
  const e60 = S3.etat();
  ok('0.159 : routine_fin arrivé 20 s ou 60 s après veille_ia_rendre (même passage) ne produit pas de secours', e20.secours === null && e60.secours === null, J_([e20.secours, e60.secours]));
  tt += 90000; await S3.traiter('POST', '/api/veille-ia/lancer');
  const eAtt = S3.etat();
  ok('0.159 : après relance manuelle, l’ancien routine_fin d’avant la demande ne répond pas à la relance', eAtt.secours === null && !!eAtt.enCours, J_([eAtt.secours, eAtt.enCours]));
  tt += 30000; sec = {at: tt, texte: '1. Relance rendue en texte seul'};
  const eRel = S3.etat();
  ok('0.159 : un secours arrivé après une nouvelle demande manuelle (même < 10 min après les cartes) est bien servi', eRel.secours && eRel.secours.texte === '1. Relance rendue en texte seul' && !eRel.enCours, J_(eRel));
  let t4 = Date.parse('2026-12-03T17:21:50Z'), sec4 = null;
  const S4 = createVeilleIA({file: path.join(DIR, 'v-tardif.json'), now: () => t4, push: async () => [], secours: () => sec4});
  S4.recevoir({points: [{titre: 'Passage précédent'}]}, 'Nod Web');
  sec4 = {at: t4 + 15 * 60000, texte: '1. Passage suivant en texte seul'};
  ok('0.159 : un secours plus tardif (au-delà de la fenêtre même-passage, sans demande manuelle) reste servi', S4.etat().secours && S4.etat().secours.texte === '1. Passage suivant en texte seul', J_(S4.etat().secours));
}
fs.rmSync(DIR, {recursive: true, force: true});
console.log(ko ? ko + ' échec(s) sur ' + n : 'Tout passe (' + n + ' vérifications).');
process.exit(ko ? 1 : 0);
