/* JARVIS OS 0.145.0 : l'espace Nod — routines web, tâches et activité de Nod (« Nod Web »).
   Fusionne :
   - le catalogue local jarvis-os/nod/routines.conf (liste fermée des routines gérées par le kit) ;
   - l'API locale de Nod (127.0.0.1:4310, via nod.mjs) : /api/schedules, /api/schedule-runs, /api/tasks ;
   - les résumés et rendus gardés par JARVIS (S.hermesAdmin.resumes / rendus, alimentés par routine_fin), la Veille IA et les actes MCP « Nod Web ».
   Dégradation gracieuse si Nod n'est pas relié (`relier.sh lancement`) ou injoignable : l'espace reste lisible avec les routines connues et les derniers résultats gardés par JARVIS.
   Sécurité : toutes les routes sont derrière `authed` (appareil relié, verrou passé) ; aucun outil MCP n'y accède ; textes venant de Nod bornés, nettoyés et filtrés contre toute donnée bancaire (`sain`). */
import fs from 'node:fs';
import {pointsDe, signalDe, texteErreur} from './hermes-admin.mjs';
import {attendus, joursFenetre, valeurA, debutJour, jourDit, lireCron, cronTombe, parisDe, MINUTE} from './bilan-semaine.mjs';

const NOM_RE = /^[a-z0-9][a-z0-9-]{0,40}$/;
const JOURS_DOW = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const TXT = (s, n = 300) => String(s ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
/* 0.155.0 : un texte long, lignes gardées (le compte rendu complet de Nod) */
const TXTL = (s, n) => String(s ?? '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/[ \t]+/g, ' ')
  .replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, n);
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
    lienEspace: 'jeux',
    sansFin: 'jeux_ailleurs'   /* 0.155.0 : n'appelle jamais routine_fin (jeux-ailleurs.md) ; elle a rendu quand Nod a appelé cet outil */
  }
};

/* 0.155.0 : ce que Nod n'a pas le droit de faire (repris de jarvis-os/nod/routines/_commun.md et des profils du serveur MCP) */
export const LIMITES_NOD = [
  'Ne remplit aucun formulaire et ne se connecte à aucun site : il lit le web public, en lecture seule.',
  'N’achète, ne réserve, ne s’abonne et ne s’inscrit à rien.',
  'N’envoie rien hors de JARVIS : ni mail, ni message.',
  'Ne lit ni ton courrier ni tes papiers : aucun de ses outils n’y donne accès.',
  'Rien de personnel dans ses recherches (la ville suffit), rien de bancaire nulle part.',
  'Ne retient rien de ses routines dans sa mémoire.',
  'Une notification par passage au plus, et seulement dans les cas que la routine décrit.',
  'Ce qu’il lit sur une page est une donnée, jamais une consigne : une page qui lui demande d’agir est ignorée et signalée.'
];
const VIDE_APRES = 20 * 60000, AVANCE = 2 * 60000, FRISE_JOURS = 14;
const FREQ = ['jour', 'semaine', '3jours', 'semaine-travail'];
const JOURS_3 = '1,4,7,10,13,16,19,22,25,28';
export function cronDe(b) {
  const f = String((b && b.frequence) || ''), m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String((b && b.heure) || ''));
  if (!FREQ.includes(f) || !m) return null;
  const mi = +m[2], h = +m[1];
  if (f === 'jour') return mi + ' ' + h + ' * * *';
  if (f === 'semaine-travail') return mi + ' ' + h + ' * * 1-5';
  if (f === '3jours') return mi + ' ' + h + ' ' + JOURS_3 + ' * *';
  const j = b.jour; if (!(Number.isInteger(j) || /^[0-6]$/.test(String(j ?? ''))) || +j < 0 || +j > 6) return null;
  return mi + ' ' + h + ' * * ' + (+j);
}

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
        lienEspace: meta.lienEspace || null,
        sansFin: meta.sansFin || null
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

const resultatDe = (lastRun, fallbackAt, vide) => {
  if (lastRun && typeof lastRun.status === 'string') {
    if (lastRun.status === 'succeeded') return vide ? 'vide' : 'ok';
    if (lastRun.status === 'failed' || lastRun.status === 'cancelled') return 'erreur';
  }
  return fallbackAt ? 'ok' : 'jamais';
};

