/* JARVIS OS — administrer les routines d'Hermes depuis JARVIS (0.96.0, 27/11/2026). Sa demande : « Les routines, on doit être capable de
   les relancer depuis JARVIS, soit car elles sont en erreur, ou car on a modifié quelque chose, ou tout simplement pour avoir une nouvelle
   recherche ; […] pour chaque routine je dois avoir une popup où je peux arrêter une routine jusqu'à nouvel ordre, la relancer, avoir
   l'historique, et si jamais il y a une erreur voir l'erreur en détail », puis : changer son horaire.
   JARVIS N'EXÉCUTE RIEN. Il pose un petit fichier d'ordre ({id, routine, action, at}, et pour « horaire » une forme fermée : des jours et
   des heures, jamais une expression cron) dans /var/lib/jarvis-reveil/ordres ; root le surveille (hermes-ordres.path), le revalide et agit
   (jarvis-os/hermes/ordres.py). Root écrit en retour, dans le dossier du résumé (/var/lib/hermes-relance-etat, lecture seule pour JARVIS) :
   le résultat de chaque ordre (ordres.json), l'historique des 30 derniers passages de chaque routine (historique.json) avec, pour un
   passage en erreur, le texte de l'erreur nettoyé. Ici :
   - tout ce qui vient de root est revalidé (liste blanche de formes, taille bornée, jamais un lien), comme hermes-routines.mjs ;
   - les mêmes plafonds que root (1 lancement par routine toutes les 5 minutes, 12 par jour, 6 changements d'horaire par jour), pour
     répondre tout de suite ; root reste le seul juge ;
   - JARVIS garde de son côté le résumé que chaque passage réel donne par routine_fin (les 30 derniers par routine) : « ce qu'elle a fait » ;
   - l'erreur en détail ne sort QUE par la route de la feuille (appareil relié, verrou passé) : jamais dans une notification, ni dans la
     santé, ni par un outil MCP, ni dans le Journal de Pilotage ;
   - aucun outil MCP n'appelle ce module : un ordre ne passe que par l'app (Hermes ne peut pas se relancer lui-même). */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {heureParis} from './limite.mjs';
import {lireSur, NOM, ISO, CAUSES, MODES, formeHoraire, momentDe} from './hermes-routines.mjs';

export const ACTIONS = ['lancer', 'pause', 'reprendre', 'horaire'];
const ETATS = ['fait', 'refusé', 'en cours', 'terminé', 'sans suite'];
const LANCES = {programme: 'programmé', jarvis: 'lancé à la main depuis JARVIS', limite: 'relancé après la limite du forfait', reveil: 'réveil par JARVIS (courrier, Canal)', main: 'lancé à la main sur le serveur'};
const ID = /^[a-f0-9]{16}$/;
export const ECART_LANCER = 5 * 60000, LANCERS_JOUR = 12, HORAIRES_JOUR = 6, SANS_REPONSE = 90000;
const HISTO_MAX = 30, RESUMES_MAX = 30, ORDRES_MAX = 60, RENDU_MAX = 6000;
/* les raisons d'un refus, en clair (les codes de root, liste fermée ; un code inconnu devient « refusé ») */
const RAISONS = {
  illisible: 'ordre illisible pour le serveur', routine: 'routine inconnue du serveur (relancer install.sh d’Hermes)', action: 'action inconnue du serveur', vieux: 'ordre arrivé trop tard (plus de 10 minutes)',
  rejoue: 'ordre déjà traité', 'pas-posee': 'la routine n’est pas posée chez Hermes', passerelle: 'Hermes est arrêté', garde: 'le garde du forfait a arrêté Hermes',
  limite: 'la limite du forfait Claude est atteinte', 'en-cours': 'un passage de cette routine est déjà en cours', pause: 'la routine est en pause : reprends-la d’abord', remise: 'la date de remise à zéro de la semaine n’est pas connue (le garde du forfait ne l’a pas encore lue)', jusqua: '« jusqu’à » ne vaut que pour une pause, et seulement jusqu’à la remise à zéro du forfait',
  'trop-tot': 'déjà lancée il y a moins de 5 minutes', plafond: 'plafond du jour atteint', hermes: 'Hermes a refusé', jours: 'jours inconnus', heures: 'heures illisibles (une à quatre)',
  pas: 'minutes hors du pas de 5', trop: 'quatre passages par jour au plus', forme: 'ces heures ne tiennent pas dans un seul horaire : même minute (9 h 15 et 13 h 15) ou même heure (9 h 00 et 9 h 15)',
  libre: 'expression libre refusée : des jours et des heures seulement', attente: 'un ordre pour cette routine attend déjà le serveur', indisponible: 'l’état des routines est indisponible', installation: 'le dossier des ordres n’existe pas sur ce serveur (relancer install.sh d’Hermes)',
  openbot: 'elle tourne dans OpenBot : on la lance, la met en pause ou change son horaire dans l’app OpenBot'};
const CONSEILS = {
  'limite du forfait': 'La limite du forfait Claude a coupé ce passage. Elle repart seule, une fois, après la levée de la limite ; tu peux aussi la relancer.',
  'réseau': 'Le réseau ou le service a coupé pendant le passage. Relance-la : c’est en général passager.',
  'résultat non envoyé': 'Le passage s’est fait, mais son compte rendu n’est pas parti. Regarde « Ce qu’elle a fait » : inutile de relancer pour ça.',
  'arrêtée à la main': 'Ce passage a été arrêté à la main. Relance-la si tu en as besoin.',
  erreur: 'Erreur pendant le passage. Si elle se répète, change ce qu’il faut puis relance-la.'};

