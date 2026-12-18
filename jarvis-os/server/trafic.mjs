/* JARVIS OS 0.150.0 : alertes trafic Île-de-France (Tram T13 + RER A) via l'API officielle PRIM IDFM, zéro IA.
   - Un seul hôte HTTPS (https://prim.iledefrance-mobilites.fr), redirections HTTP refusées (redirect: 'manual').
   - Clé PRIM lue dans un fichier dédié en 0600 (lien symbolique et droits trop larges refusés, rechargée si mtimeMs change),
     jamais journalisée ni exposée dans aucune réponse, erreur, santé ou fichier d'état.
   - Classification déterministe (zéro IA) des perturbations majeures actives (NO_SERVICE, REDUCED_SERVICE, SIGNIFICANT_DELAYS,
     ou sévérité bloquante/interrompue/très perturbée ; future/past, INFORMATION et bruit ascenseur/escalator/accessibilité exclus).
   - Filtrage sur les jours « sur site » via la source unique JOURS (agenda « Présence », fériés et corrections jours.json),
     uniquement sur les créneaux trajet Europe/Paris : matin 06:30–09:30 (matin === 'S') et soir 16:30–20:00 (apresMidi === 'S').
   - Déduplication persistée dans trafic.json (0600, écriture atomique, rétention 7 jours) : une notification par nouvel incident majeur,
     jamais re-notifié si le texte change ou après un redémarrage.
   - Contrôle manuel (POST /api/trafic/verifier) : interroge PRIM aussitôt, met à jour l'état, n'envoie pas de notification push. */
import {createPassages} from './passages.mjs';
import crypto from 'node:crypto';
import fs from 'node:fs';
import {paris, parisMs} from './notify.mjs';

export const HOTE_PRIM = 'https://prim.iledefrance-mobilites.fr';

export const LIGNES_DEFAUT = [
  {code: 'T13', nom: 'Tram T13', id: 'line:IDFM:C02344'},
  {code: 'RERA', nom: 'RER A', id: 'line:IDFM:C01742'}
];

export const CRENEAUX_DEFAUT = {
  matin: ['06:30', '09:30'],
  soir: ['16:30', '20:00']
};

const EFFETS_MAJEURS = new Set(['NO_SERVICE', 'REDUCED_SERVICE', 'SIGNIFICANT_DELAYS']);
const EFFETS_EXCLUS = new Set(['INFORMATION', 'ADDITIONAL_SERVICE', 'STOP_MOVED', 'UNKNOWN_EFFECT', 'OTHER_EFFECT']);
const RE_BLOQUANT = /bloqu|interromp|tr[eè]s\s+perturb/i;
const RE_EQUIPEMENT = /ascenseur|escalator|accessibilit/i;
const RETENTION_MS = 7 * 86400 * 1000;
const POLL_DEFAUT_MS = 5 * 60 * 1000;
const TIMEOUT_DEFAUT_MS = 8000;
const MAX_HISTORIQUE = 30;

const ENTITES = {
  nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'",
  rsquo: '’', lsquo: '‘', laquo: '«', raquo: '»', ndash: '–', mdash: '—', hellip: '…',
  eacute: 'é', egrave: 'è', ecirc: 'ê', euml: 'ë', agrave: 'à', acirc: 'â',
  ccedil: 'ç', icirc: 'î', iuml: 'ï', ocirc: 'ô', ugrave: 'ù', ucirc: 'û', oelig: 'œ',
  Eacute: 'É', Egrave: 'È', Ecirc: 'Ê', Agrave: 'À', Ccedil: 'Ç', OElig: 'Œ'
};

export function validerBaseUrl(url) {
  let u;
  try { u = new URL(String(url || '').trim()); } catch { return {ok: false, erreur: 'Adresse PRIM invalide.'}; }
  if (u.username || u.password) return {ok: false, erreur: 'Identifiants refusés dans l’adresse PRIM.'};
  const local = u.hostname === '127.0.0.1' || u.hostname === 'localhost';
  if (u.protocol !== 'https:' && !(u.protocol === 'http:' && local)) return {ok: false, erreur: 'Adresse PRIM non HTTPS refusée.'};
  return {ok: true, origin: u.origin};
}

export function lireCleFichier(p) {
  const chemin = String(p || '').trim();
  if (!chemin) return {ok: false, etat: 'absente', cle: '', mtimeMs: 0, size: 0};
  let st;
  try { st = fs.lstatSync(chemin); }
  catch (e) { return {ok: false, etat: e && e.code === 'ENOENT' ? 'absente' : 'illisible', cle: '', mtimeMs: 0, size: 0}; }
  if (st.isSymbolicLink()) return {ok: false, etat: 'lien_refuse', cle: '', mtimeMs: st.mtimeMs, size: st.size};
  if (!st.isFile()) return {ok: false, etat: 'illisible', cle: '', mtimeMs: st.mtimeMs, size: st.size};
  if ((st.mode & 0o077) !== 0) return {ok: false, etat: 'droits_trop_larges', cle: '', mtimeMs: st.mtimeMs, size: st.size};
  try {
    const raw = fs.readFileSync(chemin, 'utf8');
    const ligne = raw.split(/\r?\n/).map((x) => x.trim()).find(Boolean) || '';
    if (!ligne) return {ok: false, etat: 'absente', cle: '', mtimeMs: st.mtimeMs, size: st.size};
    return {ok: true, etat: 'ok', cle: ligne, mtimeMs: st.mtimeMs, size: st.size};
  } catch {
    return {ok: false, etat: 'illisible', cle: '', mtimeMs: st.mtimeMs, size: st.size};
  }
}

