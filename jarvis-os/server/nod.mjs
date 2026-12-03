/* JARVIS OS 0.141.0 : réveiller une routine de Nod depuis JARVIS (sa demande du 2/12/2026 : « lancer cette Veille IA à volonté depuis l'écran »).
   0.145.0 : espace Nod — lire les routines (/api/schedules), l'historique (/api/schedule-runs), les tâches (/api/tasks), la santé (/api/health),
   lancer une routine (/api/schedules/:id/run) ou la mettre en pause / reprendre (PATCH /api/schedules/:id {enabled, expectedRevision}).
   Nod (n8n Labs, kit jarvis-os/nod/) écoute sur la machine seulement (127.0.0.1:4310) ; son API se garde par un jeton (NOD_AUTH_TOKEN),
   remis à JARVIS par `relier.sh lancement` dans un fichier 600 lu par systemd (JARVIS_NOD_URL, JARVIS_NOD_TOKEN), jamais dans le dépôt.
   Le jeton ne sort jamais dans une phrase ni dans un journal. */
import crypto from 'node:crypto';
import http from 'node:http';

const locale = (u) => { try { const x = new URL(String(u || '')); return x.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(x.hostname) ? x.origin : ''; } catch { return ''; } };

/* 0.144.0 (sa capture du 3/12/2026 : « Nod refuse la clé de JARVIS » au premier « Lancer maintenant ») : la clé était bonne. Nod n'accepte
   qu'un seul nom d'hôte, celui de son adresse publique (`NOD_PUBLIC_URL`, `http://localhost:4310` dans sa pile Compose), et répond 403
   « This host is not permitted » à `127.0.0.1:4310`. `fetch` ne laisse pas choisir l'en-tête Host : l'appel passe donc par node:http,
   vers l'adresse donnée (127.0.0.1), en se présentant comme `localhost:<port>` (JARVIS_NOD_HOTE pour un autre nom). */
const parHttp = (hote) => (u, o = {}) => new Promise((ok, ko) => {
  const x = new URL(u), q = http.request({hostname: x.hostname.replace(/^\[|\]$/g, ''), port: x.port || 80, path: x.pathname + x.search, method: o.method || 'GET', signal: o.signal, headers: {...(o.headers || {}), host: hote || ('localhost:' + (x.port || 80))}}, (r) => {
    let b = ''; r.setEncoding('utf8'); r.on('data', (c) => { b += c; }); r.on('end', () => ok({status: r.statusCode, json: async () => JSON.parse(b)})); r.on('error', ko); });
  q.on('error', ko); if (o.body) q.write(o.body); q.end(); });

const NON_RELIE = {ok: false, status: 503, error: 'Le lancement à la demande n’est pas encore relié à Nod (réglage du serveur).'};