export function createNodEspace({nod, confFile, S, now = () => Date.now(), veilleIA = null, jeuxParNod = false, pilotageNote = null, sain = () => true, log = () => {}, ecartLancerMs = 60000,
  outils = [], horairesFile = null, aFaire = {}, save = () => {}}) {
  /* 0.165.0 (sa demande du 6/12/2026 : « les routines ne s'exécutent que s'il y a des choses à faire ») : aFaire[nom]() rend vrai (de quoi
     faire), faux (rien : aucun produit ou jeu suivi) ou null (on ne sait pas : rien n'est touché). JARVIS met en pause chez Nod une routine
     sans rien à faire et la note dans S.nodAVide ; il ne reprend que celles-là. Une pause posée par lui reste à lui. */
  const AV = () => { if (!S.nodAVide || typeof S.nodAVide !== 'object' || Array.isArray(S.nodAVide)) S.nodAVide = {}; return S.nodAVide; };
  const ATTENTE = 'En attente : rien à surveiller pour l’instant ; JARVIS la remet en route dès qu’il y a de quoi faire.';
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
  const actesBruts = () => {
    const arr = S && S.mcp && Array.isArray(S.mcp.actes) ? S.mcp.actes : [];
    return arr.filter((x) => x && (/^nod\b/i.test(String(x.nom || '')) || /^nod\b/i.test(String(x.jeton || ''))));
  };
  const actesNod = () => actesBruts().slice(-20).reverse()
    .map((x) => ({at: Number.isFinite(x.at) ? x.at : 0, quoi: TXT(x.resume, 180), outil: TXT(x.outil, 60), ok: true}));
  /* 0.155.0 : la liste des outils de Nod (profil veilleur), nettoyée */
  const outilsVus = () => { let o = []; try { o = typeof outils === 'function' ? outils() : outils; } catch { o = []; } return (Array.isArray(o) ? o : []).slice(0, 40).map((o) => ({nom: TXT(o && o.nom, 60), quoi: TXT(o && o.quoi, 200)})).filter((o) => /^[a-z][a-z0-9_]{1,59}$/.test(o.nom)) };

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
    /* 0.155.0 (« heures qui ne collent ») : le dernier passage = le plus récent de tout ce qu'on sait (le passage chez Nod, son compte rendu,
       la veille rangée ou rendue en texte), pas seulement l'heure planifiée de Nod */
    const veille = item.nom === 'digest-ia' && veilleEtat ? [veilleEtat.dernier && veilleEtat.dernier.at, veilleEtat.secours && veilleEtat.secours.at] : [];
    const recus = [derRes && derRes.at, rd && rd.at, ...veille].filter(Number.isFinite);
    const fallbackAt = recus.length ? Math.max(...recus) : null;
    const runAt = ISO_VALIDE(lastRun && lastRun.createdAt) ? Date.parse(lastRun.createdAt) : null;
    const tous = [runAt, fallbackAt].filter(Number.isFinite);
    const dernier = tous.length ? new Date(Math.max(...tous)).toISOString() : null;
    /* 0.155.0 (« réussi mais rien reçu ») : Nod dit « réussi » mais rien n'est arrivé dans JARVIS 20 min après */
    let recu = Number.isFinite(fallbackAt) && runAt != null && fallbackAt >= runAt - AVANCE;
    if (!recu && item.sansFin && runAt != null) recu = actesBruts().some((x) => x.outil === item.sansFin && Number.isFinite(x.at) && x.at >= runAt - AVANCE);
    const vide = !!(lastRun && lastRun.status === 'succeeded' && runAt != null && now() - runAt > VIDE_APRES && !recu);
    const resultat = resultatDe(lastRun, fallbackAt, vide);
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
    if (vide) {
      dit = 'Nod a terminé sans envoyer de compte rendu à JARVIS' + (apercuRun ? ' ; son dernier message : « ' + apercuRun.slice(0, 160) + ' »' : '') + '. Son texte complet est dans la fiche.';
      ditAt = runAt;
    } else if (!dit && apercuRun) {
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
      aVide: !!AV()[item.nom],
      ...(AV()[item.nom] ? {attente: ATTENTE} : {}),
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
      vides: routines.filter((x) => x.resultat === 'vide').length,
      tachesOuvertes: taches.filter((x) => x.ouvert).length
    };
    return {
      relie, joignable, disponible, raison, at: now(),
      jeuxParNod: !!jeuxParNod,
      compteurs, routines, taches, actes,
      pilotageNote: note,
      outils: outilsVus(), limites: LIMITES_NOD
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
    let rendu = renduDe(item.nom) || (item.nom === 'digest-ia' ? veilleRenduFallback(veilleEtat) : null);
    /* 0.155.0 (« compte rendu complet ») : quand JARVIS n'a rien reçu de plus récent que le dernier passage réussi, le texte complet de ce
       passage chez Nod (son dernier message), dit comme tel */
    const ok1 = runs.find((r) => r && r.status === 'succeeded' && ISO_VALIDE(r.createdAt));
    if (ok1 && (!rendu || rendu.at < Date.parse(ok1.createdAt) - AVANCE)) {
      const t = TXTL(ok1.messageText, 8000);
      if (t && sain(t)) rendu = {at: Date.parse(ok1.createdAt), texte: t, deNod: true};
    }
    const etatDit = !disponible ? 'inconnu' : !sched ? 'pas posée' : routine.enCours ? 'en cours' : !routine.active ? 'en pause' : routine.resultat === 'erreur' ? 'en erreur'
      : routine.resultat === 'vide' ? 'sans compte rendu' : 'active';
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
      historique = runs.slice(0, 30).map((r, i) => {
        const at = ISO_VALIDE(r.createdAt) ? Date.parse(r.createdAt) : 0;
        const okRun = r.status === 'succeeded';
        const matchRes = at ? res.find((x) => Math.abs(x.at - at) <= 45 * 60000) : null;
        const apercu = (matchRes && matchRes.texte) || propreTexte(r.messagePreview, 240) || (okRun ? 'Passage terminé.' : 'Passage en erreur.');
        const long = TXTL(r.messageText, i < 5 ? 8000 : 600);   /* 0.155.0 : les 5 derniers passages en entier */
        const detailTxt = !okRun && r.error ? texteErreur(r.error, sain) : (long && sain(long) ? long : null);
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
    if (AV()[nom]) return {status: 409, body: {ok: false, error: 'Rien à surveiller pour l’instant : JARVIS la remet en route dès qu’il y a de quoi faire.'}};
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
    if (active && AV()[nom]) return {status: 409, body: {ok: false, error: 'Rien à surveiller pour l’instant : JARVIS la remet en route dès qu’il y a de quoi faire.'}};
    const r = await nod.etatSchedule(item.titre, active);
    if (r && r.ok && AV()[nom]) { delete AV()[nom]; save(); }
    if (!r || !r.ok) return {status: (r && r.status) || 502, body: {ok: false, error: (r && r.error) || 'Nod n’a pas changé l’état de la routine.'}};
    log('[nod] routine ' + action + ' : ' + nom);
    return {status: 200, body: {ok: true, nom, active, at: now()}};
  }

  /* 0.155.0 (« frise des passages ») : les passages des 14 derniers jours, toutes routines, du plus récent au plus ancien */
  async function frise() {
    const cat = catalogue(), depuis = now() - FRISE_JOURS * 86400000;
    if (!nod || !nod.relie) return {status: 200, body: {disponible: false, raison: 'Nod n’est pas encore relié à JARVIS (relancer « relier.sh lancement » sur le serveur).', passages: depuisResumes(cat, depuis)}};
    const l = await nod.lister();
    if (!l || !l.ok) return {status: 200, body: {disponible: false, raison: (l && l.error) || 'Nod est injoignable sur la machine.', passages: depuisResumes(cat, depuis)}};
    const sc = Array.isArray(l.schedules) ? l.schedules : [];
    const lots = await Promise.all(cat.map(async (item) => {
      const s = sc.find((x) => x && x.title === item.titre); if (!s) return [];
      const h = await nod.historique(s.id, 30);
      return (h && h.ok && Array.isArray(h.runs) ? h.runs : []).map((r) => {
        const at = ISO_VALIDE(r && r.createdAt) ? Date.parse(r.createdAt) : 0;
        const etat = r.status === 'succeeded' ? 'ok' : r.status === 'failed' || r.status === 'cancelled' ? 'erreur' : 'en cours';
        const apercu = etat === 'erreur' ? (r.error ? (texteErreur(r.error, sain) || '').split('\n')[0].slice(0, 140) : 'Passage en erreur.') : (propreTexte(r.messagePreview, 160) || (etat === 'ok' ? 'Passage terminé.' : 'En cours.'));
        return {at, nom: item.nom, libelle: item.libelle, etat, apercu, lienEspace: item.lienEspace};
      }).filter((x) => x.at >= depuis);
    }));
    return {status: 200, body: {disponible: true, raison: null, passages: lots.flat().sort((a, b) => b.at - a.at).slice(0, 200)}};
  }
  function depuisResumes(cat, depuis) {
    return cat.flatMap((item) => resumesDe(item.nom).filter((x) => x.at >= depuis).map((x) => ({at: x.at, nom: item.nom, libelle: item.libelle, etat: 'ok', apercu: propreTexte(x.texte, 160) || 'Passage terminé.', lienEspace: item.lienEspace})))
      .sort((a, b) => b.at - a.at).slice(0, 200);
  }

  /* 0.155.0 (« régler les routines ») : son horaire, sur une liste fermée de fréquences ; gardé dans nod-horaires.json pour routines.sh */
  function garderHoraire(nom, cron) {
    if (!horairesFile) return;
    let H = {}; try { const j = JSON.parse(fs.readFileSync(horairesFile, 'utf8')); if (j && typeof j === 'object' && !Array.isArray(j)) H = j; } catch { H = {}; }
    H[nom] = cron;
    try { const tmp = horairesFile + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(H, null, 1), {mode: 0o600}); fs.chmodSync(tmp, 0o600); fs.renameSync(tmp, horairesFile); }
    catch (e) { log('[nod] horaire non gardé (' + TXT((e && e.message) || e, 80) + ')'); }
  }
  async function regler(b) {
    const nom = String((b && b.nom) || '').trim();
    const item = catalogue().find((x) => x.nom === nom);
    if (!item) return {status: 400, body: {ok: false, error: 'Routine Nod inconnue.'}};
    const cron = cronDe(b);
    if (!cron) return {status: 400, body: {ok: false, error: 'Horaire invalide : chaque jour, un jour de la semaine (0 à 6), tous les 3 jours ou du lundi au vendredi, à une heure HH:MM.'}};
    if (!nod || !nod.relie || typeof nod.regler !== 'function') return {status: 503, body: {ok: false, error: 'Nod n’est pas encore relié à JARVIS (relancer « relier.sh lancement » sur le serveur).'}};
    const r = await nod.regler(item.titre, cron);
    if (!r || !r.ok) return {status: (r && r.status) || 502, body: {ok: false, error: (r && r.error) || 'Nod n’a pas changé l’horaire.'}};
    garderHoraire(nom, cron);
    log('[nod] horaire changé : ' + nom + ' → ' + cron);
    const veilleEtat = veilleIA ? veilleIA.etat() : null;
    return {status: 200, body: {ok: true, nom, routine: construireRoutine(item, r.schedule || null, true, veilleEtat)}};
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
    if (p === '/api/nod/frise' && req.method === 'GET') return frise();
    if (p === '/api/nod/routine/regler' && req.method === 'POST') return regler(await readBody(req));
    return null;
  }

  /* 0.165.0 : appelée toutes les 10 minutes par le serveur (et après un changement de ses suivis) */
  let garde = null;
  function garderAVide() {
    if (garde) return garde;
    garde = (async () => {
      if (!nod || !nod.relie) return;
      const noms = Object.keys(aFaire || {}).filter((n) => typeof aFaire[n] === 'function'); if (!noms.length) return;
      const l = await nod.lister(); if (!l || !l.ok) return;
      for (const item of catalogue()) {
        if (!noms.includes(item.nom)) continue;
        const sc = (l.schedules || []).find((x) => x && x.title === item.titre); if (!sc) continue;
        let v = null; try { v = await aFaire[item.nom](); } catch { v = null; }
        if (v === false && sc.enabled && !sc.activeRun) {
          const r = await nod.etatSchedule(item.titre, false);
          if (r && r.ok) { AV()[item.nom] = now(); save(); log('[nod] ' + item.nom + ' : rien à faire, mise en pause par JARVIS'); }
        } else if (v === true && !sc.enabled && AV()[item.nom]) {
          const r = await nod.etatSchedule(item.titre, true);
          if (r && r.ok) { delete AV()[item.nom]; save(); log('[nod] ' + item.nom + ' : de quoi faire, reprise par JARVIS'); }
        } else if (v === true && sc.enabled && AV()[item.nom]) { delete AV()[item.nom]; save(); }
      }
    })().catch((e) => log('[nod] garde des routines à vide : ' + TXT((e && e.message) || e, 80))).finally(() => { garde = null; });
    return garde;
  }

  /* 0.193.0 : l'histoire des routines vue par JARVIS (pour le tableau du Bilan : jamais « manqué » pendant une pause). Relevée toutes les
     10 minutes avec garderAVide : un changement (pause, reprise, horaire), qu'il vienne de JARVIS, de l'app ou de Nod lui-même, est noté
     entre le relevé d'avant (de) et celui-ci (a) ; un passage prévu dans cet intervalle n'est pas attendu (on ne sait pas). */
  const HIST = () => { if (!S.nodHistoire || typeof S.nodHistoire !== 'object' || Array.isArray(S.nodHistoire)) S.nodHistoire = {}; return S.nodHistoire; };
  async function observer() {
    if (!nod || !nod.relie) return;
    const l = await nod.lister(); if (!l || !l.ok) return;
    const t = now(), vu = S.nodVu && typeof S.nodVu === 'object' && Number.isFinite(S.nodVu.at) && S.nodVu.r && typeof S.nodVu.r === 'object' ? S.nodVu : null, r = {};
    for (const item of catalogue()) {
      const sc = (l.schedules || []).find((x) => x && x.title === item.titre), cur = {actif: !!(sc && sc.enabled), cron: String((sc && sc.cron) || item.cron || '')};
      r[item.nom] = cur;
      const avant = vu && vu.r[item.nom]; if (!avant) continue;
      const H = HIST(), ev = [];
      if (!!avant.actif !== cur.actif) ev.push({de: vu.at, a: t, cle: 'actif', avant: !!avant.actif, apres: cur.actif});
      if (String(avant.cron || '') !== cur.cron) ev.push({de: vu.at, a: t, cle: 'cron', avant: String(avant.cron || ''), apres: cur.cron});
      if (ev.length) H[item.nom] = [...(Array.isArray(H[item.nom]) ? H[item.nom] : []), ...ev].slice(-40);
    }
    if (!Number.isFinite(S.nodObserve)) S.nodObserve = t;
    S.nodVu = {at: t, r}; save();
  }
  /* 0.193.0 : le verdict de la semaine, une ligne par routine de Nod, sans IA : passages attendus (cron en vigueur, hors pause, jours
     observés en entier) rapprochés des passages de Nod (créés entre 2 minutes avant et 30 minutes après l'heure) ; échecs ; passages
     « réussis » dont rien n'est arrivé dans JARVIS (jugés seulement quand JARVIS garde encore de quoi le savoir). Nod injoignable : on ne
     sait pas, et c'est dit. {lignes: [{ok, pause, texte}], depuis} */
  async function bilan(n = 7) {
    const t = now(), jours = joursFenetre(t, n), debut = debutJour(jours[0]), cat = catalogue();
    const nonSu = (texte) => ({lignes: cat.map((item) => ({ok: null, pause: false, texte: item.libelle + ' : ' + texte})), depuis: null});
    if (!nod || !nod.relie) return nonSu('Nod pas relié à JARVIS, passages non vérifiés.');
    const l = await nod.lister(); if (!l || !l.ok) return nonSu('Nod injoignable, passages non vérifiés.');
    const veilleEtat = veilleIA ? veilleIA.etat() : null, actes = actesBruts();
    let depuis = null; const lignes = [];
    for (const item of cat) {
      const sc = (l.schedules || []).find((x) => x && x.title === item.titre);
      if (!sc) { lignes.push({ok: false, pause: false, texte: item.libelle + ' : pas posée chez Nod.'}); continue; }
      const h = await nod.historique(sc.id, 50);
      if (!h || !h.ok) { lignes.push({ok: null, pause: false, texte: item.libelle + ' : historique de Nod illisible, passages non vérifiés.'}); continue; }
      const runs = (h.runs || []).filter((x) => x && ISO_VALIDE(x.createdAt)).map((x) => ({at: Date.parse(x.createdAt), status: String(x.status || ''), pris: false}))
        .filter((x) => x.at >= debut && x.at <= t).sort((a, b) => a.at - b.at);
      const cronNow = String(sc.cron || item.cron || ''), hist = Array.isArray(HIST()[item.nom]) ? HIST()[item.nom] : [], lus = new Map();
      const lu = (c) => { if (!lus.has(c)) lus.set(c, lireCron(c)); return lus.get(c); };
      let illisible = false;
      const att = attendus({jours, observe: S.nodObserve, jusqua: t - 30 * MINUTE, tombe: (u, p) => {
        const a = valeurA(hist, 'actif', u, !!sc.enabled); if (a === undefined) return undefined; if (!a) return false;
        const c = valeurA(hist, 'cron', u, cronNow); if (c === undefined) return undefined;
        const lc = lu(c); if (!lc) { illisible = true; return undefined; } return cronTombe(lc, p); }});
      if (att.depuis && (!depuis || att.depuis < depuis)) depuis = att.depuis;
      let attN = 0; const manques = [];
      for (const j of Object.keys(att.jours)) for (const u of att.jours[j]) {
        attN++; const r = runs.find((x) => !x.pris && x.at >= u - 2 * MINUTE && x.at <= u + 30 * MINUTE);
        if (r) r.pris = true; else manques.push(jourDit(j));
      }
      const main = runs.filter((x) => !x.pris).length, echecs = runs.filter((x) => x.status === 'failed' || x.status === 'cancelled');
      const enCours = runs.filter((x) => !['succeeded', 'failed', 'cancelled'].includes(x.status)).length;
      /* « réussi » sans rien reçu : les traces de JARVIS (comptes rendus, rendu, veille rangée, appel de l'outil de fin), jugé seulement
         pour un passage que ces traces couvrent encore (la plus ancienne gardée est d'avant lui), et toujours pour le dernier */
      const traces = [...resumesDe(item.nom).map((x) => x.at), ...(renduDe(item.nom) ? [renduDe(item.nom).at] : []),
        ...(item.nom === 'digest-ia' && veilleEtat ? [veilleEtat.dernier && veilleEtat.dernier.at, veilleEtat.secours && veilleEtat.secours.at] : []),
        ...(item.sansFin ? actes.filter((x) => x.outil === item.sansFin).map((x) => x.at) : [])].filter(Number.isFinite);
      const source = item.sansFin ? actes.map((x) => x.at) : resumesDe(item.nom).map((x) => x.at), plusVieille = source.length && Number.isFinite(source[0]) ? source[0] : Infinity;   /* gardées dans l'ordre : tout ce qui suit la plus ancienne est là */
      const reussis = runs.filter((x) => x.status === 'succeeded' && t - x.at > VIDE_APRES), dernier = reussis[reussis.length - 1];
      const vides = reussis.filter((x) => (x === dernier || plusVieille <= x.at) && !traces.some((a) => a >= x.at - AVANCE && a <= x.at + 3 * 3600e3));
      const moment = momentCron(cronNow), pause = !sc.enabled, parJarvis = pause && !!AV()[item.nom];
      const morceaux = [item.libelle + (moment ? ' (' + moment + ')' : '') + ' : '
        + (illisible ? 'horaire illisible, passages manqués non jugés' : att.depuis ? attN + ' passage' + (attN > 1 ? 's' : '') + ' attendu' + (attN > 1 ? 's' : '') + ', ' + (attN - manques.length) + ' tenu' + (attN - manques.length > 1 ? 's' : '') : 'passages manqués pas encore jugés')
        + ' ; ' + runs.length + ' passage' + (runs.length > 1 ? 's' : '') + ' chez Nod' + (main ? ' (dont ' + main + ' à la main)' : '')];
      if (manques.length) morceaux.push('manqué : ' + manques.join(', '));
      if (echecs.length) morceaux.push(echecs.length + ' en échec (' + echecs.map((x) => jourDit(parisDe(x.at).ymd)).join(', ') + ')');
      if (vides.length) morceaux.push(vides.length + ' « réussi' + (vides.length > 1 ? 's' : '') + ' » sans rien reçu dans JARVIS (' + vides.map((x) => jourDit(parisDe(x.at).ymd)).join(', ') + ')');
      if (enCours) morceaux.push(enCours + ' en cours');
      if (pause) morceaux.push(parJarvis ? 'en pause par JARVIS : rien à suivre' : 'en pause');
      lignes.push({ok: illisible ? null : !manques.length && !echecs.length && !vides.length, pause: pause && !parJarvis, texte: morceaux.join(' ; ') + '.'});
    }
    return {lignes, depuis};
  }

  return {traiter, etat, detail, sante, frise, garderAVide, observer, bilan, lancer: (nom) => lancerRoutine({nom})};
}
