/* Banc de l'espace Nod (0.145.0) : catalogue routines.conf, fusion API Nod + routine_fin + Veille IA + actes MCP,
   tâches assainies, lancement manuel / pause / reprise sur liste fermée, dégradation gracieuse si Nod non relié ou injoignable. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createNodEspace, momentCron} from '../nod-espace.mjs';

let n = 0, ko = 0;
const ok = (t, c, d) => { n++; if (c) console.log('OK    ' + t); else { ko++; console.log('ÉCHEC ' + t + (d !== undefined ? ' :: ' + d : '')); } };
const J_ = (x) => JSON.stringify(x);

const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'nod-espace-'));
const CONF = path.join(DIR, 'routines.conf');
fs.writeFileSync(CONF, [
  '# routines Nod du banc',
  'prix-suivis         | 0 9 * * 0   | JARVIS : Prix suivis',
  'sorties-du-week-end | 0 19 * * 4 | JARVIS : Sorties du week-end',
  'digest-ia           | 10 9 1,4,7,10,13,16,19,22,25,28 * * | JARVIS : Veille IA (tous les 3 jours)',
  'jeux-ailleurs       | 20 18 * * *  | JARVIS : Jeux, les prix ailleurs'
].join('\n'));

try {
  /* 1. Formatage cron lisible FR */
  ok('momentCron : traduit les 4 crons de Nod en français lisible',
    momentCron('0 9 * * 0') === 'le dimanche à 9 h'
    && momentCron('0 19 * * 4') === 'le jeudi à 19 h'
    && momentCron('10 9 1,4,7,10,13,16,19,22,25,28 * *') === 'tous les 3 jours à 9 h 10'
    && momentCron('20 18 * * *') === 'chaque jour à 18 h 20',
    J_([momentCron('0 9 * * 0'), momentCron('0 19 * * 4'), momentCron('10 9 1,4,7,10,13,16,19,22,25,28 * *'), momentCron('20 18 * * *')]));

  /* 2. État complet avec Nod relié + tâches + actes + routine_fin + Veille IA */
  let T = Date.parse('2026-12-04T10:00:00Z');
  const now = () => T;
  const schedules = [
    {id: 'id-prix', title: 'JARVIS : Prix suivis', cron: '0 9 * * 0', timeZone: 'Europe/Paris', enabled: true, revision: 2, nextRun: '2026-12-06T08:00:00.000Z', lastRun: {id: 'rp1', status: 'succeeded', createdAt: '2026-12-03T08:00:00.000Z', error: null, messagePreview: 'Aucun produit suivi'}, activeRun: null},
    {id: 'id-sorties', title: 'JARVIS : Sorties du week-end', cron: '0 19 * * 4', timeZone: 'Europe/Paris', enabled: false, revision: 3, nextRun: null, lastRun: {id: 'rs1', status: 'failed', createdAt: '2026-12-03T18:00:00.000Z', error: 'Timeout sur https://u:p@site.exemple/agenda Bearer secret123', messagePreview: null}, activeRun: null},
    {id: 'id-veille', title: 'JARVIS : Veille IA (tous les 3 jours)', cron: '10 9 1,4,7,10,13,16,19,22,25,28 * *', timeZone: 'Europe/Paris', enabled: true, revision: 5, nextRun: '2026-12-07T08:10:00.000Z', lastRun: {id: 'rv1', status: 'succeeded', createdAt: '2026-12-04T08:10:00.000Z', error: null, messagePreview: '4 points'}, activeRun: null},
    {id: 'id-jeux', title: 'JARVIS : Jeux, les prix ailleurs', cron: '20 18 * * *', timeZone: 'Europe/Paris', enabled: true, revision: 1, nextRun: '2026-12-04T17:20:00.000Z', lastRun: {id: 'rj1', status: 'succeeded', createdAt: '2026-12-03T17:20:00.000Z', error: null, messagePreview: '2 jeux relevés'}, activeRun: null}
  ];
  const runsById = {
    'id-veille': [{id: 'rv1', scheduleId: 'id-veille', status: 'succeeded', createdAt: '2026-12-04T08:10:00.000Z', error: null, messagePreview: '4 points', messageText: '4 points trouvés'},
      {id: 'rv0', scheduleId: 'id-veille', status: 'failed', createdAt: '2026-12-01T08:10:00.000Z', error: 'ConnectError sk-12345678', messagePreview: null, messageText: null}],
    'id-sorties': [{id: 'rs1', scheduleId: 'id-sorties', status: 'failed', createdAt: '2026-12-03T18:00:00.000Z', error: 'Timeout sur https://u:p@site.exemple/agenda Bearer secret123', messagePreview: null, messageText: null}]
  };
  const tasks = [
    {id: 'tk1', title: 'Vérifier créneaux mairie', status: 'running', now: 'Ouverture du calendrier', doneWhen: 'Créneau trouvé', steps: ['Ouvrir page', 'Lire créneaux'], waitingFor: [], nextCheck: '2026-12-04T11:00:00.000Z', createdAt: '2026-12-04T09:00:00.000Z', updatedAt: '2026-12-04T09:50:00.000Z', closedAt: null},
    {id: 'tk2', title: 'Vérifier solde bancaire', status: 'done', now: null, result: 'Solde du compte 1200 €', steps: [], waitingFor: [], createdAt: '2026-12-03T09:00:00.000Z', updatedAt: '2026-12-03T09:10:00.000Z', closedAt: '2026-12-03T09:10:00.000Z'},
    {id: 'tk3', title: 'Photo commande lampe', status: 'done', now: null, result: 'Image récupérée', steps: [], waitingFor: [], createdAt: '2026-12-03T14:00:00.000Z', updatedAt: '2026-12-03T14:05:00.000Z', closedAt: '2026-12-03T14:05:00.000Z'}
  ];
  let lances = [], etats = [];
  const nodFaux = {
    relie: true,
    sante: async () => ({ok: true}),
    lister: async () => ({ok: true, schedules: schedules.map((s) => ({...s}))}),
    historique: async (id) => ({ok: true, runs: runsById[id] || []}),
    taches: async () => ({ok: true, taches: tasks.map((t) => ({...t}))}),
    lancer: async (titre) => { lances.push(titre); const s = schedules.find((x) => x.title === titre); if (s && s.activeRun) return {ok: false, status: 409, error: 'Nod fait déjà cette veille.'}; return {ok: true}; },
    etatSchedule: async (titre, enabled) => { etats.push([titre, enabled]); const s = schedules.find((x) => x.title === titre); if (!s) return {ok: false, status: 404, error: 'Absente'}; s.enabled = enabled; return {ok: true, schedule: {...s}}; }
  };
  const S = {
    hermesAdmin: {
      resumes: {'digest-ia': [{at: Date.parse('2026-12-04T08:11:00Z'), texte: 'Veille IA : 4 points dont un nouvel outil MCP.'}]},
      rendus: {'digest-ia': {at: Date.parse('2026-12-04T08:11:00Z'), texte: 'Veille IA\n- Nouvel outil MCP\n- Mise à jour Claude'}}
    },
    mcp: {
      actes: [
        {at: Date.parse('2026-12-04T07:45:00Z'), nom: 'Hermes', outil: 'pilotage_ajouter', resume: 'Journal Veille du matin'},
        {at: Date.parse('2026-12-04T08:10:30Z'), nom: 'Veilleur', jeton: 'Nod Web', outil: 'veille_ia_rendre', resume: 'Veille IA : 4 points'},
        {at: Date.parse('2026-12-04T08:11:00Z'), nom: 'Nod Web', outil: 'pilotage_etat', resume: 'État : Veille IA faite'}
      ]
    }
  };
  const veilleIA = {etat: () => ({dernier: {at: Date.parse('2026-12-04T08:10:30Z'), points: [{titre: 'Nouvel outil MCP'}], aEssayer: 0}, enCours: null})};
  const NE = createNodEspace({nod: nodFaux, confFile: CONF, S, now, veilleIA, jeuxParNod: true, pilotageNote: async () => 'Dernière veille IA ce matin (04/12)', sain: (x) => !/solde|bancaire/i.test(String(x || '')), ecartLancerMs: 60000});

  const g = await NE.traiter({method: 'GET'}, '/api/nod', new URL('http://x/api/nod'), {readBody: async () => ({})});
  const b = g.body;
  ok('GET /api/nod : état complet (4 routines, compteurs, tâches filtrées sans bancaire, actes Nod Web seulement, pilotageNote)',
    g.status === 200 && b.relie && b.joignable && b.disponible && b.jeuxParNod === true && b.pilotageNote === 'Dernière veille IA ce matin (04/12)'
    && b.routines.length === 4 && b.compteurs.total === 4 && b.compteurs.actives === 3 && b.compteurs.erreurs === 1 && b.compteurs.tachesOuvertes === 1
    && b.actes.length === 2 && b.actes[0].outil === 'pilotage_etat'
    && b.taches.length === 2 && !b.taches.some((x) => /solde|bancaire/i.test(J_(x))) && b.taches[0].ouvert === true && b.taches[1].ouvert === false,
    J_([g.status, b.compteurs, b.actes, b.taches]));

  const rVeille = b.routines.find((x) => x.nom === 'digest-ia');
  const rSorties = b.routines.find((x) => x.nom === 'sorties-du-week-end');
  const rJeux = b.routines.find((x) => x.nom === 'jeux-ailleurs');
  const rPrix = b.routines.find((x) => x.nom === 'prix-suivis');
  ok('GET /api/nod : liens espace, routine_fin fusionné, erreur nettoyée sans secret',
    rVeille.lienEspace === 'veille-ia' && rJeux.lienEspace === 'jeux' && rSorties.lienEspace === 'sorties' && rPrix.lienEspace === 'achats'
    && rVeille.dit === 'Veille IA : 4 points dont un nouvel outil MCP.' && rVeille.points.length === 2 && rVeille.lancable === true
    && rSorties.active === false && rSorties.lancable === false && rSorties.resultat === 'erreur' && rSorties.erreurApercu && !/secret123|u:p/.test(rSorties.erreurApercu),
    J_([rVeille, rSorties]));

  /* 3. Feuille d'une routine : GET /api/nod/routine?nom=... */
  const d0 = await NE.traiter({method: 'GET'}, '/api/nod/routine', new URL('http://x/api/nod/routine'), {readBody: async () => ({})});
  const d404 = await NE.traiter({method: 'GET'}, '/api/nod/routine', new URL('http://x/api/nod/routine?nom=inconnue'), {readBody: async () => ({})});
  const dV = await NE.traiter({method: 'GET'}, '/api/nod/routine', new URL('http://x/api/nod/routine?nom=digest-ia'), {readBody: async () => ({})});
  const dS = await NE.traiter({method: 'GET'}, '/api/nod/routine', new URL('http://x/api/nod/routine?nom=sorties-du-week-end'), {readBody: async () => ({})});
  ok('GET /api/nod/routine : 400 sans nom, 404 inconnue, 200 feuille complète (rendu, historique nettoyé, stats, erreur)',
    d0.status === 400 && d404.status === 404 && dV.status === 200 && dV.body.etat === 'active' && dV.body.rendu && /Nouvel outil MCP/.test(dV.body.rendu.texte)
    && dV.body.historique.length === 2 && dV.body.stats.passages === 2 && dV.body.stats.reussis === 1 && dV.body.stats.taux === 50
    && !/sk-12345678/.test(J_(dV.body.historique))
    && dS.status === 200 && dS.body.etat === 'en pause' && dS.body.peut.lancer === false && /en pause/.test(dS.body.peut.raison) && dS.body.peut.reprendre === true && dS.body.peut.pause === false && dS.body.erreur && !/secret123/.test(dS.body.erreur.detail),
    J_([d0.status, d404.status, dV.body.stats, dS.body.etat, dS.body.peut, dS.body.erreur]));

  /* 3b. En cours : peut.pause = false et peut.lancer = false */
  schedules[3].activeRun = {runId: 'r-run', turnId: 't-run', status: 'running'};
  const dJ = await NE.traiter({method: 'GET'}, '/api/nod/routine', new URL('http://x/api/nod/routine?nom=jeux-ailleurs'), {readBody: async () => ({})});
  schedules[3].activeRun = null;
  ok('GET /api/nod/routine (en cours) : peut.lancer=false et peut.pause=false',
    dJ.status === 200 && dJ.body.etat === 'en cours' && dJ.body.peut.lancer === false && dJ.body.peut.pause === false,
    J_([dJ.body.etat, dJ.body.peut]));

  /* 4. Lancement manuel + pause refusée (409) + anti-double-clic + pause / reprendre */
  const laPause = await NE.traiter({method: 'POST'}, '/api/nod/routine/lancer', new URL('http://x/api/nod/routine/lancer'), {readBody: async () => ({nom: 'sorties-du-week-end'})});
  const laBad = await NE.traiter({method: 'POST'}, '/api/nod/routine/lancer', new URL('http://x/api/nod/routine/lancer'), {readBody: async () => ({nom: 'pirate'})});
  const la1 = await NE.traiter({method: 'POST'}, '/api/nod/routine/lancer', new URL('http://x/api/nod/routine/lancer'), {readBody: async () => ({nom: 'prix-suivis'})});
  const la2 = await NE.traiter({method: 'POST'}, '/api/nod/routine/lancer', new URL('http://x/api/nod/routine/lancer'), {readBody: async () => ({nom: 'prix-suivis'})});
  T += 65000;
  const la3 = await NE.traiter({method: 'POST'}, '/api/nod/routine/lancer', new URL('http://x/api/nod/routine/lancer'), {readBody: async () => ({nom: 'prix-suivis'})});
  ok('POST /api/nod/routine/lancer : routine en pause refusée (409), liste fermée (400), lance (200), cooldown anti-double-clic (409), puis relançable après délai',
    laPause.status === 409 && /en pause/.test(laPause.body.error)
    && laBad.status === 400 && la1.status === 200 && la1.body.ok && la1.body.nom === 'prix-suivis' && la1.body.lance === true
    && la2.status === 409 && la3.status === 200 && lances.length === 2 && lances[0] === 'JARVIS : Prix suivis',
    J_([laPause, laBad, la1, la2, la3, lances]));

  const etBad = await NE.traiter({method: 'POST'}, '/api/nod/routine/etat', new URL('http://x/api/nod/routine/etat'), {readBody: async () => ({nom: 'prix-suivis', action: 'supprimer'})});
  const et1 = await NE.traiter({method: 'POST'}, '/api/nod/routine/etat', new URL('http://x/api/nod/routine/etat'), {readBody: async () => ({nom: 'prix-suivis', action: 'pause'})});
  const et2 = await NE.traiter({method: 'POST'}, '/api/nod/routine/etat', new URL('http://x/api/nod/routine/etat'), {readBody: async () => ({nom: 'sorties-du-week-end', action: 'reprendre'})});
  ok('POST /api/nod/routine/etat : pause / reprendre sur liste fermée, action inconnue refusée (400)',
    etBad.status === 400 && et1.status === 200 && et1.body.ok && et1.body.active === false
    && et2.status === 200 && et2.body.ok && et2.body.active === true && etats.length === 2,
    J_([etBad, et1, et2, etats]));

  /* 5. Santé */
  const sa1 = await NE.sante();
  ok('sante() : ligne info (pousser: false) quand Nod est relié',
    sa1 && sa1.nom === 'Routines de Nod' && sa1.ok === true && sa1.pousser === false && /4 routines/.test(sa1.detail), J_(sa1));

  /* 6. Dégradation gracieuse : Nod non relié */
  const nodOff = {relie: false, lister: async () => ({ok: false, status: 503, error: 'non relié'}), lancer: async () => ({ok: false, status: 503, error: 'non relié'}), etatSchedule: async () => ({ok: false, status: 503, error: 'non relié'}), taches: async () => ({ok: false, status: 503, error: 'non relié'}), historique: async () => ({ok: false, status: 503, error: 'non relié'})};
  const NEoff = createNodEspace({nod: nodOff, confFile: CONF, S, now, veilleIA, jeuxParNod: false});
  const gOff = await NEoff.traiter({method: 'GET'}, '/api/nod', new URL('http://x/api/nod'), {readBody: async () => ({})});
  const lOff = await NEoff.traiter({method: 'POST'}, '/api/nod/routine/lancer', new URL('http://x/api/nod/routine/lancer'), {readBody: async () => ({nom: 'digest-ia'})});
  const saOff = await NEoff.sante();
  ok('Nod non relié : disponible=false mais 4 routines + routine_fin + actes renvoyés (lancable=false) ; lancer 503 ; sante=null',
    gOff.status === 200 && gOff.body.relie === false && gOff.body.disponible === false && /relier\.sh lancement/.test(gOff.body.raison)
    && gOff.body.routines.length === 4 && gOff.body.routines.every((x) => x.lancable === false)
    && gOff.body.routines.find((x) => x.nom === 'digest-ia').dit === 'Veille IA : 4 points dont un nouvel outil MCP.'
    && lOff.status === 503 && saOff === null,
    J_([gOff.body.raison, lOff.status, saOff]));

  /* 7. Dégradation gracieuse : Nod relié mais injoignable */
  const nodDown = {...nodOff, relie: true, lister: async () => ({ok: false, status: 502, error: 'Nod est injoignable sur la machine.'})};
  const NEdown = createNodEspace({nod: nodDown, confFile: CONF, S, now, veilleIA, jeuxParNod: true});
  const gDown = await NEdown.traiter({method: 'GET'}, '/api/nod', new URL('http://x/api/nod'), {readBody: async () => ({})});
  const saDown = await NEdown.sante();
  ok('Nod injoignable : relie=true, joignable=false, disponible=false, raison claire, routines connues gardées, sante ok=false',
    gDown.status === 200 && gDown.body.relie === true && gDown.body.joignable === false && gDown.body.disponible === false
    && /injoignable/.test(gDown.body.raison) && gDown.body.routines.length === 4 && saDown && saDown.ok === false && saDown.pousser === false,
    J_([gDown.body.raison, saDown]));

  /* 8. 0.155.0 (QCM du 3/12/2026 : « compte rendu complet, frise des passages, régler les routines, ses outils et limites » ;
     incohérences : « réussi mais rien reçu », « heures qui ne collent ») */
  {
    let T2 = Date.parse('2026-12-04T10:00:00Z'); const now2 = () => T2;
    const sc2 = schedules.map((x) => ({...x, activeRun: null}));
    sc2.find((x) => x.id === 'id-jeux').lastRun = {id: 'rj2', status: 'succeeded', createdAt: '2026-12-03T17:20:00.000Z', error: null};
    sc2.find((x) => x.id === 'id-prix').lastRun = {id: 'rp2', status: 'succeeded', createdAt: '2026-12-03T08:00:00.000Z', error: null};
    const longTexte = 'Relevé des prix ailleurs\n1. Jeu inventé A : 39,99 € chez Boutique Exemple https://exemple.org/a\n' + 'Détail. '.repeat(400) + '\nFIN DU COMPTE RENDU';
    const runs2 = {...runsById, 'id-jeux': [{id: 'rj2', scheduleId: 'id-jeux', status: 'succeeded', createdAt: '2026-12-03T17:20:00.000Z', error: null, messagePreview: '2 jeux relevés', messageText: '2 jeux relevés'}],
      'id-prix': [{id: 'rp2', scheduleId: 'id-prix', status: 'succeeded', createdAt: '2026-12-03T08:00:00.000Z', error: null, messagePreview: 'Relevé des prix', messageText: longTexte},
        {id: 'rp0', scheduleId: 'id-prix', status: 'succeeded', createdAt: '2026-11-15T08:00:00.000Z', error: null, messagePreview: 'Vieux passage', messageText: 'Vieux'}]};
    const regles = [];
    const nod2 = {...nodFaux, lister: async () => ({ok: true, schedules: sc2.map((x) => ({...x}))}), historique: async (id) => ({ok: true, runs: runs2[id] || []}),
      regler: async (titre, cron) => { regles.push([titre, cron]); const x = sc2.find((y) => y.title === titre); x.cron = cron; x.revision++; x.nextRun = '2026-12-04T18:05:00.000Z'; return {ok: true, schedule: {...x}}; }};
    const HOR = path.join(DIR, 'nod-horaires.json');
    const veille2 = {etat: () => ({dernier: {at: Date.parse('2026-12-01T08:10:30Z'), points: [{titre: 'Vieux point'}], aEssayer: 0}, secours: {at: Date.parse('2026-12-04T09:30:00Z'), texte: 'Veille du jour en texte'}, enCours: null})};
    /* jeux-ailleurs n'appelle jamais routine_fin (jeux-ailleurs.md) : la preuve qu'elle a rendu, c'est son appel à jeux_ailleurs */
    const S2 = {...S, mcp: {actes: [...S.mcp.actes, {at: Date.parse('2026-12-03T17:34:00Z'), nom: 'Nod Web', outil: 'jeux_ailleurs', resume: '2 jeux relevés'}]}};
    const NE2 = createNodEspace({nod: nod2, confFile: CONF, S: S2, now: now2, veilleIA: veille2, horairesFile: HOR, sain: (x) => !/solde|bancaire/i.test(String(x || '')),
      outils: [{nom: 'web_rechercher', quoi: 'Recherche privée du serveur'}, {nom: 'pilotage_lire', quoi: 'Lire Pilotage'}]});
    const G = (u) => NE2.traiter({method: 'GET'}, u.split('?')[0], new URL('http://x' + u), {readBody: async () => ({})});
    const P = (u, body) => NE2.traiter({method: 'POST'}, u, new URL('http://x' + u), {readBody: async () => body});
    const e2 = (await G('/api/nod')).body, rj = e2.routines.find((x) => x.nom === 'jeux-ailleurs'), rp = e2.routines.find((x) => x.nom === 'prix-suivis'), rv = e2.routines.find((x) => x.nom === 'digest-ia');
    T2 = Date.parse('2026-12-03T08:12:00Z'); const rpTot = (await G('/api/nod')).body.routines.find((x) => x.nom === 'prix-suivis'); T2 = Date.parse('2026-12-04T10:00:00Z');
    ok('0.155 incohérence « réussi mais rien reçu » : Nod dit « réussi » mais JARVIS n’a reçu aucun compte rendu (plus de 20 min après) : « vide », et la ligne le dit ; 12 min après, encore « réussi » ; jeux-ailleurs (sans routine_fin) compte son appel à jeux_ailleurs',
      rp.resultat === 'vide' && /sans .*compte rendu/i.test(rp.dit || '') && rpTot.resultat === 'ok' && rj.resultat === 'ok' && e2.compteurs.vides === 1, J_([rp.resultat, rp.dit, rpTot.resultat, rj.resultat, e2.compteurs]));
    ok('0.155 incohérence « heures » : le dernier passage est le plus récent connu (la veille rendue en texte à 10 h 30, pas le passage planifié de 9 h 10)',
      rv.dernier === '2026-12-04T09:30:00.000Z', J_([rv.dernier]));
    ok('0.155 outils et limites : la liste des outils de Nod (profil Veilleur) et ce qu’il n’a pas le droit de faire',
      Array.isArray(e2.outils) && e2.outils.length === 2 && e2.outils[0].nom === 'web_rechercher' && Array.isArray(e2.limites) && e2.limites.length >= 4 && e2.limites.some((x) => /ach[eè]te/i.test(x)) && e2.limites.some((x) => /mail|courrier/i.test(x)), J_([e2.outils, e2.limites]));
    const dj = (await G('/api/nod/routine?nom=prix-suivis')).body;
    ok('0.155 compte rendu complet : sans routine_fin, la feuille montre le texte complet du dernier passage chez Nod (pas coupé à 600 caractères), dit d’où il vient',
      dj.rendu && dj.rendu.deNod === true && /FIN DU COMPTE RENDU/.test(dj.rendu.texte) && dj.rendu.texte.length > 3000 && /FIN DU COMPTE RENDU/.test(dj.historique[0].detail || ''), J_([dj.rendu && dj.rendu.texte.length, dj.historique[0] && (dj.historique[0].detail || '').length]));
    const fr = await G('/api/nod/frise'), it = fr.body.passages || [];
    ok('0.155 frise : GET /api/nod/frise rend les passages de toutes les routines, du plus récent au plus ancien, sur 14 jours (le vieux passage du 15/11 écarté), chacun avec sa routine, son état et un aperçu sans secret',
      fr.status === 200 && it.length === 5 && it[0].nom === 'digest-ia' && it.every((x, i) => i === 0 || it[i - 1].at >= x.at) && it.some((x) => x.nom === 'sorties-du-week-end' && x.etat === 'erreur')
      && it.some((x) => x.nom === 'jeux-ailleurs' && x.etat === 'ok' && x.libelle === 'Jeux : les prix ailleurs') && !/secret123|sk-12345678|u:p/.test(J_(it)) && !it.some((x) => /Vieux/.test(x.apercu || '')), J_(it));
    const r1 = await P('/api/nod/routine/regler', {nom: 'jeux-ailleurs', frequence: 'jour', heure: '19:05'});
    const r2 = await P('/api/nod/routine/regler', {nom: 'prix-suivis', frequence: 'semaine', jour: 6, heure: '10:00'});
    const r3 = await P('/api/nod/routine/regler', {nom: 'digest-ia', frequence: '3jours', heure: '08:30'});
    const r4 = await P('/api/nod/routine/regler', {nom: 'sorties-du-week-end', frequence: 'semaine-travail', heure: '07:45'});
    ok('0.155 régler : chaque jour, un jour de la semaine, tous les 3 jours, du lundi au vendredi : l’horaire part chez Nod (heure de Paris), la routine rendue dit son nouvel horaire et son prochain passage',
      r1.status === 200 && r1.body.routine.moment === 'chaque jour à 19 h 05' && r1.body.routine.prochain === '2026-12-04T18:05:00.000Z'
      && J_(regles) === J_([['JARVIS : Jeux, les prix ailleurs', '5 19 * * *'], ['JARVIS : Prix suivis', '0 10 * * 6'], ['JARVIS : Veille IA (tous les 3 jours)', '30 8 1,4,7,10,13,16,19,22,25,28 * *'], ['JARVIS : Sorties du week-end', '45 7 * * 1-5']])
      && r2.status === 200 && r3.status === 200 && r4.status === 200, J_([r1, regles]));
    const hor = JSON.parse(fs.readFileSync(HOR, 'utf8'));
    ok('0.155 régler : l’horaire choisi est gardé (nod-horaires.json, 600) pour que routines.sh ne le remette pas à celui du dépôt',
      hor['jeux-ailleurs'] === '5 19 * * *' && hor['digest-ia'] === '30 8 1,4,7,10,13,16,19,22,25,28 * *' && (fs.statSync(HOR).mode & 0o777) === 0o600, J_(hor));
    const bad = await Promise.all([{nom: 'pirate', frequence: 'jour', heure: '10:00'}, {nom: 'jeux-ailleurs', frequence: 'jour', heure: '25:00'}, {nom: 'jeux-ailleurs', frequence: 'jour', heure: '10:00 * * * *'},
      {nom: 'jeux-ailleurs', frequence: 'semaine', heure: '10:00'}, {nom: 'jeux-ailleurs', frequence: 'heure', heure: '10:00'}, {nom: 'jeux-ailleurs', frequence: 'semaine', jour: 9, heure: '10:00'}].map((b) => P('/api/nod/routine/regler', b)));
    ok('0.155 régler : refusé (400) sans rien envoyer à Nod : routine inconnue, heure impossible ou piégée, semaine sans jour, fréquence inconnue, jour hors 0-6',
      bad.every((x) => x.status === 400) && regles.length === 4, J_(bad.map((x) => [x.status, x.body.error])));
  }

  /* 0.165 (sa demande du 6/12/2026 : « les routines ne s'exécutent que s'il y a des choses à faire ») : sans produit suivi ni jeu suivi,
     JARVIS met Prix suivis et Jeux en pause chez Nod, et les reprend dès qu'il y a de quoi faire ; une pause qu'il a posée lui-même reste */
  {
    const sc = [{id: 'p', title: 'JARVIS : Prix suivis', cron: '0 9 * * 0', enabled: true, revision: 1}, {id: 'j', title: 'JARVIS : Jeux, les prix ailleurs', cron: '20 18 * * *', enabled: true, revision: 1},
      {id: 's', title: 'JARVIS : Sorties du week-end', cron: '0 19 * * 4', enabled: true, revision: 1}, {id: 'v', title: 'JARVIS : Veille IA (tous les 3 jours)', cron: '10 9 1 * *', enabled: true, revision: 1}];
    const ch = [], lan = [];
    const nod3 = {relie: true, lister: async () => ({ok: true, schedules: sc.map((x) => ({...x}))}), historique: async () => ({ok: true, runs: []}), taches: async () => ({ok: true, taches: []}),
      lancer: async (t) => { lan.push(t); return {ok: true}; }, etatSchedule: async (t, e) => { ch.push([t, e]); const x = sc.find((y) => y.title === t); x.enabled = e; return {ok: true, schedule: {...x}}; }};
    let prix = 0, jeux = 0; const S3 = {};
    const NE3 = createNodEspace({nod: nod3, confFile: CONF, S: S3, now: () => Date.parse('2026-12-06T10:00:00Z'), aFaire: {'prix-suivis': async () => (prix < 0 ? null : prix > 0), 'jeux-ailleurs': async () => jeux > 0}});
    const R = async (p3, b3) => NE3.traiter({method: b3 ? 'POST' : 'GET'}, p3, new URL('http://x' + p3), {readBody: async () => b3 || {}});
    ok('0.165 : garderAVide existe', typeof NE3.garderAVide === 'function');
    if (typeof NE3.garderAVide === 'function') {
      await NE3.garderAVide();
      ok('0.165 : rien à surveiller : Prix suivis et Jeux mis en pause par JARVIS ; Sorties et Veille IA (sans condition) ne sont pas touchées',
        J_(ch) === J_([['JARVIS : Prix suivis', false], ['JARVIS : Jeux, les prix ailleurs', false]]), J_(ch));
      const e1 = (await R('/api/nod')).body, rp = e1.routines.find((x) => x.nom === 'prix-suivis');
      ok('0.165 : l’écran dit pourquoi : « en attente : rien à surveiller », pas une pause de sa part', rp.active === false && rp.aVide === true && /rien à surveiller/i.test(rp.attente || ''), J_(rp));
      const l1 = await R('/api/nod/routine/lancer', {nom: 'jeux-ailleurs'});
      ok('0.165 : « Lancer » sur une routine sans rien à faire : refusé avec la raison, rien ne part chez Nod', l1.status === 409 && /rien à/i.test(l1.body.error) && !lan.length, J_(l1));
      await NE3.garderAVide();
      ok('0.165 : rien ne change tant qu’il n’y a rien à faire (aucun appel de plus)', ch.length === 2, J_(ch));
      jeux = 1; await NE3.garderAVide();
      ok('0.165 : un jeu suivi : JARVIS reprend Jeux (et lui seul)', J_(ch.slice(2)) === J_([['JARVIS : Jeux, les prix ailleurs', true]]) && (await R('/api/nod')).body.routines.find((x) => x.nom === 'jeux-ailleurs').aVide === false, J_(ch));
      prix = -1; await NE3.garderAVide();
      ok('0.165 : Pilotage illisible (on ne sait pas) : rien n’est touché', ch.length === 3, J_(ch));
      await R('/api/nod/routine/etat', {nom: 'jeux-ailleurs', action: 'pause'}); jeux = 0; await NE3.garderAVide(); jeux = 2; await NE3.garderAVide();
      ok('0.165 : une pause qu’il a posée lui-même n’est jamais reprise par JARVIS', sc.find((x) => x.id === 'j').enabled === false && !ch.slice(4).some((x) => x[1] === true), J_(ch));
    }
  }
} catch (e) { ok('exception', false, (e && e.stack) || String(e)); }

fs.rmSync(DIR, {recursive: true, force: true});
console.log(ko ? ko + ' échec(s) sur ' + n : 'Tout passe (' + n + ' vérifications).');
process.exit(ko ? 1 : 0);