export function nettoyerHtml(s, max = 500) {
  let t = String(s ?? '');
  t = t.replace(/<br\s*\/?>/gi, ' ').replace(/<\/(?:p|div|li|tr|h[1-6])>/gi, ' ').replace(/<[^>]+>/g, ' ');
  t = t.replace(/&(?:#x([0-9a-f]+)|#(\d+)|([a-zA-Z]+));/g, (m, hex, dec, nom) => {
    if (hex) { const c = parseInt(hex, 16); return c >= 32 && c <= 0x10ffff ? String.fromCodePoint(c) : ' '; }
    if (dec) { const c = parseInt(dec, 10); return c >= 32 && c <= 0x10ffff ? String.fromCodePoint(c) : ' '; }
    return Object.prototype.hasOwnProperty.call(ENTITES, nom) ? ENTITES[nom] : m;
  });
  t = t.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
  if (max > 1 && t.length > max) return t.slice(0, max - 1).trimEnd() + '…';
  return t;
}

export function dateNavitiaMs(s) {
  const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z|[+-]\d{2}:?\d{2})?$/.exec(String(s || '').trim());
  if (!m) return NaN;
  const [, y, mo, d, h, mi, se, tz] = m;
  if (tz === 'Z') return Date.UTC(+y, +mo - 1, +d, +h, +mi, +se);
  if (tz) {
    const z = tz.includes(':') ? tz : tz.slice(0, 3) + ':' + tz.slice(3);
    return Date.parse(`${y}-${mo}-${d}T${h}:${mi}:${se}${z}`);
  }
  return parisMs(`${y}-${mo}-${d}`, `${h}:${mi}`) + (+se) * 1000;
}

export function extraireTextes(d) {
  const msgs = Array.isArray(d && d.messages) ? d.messages.filter((m) => m && typeof m.text === 'string' && m.text.trim()) : [];
  const typesDe = (m) => (Array.isArray(m.channel && m.channel.types) ? m.channel.types.map((x) => String(x).toLowerCase()) : []);
  const nomDe = (m) => String((m.channel && (m.channel.name || m.channel.id)) || '').toLowerCase();
  const estTitre = (m) => typesDe(m).includes('title') || /^titre$/.test(nomDe(m));
  const msgTitre = msgs.find(estTitre) || null;
  const msgCorps = msgs.find((m) => !estTitre(m) && typesDe(m).some((t) => t === 'web' || t === 'notification'))
    || msgs.find((m) => m !== msgTitre)
    || msgTitre;
  let titre = msgTitre ? nettoyerHtml(msgTitre.text, 200) : '';
  let message = msgCorps ? nettoyerHtml(msgCorps.text, 500) : '';
  if (!titre && message) {
    const m = /^(.+?[.!?])(?:\s|$)/.exec(message);
    titre = nettoyerHtml(m ? m[1] : message, 140);
  }
  if (!message && titre) message = titre;
  if (!titre) titre = nettoyerHtml((d && d.severity && d.severity.name) || (d && d.cause) || 'Perturbation', 120);
  return {titre, message};
}

export function estDuJour(x, nowMs = Date.now()) {
  if (!x || typeof x !== 'object') return false;
  const auj = paris(new Date(nowMs)).ymd;
  let debut = x.debut || null, fin = x.fin || null;
  if (!debut && Array.isArray(x.application_periods) && x.application_periods.length) {
    const p = x.application_periods.find((q) => {
      if (!q || typeof q !== 'object') return false;
      const b = q.begin ? dateNavitiaMs(q.begin) : NaN, e = q.end ? dateNavitiaMs(q.end) : NaN;
      return (isNaN(b) || nowMs >= b) && (isNaN(e) || nowMs <= e);
    }) || x.application_periods[0];
    if (p) { debut = p.begin || null; fin = p.end || null; }
  }
  const tB = debut ? dateNavitiaMs(debut) : NaN;
  const tE = fin ? dateNavitiaMs(fin) : NaN;
  if (!isNaN(tB)) {
    const ymdB = paris(new Date(tB)).ymd;
    if (ymdB === auj) return true;
    if (ymdB > auj) return false;
    if (!isNaN(tE)) {
      const ymdE = paris(new Date(tE)).ymd;
      if (tE - tB <= 24 * 3600 * 1000 && ymdE === auj && nowMs <= tE) return true;
    }
    return false;
  }
  if (!isNaN(tE)) return paris(new Date(tE)).ymd === auj;
  const upd = x.updated_at || x.updatedAt;
  if (upd) {
    const tU = dateNavitiaMs(upd);
    if (!isNaN(tU)) return paris(new Date(tU)).ymd === auj;
  }
  if (Number.isFinite(x.notifieA)) return paris(new Date(x.notifieA)).ymd === auj;
  return false;
}

export function estActive(d, nowMs = Date.now()) {
  if (!d || typeof d !== 'object') return false;
  const st = String(d.status || '').trim().toLowerCase();
  if (st) return st === 'active';
  const periods = Array.isArray(d.application_periods) ? d.application_periods : [];
  if (!periods.length) return false;
  return periods.some((p) => {
    if (!p || typeof p !== 'object') return false;
    const b = p.begin ? dateNavitiaMs(p.begin) : NaN;
    const e = p.end ? dateNavitiaMs(p.end) : NaN;
    if (isNaN(b) && isNaN(e)) return false;
    if (!isNaN(b) && nowMs < b) return false;
    if (!isNaN(e) && nowMs > e) return false;
    return true;
  });
}

