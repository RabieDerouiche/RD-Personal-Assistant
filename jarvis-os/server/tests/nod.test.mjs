/* Banc du client de Nod (0.141.0) : JARVIS réveille UNE routine de Nod (« Lancer maintenant » de la Veille IA) par l'API de Nod sur la
   machine ; il ne fait rien d'autre de l'API (lire la liste, lancer cette routine). Le jeton ne sort jamais dans une phrase. */
import {createNod} from '../nod.mjs';
let n = 0, ko = 0; const ok = (t, c, d) => { n++; if (c) console.log('OK    ' + t); else { ko++; console.log('ÉCHEC ' + t + (d !== undefined ? ' :: ' + d : '')); } };
const J_ = (x) => JSON.stringify(x);
const TITRE = 'JARVIS : Veille IA (tous les 3 jours)', ID = '11111111-1111-4111-8111-111111111111';
let liste = [{id: ID, title: TITRE, revision: 4, activeRun: null}, {id: '22222222-2222-4222-8222-222222222222', title: 'JARVIS : Prix suivis', revision: 1}], vus = [], runCode = 200;
const fetchFaux = async (url, o = {}) => { vus.push({url, method: o.method || 'GET', auth: (o.headers || {}).authorization, body: o.body ? JSON.parse(o.body) : null});
  const u = new URL(url);
  if (u.pathname === '/api/schedules' && (o.method || 'GET') === 'GET') return new Response(JSON.stringify(liste), {status: 200});
  if (u.pathname === '/api/schedules/' + ID + '/run' && o.method === 'POST') return new Response(JSON.stringify(runCode === 200 ? {turnId: 't'} : {message: 'This schedule already has a run in progress or waiting for your answer.'}), {status: runCode});
  return new Response('{}', {status: 404}); };
const N = createNod({url: 'http://127.0.0.1:4310', token: 'secret-nod-abc', fetch: fetchFaux});
const r1 = await N.lancer(TITRE);
ok('lancer : lit la liste, trouve la routine par son titre exact, la lance (requestId neuf, révision lue) ; jeton en Bearer',
  r1.ok && vus.length === 2 && vus[1].url === 'http://127.0.0.1:4310/api/schedules/' + ID + '/run' && vus[1].method === 'POST' && /^[0-9a-f-]{36}$/.test(vus[1].body.requestId) && vus[1].body.expectedRevision === 4 && vus.every((v) => v.auth === 'Bearer secret-nod-abc'), J_([r1, vus]));
vus = []; liste[0].activeRun = {turnId: 'x'};
const r2 = await N.lancer(TITRE);
ok('déjà en cours chez Nod (activeRun) : rien n’est lancé, 409', !r2.ok && r2.status === 409 && vus.length === 1, J_(r2));
liste[0].activeRun = null; vus = []; runCode = 409;
const r3 = await N.lancer(TITRE);
ok('Nod répond 409 au lancement : 409 et une phrase en français', !r3.ok && r3.status === 409 && /déjà/.test(r3.error), J_(r3));
runCode = 200; const r4 = await N.lancer('JARVIS : Absente');
ok('routine absente de Nod : la phrase dit de relancer routines.sh', !r4.ok && /routines\.sh/.test(r4.error), J_(r4));
const N2 = createNod({url: 'http://127.0.0.1:4310', token: 'secret-nod-abc', fetch: async () => { throw new Error('connect ECONNREFUSED secret-nod-abc'); }});
const r5 = await N2.lancer(TITRE);
ok('Nod injoignable : une phrase, sans le jeton', !r5.ok && /injoignable/.test(r5.error) && !/secret-nod/.test(J_(r5)), J_(r5));
const N3 = createNod({url: 'http://exemple.com:4310', token: 'x', fetch: fetchFaux}), N4 = createNod({url: '', token: 'x', fetch: fetchFaux}), N5 = createNod({url: 'http://127.0.0.1:4310', token: '', fetch: fetchFaux});
ok('seulement sur la machine (127.0.0.1 ou localhost) et avec un jeton : sinon, pas relié', !N3.relie && !N4.relie && !N5.relie && N.relie, J_([N3.relie, N4.relie, N5.relie]));
ok('pas relié : lancer répond sans appeler personne', (await N3.lancer(TITRE)).ok === false);
/* 0.144.0 (sa capture du 3/12/2026 : « Nod refuse la clé de JARVIS ») : un vrai serveur HTTP qui garde son nom d'hôte comme Nod
   (src/server/access.ts : 403 « This host is not permitted. » si Host n'est pas celui de NOD_PUBLIC_URL, localhost:<port> par défaut). */
{ const http = await import('node:http'); let hotes = [];
  const srv = http.createServer(async (q, r) => { hotes.push(q.headers.host); const port = srv.address().port;
    if (q.headers.host !== 'localhost:' + port) { r.writeHead(403, {'content-type': 'application/json'}); return r.end(JSON.stringify({error: 'This host is not permitted.'})); }
    if (q.headers.authorization !== 'Bearer secret-nod-abc') { r.writeHead(401); return r.end('{}'); }
    let b = ''; for await (const c of q) b += c;
    if (q.url === '/api/schedules') { r.writeHead(200, {'content-type': 'application/json'}); return r.end(JSON.stringify(liste)); }
    if (q.url === '/api/schedules/' + ID + '/run' && q.method === 'POST' && JSON.parse(b).expectedRevision === 4) { r.writeHead(200); return r.end('{"turnId":"t"}'); }
    r.writeHead(404); r.end('{}'); });
  await new Promise((z) => srv.listen(0, '127.0.0.1', z)); const P = srv.address().port;
  const r6 = await createNod({url: 'http://127.0.0.1:' + P, token: 'secret-nod-abc'}).lancer(TITRE);
  ok('vrai HTTP : JARVIS appelle 127.0.0.1 mais se présente comme localhost:<port>, le nom que Nod accepte, et la veille part', r6.ok && hotes.length === 2 && hotes.every((h) => h === 'localhost:' + P), J_([r6, hotes]));
  hotes = []; const r7 = await createNod({url: 'http://127.0.0.1:' + P, token: 'secret-nod-abc', hote: 'nod.exemple:' + P}).lancer(TITRE);
  ok('nom refusé par Nod (403 « host is not permitted ») : la phrase parle du nom d’adresse, pas de la clé', !r7.ok && /nom d’adresse/.test(r7.error) && !/clé/.test(r7.error) && hotes[0] === 'nod.exemple:' + P, J_([r7, hotes]));
  srv.close(); }
