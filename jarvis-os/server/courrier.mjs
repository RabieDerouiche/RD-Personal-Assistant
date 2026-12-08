import crypto from 'node:crypto';
/* Routines de Grok Bot reprises (26/11/2026, sa décision par QCM : « JARVIS surveille ») : le courrier traité à son arrivée.
   Grok Bot s'arrête le 3/12/2026 et ses adresses de bots avec lui : plus de filtre Gmail vers un alias. Toutes les 5 minutes, JARVIS
   cherche dans sa boîte, sans IA, les mails des expéditeurs de l'onglet Expéditeurs de Pilotage dont l'urgence est « Immédiat »
   (Iris : courrier prioritaire ; Kairos : alertes de prix ; les factures sont à la note de frais, ailleurs), les met dans une file
   et réveille Hermes, qui les lit (courrier_a_traiter), les traite selon ses skills puis les marque traités (courrier_traite).
   Le réveil est un fichier que JARVIS touche (`reveil`) ; root le surveille et lance la routine « reveil » d'Hermes : rien de ce
   fichier n'est lu comme une consigne. Rien n'est envoyé, archivé ni marqué dans Gmail. */
const BOTS_SURVEILLES = ['iris', 'kairos'];
const low = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const clip = (s, n) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1) + '…' : t; };

/* les adresses et domaines d'une case « Adresse ou domaine » (« noreply@exemple.fr ; agence-exemple.com (filtre…) ») */
export function adressesDe(cellule) {
  const t = String(cellule || '').toLowerCase(), out = new Set();
  for (const m of t.matchAll(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/g)) out.add(m[0]);
  const sansMails = t.replace(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/g, ' ');
  for (const m of sansMails.matchAll(/(?<![\w@.-])([a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:fr|com|net|org|eu|io|ai|co|be|ch|de|uk|it|es))(?![\w.-])/g)) out.add(m[1]);
  return [...out].slice(0, 12);
}
/* les lignes surveillées : bot Iris ou Kairos, urgence « Immédiat… » */
export function surveilles(rows) {
  const hd = (rows[0] || []).map(low), iA = hd.findIndex((x) => x.startsWith('adresse')), iB = hd.indexOf('bot'), iU = hd.indexOf('urgence'), iQ = hd.indexOf('qui');
  if (iA < 0 || iB < 0 || iU < 0) return [];
  return rows.slice(1).filter((r) => BOTS_SURVEILLES.includes(low(r[iB])) && /^immediat/.test(low(r[iU]))).map((r) => ({qui: clip(r[iQ], 60), bot: low(r[iB]) === 'kairos' ? 'Kairos' : 'Iris', adresses: adressesDe(r[iA])})).filter((x) => x.adresses.length);
}

/* 8/12/2026 : « category:primary » ne ramenait rien dans sa boîte (onglets de Gmail coupés : 0 fil sur 10 jours, 42 sur 2 jours sans ce
   critère) ; rien n'entrait dans la file depuis le 26/11. La boîte principale = la boîte de réception moins les autres catégories. */
/* 0.186.0 : une boîte sans onglets n'a pas de catégorie du tout : `automatique` trie aussi par l'expéditeur, sans IA. Un mail de machine
   entre dans la file (il sera lu) mais n'éveille pas l'Assistant à lui seul. */
const AUTO_CAT = ['CATEGORY_PROMOTIONS', 'CATEGORY_SOCIAL', 'CATEGORY_UPDATES', 'CATEGORY_FORUMS'];
const AUTO_DE = /(^|[._+-])(no[-_.]?reply|do[-_.]?not[-_.]?reply|ne[-_.]?pas[-_.]?repondre|newsletters?|notifications?|mailer-daemon|postmaster|bounces?)([._+-]|$)/;
export const automatique = (m) => AUTO_DE.test(low((m && m.sender) || '').split('@')[0]) || (m && Array.isArray(m.labelIds) ? m.labelIds : []).some((e) => AUTO_CAT.includes(e));
export const COURRIER_TOUT_Q = 'in:inbox -category:promotions -category:social -category:updates -category:forums newer_than:2d -from:me', COURRIER_LOT_MS = 15 * 60e3, COURRIER_FILET_MS = 30 * 60e3;
/* 0.182.0 : `guet` branche le courrier sur le guetteur des mails (guetteur.mjs, une recherche d'identifiants toutes les 5 minutes) : il
   rend le compte de ses réveils (il monte dès qu'un fil est nouveau ou a bougé), ou null quand il ne sait pas (pas démarré, en erreur,
   en retard). Même compte qu'à la dernière recherche réussie : Gmail n'est pas interrogé (avant : deux recherches avec les messages à
   chaque passage, mail ou pas). Filet : une recherche au moins toutes les 30 minutes. Le réveil en lot ne dépend pas de la recherche. */