export function estMajeure(d, nowMs = Date.now()) {
  if (!estActive(d, nowMs)) return false;
  const sev = (d && d.severity && typeof d.severity === 'object') ? d.severity : {};
  const eff = String(sev.effect || '').trim().toUpperCase().replace(/\s+/g, '_');
  const sevName = String(sev.name || '').trim();
  const {titre} = extraireTextes(d);
  const meta = [
    Array.isArray(d.tags) ? d.tags.join(' ') : '',
    String(d.cause || ''),
    String(d.category || ''),
    sevName,
    titre
  ].join(' ');
  if (RE_EQUIPEMENT.test(meta) && eff !== 'NO_SERVICE' && eff !== 'REDUCED_SERVICE') return false;
  if (EFFETS_MAJEURS.has(eff)) return true;
  if (EFFETS_EXCLUS.has(eff)) return RE_BLOQUANT.test(sevName);
  return RE_BLOQUANT.test(sevName);
}

// Les gares nommées par un incident (arrêts ou zones d'arrêt), sans doublon, dix au plus.
export function garesTouchees(d) {
  const noms = [];
  for (const o of Array.isArray(d && d.impacted_objects) ? d.impacted_objects : []) {
    const pt = o && o.pt_object;
    if (!pt || !['stop_area', 'stop_point'].includes(pt.embedded_type)) continue;
    const nom = nettoyerHtml(pt.name || '', 120);
    if (nom && !noms.includes(nom)) noms.push(nom);
    if (noms.length >= 10) break;
  }
  return noms;
}

export function cleIncident(code, d, titre = '') {
  const brut = String((d && (d.disruption_id || d.id)) || '').trim();
  if (brut) return 'prim:' + code + ':' + brut;
  const debut = String((d && Array.isArray(d.application_periods) && d.application_periods[0] && d.application_periods[0].begin) || '');
  const norm = String(titre || '').toLowerCase().replace(/\s+/g, ' ').trim();
  const h = crypto.createHash('sha256').update(code + '|' + debut + '|' + norm).digest('hex').slice(0, 16);
  return 'prim:' + code + ':h:' + h;
}

export function creneauDe(hm, creneaux = CRENEAUX_DEFAUT) {
  const h = String(hm || '');
  if (!/^\d{2}:\d{2}$/.test(h)) return null;
  if (creneaux.matin && h >= creneaux.matin[0] && h <= creneaux.matin[1]) return 'matin';
  if (creneaux.soir && h >= creneaux.soir[0] && h <= creneaux.soir[1]) return 'soir';
  return null;
}

function libelleJour(p) {
  if (!p || p.source !== 'agenda_presence' || (!p.matin && !p.apresMidi)) return 'Agenda Présence indisponible';
  const m = p.matin, a = p.apresMidi;
  if (m === 'S' && a === 'S') return "Sur site aujourd'hui";
  if (m === 'S' && a !== 'S') return 'Sur site ce matin';
  if (m !== 'S' && a === 'S') return 'Sur site cet après-midi';
  if (m === 'T' && a === 'T') return "Télétravail aujourd'hui";
  if (m === 'C' || a === 'C') return "Congé aujourd'hui";
  if (m === 'F' || a === 'F') return 'Jour férié';
  if (m === 'W' || a === 'W') return 'Week-end';
  if (m === '?' || a === '?') return 'Lieu pas encore noté';
  if (m === 'X' || a === 'X') return 'Présence à confirmer';
  return 'Hors sur site';
}

function messageCleEtat(etat) {
  if (etat === 'absente') return 'Clé PRIM absente sur le serveur.';
  if (etat === 'droits_trop_larges') return 'Fichier de clé PRIM refusé : droits trop larges (0600 requis).';
  if (etat === 'lien_refuse') return 'Fichier de clé PRIM refusé : lien symbolique interdit.';
  if (etat === 'illisible') return 'Fichier de clé PRIM illisible.';
  return null;
}

function purgerCle(texte, cle) {
  let s = String(texte ?? '');
  if (cle) s = s.split(cle).join('[secret]');
  return s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ').trim().slice(0, 220);
}

function parseRetryAfterMs(val, nowMs) {
  if (!val) return 15 * 60 * 1000;
  const s = String(val).trim();
  if (/^\d+$/.test(s)) return Math.min(7200, Math.max(10, +s)) * 1000;
  const d = Date.parse(s);
  if (Number.isFinite(d)) return Math.min(7200e3, Math.max(10e3, d - nowMs));
  return 15 * 60 * 1000;
}

/* 0.210.0 : les trajets suivis sur l'appareil, envoyés par la page (jamais de nom de personne : des lignes et des arrêts).
   Ils fixent les lignes surveillées et les trajets dont le retard est signalé. */