/* 0.145.0 : méthodes étendues du client Nod (sante, lister, historique, etatSchedule, taches) */
{ let appels = [], patchCorps = null, santeCode = 200;
  const liste2 = [{id: ID, title: TITRE, enabled: true, revision: 7, cron: '10 9 1,4,7,10,13,16,19,22,25,28 * *', timeZone: 'Europe/Paris', nextRun: '2026-12-07T08:10:00.000Z', lastRun: {id: 'r1', status: 'succeeded', createdAt: '2026-12-04T08:10:00.000Z', messagePreview: '5 points'}, activeRun: null}];
  const runs2 = {runs: [{id: 'r1', scheduleId: ID, status: 'succeeded', createdAt: '2026-12-04T08:10:00.000Z', error: null, messagePreview: '5 points', messageText: '5 points trouvés'}], nextCursor: null};
  const tasks2 = [{id: 't1', title: 'Comparer les offres', status: 'running', now: 'Lecture en cours', createdAt: '2026-12-04T09:00:00.000Z', updatedAt: '2026-12-04T09:05:00.000Z', closedAt: null}];
  const fetch2 = async (url, o = {}) => {
    const u = new URL(url); appels.push((o.method || 'GET') + ' ' + u.pathname + u.search);
    if (u.pathname === '/api/health') return new Response(JSON.stringify({ok: santeCode === 200}), {status: santeCode});
    if (u.pathname === '/api/schedules' && (o.method || 'GET') === 'GET') return new Response(JSON.stringify(liste2), {status: 200});
    if (u.pathname === '/api/schedules/' + ID && o.method === 'PATCH') { patchCorps = JSON.parse(o.body); liste2[0].enabled = patchCorps.enabled; liste2[0].revision++; return new Response(JSON.stringify(liste2[0]), {status: 200}); }
    if (u.pathname === '/api/schedule-runs' && (o.method || 'GET') === 'GET') return new Response(JSON.stringify(runs2), {status: 200});
    if (u.pathname === '/api/tasks' && (o.method || 'GET') === 'GET') return new Response(JSON.stringify(tasks2), {status: 200});
    return new Response('{}', {status: 404});
  };
  const NE = createNod({url: 'http://127.0.0.1:4310', token: 'secret-nod-ext', fetch: fetch2});
  const s1 = await NE.sante(), l1 = await NE.lister(), h1 = await NE.historique(ID, 15), t1 = await NE.taches(10), e1 = await NE.etatSchedule(TITRE, false);
  ok('0.145 client : sante, lister, historique (scheduleId + limit), taches, etatSchedule (PATCH enabled + expectedRevision)',
    s1.ok && l1.ok && l1.schedules.length === 1 && h1.ok && h1.runs.length === 1 && t1.ok && t1.taches.length === 1
    && e1.ok && e1.schedule.enabled === false && patchCorps && patchCorps.enabled === false && patchCorps.expectedRevision === 7
    && appels.includes('GET /api/schedule-runs?scheduleId=' + ID + '&limit=15') && appels.includes('PATCH /api/schedules/' + ID),
    J_([s1, l1.ok, h1.ok, t1.ok, e1, patchCorps, appels]));
  santeCode = 503; const s2 = await NE.sante();
  const NEoff = createNod({url: '', token: '', fetch: fetch2});
  const loff = await NEoff.lister(), toff = await NEoff.taches(), eoff = await NEoff.etatSchedule(TITRE, true);
  ok('0.145 client : erreur santé 503 + non relié répond 503 sans appel réseau ni fuite de jeton',
    !s2.ok && !loff.ok && loff.status === 503 && !toff.ok && toff.status === 503 && !eoff.ok && eoff.status === 503 && !/secret-nod/.test(J_([s2, loff, toff, eoff])),
    J_([s2, loff, toff, eoff]));
}
/* 0.155.0 : régler l'horaire d'une routine (PATCH {cron, timeZone, expectedRevision}) */
{ let corps = null, code = 200; const L = [{id: ID, title: TITRE, enabled: true, revision: 4, cron: '10 9 * * *', timeZone: 'Europe/Paris', nextRun: null}];
  const f3 = async (url, o = {}) => { const u = new URL(url);
    if (u.pathname === '/api/schedules' && (o.method || 'GET') === 'GET') return new Response(JSON.stringify(L), {status: 200});
    if (u.pathname === '/api/schedules/' + ID && o.method === 'PATCH') { corps = JSON.parse(o.body); if (code !== 200) return new Response('{}', {status: code}); return new Response(JSON.stringify({...L[0], cron: corps.cron, revision: 5, nextRun: '2026-12-04T18:05:00.000Z'}), {status: 200}); }
    return new Response('{}', {status: 404}); };
  const N3 = createNod({url: 'http://127.0.0.1:4310', token: 'secret-nod-r', fetch: f3});
  const a = await N3.regler(TITRE, '5 19 * * *'); code = 409; const b = await N3.regler(TITRE, '5 19 * * *'); const c = await N3.regler('JARVIS : inconnue', '5 19 * * *');
  const d = await N3.regler(TITRE, '5 19 * * * ; rm'), off = await createNod({url: '', token: '', fetch: f3}).regler(TITRE, '5 19 * * *');
  ok('0.155 client : regler envoie {cron, timeZone Europe/Paris, expectedRevision} ; 409 dit « modifiée » ; routine absente 404 ; cron piégé refusé sans appel ; non relié 503',
    a.ok && a.schedule.cron === '5 19 * * *' && corps.timeZone === 'Europe/Paris' && corps.expectedRevision === 4 && Object.keys(corps).sort().join() === 'cron,expectedRevision,timeZone'
    && !b.ok && b.status === 409 && /modifiée/.test(b.error) && !c.ok && c.status === 404 && !d.ok && d.status === 400 && !off.ok && off.status === 503 && !/secret-nod/.test(J_([a, b, c, d, off])), J_([a, b, c, d, off, corps]));
}
/* le kit : `relier.sh lancement` remet l'adresse et le jeton à JARVIS (fichier 600, dossier 700, drop-in systemd) ; `lancement-retirer` défait tout.
   Le script ne tourne qu'en root (comme sur le serveur) : ailleurs, ce contrôle est dit sauté. */
{ const {execFileSync} = await import('node:child_process'), fs = await import('node:fs'), os = await import('node:os'), path = await import('node:path'), {fileURLToPath} = await import('node:url');
  const KIT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'nod', 'relier.sh');
  if (process.getuid && process.getuid() === 0) {
    const D = fs.mkdtempSync(path.join(os.tmpdir(), 'nod-lance-')), SH = path.join(D, 'sh'), L = path.join(D, 'l'); fs.mkdirSync(SH); fs.writeFileSync(path.join(SH, '.env'), 'PORT=4310\nNOD_AUTH_TOKEN=jeton-du-banc-xyz\n');
    const env = {...process.env, NOD_BANC: '1', NOD_BANC_SH: SH, NOD_BANC_LANCEMENT: L}, lance = (m) => execFileSync('bash', [KIT, m], {env, stdio: ['ignore', 'pipe', 'pipe']}).toString();
    const out = lance('lancement'), E = path.join(L, 'nod-lancement.env'), DR = path.join(L, 'jarvis.service.d', 'nod.conf');
    const txt = fs.readFileSync(E, 'utf8'), dr = fs.readFileSync(DR, 'utf8');
    ok('kit : « relier.sh lancement » pose l’adresse locale et le jeton de Nod dans un fichier 600 (dossier 700), lu par systemd pour JARVIS ; le jeton n’est pas affiché',
      txt === 'JARVIS_NOD_URL=http://127.0.0.1:4310\nJARVIS_NOD_TOKEN=jeton-du-banc-xyz\n' && (fs.statSync(E).mode & 0o777) === 0o600 && (fs.statSync(L).mode & 0o777) === 0o700 && dr.includes('[Service]\nEnvironmentFile=' + E) && !out.includes('jeton-du-banc'), J_([txt, dr, out]));
    lance('lancement-retirer');
    ok('kit : « relier.sh lancement-retirer » retire le fichier et le réglage', !fs.existsSync(E) && !fs.existsSync(DR));
    fs.rmSync(D, {recursive: true, force: true});
  } else console.log('(kit relier.sh lancement : sauté, il faut root)'); }
console.log(ko ? ko + ' échec(s) sur ' + n : 'Tout passe (' + n + ' vérifications).');
process.exit(ko ? 1 : 0);
