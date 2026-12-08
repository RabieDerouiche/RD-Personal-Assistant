/* 0.186.0 : la lecture économe de Pilotage, la même pour tout agent (OpenBot, Nod, Hermes, Claude, un autre demain).
   Le constat du 8/12/2026 : chaque passage d'un agent relisait les N dernières lignes d'un onglet, closes ou non (le Canal : presque
   toutes « Fait » ; les Dossiers clos ; des échéances passées), et ce texte restait dans sa conversation. L'économie se fait donc ICI,
   dans le serveur, pas dans la consigne de chaque agent : par défaut un onglet ne rend que ce qui est encore vivant.
   - Canal, Dossiers, Échéances : les lignes au statut clos (Fait, Clos, Annulé, Traité, Refusé, Transféré…) sont masquées et comptées ;
   - Échéances : triées par date, bornées à 60 jours (un retard reste ; ce qui est plus loin est compté) ;
   - `jours` : les N derniers jours (Journal ; Canal avec « tout ») ou les N prochains (Échéances) ; jamais une ligne ouverte masquée ;
   - `cherche` : les lignes qui contiennent ces mots, closes comprises (retrouver, pas tout relire) ;
   - `tout: true` : l'historique, comme avant ;
   - Routines et Textes des routines (ceux de Grok Bot, arrêté le 3/12/2026) : archivés, une phrase.
   Rien n'est effacé ni déplacé : le numéro de ligne « L<n> » reste celui du classeur (pilotage_modifier, canal_repondre, les renvois
   « Canal ligne 75 »). Fonctions pures : le serveur les appelle (pilLireTexte), `mesurer` compte ce que la lecture coûte, en nombres. */
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';

const low = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const clip = (s, n) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
const colL = (i) => { let s = ''; for (i += 1; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + (i - 1) % 26) + s; return s; };
const pl = (n, un, des) => n + ' ' + (n > 1 ? des : un);

/* le premier mot d'un statut, sans casse ni accent : « Transféré : Ulysse » est clos, « Faits divers » ne l'est pas */
const CLOS = new Set('fait faite clos close cloture cloturee annule annulee refuse refusee traite traitee termine terminee abandonne abandonnee transfere transferee archive archivee regle reglee'.split(' '));
export const estClos = (statut) => CLOS.has(low(statut).split(/[^a-z]/)[0] || '');
/* le jour d'une case « 08/12/2026 », « 08/12/2026 09:15 » ou « 2026-12-08 » (en jours depuis 1970), ou null */
export function jourDe(v) {
  const s = String(v ?? '').trim(); let m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?!\d)/), y, mo, d;
  if (m) { d = +m[1]; mo = +m[2]; y = +m[3]; } else if ((m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?!\d)/))) { y = +m[1]; mo = +m[2]; d = +m[3]; } else return null;
  return mo >= 1 && mo <= 12 && d >= 1 && d <= 31 ? Math.floor(Date.UTC(y, mo - 1, d) / 864e5) : null;
}
/* le cycle de vie d'un onglet : la colonne du statut, celle de la date, l'horizon (jours à venir rendus par défaut), le tri par date */
export const VIE = {
  Canal: {statut: 'statut', date: 'date'},
  Dossiers: {statut: 'statut'},
  'Échéances': {statut: 'statut', date: 'date', horizon: 60, tri: true},
  Journal: {date: 'date et heure'},
};
export const ARCHIVES = {
  Routines: 'les routines de Grok Bot, arrêté le 3/12/2026 ; les routines d’aujourd’hui sont tenues par JARVIS',
  'Textes des routines': 'les consignes des routines de Grok Bot, arrêté le 3/12/2026',
};
export const ENTETES = {'À toi': 3, Prix: 3};
const borne = (v, min, max, defaut) => Math.max(min, Math.min(max, Math.round(+v || defaut)));

