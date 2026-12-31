/* JARVIS OS — les nouvelles versions de ses agents IA (0.164.0, 5/12/2026, sa demande : « je veux qu'on les surveille et que je sois informé
   à chaque mise à jour et ce que sont ses nouveautés »). OpenBot, Nod et Hermes sont installés à une version FIGÉE dans leur kit
   (jarvis-os/openbot/install.sh, jarvis-os/nod/versions.conf, jarvis-os/hermes/install.sh) : une mise à jour passe par Claude Code (relire les
   scripts qui tournent en root, figer la version, banc, demande au serveur). Ce module ne fait que REGARDER et PRÉVENIR :
   - toutes les 6 heures (jamais entre 6 h 40 et 7 h 50, l'heure de la Veille), les publications GitHub de chaque agent (API publique, sans
     jeton) ; à défaut de publication, ses étiquettes (tags) ;
   - une version plus récente que celle du kit : une notification, une seule fois par version (« OpenBot 0.86.0 est sortie », ses nouveautés) ;
   - l'état (version du kit, dernière sortie, nouveautés) pour l'app : GET /api/versions.
   Garde-fous : trois dépôts écrits ici, un seul hôte ; aucune redirection suivie ; 10 s et 3 Mo au plus par appel ; les notes de version sont
   une DONNÉE : liens, images, balises et caractères de contrôle retirés, lignes coupées, jamais données à une IA ; rien n'est installé.
   0.177.0 (7/12/2026 ; défaut constaté : deux mises à jour demandées dans Équipe, restées sans suite ni explication) :
   - une étiquette DATÉE (« v2026.9.24 ») n'est pas une version : écartée (Hermes en publie ; elle passait pour plus récente que 0.23.3) ;
     une demande faite sur elle vise la vraie dernière version ;
   - une demande a une SUITE, écrite par Claude Code (outil jarvis_versions_suite) : en cours, prête (elle attend son oui au serveur),
     pas installée et pourquoi, reportée ; l'app la montre ;
   - une demande que personne n'a prise au bout de 18 heures, ou restée « en cours » plus de 24 heures, lui est signalée, une fois. */
