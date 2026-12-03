/* JARVIS OS — la recherche web privée (0.149.0, 3/12/2026 ; son choix du QCM du 2/12 : « SearXNG »). SearXNG tourne sur le serveur
   (kit jarvis-os/searxng, conteneur lié à 127.0.0.1, sans journal des recherches) et interroge plusieurs moteurs à la fois sans compte ni
   clé. JARVIS le sert par l'outil MCP web_rechercher, au VEILLEUR SEULEMENT (Nod Web, qui a déjà le web) : un exécutant lit les mails,
   et le texte d'une recherche sort vers des moteurs extérieurs ; un mail piégé pourrait s'en servir pour faire sortir une donnée.
   Les garde-fous, tous ici :
   - la requête : une ligne, 2 à 300 caractères, langue fr, en ou toutes, période facultative ; 20 résultats au plus ;
   - 60 recherches par heure au plus (une boucle ne fait pas bannir l'adresse du serveur par les moteurs) ; 12 secondes au plus ;
   - les résultats sont des données : adresses http(s) sans identifiants, 2000 caractères au plus ; titres et extraits coupés, sans
     caractères de contrôle ni d'inversion de sens ; doublons retirés ; 2 Mo de réponse au plus. */
const MAX_REPONSE = 2e6;
const LANGUES = {fr: 'fr', en: 'en', toutes: 'all', all: 'all'};
const PERIODES = new Set(['day', 'week', 'month', 'year']);
const propre = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f​-‏‪-‮⁦-⁩]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

function adresse(u) {
  if (typeof u !== 'string' || u.length > 2000) return null;
  let x; try { x = new URL(u); } catch { return null; }
  if (!['http:', 'https:'].includes(x.protocol) || x.username || x.password || !x.hostname) return null;
  return x.href;
}

export function createRecherche({url = 'http://127.0.0.1:8890', fetch: f = globalThis.fetch, delai = 12000, parHeure = 60, now = Date.now} = {}) {
  let faites = [];
  const refus = (raison) => ({ok: false, raison});
  async function chercher({q, n = 8, langue = 'fr', temps = ''} = {}) {
    const requete = typeof q === 'string' ? q.trim() : '';
    if (requete.length < 2 || requete.length > 300 || /[\r\n]/.test(requete)) return refus('requête invalide : une ligne, 2 à 300 caractères');
    if (!LANGUES[langue]) return refus('langue inconnue (fr, en ou toutes)');
    if (temps && !PERIODES.has(temps)) return refus('période inconnue (day, week, month ou year)');
    const t = now(); faites = faites.filter((x) => t - x < 3600000);
    if (faites.length >= parHeure) return refus('limite de ' + parHeure + ' recherches par heure atteinte : réessaie plus tard');
    faites.push(t);
    const p = new URLSearchParams({q: requete, format: 'json', language: LANGUES[langue], safesearch: '1'}); if (temps) p.set('time_range', temps);
    let r, texte;
    try {
      r = await f(url.replace(/\/+$/, '') + '/search?' + p, {headers: {accept: 'application/json'}, signal: AbortSignal.timeout(delai)});
      texte = await r.text();
    } catch (e) {
      const m = String((e && (e.cause && e.cause.code || e.name)) || e);
      if (/ECONNREFUSED|ENOTFOUND/.test(m)) return refus('la recherche privée n’est pas installée sur le serveur (SearXNG)');
      if (/Timeout|Abort/.test(m)) return refus('SearXNG a mis trop de temps à répondre');
      return refus('SearXNG injoignable');
    }
    if (!r.ok) return refus('SearXNG a répondu ' + r.status);
    if (texte.length > MAX_REPONSE) return refus('réponse de SearXNG trop longue');
    let j; try { j = JSON.parse(texte); } catch { return refus('réponse illisible de SearXNG'); }
    const vus = new Set(), resultats = [];
    for (const x of Array.isArray(j && j.results) ? j.results : []) {
      const a = adresse(x && x.url); if (!a || vus.has(a)) continue; vus.add(a);
      resultats.push({titre: propre(x.title, 200) || a.slice(0, 200), url: a, extrait: propre(x.content, 500), moteurs: propre((Array.isArray(x.engines) ? x.engines : [x.engine]).filter(Boolean).join(', '), 80),
        ...(x.publishedDate ? {date: propre(x.publishedDate, 30)} : {})});
      if (resultats.length >= Math.max(1, Math.min(20, Math.floor(+n) || 8))) break;
    }
    return {ok: true, resultats};
  }
  return {chercher};
}