/* un onglet (ses lignes, en-têtes en tête) en texte : {texte, total, vues, clos, loin, vieux} */
export function vue(rows, {onglet, l0 = 1, dernieres, tout = false, cherche = '', jours = 0, auj, celluleMax = 600, max = 0} = {}) {
  const hd = ((rows || [])[0] || []).map((x) => String(x ?? '').trim());
  if (!hd.some(Boolean)) return {texte: 'Onglet ' + onglet + ' : vide.', total: 0, vues: 0, clos: 0, loin: 0, vieux: 0};
  const n = borne(dernieres, 1, 200, 40), v = VIE[onglet] || {}, h = hd.map(low), nj = Math.max(0, Math.min(4000, Math.round(+jours || 0)));
  const iS = v.statut ? h.indexOf(v.statut) : -1, iD = v.date ? (h.indexOf(v.date) >= 0 ? h.indexOf(v.date) : h.findIndex((x) => x.startsWith(v.date))) : -1;
  const toutes = rows.slice(1).map((r, k) => ({l: l0 + 1 + k, r: r || []})).filter((x) => x.r.some((c) => String(c ?? '').trim()));
  const mots = low(cherche).split(/\s+/).filter((m) => m.length >= 2).slice(0, 6), historique = tout === true || mots.length > 0;
  const lignes = (n2) => pl(n2, 'ligne', 'lignes');
  if (ARCHIVES[onglet] && !historique) return {texte: 'Onglet ' + onglet + ' : archivé (' + ARCHIVES[onglet] + '). ' + lignes(toutes.length) + ' gardées : « tout: true » pour les lire.', total: toutes.length, vues: 0, clos: toutes.length, loin: 0, vieux: 0};
  let l = toutes, clos = 0, loin = 0, vieux = 0; const J = jourDe(auj), dits = [];
  if (mots.length) { l = l.filter((x) => { const t = low(x.r.join(' ')); return mots.every((m) => t.includes(m)); }); dits.push('qui contiennent « ' + mots.join(' ') + ' »'); }
  if (!historique && iS >= 0) { const a = l.filter((x) => !estClos(x.r[iS])); clos = l.length - a.length; l = a; }
  if (iD >= 0 && J != null) {
    const jour = (x) => jourDe(x.r[iD]);
    if (v.horizon && !historique) {
      const hz = nj || v.horizon, a = l.filter((x) => { const j = jour(x); return j == null || j <= J + hz; }); loin = l.length - a.length; l = a;
      if (v.tri) l = l.map((x, k) => ({x, k, j: jour(x)})).sort((a2, z) => (a2.j ?? Infinity) - (z.j ?? Infinity) || a2.k - z.k).map((y) => y.x);
      if (loin) dits.push(loin + ' au-delà de ' + hz + ' jours : « jours: 400 » pour les voir');
    } else if (nj && !v.horizon && (historique || iS < 0)) {   /* une ligne encore ouverte reste, quel que soit son âge */
      const a = l.filter((x) => { const j = jour(x); return j == null || j > J - nj; }); vieux = l.length - a.length; l = a;
      if (vieux) dits.push(vieux + ' plus ancienne' + (vieux > 1 ? 's' : '') + ' que ' + nj + ' jours');
    }
  }
  if (clos) dits.splice(mots.length ? 1 : 0, 0, clos + ' close' + (clos > 1 ? 's' : '') + ' masquée' + (clos > 1 ? 's' : '') + ' : « tout: true » pour l’historique, « cherche » pour retrouver une ligne');
  /* `max` : le texte doit tenir dans ce nombre de caractères. On enlève alors les lignes les plus anciennes (les plus lointaines pour des
     échéances), jamais les plus récentes : avant, le serveur coupait le texte par la fin et perdait justement celles-là. */
  const triees = !!(v.tri && v.horizon && !historique && iD >= 0 && J != null), budget = Math.max(0, Math.round(+max || 0));
  const ligne = (x) => '\nL' + x.l + ' | ' + x.r.map((c, i) => (String(c ?? '').trim() ? (hd[i] || 'colonne ' + colL(i)) + ': ' + clip(c, celluleMax) : '')).filter(Boolean).join(' | ');
  let vues = triees ? l.slice(0, n) : l.slice(-n), serre = false; const textes = vues.map(ligne);
  const entete = () => {
    const coupe = l.length - vues.length, d = dits.slice(); let suite = '';
    if (!d.length && !((triees || serre) && coupe)) suite = coupe ? ', les ' + vues.length + ' dernières ici' : '';
    else { if (coupe) d.push(coupe + (triees ? ' autres plus tard' : ' autres plus anciennes')); suite = ', ' + (vues.length || 'aucune') + ' ici (' + d.join(' ; ') + ')'; }
    return 'Onglet ' + onglet + ' : ' + lignes(toutes.length) + suite + '. Colonnes : ' + hd.filter(Boolean).join(' | ');
  };
  if (budget) while (vues.length > 1 && (entete() + textes.join('')).length > budget) { serre = true; if (triees) { vues = vues.slice(0, -1); textes.pop(); } else { vues = vues.slice(1); textes.shift(); } }
  const texte = entete() + textes.join('');
  return {texte, total: toutes.length, vues: vues.length, clos, loin, vieux};
}

