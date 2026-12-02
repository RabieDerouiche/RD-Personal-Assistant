/* JARVIS OS 0.141.0 : réveiller une routine de Nod depuis JARVIS (sa demande du 2/12/2026 : « lancer cette Veille IA à volonté depuis l'écran »).
   Nod (n8n Labs, kit jarvis-os/nod/) écoute sur la machine seulement (127.0.0.1:4310) ; son API se garde par un jeton (NOD_AUTH_TOKEN),
   remis à JARVIS par `relier.sh lancement` dans un fichier 600 lu par systemd (JARVIS_NOD_URL, JARVIS_NOD_TOKEN), jamais dans le dépôt.
   Ce client ne fait que deux choses de l'API : lire la liste des routines, lancer CELLE dont le titre est donné (POST /api/schedules/:id/run,
   que Nod refuse en 409 si elle tourne déjà). Le jeton ne sort jamais dans une phrase ni dans un journal. */
import crypto from 'node:crypto';

const locale = (u) => { try { const x = new URL(String(u || '')); return x.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(x.hostname) ? x.origin : ''; } catch { return ''; } };

export function createNod({url, token, fetch: f = globalThis.fetch, delai = 15000} = {}) {
  const base = locale(url), cle = String(token || '').trim(), relie = !!(base && cle);
  async function appel(methode, chemin, corps) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), delai);
    try {
      const r = await f(base + chemin, {method: methode, signal: ctl.signal, headers: {authorization: 'Bearer ' + cle, ...(corps ? {'content-type': 'application/json'} : {})}, ...(corps ? {body: JSON.stringify(corps)} : {})});
      let j = null; try { j = await r.json(); } catch { j = null; }
      return {status: r.status, j};
    } finally { clearTimeout(t); }
  }
  /* rend {ok: true} ou {ok: false, status, error} (une phrase en français) */
  async function lancer(titre) {
    if (!relie) return {ok: false, status: 503, error: 'Le lancement à la demande n’est pas encore relié à Nod (réglage du serveur).'};
    try {
      const l = await appel('GET', '/api/schedules');
      if (l.status === 401 || l.status === 403) return {ok: false, status: 502, error: 'Nod refuse la clé de JARVIS : relancer « relier.sh lancement » sur le serveur.'};
      if (l.status !== 200) return {ok: false, status: 502, error: 'Nod ne répond pas comme prévu (code ' + l.status + ').'};
      const rows = Array.isArray(l.j) ? l.j : (l.j && (l.j.schedules || l.j.items)) || [], s = rows.find((x) => x && x.title === titre);
      if (!s) return {ok: false, status: 404, error: 'La routine « ' + titre + ' » n’est pas dans Nod : relancer routines.sh sur le serveur.'};
      if (s.activeRun) return {ok: false, status: 409, error: 'Nod fait déjà cette veille : son résultat arrivera ici.'};
      const r = await appel('POST', '/api/schedules/' + encodeURIComponent(s.id) + '/run', {requestId: crypto.randomUUID(), expectedRevision: Number(s.revision) || 0});
      if (r.status === 200) return {ok: true};
      if (r.status === 409) return {ok: false, status: 409, error: 'Nod fait déjà cette veille : son résultat arrivera ici.'};
      return {ok: false, status: 502, error: 'Nod n’a pas lancé la veille (code ' + r.status + ').'};
    } catch (e) {
      return {ok: false, status: 502, error: e && e.name === 'AbortError' ? 'Nod ne répond pas (plus de 15 s).' : 'Nod est injoignable sur la machine.'};
    }
  }
  return {relie, lancer};
}