export const SUITES = {en_cours: 'en cours', prete: 'prête', refusee: 'pas installée', reportee: 'reportée'}, DEMANDE_SANS_SUITE_MS = 18 * 3600e3, DEMANDE_EN_COURS_MS = 24 * 3600e3;
const datee = (v) => +String(v || '').split('.')[0] >= 1900;   /* « 2026.9.24 » : une date, pas une version */
const quandDit = (ms) => new Intl.DateTimeFormat('fr-FR', {timeZone: 'Europe/Paris', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'}).format(new Date(ms));
/* 27/12/2026 : le dépôt d'OpenBot est passé de nightly-labs à openbot-hub (mêmes étiquettes, mêmes commits) */
export const SOURCES = [
  {id: 'openbot', nom: 'OpenBot', depot: 'openbot-hub/openbot', tag: /^v?(\d+\.\d+\.\d+)$/, kit: 'openbot/install.sh', pin: /^OB_VERSION=v?(\d+\.\d+\.\d+)\s*$/m},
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
  pause = () => false, log = () => {}, api = API, periode = 6 * 3600e3, delai = 10000, sources = SOURCES, lireAuto = () => null, lireInstallees = () => null} = {}) {
  const st = Object.assign({vu: {}, agents: {}, verifieLe: 0, erreur: '', demandes: {}}, (() => { try { return lire() || {}; } catch { return {}; } })());
  if (!st.demandes || typeof st.demandes !== 'object' || Array.isArray(st.demandes)) st.demandes = {};
  if (Object.values(st.agents || {}).some((a) => a && datee(a.derniere))) st.verifieLe = 0;   /* 0.177.0 : un état gardé avec une étiquette datée se relit au premier tour */
  let occupe = null;
  /* 31/12/2026 : la version qui TOURNE, relevée par root toutes les 15 minutes (agents-maj, installees.json : une DONNÉE) ; un agent absent du
     relevé : inconnue. Sans relevé du tout (serveur pas encore à jour, banc) : la version du kit, comme avant. */
  const X_Y_Z = /^\d{1,4}\.\d{1,4}\.\d{1,4}$/;
  const installee = (s) => { let r = null; try { r = lireInstallees(); } catch { r = null; }
    if (r && typeof r === 'object' && r.versions && typeof r.versions === 'object' && !Array.isArray(r.versions)) { const v = Object.hasOwn(r.versions, s.id) ? String(r.versions[s.id]) : ''; return X_Y_Z.test(v) ? v : null; }
    return duKit(s); };
  const duKit = (s) => { const t = lireKit(s.kit); const m = t && String(t).match(s.pin); return m ? m[1] : null; };
  async function get(chemin) {
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), delai);
    try {
      const r = await f(api + chemin, {method: 'GET', redirect: 'manual', signal: ac.signal, headers: {Accept: 'application/vnd.github+json', 'User-Agent': 'jarvis-os', 'X-GitHub-Api-Version': '2022-11-28'}});
      /* 0.218.1 : une redirection n'est jamais suivie, mais elle se dit (avant : « fetch failed », et l'agent restait « à jour ») */
      if (r.type === 'opaqueredirect' || (r.status >= 300 && r.status < 400)) throw new Error('le dépôt GitHub a déménagé : son nouveau nom est à relire par Claude Code');
      if (r.status !== 200) throw new Error('GitHub a répondu ' + r.status + (r.status === 403 || r.status === 429 ? ' (limite d’appels)' : ''));
      const texte = await r.text(); if (texte.length > 3e6) throw new Error('réponse trop grande');
      const j = JSON.parse(texte); if (!Array.isArray(j)) throw new Error('réponse inattendue'); return j;
    } finally { clearTimeout(t); }
  }
  const lienSur = (s, u) => (typeof u === 'string' && u.startsWith('https://github.com/' + s.depot + '/') && !/[\s"<>]/.test(u) ? u : 'https://github.com/' + s.depot + '/releases');
  async function sorties(s) {
    const pub = (await get('/repos/' + s.depot + '/releases?per_page=30')).filter((x) => x && !x.draft && !x.prerelease && typeof x.tag_name === 'string' && s.tag.test(x.tag_name) && !datee(x.tag_name.match(s.tag)[1]))
      .map((x) => ({version: x.tag_name.match(s.tag)[1], le: /^\d{4}-\d{2}-\d{2}T/.test(String(x.published_at)) ? String(x.published_at).slice(0, 20) : '', url: lienSur(s, x.html_url), notes: notesDe(x.body)}));
    if (pub.length) return pub;
    return (await get('/repos/' + s.depot + '/tags?per_page=50')).filter((x) => x && typeof x.name === 'string' && s.tag.test(x.name) && !datee(x.name.match(s.tag)[1]))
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
  const demandeVive = (s) => { const d = st.demandes[s.id], i = installee(s); if (!d || typeof d.version !== 'string') return null;
    const der = (st.agents[s.id] || {}).derniere, v = datee(d.version) && der && !datee(der) ? der : d.version;   /* demandée sur une étiquette datée : la vraie dernière version */
    if (i && !datee(v) && cmpVersion(i, v) >= 0) return null;
    return v === d.version ? d : {...d, version: v}; };
  const suiteDe = (d) => (d && d.suite && Object.hasOwn(SUITES, d.suite.etat) ? {etat: d.suite.etat, texte: d.suite.texte || '', at: d.suite.at || 0} : null);
  /* la suite d'une demande, écrite par Claude Code : elle remplace la précédente et relance le délai d'alerte */
  function suite(id, {etat: e, texte = '', version = ''} = {}) {
    const s = sources.find((x) => x.id === id); if (!s) return {ok: false, status: 404, error: 'Agent inconnu.'};
    if (!Object.hasOwn(SUITES, String(e))) return {ok: false, status: 400, error: '« etat » : en_cours, prete, refusee ou reportee.'};
    /* 31/12/2026 : « prête » vise la version fusionnée : celle donnée, sinon celle du kit si elle est plus récente que celle qui tourne ; jamais
       la dernière publiée quand Claude ne l'a pas prise (agents-maj l'attendrait sans fin) */
    const tourne = installee(s), dern = (st.agents[s.id] || {}).derniere, k = duKit(s);
    if (version && (!X_Y_Z.test(String(version)) || !tourne || cmpVersion(version, tourne) <= 0 || !dern || cmpVersion(version, dern) > 0)) return {ok: false, status: 400, error: '« version » : x.y.z, plus récente que celle qui tourne (' + (tourne || '?') + ') et déjà publiée.'};
    const visee = String(version || (e === 'prete' && k && tourne && cmpVersion(k, tourne) > 0 && dern && cmpVersion(k, dern) <= 0 ? k : ''));
    /* 0.218.0 (26/12/2026) : les mises à jour n'attendent plus un clic : « en cours » ou « prête » ouvre la demande, vers la dernière version
       publiée que JARVIS a vue lui-même ; un agent à jour n'en ouvre aucune, et le garde-fou d'agents-maj reste le même */
    if (!demandeVive(s)) { const a = etat().agents.find((x) => x.id === s.id);
      if (!['en_cours', 'prete'].includes(String(e)) || !a || !a.installee || !a.nouvelles.length) return {ok: false, status: 409, error: s.nom + ' : aucune demande de mise à jour en attente.'};
      st.demandes[s.id] = {version: a.derniere, at: now(), par: 'claude'}; }
    const d = st.demandes[s.id]; if (visee) d.version = visee;
    d.suite = {etat: String(e), texte: TXT(String(texte || '').replace(/<[^>]*>/g, ' ').replace(/[<>]/g, ' '), 300), at: now()}; delete d.alerte;
    try { ecrire(st); } catch (err) { log('versions : suite non écrite (' + TXT(err && err.message, 120) + ')'); }
    return {ok: true, etat: etat()};
  }
  /* une demande restée sans suite, ou « en cours » sans nouvelle : il est prévenu, une fois par cas */
  /* 19/12/2026 (sa décision : son clic dans JARVIS suffit) : le serveur installe lui-même une demande « prête » (agents-maj, root) et
     écrit son résultat (/var/lib/jarvis-agents-maj/resultats.json, une DONNÉE) ; il est notifié une fois ; refusée ou ratée : la suite
     « pas installée », avec la raison. Réussie : la demande tombe d'elle-même (la version du kit dans /opt/rd, mise à jour par agents-maj). */
  async function resultatsAuto() {
    let r = null; try { r = lireAuto(); } catch { r = null; }
    if (!r || typeof r !== 'object') return;
    if (!st.autoVu || typeof st.autoVu !== 'object') st.autoVu = {};
    if (!st.autoDit || typeof st.autoDit !== 'object') st.autoDit = {};   /* 22/12/2026 : ce qui a été dit, par agent : la même version installée ne se redit pas */
    for (const s of sources) {
      const x = r[s.id]; if (!x || typeof x !== 'object' || typeof x.at !== 'number' || typeof x.ok !== 'boolean' || st.autoVu[s.id] === x.at) continue;
      const v = /^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(String(x.version)) ? String(x.version) : '', texte = TXT(String(x.texte || '').replace(/<[^>]*>/g, ' ').replace(/[<>]/g, ' '), 300);
      st.autoVu[s.id] = x.at;
      const dit = x.ok ? 'ok ' + v : '', redite = !!dit && st.autoDit[s.id] === dit; st.autoDit[s.id] = dit;
      const d = demandeVive(s);
      if (!x.ok && d) { st.demandes[s.id].suite = {etat: 'refusee', texte: texte || 'Pas installée par le serveur.', at: now()}; delete st.demandes[s.id].alerte; }
      try { ecrire(st); } catch { /* rien */ }
      if (redite) continue;
      await notifier(x.ok ? {title: s.nom + (v ? ' ' + v : '') + ' installée', body: texte || 'Installée par le serveur.', url: '/#voir-versions', tag: 'version-auto-' + s.id}
        : {title: 'Mise à jour de ' + s.nom + (v ? ' ' + v : '') + ' : pas installée', body: texte || 'Le serveur ne l’a pas installée.', url: '/#voir-versions', tag: 'version-auto-' + s.id})
        .catch((e) => log('versions : notification non partie (' + TXT(e && e.message, 120) + ')'));
    }
  }
  async function relancer() {
    await resultatsAuto().catch((e) => log('versions : résultat du serveur non lu (' + TXT(e && e.message, 120) + ')'));
    /* 22/12/2026 : une demande satisfaite (version installée) quitte le fichier : agents-maj la relisait « prête » et réinstallait à chaque passage */
    let retire = false; for (const s of sources) if (st.demandes[s.id] && typeof st.demandes[s.id].version === 'string' && installee(s) && !demandeVive(s)) { delete st.demandes[s.id]; retire = true; }
    if (retire) try { ecrire(st); } catch (e) { log('versions : demande satisfaite non retirée (' + TXT(e && e.message, 120) + ')'); }
    if (pause()) return;
    for (const s of sources) { if (!demandeVive(s)) continue; const d = st.demandes[s.id], su = suiteDe(d), t = now();
      const cas = !su && t - (d.at || t) >= DEMANDE_SANS_SUITE_MS ? 'sans' : su && su.etat === 'en_cours' && t - su.at >= DEMANDE_EN_COURS_MS ? 'en_cours' : '';
      if (!cas || d.alerte === cas) continue;
      d.alerte = cas; try { ecrire(st); } catch { /* rien */ }
      await notifier(cas === 'sans'
        ? {title: 'Mise à jour de ' + s.nom + ' : personne ne l’a prise', body: 'Demandée ' + quandDit(d.at) + ', toujours sans suite : la tâche quotidienne de Claude Code ne l’a pas traitée. Ouvre une session Claude Code et écris « mises à jour des agents ».', url: '/#voir-versions', tag: 'version-demande-' + s.id}
        : {title: 'Mise à jour de ' + s.nom + ' : toujours en cours', body: 'Claude Code l’a commencée ' + quandDit(su.at) + ' et n’a rien dit depuis' + (su.texte ? ' (« ' + TXT(su.texte, 120) + ' »)' : '') + '. Ouvre une session Claude Code et écris « mises à jour des agents ».', url: '/#voir-versions', tag: 'version-demande-' + s.id})
        .catch((e) => log('versions : notification non partie (' + TXT(e && e.message, 120) + ')'));
    }
  }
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
    return sources.map((s) => { const d = demandeVive(s), su = suiteDe(d); return d ? {id: s.id, nom: s.nom, depot: s.depot, installee: installee(s), demandee: d.version, at: d.at, ...(su ? {suite: su} : {})} : null; }).filter(Boolean);
  }
  async function tick() { await relancer().catch(() => {}); if (now() - (st.verifieLe || 0) < periode || pause()) return null; return verifier(); }
  function etat() {
    return {verifieLe: st.verifieLe || 0, agents: sources.map((s) => { const a = st.agents[s.id] || {}, i = installee(s);
      return {id: s.id, nom: s.nom, depot: s.depot, installee: i, derniere: a.derniere || null, le: a.le || '', url: a.url || 'https://github.com/' + s.depot + '/releases',
        notes: a.notes || [], nouvelles: (a.nouvelles || []).filter((x) => i && cmpVersion(x.version, i) > 0), aJour: !!(i && a.derniere && !a.erreur && cmpVersion(a.derniere, i) <= 0), erreur: a.erreur || '', verifieLe: a.verifieLe || 0,
        demande: ((d) => (d ? {version: d.version, at: d.at, suite: suiteDe(d)} : null))(demandeVive(s))}; })};
  }
  return {verifier, tick, etat, demander, demandes, suite};
}
