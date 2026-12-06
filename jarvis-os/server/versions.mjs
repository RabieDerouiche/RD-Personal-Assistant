/* JARVIS OS — les nouvelles versions de ses agents IA (0.164.0, 5/12/2026, sa demande : « je veux qu'on les surveille et que je sois informé
   à chaque mise à jour et ce que sont ses nouveautés »). OpenBot, Nod et Hermes sont installés à une version FIGÉE dans leur kit
   (jarvis-os/openbot/install.sh, jarvis-os/nod/versions.conf, jarvis-os/hermes/install.sh) : une mise à jour passe par Claude Code (relire les
   scripts qui tournent en root, figer la version, banc, demande au serveur). Ce module ne fait que REGARDER et PRÉVENIR :
   - toutes les 6 heures (jamais entre 6 h 40 et 7 h 50, l'heure de la Veille), les publications GitHub de chaque agent (API publique, sans
     jeton) ; à défaut de publication, ses étiquettes (tags) ;
   - une version plus récente que celle du kit : une notification, une seule fois par version (« OpenBot 0.86.0 est sortie », ses nouveautés) ;
   - l'état (version du kit, dernière sortie, nouveautés) pour l'app : GET /api/versions.
   Garde-fous : trois dépôts écrits ici, un seul hôte ; aucune redirection suivie ; 10 s et 3 Mo au plus par appel ; les notes de version sont
   une DONNÉE : liens, images, balises et caractères de contrôle retirés, lignes coupées, jamais données à une IA ; rien n'est installé. */
export const SOURCES = [
  {id: 'openbot', nom: 'OpenBot', depot: 'nightly-labs/openbot', tag: /^v?(\d+\.\d+\.\d+)$/, kit: 'openbot/install.sh', pin: /^OB_VERSION=v?(\d+\.\d+\.\d+)\s*$/m},
  {id: 'nod', nom: 'Nod', depot: 'n8n-io/nod', tag: /^nod-v(\d+\.\d+\.\d+)$/, kit: 'nod/versions.conf', pin: /^NOD_VERSION=v?(\d+\.\d+\.\d+)\s*$/m},
  {id: 'hermes', nom: 'Hermes', depot: 'NousResearch/hermes-agent', tag: /^v(\d+\.\d+\.\d+)$/, kit: 'hermes/install.sh', pin: /^HERMES_VERSION=v?(\d+\.\d+\.\d+)\s*$/m}];
const API = 'https://api.github.com';
const TXT = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f​-‏‪-‮⁦-⁩]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
export const cmpVersion = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); } return 0; };

