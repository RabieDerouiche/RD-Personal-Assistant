/* Banc du tableau du Bilan de la semaine (0.193.0, bilan-semaine.mjs) : calculé sans IA à partir des horaires réels d'OpenBot et de Nod,
   hors pause, sur les jours observés en entier ; un passage n'est jamais dit manqué quand on ne sait pas. Temps simulé, Nod simulé :
   rien ne sort. Le dernier contrôle tient la consigne du Bilan : plus aucun horaire recopié (celui d'avant était faux). */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {parisDe, debutJour, joursFenetre, lireCron, cronTombe, valeurA, attendus, alertesJournal, canalEnRetard, tableauTexte} from '../bilan-semaine.mjs';
import {createOpenBotRoutines} from '../openbot-routines.mjs';
import {createNodEspace} from '../nod-espace.mjs';

let n = 0, ko = 0;
const ok = (t, c, d) => { n++; if (c) console.log('OK    ' + t); else { ko++; console.log('ÉCHEC ' + t + (d !== undefined ? ' :: ' + d : '')); } };
const ICI = path.dirname(fileURLToPath(import.meta.url));
const Z = (iso) => Date.parse(iso);

try {
  /* ---------- 1. heures de Paris, cron, histoire ---------- */
  const p = parisDe(Z('2026-12-13T08:10:00Z'));
  ok('heure de Paris : dimanche 13/12 à 9 h 10', p.ymd === '2026-12-13' && p.hm === '09:10' && p.js === 0 && p.j === 13 && p.mois === 12, JSON.stringify(p));
  ok('minuit à Paris, en hiver et en été', debutJour('2026-12-08') === Z('2026-12-07T23:00:00Z') && debutJour('2026-07-01') === Z('2026-06-30T22:00:00Z'));
  ok('fenêtre : les 7 jours de Paris, aujourd’hui compris', JSON.stringify(joursFenetre(Z('2026-12-14T07:50:00Z'))) === JSON.stringify(['2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14']));
  const veille = lireCron('10 9 1,4,7,10,13,16,19,22,25,28 * *');
  ok('cron : la Veille IA tombe le 13 à 9 h 10, pas le 12 ni à 9 h 11', cronTombe(veille, parisDe(Z('2026-12-13T08:10:00Z'))) && !cronTombe(veille, parisDe(Z('2026-12-12T08:10:00Z'))) && !cronTombe(veille, parisDe(Z('2026-12-13T08:11:00Z'))));
  ok('cron : le dimanche à 9 h (0 et 7), du lundi au vendredi, illisible refusé',
    cronTombe(lireCron('0 9 * * 0'), parisDe(Z('2026-12-13T08:00:00Z'))) && cronTombe(lireCron('0 9 * * 7'), parisDe(Z('2026-12-13T08:00:00Z')))
    && cronTombe(lireCron('0 9 * * 1-5'), parisDe(Z('2026-12-11T08:00:00Z'))) && !cronTombe(lireCron('0 9 * * 1-5'), parisDe(Z('2026-12-12T08:00:00Z')))
    && lireCron('0 9 * *') === null && lireCron('0 25 * * *') === null && lireCron('@daily') === null);
  const H = [{de: 100, a: 100, cle: 'pause', avant: false, apres: true}, {de: 200, a: 300, cle: 'pause', avant: true, apres: false}];
  ok('histoire : avant, pendant, dans l’intervalle incertain (on ne sait pas), après', valeurA(H, 'pause', 50, false) === false && valeurA(H, 'pause', 150, false) === true
    && valeurA(H, 'pause', 250, false) === undefined && valeurA(H, 'pause', 400, true) === false && valeurA([], 'pause', 1, true) === true);
  const A = attendus({jours: ['2026-12-12', '2026-12-13'], observe: Z('2026-12-12T10:00:00Z'), jusqua: Z('2026-12-13T23:00:00Z'), tombe: (t, q) => q.hm === '09:10'});
  ok('attendus : un jour observé en partie n’est pas jugé', A.depuis === '2026-12-13' && !A.jours['2026-12-12'] && A.jours['2026-12-13'].length === 1, JSON.stringify(A));

  /* ---------- 2. Journal, Canal, texte ---------- */
  const JOU = [['Date et heure', 'Bot', 'Type', 'Sujet', 'Détail'], ['13/12/2026 09:30', 'Nod Web', 'PASSAGE', 'Prix suivis', 'Prix non contrôlé chez un vendeur'], ['09/12/2026 07:41', 'OpenBot', 'ALERTE', 'Réveil', 'x'],
    ['01/12/2026 07:41', 'OpenBot', 'ALERTE', 'Vieux', 'hors fenêtre'], ['10/12/2026 08:00', 'OpenBot', 'PASSAGE', 'Veille du matin', 'rien']];
  const al = alertesJournal(JOU, joursFenetre(Z('2026-12-14T07:50:00Z')));
  ok('Journal : les alertes de la fenêtre (Type ALERTE, « non contrôlé »), pas les autres', al.length === 2 && al[0].sujet === 'Prix suivis' && al[1].sujet === 'Réveil', JSON.stringify(al));
  ok('Journal sans ses colonnes : illisible (null), jamais « aucune alerte »', alertesJournal([['A', 'B']], []) === null);
  const CAN = [['Date', 'De', 'Pour', 'Type', 'Message', 'Statut', 'Réponse', 'Objet'], ['08/12/2026', 'Rabie', 'OpenBot', 'Ordre', 'm', 'À faire'], ['13/12/2026', 'Rabie', 'OpenBot', 'Ordre', 'm', 'À faire'],
    ['01/12/2026', 'Rabie', 'Hermes', 'Ordre', 'm', 'Fait'], ['02/12/2026', 'Iris', 'Rabie', 'Question', 'm', 'À faire']];
  const cr = canalEnRetard(CAN, ['OpenBot', 'Hermes'], '2026-12-14');
  ok('Canal : « À faire » pour OpenBot ou Hermes depuis plus de 3 jours seulement', cr.length === 1 && cr[0].ymd === '2026-12-08', JSON.stringify(cr));
  const tx = tableauTexte({routines: [{ok: true, texte: 'A'}, {ok: false, texte: 'B'}, {ok: null, texte: 'C'}, {ok: true, pause: true, texte: 'D'}], alertes: al, canal: cr, depuis: '2026-12-08'});
  ok('texte : ✅, ⚠️ pour un échec ET pour « on ne sait pas », ⏸️ pour une pause ; alertes et Canal comptés', /^✅ A$/m.test(tx) && /^⚠️ B$/m.test(tx) && /^⚠️ C$/m.test(tx) && /^⏸️ D$/m.test(tx)
    && /Alertes au Journal : 2/.test(tx) && /Canal : 1 ligne/.test(tx) && /jugés depuis le mar\. 8/.test(tx), tx);

  /* ---------- 3. OpenBot : lundi 14/12 à 8 h 50, le Bilan part ---------- */
  const CONF = {'veille-du-matin': {libelle: 'Veille du matin', jours: 'ouvres', heures: ['07:40']}, reveil: {libelle: 'Réveil', jours: 'tous', heures: ['09:15', '13:15', '18:15']}, 'bilan-hebdo': {libelle: 'Bilan de la semaine', jours: ['lun'], heures: ['08:50']}};
  const LUNDI = Z('2026-12-14T07:50:00Z'), JOURS = joursFenetre(LUNDI);
  const ob = (prepare) => {
    let T = Z('2026-12-01T08:00:00Z'); const S = {};
    const o = createOpenBotRoutines({S, save: () => {}, now: () => T, conf: () => CONF, declencher: async () => ({ok: true})});
    const K = {}; for (const j of JOURS) { const sem = parisDe(debutJour(j) + 12 * 3600e3).js; K[j] = j === '2026-12-14' ? {} : {reveil: {h: 2, s: 1, e: 3, f: 5}}; if (sem >= 1 && sem <= 5) K[j]['veille-du-matin'] = {h: 1, f: 1}; }
    S.openbotCompte = K;
    prepare && prepare({S, K, o, at: (iso) => { T = Z(iso); }});
    T = LUNDI; return o.verdicts(7);
  };
  const ligne = (v, debut) => v.lignes.find((l) => l.texte.startsWith(debut)) || {};
  const v1 = ob();
  ok('OpenBot, semaine tenue : Veille 5 attendus et 5 tenus, Réveil 18 et 18, Bilan 0 (il part à 8 h 50), tout ✅',
    v1.lignes.every((l) => l.ok === true) && /5 passages de l’horaire attendus, 5 tenus/.test(ligne(v1, 'Veille').texte) && /18 passages de l’horaire attendus, 18 tenus/.test(ligne(v1, 'Réveil').texte)
    && /6 pas lancés \(rien n’attendait\)/.test(ligne(v1, 'Réveil').texte) && v1.depuis === '2026-12-08', JSON.stringify(v1));
  const v2 = ob(({K}) => { delete K['2026-12-10']['veille-du-matin']; });
  ok('OpenBot : un passage de l’horaire qui n’a pas eu lieu (serveur arrêté) est « manqué » avec son jour', ligne(v2, 'Veille').ok === false && /manqué : jeu\. 10/.test(ligne(v2, 'Veille').texte), ligne(v2, 'Veille').texte);
  const v3 = ob(({K, o, at}) => { delete K['2026-12-09']['veille-du-matin']; delete K['2026-12-10']['veille-du-matin'];
    at('2026-12-09T05:00:00Z'); o.poser({nom: 'veille-du-matin', action: 'pause'}); at('2026-12-11T06:00:00Z'); o.poser({nom: 'veille-du-matin', action: 'reprendre'}); });
  ok('OpenBot : en pause mercredi et jeudi, rien n’y est attendu : 3 attendus, 3 tenus, ✅', ligne(v3, 'Veille').ok === true && /3 passages de l’horaire attendus, 3 tenus/.test(ligne(v3, 'Veille').texte), ligne(v3, 'Veille').texte);
  const v4 = ob(({K, o, at}) => { at('2026-12-11T12:00:00Z'); o.poser({nom: 'reveil', action: 'horaire', jours: 'tous', heures: ['09:15', '18:15']});
    for (const j of ['2026-12-11', '2026-12-12', '2026-12-13']) K[j].reveil = {h: 1, s: 1, f: 1}; });
  ok('OpenBot : horaire changé vendredi à 13 h, sans 13 h 15 ensuite : 15 attendus, 15 tenus', ligne(v4, 'Réveil').ok === true && /15 passages de l’horaire attendus, 15 tenus/.test(ligne(v4, 'Réveil').texte), ligne(v4, 'Réveil').texte);
  const v5 = ob(({S}) => { S.openbotObserve = Z('2026-12-13T23:30:00Z'); });
  ok('OpenBot : observé depuis moins d’un jour entier : rien n’est dit manqué', v5.depuis === null && v5.lignes.every((l) => l.ok === true && /pas encore jugés/.test(l.texte)), JSON.stringify(v5.lignes));
  const v6 = ob(({K, S}) => { K['2026-12-12'].reveil = {h: 2, s: 1, e: 3, f: 3, x: 1}; S.openbotRoutines = {...S.openbotRoutines, 'veille-du-matin': {sautes: [{at: Z('2026-12-11T06:40:00Z'), code: 'google'}]}}; K['2026-12-11']['veille-du-matin'] = {s: 1}; });
  ok('OpenBot : échec du webhook, passage sans compte rendu, passage pas lancé faute de Google : ⚠️ et dits',
    ligne(v6, 'Réveil').ok === false && /1 parti en échec/.test(ligne(v6, 'Réveil').texte) && /1 sans compte rendu/.test(ligne(v6, 'Réveil').texte)
    && ligne(v6, 'Veille').ok === false && /1 pas lancé : Google non relié/.test(ligne(v6, 'Veille').texte), JSON.stringify(v6.lignes));

  /* ---------- 4. Nod : les mêmes questions, avec son historique ---------- */
  const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'bilan-semaine-'));
  const CONFN = path.join(DIR, 'routines.conf');
  fs.writeFileSync(CONFN, ['prix-suivis         | 0 9 * * 0   | JARVIS : Prix suivis', 'sorties-du-week-end | 0 19 * * 4 | JARVIS : Sorties du week-end',
    'digest-ia           | 10 9 1,4,7,10,13,16,19,22,25,28 * * | JARVIS : Veille IA (tous les 3 jours)', 'jeux-ailleurs       | 20 18 * * *  | JARVIS : Jeux, les prix ailleurs'].join('\n'));
  const nodCas = async ({prepare, injoignable = false} = {}) => {
    let T = Z('2026-12-01T08:00:00Z');
    const sch = [{id: 'p', title: 'JARVIS : Prix suivis', cron: '0 9 * * 0', enabled: true}, {id: 's', title: 'JARVIS : Sorties du week-end', cron: '0 19 * * 4', enabled: true},
      {id: 'v', title: 'JARVIS : Veille IA (tous les 3 jours)', cron: '10 9 1,4,7,10,13,16,19,22,25,28 * *', enabled: true}, {id: 'j', title: 'JARVIS : Jeux, les prix ailleurs', cron: '20 18 * * *', enabled: true}];
    const run = (id, iso, status = 'succeeded') => ({id: id + iso, scheduleId: id, status, createdAt: iso});
    const runs = {p: [run('p', '2026-12-13T08:00:30Z')], s: [run('s', '2026-12-10T18:00:20Z', 'failed')], v: [run('v', '2026-12-10T08:10:10Z'), run('v', '2026-12-13T08:10:10Z')],
      j: ['08', '09', '10', '11', '12', '13'].map((d) => run('j', '2026-12-' + d + 'T17:20:05Z'))};
    const S = {hermesAdmin: {resumes: {'prix-suivis': [{at: Z('2026-11-29T08:20:00Z'), texte: 'r'}, {at: Z('2026-12-13T08:20:00Z'), texte: 'r'}],
      'digest-ia': [{at: Z('2026-12-07T08:30:00Z'), texte: 'r'}, {at: Z('2026-12-10T08:30:00Z'), texte: 'r'}, {at: Z('2026-12-13T08:30:00Z'), texte: 'r'}]}},
      mcp: {actes: [{at: Z('2026-12-05T17:30:00Z'), nom: 'Nod Web', outil: 'jeux_ailleurs'}, ...['08', '09', '10', '12', '13'].map((d) => ({at: Z('2026-12-' + d + 'T17:31:00Z'), nom: 'Nod Web', outil: 'jeux_ailleurs'}))]}};
    const nod = {relie: true, lister: async () => (injoignable ? {ok: false} : {ok: true, schedules: sch.map((x) => ({...x}))}), historique: async (id) => ({ok: true, runs: runs[id] || []})};
    const e = createNodEspace({nod, confFile: CONFN, S, now: () => T});
    await e.observer();
    if (prepare) await prepare({S, sch, runs, e, at: (iso) => { T = Z(iso); }});
    T = LUNDI; return e.bilan(7);
  };
  const b1 = await nodCas();
  ok('Nod : les quatre routines du fichier, jugées depuis le 8 ; Prix ✅ ; Sorties en échec jeudi ; Veille 2 attendues 2 tenues ✅',
    b1.lignes.length === 4 && b1.depuis === '2026-12-08' && ligne(b1, 'Prix').ok === true && ligne(b1, 'Sorties').ok === false && /1 en échec \(jeu\. 10\)/.test(ligne(b1, 'Sorties').texte)
    && ligne(b1, 'Veille').ok === true && /2 passages attendus, 2 tenus/.test(ligne(b1, 'Veille').texte), JSON.stringify(b1.lignes));
  ok('Nod : Jeux tous les jours, 6 tenus, mais vendredi « réussi » sans rien reçu dans JARVIS (aucun appel de son outil de fin) : ⚠️',
    ligne(b1, 'Jeux').ok === false && /6 passages attendus, 6 tenus/.test(ligne(b1, 'Jeux').texte) && /1 « réussi » sans rien reçu dans JARVIS \(ven\. 11\)/.test(ligne(b1, 'Jeux').texte), ligne(b1, 'Jeux').texte);
  const b2 = await nodCas({prepare: ({runs}) => { runs.v.pop(); }});
  ok('Nod : la Veille de dimanche n’a pas eu lieu : « manqué : dim. 13 »', ligne(b2, 'Veille').ok === false && /manqué : dim\. 13/.test(ligne(b2, 'Veille').texte), ligne(b2, 'Veille').texte);
  const b3 = await nodCas({prepare: async ({runs, sch, e, at}) => { runs.v.pop();
    at('2026-12-12T10:00:00Z'); await e.observer(); sch[2].enabled = false; at('2026-12-12T10:10:00Z'); await e.observer();
    at('2026-12-13T12:00:00Z'); await e.observer(); sch[2].enabled = true; at('2026-12-13T12:10:00Z'); await e.observer(); }});
  ok('Nod : mise en pause (dans Nod, vue par JARVIS au relevé) samedi et reprise dimanche midi : la Veille de dimanche n’est pas attendue, ✅',
    ligne(b3, 'Veille').ok === true && /1 passage attendu, 1 tenu/.test(ligne(b3, 'Veille').texte), ligne(b3, 'Veille').texte);
  const b4 = await nodCas({prepare: async ({runs, sch, e, at}) => { runs.p = [];
    at('2026-12-13T07:55:00Z'); await e.observer(); sch[0].enabled = false; at('2026-12-13T08:05:00Z'); await e.observer(); }});
  ok('Nod : pause vue entre deux relevés qui encadrent l’heure prévue : on ne sait pas, rien n’est dit manqué ; « en pause » ⏸️',
    !/manqué/.test(ligne(b4, 'Prix').texte) && ligne(b4, 'Prix').pause === true && /en pause/.test(ligne(b4, 'Prix').texte), ligne(b4, 'Prix').texte);
  const b5 = await nodCas({injoignable: true});
  ok('Nod injoignable : chaque routine dit « non vérifiés » (⚠️), jamais ✅', b5.lignes.length === 4 && b5.lignes.every((l) => l.ok === null && /non vérifiés/.test(l.texte)), JSON.stringify(b5.lignes));

  /* ---------- 5. la consigne du Bilan ne recopie plus aucun horaire ---------- */
  const consigne = fs.readFileSync(path.join(ICI, '../../openbot/consigne-courrier.md'), 'utf8');
  const bilan = (consigne.split('## Routine Bilan de la semaine')[1] || '').split(/\n## /)[0];
  ok('consigne du Bilan : aucun horaire de routine recopié (la liste d’avant était fausse) ; le tableau d’assistant_bilan repris tel quel',
    bilan.length > 200 && !/\ble (lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)\b/i.test(bilan) && /assistant_bilan/.test(bilan) && /tel quel/i.test(bilan) && !/pilotage_lire/.test(bilan), bilan.slice(0, 400));
} catch (e) { ok('exception', false, (e && e.stack) || String(e)); }
console.log((ko ? 'ÉCHECS : ' + ko : 'Tout passe') + ' (' + n + ' vérifications).');
process.exit(ko ? 1 : 0);
