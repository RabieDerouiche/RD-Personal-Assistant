/* Faux service Hindsight pour les bancs : mêmes routes, mêmes champs, même clé exigée que le vrai (relevés sur un vrai service d'essai le
   30/11/2026). Le « reclassement » y est un compte de mots communs : 2 mots ou plus = 0,5 ; un mot = 0,2 ; aucun = 0,004. */
import http from 'node:http';
export async function fauxHindsight(CLE) {
  const F = {mem: [], modeles: {}, appels: [], lent: 0, panne: false, sansReclassement: false};
  const mots = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/).filter((w) => w.length > 3);
  const srv = http.createServer((req, res) => { let b = ''; req.on('data', (d) => { b += d; }); req.on('end', async () => {
  const u = new URL(req.url, 'http://x'), p = decodeURIComponent(u.pathname), J = (c, o) => { res.writeHead(c, {'content-type': 'application/json'}); res.end(JSON.stringify(o)); };
  F.appels.push({m: req.method, p, corps: b, cle: req.headers.authorization || ''});
  if (F.lent) await new Promise((r) => setTimeout(r, F.lent));
  if (F.panne) return J(500, {detail: 'panne'});
  if (p === '/health') return J(200, {status: 'healthy'});
  if (req.headers.authorization !== 'Bearer ' + CLE) return J(401, {detail: 'clé'});
  const m = /^\/v1\/default\/banks\/([^/]+)\/(.*)$/.exec(p); if (!m) return J(404, {});
  const [, banque, reste] = m, corps = b ? JSON.parse(b) : {};
  if (reste === 'memories' && req.method === 'POST') { for (const it of corps.items) { if (it.document_id) F.mem = F.mem.filter((x) => !(x.banque === banque && x.document_id === it.document_id));   /* comme le vrai : reverser un document le remplace */
    F.nId = (F.nId || F.mem.length) + 1; F.mem.push({id: 'm' + F.nId, text: it.content, document_id: it.document_id, tags: it.tags || [], context: it.context || '', date: it.timestamp || '2026-11-30T20:00:00+00:00', timestamp: it.timestamp || '', state: 'valid', banque, fact_type: 'world'}); } return J(200, {success: true, items_count: corps.items.length, async: !!corps.async, operation_id: corps.async ? 'op1' : null}); }
  if (reste === 'memories/recall' && req.method === 'POST') { const q = new Set(mots(corps.query));
    const r = F.mem.filter((x) => x.banque === banque && x.state === 'valid' && (!corps.tags || x.tags.some((t) => corps.tags.includes(t)))).map((x) => { const n = mots(x.text).filter((w) => q.has(w)).length; return {id: x.id, text: x.text, type: 'world', document_id: x.document_id, tags: x.tags, mentioned_at: x.date, scores: {final: 1, semantic: 0.82, keyword: 0.1, reranker: F.sansReclassement ? null : n >= 2 ? 0.5 : n === 1 ? 0.2 : 0.004}}; }).sort((a, c) => (c.scores.reranker || 0) - (a.scores.reranker || 0));
    return J(200, {results: r}); }
  if (reste === 'memories/list' && req.method === 'GET') { const tg = u.searchParams.getAll('tags'), l = F.mem.filter((x) => x.banque === banque && x.state === 'valid' && (!tg.length || x.tags.some((t) => tg.includes(t)))), o = +u.searchParams.get('offset') || 0, n = +u.searchParams.get('limit') || 50; return J(200, {items: l.slice(o, o + n), total: l.length, limit: n, offset: o}); }
  { const mm = /^memories\/([^/]+)$/.exec(reste); if (mm && req.method === 'PATCH') { const x = F.mem.find((y) => y.id === mm[1]); if (!x) return J(404, {}); x.state = corps.state; return J(200, x); } }
  { const md = /^documents\/(.+)$/.exec(reste); if (md && req.method === 'DELETE') { const n = F.mem.filter((x) => x.document_id === md[1]).length; F.mem = F.mem.filter((x) => x.document_id !== md[1]); return J(200, {success: true, document_id: md[1], memory_units_deleted: n}); } }
  { const ml = /^mental-models\/([^/]+)$/.exec(reste); if (ml && req.method === 'GET') { const x = F.modeles[banque + ':' + ml[1]] || F.modeles[ml[1]]; if (!x) return J(404, {detail: 'not found'}); return J(200, {id: ml[1], bank_id: banque, name: x.name || ml[1], content: x.content || '', last_refreshed_at: x.last_refreshed_at || '2026-12-02T09:00:00+00:00'}); } }
  return J(404, {});
}); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  return {url: 'http://127.0.0.1:' + srv.address().port, F, close: () => srv.close()};
}
