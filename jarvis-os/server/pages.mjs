/* JARVIS OS — les pages surveillées (0.152.0, 3/12/2026 ; son choix du QCM du 2/12 : « changedetection.io » ; plan « Nod + outils » du 3/12 :
   « sans navigateur d'abord »). changedetection.io tourne sur le serveur (kit jarvis-os/changedetection, conteneur lié à 127.0.0.1:5055,
   lecture des pages SANS navigateur) ; JARVIS lui confie les pages qu'il veut suivre et lui demande toutes les 15 minutes ce qui a changé.
   SANS IA (aucun forfait) : ce qui a changé = les lignes ajoutées entre les deux derniers relevés, et le nombre de lignes retirées.
   Les garde-fous, tous ici :
   - une page : http(s), 500 caractères au plus, une adresse PUBLIQUE (adresseSure : ni nom local ni IP privée derrière le nom) ; 30 au plus ;
   - la clé de changedetection.io vient de l'environnement (fichier root 600 posé par le kit), jamais du dépôt ni d'une réponse ;
   - ce que la page contient est une donnée : montré tel quel, coupé (5 lignes de 200 caractères ; 140 dans la notification), jamais
     donné à une IA ni exécuté ; une notification par changement, jamais deux fois le même ;
   - pages.json (600) : les pages et le dernier changement vu ; rien dans la mémoire, aucun outil MCP. */
import fs from 'node:fs';
import {adresseSure} from './comparatif.mjs';

const TXT = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b-\u001f\u007f‪-‮⁦-⁩]/g, ' ').replace(/[ \t]+/g, ' ').trim().slice(0, n);
const lignes = (t) => String(t || '').slice(0, 400000).split('\n').map((l) => TXT(l, 2000)).filter(Boolean);