export function createCourrier({S, save, now = Date.now, chercher, lireExpediteurs, reveiller = () => {}, actif = () => true, log = () => {}, moi = () => '', tout = () => false, lotMs = COURRIER_LOT_MS, guet = null, filetMs = COURRIER_FILET_MS}) {
  let jetonVu, cherche = 0;
  const C = () => (S.courrier = S.courrier || {file: [], vus: [], depuis: 0, lu: 0, lignes: [], erreur: ''});
  let enCours = false;
  async function tic() {
    if (enCours || !actif()) return {nouveaux: 0};
    enCours = true;
    try {
      const c = C(), t = now();
      if (!c.depuis) { c.depuis = t; save(); }   /* premier passage : rien d'ancien, seulement ce qui arrive ensuite */
      if (!c.lignes.length || t - (c.lu || 0) > 30 * 60e3) { c.lignes = surveilles(await lireExpediteurs()); c.lu = t; }
      const toutes = c.lignes.flatMap((l) => l.adresses.map((a) => ({a, l}))).slice(0, 30), large = !!tout();
      if (!toutes.length && !large) { c.erreur = ''; save(); return {nouveaux: 0}; }
      let jeton = null; if (guet) { try { jeton = guet(); } catch { jeton = null; } }
      const fouille = jeton == null || jeton !== jetonVu || t - cherche >= filetMs;
      const q = 'newer_than:2d {' + toutes.map((x) => 'from:' + x.a).join(' ') + '}';
      const threads = fouille && toutes.length ? ((await chercher(q)) || {}).threads || [] : [], vus = new Set(c.vus), nouveaux = [];
      /* 0.94.0 : le fil est lu message par message. Avant, seul son DERNIER message comptait : un brouillon posé dans le fil (une réponse
         préparée par Hermes ou par JARVIS, modifiée ensuite) ou le message d'un tiers en copie cachait le mail de l'expéditeur surveillé,
         qui n'était alors jamais mis dans la file. Désormais : le plus récent message d'un expéditeur surveillé, pas encore vu ; un
         brouillon ne compte pas ; sa propre réponse envoyée APRÈS ce message veut toujours dire « déjà répondu » (rien dans la file). */
      const lui = low(moi() || ''), quand = (m) => +m.internalDate || Date.parse(m.date || '') || 0, etiq = (m) => (Array.isArray(m.labelIds) ? m.labelIds : []);
      const deLui = (m) => etiq(m).includes('SENT') || (!!lui && low(m.sender || '') === lui);
      for (const th of threads) {
        const ms = (th.messages || []).filter((m) => m && !etiq(m).includes('DRAFT'));
        const surv = (m) => { const de = low(m.sender || ''); return deLui(m) ? null : toutes.find((y) => de === y.a || de.endsWith('@' + y.a) || de.endsWith('.' + y.a)) || null; };
        const cands = ms.map((m) => ({m, x: surv(m), at: quand(m), id: String(m.id || '')})).filter((k) => k.x && k.id).sort((a, z) => a.at - z.at), k = cands[cands.length - 1];
        if (!k || vus.has(k.id) || k.at < c.depuis) continue;
        for (const o of cands) if (o.at >= c.depuis) vus.add(o.id);   /* un seul passage par fil : Hermes lit le fil entier */
        if (ms.some((m) => deLui(m) && quand(m) > k.at)) continue;    /* il a déjà répondu après ce message */
        nouveaux.push({id: k.id, fil: String(th.id || k.m.threadId || ''), at: k.at, de: clip(k.m.sender, 80), objet: clip(k.m.subject, 140), qui: k.x.l.qui, bot: k.x.l.bot, etat: 'a_traiter', recu: t, importance: 'immediat'});
      }
      /* 0.173.0 (sa demande du 7/12/2026 : « chaque mail reçu, il doit le traiter, préparer une réponse ou une action pour moi ») : avec
         « tout », chaque mail nouveau de la boîte principale (ni promotions, ni réseaux, ni notifications : la catégorie de Gmail) entre
         aussi dans la file, pour l'Assistant d'OpenBot. Rien d'ancien la première fois ; même règle de fil (brouillon ignoré, déjà répondu). */
      /* une requête changée repart de maintenant : sinon tout ce qu'elle trouve depuis l'ancien toutDepuis entrerait d'un coup (8/12/2026) */
      if (large && (!c.toutDepuis || c.toutQ !== COURRIER_TOUT_Q)) { c.toutDepuis = t; c.toutQ = COURRIER_TOUT_Q; }
      if (large && fouille) {
        const surv = (de) => toutes.some((y) => de === y.a || de.endsWith('@' + y.a) || de.endsWith('.' + y.a));
        for (const th of ((await chercher(COURRIER_TOUT_Q)) || {}).threads || []) {
          const ms = (th.messages || []).filter((m) => m && !etiq(m).includes('DRAFT'));
          const cands = ms.filter((m) => !deLui(m) && String(m.id || '')).map((m) => ({m, at: quand(m), id: String(m.id)})).sort((a, z) => a.at - z.at), k = cands[cands.length - 1];
          if (!k || vus.has(k.id) || k.at < c.toutDepuis || k.at < c.depuis || surv(low(k.m.sender || ''))) continue;
          for (const o of cands) if (o.at >= c.toutDepuis) vus.add(o.id);
          if (ms.some((m) => deLui(m) && quand(m) > k.at)) continue;
          nouveaux.push({id: k.id, fil: String(th.id || k.m.threadId || ''), at: k.at, de: clip(k.m.sender, 80), objet: clip(k.m.subject, 140), qui: '', bot: 'OpenBot', etat: 'a_traiter', recu: t, importance: 'normal', ...(automatique(k.m) ? {auto: true} : {})});
        }
      }
      if (fouille) { jetonVu = jeton; cherche = t; c.cherche = t; }   /* après les deux recherches : une erreur n'use pas le signal */
      c.vus = [...vus].slice(-600); c.file = c.file.concat(nouveaux).slice(-200); c.erreur = '';
      /* un « Immédiat » réveille tout de suite (et ce réveil prend aussi ce qui attend) ; les autres, en lot : un réveil au plus quand le plus
         ancien attend depuis lotMs, pour ne pas lancer un tour d'OpenBot (le forfait) par mail */
      const immediat = nouveaux.some((x) => x.importance === 'immediat'), lot = C().file.filter((x) => x.etat === 'a_traiter' && x.importance === 'normal' && !x.auto && x.recu > (c.lotReveil || 0));   /* 0.186.0 : un mail automatique n'ouvre pas un lot */
      if (immediat) { reveiller('courrier'); c.lotReveil = t; }
      else if (lot.length && t - Math.min(...lot.map((x) => x.recu)) >= lotMs) { reveiller('courrier-lot'); c.lotReveil = t; }
      save();
      return {nouveaux: nouveaux.length};
    } catch (e) { const c = C(); c.erreur = clip((e && e.message) || e, 160); save(); log('courrier : ' + c.erreur); return {nouveaux: 0, erreur: c.erreur}; }
    finally { enCours = false; }
  }
  const aTraiter = () => C().file.filter((x) => x.etat === 'a_traiter');
  function traite(id, resume) {
    const x = C().file.find((y) => y.id === String(id || ''));
    if (!x) return null;
    x.etat = 'traite'; x.resume = clip(resume, 300); x.traiteLe = now(); save(); return x;
  }
  let timer = null;
  const demarrer = (ms) => { if (!timer) { timer = setInterval(() => { tic().catch(() => {}); }, ms || 300e3); if (timer.unref) timer.unref(); } };
  return {tic, aTraiter, traite, demarrer, etat: () => ({...C(), file: C().file.slice(-30)})};
}

