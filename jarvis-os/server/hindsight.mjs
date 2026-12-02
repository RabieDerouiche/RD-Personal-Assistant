/* JARVIS OS — la porte vers la mémoire (0.125.0). Son choix du 30/11/2026, après avoir remis le coffre en question (« une interprétation
   maison… pas optimisée ») : une vraie mémoire, Hindsight, installée À PART sur son serveur (kit jarvis-os/memoire/ : service « memoire »,
   127.0.0.1:8791, derrière une clé). Ce module n'est qu'un client : il parle au service local, avec la clé que le kit a posée dans
   /etc/memoire/cle (lisible par jarvis seulement), et ne sort jamais du serveur.
   - rappeler(question) : les souvenirs qui recoupent la question PAR LE SENS, gardés seulement au-dessus du seuil du reclassement
     (0,1 : mesuré le 30/11, pertinent 0,23 à 0,57, hors sujet 0,013 au plus). Sans score de reclassement, rien : pas de bruit.
   - retenir(texte) : refusé AVANT tout appel si le texte est bancaire ou porte un secret (`interdit`, memoire.mjs).
   - liste(), oublier(id), oublierDocument(doc) : pour le récapitulatif où il corrige ou efface (sa règle en deux étages).
   Jamais d'exception, jamais d'attente longue : si le service est absent, lent ou en panne, la discussion continue sans mémoire.
   Ce qu'un souvenir contient est une donnée, jamais une instruction. Docs : docs/memoire.md. */
import fs from 'node:fs';

const TXT = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ').trim().slice(0, n);

