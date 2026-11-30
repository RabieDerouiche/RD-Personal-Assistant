/* Banc de la porte vers la mémoire (hindsight.mjs, 0.125.0) : node jarvis-os/server/tests/hindsight.test.mjs — un faux service Hindsight
   sur 127.0.0.1 (mêmes routes, mêmes champs, même clé exigée que le vrai, relevés sur un vrai service d'essai le 30/11/2026), données
   inventées, aucun réseau extérieur. Le module seul ; les routes et les outils du connecteur sont dans server.test.mjs. */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import http from 'node:http';
const out = []; let fails = 0;
const ok = (nom, cond, info) => { out.push((cond ? 'OK    ' : 'ÉCHEC ') + nom + (info && !cond ? ' :: ' + info : '')); if (!cond) fails++; };
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'hindsight-'));
/* ---------- le faux service ---------- */
const CLE = 'a'.repeat(64); const F = {mem: [], appels: [], lent: 0, panne: false, sansReclassement: false};
const mots = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^a-z0-9]+/).filter((w) => w.length > 3);
const srv = http.createServer((req, res) => { let b = ''; req.on('data', (d) => { b += d; }); req.on('end', async () => {
  const u = new URL(req.url, 'http://x'), p = decodeURIComponent(u.pathname), J = (c, o) => { res.writeHead(c, {'content-type': 'application/json'}); res.end(JSON.stringify(o)); };
  F.appels.push({m: req.method, p, corps: b, cle: req.headers.authorization || ''});
  if (F.lent) await new Promise((r) => setTimeout(r, F.lent));
  if (F.panne) return J(500, {detail: 'panne'});
  if (p === '/health') return J(200, {status: 'healthy'});
  if (req.headers.authorization !== 'Bearer ' + CLE) return J(401, {detail: 'clé'});
  const m = /^\/v1\/default\/banks\/([^/]+)\/(.*)$/.exec(p); if (!m) return J(404, {});
  const [, banque, reste] = m, corps = b ? JSON.parse(b) : {};
  if (reste === 'memories' && req.method === 'POST') { for (const it of corps.items) F.mem.push({id: 'm' + (F.mem.length + 1), text: it.content, document_id: it.document_id, tags: it.tags || [], context: it.context || '', date: it.timestamp || '2026-11-30T20:00:00+00:00', state: 'valid', banque, fact_type: 'world'}); return J(200, {success: true, items_count: corps.items.length, async: !!corps.async, operation_id: corps.async ? 'op1' : null}); }
  if (reste === 'memories/recall' && req.method === 'POST') { const q = new Set(mots(corps.query));
    const r = F.mem.filter((x) => x.banque === banque && x.state === 'valid' && (!corps.tags || x.tags.some((t) => corps.tags.includes(t)))).map((x) => { const n = mots(x.text).filter((w) => q.has(w)).length; return {id: x.id, text: x.text, type: 'world', document_id: x.document_id, tags: x.tags, mentioned_at: x.date, scores: {final: 1, semantic: 0.82, keyword: 0.1, reranker: F.sansReclassement ? null : n >= 2 ? 0.5 : n === 1 ? 0.2 : 0.004}}; }).sort((a, c) => (c.scores.reranker || 0) - (a.scores.reranker || 0));
    return J(200, {results: r}); }
  if (reste === 'memories/list' && req.method === 'GET') { const l = F.mem.filter((x) => x.banque === banque && x.state === 'valid'); return J(200, {items: l.slice(0, +u.searchParams.get('limit') || 50), total: l.length, limit: 50, offset: 0}); }
  { const mm = /^memories\/([^/]+)$/.exec(reste); if (mm && req.method === 'PATCH') { const x = F.mem.find((y) => y.id === mm[1]); if (!x) return J(404, {}); x.state = corps.state; return J(200, x); } }
  { const md = /^documents\/(.+)$/.exec(reste); if (md && req.method === 'DELETE') { const n = F.mem.filter((x) => x.document_id === md[1]).length; F.mem = F.mem.filter((x) => x.document_id !== md[1]); return J(200, {success: true, document_id: md[1], memory_units_deleted: n}); } }
  return J(404, {});
}); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const URLF = 'http://127.0.0.1:' + srv.address().port, cleFile = path.join(DIR, 'cle'); fs.writeFileSync(cleFile, CLE + '\n', {mode: 0o640});
let M = null; try { M = await import('../hindsight.mjs'); } catch (e) { ok('le module hindsight.mjs se charge', false, String(e && e.message)); }
if (M) try {
  const {createHindsight} = M;
  const interdit = (t) => /iban|mot de passe|\bFR\d{2}\s?\d{4}/i.test(t);
  const H = createHindsight({url: URLF, cleFile, banque: 'essai', seuil: 0.1, interdit, delaiMs: 600});
  ok('prête quand le fichier de la clé se lit ; pas prête sinon (service pas installé), et alors rien n’est appelé', H.pret() === true && createHindsight({url: URLF, cleFile: path.join(DIR, 'absent'), banque: 'essai'}).pret() === false && (await createHindsight({url: URLF, cleFile: path.join(DIR, 'absent'), banque: 'essai'}).rappeler('refonte')).length === 0 && F.appels.length === 0, JSON.stringify(F.appels.length));
  /* ---------- retenir ---------- */
  const r1 = await H.retenir({texte: 'Il garde l’interface actuelle : pas de refonte complète.', document: 'coffre:Décisions/Pas de refonte complète.md', tags: ['coffre'], contexte: 'note du coffre', attendre: true});
  const r2 = await H.retenir({texte: 'Il veut des vols directs, sans escale, pour voyager à trois.', tags: ['discussion'], quand: '2026-11-30T21:00:00+01:00'});
  const a1 = F.appels.filter((x) => x.p.endsWith('/memories') && x.m === 'POST').map((x) => JSON.parse(x.corps));
  ok('retenir : le texte part avec la clé, dans la banque, avec son document, ses étiquettes, son contexte ; « attendre » = écriture immédiate, sinon en tâche de fond ; un document par défaut est daté',
    r1.ok === true && r2.ok === true && a1.length === 2 && a1[0].async === false && a1[0].items[0].document_id === 'coffre:Décisions/Pas de refonte complète.md' && a1[0].items[0].tags.join() === 'coffre' && a1[0].items[0].context === 'note du coffre' && a1[1].async === true && /^auto:\d{4}-\d\d-\d\dT/.test(a1[1].items[0].document_id) && a1[1].items[0].timestamp === '2026-11-30T21:00:00+01:00' && F.appels.every((x) => x.p === '/health' || x.cle === 'Bearer ' + CLE) && F.appels.some((x) => /^\/v1\/default\/banks\/essai\//.test(x.p)), JSON.stringify(a1));
  const n0 = F.appels.length, r3 = await H.retenir({texte: 'Mon IBAN est FR76 0000 0000 0000'}), r4 = await H.retenir({texte: '   '}), r5 = await H.retenir({texte: 'x'.repeat(9000)});
  ok('retenir : un texte bancaire ou un mot de passe est refusé AVANT tout appel (et le refus est dit) ; un texte vide aussi ; un texte démesuré est coupé à 4 000 signes', r3.ok === false && /bancaire|mot de passe/i.test(r3.error) && r4.ok === false && F.appels.length === n0 + 1 && r5.ok === true && JSON.parse(F.appels[F.appels.length - 1].corps).items[0].content.length === 4000, JSON.stringify([r3, r4, F.appels.length - n0]));
  /* ---------- rappeler ---------- */
  const q1 = await H.rappeler('Pourquoi tu ne refais pas l’interface, une refonte complète ?'), q2 = await H.rappeler('Quelle heure est-il ?'), q3 = await H.rappeler('vols directs', {tags: ['coffre']});
  ok('rappeler : ce qui passe le seuil du reclassement (0,1) revient, le plus pertinent d’abord, avec son texte, son score, son document, ses étiquettes ; une question hors sujet ne ramène RIEN ; le filtre par étiquette est transmis',
    q1.length === 1 && q1[0].document === 'coffre:Décisions/Pas de refonte complète.md' && q1[0].score === 0.5 && /refonte/.test(q1[0].texte) && q1[0].tags.join() === 'coffre' && q2.length === 0 && q3.length === 0 && JSON.parse(F.appels.filter((x) => x.p.endsWith('/recall')).pop().corps).tags.join() === 'coffre', JSON.stringify([q1, q2, q3]));
  for (let k = 0; k < 6; k++) await H.retenir({texte: 'Souvenir numéro ' + k + ' sur les vacances et les voyages en famille.', tags: ['discussion'], attendre: true});
  const q4 = await H.rappeler('vacances voyages famille'), q5 = await H.rappeler('vacances voyages famille', {n: 5});
  ok('rappeler : trois souvenirs au plus par défaut (réglable), chacun coupé à 700 signes', q4.length === 3 && q5.length === 5 && q4.every((x) => x.texte.length <= 701), JSON.stringify([q4.length, q5.length]));
  F.sansReclassement = true; const q6 = await H.rappeler('refonte complète interface'); F.sansReclassement = false;
  ok('rappeler : si le service ne reclasse pas (pas de score fiable), rien n’est rendu plutôt que du bruit', q6.length === 0, JSON.stringify(q6));
  /* ---------- lister, oublier ---------- */
  const l1 = await H.liste({limite: 50}); const cible = l1.find((x) => /vols directs/.test(x.texte));
  const o1 = await H.oublier(cible.id), l2 = await H.liste({limite: 50}), q7 = await H.rappeler('vols directs sans escale'), o2 = await H.oublier('inconnu');
  ok('lister : chaque souvenir avec son identifiant, son texte, sa date, son document, ses étiquettes ; oublier : le souvenir ne revient plus ni dans la liste ni dans un rappel ; un identifiant inconnu est dit', l1.length === 9 && !!cible && !!cible.quand && cible.tags.join() === 'discussion' && o1.ok === true && l2.length === 8 && q7.length === 0 && o2.ok === false, JSON.stringify([l1.length, o1, l2.length, q7.length, o2]));
  const d1 = await H.oublierDocument('coffre:Décisions/Pas de refonte complète.md'), l3 = await H.liste({limite: 50});
  ok('oublier un document (une note du coffre retirée) : tous ses souvenirs partent ; son nom, avec deux-points, barre et accents, arrive intact', d1.ok === true && d1.n === 1 && l3.length === 7 && F.appels.some((x) => x.m === 'DELETE' && x.p.endsWith('/documents/coffre:Décisions/Pas de refonte complète.md')), JSON.stringify([d1, l3.length]));
  /* ---------- pannes : jamais d'exception, jamais d'attente longue ---------- */
  F.lent = 1500; const t0 = Date.now(), q8 = await H.rappeler('vacances voyages'), dt = Date.now() - t0; F.lent = 0;
  ok('service lent : le rappel rend la main au délai (0,6 s ici) avec une liste vide, sans exception', q8.length === 0 && dt < 1400, String(dt));
  F.panne = true; const q9 = await H.rappeler('vacances'), r9 = await H.retenir({texte: 'Une phrase à retenir pendant la panne.'}), l9 = await H.liste({}), s9 = await H.sante(true); F.panne = false;
  ok('service en panne : rappel vide, « retenir » dit l’échec, liste vide, santé fausse ; aucune exception', q9.length === 0 && r9.ok === false && l9.length === 0 && s9 === false, JSON.stringify([q9.length, r9, l9.length, s9]));
  const morte = createHindsight({url: 'http://127.0.0.1:9', cleFile, banque: 'essai', delaiMs: 400}); const qm = await morte.rappeler('vacances'), sm = await morte.sante(true);
  ok('service éteint (connexion refusée) : rappel vide, santé fausse, sans exception', qm.length === 0 && sm === false);
  ok('santé : vraie quand le service répond, et gardée 20 secondes (un seul appel pour deux lectures)', await (async () => { const n = F.appels.filter((x) => x.p === '/health').length; const a = await H.sante(true), b2 = await H.sante(); return a === true && b2 === true && F.appels.filter((x) => x.p === '/health').length === n + 1; })());
  fs.writeFileSync(cleFile, 'b'.repeat(64)); const q10 = await H.rappeler('vacances voyages'); fs.writeFileSync(cleFile, CLE);
  const q11 = await H.rappeler('vacances voyages');
  ok('la clé est relue quand son fichier change (réinstallation du service) : mauvaise clé = rappel vide, bonne clé = rappel rendu', q10.length === 0 && q11.length === 3, JSON.stringify([q10.length, q11.length]));
  const e = H.etat();
  ok('état : prête, compteurs de rappels, de souvenirs retenus et refusés, dernière erreur ; jamais la clé', e.pret === true && e.rappels > 5 && e.retenus >= 8 && e.refuses >= 1 && typeof e.erreur === 'string' && !JSON.stringify(e).includes(CLE), JSON.stringify(e));
  const src = fs.readFileSync(new URL('../hindsight.mjs', import.meta.url), 'utf8');
  ok('le module ne parle qu’à l’adresse qu’on lui donne (locale), n’exécute rien et n’importe ni le Radar ni la mémoire bancaire', !/child_process|spawn\(|exec\(|radar\.mjs|https:\/\//.test(src));
} catch (e) { ok('exception', false, (e && e.stack) || String(e)); }
srv.close(); fs.rmSync(DIR, {recursive: true, force: true});
fs.writeSync(1, out.join('\n') + '\n' + (fails ? fails + ' échec(s)' : 'Tout passe (' + out.length + ' vérifications).') + '\n');
process.exit(fails ? 1 : 0);