export function createNod({url, token, hote = '', fetch: f, delai = 15000} = {}) {
  const base = locale(url), cle = String(token || '').trim(), relie = !!(base && cle);
  if (!f) f = parHttp(String(hote || '').trim());
  async function appel(methode, chemin, corps) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), delai);
    try {
      const r = await f(base + chemin, {method: methode, signal: ctl.signal, headers: {authorization: 'Bearer ' + cle, ...(corps ? {'content-type': 'application/json'} : {})}, ...(corps ? {body: JSON.stringify(corps)} : {})});
      let j = null; try { j = await r.json(); } catch { j = null; }
      return {status: r.status, j};
    } finally { clearTimeout(t); }
  }
  const errHttp = (r) => {
    if (r.status === 403 && r.j && /host is not permitted/i.test(String(r.j.error || ''))) return {ok: false, status: 502, error: 'Nod refuse le nom d’adresse que JARVIS lui donne (réglage du serveur : JARVIS_NOD_HOTE).'};
    if (r.status === 401 || r.status === 403) return {ok: false, status: 502, error: 'Nod refuse la clé de JARVIS : relancer « relier.sh lancement » sur le serveur.'};
    return {ok: false, status: 502, error: 'Nod ne répond pas comme prévu (code ' + r.status + ').'};
  };
  const errReseau = (e) => ({ok: false, status: 502, error: e && e.name === 'AbortError' ? 'Nod ne répond pas (plus de ' + Math.round(delai / 1000) + ' s).' : 'Nod est injoignable sur la machine.'});

  async function sante() {
    if (!relie) return {...NON_RELIE};
    try {
      const r = await appel('GET', '/api/health');
      if (r.status === 200) return {ok: true};
      return errHttp(r);
    } catch (e) { return errReseau(e); }
  }

  async function lister() {
    if (!relie) return {...NON_RELIE};
    try {
      const l = await appel('GET', '/api/schedules');
      if (l.status !== 200) return errHttp(l);
      const schedules = Array.isArray(l.j) ? l.j : (l.j && (l.j.schedules || l.j.items)) || [];
      return {ok: true, schedules};
    } catch (e) { return errReseau(e); }
  }

  async function historique(scheduleId, limit = 20) {
    if (!relie) return {...NON_RELIE};
    const lim = Math.max(1, Math.min(50, Math.round(+limit) || 20));
    const q = new URLSearchParams();
    if (scheduleId) q.set('scheduleId', String(scheduleId));
    q.set('limit', String(lim));
    try {
      const r = await appel('GET', '/api/schedule-runs?' + q.toString());
      if (r.status !== 200) return errHttp(r);
      const runs = Array.isArray(r.j) ? r.j : (r.j && Array.isArray(r.j.runs) ? r.j.runs : []);
      return {ok: true, runs, nextCursor: (r.j && r.j.nextCursor) || null};
    } catch (e) { return errReseau(e); }
  }

  async function taches(limit = 20) {
    if (!relie) return {...NON_RELIE};
    const lim = Math.max(1, Math.min(50, Math.round(+limit) || 20));
    try {
      const r = await appel('GET', '/api/tasks');
      if (r.status !== 200) return errHttp(r);
      const rows = Array.isArray(r.j) ? r.j : (r.j && Array.isArray(r.j.tasks) ? r.j.tasks : []);
      return {ok: true, taches: rows.slice(0, lim)};
    } catch (e) { return errReseau(e); }
  }

  /* rend {ok: true} ou {ok: false, status, error} (une phrase en français) */
  async function lancer(titre) {
    if (!relie) return {...NON_RELIE};
    try {
      const l = await lister();
      if (!l.ok) return l;
      const s = l.schedules.find((x) => x && x.title === titre);
      if (!s) return {ok: false, status: 404, error: 'La routine « ' + titre + ' » n’est pas dans Nod : relancer routines.sh sur le serveur.'};
      if (s.activeRun) return {ok: false, status: 409, error: 'Nod fait déjà cette veille : son résultat arrivera ici.'};
      const r = await appel('POST', '/api/schedules/' + encodeURIComponent(s.id) + '/run', {requestId: crypto.randomUUID(), expectedRevision: Number(s.revision) || 0});
      if (r.status === 200) return {ok: true};
      if (r.status === 409) return {ok: false, status: 409, error: 'Nod fait déjà cette veille : son résultat arrivera ici.'};
      return {ok: false, status: 502, error: 'Nod n’a pas lancé la veille (code ' + r.status + ').'};
    } catch (e) { return errReseau(e); }
  }

  async function etatSchedule(titreOuId, enabled) {
    if (!relie) return {...NON_RELIE};
    try {
      const l = await lister();
      if (!l.ok) return l;
      const s = l.schedules.find((x) => x && (x.title === titreOuId || x.id === titreOuId));
      if (!s) return {ok: false, status: 404, error: 'La routine « ' + titreOuId + ' » n’est pas dans Nod : relancer routines.sh sur le serveur.'};
      const r = await appel('PATCH', '/api/schedules/' + encodeURIComponent(s.id), {enabled: !!enabled, expectedRevision: Number(s.revision) || 0});
      if (r.status === 200) return {ok: true, schedule: r.j || {...s, enabled: !!enabled}};
      if (r.status === 409) return {ok: false, status: 409, error: 'La routine vient d’être modifiée dans Nod : réessaie.'};
      return errHttp(r);
    } catch (e) { return errReseau(e); }
  }

  /* 0.155.0 : l'horaire d'une routine (son réglage dans JARVIS) ; cron à 5 champs simples seulement (nod-espace.mjs le construit) */
  async function regler(titreOuId, cron) {
    if (!relie) return {...NON_RELIE};
    const c = String(cron || '');
    if (!/^[0-9*,\/-]+( [0-9*,\/-]+){4}$/.test(c) || c.length > 80) return {ok: false, status: 400, error: 'Horaire invalide.'};
    try {
      const l = await lister();
      if (!l.ok) return l;
      const s = l.schedules.find((x) => x && (x.title === titreOuId || x.id === titreOuId));
      if (!s) return {ok: false, status: 404, error: 'La routine « ' + titreOuId + ' » n’est pas dans Nod : relancer routines.sh sur le serveur.'};
      const r = await appel('PATCH', '/api/schedules/' + encodeURIComponent(s.id), {cron: c, timeZone: 'Europe/Paris', expectedRevision: Number(s.revision) || 0});
      if (r.status === 200) return {ok: true, schedule: r.j || {...s, cron: c}};
      if (r.status === 409) return {ok: false, status: 409, error: 'La routine vient d’être modifiée dans Nod : réessaie.'};
      if (r.status === 400) return {ok: false, status: 400, error: 'Nod refuse cet horaire.'};
      return errHttp(r);
    } catch (e) { return errReseau(e); }
  }

  return {relie, sante, lister, lancer, historique, etatSchedule, taches, regler};
}
