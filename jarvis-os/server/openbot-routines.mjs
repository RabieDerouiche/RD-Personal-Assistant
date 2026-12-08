/* JARVIS OS — 0.158.0 : JARVIS tient l'horaire des routines d'OpenBot (sa décision du 3/12/2026 : « JARVIS (Recommandé) »).
   Dans OpenBot, chaque routine (Veille du matin, Réveil, Bilan) n'a qu'un déclencheur : son webhook. Ici :
   - l'horaire (jarvis-os/openbot/routines.conf, ou celui qu'il a changé dans l'app : même forme fermée que pour Hermes) ;
   - « Lancer », « Pause », « Reprendre », « Horaire », depuis l'app ;
   - chaque passage parti est suivi : son compte rendu (routine_fin) le ferme ; lancé depuis JARVIS, il est notifié à la fin ;
     sans compte rendu au bout d'une heure, il est notifié une fois (le relais d'OpenBot ou OpenBot lui-même a pu tomber).
   JARVIS n'envoie à OpenBot que le nom de la routine et la raison du passage : jamais un mail, jamais une consigne. */
import {formeHoraire, momentDe, JOURS_CODES} from './hermes-routines.mjs';
import {heureParis} from './limite.mjs';

export const SANS_COMPTE_RENDU = 60 * 60000, ECART_LANCER_OB = 5 * 60000, LANCERS_JOUR_OB = 12, REVEIL_ECART = 60e3, PASSAGES_MAX = 30;
const ACTIONS = ['lancer', 'pause', 'reprendre', 'horaire'];
const fmt = new Intl.DateTimeFormat('en-GB', {timeZone: 'Europe/Paris', hourCycle: 'h23', weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit'});
const SEM = {Mon: 'lun', Tue: 'mar', Wed: 'mer', Thu: 'jeu', Fri: 'ven', Sat: 'sam', Sun: 'dim'};
/* l'instant en heure de Paris : {jour: 'lun'…, hm: 'HH:MM', ymd: 'AAAA-MM-JJ'} */
export function paris(t) {
  const q = Object.fromEntries(fmt.formatToParts(new Date(t)).map((x) => [x.type, x.value]));
  return {jour: SEM[q.weekday], hm: q.hour + ':' + q.minute, ymd: q.year + '-' + q.month + '-' + q.day};
}
/* un horaire (forme fermée) tombe-t-il à cet instant ? */
export function tombe(f, t) {
  if (!f || !Array.isArray(f.heures)) return false;
  const p = paris(t), jours = f.jours === 'tous' ? JOURS_CODES : f.jours === 'ouvres' ? JOURS_CODES.slice(0, 5) : f.jours;
  return Array.isArray(jours) && jours.includes(p.jour) && f.heures.includes(p.hm);
}

/* 0.182.0 : le Réveil de l'horaire a-t-il un rôle à lui à cette heure ? 13 h 15 : ses propositions ; à partir de 18 h : le fil de la
   journée (consigne de l'Assistant, « Routine Réveil », points 4 et 5). Aux autres heures il ne fait que ce que les réveils par
   événement font déjà : il ne sert que s'il reste quelque chose à traiter. */
export const reveilARole = (hm) => hm === '13:15' || String(hm) >= '18:00';
/* les lignes du Canal qui attendent l'Assistant : statut « À faire » (ou vide), Pour = un des noms donnés (sans casse ni accent) */
export function canalEnAttente(rows, noms) {
  const plat = (x) => String(x ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
  const hd = ((rows || [])[0] || []).map(plat), iP = hd.indexOf('pour'), iS = hd.indexOf('statut'), N = new Set((noms || []).map(plat));
  if (iP < 0 || iS < 0) return -1;   /* onglet illisible : on ne sait pas */
  return (rows || []).slice(1).filter((r) => N.has(plat(r[iP])) && ['a faire', ''].includes(plat(r[iS])) && (r || []).some((c) => String(c ?? '').trim())).length;
}
/* la décision, sans rien lire elle-même : null (le passage part) ou {code}. `sait` = faux quand la file du courrier n'est pas fiable
   (courrier coupé ou en erreur) : dans le doute, le passage part. */
export function avantPassage({nom, hm, google, sait = true, aTraiter = 0, dues = 0, canal = 0}) {
  if (!google) return {code: 'google'};
  if (nom !== 'reveil' || reveilARole(hm)) return null;
  if (!sait || aTraiter > 0 || dues > 0 || canal !== 0) return null;
  return {code: 'rien'};
}

/* conf() = {nom: {libelle, jours, heures}} ; declencher(nom, raison) = Promise<{ok, code}> (le webhook signé de cette routine) */
/* 0.182.0 : avant(nom, t) = Promise<null | {code}> : le contrôle d'avant un passage de l'HORAIRE seulement (jamais « Lancer », jamais le
   réveil par événement). {code: 'google'} : Google n'est pas relié, le passage n'est pas lancé et c'est dit une fois, jusqu'au retour de
   Google ; {code: 'rien'} : rien n'attend, le passage n'est pas lancé, sans notification. Un contrôle qui échoue : le passage part. */
export const SAUTS_GARDES = 30;
export function createOpenBotRoutines({S, save, now = () => Date.now(), conf = () => ({}), declencher = async () => ({ok: false, code: 'reglage'}), push = null, log = () => {}, avant = null}) {
  const E = () => { if (!S.openbotRoutines || typeof S.openbotRoutines !== 'object' || Array.isArray(S.openbotRoutines)) S.openbotRoutines = {}; return S.openbotRoutines; };
  const R = (nom) => { const e = E(); if (!e[nom] || typeof e[nom] !== 'object') e[nom] = {}; const x = e[nom]; if (!Array.isArray(x.passages)) x.passages = []; if (!Array.isArray(x.ordres)) x.ordres = []; return x; };
  const C = () => { let c; try { c = conf(); } catch { c = null; } return c && typeof c === 'object' ? c : {}; };
  const connue = (nom) => typeof nom === 'string' && Object.hasOwn(C(), nom);
  const origine = (nom) => { const c = C()[nom], f = c ? formeHoraire(c.jours, c.heures) : {ok: false}; return f.ok ? {jours: f.jours, heures: f.heures} : null; };
  const forme = (nom) => R(nom).forme || origine(nom);
  const h = (ms) => heureParis(ms, now()).replace(/^(\d)/, 'à $1');
  const libelle = (nom) => String((C()[nom] || {}).libelle || nom);
  const notifier = async (title, body, nom) => { if (push && S.push && S.push.subs && S.push.subs.length) { try { await push.send({title, body, url: '/#voir-routine-' + nom, tag: 'openbot-' + nom}, {urgency: 'normal'}); } catch { /* rien */ } } };
  const enCours = (nom) => R(nom).passages.find((p) => !p.fin && !p.echec && now() - p.at < SANS_COMPTE_RENDU) || null;

  /* un passage part : le webhook de la routine ; le passage est gardé, fermé par son compte rendu */
  function partir(nom, par) {
    const x = R(nom), p = {at: now(), par, fin: null, echec: null, notifie: false};
    x.passages = [...x.passages, p].slice(-PASSAGES_MAX); save();
    Promise.resolve().then(() => declencher(nom, par)).catch(() => ({ok: false, code: 'erreur'})).then((r) => {
      if (r && r.ok) { if (x.sansReglage) { delete x.sansReglage; save(); } return; }
      p.echec = (r && r.code) || 'erreur'; p.notifie = true; save();
      log('[openbot] ' + nom + ' : le passage n’est pas parti (' + p.echec + ')');
      /* webhook pas encore posé : dit une fois par routine (pas à chaque horaire), sauf quand il la lance lui-même */
      if (p.echec === 'reglage' && par !== 'jarvis') { if (x.sansReglage) return; x.sansReglage = now(); save(); }
      return notifier('OpenBot : « ' + libelle(nom) + ' » n’est pas partie', (par === 'jarvis' ? 'Lancée depuis JARVIS ' : 'Prévue ') + h(p.at) + ' : le webhook d’OpenBot ' + (p.echec === 'reglage' ? 'n’est pas posé sur le serveur (openbot/webhook.sh).' : 'a refusé ou n’a pas répondu.'), nom);
    });
    return p;
  }
  /* un passage de l'horaire qui n'est pas lancé : gardé à part des passages (il n'attend aucun compte rendu) */
  async function sauter(nom, code) {
    const x = R(nom), t = now();
    x.sautes = [...(Array.isArray(x.sautes) ? x.sautes : []), {at: t, code}].slice(-SAUTS_GARDES); save();
    log('[openbot] ' + nom + ' : passage de l’horaire pas lancé (' + (code === 'google' ? 'Google non relié' : 'rien n’attend') + ')');
    if (code !== 'google' || S.openbotGoogleDit) return;
    S.openbotGoogleDit = t; save();
    await notifier('OpenBot : « ' + libelle(nom) + ' » pas lancée', 'Prévue ' + h(t) + ' : Google n’est plus relié au serveur, la routine ne pourrait rien lire. Relie Google dans Réglages ; d’ici là, les passages suivants ne sont pas lancés, sans autre avis.', nom);
  }
  function refus(nom, action) {
    const x = R(nom), t = now(), jour = paris(t).ymd;
    if (action === 'lancer') {
      if (x.pause) return {code: 'pause', texte: 'elle est en pause : reprends-la d’abord'};
      if (enCours(nom)) return {code: 'en-cours', texte: 'un passage est déjà en cours'};
      const miens = x.passages.filter((p) => p.par === 'jarvis');
      const der = miens[miens.length - 1];
      if (der && t - der.at < ECART_LANCER_OB) return {code: 'trop-tot', texte: 'lancée il y a moins de 5 minutes : possible ' + h(der.at + ECART_LANCER_OB)};
      if (miens.filter((p) => paris(p.at).ymd === jour).length >= LANCERS_JOUR_OB) return {code: 'plafond', texte: '12 lancements aujourd’hui, c’est le plafond'};
    }
    return null;
  }
  const garderOrdre = (nom, o) => { const x = R(nom); x.ordres = [...x.ordres, {...o, at: now()}].slice(-20); };
  /* {status, body} comme pour Hermes ; « jusqua » (reprise à la remise à zéro) est tenu par hermes-admin */
  function poser(b) {
    const nom = String((b && b.nom) || ''), action = String((b && b.action) || '');
    if (!connue(nom)) return {status: 400, body: {error: 'Routine inconnue.', code: 'routine'}};
    if (!ACTIONS.includes(action)) return {status: 400, body: {error: 'Action inconnue (lancer, pause, reprendre, horaire).', code: 'action'}};
    const x = R(nom), rf = refus(nom, action);
    if (rf) return {status: 409, body: {error: 'Refusé : ' + rf.texte + '.', code: rf.code}};
    let texte;
    if (action === 'lancer') { partir(nom, 'jarvis'); texte = 'Lancée ' + h(now()) + ' — OpenBot s’en occupe, tu seras prévenu à la fin.'; }
    else if (action === 'pause') { x.pause = {depuis: now()}; texte = 'Mise en pause ' + h(now()) + '.'; }
    else if (action === 'reprendre') { x.pause = null; texte = 'Reprise ' + h(now()) + '.'; }
    else {
      if (b.cron !== undefined || b.expr !== undefined || b.schedule !== undefined) return {status: 400, body: {error: 'Refusé : expression libre refusée : des jours et des heures seulement.', code: 'libre'}};
      if (b.origine === true) { delete x.forme; texte = 'Horaire d’origine remis : ' + momentDe(forme(nom)) + '.'; }
      else {
        const f = formeHoraire(b.jours, b.heures);
        if (!f.ok) return {status: 400, body: {error: 'Refusé : horaire invalide (' + f.code + ').', code: f.code}};
        x.forme = {jours: f.jours, heures: f.heures}; texte = 'Nouvel horaire : ' + momentDe(f) + '.';
      }
    }
    const o = {action, etat: action === 'lancer' ? 'en cours' : 'fait', fini: action !== 'lancer', texte};
    garderOrdre(nom, o); save(); log('[openbot] ' + action + ' ' + nom);
    return {status: 200, body: {ok: true, ordre: o}};
  }
  /* l'état d'une routine pour la liste et la feuille */
  function etat(nom) {
    const x = R(nom), f = forme(nom), o = origine(nom), c = enCours(nom), der = x.ordres[x.ordres.length - 1] || null;
    const lancee = c && c.par === 'jarvis' ? {action: 'lancer', etat: 'en cours', fini: false, texte: 'Lancée ' + h(c.at) + ' — en cours…'} : null;
    const ds = Array.isArray(x.sautes) && x.sautes.length ? x.sautes[x.sautes.length - 1] : null, dp = x.passages.length ? x.passages[x.passages.length - 1] : null;
    const saut = ds && (!dp || ds.at > dp.at) ? {at: ds.at, code: ds.code} : null;   /* le dernier passage de l'horaire n'a pas été lancé */
    return {saut, pause: x.pause ? {depuis: new Date(x.pause.depuis).toISOString().replace(/\.\d{3}Z$/, 'Z'), par: 'jarvis'} : null, active: !x.pause, enCours: !!c,
      moment: f ? momentDe(f) : '', origine: o ? momentDe(o) : '', modifie: !!x.forme, forme: f, ordre: lancee || (der && der.action !== 'lancer' ? der : null), peut: refus(nom, 'lancer')};
  }
  /* routine_fin d'OpenBot : ferme le passage en cours ; lancé depuis JARVIS : notifié */
  async function fin(nom, resume) {
    if (!connue(nom)) return false;
    const x = R(nom), p = [...x.passages].reverse().find((y) => !y.fin && !y.echec && now() - y.at < 3 * SANS_COMPTE_RENDU);
    if (!p) return false;
    p.fin = now(); const dire = p.par === 'jarvis' && !p.notifie; p.notifie = true; save();
    if (dire) await notifier('OpenBot : « ' + libelle(nom) + ' » terminée', 'Lancée depuis JARVIS ' + h(p.at) + ' : ' + String(resume || 'faite.').slice(0, 200), nom);
    return true;
  }
  /* le réveil (courrier « Immédiat », ligne du Canal) : la routine « reveil », au plus une fois par minute, jamais en pause */
  function reveil(raison) {
    if (!connue('reveil')) return false;
    const x = R('reveil');
    if (x.pause || (x.passages.length && now() - x.passages[x.passages.length - 1].at < REVEIL_ECART)) return false;
    partir('reveil', String(raison || 'reveil').slice(0, 20)); return true;
  }
  /* toutes les 20 secondes (hermes-admin.tick) : les horaires, puis les passages restés sans compte rendu */
  async function tick() {
    const t = now(), cle = paris(t).ymd + ' ' + paris(t).hm;
    for (const nom of Object.keys(C())) {
      const x = R(nom);
      if (!x.pause && x.tire !== cle && tombe(forme(nom), t)) {
        x.tire = cle; save();
        let v = null; if (avant) { try { v = await avant(nom, t); } catch { v = null; } }
        const code = v && (v.code === 'google' || v.code === 'rien') ? v.code : '';
        if (code !== 'google' && S.openbotGoogleDit) { delete S.openbotGoogleDit; save(); }
        if (code) await sauter(nom, code); else partir(nom, 'horaire');
      }
      for (const p of x.passages) {
        if (p.fin || p.echec || p.notifie || t - p.at < SANS_COMPTE_RENDU) continue;
        p.notifie = true; save();
        await notifier('OpenBot : « ' + libelle(nom) + ' » sans compte rendu', (p.par === 'jarvis' ? 'Lancée depuis JARVIS ' : p.par === 'horaire' ? 'Partie ' : 'Réveil ') + h(p.at) + ' : aucun compte rendu au bout d’une heure. Regarde l’app OpenBot.', nom);
      }
    }
  }
  const passages = (nom) => (connue(nom) ? R(nom).passages.slice() : []);
  const sautes = (nom) => (connue(nom) && Array.isArray(R(nom).sautes) ? R(nom).sautes.slice() : []);
  return {poser, etat, fin, reveil, tick, passages, sautes, connue, refus};
}