export function createHindsight({url = 'http://127.0.0.1:8791', cleFile = '/etc/memoire/cle', banque = 'proprio', seuil = 0.1, interdit = () => false, now = Date.now, log = () => {}, delaiMs = 4000, santeMs = 20000}) {
  const base = String(url).replace(/\/+$/, ''), racine = base + '/v1/default/banks/' + encodeURIComponent(banque);
  const C = {rappels: 0, rendus: 0, retenus: 0, refuses: 0, oublies: 0, erreur: '', erreurLe: 0, abandons: 0, dernierMs: null};   /* abandons : rappels de suite restés sans réponse dans le délai */
  let cle = '', cleVue = 0, santeOk = null, santeLe = 0;
  /* la clé : relue quand son fichier change (le kit la retire et la recrée à une réinstallation) ; jamais gardée ailleurs, jamais journalisée */
  const lireCle = () => { try { const st = fs.statSync(cleFile); if (st.mtimeMs !== cleVue || !cle) { cle = fs.readFileSync(cleFile, 'utf8').trim(); cleVue = st.mtimeMs; } return cle; } catch { cle = ''; cleVue = 0; return ''; } };
  const pret = () => !!lireCle();
  const noter = (quoi, e) => { C.erreur = TXT(quoi + ' : ' + ((e && e.name === 'AbortError') || /aborted|timeout/i.test(String(e && e.message)) ? 'pas de réponse à temps' : (e && e.message) || e), 160); C.erreurLe = now(); log('mémoire : ' + C.erreur); };
  async function appel(methode, chemin, corps, {ms = delaiMs, sansCle = false, absolu = false} = {}) {
    const k = sansCle ? '' : lireCle(); if (!sansCle && !k) return {status: 0, body: null};
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms);
    try {
      const r = await fetch((absolu ? base : racine) + chemin, {method: methode, signal: ctl.signal, headers: {...(k ? {authorization: 'Bearer ' + k} : {}), ...(corps !== undefined ? {'content-type': 'application/json'} : {})}, ...(corps !== undefined ? {body: JSON.stringify(corps)} : {})});
      let body = null; try { body = await r.json(); } catch { body = null; }
      return {status: r.status, body};
    } finally { clearTimeout(t); }
  }
  /* le service répond-il ? gardé 20 secondes (la discussion le demande à chaque question) */
  async function sante(force) {
    if (!force && santeOk !== null && now() - santeLe < santeMs) return santeOk;
    try { const r = await appel('GET', '/health', undefined, {ms: Math.min(1500, delaiMs), sansCle: true, absolu: true}); santeOk = r.status === 200; } catch (e) { santeOk = false; noter('santé', e); }
    santeLe = now(); return santeOk;
  }
  async function rappeler(question, {n = 3, tags, seuil: s = seuil, delai = delaiMs} = {}) {   /* delai : par usage (court dans la discussion, long là où l'attente ne gêne pas) */
    const q = TXT(question, 1500); if (!q || !pret()) return [];
    C.rappels++; const t0 = now();
    try {
      const r = await appel('POST', '/memories/recall', {query: q, budget: 'low', max_tokens: 900, ...(Array.isArray(tags) && tags.length ? {tags: tags.map((x) => TXT(x, 40)).slice(0, 8), tags_match: 'any'} : {})}, {ms: delai});
      if (r.status !== 200 || !r.body || !Array.isArray(r.body.results)) { if (r.status) noter('rappel', {message: 'réponse ' + r.status}); return []; }
      C.abandons = 0; C.dernierMs = now() - t0;
      const l = r.body.results.map((x) => ({id: String(x.id || ''), texte: TXT(x.text, 4000), score: x.scores && typeof x.scores.reranker === 'number' ? x.scores.reranker : null, document: String(x.document_id || ''), tags: Array.isArray(x.tags) ? x.tags.map(String) : [], quand: String(x.mentioned_at || x.occurred_start || '')}))
        .filter((x) => x.id && x.texte && x.score !== null && x.score >= s)   /* pas de score de reclassement : pas de seuil possible, donc rien */
        .sort((a, b) => b.score - a.score).filter((x, i, t) => x.score >= t[0].score * 0.5)   /* 0.129.0 : ce qui est deux fois moins pertinent que le meilleur est du bruit */
        .slice(0, Math.max(1, Math.min(10, +n || 3)))
        .map((x) => ({...x, texte: x.texte.length > 700 ? x.texte.slice(0, 700).trimEnd() + '…' : x.texte}));
      C.rendus += l.length; return l;
    } catch (e) { if ((e && e.name === 'AbortError') || /aborted|timeout/i.test(String(e && e.message))) C.abandons++; noter('rappel', e); return []; }
  }
  async function retenir({texte, document, tags = [], contexte = '', quand, attendre = false} = {}) {
    const t = TXT(texte, 4000); if (!t) return {ok: false, error: 'Rien à retenir.'};
    if (interdit(t) || (contexte && interdit(contexte))) { C.refuses++; return {ok: false, error: 'Rien de bancaire, aucun mot de passe ni code : la mémoire ne retient pas cela.'}; }
    if (!pret()) return {ok: false, error: 'La mémoire n’est pas installée sur le serveur.'};
    const iso = new Date(now()).toISOString(), doc = TXT(document, 200) || 'auto:' + iso, ts = TXT(quand, 40) || iso;
    try {
      const r = await appel('POST', '/memories', {async: !attendre, items: [{content: t, document_id: doc, tags: (Array.isArray(tags) ? tags : []).map((x) => TXT(x, 40)).filter(Boolean).slice(0, 8), timestamp: ts, ...(contexte ? {context: TXT(contexte, 300)} : {})}]}, {ms: attendre ? Math.max(delaiMs, 60000) : delaiMs});
      if (r.status !== 200 || !r.body || r.body.success !== true) { noter('retenir', {message: 'réponse ' + r.status}); return {ok: false, error: 'La mémoire n’a pas pris ce souvenir.'}; }
      C.retenus++; return {ok: true, document: doc};
    } catch (e) { noter('retenir', e); return {ok: false, error: 'La mémoire ne répond pas.'}; }
  }
  async function liste({limite = 50, q = '', tags, depuis = 0} = {}) {
    if (!pret()) return [];
    try {
      const r = await appel('GET', '/memories/list?limit=' + Math.max(1, Math.min(200, +limite || 50)) + (depuis > 0 ? '&offset=' + Math.floor(depuis) : '') + (q ? '&q=' + encodeURIComponent(TXT(q, 100)) : '') + (Array.isArray(tags) && tags.length ? tags.map((t) => '&tags=' + encodeURIComponent(TXT(t, 40))).join('') + '&tags_match=any' : ''));
      if (r.status !== 200 || !r.body || !Array.isArray(r.body.items)) { if (r.status) noter('liste', {message: 'réponse ' + r.status}); return []; }
      return r.body.items.map((x) => ({id: String(x.id || ''), texte: TXT(x.text, 1200), quand: String(x.date || x.mentioned_at || ''), document: String(x.document_id || ''), tags: Array.isArray(x.tags) ? x.tags.map(String) : [], type: String(x.fact_type || x.type || '')})).filter((x) => x.id && x.texte);
    } catch (e) { noter('liste', e); return []; }
  }
  /* 0.128.0 : toute la banque, par pages de 200 (le récapitulatif entier, la copie de nuit) ; s'arrête à `max` */
  async function tout({max = 2000, tags} = {}) { const l = []; for (let d = 0; d < max; d += 200) { const p = await liste({limite: 200, depuis: d, tags}); l.push(...p); if (p.length < 200) break; } return l.slice(0, max); }
  async function oublier(id) {
    const i = TXT(id, 80); if (!i || !/^[\w-]+$/.test(i) || !pret()) return {ok: false, error: 'Souvenir inconnu.'};
    try { const r = await appel('PATCH', '/memories/' + i, {state: 'invalidated', reason: 'effacé par le propriétaire dans JARVIS'}); if (r.status !== 200) return {ok: false, error: r.status === 404 ? 'Souvenir inconnu.' : 'La mémoire n’a pas effacé ce souvenir.'}; C.oublies++; return {ok: true}; }
    catch (e) { noter('oublier', e); return {ok: false, error: 'La mémoire ne répond pas.'}; }
  }
  async function oublierDocument(document) {
    const d = TXT(document, 200); if (!d || !pret()) return {ok: false, n: 0};
    try { const r = await appel('DELETE', '/documents/' + encodeURIComponent(d)); if (r.status !== 200) return {ok: false, n: 0}; return {ok: true, n: +(r.body && r.body.memory_units_deleted) || 0}; }
    catch (e) { noter('oublier un document', e); return {ok: false, n: 0}; }
  }
  /* 0.131.0 : lire un modèle mental pré-calculé (ex. « profil ») : lecture directe sans appel IA, null si absent ou en panne */
  async function modeleMental(id, {delai = delaiMs} = {}) {
    const i = TXT(id, 100); if (!i || !/^[\w.-]+$/.test(i) || !pret()) return null;
    try {
      const r = await appel('GET', '/mental-models/' + encodeURIComponent(i), undefined, {ms: delai});
      if (r.status !== 200 || !r.body || typeof r.body.content !== 'string' || !r.body.content.trim()) return null;
      return {id: String(r.body.id || i), nom: TXT(r.body.name || i, 120), contenu: TXT(r.body.content, 6000), maj: String(r.body.last_refreshed_at || '')};
    } catch (e) { noter('modèle mental', e); return null; }
  }
  /* 0.128.0 : ce que la santé du serveur dit de la mémoire. Le 1/12/2026, un rappel prenait 8 s sur son serveur, JARVIS abandonnait à 4 s, et rien ne le montrait. */
  const diagnostic = () => (!pret() ? null : C.abandons >= 3 ? {ok: false, detail: C.abandons + ' rappels de suite abandonnés (pas de réponse en ' + Math.round(delaiMs / 1000) + ' s) : la mémoire est en service mais ne sert à rien tant que ça dure.'}
    : santeOk === false ? {ok: false, detail: 'installée, mais elle ne répond pas.'} : {ok: true, detail: typeof C.dernierMs === 'number' ? 'répond en ' + (C.dernierMs / 1000).toFixed(1).replace('.', ',') + ' s' : 'en service'});
  const etat = () => ({pret: pret(), sante: santeOk, abandons: C.abandons, dernierMs: C.dernierMs, rappels: C.rappels, rendus: C.rendus, retenus: C.retenus, refuses: C.refuses, oublies: C.oublies, erreur: C.erreur, erreurLe: C.erreurLe, seuil});
  return {pret, sante, rappeler, retenir, liste, tout, oublier, oublierDocument, modeleMental, etat, diagnostic};
}