/* le réveil d'Hermes : JARVIS touche un fichier (contenu : la raison et l'heure, jamais lu comme une consigne) ; une fois par minute au plus */
export function createReveil({fichier, fs, now = Date.now, log = () => {}}) {
  let dernier = -Infinity, prevenu = false;
  return function reveiller(raison) {
    const t = now(); if (t - dernier < 60e3) return false;
    try { fs.writeFileSync(fichier, JSON.stringify({raison: String(raison || '').slice(0, 20), at: t}) + '\n'); dernier = t; return true; }
    catch (e) { if (!prevenu) { prevenu = true; log('réveil d’Hermes impossible (' + ((e && e.code) || e) + ') : ' + fichier); } return false; }
  };
}

/* 0.158.0 (sa décision du 3/12/2026 : la Veille, le Réveil et le Bilan passent d'Hermes à OpenBot) : réveiller la routine « Réveil »
   d'OpenBot par son webhook. Appel signé comme OpenBot le vérifie (src/main/webhook-security.ts, 0.82.0) : en-têtes
   X-OpenBot-Timestamp, X-OpenBot-Delivery-Id, X-OpenBot-Signature = « sha256= » + HMAC-SHA256 hexadécimal, clé = le secret tel
   quel, octets signés « horodatage.identifiant.corps ». Le corps ne porte que la raison (« courrier », « canal ») : jamais un mail,
   jamais un nom. L'adresse et le secret sont lus dans un fichier du serveur (`config()`, jamais dans le dépôt) ; sans lui, rien
   ne part. Au plus un réveil par minute, comme pour Hermes ; un échec est dit une fois dans le journal, sans le secret. */
/* 0.189.0 : le code de l'erreur du réseau (ECONNREFUSED, ENOTFOUND, CERT_HAS_EXPIRED…), cherché dans l'erreur et ses causes ;
   jamais le message, qui peut porter l'adresse du webhook. Le 8/12/2026, un Réveil n'est pas parti et le journal ne disait que « reseau ». */
