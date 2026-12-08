/* JARVIS OS 0.193.0 : le tableau du Bilan de la semaine, calculé SANS IA (passe du 8/12/2026 sur les routines : le comptage du Bilan
   se couvre entièrement par du code ; ses propositions, non).
   Avant : l'Assistant d'OpenBot déduisait les passages attendus d'une liste écrite dans sa consigne (fausse : la Veille IA « le lundi »
   alors qu'elle tourne tous les 3 jours, « Jeux : prix ailleurs » absente) et comptait les lignes du Journal. Ici : les passages attendus
   viennent des horaires réels (forme fermée d'OpenBot, cron de Nod), les pauses viennent de l'histoire que JARVIS tient, et un passage
   n'est jamais dit « manqué » quand on ne sait pas (pause dont l'heure est incertaine, jour pas observé en entier, Nod injoignable).
   L'Assistant ne garde que le jugement : ce qu'il propose pour une routine en échec, l'amélioration de la semaine.
   Module pur : aucune lecture, aucun réseau. */

const FMT = new Intl.DateTimeFormat('en-GB', {timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short', hourCycle: 'h23'});
const JS = {Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6};
const JOURS_FR = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
export const MINUTE = 60e3, JOUR = 86400e3;

/* l'heure de Paris d'un instant : {ymd, an, mois, j, h, mi, hm, js (0 = dimanche)} */
export function parisDe(t) {
  const p = {}; for (const x of FMT.formatToParts(new Date(t))) p[x.type] = x.value;
  const h = Number(p.hour) % 24;
  return {ymd: p.year + '-' + p.month + '-' + p.day, an: +p.year, mois: +p.month, j: +p.day, h, mi: +p.minute, hm: String(h).padStart(2, '0') + ':' + p.minute, js: JS[p.weekday]};
}
/* minuit à Paris du jour `ymd` (heure d'hiver ou d'été) */
export function debutJour(ymd) {
  const base = Date.parse(ymd + 'T00:00:00Z');
  for (const dec of [-60, -120, 0]) { const t = base + dec * MINUTE, p = parisDe(t); if (p.ymd === ymd && p.hm === '00:00') return t; }
  return base - 60 * MINUTE;
}
/* les `n` derniers jours de Paris, aujourd'hui compris, du plus ancien au plus récent */
export function joursFenetre(maintenant, n = 7) {
  const out = []; let t = maintenant;
  for (let i = 0; i < n; i++) { out.unshift(parisDe(t).ymd); t = debutJour(parisDe(t).ymd) - 6 * 3600e3; }
  return out;
}
export const jourDit = (ymd) => { const t = debutJour(ymd) + 12 * 3600e3, p = parisDe(t); return JOURS_FR[p.js] + ' ' + p.j; };
export const heureDite = (hm) => { const [h, m] = String(hm).split(':').map(Number); return h + ' h' + (m ? ' ' + String(m).padStart(2, '0') : ''); };

/* ---------- cron à 5 champs (minute heure jour mois jour-de-semaine), heure de Paris ---------- */
function champ(s, min, max) {
  if (s === '*') return null;
  const ok = new Set();
  for (const part of String(s).split(',')) {
    const m = /^(\*|\d+)(?:-(\d+))?(?:\/(\d+))?$/.exec(part); if (!m) return undefined;
    const a = m[1] === '*' ? min : +m[1], b = m[2] !== undefined ? +m[2] : (m[1] === '*' || m[3] ? max : a), pas = m[3] ? +m[3] : 1;
    if (!(a >= min && b <= max && a <= b && pas >= 1)) return undefined;
    for (let v = a; v <= b; v += pas) ok.add(v === 7 && max === 7 ? 0 : v);
  }
  return ok;
}
/* le cron lu : {m, h, dom, mois, dow} (null = tous) ou null s'il est illisible */
export function lireCron(cron) {
  const f = String(cron || '').trim().split(/\s+/); if (f.length !== 5) return null;
  const c = {m: champ(f[0], 0, 59), h: champ(f[1], 0, 23), dom: champ(f[2], 1, 31), mois: champ(f[3], 1, 12), dow: champ(f[4], 0, 7)};
  return Object.values(c).some((v) => v === undefined) ? null : c;
}
/* tombe-t-il à cette minute ? (jour du mois ET jour de semaine restreints : l'un OU l'autre, comme cron) */
export function cronTombe(c, p) {
  if (!c) return false;
  const has = (s, v) => s === null || s.has(v);
  if (!has(c.m, p.mi) || !has(c.h, p.h) || !has(c.mois, p.mois)) return false;
  if (c.dom !== null && c.dow !== null) return c.dom.has(p.j) || c.dow.has(p.js);
  return has(c.dom, p.j) && has(c.dow, p.js);
}

/* ---------- l'état d'une routine à un instant, d'après son histoire ----------
   histoire = [{de, a, cle, avant, apres}] dans l'ordre : `cle` passée de `avant` à `apres` entre `de` et `a` (de = a quand l'heure est
   sûre : un geste fait dans JARVIS ; de < a quand JARVIS l'a vu en relevant l'état : le changement a eu lieu entre deux relevés).
   Rend la valeur, ou `undefined` quand l'instant tombe dans un intervalle incertain (on ne sait pas : rien n'est attendu). */
export function valeurA(histoire, cle, t, actuelle) {
  const ev = (Array.isArray(histoire) ? histoire : []).filter((e) => e && e.cle === cle && Number.isFinite(e.a));
  for (const e of ev) { const de = Number.isFinite(e.de) ? e.de : e.a; if (t > de && t < e.a) return undefined; }
  let dernier = null; for (const e of ev) if (e.a <= t) dernier = e;
  if (dernier) return dernier.apres;
  const suivant = ev.find((e) => (Number.isFinite(e.de) ? e.de : e.a) >= t);
  return suivant ? suivant.avant : actuelle;
}

/* les passages attendus de la fenêtre, par jour : seulement les jours observés EN ENTIER (minuit après `observe`) et, pour aujourd'hui,
   jusqu'à `jusqua`. tombe(t, p) dit si l'horaire en vigueur à t tombe (false, ou undefined = on ne sait pas). Rend
   {jours: {ymd: [instants]}, depuis: ymd | null (premier jour jugé)} */
export function attendus({jours, observe, jusqua, tombe}) {
  const out = {}; let depuis = null;
  for (const ymd of jours) {
    const d0 = debutJour(ymd); if (!Number.isFinite(observe) || d0 < observe) continue;
    if (!depuis) depuis = ymd;
    const l = [];
    for (let t = d0; t < d0 + 25 * 3600e3 && t <= jusqua; t += MINUTE) { const p = parisDe(t); if (p.ymd !== ymd) break; if (tombe(t, p) === true) l.push(t); }
    out[ymd] = l;
  }
  return {jours: out, depuis};
}

/* ---------- les lignes de Pilotage ---------- */
const plat = (x) => String(x ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
const clip = (x, n) => String(x ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
/* « 08/12/2026 07:41 » ou « 08/12/2026 » → AAAA-MM-JJ */
export const ymdDeCase = (v) => { const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(String(v ?? '').trim()); return m ? m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0') : null; };
const REPERES = /alerte|un outil a refuse|non controle/;
/* Journal (lignes brutes, en-têtes en première ligne) : les alertes de la fenêtre (Type ALERTE, ou un Détail qui dit qu'un outil a refusé
   ou que rien n'a été contrôlé) : [{ymd, bot, sujet}] ; null si l'onglet est illisible */
export function alertesJournal(rows, jours) {
  const hd = ((rows || [])[0] || []).map(plat), iD = hd.indexOf('date et heure'), iB = hd.indexOf('bot'), iT = hd.indexOf('type'), iS = hd.indexOf('sujet'), iX = hd.indexOf('detail');
  if (iD < 0 || iT < 0) return null;
  const J = new Set(jours);
  return (rows || []).slice(1).filter((r) => Array.isArray(r) && J.has(ymdDeCase(r[iD])) && (plat(r[iT]) === 'alerte' || REPERES.test(plat(iX >= 0 ? r[iX] : ''))))
    .map((r) => ({ymd: ymdDeCase(r[iD]), bot: clip(iB >= 0 ? r[iB] : '', 30), sujet: clip(iS >= 0 ? r[iS] : '', 60)}));
}
/* Canal : les lignes « À faire » pour ces noms, écrites il y a plus de `jours` jours : [{ymd, pour, type}] ; null si illisible */
export function canalEnRetard(rows, noms, aujYmd, jours = 3) {
  const hd = ((rows || [])[0] || []).map(plat), iD = hd.indexOf('date'), iP = hd.indexOf('pour'), iS = hd.indexOf('statut'), iT = hd.indexOf('type');
  if (iD < 0 || iP < 0 || iS < 0) return null;
  const N = new Set((noms || []).map(plat)), limite = new Date(Date.parse(aujYmd + 'T12:00:00Z') - jours * JOUR).toISOString().slice(0, 10);
  return (rows || []).slice(1).filter((r) => Array.isArray(r) && N.has(plat(r[iP])) && ['a faire', ''].includes(plat(r[iS])) && r.some((c) => String(c ?? '').trim()))
    .map((r) => ({ymd: ymdDeCase(r[iD]), pour: clip(r[iP], 20), type: clip(iT >= 0 ? r[iT] : '', 30)})).filter((x) => x.ymd && x.ymd < limite);
}

/* ---------- le texte rendu à l'Assistant ----------
   lignes = [{ok: bool | null, pause: bool, texte}] (ok null = on ne sait pas) ; le reste : déjà calculé */
export function tableauTexte({routines = [], alertes = null, canal = null, depuis = null, fenetre = 7}) {
  const sym = (l) => (l.pause ? '⏸️' : l.ok === true ? '✅' : '⚠️');
  const out = ['Tableau de la semaine, calculé par JARVIS sans IA (' + fenetre + ' derniers jours'
    + (depuis ? ' ; passages manqués jugés depuis le ' + jourDit(depuis) : ' ; passages manqués pas encore jugés : JARVIS observe les horaires depuis moins d’un jour entier') + ') :'];
  for (const l of routines) out.push(sym(l) + ' ' + l.texte);
  if (alertes === null) out.push('⚠️ Journal illisible : alertes non relues.');
  else if (alertes.length) out.push('⚠️ Alertes au Journal : ' + alertes.length + ' (' + alertes.slice(0, 4).map((a) => jourDit(a.ymd) + ', ' + (a.bot || '?') + (a.sujet ? ', « ' + a.sujet + ' »' : '')).join(' ; ') + (alertes.length > 4 ? ' ; …' : '') + ').');
  else out.push('✅ Aucune alerte au Journal.');
  if (canal === null) out.push('⚠️ Canal illisible : lignes en attente non relues.');
  else if (canal.length) out.push('⚠️ Canal : ' + canal.length + ' ligne' + (canal.length > 1 ? 's' : '') + ' « À faire » pour toi depuis plus de 3 jours (' + canal.slice(0, 4).map((c) => jourDit(c.ymd) + ', ' + c.pour + (c.type ? ' ' + c.type : '')).join(' ; ') + (canal.length > 4 ? ' ; …' : '') + ').');
  else out.push('✅ Canal : rien pour toi en attente depuis plus de 3 jours.');
  return out.join('\n');
}
