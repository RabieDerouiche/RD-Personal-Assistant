/* Banc de la recherche web privée (0.149.0, SearXNG sur le serveur, kit jarvis-os/searxng) : node jarvis-os/server/tests/recherche.test.mjs
   Un faux SearXNG (vrai serveur HTTP local), aucun réseau. L'outil MCP web_rechercher (veilleur seulement) est contrôlé dans server.test.mjs. */
import http from 'node:http';
const {createRecherche} = await import('../recherche.mjs');
const results = []; let fails = 0;
const ok = (name, cond, info) => { results.push((cond ? 'OK   ' : 'ÉCHEC') + ' ' + name + (info && !cond ? ' :: ' + info : '')); if (!cond) fails++; };
const vus = []; let reponse = null;
const SRV = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x'); vus.push({path: u.pathname, q: Object.fromEntries(u.searchParams), host: req.headers.host});
  const r = typeof reponse === 'function' ? reponse(u) : reponse;
  if (r === 'lent') return;   /* ne répond jamais */
  res.writeHead(r && r.status || 200, {'content-type': 'application/json'}); res.end(typeof r.body === 'string' ? r.body : JSON.stringify(r.body));
});
await new Promise((r) => SRV.listen(0, '127.0.0.1', r));
const URL0 = 'http://127.0.0.1:' + SRV.address().port;
const res = (n) => ({url: 'https://exemple.test/page' + n, title: 'Titre ' + n, content: 'Extrait inventé ' + n, engines: ['duckduckgo', 'brave']});
try {
  let t = 0; const R = createRecherche({url: URL0, delai: 800, parHeure: 4, now: () => t});
  reponse = {body: {results: [res(1), res(2), {...res(1)}, res(3)]}};
  const a = await R.chercher({q: 'Astro Bot prix PS5'});
  ok('une recherche : la requête part en JSON, en français, recherche sûre, à SearXNG en local ; doublons retirés', a.ok && a.resultats.length === 3 && vus[0].path === '/search' && vus[0].q.format === 'json' && vus[0].q.q === 'Astro Bot prix PS5' && vus[0].q.language === 'fr' && vus[0].q.safesearch === '1'
    && a.resultats[0].url === 'https://exemple.test/page1' && a.resultats[0].titre === 'Titre 1' && a.resultats[0].moteurs === 'duckduckgo, brave', JSON.stringify(a));
  reponse = {body: {results: [{url: 'javascript:alert(1)', title: 'x'}, {url: 'file:///etc/passwd', title: 'x'}, {url: 'https://moi:secret@exemple.test/', title: 'x'}, {url: 'https://exemple.test/a', title: 'T\u0007itre‮ piégé'.padEnd(400, '!'), content: 'c'.repeat(3000)}, {url: 'https://exemple.test/' + 'x'.repeat(3000), title: 'long'}]}};
  const b = await R.chercher({q: 'essai', n: 3});
  ok('les résultats sont nettoyés : adresses http(s) seulement, sans identifiants, 2000 caractères au plus ; titres et extraits coupés, sans caractères de contrôle ni d’inversion', b.ok && b.resultats.length === 1 && b.resultats[0].url === 'https://exemple.test/a' && b.resultats[0].titre.length <= 200 && !/[\u0000-\u001f‪-‮]/.test(b.resultats[0].titre) && b.resultats[0].extrait.length <= 500, JSON.stringify(b));
  const vides = [await R.chercher({q: ''}), await R.chercher({q: 'a'.repeat(301)}), await R.chercher({q: 'deux\nlignes'}), await R.chercher({q: 'ok', langue: 'xx'})];
  ok('une requête vide, trop longue, sur plusieurs lignes, ou une langue inconnue : refus, rien n’est envoyé', vides.every((x) => !x.ok) && vus.length === 2, JSON.stringify(vides));
  const c = await R.chercher({q: 'récent', temps: 'week'}), d = await R.chercher({q: 'nn', n: 99});
  ok('la période (jour, semaine, mois, année) est transmise ; n est borné à 20', c.ok && vus[2].q.time_range === 'week' && d.ok, JSON.stringify([c, d, vus.length]));
  const e = await R.chercher({q: 'un de trop'});
  ok('4 recherches par heure au banc (60 au serveur) : la suivante est refusée, rien n’est envoyé ; une heure après, elle repasse', !e.ok && /limite/.test(e.raison) && vus.length === 4, JSON.stringify(e));
  t += 3600001; reponse = 'lent'; const t0 = Date.now(), f = await R.chercher({q: 'lent'});
  ok('SearXNG ne répond pas : refus au bout du délai', !f.ok && /temps/.test(f.raison) && Date.now() - t0 < 2500, JSON.stringify(f));
  reponse = {status: 500, body: 'erreur'}; const g = await R.chercher({q: 'panne'});
  reponse = {body: 'pas du json'}; const h = await R.chercher({q: 'illisible'});
  ok('une erreur de SearXNG ou une réponse illisible : refus propre', !g.ok && !h.ok, JSON.stringify([g, h]));
  const libre = http.createServer(); await new Promise((r) => libre.listen(0, '127.0.0.1', r)); const port = libre.address().port; await new Promise((r) => libre.close(r));
  const absent = createRecherche({url: 'http://127.0.0.1:' + port}), i = await absent.chercher({q: 'rien'});
  ok('SearXNG pas installé (connexion refusée) : le refus le dit', !i.ok && /pas installée/.test(i.raison), JSON.stringify(i));
  reponse = {body: {results: []}}; const j = await R.chercher({q: 'introuvable'});
  ok('aucun résultat : ok, liste vide', j.ok && j.resultats.length === 0, JSON.stringify(j));
} catch (e) { ok('exception', false, (e && e.stack) || String(e)); }
SRV.closeAllConnections(); SRV.close();
console.log(results.join('\n'));
console.log((fails ? 'ÉCHECS : ' + fails : 'Tout est bon') + ' (' + results.length + ' vérifications)');
process.exit(fails ? 1 : 0);