const parmi = (v, liste, defaut) => (liste.includes(v) ? v : defaut);
const date = (v) => (typeof v === 'string' && ISO.test(v) && !isNaN(Date.parse(v)) ? v : null);
const ent = (v, min, max) => (Number.isInteger(v) && v >= min && v <= max ? v : null);
const ymd = (ms) => new Intl.DateTimeFormat('fr-CA', {timeZone: 'Europe/Paris'}).format(new Date(ms));

/* le texte d'une erreur écrit par root : déjà nettoyé là-bas (ordres.py, nettoyer_erreur), rebordé ici, et remasqué pour le peu qui
   ressemblerait encore à un secret (défense en profondeur : JARVIS ne suppose rien de ce qu'il lit) */
export function texteErreur(v, sain = () => true) {
  if (typeof v !== 'string' || !v.trim()) return null;
  const lignes = v.slice(0, 2000).replace(/[\u0000-\u0009\u000b-\u001f\u007f\u2028\u2029]/g, ' ').split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 8)
    .map((l) => l.replace(/\b[A-Za-z][a-z0-9+.-]{1,15}:\/\/[^\s<>"'`«»]+/g, (m) => { try { return new URL(m).hostname || '[adresse web]'; } catch { return '[adresse web]'; } }).replace(/\bsk-[A-Za-z0-9_-]{4,}/g, '[clé masquée]').replace(/\b(bearer|basic)\s+[A-Za-z0-9._~+/=-]{4,}/gi, '$1 [masqué]').replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g, '[adresse mail]')
      .replace(/(?:\/(?:home|etc|root))(?:\/[^\s:"'`,;()[\]<>«»]+)+/g, (m) => m.split('/').pop() || '[chemin]').slice(0, 160));
  const t = lignes.join('\n').slice(0, 600);
  if (!t) return null;
  return sain(t) ? t : '(détail masqué : il contenait un mot réservé)';
}

/* 0.110.0 (sa demande du 28/11/2026 : des parties de la veille du matin, voire des autres veilles, dans le mot de JARVIS sur la page d'accueil
   et sur l'accueil lui-même, « selon la pertinence ») : les points d'un rendu, sans IA. D'abord les puces rangées sous un intertitre « à
   faire / à voir / à décider / attend » ; sinon les premières puces, hors celles d'un intertitre « agenda » (l'accueil le montre déjà) ; sans
   puce, la première phrase. Trois points au plus, 120 caractères chacun. `signalDe` : le rendu annonce-t-il quelque chose qui mérite
   d'être remonté (une baisse sous son seuil, un oui attendu) ? « Rien d'urgent » n'en est pas un. */
const PUCE = /^(?:\d{1,2}[.)]|[-•*–])\s+/;
export function pointsDe(texte) {
  const lignes = String(texte || '').split('\n').map((x) => x.trim()).filter(Boolean), court = (x) => { const y = x.replace(/\s+/g, ' ').replace(/[.;\s]+$/, ''); return y.length > 120 ? y.slice(0, 117).trimEnd() + '…' : y; };
  let titre = ''; const faire = [], autres = [];
  for (const l of lignes) {
    if (PUCE.test(l)) { const p = court(l.replace(PUCE, '')); if (!p) continue; if (/à faire|a faire|à voir|à décider|à valider|attend|pour toi/i.test(titre)) faire.push(p); else if (!/agenda|rendez-vous|météo/i.test(titre)) autres.push(p); }
    else titre = l;
  }
  if (faire.length) return faire.slice(0, 3);
  if (autres.length) return autres.slice(0, 3);
  const corps = lignes.filter((l) => !PUCE.test(l) && !(l.length < 46 && (/:$/.test(l) || lignes.length > 1 && l === lignes[0] && !/[.!?]$/.test(l)))).join(' ');
  const m = /^(.{8,200}?[.!?…])(?=\s|$)/.exec(corps); return m ? [court(m[1]) + (/[.!?…]$/.test(m[1]) ? m[1].slice(-1) : '')].map((x) => x.replace(/([.!?…])\1$/, '$1')) : corps ? [court(corps)] : [];
}
export const signalDe = (texte) => /\b(baisse|sous (?:ton|le) seuil|bon prix|alerte|ton oui|à valider|attend ta réponse)\b/i.test(String(texte || ''));

/* ce qui remonte à l'accueil et dans le brief (0.110.0), dans l'ordre : la veille du matin du jour ; le réveil des 4 dernières heures s'il
   dit que quelque chose l'attend ; les prix du jour s'ils annoncent une vraie baisse ; le digest et le bilan le jour où ils passent ; les
   sorties, du jeudi au samedi, tant qu'elles ont moins de trois jours. Chaque entrée : {nom, libelle, points, at}. Heure de Paris. */
const jourParis = (ms) => new Intl.DateTimeFormat('en-CA', {timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit'}).format(new Date(ms));
const semParis = (ms) => new Intl.DateTimeFormat('en-GB', {timeZone: 'Europe/Paris', weekday: 'short'}).format(new Date(ms));
const UNE = {'veille-du-matin': 1, reveil: 2, 'prix-suivis': 3, 'digest-ia': 4, 'bilan-hebdo': 5, 'sorties-du-week-end': 6};
export function aLaUne(routines, t) {
  const out = [];
  for (const r of Array.isArray(routines) ? routines : []) {
    const rang = UNE[r && r.nom]; if (!rang) continue;
    const at = Number.isFinite(r.renduAt) ? r.renduAt : Number.isFinite(r.ditAt) ? r.ditAt : null, points = Array.isArray(r.points) && r.points.length ? r.points : r.dit ? [String(r.dit)] : [];
    if (at === null || at > t + 60000 || !points.length) continue;
    const jour = jourParis(at) === jourParis(t), signal = r.signal === true || signalDe(points.join(' '));
    const oui = r.nom === 'reveil' ? t - at <= 4 * 3600e3 && signal : r.nom === 'prix-suivis' ? jour && signal : r.nom === 'sorties-du-week-end' ? t - at <= 72 * 3600e3 && ['Thu', 'Fri', 'Sat'].includes(semParis(t)) : jour;
    if (oui) out.push({nom: r.nom, libelle: String(r.libelle || r.nom), points: points.slice(0, 3), at, rang});
  }
  return out.sort((a, b) => a.rang - b.rang).map(({rang, ...x}) => x);
}
/* la phrase du brief du matin : trois veilles au plus, deux points chacune */
export function veillesBrief(routines, t) {
  const u = aLaUne(routines, t).slice(0, 3); if (!u.length) return '';
  let s = ''; for (const x of u) { const p = x.libelle + ' : ' + x.points.slice(0, 2).join(' ; ').replace(/[.\s]+$/, '') + '.'; if ((s + ' ' + p).trim().length > 320) break; s = (s + ' ' + p).trim(); }
  return s;
}

/* 0.120.0 (sa demande du 30/11/2026 : « me donner la main pour mettre les routines en pause jusqu'au reset hebdomadaire ») : la remise à zéro
   de la semaine telle que le garde du forfait l'écrit dans usage.json (`remise` : « le JJ/MM à HH:MM », heure de Paris ; `fenetre` : « semaine… »).
   Rend l'instant (ms) de la prochaine remise, ou null (fenêtre de 5 heures, texte illisible, fichier absent). */
export function remiseDe(u, t) {
  if (!u || typeof u !== 'object' || !/semaine/i.test(String(u.fenetre || ''))) return null;
  const m = /(\d{1,2})\/(\d{1,2})\D{1,6}(\d{1,2})[:h](\d{2})/.exec(String(u.remise || '')); if (!m) return null;
  const [j, mo, hh, mi] = [+m[1], +m[2], +m[3], +m[4]]; if (!(j >= 1 && j <= 31 && mo >= 1 && mo <= 12 && hh <= 23 && mi <= 59)) return null;
  const fmt = new Intl.DateTimeFormat('en-GB', {timeZone: 'Europe/Paris', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit'});
  for (const an of [new Date(t).getUTCFullYear(), new Date(t).getUTCFullYear() + 1]) {
    const g = Date.UTC(an, mo - 1, j, hh, mi), q = Object.fromEntries(fmt.formatToParts(new Date(g)).map((x) => [x.type, x.value]));
    const e = g - (Date.UTC(+q.year, +q.month - 1, +q.day, +q.hour, +q.minute) - g);   /* l'heure de Paris ramenée en UTC */
    if (e > t - 864e5) return e;
  }
  return null;
}
const MARGE_REPRISE = 5 * 60000;   /* la reprise part cinq minutes après la remise à zéro */
export function createHermesAdmin({routines, dossierEtat, dossierOrdres, S, save, now = () => Date.now(), push = null, connues = () => ({}), sain = () => true, attente = () => null, remise = () => null, transferees = () => [], openbot = () => ({}), obr = null, log = () => {}}) {
  /* 0.158.0 (sa décision du 3/12/2026) : la Veille du matin, le Réveil et le Bilan sont à OpenBot, qui tourne dans son app et rend compte par
     routine_fin. `openbot` = {nom: {libelle, moment}} (jarvis-os/openbot/routines.conf) : ces routines sortent de la liste d'Hermes (sa copie
     est en pause) et forment la liste `openbot`, faite de leurs comptes rendus. Suite (sa décision : « JARVIS tient l'horaire ») : `obr`
     (openbot-routines.mjs) les déclenche à l'heure et prend Lancer, Pause, Reprendre, Horaire ; sans `obr`, tout ordre est refusé (409). */
  const OB = () => { let v; try { v = typeof openbot === 'function' ? openbot() : openbot; } catch { v = null; } return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; };
  const estOB = (nom) => Object.hasOwn(OB(), nom);
  const trSet = () => { const v = typeof transferees === 'function' ? transferees() : transferees; return new Set(Array.isArray(v) || v instanceof Set ? v : []); };
  const A = () => { if (!S.hermesAdmin || typeof S.hermesAdmin !== 'object') S.hermesAdmin = {}; const a = S.hermesAdmin; if (!Array.isArray(a.ordres)) a.ordres = []; if (!a.resumes || typeof a.resumes !== 'object') a.resumes = {}; if (!a.reprises || typeof a.reprises !== 'object' || Array.isArray(a.reprises)) a.reprises = {}; return a; };
  const remiseA = () => { let r = null; try { r = remise(); } catch { r = null; } return Number.isFinite(r) && r > now() ? r : null; };
  const repriseDe = (nom) => { const x = A().reprises[nom]; return x && Number.isFinite(x.le) ? x.le : null; };
  const h = (ms) => heureParis(ms, now()).replace(/^(\d)/, 'à $1');
  const libelle = (nom) => connues()[nom] || nom;

  /* ---------- ce que JARVIS garde lui-même : le résumé de routine_fin de chaque passage réel (déjà filtré : rien de bancaire) ---------- */
  function noterResume(nom, texte) {
    if (typeof nom !== 'string' || !NOM.test(nom)) return;
    const a = A(), t = String(texte || '').replace(/\s+/g, ' ').trim().slice(0, 300);
    if (t.length < 2) return;
    a.resumes[nom] = [...(Array.isArray(a.resumes[nom]) ? a.resumes[nom] : []), {at: now(), texte: t}].slice(-RESUMES_MAX);
    save();
  }
  /* 0.109.0 (sa demande du 28/11/2026 : la feuille d'une routine montre « le dernier résultat, genre la veille ou le dernier bilan ») : le
     rendu complet que routine_fin peut joindre. Un seul par routine (le dernier), 6000 caractères au plus, retours à la ligne gardés ; même
     filtre que le résumé (rien de bancaire) : refusé, il ne remplace rien. C'est un texte écrit par Hermes : une donnée, affichée telle quelle. */
  function noterRendu(nom, texte) {
    if (typeof nom !== 'string' || !NOM.test(nom) || !Object.hasOwn(connues(), nom)) return false;
    const t = String(texte || '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, RENDU_MAX);
    if (t.length < 2 || !sain(t)) return false;
    const a = A(); if (!a.rendus || typeof a.rendus !== 'object') a.rendus = {};
    a.rendus[nom] = {at: now(), texte: t}; save();
    return true;
  }
  const renduDe = (nom) => { const x = (A().rendus || {})[nom]; return x && Number.isFinite(x.at) && typeof x.texte === 'string' ? {at: x.at, texte: x.texte} : null; };
  const resumesDe = (nom) => (Array.isArray(A().resumes[nom]) ? A().resumes[nom] : []).filter((x) => x && Number.isFinite(x.at) && typeof x.texte === 'string');

  /* ---------- ce que root écrit, revalidé ---------- */
  function passage(x) {
    if (!x || typeof x !== 'object' || !date(x.fin)) return null;
    const resultat = parmi(x.resultat, ['ok', 'erreur'], null);
    if (!resultat) return null;
    const debut = date(x.debut) && Date.parse(x.debut) <= Date.parse(x.fin) ? x.debut : null, lance = parmi(x.lance, Object.keys(LANCES), 'programme');
    return {fin: x.fin, debut, duree: debut ? ent(x.duree, 0, 86400) : null, mode: parmi(x.mode, MODES, 'double'), resultat, cause: resultat === 'erreur' ? parmi(x.cause, CAUSES, 'erreur') : null,
      lance, lanceDit: LANCES[lance], ordre: typeof x.ordre === 'string' && ID.test(x.ordre) ? x.ordre : null, erreur: resultat === 'erreur' ? texteErreur(x.erreur, sain) : null};
  }
  function historiqueRoot(nom) {
    const l = lireSur(path.join(dossierEtat, 'historique.json'), 524288);
    const r = l.ok && l.json && typeof l.json === 'object' && l.json.v === 1 && l.json.routines && typeof l.json.routines === 'object' && !Array.isArray(l.json.routines) ? l.json.routines[nom] : null;
    return (Array.isArray(r) ? r : []).slice(-HISTO_MAX).map(passage).filter(Boolean).sort((a, b) => Date.parse(a.fin) - Date.parse(b.fin));
  }
  function ordresRoot() {
    const l = lireSur(path.join(dossierEtat, 'ordres.json'), 65536), m = new Map();
    const o = l.ok && l.json && typeof l.json === 'object' && l.json.v === 1 && Array.isArray(l.json.ordres) ? l.json.ordres : [];
    for (const x of o.slice(-80)) {
      if (!x || typeof x !== 'object' || typeof x.id !== 'string' || !ID.test(x.id)) continue;
      const etat = parmi(x.etat, ETATS, null); if (!etat) continue;
      m.set(x.id, {etat, raison: etat === 'refusé' ? (typeof x.raison === 'string' && Object.hasOwn(RAISONS, x.raison) ? x.raison : 'hermes') : null, traite: ent(x.traite, 1.5e9, 4.2e9), reprise: date(x.reprise), fin: date(x.fin),
        resultat: parmi(x.resultat, ['ok', 'erreur'], null), cause: parmi(x.cause, CAUSES, null)});
    }
    return m;
  }

  /* ---------- un ordre posé par JARVIS, vu avec la réponse de root ---------- */
  function vu(o, root) {
    const r = root.get(o.id), t = now(), quand = h(o.at);
    const base = {id: o.id, routine: o.routine, action: o.action, at: o.at, origine: !!o.origine, moment: o.moment || null};
    if (!r) return t - o.at > SANS_REPONSE
      ? {...base, etat: 'sans réponse', fini: true, texte: 'Demandé ' + quand + ', pas pris en compte : le serveur ne répond pas (session Serveur JARVIS, diagnostic.sh d’Hermes : la surveillance des ordres).'}
      : {...base, etat: 'posé', fini: false, texte: 'Demandé ' + quand + ' — en attente du serveur…'};
    if (r.etat === 'refusé') {
      const rep = r.reprise ? (r.raison === 'limite' ? ' : reprise vers ' + heureParis(Date.parse(r.reprise), t) + ', elle repartira seule' : ' : possible ' + h(Date.parse(r.reprise))) : '';
      return {...base, etat: 'refusé', fini: true, raison: r.raison, texte: 'Refusé ' + quand + ' : ' + RAISONS[r.raison] + rep + '.'};
    }
    if (r.etat === 'en cours') return {...base, etat: 'en cours', fini: false, texte: 'Demandé ' + quand + ' — en cours…'};
    if (r.etat === 'terminé') return {...base, etat: 'terminé', fini: true, resultat: r.resultat, cause: r.cause, fin: r.fin,
      texte: 'Lancée ' + quand + ', terminée ' + (r.fin ? h(Date.parse(r.fin)) : '') + ' : ' + (r.resultat === 'erreur' ? 'en erreur (' + (r.cause || 'erreur') + ').' : 'réussie.')};
    if (r.etat === 'sans suite') return {...base, etat: 'sans suite', fini: true, texte: 'Lancée ' + quand + ' : aucun passage vu au bout d’une heure (regarde l’état d’Hermes).'};
    const fait = {pause: 'En pause depuis ' + heureParis(o.at, t) + (Number.isFinite(o.jusqua) ? ', jusqu’à la remise à zéro du forfait (reprise ' + h(o.jusqua) + ').' : ', jusqu’à nouvel ordre.'), reprendre: 'Reprise ' + quand + '.', horaire: o.origine ? 'Horaire d’origine remis — pris en compte ' + quand + '.' : 'Horaire changé — pris en compte ' + quand + (o.moment ? ' : ' + o.moment : '') + '.'};
    return {...base, etat: 'fait', fini: true, texte: fait[o.action] || 'Fait ' + quand + '.'};
  }
  const derniers = (nom, root) => { const l = A().ordres.filter((o) => o.routine === nom); return l.length ? vu(l[l.length - 1], root) : null; };

  /* ---------- les plafonds, côté JARVIS (root reste le seul juge : ici, on répond tout de suite) ---------- */
  function refusRapide(nom, action, r, root) {
    const t = now(), miens = A().ordres, tenus = miens.filter((o) => (root.get(o.id) || {}).etat !== 'refusé'), jour = ymd(t);
    const der = miens.filter((o) => o.routine === nom).pop();
    if (der && !vu(der, root).fini && t - der.at < SANS_REPONSE && !root.get(der.id)) return {code: 'attente'};
    if (r && r.disponible) {
      const x = r.routines.find((y) => y.nom === nom);
      if (!x || !x.posee) return {code: 'pas-posee'};
      if (action === 'lancer') {
        if (r.garde.etat === 'a arrêté Hermes') return {code: 'garde'};
        if (r.passerelle !== 'active') return {code: 'passerelle'};
        if (x.pause || !x.active) return {code: 'pause'};
        if (x.enCours) return {code: 'en-cours'};
      }
    }
    if (action === 'lancer') {
      const enCours = tenus.filter((o) => o.routine === nom && o.action === 'lancer' && ['posé', 'en cours'].includes(vu(o, root).etat)).pop();
      if (enCours) return {code: 'en-cours'};
      const lances = tenus.filter((o) => o.action === 'lancer'), mien = lances.filter((o) => o.routine === nom).pop();
      if (mien && t - mien.at < ECART_LANCER) return {code: 'trop-tot', reprise: mien.at + ECART_LANCER};
      if (lances.filter((o) => ymd(o.at) === jour).length >= LANCERS_JOUR) return {code: 'plafond'};
    }
    if (action === 'horaire' && tenus.filter((o) => o.action === 'horaire' && ymd(o.at) === jour).length >= HORAIRES_JOUR) return {code: 'plafond'};
    return null;
  }
  const dire = (x) => RAISONS[x.code] + (x.reprise ? ' : possible ' + h(x.reprise) : '') + '.';

  /* ---------- poser un ordre : un petit fichier, écrit à côté puis glissé d'un coup dans le dossier que root surveille ---------- */
  function ecrire(ordre) {
    let d;
    try { d = fs.lstatSync(dossierOrdres); } catch { return 'installation'; }
    if (d.isSymbolicLink() || !d.isDirectory()) return 'installation';
    const tmpDir = dossierOrdres + '.tmp', tmp = path.join(tmpDir, 'ordre-' + ordre.id + '.json');
    try {
      fs.mkdirSync(tmpDir, {recursive: true, mode: 0o700});
      if (fs.lstatSync(tmpDir).isSymbolicLink()) return 'installation';
      fs.writeFileSync(tmp, JSON.stringify(ordre), {mode: 0o600, flag: 'wx'});
      fs.renameSync(tmp, path.join(dossierOrdres, 'ordre-' + ordre.id + '.json'));
      return null;
    } catch (e) { try { fs.rmSync(tmp, {force: true}); } catch { /* rien */ } log('[hermes] ordre impossible à poser (' + ((e && e.code) || e) + ')'); return 'installation'; }
  }
  /* {status, body} : 200 {ok, ordre}, 400 forme, 409 refus avec sa raison, 503 dossier absent */
  function poser(b) {
    const nom = String((b && b.nom) || ''), action = String((b && b.action) || '');
    if (!NOM.test(nom) || !Object.hasOwn(connues(), nom)) return {status: 400, body: {error: 'Routine inconnue.', code: 'routine'}};
    if (estOB(nom)) {
      if (!obr) return {status: 409, body: {error: 'Refusé : ' + RAISONS.openbot + '.', code: 'openbot'}};
      if (b.jusqua !== undefined) {
        if (action !== 'pause' || b.jusqua !== 'remise') return {status: 400, body: {error: 'Refusé : ' + RAISONS.jusqua + '.', code: 'jusqua'}};
        const rz = remiseA(); if (!rz) return {status: 409, body: {error: 'Refusé : ' + RAISONS.remise + '.', code: 'remise'}};
        const p = obr.poser({nom, action: 'pause'}); if (p.status !== 200) return p;
        A().reprises[nom] = {le: rz + MARGE_REPRISE, at: now()}; save(); return {status: 200, body: {...p.body, reprise: rz + MARGE_REPRISE}};
      }
      const p = obr.poser(b); if (p.status === 200 && (action === 'pause' || action === 'reprendre')) { delete A().reprises[nom]; save(); }
      return p;
    }
    if (!ACTIONS.includes(action)) return {status: 400, body: {error: 'Action inconnue (lancer, pause, reprendre, horaire).', code: 'action'}};
    /* 0.120.0 : « en pause jusqu'à la remise à zéro de la semaine » : pour root, une pause ordinaire ; JARVIS garde la reprise à poser (tick) */
    let reprise = null;
    if (b.jusqua !== undefined) {
      if (action !== 'pause' || b.jusqua !== 'remise') return {status: 400, body: {error: 'Refusé : ' + RAISONS.jusqua + '.', code: 'jusqua'}};
      const rz = remiseA(); if (!rz) return {status: 409, body: {error: 'Refusé : ' + RAISONS.remise + '.', code: 'remise'}};
      reprise = rz + MARGE_REPRISE;
      const deja = routines.lire(), xd = deja.disponible ? deja.routines.find((y) => y.nom === nom) : null;
      if (xd && xd.posee && (xd.pause || !xd.active)) { A().reprises[nom] = {le: reprise, at: now()}; save(); log('[hermes] reprise prévue : ' + nom); return {status: 200, body: {ok: true, ordre: null, reprise}}; }   /* déjà en pause : seule la reprise est gardée */
    }
    const ordre = {id: crypto.randomBytes(8).toString('hex'), routine: nom, action, at: Math.floor(now() / 1000)}, garde = {id: ordre.id, routine: nom, action, at: now(), ...(reprise ? {jusqua: reprise} : {})};
    if (action === 'horaire') {
      if (b.cron !== undefined || b.expr !== undefined || b.schedule !== undefined) return {status: 400, body: {error: 'Refusé : ' + RAISONS.libre + '.', code: 'libre'}};
      if (b.origine === true) { ordre.origine = true; garde.origine = true; }
      else {
        const f = formeHoraire(b.jours, b.heures);
        if (!f.ok) return {status: 400, body: {error: 'Refusé : ' + RAISONS[f.code] + '.', code: f.code}};
        ordre.jours = f.jours; ordre.heures = f.heures; garde.moment = momentDe(f);
      }
    }
    const r = routines.lire(), root = ordresRoot(), refus = refusRapide(nom, action, r, root);
    if (refus) return {status: 409, body: {error: 'Refusé : ' + dire(refus), code: refus.code}};
    const pb = ecrire(ordre);
    if (pb) return {status: 503, body: {error: 'Ordre impossible à poser : ' + RAISONS[pb] + '.', code: pb}};
    const a = A(); a.ordres = [...a.ordres, garde].slice(-ORDRES_MAX);
    if (action === 'pause' || action === 'reprendre') { delete a.reprises[nom]; if (reprise) a.reprises[nom] = {le: reprise, at: now()}; }   /* une pause simple ou une reprise à la main efface la reprise prévue */
    save();
    log('[hermes] ordre posé : ' + action + ' ' + nom);
    return {status: 200, body: {ok: true, ordre: vu(garde, root), ...(reprise ? {reprise} : {})}};
  }
  /* « Tout mettre en pause » / « Tout reprendre » : un ordre par routine posée qui n'y est pas déjà ; jamais « lancer » */
  function tout(action, jusqua) {
    if (!['pause', 'reprendre'].includes(action)) return {status: 400, body: {error: 'Seulement « pause » ou « reprendre ».', code: 'action'}};
    if (jusqua !== undefined && jusqua !== null && (action !== 'pause' || jusqua !== 'remise')) return {status: 400, body: {error: 'Refusé : ' + RAISONS.jusqua + '.', code: 'jusqua'}};
    if (jusqua && !remiseA()) return {status: 409, body: {error: 'Refusé : ' + RAISONS.remise + '.', code: 'remise'}};
    const r = routines.lire(), obs = obr ? routinesOpenBot().filter((x) => (action === 'pause' ? x.active : !!x.pause)) : [];
    if (!r.disponible && !obs.length) return {status: 409, body: {error: 'Refusé : ' + RAISONS.indisponible + ' (' + r.raison + ').', code: 'indisponible'}};
    if (!r.disponible) r.routines = [];
    const tr = trSet();
    const cibles = r.routines.filter((x) => x.posee && !estOB(x.nom) && (action === 'pause' ? !x.pause && x.active : (!tr.has(x.nom) && (!!x.pause || !x.active)))), faits = [], refus = [];
    for (const x of [...obs, ...cibles]) { const p = poser({nom: x.nom, action, ...(jusqua ? {jusqua} : {})}); (p.status === 200 ? faits : refus).push({nom: x.nom, libelle: x.libelle, ...(p.status === 200 ? {} : {raison: p.body.error})}); }
    return {status: 200, body: {ok: true, action, faits, refus, ...(jusqua ? {reprise: remiseA() + MARGE_REPRISE} : {})}};
  }

  /* ---------- la feuille d'une routine ---------- */
  function detail(nom) {
    if (typeof nom === 'string' && NOM.test(nom) && estOB(nom)) return detailOB(nom);
    if (typeof nom !== 'string' || !NOM.test(nom) || !Object.hasOwn(connues(), nom)) return {status: 404, body: {error: 'Routine inconnue.'}};
    const r = routines.lire(), t = now(), root = ordresRoot();
    const x = r.disponible ? r.routines.find((y) => y.nom === nom) || null : null;
    const histo = historiqueRoot(nom), res = resumesDe(nom);
    /* le résumé de routine_fin rejoint son passage : reçu entre le début du passage (ou 30 minutes avant sa fin) et 2 minutes après sa fin */
    const pris = new Set();
    for (const p of histo) {
      const fin = Date.parse(p.fin), deb = p.debut ? Date.parse(p.debut) : fin - 30 * 60000;
      const c = res.filter((y) => y.at >= deb - 5000 && y.at <= fin + 120000 && !pris.has(y)).pop();
      p.resume = c ? c.texte : null; if (c) pris.add(c);
    }
    const dernierFin = histo.length ? Date.parse(histo[histo.length - 1].fin) : 0;
    const enAttente = res.filter((y) => !pris.has(y) && y.at > dernierFin + 120000).map((y) => ({fin: new Date(y.at).toISOString().replace(/\.\d{3}Z$/, 'Z'), debut: null, duree: null, mode: 'réel', resultat: null, cause: null, lance: null, lanceDit: null, ordre: null, erreur: null, resume: y.texte, attente: true}));
    const passages = [...histo, ...enAttente].slice(-HISTO_MAX).reverse();
    const finis = histo.length, reussis = histo.filter((p) => p.resultat === 'ok').length, durees = histo.map((p) => p.duree).filter((d) => d !== null);
    /* l'erreur en détail : seulement si le DERNIER passage a échoué ; le texte nettoyé par root, s'il a celui de ce passage */
    let erreur = null;
    if (x && x.resultat === 'erreur') {
      const p = x.dernier ? histo.find((q) => Math.abs(Date.parse(q.fin) - Date.parse(x.dernier)) <= 30000 && q.resultat === 'erreur') : null;
      const att = (((attente() || {}).attente) || []).find((y) => y && y.nom === nom && Number.isFinite(y.reprise) && y.reprise * 1000 > t);
      erreur = {cause: x.cause, quand: x.dernier, detail: p ? p.erreur : null,
        conseil: x.cause === 'limite du forfait' && att ? 'La limite du forfait Claude a coupé ce passage : reprise vers ' + heureParis(att.reprise * 1000, t) + ', elle repartira seule.' : CONSEILS[x.cause] || CONSEILS.erreur,
        relancer: x.cause !== 'résultat non envoyé'};
    }
    const refus = refusRapide(nom, 'lancer', r, root);
    return {status: 200, body: {
      disponible: !!r.disponible, raison: r.disponible ? null : r.raison, at: r.at || null, passerelle: r.passerelle || null, garde: r.garde || null,
      routine: x || {nom, libelle: libelle(nom), posee: false, active: false, moment: '', mode: 'double', dernier: null, resultat: 'jamais', cause: null, prochain: null, pause: null, enCours: false, origine: '', modifie: false, forme: null, evenement: false},
      etat: !x ? 'inconnu' : !x.posee ? 'pas posée' : x.pause || !x.active ? 'en pause' : x.enCours ? 'en cours' : x.resultat === 'erreur' ? 'en erreur' : 'active',
      ordre: derniers(nom, root), peut: {lancer: !refus, raison: refus ? dire(refus) : null},
      resume: res.length ? {at: res[res.length - 1].at, texte: res[res.length - 1].texte} : null, rendu: renduDe(nom),
      historique: passages, stats: {passages: finis, reussis, taux: finis ? Math.round((reussis / finis) * 100) : null, dureeMoyenne: durees.length ? Math.round(durees.reduce((s, d) => s + d, 0) / durees.length) : null},
      erreur, plafonds: {lancersParJour: LANCERS_JOUR, ecartMinutes: ECART_LANCER / 60000, horairesParJour: HORAIRES_JOUR},
      remise: remiseA(), reprisePrevue: repriseDe(nom), ...(trSet().has(nom) ? {reprisePar: 'nod'} : {})}};
  }

  /* la liste (GET /api/hermes/routines) : le résumé de 0.92.0, avec pour chaque routine son dernier ordre encore en route */
  function enrichies(r) {
    const root = A().ordres.length ? ordresRoot() : null;
    /* 0.109.0 : « dit » = ce qu'elle a fait à son dernier passage, en une phrase (le résumé de routine_fin), pour la carte de la liste */
    /* 0.110.0 : pour l'accueil, les points du dernier rendu (`points`, `renduAt`, `signal`) ; à défaut la phrase et son heure (`ditAt`) */
    return r.routines.map((x) => { const o = root ? derniers(x.nom, root) : null, res = resumesDe(x.nom), der = res.length ? res[res.length - 1] : null, rd = renduDe(x.nom), pts = rd ? pointsDe(rd.texte) : [];
      return {...x, ...(repriseDe(x.nom) ? {reprisePrevue: repriseDe(x.nom)} : {}), ...(der ? {dit: der.texte, ditAt: der.at} : {}), ...(rd && pts.length ? {points: pts, renduAt: rd.at, signal: signalDe(rd.texte)} : {}), ...(o && !o.fini ? {ordre: {action: o.action, etat: o.etat, texte: o.texte}} : {})}; });
  }
  /* 0.158.0 : les routines d'OpenBot, faites de ce que JARVIS garde de leurs passages (routine_fin) */
  const isoDe = (ms) => new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z');
  function routinesOpenBot() {
    return Object.entries(OB()).filter(([nom]) => NOM.test(nom)).map(([nom, o]) => {
      const res = resumesDe(nom), der = res.length ? res[res.length - 1] : null, rd = renduDe(nom), pts = rd ? pointsDe(rd.texte) : [];
      const e = obr ? obr.etat(nom) : {};
      return {nom, libelle: String((o && o.libelle) || libelle(nom)).slice(0, 60), moment: String((o && o.moment) || '').slice(0, 80), posee: true, active: true, pause: null, mode: 'réel',
        dernier: der ? isoDe(der.at) : null, resultat: der ? 'ok' : 'jamais', cause: null, prochain: null, enCours: false, reprisePar: 'openbot',
        ...(obr ? {active: e.active, pause: e.pause, enCours: e.enCours, moment: e.moment, origine: e.origine, modifie: e.modifie, forme: e.forme, ...(e.ordre ? {ordre: e.ordre} : {}), ...(repriseDe(nom) ? {reprisePrevue: repriseDe(nom)} : {})} : {}),
        ...(der ? {dit: der.texte, ditAt: der.at} : {}), ...(rd && pts.length ? {points: pts, renduAt: rd.at, signal: signalDe(rd.texte)} : {})};
    });
  }
  function detailOB(nom) {
    const x = routinesOpenBot().find((y) => y.nom === nom), res = resumesDe(nom);
    const historique = res.slice(-HISTO_MAX).reverse().map((y) => ({fin: isoDe(y.at), debut: null, duree: null, mode: 'réel', resultat: 'ok', cause: null, lance: null, lanceDit: null, ordre: null, erreur: null, resume: y.texte}));
    const e = obr ? obr.etat(nom) : null, rf = e ? e.peut : {texte: RAISONS.openbot};
    return {status: 200, body: {disponible: true, raison: null, at: null, passerelle: null, garde: null, routine: x, etat: x.pause ? 'en pause' : x.enCours ? 'en cours' : 'active', ordre: e ? e.ordre : null, peut: {lancer: !rf, raison: rf ? rf.texte : null},
      resume: res.length ? {at: res[res.length - 1].at, texte: res[res.length - 1].texte} : null, rendu: renduDe(nom), historique,
      stats: {passages: res.length, reussis: res.length, taux: res.length ? 100 : null, dureeMoyenne: null}, erreur: null,
      plafonds: {lancersParJour: LANCERS_JOUR, ecartMinutes: ECART_LANCER / 60000, horairesParJour: HORAIRES_JOUR}, remise: remiseA(), reprisePrevue: repriseDe(nom), reprisePar: 'openbot'}};
  }
  function liste() {
    const r = routines.lire(), ob = routinesOpenBot();
    const rs = r.disponible ? enrichies(r).filter((x) => !estOB(x.nom)) : [], tr = trSet();
    const une = aLaUne([...ob, ...rs], now()).map((x) => x.nom);   /* « une » : son rang à l'accueil (1 = en premier), absent si rien à remonter */
    const obs = ob.map((x) => (une.includes(x.nom) ? {...x, une: une.indexOf(x.nom) + 1} : x));
    if (!r.disponible) return {...r, ...(obs.length ? {openbot: obs} : {})};
    const propres = [], transf = [];
    for (const x of rs) {
      const y = une.includes(x.nom) ? {...x, une: une.indexOf(x.nom) + 1} : x;
      if (tr.has(x.nom) && !x.active) transf.push({nom: x.nom, libelle: x.libelle, vers: 'nod'});
      else propres.push(tr.has(x.nom) ? {...y, reprisePar: 'nod'} : y);
    }
    return {...r, ...(remiseA() ? {remise: remiseA()} : {}), routines: propres, ...(transf.length ? {transferees: transf} : {}), ...(obs.length ? {openbot: obs} : {})};
  }

  /* ---------- la fin d'un passage lancé à la main : une notification, sans le détail de l'erreur ---------- */
  async function tick() {
    if (obr) { try { await obr.tick(); } catch (e) { log('[openbot] horaires : ' + ((e && e.message) || e)); } }
    /* 0.120.0 : les reprises prévues à la remise à zéro : l'ordre « reprendre » part, une fois ; il est prévenu, que root l'accepte ou non */
    for (const [nom, x] of Object.entries(A().reprises)) {
      if (x && Number.isFinite(x.le) && x.le > now()) continue;
      delete A().reprises[nom]; save();
      if (!x || !Number.isFinite(x.le) || !Object.hasOwn(connues(), nom)) continue;
      const p = poser({nom, action: 'reprendre'}), fait = p.status === 200;
      log('[hermes] remise à zéro : reprise de ' + nom + (fait ? '' : ' refusée (' + ((p.body && p.body.code) || '?') + ')'));
      if (push && S.push && S.push.subs && S.push.subs.length) await push.send({title: 'Hermes : « ' + libelle(nom) + ' » ' + (fait ? 'reprend' : 'reste en pause'), body: fait ? 'Le forfait de la semaine est remis à zéro : la pause que tu avais posée est finie.' : 'Le forfait est remis à zéro, mais la reprise n’a pas pu être demandée : reprends-la dans JARVIS.', url: '/#voir-routine-' + nom, tag: 'hermes-reprise-' + nom}, {urgency: 'normal'}).catch(() => {});
    }
    const a = A(), suivis = a.ordres.filter((o) => o.action === 'lancer' && !o.notifie && now() - o.at < 3 * 3600e3);
    if (!suivis.length) return 0;
    const root = ordresRoot(); let n = 0;
    for (const o of suivis) {
      const v = vu(o, root);
      if (!['terminé', 'sans suite'].includes(v.etat)) { if (v.etat === 'refusé' || v.etat === 'sans réponse') o.notifie = true; continue; }
      o.notifie = true; n++;
      const lib = libelle(o.routine), ok = v.etat === 'terminé' && v.resultat === 'ok';
      const corps = v.etat === 'sans suite' ? 'Lancée depuis JARVIS ' + h(o.at) + ' : aucun passage vu au bout d’une heure.'
        : 'Lancée depuis JARVIS ' + h(o.at) + ' : ' + (ok ? 'réussie.' : 'en erreur (' + (v.cause || 'erreur') + '). Le détail est dans sa feuille, dans JARVIS.');
      if (push && S.push && S.push.subs && S.push.subs.length) await push.send({title: 'Hermes : « ' + lib + ' » ' + (ok ? 'terminée' : v.etat === 'sans suite' ? 'sans suite' : 'en erreur'), body: corps, url: '/#voir-routine-' + o.routine, tag: 'hermes-ordre-' + o.id}, {urgency: 'normal'}).catch(() => {});
    }
    save();
    return n;
  }

  /* ---------- les routes (toutes derrière `authed` : un appareil relié, verrou passé) ---------- */
  async function traiter(req, p, url, {readBody}) {
    if (p === '/api/hermes/routine' && req.method === 'GET') return detail(String(url.searchParams.get('nom') || ''));
    if (p === '/api/hermes/routine/ordre' && req.method === 'POST') return poser(await readBody(req));
    if (p === '/api/hermes/routines/ordre' && req.method === 'POST') { const b = await readBody(req); return tout(String((b && b.action) || ''), b && b.jusqua !== undefined ? b.jusqua : undefined); }
    return null;
  }
  /* 0.110.0 : la phrase des veilles pour le brief du matin (rien d'autre de la liste n'en sort) */
  const veilles = () => { const r = routines.lire(); return veillesBrief([...routinesOpenBot(), ...(r && r.disponible ? enrichies(r).filter((x) => !estOB(x.nom)) : [])], now()); };
  return {traiter, detail, poser, tout, liste, tick, noterResume, resumesDe, noterRendu, renduDe, veilles};
}
