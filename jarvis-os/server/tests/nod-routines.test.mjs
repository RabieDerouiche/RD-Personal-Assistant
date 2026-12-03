/* Banc de jarvis-os/nod/routines.sh (0.155.0) : routines.sh supprime puis repose les routines « JARVIS : » ; il doit garder l'horaire choisi
   dans JARVIS (nod-horaires.json, cron strict seulement) et l'état « en pause ». Un faux Nod en HTTP sur 127.0.0.1 ; le script tourne en
   mode banc (NOD_BANC=1). Le script ne tourne qu'en root : ailleurs, le banc est dit sauté.
   Entrées du banc pour essais/bancs.mjs : from '../../nod/' (routines.sh, routines.conf). */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

let n = 0, ko = 0;
const ok = (t, c, d) => { n++; if (c) console.log('OK    ' + t); else { ko++; console.log('ÉCHEC ' + t + (d !== undefined ? ' :: ' + d : '')); } };
const J_ = (x) => JSON.stringify(x);
const KIT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'nod', 'routines.sh');

if (!(process.getuid && process.getuid() === 0)) { console.log('SAUTÉ (routines.sh ne tourne qu’en root)'); process.exit(0); }
const D = fs.mkdtempSync(path.join(os.tmpdir(), 'nod-routines-')), SH = path.join(D, 'sh');
fs.mkdirSync(SH);
let seq = 0, sc = [
  {id: 'a1', title: 'JARVIS : Prix suivis', cron: '0 9 * * 0', enabled: false, revision: 3},
  {id: 'a2', title: 'JARVIS : Jeux, les prix ailleurs', cron: '5 19 * * *', enabled: true, revision: 2},
  {id: 'a3', title: 'Autre chose', cron: '0 8 * * *', enabled: true, revision: 1}
];
const appels = [];
const srv = http.createServer((q, r) => { let b = ''; q.on('data', (c) => { b += c; }); q.on('end', () => {
  const u = new URL(q.url, 'http://x'); appels.push(q.method + ' ' + u.pathname);
  if (q.headers.authorization !== 'Bearer jeton-banc') { r.writeHead(401); return r.end('{}'); }
  if (u.pathname === '/api/schedules' && q.method === 'GET') { r.writeHead(200); return r.end(J_(sc)); }
  if (u.pathname === '/api/schedules' && q.method === 'POST') { const j = JSON.parse(b); const x = {id: 'n' + (++seq), title: j.title, cron: j.cron, enabled: true, revision: 1, prompt: j.prompt}; sc.push(x); r.writeHead(200); return r.end(J_(x)); }
  const m = /^\/api\/schedules\/([^/]+)$/.exec(u.pathname), x = m && sc.find((y) => y.id === m[1]);
  if (m && q.method === 'DELETE') { sc = sc.filter((y) => y.id !== m[1]); r.writeHead(200); return r.end('{}'); }
  if (x && q.method === 'PATCH') { const j = JSON.parse(b); if (j.expectedRevision !== x.revision) { r.writeHead(409); return r.end('{}'); } Object.assign(x, j); delete x.expectedRevision; x.revision++; r.writeHead(200); return r.end(J_(x)); }
  r.writeHead(404); r.end('{}'); }); });
await new Promise((z) => srv.listen(0, '127.0.0.1', z));
fs.writeFileSync(path.join(SH, '.env'), 'PORT=' + srv.address().port + '\nNOD_AUTH_TOKEN=jeton-banc\n');
const HOR = path.join(D, 'nod-horaires.json');
fs.writeFileSync(HOR, J_({'jeux-ailleurs': '5 19 * * *', 'digest-ia': '* * * * * ; rm -rf /tmp/x', 'sorties-du-week-end': '45 7 * * 1-5', pirate: '1 1 * * *'}));
let sortie = '', code = 0;
try { sortie = await new Promise((z, k) => { import('node:child_process').then(({execFile}) => execFile('bash', [KIT], {env: {...process.env, NOD_BANC: '1', NOD_BANC_SH: SH, NOD_HORAIRES: HOR}, timeout: 60000}, (e, o, er) => (e ? k(Object.assign(e, {o: o + er})) : z(o + er)))); }); }
catch (e) { code = e.code || 1; sortie = e.o || String(e); }
const de = (t) => sc.find((y) => y.title === t) || {};
const conf = fs.readFileSync(path.join(path.dirname(KIT), 'routines.conf'), 'utf8');
const cronConf = (nom) => { const l = conf.split('\n').find((x) => x.trim().startsWith(nom + ' ') || x.trim().startsWith(nom + '|')); return l ? l.split('|')[1].trim() : ''; };
ok('routines.sh passe et repose les 4 routines, sans toucher à celle qui n’est pas « JARVIS : »', code === 0 && sc.filter((y) => /^JARVIS : /.test(y.title)).length === 4 && sc.some((y) => y.id === 'a3'), J_([code, sortie, sc.map((y) => y.title)]));
ok('l’horaire choisi dans JARVIS est gardé (Jeux à 19 h 05, Sorties du lundi au vendredi à 7 h 45)',
  de('JARVIS : Jeux, les prix ailleurs').cron === '5 19 * * *' && de('JARVIS : Sorties du week-end').cron === '45 7 * * 1-5', J_(sc));
ok('un horaire piégé dans nod-horaires.json est ignoré : celui de routines.conf', de('JARVIS : Veille IA (tous les 3 jours)').cron === cronConf('digest-ia') && !/rm -rf/.test(J_(sc)), J_([de('JARVIS : Veille IA (tous les 3 jours)'), cronConf('digest-ia')]));
ok('une routine en pause le reste (Prix suivis), les autres sont actives', de('JARVIS : Prix suivis').enabled === false && de('JARVIS : Jeux, les prix ailleurs').enabled === true && /en pause/.test(sortie), J_([sc, sortie]));
srv.close(); fs.rmSync(D, {recursive: true, force: true});
console.log(ko ? ko + ' échec(s) sur ' + n : 'Tout passe (' + n + ' vérifications).');
process.exit(ko ? 1 : 0);
