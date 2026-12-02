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
fs.rmSync(DIR, {recursive: true, force: true});
console.log(ko ? ko + ' échec(s) sur ' + n : 'Tout passe (' + n + ' vérifications).');
process.exit(ko ? 1 : 0);