export function createPages({url = 'http://127.0.0.1:5055', token = '', file, push = async () => [], now = Date.now, log = () => {}, sure = (u) => adresseSure(u),
  fetch: f = globalThis.fetch, periode = 15 * 60000, heures = 6, max = 30, delai = 15000}) {
  const VIDE = () => ({v: 1, pages: {}, erreur: ''});
  let P = VIDE();
  try { if (file && fs.existsSync(file)) { const j = JSON.parse(fs.readFileSync(file, 'utf8')); if (j && typeof j.pages === 'object') P = {...VIDE(), ...j}; } } catch { log('pages : pages.json illisible, repris à vide'); }
  const sauver = () => { if (!file) return; try { const tmp = file + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(P), {mode: 0o600}); fs.renameSync(tmp, file); } catch (e) { log('pages : pages.json non enregistré (' + TXT((e && e.message) || e, 80) + ')'); } };
  const base = String(url).replace(/\/+$/, '') + '/api/v1';
  class Refus extends Error { constructor(status, message) { super(message); this.status = status; } }
  async function api(chemin, {method = 'GET', body} = {}) {
    let r;
    try { r = await f(base + chemin, {method, headers: {'x-api-key': token, ...(body ? {'content-type': 'application/json'} : {})}, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(delai)}); }
    catch (e) { throw new Refus(502, /ECONNREFUSED/.test(String((e && e.cause && e.cause.code) || '')) ? 'changedetection.io ne répond pas sur le serveur.' : 'changedetection.io injoignable.'); }
    if (r.status === 403 || r.status === 401) throw new Refus(502, 'changedetection.io refuse la clé de JARVIS.');
    const t = await r.text();
    if (!r.ok) throw new Refus(r.status === 404 ? 404 : 502, 'changedetection.io a répondu ' + r.status + '.');
    try { return JSON.parse(t); } catch { return t; }
  }
  const vue = () => ({installe: !!token, erreur: P.erreur || '', pages: Object.entries(P.pages).map(([id, p]) => ({id, url: p.url, titre: p.titre || '', ajoutee: p.at || 0,
    verifiee: p.verifiee || 0, erreur: p.erreur || '', dernier: p.dernier || null})).sort((a, b) => ((b.dernier && b.dernier.at) || 0) - ((a.dernier && a.dernier.at) || 0) || b.ajoutee - a.ajoutee)});

  async function ajouter({url: u, titre} = {}) {
    if (!token) throw new Refus(503, 'Les pages surveillées ne sont pas installées sur le serveur.');
    const a = typeof u === 'string' ? u.trim() : '';
    let x = null; try { x = new URL(a); } catch { x = null; }
    if (!x || !/^https?:$/.test(x.protocol) || a.length > 500 || x.username || x.password) throw new Refus(400, 'Adresse invalide : une page web (http ou https), 500 caractères au plus.');
    if (!(await sure(x.href))) throw new Refus(400, 'Adresse refusée : seules les pages du web public peuvent être surveillées.');
    if (Object.keys(P.pages).length >= max) throw new Refus(409, max + ' pages surveillées au plus : retires-en une d’abord.');
    if (Object.values(P.pages).some((p) => p.url === x.href)) throw new Refus(409, 'Cette page est déjà surveillée.');
    const t = TXT(titre, 80) || TXT(x.hostname + x.pathname, 80);
    const r = await api('/watch', {method: 'POST', body: {url: x.href, title: t, time_between_check: {hours: heures}, fetch_backend: 'html_requests'}});
    const id = r && typeof r.uuid === 'string' && /^[0-9a-f-]{36}$/.test(r.uuid) ? r.uuid : ''; if (!id) throw new Refus(502, 'changedetection.io n’a pas rendu d’identifiant.');
    P.pages[id] = {url: x.href, titre: t, at: now()}; sauver();
    return {status: 200, body: {ok: true, ...vue()}};
  }
  async function retirer({id} = {}) {
    const k = String(id || ''); if (!P.pages[k]) throw new Refus(404, 'Page inconnue.');
    try { await api('/watch/' + k, {method: 'DELETE'}); } catch (e) { if (e.status !== 404) throw e; }
    delete P.pages[k]; sauver();
    return {status: 200, body: {ok: true, ...vue()}};
  }

  /* toutes les 15 minutes : ce qui a changé depuis le dernier passage */
  let occupe = null, dernierTic = 0;
  async function passage() {
    const W = await api('/watch'); P.erreur = '';
    for (const [id, p] of Object.entries(P.pages)) {
      const w = W && W[id]; if (!w) { p.erreur = 'Inconnue de changedetection.io (retirée là-bas ?)'; continue; }
      p.verifiee = (+w.last_checked || 0) * 1000; p.erreur = w.last_error ? TXT(w.last_error, 160) : '';
      const lc = +w.last_changed || 0;
      if (!lc || lc <= (p.vu || 0)) continue;
      p.vu = lc;
      let h; try { h = await api('/watch/' + id + '/history'); } catch { continue; }
      const ts = Object.keys(h || {}).filter((t) => /^\d+$/.test(t)).sort((a, b) => +a - +b); if (ts.length < 2) continue;
      let avant = '', apres = ''; try { [avant, apres] = await Promise.all([api('/watch/' + id + '/history/' + ts[ts.length - 2]), api('/watch/' + id + '/history/' + ts[ts.length - 1])]); } catch { continue; }
      const A = new Set(lignes(avant)), N = lignes(apres), Ns = new Set(N);
      const ajouts = N.filter((l) => !A.has(l)).slice(0, 5).map((l) => TXT(l, 200)), retraits = [...A].filter((l) => !Ns.has(l)).length;
      p.dernier = {at: lc * 1000, ajouts, retraits};
      await push({title: TXT('Page surveillée : ' + (p.titre || p.url), 80), body: TXT(ajouts[0] || (retraits ? 'Du texte a été retiré de la page.' : 'La page a changé.'), 140), url: '/#pages', tag: 'page-' + id}).catch(() => {});
    }
    sauver();
  }
  function tic() {
    if (!token || occupe || now() - dernierTic < periode) return occupe || Promise.resolve();
    dernierTic = now();
    occupe = passage().catch((e) => { P.erreur = TXT((e && e.message) || e, 160); log('pages : ' + P.erreur); sauver(); }).finally(() => { occupe = null; });
    return occupe;
  }

  async function traiter(method, p, corps) {
    const b = async () => { try { return (typeof corps === 'function' ? await corps() : corps) || {}; } catch { return {}; } };
    try {
      if (p === '/api/pages' && method === 'GET') return {status: 200, body: vue()};
      if (method !== 'POST') return null;
      if (p === '/api/pages/ajouter') return await ajouter(await b());
      if (p === '/api/pages/retirer') return await retirer(await b());
      return null;
    } catch (e) { if (e instanceof Refus) return {status: e.status, body: {ok: false, error: e.message}}; throw e; }
  }
  return {traiter, tic, etat: vue, attendre: () => occupe || Promise.resolve()};
}