const causeReseau = (e) => { for (let x = e, i = 0; x && i < 4; x = x.cause, i++) { if (typeof x.code === 'string' && /^[A-Z][A-Z0-9_]{2,40}$/.test(x.code)) return x.code; } return ''; };
/* un appel signé au webhook d'une routine d'OpenBot : Promise<{ok, code, detail?}> (code : le statut HTTP, « reseau » ou « delai » ;
   detail : le code de l'erreur du réseau quand il y en a un) */
/* 0.189.0 : l'hôte public des webhooks d'OpenBot coupe la poignée de main TLS environ une fois sur deux (mesuré le 8/12/2026 :
   10 ECONNRESET sur 20) et JARVIS n'essayait qu'une fois : un Réveil n'est pas parti. Une erreur du réseau se réessaie donc, après
   une pause, avec LE MÊME envoi (identifiant, horodatage, signature) pour qu'OpenBot reconnaisse un doublon si le premier était
   arrivé. Un délai dépassé ou un refus ne se réessaie pas : l'envoi a pu être reçu. */
export const OPENBOT_PAUSES = [1500, 4000, 9000, 15000];
export async function declencherOpenBot(c, type, data, {fetch: f = globalThis.fetch, now = Date.now, id = () => crypto.randomUUID(), delaiMs = 10000, pauses = OPENBOT_PAUSES, attendre = (ms) => new Promise((r) => setTimeout(r, ms))} = {}) {
  const t = now(), body = JSON.stringify({type, occurredAt: new Date(t).toISOString(), data});
  const ts = String(Math.floor(t / 1000)), d = id();
  const sig = 'sha256=' + crypto.createHmac('sha256', c.secret).update(ts + '.' + d + '.' + body).digest('hex');
  const un = async () => {
    const ac = new AbortController(), minuterie = setTimeout(() => ac.abort(), delaiMs);
    try {
      const r = await f(c.url, {method: 'POST', body, signal: ac.signal, redirect: 'error',
        headers: {'content-type': 'application/json', 'x-openbot-timestamp': ts, 'x-openbot-delivery-id': d, 'x-openbot-signature': sig}});
      return r && r.ok ? {ok: true} : {ok: false, code: String(r ? r.status : '?')};
    } catch (e) { if (e && e.name === 'AbortError') return {ok: false, code: 'delai'}; const k = causeReseau(e); return {ok: false, code: 'reseau', ...(k ? {detail: k} : {})}; } finally { clearTimeout(minuterie); }
  };
  let r = await un(), n = 1;
  for (const p of Array.isArray(pauses) ? pauses.slice(0, 5) : []) { if (r.ok || r.code !== 'reseau') break; await attendre(p); r = await un(); n++; }
  return n > 1 ? {...r, essais: n} : r;
}
export function createReveilOpenBot({config, fetch: f = globalThis.fetch, now = Date.now, id = () => crypto.randomUUID(), log = () => {}, delaiMs = 10000}) {
  let dernier = -Infinity, prevenu = '';
  const dire = (t) => { if (prevenu !== t) { prevenu = t; log(t); } };
  return function reveiller(raison) {
    const c = config(); if (!c) return false;
    const t = now(); if (t - dernier < 60e3) return false;
    dernier = t;
    declencherOpenBot(c, 'jarvis.reveil', {raison: String(raison || '').slice(0, 20)}, {fetch: f, now: () => t, id, delaiMs})
      .then((r) => { if (r.ok) prevenu = ''; else dire(/^\d|\?/.test(r.code) ? 'réveil d’OpenBot refusé (' + r.code + ')' : 'réveil d’OpenBot impossible (' + r.code + (r.detail ? ', ' + r.detail : '') + ')'); });
    return true;
  };
}
/* le fichier de réglage du réveil d'OpenBot : {url, secret} ; https seulement, secret au format d'OpenBot (whsec_…) ; relu s'il change */
export function lireReglageOpenBot(fs, fichier) {
  let st; try { st = fs.statSync(fichier); } catch { return null; }
  const cle = st.mtimeMs + ':' + st.size;
  if (lireReglageOpenBot.cache && lireReglageOpenBot.cache.cle === fichier + cle) return lireReglageOpenBot.cache.val;
  let val = null;
  try {
    const j = JSON.parse(fs.readFileSync(fichier, 'utf8')), u = new URL(String(j.url || ''));
    if (u.protocol === 'https:' && !u.username && !u.password && /^whsec_[A-Za-z0-9+/=_-]{20,200}$/.test(String(j.secret || ''))) val = {url: u.href, secret: String(j.secret)};
  } catch { val = null; }
  lireReglageOpenBot.cache = {cle: fichier + cle, val};
  return val;
}