/* les nouveautés d'une publication, en lignes simples : ni lien, ni image, ni balise, ni titre, ni remerciement ; 12 lignes de 160 caractères au plus */
export function notesDe(corps) {
  const out = [];
  for (const brut of String(corps == null ? '' : corps).slice(0, 200000).split(/\r?\n/)) {
    if (/^\s*#/.test(brut)) continue;
    let t = brut.replace(/<!--[\s\S]*?-->/g, '').replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/<[^>]*>/g, '')
      .replace(/https?:\/\/\S+/g, '').replace(/[*_`>|~]/g, '').replace(/^\s*(?:[-+•]|\d+[.)])\s+/, '');
    t = TXT(t, 160).replace(/\s*\(\s*\)\s*/g, ' ').replace(/\s+([,.;:])/g, '$1').trim();
    if (t.length < 4 || /^(full changelog|what'?s changed|new contributors|contributors|thanks|merci|---)/i.test(t) || /^@\w/.test(t) || /^by @/i.test(t)) continue;
    if (!out.includes(t)) out.push(t);
    if (out.length >= 12) break;
  }
  return out;
}

export function createVersions({fetch: f = globalThis.fetch, now = Date.now, lireKit = () => null, lire = () => null, ecrire = () => {}, notifier = async () => {},
  pause = () => false, log = () => {}, api = API, periode = 6 * 3600e3, delai = 10000, sources = SOURCES} = {}) {
  const st = Object.assign({vu: {}, agents: {}, verifieLe: 0, erreur: '', demandes: {}}, (() => { try { return lire() || {}; } catch { return {}; } })());
  if (!st.demandes || typeof st.demandes !== 'object' || Array.isArray(st.demandes)) st.demandes = {};
  let occupe = null;
  const installee = (s) => { const t = lireKit(s.kit); const m = t && String(t).match(s.pin); return m ? m[1] : null; };
  async function get(chemin) {
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), delai);
    try {
      const r = await f(api + chemin, {method: 'GET', redirect: 'error', signal: ac.signal, headers: {Accept: 'application/vnd.github+json', 'User-Agent': 'jarvis-os', 'X-GitHub-Api-Version': '2022-11-28'}});
      if (r.status !== 200) throw new Error('GitHub a répondu ' + r.status + (r.status === 403 || r.status === 429 ? ' (limite d’appels)' : ''));
      const texte = await r.text(); if (texte.length > 3e6) throw new Error('réponse trop grande');
      const j = JSON.parse(texte); if (!Array.isArray(j)) throw new Error('réponse inattendue'); return j;
    } finally { clearTimeout(t); }
  }
  const lienSur = (s, u) => (typeof u === 'string' && u.startsWith('https://github.com/' + s.depot + '/') && !/[\s"<>]/.test(u) ? u : 'https://github.com/' + s.depot + '/releases');
  async function sorties(s) {
    const pub = (await get('/repos/' + s.depot + '/releases?per_page=30')).filter((x) => x && !x.draft && !x.prerelease && typeof x.tag_name === 'string' && s.tag.test(x.tag_name))
      .map((x) => ({version: x.tag_name.match(s.tag)[1], le: /^\d{4}-\d{2}-\d{2}T/.test(String(x.published_at)) ? String(x.published_at).slice(0, 20) : '', url: lienSur(s, x.html_url), notes: notesDe(x.body)}));
    if (pub.length) return pub;
    return (await get('/repos/' + s.depot + '/tags?per_page=50')).filter((x) => x && typeof x.name === 'string' && s.tag.test(x.name))
      .map((x) => ({version: x.name.match(s.tag)[1], le: '', url: 'https://github.com/' + s.depot + '/releases/tag/' + encodeURIComponent(x.name), notes: []}));
  }
  async function verifier() {
    if (occupe) return occupe;
    occupe = (async () => {
      const prevenir = [];
      for (const s of sources) {
        const a = st.agents[s.id] = Object.assign({nom: s.nom}, st.agents[s.id] || {}, {installee: installee(s)});
        try {
          const l = (await sorties(s)).sort((x, y) => cmpVersion(y.version, x.version)), d = l[0];
          a.erreur = ''; a.verifieLe = now();
          if (!d) { a.derniere = null; a.nouvelles = []; continue; }
          Object.assign(a, {derniere: d.version, le: d.le, url: d.url, notes: d.notes});
          a.nouvelles = a.installee ? l.filter((x) => cmpVersion(x.version, a.installee) > 0).slice(0, 5) : [];
          if (a.installee && a.nouvelles.length && st.vu[s.id] !== d.version) { st.vu[s.id] = d.version; prevenir.push([s, a]); }
        } catch (e) { a.erreur = TXT(e && e.message, 160) || 'erreur'; log('versions : ' + s.nom + ' : ' + a.erreur); }
      }
      st.verifieLe = now(); try { ecrire(st); } catch (e) { log('versions : état non écrit (' + TXT(e && e.message, 120) + ')'); }
      for (const [s, a] of prevenir) {
        const n = a.nouvelles, quoi = n[0].notes.slice(0, 3);
        await notifier({title: s.nom + ' ' + a.derniere + ' est sortie' + (n.length > 1 ? ' (' + n.length + ' versions)' : ''),
          body: (quoi.length ? quoi.map((x) => '• ' + x).join('\n') : 'Notes de version non publiées.') + '\nInstallée : ' + a.installee + '. Claude Code la relit avant de l’installer.',
          url: '/#voir-versions', tag: 'version-' + s.id}).catch((e) => log('versions : notification non partie (' + TXT(e && e.message, 120) + ')'));
      }
      return etat();
    })();
    try { return await occupe; } finally { occupe = null; }
  }
  /* 0.165.0 (sa demande du 6/12/2026) : « Demander la mise à jour » depuis l'app : la demande est gardée ici ; Claude Code la lit par l'outil
     jarvis_versions (profil lecture) et fait la relecture, le banc et la demande au serveur. Elle tombe d'elle-même une fois la version installée. */
  const demandeVive = (s) => { const d = st.demandes[s.id], i = installee(s); return d && typeof d.version === 'string' && !(i && cmpVersion(i, d.version) >= 0) ? d : null; };
  function demander(id, {annuler = false} = {}) {
    const s = sources.find((x) => x.id === id); if (!s) return {ok: false, status: 404, error: 'Agent inconnu.'};
    if (annuler) { delete st.demandes[s.id]; try { ecrire(st); } catch { /* rien */ } return {ok: true, etat: etat()}; }
    const a = etat().agents.find((x) => x.id === s.id);
    if (!a || !a.nouvelles.length) return {ok: false, status: 409, error: s.nom + ' est à jour : rien à demander.'};
    st.demandes[s.id] = {version: a.derniere, at: now()};
    try { ecrire(st); } catch (e) { log('versions : demande non écrite (' + TXT(e && e.message, 120) + ')'); }
    return {ok: true, etat: etat()};
  }
  function demandes() {
    return sources.map((s) => { const d = demandeVive(s); return d ? {id: s.id, nom: s.nom, depot: s.depot, installee: installee(s), demandee: d.version, at: d.at} : null; }).filter(Boolean);
  }
  async function tick() { if (now() - (st.verifieLe || 0) < periode || pause()) return null; return verifier(); }
  function etat() {
    return {verifieLe: st.verifieLe || 0, agents: sources.map((s) => { const a = st.agents[s.id] || {}, i = installee(s);
      return {id: s.id, nom: s.nom, depot: s.depot, installee: i, derniere: a.derniere || null, le: a.le || '', url: a.url || 'https://github.com/' + s.depot + '/releases',
        notes: a.notes || [], nouvelles: (a.nouvelles || []).filter((x) => i && cmpVersion(x.version, i) > 0), aJour: !!(i && a.derniere && cmpVersion(a.derniere, i) <= 0), erreur: a.erreur || '', verifieLe: a.verifieLe || 0,
        demande: ((d) => (d ? {version: d.version, at: d.at} : null))(demandeVive(s))}; })};
  }
  return {verifier, tick, etat, demander, demandes};
}
