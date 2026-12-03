/* JARVIS OS 0.145.0 : l'espace Nod — routines web, tâches et activité de Nod (« Nod Web »).
   Fusionne :
   - le catalogue local jarvis-os/nod/routines.conf (liste fermée des routines gérées par le kit) ;
   - l'API locale de Nod (127.0.0.1:4310, via nod.mjs) : /api/schedules, /api/schedule-runs, /api/tasks ;
   - les résumés et rendus gardés par JARVIS (S.hermesAdmin.resumes / rendus, alimentés par routine_fin), la Veille IA et les actes MCP « Nod Web ».
   Dégradation gracieuse si Nod n'est pas relié (`relier.sh lancement`) ou injoignable : l'espace reste lisible avec les routines connues et les derniers résultats gardés par JARVIS.
   Sécurité : toutes les routes sont derrière `authed` (appareil relié, verrou passé) ; aucun outil MCP n'y accède ; textes venant de Nod bornés, nettoyés et filtrés contre toute donnée bancaire (`sain`). */
import fs from 'node:fs';
import {pointsDe, signalDe, texteErreur} from './hermes-admin.mjs';

const NOM_RE = /^[a-z0-9][a-z0-9-]{0,40}$/;
const JOURS_DOW = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const TXT = (s, n = 300) => String(s ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const ISO_VALIDE = (v) => (typeof v === 'string' && !isNaN(Date.parse(v)) ? new Date(v).toISOString() : null);

const CATALOGUE = {
  'prix-suivis': {
    libelle: 'Prix suivis',
    quoi: 'Surveille tes produits suivis sur le web et te prévient dès qu’un prix passe sous ton seuil.',
    lienEspace: 'achats'
  },
  'sorties-du-week-end': {
    libelle: 'Sorties du week-end',
    quoi: 'Cherche 3 à 5 idées vérifiées pour le week-end selon la météo, ton agenda et l’âge de l’enfant.',
    lienEspace: 'sorties'
  },
  'digest-ia': {
    libelle: 'Veille IA',
    quoi: 'Passe en revue les sorties IA, agents, modèles et .NET, avec des exemples concrets pour ton système.',
    lienEspace: 'veille-ia'
  },
  'jeux-ailleurs': {
    libelle: 'Jeux : les prix ailleurs',
    quoi: 'Relève chaque soir les prix de tes jeux suivis hors PlayStation Store et Steam.',
    lienEspace: 'jeux'
  }
};

const STATUTS_TACHE = {
  running: 'en cours',
  queued: 'en attente',
  waiting: 'en attente',
  needs_you: 'attend ton oui',
  done: 'terminée',
  cancelled: 'annulée'
};

/* lit jarvis-os/nod/routines.conf : [{nom, cron, titre, libelle, quoi, lienEspace}] */
export function lireRoutinesNod(confFile) {
  const out = [];
  if (!confFile) return out;
  try {
    for (const l of fs.readFileSync(confFile, 'utf8').split('\n')) {
      if (/^\s*(#|$)/.test(l)) continue;
      const c = l.split('|').map((x) => x.trim());
      if (c.length < 3 || !NOM_RE.test(c[0])) continue;
      const nom = c[0], cron = c[1], titre = c.slice(2).join(' | ');
      const meta = CATALOGUE[nom] || {};
      out.push({
        nom,
        cron,
        titre,
        libelle: meta.libelle || titre.replace(/^JARVIS\s*:\s*/i, '').trim() || nom,
        quoi: meta.quoi || 'Routine web confiée à Nod.',
        lienEspace: meta.lienEspace || null
      });
    }
  } catch { /* fichier absent : liste vide */ }
  return out;
}

const suite = (m) => (m.length === 1 ? m[0] : m.slice(0, -1).join(', ') + ' et ' + m[m.length - 1]);
const fmtHeure = (h, mi) => Number(h) + ' h' + (Number(mi) ? ' ' + String(Number(mi)).padStart(2, '0') : '');

/* cron 5 champs → français lisible (« le dimanche à 9 h », « tous les 3 jours à 9 h 10 », « chaque jour à 18 h 20 ») */
export function momentCron(cron) {
  const s = String(cron || '').trim();
  const p = s.split(/\s+/);
  if (p.length !== 5) return s;
  const [mi, hr, dom, mon, dow] = p;
  if (!/^\d{1,2}$/.test(mi) || !/^\d{1,2}(?:,\d{1,2})*$/.test(hr) || mon !== '*') return s;
  const quand = 'à ' + suite(hr.split(',').map((h) => fmtHeure(h, mi)));
  if (dom === '*' && dow === '*') return 'chaque jour ' + quand;
  if (dom === '*' && dow === '1-5') return 'du lundi au vendredi ' + quand;
  if (dom === '*' && /^[0-7](?:,[0-7])*$/.test(dow)) {
    const js = [...new Set(dow.split(',').map((x) => (+x) % 7))];
    if (js.length === 7) return 'chaque jour ' + quand;
    return suite(js.map((j) => 'le ' + JOURS_DOW[j])) + ' ' + quand;
  }
  if (dow === '*' && /^\*\/(\d{1,2})$/.test(dom)) {
    const k = +dom.slice(2);
    return (k > 1 ? 'tous les ' + k + ' jours ' : 'chaque jour ') + quand;
  }
  if (dow === '*' && /^\d{1,2}(?:,\d{1,2}){2,}$/.test(dom)) {
    const ns = dom.split(',').map(Number);
    const pas = ns[1] - ns[0];
    if (pas > 1 && ns.every((v, i) => i === 0 || v - ns[i - 1] === pas)) {
      return 'tous les ' + pas + ' jours ' + quand;
    }
  }
  if (dow === '*' && /^\d{1,2}$/.test(dom)) {
    const j = +dom;
    return 'le ' + (j === 1 ? '1er' : j) + ' du mois ' + quand;
  }
  return s;
}

const resultatDe = (lastRun, fallbackAt) => {
  if (lastRun && typeof lastRun.status === 'string') {
    if (lastRun.status === 'succeeded') return 'ok';
    if (lastRun.status === 'failed' || lastRun.status === 'cancelled') return 'erreur';
  }
  return fallbackAt ? 'ok' : 'jamais';
};

export function createNodEspace({nod, confFile, S, now = () => Date.now(), veilleIA = null, jeuxParNod = false, pilotageNote = null, sain = () => true, log = () => {}, ecartLancerMs = 60000}) {
  let cache = {at: 0, list: []};
  const catalogue = () => {
    if (now() - cache.at < 60000 && cache.list.length) return cache.list;
    const list = lireRoutinesNod(confFile);
    cache = {at: now(), list};
    return list;
  };
  const derniersLancers = new Map();
  const enCooldown = (nom) => { const t0 = derniersLancers.get(nom); return Number.isFinite(t0) && now() - t0 < ecartLancerMs; };

  const propreTexte = (v, max = 300) => {
    const t = TXT(v, max);
    if (!t) return null;
    return sain(t) ? t : null;
  };

  /* lectures directes de S.hermesAdmin (sans ajouter d'appel sur HERMES_ADMIN dans server.mjs) */
  const resumesDe = (nom) => {
    const arr = S && S.hermesAdmin && S.hermesAdmin.resumes && S.hermesAdmin.resumes[nom];
    return Array.isArray(arr) ? arr.filter((x) => x && Number.isFinite(x.at) && typeof x.texte === 'string') : [];
  };
  const renduDe = (nom) => {
    const x = S && S.hermesAdmin && S.hermesAdmin.rendus && S.hermesAdmin.rendus[nom];
    return x && Number.isFinite(x.at) && typeof x.texte === 'string' ? {at: x.at, texte: x.texte} : null;
  };
  const actesNod = () => {
    const arr = S && S.mcp && Array.isArray(S.mcp.actes) ? S.mcp.actes : [];
    return arr.filter((x) => x && (/^nod\b/i.test(String(x.nom || '')) || /^nod\b/i.test(String(x.jeton || '')))).slice(-20).reverse()
      .map((x) => ({at: Number.isFinite(x.at) ? x.at : 0, quoi: TXT(x.resume, 180), outil: TXT(x.outil, 60), ok: true}));
  };

  function veilleRenduFallback(v) {
    if (!v || !v.dernier || !Array.isArray(v.dernier.points) || !v.dernier.points.length) return null;
    const pts = v.dernier.points.map((p) => '- ' + p.titre + (p.chezToi ? ' : ' + p.chezToi : '')).join('\n');
    return {at: v.dernier.at, texte: 'Veille IA (' + v.dernier.points.length + ' points)\n\n' + pts};
  }

  function construireRoutine(item, sched, disponible, veilleEtat) {
    const res = resumesDe(item.nom), derRes = res.length ? res[res.length - 1] : null;
    const rd = renduDe(item.nom) || (item.nom === 'digest-ia' ? veilleRenduFallback(veilleEtat) : null);
    const pts = rd ? pointsDe(rd.texte) : [];
    const lastRun = sched && sched.lastRun && typeof sched.lastRun === 'object' ? sched.lastRun : null;
    const cron = (sched && typeof sched.cron === 'string' && sched.cron.trim()) || item.cron;
    const fallbackAt = (derRes && derRes.at) || (rd && rd.at) || (item.nom === 'digest-ia' && veilleEtat && veilleEtat.dernier ? veilleEtat.dernier.at : null);
    const dernier = ISO_VALIDE(lastRun && lastRun.createdAt) || (Number.isFinite(fallbackAt) ? new Date(fallbackAt).toISOString() : null);
    const resultat = resultatDe(lastRun, fallbackAt);
    const active = disponible ? !!(sched && sched.enabled) : false;
    const enCours = disponible ? !!(sched && sched.activeRun) : (item.nom === 'digest-ia' && !!(veilleEtat && veilleEtat.enCours));
    const prochain = disponible && sched && sched.enabled ? ISO_VALIDE(sched.nextRun) : null;
    const apercuRun = lastRun ? propreTexte(lastRun.messagePreview, 240) : null;
    let dit = derRes ? derRes.texte : null;
    let ditAt = derRes ? derRes.at : null;
    if (!dit && item.nom === 'digest-ia' && veilleEtat && veilleEtat.dernier && veilleEtat.dernier.points && veilleEtat.dernier.points.length) {
      const top = veilleEtat.dernier.aEssayer != null ? veilleEtat.dernier.points[veilleEtat.dernier.aEssayer] : veilleEtat.dernier.points[0];
      dit = veilleEtat.dernier.points.length + ' points' + (top ? ' — à essayer : ' + top.titre : '') + '.';
      ditAt = veilleEtat.dernier.at;
    }
    if (!dit && apercuRun) {
      dit = apercuRun;
      ditAt = dernier ? Date.parse(dernier) : null;
    }
    const errTxt = resultat === 'erreur' && lastRun && lastRun.error ? texteErreur(lastRun.error, sain) : null;
    return {
      nom: item.nom,
      titre: item.titre,
      libelle: item.libelle,
      quoi: item.quoi,
      cron,
      moment: momentCron(cron),
      timeZone: (sched && sched.timeZone) || 'Europe/Paris',
      posee: disponible ? !!sched : false,
      active,
      enCours,
      dernier,
      resultat,
      prochain,
      ...(dit ? {dit, ditAt} : {}),
      ...(rd && pts.length ? {points: pts, renduAt: rd.at, signal: signalDe(rd.texte)} : {}),
      lienEspace: item.lienEspace,
      lancable: disponible && !!sched && active && !enCours,
      erreurApercu: errTxt ? errTxt.split('\n')[0].slice(0, 140) : null
    };
  }

  function nettoyerTache(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const titre = propreTexte(raw.title, 160);
    if (!titre) return null;
    const rawResult = raw.result != null ? String(raw.result) : '';
    if (rawResult && !sain(rawResult)) return null;
    const rawNow = raw.now != null ? String(raw.now) : '';
    if (rawNow && !sain(rawNow)) return null;
    const statutCode = String(raw.status || '').toLowerCase();
    const closAt = ISO_VALIDE(raw.closedAt);
    const ouvert = !closAt && !['done', 'cancelled'].includes(statutCode);
    const etapes = Array.isArray(raw.steps) ? raw.steps.slice(0, 10).map((x) => propreTexte(typeof x === 'string' ? x : (x && x.title) || '', 120)).filter(Boolean) : [];
    const attente = Array.isArray(raw.waitingFor) ? raw.waitingFor.slice(0, 6).map((x) => propreTexte(x, 120)).filter(Boolean) : [];
    return {
      id: TXT(raw.id, 64),
      titre,
      statut: STATUTS_TACHE[statutCode] || TXT(statutCode, 40) || 'inconnue',
      ouvert,
      maintenant: propreTexte(raw.now, 240),
      attente,
      resultat: propreTexte(raw.result, 400),
      etapes,
      prochainControle: ISO_VALIDE(raw.nextCheck),
      majAt: ISO_VALIDE(raw.updatedAt),
      creeAt: ISO_VALIDE(raw.createdAt),
      closAt
    };
  }

  async function lireNote() {
    if (typeof pilotageNote !== 'function') return null;
    try { const n = await pilotageNote(); return propreTexte(n, 240); } catch { return null; }
  }

  async function etat() {
    const cat = catalogue(), veilleEtat = veilleIA ? veilleIA.etat() : null;
    const relie = !!(nod && nod.relie);
    let joignable = false, raison = null, schedules = [], tachesBrutes = [];
    if (!relie) {
      raison = 'Nod n’est pas encore relié à JARVIS (relancer « relier.sh lancement » sur le serveur).';
    } else {
      const [l, t] = await Promise.all([nod.lister(), nod.taches(20)]);
      if (l.ok) {
        joignable = true;
        schedules = Array.isArray(l.schedules) ? l.schedules : [];
        if (t && t.ok && Array.isArray(t.taches)) tachesBrutes = t.taches;
      } else {
        raison = l.error || 'Nod est injoignable sur la machine.';
      }
    }
    const disponible = relie && joignable;
    const routines = cat.map((item) => construireRoutine(item, schedules.find((s) => s && s.title === item.titre) || null, disponible, veilleEtat));
    const taches = tachesBrutes.map(nettoyerTache).filter(Boolean).slice(0, 20);
    const actes = actesNod();
    const note = await lireNote();
    const compteurs = {
      actives: routines.filter((x) => x.active).length,
      total: routines.length,
      enCours: routines.filter((x) => x.enCours).length,
      erreurs: routines.filter((x) => x.resultat === 'erreur').length,
      tachesOuvertes: taches.filter((x) => x.ouvert).length
    };
    return {
      relie, joignable, disponible, raison, at: now(),
      jeuxParNod: !!jeuxParNod,
      compteurs, routines, taches, actes,
      pilotageNote: note
    };
  }

  async function detail(nom) {
    const clean = String(nom || '').trim();
    if (!clean) return {status: 400, body: {error: 'Nom de routine demandé.'}};
    const item = catalogue().find((x) => x.nom === clean);
    if (!item) return {status: 404, body: {error: 'Routine Nod inconnue.'}};
    const veilleEtat = veilleIA ? veilleIA.etat() : null;
    const relie = !!(nod && nod.relie);
    let disponible = false, raison = null, sched = null, runs = [];
    if (!relie) {
      raison = 'Nod n’est pas encore relié à JARVIS (relancer « relier.sh lancement » sur le serveur).';
    } else {
      const l = await nod.lister();
      if (!l.ok) {
        raison = l.error || 'Nod est injoignable sur la machine.';
      } else {
        disponible = true;
        sched = (l.schedules || []).find((s) => s && s.title === item.titre) || null;
        if (sched) {
          const h = await nod.historique(sched.id, 30);
          if (h.ok && Array.isArray(h.runs)) runs = h.runs;
        }
      }
    }
    const routine = construireRoutine(item, sched, disponible, veilleEtat);
    const res = resumesDe(item.nom), derRes = res.length ? res[res.length - 1] : null;
    const rendu = renduDe(item.nom) || (item.nom === 'digest-ia' ? veilleRenduFallback(veilleEtat) : null);
    const etatDit = !disponible ? 'inconnu' : !sched ? 'pas posée' : routine.enCours ? 'en cours' : !routine.active ? 'en pause' : routine.resultat === 'erreur' ? 'en erreur' : 'active';
    let raisonAction = null;
    if (!disponible) raisonAction = raison;
    else if (!sched) raisonAction = 'La routine n’est pas posée dans Nod (relancer routines.sh sur le serveur).';
    else if (routine.enCours) raisonAction = 'Nod fait déjà cette routine : son résultat arrivera ici.';
    else if (!routine.active) raisonAction = 'La routine est en pause : reprends-la d’abord.';
    else if (enCooldown(item.nom)) raisonAction = 'Déjà lancée à l’instant : attends quelques secondes.';
    const peut = {
      lancer: disponible && !!sched && routine.active && !routine.enCours && !enCooldown(item.nom),
      pause: disponible && !!sched && !!sched.enabled && !routine.enCours,
      reprendre: disponible && !!sched && !sched.enabled,
      raison: raisonAction
    };
    let historique = [];
    if (runs.length) {
      historique = runs.slice(0, 30).map((r) => {
        const at = ISO_VALIDE(r.createdAt) ? Date.parse(r.createdAt) : 0;
        const okRun = r.status === 'succeeded';
        const matchRes = at ? res.find((x) => Math.abs(x.at - at) <= 45 * 60000) : null;
        const apercu = (matchRes && matchRes.texte) || propreTexte(r.messagePreview, 240) || (okRun ? 'Passage terminé.' : 'Passage en erreur.');
        const detailTxt = !okRun && r.error ? texteErreur(r.error, sain) : propreTexte(r.messageText, 600);
        return {at, ok: okRun, dureeMs: null, apercu, detail: detailTxt};
      });
    } else if (res.length) {
      historique = res.slice(-30).reverse().map((x) => ({at: x.at, ok: true, dureeMs: null, apercu: x.texte, detail: null}));
    }
    const passages = historique.length, reussis = historique.filter((x) => x.ok).length;
    const stats = {passages, reussis, taux: passages ? Math.round((reussis / passages) * 100) : null};
    const lastRun = sched && sched.lastRun;
    const erreur = routine.resultat === 'erreur' ? {
      quand: routine.dernier,
      detail: (lastRun && lastRun.error ? texteErreur(lastRun.error, sain) : null) || 'Erreur pendant le passage.',
      relancer: true
    } : null;
    return {
      status: 200,
      body: {
        disponible, raison, routine, etat: etatDit, peut,
        resume: derRes ? {at: derRes.at, texte: derRes.texte} : null,
        rendu, historique, stats, erreur, lienEspace: item.lienEspace
      }
    };
  }

  async function lancerRoutine(b) {
    const nom = String((b && b.nom) || '').trim();
    const item = catalogue().find((x) => x.nom === nom);
    if (!item) return {status: 400, body: {ok: false, error: 'Routine Nod inconnue.'}};
    if (!nod || !nod.relie) return {status: 503, body: {ok: false, error: 'Nod n’est pas encore relié à JARVIS (relancer « relier.sh lancement » sur le serveur).'}};
    if (enCooldown(nom)) return {status: 409, body: {ok: false, error: 'Déjà lancée à l’instant : attends quelques secondes.'}};
    const l = await nod.lister();
    if (!l || !l.ok) return {status: (l && l.status) || 502, body: {ok: false, error: (l && l.error) || 'Nod est injoignable sur la machine.'}};
    const sc = (l.schedules || []).find((x) => x && x.title === item.titre);
    if (sc && !sc.enabled) return {status: 409, body: {ok: false, error: 'La routine est en pause : reprends-la d’abord.'}};
    const r = await nod.lancer(item.titre);
    if (!r || !r.ok) return {status: (r && r.status) || 502, body: {ok: false, error: (r && r.error) || 'Nod n’a pas lancé la routine.'}};
    const t = now();
    derniersLancers.set(nom, t);
    log('[nod] routine lancée à la demande : ' + nom);
    return {status: 200, body: {ok: true, nom, lance: true, at: t}};
  }

  async function changerEtat(b) {
    const nom = String((b && b.nom) || '').trim();
    const action = String((b && b.action) || '').trim();
    const item = catalogue().find((x) => x.nom === nom);
    if (!item) return {status: 400, body: {ok: false, error: 'Routine Nod inconnue.'}};
    if (action !== 'pause' && action !== 'reprendre') return {status: 400, body: {ok: false, error: 'Action attendue : « pause » ou « reprendre ».'}};
    if (!nod || !nod.relie) return {status: 503, body: {ok: false, error: 'Nod n’est pas encore relié à JARVIS (relancer « relier.sh lancement » sur le serveur).'}};
    const active = action === 'reprendre';
    const r = await nod.etatSchedule(item.titre, active);
    if (!r || !r.ok) return {status: (r && r.status) || 502, body: {ok: false, error: (r && r.error) || 'Nod n’a pas changé l’état de la routine.'}};
    log('[nod] routine ' + action + ' : ' + nom);
    return {status: 200, body: {ok: true, nom, active, at: now()}};
  }

  async function sante() {
    if (!nod || !nod.relie) return null;
    const l = await nod.lister();
    if (!l.ok) return {nom: 'Routines de Nod', ok: false, detail: l.error || 'Nod est injoignable.', pousser: false};
    const cat = catalogue(), sc = Array.isArray(l.schedules) ? l.schedules : [];
    const nos = cat.map((item) => ({item, s: sc.find((x) => x && x.title === item.titre) || null}));
    const posees = nos.filter((x) => x.s), pauses = posees.filter((x) => !x.s.enabled).length;
    const errs = posees.filter((x) => x.s.lastRun && (x.s.lastRun.status === 'failed' || x.s.lastRun.status === 'cancelled'));
    const parts = [
      posees.length + ' routine' + (posees.length > 1 ? 's' : '') + ' en direct' + (pauses ? ' (' + pauses + ' en pause)' : ''),
      errs.length ? 'en erreur au dernier passage : ' + errs.slice(0, 4).map((x) => x.item.libelle).join(', ') : ''
    ].filter(Boolean);
    return {nom: 'Routines de Nod', ok: true, detail: parts.join(' ; ') + '.', pousser: false};
  }

  async function traiter(req, p, url, {readBody}) {
    if (p === '/api/nod' && req.method === 'GET') return {status: 200, body: await etat()};
    if (p === '/api/nod/routine' && req.method === 'GET') return detail(url.searchParams.get('nom'));
    if (p === '/api/nod/routine/lancer' && req.method === 'POST') return lancerRoutine(await readBody(req));
    if (p === '/api/nod/routine/etat' && req.method === 'POST') return changerEtat(await readBody(req));
    return null;
  }

  return {traiter, etat, detail, sante};
}