/* ce que lisait chaque routine d'OpenBot avant la 0.186.0, et ce qu'elle lit depuis (sa consigne) ; `fois` : passages par semaine */
export const LECTURES = [
  {routine: 'veille-du-matin', fois: 7, onglet: 'Journal', avant: {tout: true, dernieres: 60}, apres: {jours: 7}},
  {routine: 'veille-du-matin', fois: 7, onglet: 'Dossiers', avant: {tout: true}, apres: null},   /* depuis la 0.185.0 (les sujets), la Veille ne lit plus cet onglet : sujets_lire, non compté ici */
  {routine: 'veille-du-matin', fois: 7, onglet: 'Échéances', avant: {tout: true}, apres: {jours: 7}},
  {routine: 'veille-du-matin', fois: 7, onglet: 'À toi', avant: {tout: true}, apres: {}},
  {routine: 'veille-du-matin', fois: 7, onglet: 'Tâches', avant: {tout: true}, apres: {}},
  {routine: 'reveil', fois: 28, onglet: 'Canal', avant: {tout: true, dernieres: 60}, apres: {}},
  {routine: 'bilan-hebdo', fois: 1, onglet: 'Journal', avant: {tout: true, dernieres: 200}, apres: null},   /* depuis la 0.193.0, le Bilan ne lit plus Pilotage : JARVIS calcule son tableau (assistant_bilan) */
  {routine: 'bilan-hebdo', fois: 1, onglet: 'Routines', avant: {tout: true}, apres: null},
  {routine: 'bilan-hebdo', fois: 1, onglet: 'Canal', avant: {tout: true, dernieres: 60}, apres: null},
];
/* la mesure : pour chaque lecture, les caractères rendus avant et après (plafond du serveur compris). Des nombres et des noms d'onglets
   seulement : jamais une case. `lire(onglet)` rend les lignes de l'onglet, en-têtes en tête. */
export function mesurer(lire, {auj, texteMax = 24000, celluleMax = 600} = {}) {
  const lectures = LECTURES.map((x) => {
    const rows = lire(x.onglet) || [], o = {onglet: x.onglet, l0: ENTETES[x.onglet] || 1, auj, celluleMax};
    const a = vue(rows, {...o, ...x.avant}), z = x.apres ? vue(rows, {...o, ...x.apres, max: texteMax}) : {texte: '', vues: 0};
    return {routine: x.routine, onglet: x.onglet, fois: x.fois, lignes: a.total, rendues: z.vues, avant: Math.min(a.texte.length, texteMax), apres: Math.min(z.texte.length, texteMax)};
  });
  const somme = (k, f) => lectures.reduce((s, x) => s + x[k] * (f ? x.fois : 1), 0);
  return {lectures, total: {avant: somme('avant'), apres: somme('apres')}, semaine: {avant: somme('avant', true), apres: somme('apres', true)}};
}

/* node jarvis-os/server/pilotage-vues.mjs mesurer <pilotage.json> [aaaa-mm-jj] : le tableau de la mesure (lecture seule, des nombres) */
if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1]) && process.argv[2] === 'mesurer') {
  const {lireMagasin, grille} = await import('./pilotage-local.mjs');
  const store = lireMagasin(process.argv[3]), auj = process.argv[4] || new Intl.DateTimeFormat('en-CA', {timeZone: 'Europe/Paris'}).format(new Date());
  const m = mesurer((nom) => (grille(store, nom) || []).slice((ENTETES[nom] || 1) - 1), {auj});
  console.log('routine | onglet | lignes | rendues | caractères avant | après');
  for (const x of m.lectures) console.log([x.routine, x.onglet, x.lignes, x.rendues, x.avant, x.apres].join(' | '));
  const j = (c) => Math.round(c / 3.5);
  console.log('un passage de chaque : ' + m.total.avant + ' → ' + m.total.apres + ' caractères');
  console.log('par semaine (Veille 7, Réveil 28, Bilan 1) : ' + m.semaine.avant + ' → ' + m.semaine.apres + ' caractères, soit environ ' + j(m.semaine.avant) + ' → ' + j(m.semaine.apres) + ' jetons entrés dans la conversation');
}