const MAX_SUIVIS = 12;
const RE_LIGNE = /^C\d{5,7}$/;
const RE_QUAI = /^(Q|SP):\d{1,10}$/;
const MODES = new Set(['RER', 'Train', 'Tram', 'Métro', 'Bus']);
const texteCourt = (v, n = 80) => String(v ?? '').replace(/[\u0000-\u001f\u007f<>]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
export function validerSuivis(liste) {
  if (!Array.isArray(liste) || liste.length > MAX_SUIVIS) return null;
  const out = [];
  for (const x of liste) {
    if (!x || typeof x !== 'object' || !RE_LIGNE.test(x.id) || !RE_QUAI.test(x.quai) || !MODES.has(x.mode)) return null;
    if (x.arrivee && !RE_QUAI.test(x.arrivee)) return null;
    const code = texteCourt(x.code, 12), nom = texteCourt(x.nom);
    if (!code || !nom) return null;
    const marche = Math.round(Number(x.marche) || 0);
    const s = {id: x.id, mode: x.mode, code, nom, quai: x.quai};
    if (x.arrivee) { s.arrivee = x.arrivee; s.descente = texteCourt(x.descente); }
    else if (texteCourt(x.direction)) s.direction = texteCourt(x.direction, 150);
    if (marche > 0) s.marche = Math.min(marche, 60);
    if (!out.some((o) => o.id === s.id && o.quai === s.quai && o.arrivee === s.arrivee && o.direction === s.direction)) out.push(s);
  }
  return out;
}
/* Les lignes déjà connues gardent leur code (même clé d'incident, donc pas de nouvelle alerte après le changement). */
export function lignesDesSuivis(suivis, base = LIGNES_DEFAUT) {
  if (!suivis || !suivis.length) return base;
  const out = [];
  for (const s of suivis) {
    const id = 'line:IDFM:' + s.id;
    if (out.some((l) => l.id === id)) continue;
    const connue = base.find((l) => l.id === id);
    const code = (s.mode === 'RER' ? 'RER' : s.mode === 'Métro' ? 'M' : s.mode === 'Bus' ? 'BUS' : '') + s.code.replace(/\s+/g, '').toUpperCase();
    out.push(connue || {code: code.slice(0, 16), nom: (s.mode === 'Métro' ? 'Métro ' : s.mode + ' ') + s.code, id});
  }
  return out;
}

function lignesVides(lignes) {
  return lignes.map((l) => ({code: l.code, nom: l.nom, id: l.id, etat: 'inconnu', majeures: 0, mineures: 0, erreur: null, incidents: []}));
}

export function createTrafic(opts = {}) {
  const file = opts.file;
  const cleFile = opts.cleFile ?? process.env.JARVIS_PRIM_CLE_FICHIER ?? '';
  const baseUrlBrute = opts.baseUrl ?? process.env.JARVIS_PRIM_URL ?? HOTE_PRIM;
  const baseCheck = validerBaseUrl(baseUrlBrute);
  const lignesBase = Array.isArray(opts.lignes) && opts.lignes.length ? opts.lignes : LIGNES_DEFAUT;
  let lignes = lignesBase;
  const creneaux = opts.creneaux || CRENEAUX_DEFAUT;
  const now = opts.now || Date.now;
  const fetchFn = opts.fetch || globalThis.fetch;
  const presenceFn = opts.presence || (async (ymd) => ({ymd, matin: null, apresMidi: null, source: 'indisponible', erreur: 'source non reliée'}));
  const push = opts.push || (async () => []);
  const log = opts.log || (() => {});
  const pollMs = Number.isFinite(opts.pollMs) ? opts.pollMs : POLL_DEFAUT_MS;
  const timeoutMs = Number.isFinite(opts.timeoutMs) ? opts.timeoutMs : TIMEOUT_DEFAUT_MS;
  const retentionMs = Number.isFinite(opts.retentionMs) ? opts.retentionMs : RETENTION_MS;
  const delaiEntreLignesMs = Number.isFinite(opts.delaiEntreLignesMs) ? opts.delaiEntreLignesMs : 250;

  let D = {version: 1, notifies: {}, dernierControle: null, dernierMode: null, erreur: null, suivis: [], lignes: lignesVides(lignes)};
  if (file) {
    try {
      const j = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (j && typeof j === 'object' && !Array.isArray(j)) {
        const suivis = validerSuivis(j.suivis) || [];
        lignes = lignesDesSuivis(suivis, lignesBase);
        D = {
          version: 1,
          notifies: j.notifies && typeof j.notifies === 'object' && !Array.isArray(j.notifies) ? j.notifies : {},
          dernierControle: Number.isFinite(j.dernierControle) ? j.dernierControle : null,
          dernierMode: j.dernierMode === 'auto' || j.dernierMode === 'manuel' ? j.dernierMode : null,
          erreur: typeof j.erreur === 'string' ? j.erreur : null,
          suivis,
          lignes: Array.isArray(j.lignes) && j.lignes.length === lignes.length && j.lignes.every((l, i) => l && l.id === lignes[i].id) ? j.lignes : lignesVides(lignes)
        };
      } else {
        throw new Error('forme');
      }
    } catch (e) {
      if (!e || e.code !== 'ENOENT') {
        const cote = file + '.abime-' + now();
        try { fs.renameSync(file, cote); fs.chmodSync(cote, 0o600); } catch { /* rien */ }
        log('trafic : trafic.json illisible, mis de côté');
      }
    }
  }

  const sauver = () => {
    if (!file) return;
    try {
      const tmp = file + '.tmp';
      fs.writeFileSync(tmp, JSON.stringify(D), {mode: 0o600});
      fs.chmodSync(tmp, 0o600);
      fs.renameSync(tmp, file);
    } catch (e) {
      log('trafic : trafic.json non enregistré (' + purgerCle(e && e.message, '') + ')');
    }
  };

  /* Cache clé : lstatSync vérifie toujours lien/droits, contenu relu seulement quand mtimeMs/size change */
  let cleCache = {mtimeMs: 0, size: -1, cle: ''};
  function lireCle() {
    const chemin = String(cleFile || '').trim();
    if (!chemin) { cleCache = {mtimeMs: 0, size: -1, cle: ''}; return {ok: false, etat: 'absente', cle: '', mtimeMs: 0}; }
    let st;
    try { st = fs.lstatSync(chemin); }
    catch (e) { cleCache = {mtimeMs: 0, size: -1, cle: ''}; return {ok: false, etat: e && e.code === 'ENOENT' ? 'absente' : 'illisible', cle: '', mtimeMs: 0}; }
    if (st.isSymbolicLink()) { cleCache = {mtimeMs: 0, size: -1, cle: ''}; return {ok: false, etat: 'lien_refuse', cle: '', mtimeMs: st.mtimeMs}; }
    if (!st.isFile()) { cleCache = {mtimeMs: 0, size: -1, cle: ''}; return {ok: false, etat: 'illisible', cle: '', mtimeMs: st.mtimeMs}; }
    if ((st.mode & 0o077) !== 0) { cleCache = {mtimeMs: 0, size: -1, cle: ''}; return {ok: false, etat: 'droits_trop_larges', cle: '', mtimeMs: st.mtimeMs}; }
    if (cleCache.cle && st.mtimeMs === cleCache.mtimeMs && st.size === cleCache.size) {
      return {ok: true, etat: 'ok', cle: cleCache.cle, mtimeMs: st.mtimeMs};
    }
    const r = lireCleFichier(chemin);
    cleCache = r.ok ? {mtimeMs: r.mtimeMs, size: r.size, cle: r.cle} : {mtimeMs: 0, size: -1, cle: ''};
    return {ok: r.ok, etat: r.etat, cle: r.cle, mtimeMs: r.mtimeMs};
  }

  function purgerAnciens() {
    const t = now();
    let change = false;
    for (const [k, v] of Object.entries(D.notifies)) {
      if (!v || !Number.isFinite(v.notifieA) || t - v.notifieA > retentionMs) {
        delete D.notifies[k];
        change = true;
      }
    }
    return change;
  }

  let enCoursPromise = null;
  let dernierAuto = 0;
  let backoffJusqua = 0;
  let authEchecMtime = 0;

  async function lirePresence(ymd) {
    try {
      const p = await presenceFn(ymd);
      if (p && typeof p === 'object') {
        return {
          ymd,
          matin: p.matin ?? null,
          apresMidi: p.apresMidi ?? null,
          source: p.source === 'agenda_presence' ? 'agenda_presence' : 'indisponible',
          erreur: p.erreur || null
        };
      }
    } catch { /* repli */ }
    return {ymd, matin: null, apresMidi: null, source: 'indisponible', erreur: 'indisponible'};
  }

  function formeJour(p) {
    return {
      ymd: p.ymd,
      surSite: p.matin === 'S' || p.apresMidi === 'S',
      matin: p.matin ?? null,
      apresMidi: p.apresMidi ?? null,
      libelle: libelleJour(p),
      source: p.source === 'agenda_presence' ? 'agenda_presence' : 'indisponible'
    };
  }

  /* 0.165.0 (sa demande du 6/12/2026) : seulement les alertes du jour (heure de Paris) ; trafic.json garde toujours 7 jours pour ne pas
     renotifier un incident */
  function historiqueListe() {
    const auj = paris(new Date(now())).ymd;
    return Object.values(D.notifies)
      .filter((x) => x && Number.isFinite(x.notifieA) && paris(new Date(x.notifieA)).ymd === auj)
      .sort((a, b) => b.notifieA - a.notifieA)
      .slice(0, MAX_HISTORIQUE)
      .map((x) => ({
        cle: x.cle,
        ligne: x.ligne,
        code: x.code,
        titre: x.titre,
        message: x.message,
        severite: x.severite,
        notifieA: x.notifieA
      }));
  }

  function lignesActuelles() {
    const nowMs = now();
    return D.lignes.map((l) => {
      const incs = (Array.isArray(l.incidents) ? l.incidents : [])
        .filter((inc) => inc && estDuJour(inc, nowMs))
        .map((inc) => {
          const vu = D.notifies[inc.cle];
          return {...inc, notifie: Boolean(vu), notifieA: vu ? vu.notifieA : null};
        });
      const majeures = incs.filter((x) => x.majeure).length;
      const mineures = incs.filter((x) => !x.majeure).length;
      const etatL = l.erreur && !incs.length ? 'erreur' : (majeures ? 'majeure' : (mineures ? 'mineure' : 'normal'));
      return {
        code: l.code,
        nom: l.nom,
        id: l.id,
        etat: etatL,
        majeures,
        mineures,
        erreur: l.erreur || null,
        incidents: incs
      };
    });
  }

  async function etat(presDej = null) {
    if (purgerAnciens()) sauver();
    const cleInfo = lireCle();
    const t = paris(new Date(now()));
    const pres = presDej || await lirePresence(t.ymd);
    const cr = creneauDe(t.hm, creneaux);
    return {
      ok: true,
      configure: cleInfo.ok,
      cleEtat: cleInfo.etat,
      jour: formeJour(pres),
      creneau: cr,
      creneaux: {matin: [...creneaux.matin], soir: [...creneaux.soir]},
      enCours: Boolean(enCoursPromise),
      dernierControle: D.dernierControle,
      dernierMode: D.dernierMode,
      erreur: cleInfo.ok ? D.erreur : (cleInfo.etat === 'absente' ? null : messageCleEtat(cleInfo.etat)),
      lignes: lignesActuelles(),
      historique: historiqueListe(),
      suivis: D.suivis.length
    };
  }

  async function appelLigne(ligne, cle) {
    if (!baseCheck.ok) return {ok: false, code: 'url_invalide', detail: baseCheck.erreur};
    const u = new URL('/marketplace/v2/navitia/line_reports/lines/' + encodeURIComponent(ligne.id) + '/line_reports?count=100', baseCheck.origin);
    if (u.origin !== baseCheck.origin) return {ok: false, code: 'url_invalide', detail: 'Hôte PRIM inattendu.'};
    let r;
    try {
      r = await fetchFn(u.href, {
        method: 'GET',
        headers: {apiKey: cle, Accept: 'application/json'},
        redirect: 'manual',
        signal: AbortSignal.timeout(timeoutMs)
      });
    } catch (e) {
      const to = (e && (e.name === 'TimeoutError' || e.name === 'AbortError')) || /timeout|aborted/i.test(String(e && e.message));
      return {ok: false, code: to ? 'timeout' : 'reseau', detail: to ? 'PRIM n’a pas répondu à temps.' : 'Erreur réseau PRIM : ' + purgerCle(e && e.message, cle)};
    }
    if (r.status >= 300 && r.status < 400) return {ok: false, code: 'redirection_refusee', detail: 'Redirection HTTP refusée (hôte unique PRIM).'};
    if (r.status === 401) return {ok: false, code: 'cle_invalide', detail: 'Clé PRIM refusée (401 : cle_invalide).'};
    if (r.status === 403) return {ok: false, code: 'acces_refuse', detail: 'Accès API PRIM refusé (403 : acces_refuse).'};
    if (r.status === 429) {
      const retryMs = parseRetryAfterMs(r.headers && r.headers.get && r.headers.get('retry-after'), now());
      return {ok: false, code: 'quota_depasse', detail: 'Quota PRIM dépassé (429 : quota_depasse).', retryMs};
    }
    if (r.status >= 500) return {ok: false, code: 'erreur_serveur', detail: 'PRIM indisponible (' + r.status + ').'};
    if (r.status !== 200) return {ok: false, code: 'erreur_http', detail: 'Réponse PRIM inattendue (' + r.status + ').'};
    let body;
    try { body = await r.json(); } catch { return {ok: false, code: 'json_invalide', detail: 'Réponse PRIM illisible (JSON invalide).'}; }
    if (!body || typeof body !== 'object') return {ok: false, code: 'json_invalide', detail: 'Réponse PRIM inattendue.'};
    return {ok: true, disruptions: Array.isArray(body.disruptions) ? body.disruptions : []};
  }

  function normaliserDisruptions(ligne, disruptions, nowMs, duJour = true) {
    const out = [];
    for (const d of disruptions) {
      if (!estActive(d, nowMs)) continue;
      const per = Array.isArray(d.application_periods) && d.application_periods.length
        ? (d.application_periods.find((p) => {
          const b = p && p.begin ? dateNavitiaMs(p.begin) : NaN;
          const e = p && p.end ? dateNavitiaMs(p.end) : NaN;
          return (isNaN(b) || nowMs >= b) && (isNaN(e) || nowMs <= e);
        }) || d.application_periods[0])
        : null;
      if (duJour && !estDuJour({debut: per && per.begin ? String(per.begin) : null, fin: per && per.end ? String(per.end) : null, updated_at: d.updated_at}, nowMs)) continue;
      const {titre, message} = extraireTextes(d);
      const majeure = estMajeure(d, nowMs);
      const cle = cleIncident(ligne.code, d, titre);
      const sev = (d && d.severity && typeof d.severity === 'object') ? d.severity : {};
      const vu = D.notifies[cle];
      out.push({
        cle,
        id: String((d && (d.disruption_id || d.id)) || ''),
        titre,
        message,
        majeure,
        severite: nettoyerHtml(sev.name || '', 80),
        effet: String(sev.effect || '').trim().toUpperCase().replace(/\s+/g, '_'),
        debut: per && per.begin ? String(per.begin) : null,
        fin: per && per.end ? String(per.end) : null,
        notifie: Boolean(vu),
        notifieA: vu ? vu.notifieA : null
      });
    }
    out.sort((a, b) => (b.majeure ? 1 : 0) - (a.majeure ? 1 : 0) || String(b.debut || '').localeCompare(String(a.debut || '')));
    return out;
  }

  async function executerControle({manuel = false, cleInfo, pres}) {
    const nowMs = now();
    purgerAnciens();
    const resLignes = [];
    let erreurGlobale = null;
    let courtCircuit = null;

    for (let i = 0; i < lignes.length; i++) {
      const l = lignes[i];
      if (courtCircuit) {
        resLignes.push({code: l.code, nom: l.nom, id: l.id, etat: 'erreur', majeures: 0, mineures: 0, erreur: courtCircuit.detail, incidents: []});
        continue;
      }
      if (i > 0 && delaiEntreLignesMs > 0) await new Promise((z) => setTimeout(z, delaiEntreLignesMs));
      const r = await appelLigne(l, cleInfo.cle);
      if (!r.ok) {
        if (r.code === 'cle_invalide' || r.code === 'acces_refuse') {
          authEchecMtime = cleInfo.mtimeMs;
          courtCircuit = r;
        } else if (r.code === 'quota_depasse') {
          authEchecMtime = 0;
          backoffJusqua = now() + (r.retryMs || 15 * 60 * 1000);
          courtCircuit = r;
        } else {
          authEchecMtime = 0;
        }
        if (!erreurGlobale) erreurGlobale = r.detail;
        log('trafic : ' + l.code + ' : ' + purgerCle(r.detail, cleInfo.cle));
        resLignes.push({code: l.code, nom: l.nom, id: l.id, etat: 'erreur', majeures: 0, mineures: 0, erreur: r.detail, incidents: []});
        continue;
      }
      authEchecMtime = 0;
      const incs = normaliserDisruptions(l, r.disruptions, nowMs);
      const majeures = incs.filter((x) => x.majeure).length;
      const mineures = incs.length - majeures;
      const etatLigne = majeures > 0 ? 'majeure' : mineures > 0 ? 'mineure' : 'normal';
      resLignes.push({code: l.code, nom: l.nom, id: l.id, etat: etatLigne, majeures, mineures, erreur: null, incidents: incs});
    }

    const nouveauxPush = [];
    const retards = manuel ? [] : await retardsSuivis();
    if (!manuel) {
      for (const rl of resLignes) {
        for (const inc of rl.incidents) {
          if (!inc.majeure) continue;
          if (D.notifies[inc.cle]) continue;
          const at = now();
          D.notifies[inc.cle] = {
            cle: inc.cle,
            ligne: rl.nom,
            code: rl.code,
            titre: inc.titre,
            message: inc.message,
            severite: inc.severite,
            notifieA: at
          };
          inc.notifie = true;
          inc.notifieA = at;
          nouveauxPush.push({ligne: rl, inc});
        }
      }
    }

    D.dernierControle = nowMs;
    D.dernierMode = manuel ? 'manuel' : 'auto';
    D.erreur = erreurGlobale;
    D.lignes = resLignes;
    sauver();

    for (const r of retards) {
      if (D.notifies[r.cle]) continue;
      D.notifies[r.cle] = {cle: r.cle, ligne: r.ligne, code: r.code, titre: r.titre, message: r.message, severite: 'retard', notifieA: now()};
      sauver();
      const tag = 'trafic-' + crypto.createHash('sha1').update(r.cle).digest('hex').slice(0, 16);
      await push({title: (r.ligne + ' : ' + r.titre).slice(0, 110), body: r.message.slice(0, 220), url: '/#trafic', tag}).catch(() => {});
    }

    for (const {ligne: rl, inc} of nouveauxPush) {
      const title = (rl.nom + ' : ' + (inc.titre || 'perturbation majeure')).slice(0, 110);
      const body = (inc.message || inc.titre || 'Perturbation majeure en cours.').slice(0, 220);
      const tag = 'trafic-' + crypto.createHash('sha1').update(inc.cle).digest('hex').slice(0, 16);
      await push({title, body, url: '/#trafic', tag}).catch(() => {});
    }

    const out = await etat(pres);
    return {...out, ok: !erreurGlobale};
  }

  /* 0.210.0 : pour chaque trajet suivi avec une direction ou une descente, le premier départ qu'il peut encore prendre
     (marche comprise) ; signalé une seule fois s'il est supprimé ou en retard de 5 minutes ou plus (même créneaux et jours sur site). */
  async function retardsSuivis() {
    const out = [];
    for (const s of D.suivis) {
      if (!s.arrivee && !s.direction) continue;
      const params = new URLSearchParams({ligne: s.id, quai: s.quai});
      if (s.arrivee) params.set('descente', s.arrivee); else params.set('direction', s.direction);
      const r = await passages('/api/trafic/passages', params).catch(() => null);
      if (!r || r.status !== 200 || !Array.isArray(r.body?.passages)) continue;
      const t = now(), marche = (s.marche || 0) * 60000;
      const p = r.body.passages.find((x) => !x.parti && (x.montee || x.heure) - marche >= t);
      if (!p || !(p.annule || p.retard >= 5)) continue;
      const ligne = lignesDesSuivis([s], lignesBase)[0];
      const hm = paris(new Date(p.heure - (p.annule ? 0 : p.retard * 60000))).hm.replace(':', ' h ');
      const vers = s.descente || s.direction;
      const depart = p.montee || p.heure;
      out.push({
        cle: 'retard/' + s.id + '/' + s.quai + '/' + p.id + '/' + (p.annule ? 'supprime' : 'retard'),
        ligne: ligne.nom, code: ligne.code,
        titre: p.annule ? 'le ' + hm + ' est supprimé' : 'le ' + hm + ' a ' + p.retard + ' min de retard',
        message: s.nom + ' → ' + vers + '.' + (!p.annule && marche ? ' Pars à ' + paris(new Date(depart - marche)).hm.replace(':', ' h ') + '.' : '')
      });
    }
    return out;
  }

  /* La page envoie ses trajets suivis ; les lignes surveillées suivent. */
  function enregistrerSuivis(corps) {
    const suivis = validerSuivis(corps && corps.suivis);
    if (!suivis) return {status: 400, body: {erreur: 'Trajets invalides.'}};
    if (JSON.stringify(suivis) !== JSON.stringify(D.suivis)) {
      const avant = new Map(D.lignes.map((l) => [l.id, l]));
      D.suivis = suivis;
      lignes = lignesDesSuivis(suivis, lignesBase);
      D.lignes = lignesVides(lignes).map((l) => avant.get(l.id) || l);
      sauver();
    }
    return null;
  }

  async function verifier({manuel = true} = {}) {
    if (enCoursPromise) return enCoursPromise;
    const cleInfo = lireCle();
    const t = paris(new Date(now()));
    const pres = await lirePresence(t.ymd);
    if (!cleInfo.ok) {
      const e = await etat(pres);
      return {...e, ok: false, erreur: messageCleEtat(cleInfo.etat)};
    }
    enCoursPromise = executerControle({manuel: !!manuel, cleInfo, pres}).finally(() => { enCoursPromise = null; });
    return enCoursPromise;
  }

  async function tic() {
    if (enCoursPromise) return {skipped: 'en_cours'};
    const cleInfo = lireCle();
    if (!cleInfo.ok) return {skipped: 'cle_' + cleInfo.etat};
    if (authEchecMtime && authEchecMtime === cleInfo.mtimeMs) return {skipped: 'cle_invalide'};
    const tMs = now();
    if (backoffJusqua && tMs < backoffJusqua) return {skipped: 'backoff'};
    const t = paris(new Date(tMs));
    const cr = creneauDe(t.hm, creneaux);
    if (!cr) return {skipped: 'hors_creneau'};
    if (dernierAuto && tMs - dernierAuto < pollMs) return {skipped: 'trop_tot'};
    const pres = await lirePresence(t.ymd);
    const actif = cr === 'matin' ? pres.matin === 'S' : pres.apresMidi === 'S';
    if (!actif) return {skipped: 'non_sur_site', jour: formeJour(pres)};
    dernierAuto = tMs;
    enCoursPromise = executerControle({manuel: false, cleInfo, pres}).finally(() => { enCoursPromise = null; });
    return enCoursPromise;
  }

  function sante() {
    const cleInfo = lireCle();
    if (cleInfo.etat === 'absente') return null;
    if (!cleInfo.ok) return {nom: 'Trafic Île-de-France', ok: false, detail: messageCleEtat(cleInfo.etat), pousser: false};
    if (D.erreur) return {nom: 'Trafic Île-de-France', ok: false, detail: purgerCle(D.erreur, cleInfo.cle), pousser: false};
    const noms = lignes.map((l) => l.nom).join(', ');
    return {nom: 'Trafic Île-de-France', ok: true, detail: D.dernierControle ? noms + ' : vérifiés' : noms + ' : prêts (jours sur site)', pousser: false};
  }

  // Lecture à la demande, indépendante des notifications et de leurs créneaux.
  // Une seule requête mutualisée par ligne, même pour plusieurs arrêts et itinéraires.
  const rapports = new Map();
  let repriseRapports = 0;
  async function incidentsStation(id) {
    if (!/^C\d{5,7}$/.test(id)) return {status: 400, body: {erreur: 'Ligne invalide.'}};
    const info = lireCle(), t = now();
    const indisponible = {status: 503, body: {erreur: 'Incidents indisponibles.'}};
    if (!info.ok) return indisponible;
    const precedent = rapports.get(id);
    if (precedent?.fin > t && precedent.mtimeMs === info.mtimeMs) return precedent.reponse;
    if (t < repriseRapports) return indisponible;
    const ligne = lignes.find(l => l.id === 'line:IDFM:' + id) || {id: 'line:IDFM:' + id, code: id};
    const reponse = appelLigne(ligne, info.cle).then(r => {
      if (r.retryMs) repriseRapports = now() + r.retryMs;
      if (!r.ok) return indisponible;
      // 0.207.0 : même filtre « du jour » que les alertes (les travaux de plusieurs mois n'y reviennent pas),
      // et les gares touchées, pour que la page place d'abord ce qui concerne la sienne (sans rien cacher d'autre).
      const gares = new Map(r.disruptions.map(d => [cleIncident(ligne.code, d, extraireTextes(d).titre), garesTouchees(d)]));
      const incidents = normaliserDisruptions(ligne, r.disruptions, now())
        .map(({cle, titre, message, majeure, debut, fin}) => ({titre, message, majeure, debut, fin, arrets: gares.get(cle) || []}));
      return {status: 200, body: {incidents, at: now()}};
    }).catch(() => indisponible);
    for (const [k, item] of rapports) if (item.fin <= t) rapports.delete(k);
    if (rapports.size >= 100) rapports.delete(rapports.keys().next().value);
    rapports.set(id, {fin: t + 120000, mtimeMs: info.mtimeMs, reponse});
    return reponse;
  }

  const passages = createPassages({fetchFn, now, timeoutMs, baseCheck, lireCle, parseRetryAfterMs});
  async function traiter(method, p, params = new URLSearchParams(), lireCorps = async () => null) {
    if (method === 'POST' && p === '/api/trafic/suivis') {
      const refus = enregistrerSuivis(await lireCorps().catch(() => null));
      return refus || {status: 200, body: await etat()};
    }
    if (method === 'GET' && p === '/api/trafic/incidents') return incidentsStation(params.get('ligne'));
    if (method === 'GET' && ['/api/trafic/lignes', '/api/trafic/arrets', '/api/trafic/passages'].includes(p)) return passages(p, params);
    if (p === '/api/trafic' && method === 'GET') return {status: 200, body: await etat()};
    if (p === '/api/trafic/verifier' && method === 'POST') return {status: 200, body: await verifier({manuel: true})};
    return null;
  }

  return {etat, tic, verifier, sante, traiter};
}
