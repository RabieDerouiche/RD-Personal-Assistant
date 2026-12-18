/* Banc du module trafic PRIM IDFM (0.150.0) :
   clé fichier (0600, refus lien/droits, rechargement mtime, zéro fuite), client hôte unique (refus 3xx, timeout, 401/403/429/500/JSON),
   classification déterministe zéro IA, nettoyage HTML, fenêtres Europe/Paris et jours sur site (demi-journées, T/C/F/W/?/indisponible),
   déduplication persistée (trafic.json 600, redémarrage, purge 7 j, fichier abîmé), vérification manuelle sans push,
   et contrôles statiques server.mjs / mcp.mjs. */
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {
  createTrafic,
  LIGNES_DEFAUT,
  CRENEAUX_DEFAUT,
  HOTE_PRIM,
  validerBaseUrl,
  lireCleFichier,
  nettoyerHtml,
  extraireTextes,
  estActive,
  estDuJour,
  estMajeure,
  cleIncident,
  creneauDe
} from '../trafic.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
let n = 0, ko = 0;
const ok = (t, c, d) => { n++; if (c) console.log('OK    ' + t); else { ko++; console.log('ÉCHEC ' + t + (d !== undefined ? ' :: ' + d : '')); } };
const J = (x) => JSON.stringify(x);

const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'jarvis-trafic-'));
const CLE_VAL = 'prim-secret-banc-9f8e7d6c5b4a3210';
const CLE_VAL2 = 'prim-secret-banc-nouvelle-cle-42';

/* Serveur PRIM factice local + serveur « ailleurs » pour prouver le refus de redirection */
let autreTouche = 0;
const AUTRE = http.createServer((q, r) => { autreTouche++; r.writeHead(200, {'content-type': 'application/json'}); r.end('{"disruptions":[]}'); });
await new Promise((z) => AUTRE.listen(0, '127.0.0.1', z));
const AUTRE_URL = 'http://127.0.0.1:' + AUTRE.address().port;

const PRIM = {calls: [], mode: 'ok', retryAfter: '120', delayMs: 0, byLine: {'line:IDFM:C02344': [], 'line:IDFM:C01742': []}};
const PRIM_SRV = http.createServer(async (q, r) => {
  PRIM.calls.push({method: q.method, url: q.url, apiKey: q.headers['apikey'] || '', accept: q.headers['accept'] || ''});
  if (PRIM.delayMs > 0) await new Promise((z) => setTimeout(z, PRIM.delayMs));
  if (PRIM.mode === 'redirect') { r.writeHead(302, {location: AUTRE_URL + '/vol'}); return r.end(); }
  if (PRIM.mode === '401') { r.writeHead(401, {'content-type': 'application/json'}); return r.end(JSON.stringify({message: 'Unauthorized ' + CLE_VAL})); }
  if (PRIM.mode === '403') { r.writeHead(403, {'content-type': 'application/json'}); return r.end(JSON.stringify({message: 'Forbidden'})); }
  if (PRIM.mode === '429') { r.writeHead(429, {'content-type': 'application/json', 'retry-after': PRIM.retryAfter}); return r.end(JSON.stringify({message: 'Rate limit'})); }
  if (PRIM.mode === '500') { r.writeHead(500, {'content-type': 'text/plain'}); return r.end('Internal error ' + CLE_VAL); }
  if (PRIM.mode === 'badjson') { r.writeHead(200, {'content-type': 'application/json'}); return r.end('{pas du json'); }
  const m = /\/lines\/([^/]+)\/line_reports/.exec(q.url || '');
  const id = m ? decodeURIComponent(m[1]) : '';
  r.writeHead(200, {'content-type': 'application/json'});
  r.end(JSON.stringify({disruptions: PRIM.byLine[id] || [], line_reports: [{line: {id}}]}));
});
await new Promise((z) => PRIM_SRV.listen(0, '127.0.0.1', z));
const PRIM_URL = 'http://127.0.0.1:' + PRIM_SRV.address().port;

const disr = (o = {}) => ({
  id: 'd-1',
  disruption_id: 'd-1',
  status: 'active',
  updated_at: '20261203T074000',
  cause: 'perturbation',
  category: 'Incidents',
  tags: ['Actualité'],
  severity: {name: 'bloquante', effect: 'NO_SERVICE', priority: 0},
  application_periods: [{begin: '20261203T070000', end: '20261203T100000'}],
  messages: [
    {text: 'Trafic interrompu entre Saint-Germain et Saint-Cyr', channel: {id: 'titre', name: 'titre', content_type: 'text/plain', types: ['title']}},
    {text: '<p>Incident&nbsp;technique &amp; coupure &lt;secteur&gt; &quot;nord&quot; &#39;urgent&#x27;.<br/>Reprise estim&eacute;e à 10 h.</p>', channel: {id: 'moteur', name: 'moteur', content_type: 'text/html', types: ['web', 'notification']}}
  ],
  ...o
});

try {
  /* 1. Constantes lignes officielles IDFM */
  ok('lignes : T13 (line:IDFM:C02344) et RER A (line:IDFM:C01742), hôte PRIM HTTPS, créneaux matin/soir',
    Array.isArray(LIGNES_DEFAUT) && LIGNES_DEFAUT.length === 2
    && LIGNES_DEFAUT[0].code === 'T13' && LIGNES_DEFAUT[0].nom === 'Tram T13' && LIGNES_DEFAUT[0].id === 'line:IDFM:C02344'
    && LIGNES_DEFAUT[1].code === 'RERA' && LIGNES_DEFAUT[1].nom === 'RER A' && LIGNES_DEFAUT[1].id === 'line:IDFM:C01742'
    && HOTE_PRIM === 'https://prim.iledefrance-mobilites.fr'
    && J(CRENEAUX_DEFAUT) === J({matin: ['06:30', '09:30'], soir: ['16:30', '20:00']}),
    J([LIGNES_DEFAUT, HOTE_PRIM, CRENEAUX_DEFAUT]));

  /* 2. Validation d'hôte unique */
  ok('baseUrl : HTTPS accepté, HTTP refusé hors 127.0.0.1/localhost, identifiants dans URL refusés',
    validerBaseUrl('https://prim.iledefrance-mobilites.fr').ok === true
    && validerBaseUrl('http://127.0.0.1:1234').ok === true
    && validerBaseUrl('http://localhost:1234').ok === true
    && validerBaseUrl('http://prim.iledefrance-mobilites.fr').ok === false
    && validerBaseUrl('https://user:pass@prim.iledefrance-mobilites.fr').ok === false
    && validerBaseUrl('ftp://prim.iledefrance-mobilites.fr').ok === false,
    J([validerBaseUrl('https://prim.iledefrance-mobilites.fr'), validerBaseUrl('http://prim.iledefrance-mobilites.fr')]));

  /* 3. Sécurité du fichier de clé PRIM */
  const fAbs = path.join(DIR, 'cle-absente');
  const fLarge = path.join(DIR, 'cle-large'); fs.writeFileSync(fLarge, CLE_VAL + '\n', {mode: 0o644}); fs.chmodSync(fLarge, 0o644);
  const fBon = path.join(DIR, 'cle-ok'); fs.writeFileSync(fBon, '\n  ' + CLE_VAL + '  \nautre-ligne\n', {mode: 0o600}); fs.chmodSync(fBon, 0o600);
  const fLien = path.join(DIR, 'cle-lien'); fs.symlinkSync(fBon, fLien);
  const fVide = path.join(DIR, 'cle-vide'); fs.writeFileSync(fVide, '   \n\n', {mode: 0o600}); fs.chmodSync(fVide, 0o600);
  const fDir = path.join(DIR, 'cle-dir'); fs.mkdirSync(fDir, {mode: 0o700});
  ok('clé fichier : absente, droits trop larges (0644), lien symbolique, dossier et vide refusés ; 0600 accepté (1re ligne non vide)',
    lireCleFichier(fAbs).etat === 'absente' && !lireCleFichier(fAbs).ok
    && lireCleFichier(fLarge).etat === 'droits_trop_larges' && !lireCleFichier(fLarge).ok
    && lireCleFichier(fLien).etat === 'lien_refuse' && !lireCleFichier(fLien).ok
    && lireCleFichier(fDir).etat === 'illisible' && !lireCleFichier(fDir).ok
    && lireCleFichier(fVide).etat === 'absente' && !lireCleFichier(fVide).ok
    && lireCleFichier(fBon).ok === true && lireCleFichier(fBon).etat === 'ok' && lireCleFichier(fBon).cle === CLE_VAL,
    J([lireCleFichier(fAbs), lireCleFichier(fLarge), lireCleFichier(fLien), lireCleFichier(fDir), lireCleFichier(fVide), lireCleFichier(fBon).etat]));

  /* 4. Nettoyage HTML & extraction textes */
  const tx = extraireTextes(disr());
  const txLong = nettoyerHtml('<p>' + 'A'.repeat(700) + '</p>', 500);
  const txSansTitre = extraireTextes(disr({messages: [{text: '<p>Trafic très perturbé. Détails à suivre.</p>', channel: {types: ['web']}}]}));
  ok('HTML et textes : balises retirées, entités décodées, longueur bornée à 500 car., repli titre sur 1re phrase',
    tx.titre === 'Trafic interrompu entre Saint-Germain et Saint-Cyr'
    && tx.message.includes('Incident technique & coupure <secteur> "nord" \'urgent\'.')
    && tx.message.includes('Reprise estimée à 10 h.') && !/<p>|<br/.test(tx.message)
    && txLong.length <= 500 && txLong.endsWith('…')
    && txSansTitre.titre === 'Trafic très perturbé.',
    J([tx, txLong.length, txSansTitre]));

  /* 5. Classification active / majeure (zéro IA) */
  const T_MATIN = Date.parse('2026-12-03T07:45:00+01:00');
  ok('classification : active + NO_SERVICE / REDUCED_SERVICE / SIGNIFICANT_DELAYS / bloquante → majeure ; future/past ignorées',
    estActive(disr({status: 'active'}), T_MATIN) === true
    && estActive(disr({status: 'future'}), T_MATIN) === false
    && estActive(disr({status: 'past'}), T_MATIN) === false
    && estActive(disr({status: undefined, application_periods: [{begin: '20261203T070000', end: '20261203T090000'}]}), T_MATIN) === true
    && estActive(disr({status: undefined, application_periods: [{begin: '20261203T100000', end: '20261203T120000'}]}), T_MATIN) === false
    && estMajeure(disr({severity: {name: 'bloquante', effect: 'NO_SERVICE'}}), T_MATIN) === true
    && estMajeure(disr({severity: {name: 'perturbée', effect: 'REDUCED_SERVICE'}}), T_MATIN) === true
    && estMajeure(disr({severity: {name: 'perturbée', effect: 'SIGNIFICANT_DELAYS'}}), T_MATIN) === true
    && estMajeure(disr({severity: {name: 'Trafic très perturbé', effect: 'OTHER_EFFECT'}}), T_MATIN) === true
    && estMajeure(disr({status: 'future', severity: {name: 'bloquante', effect: 'NO_SERVICE'}}), T_MATIN) === false,
    J([estMajeure(disr({severity: {name: 'bloquante', effect: 'NO_SERVICE'}}), T_MATIN), estMajeure(disr({status: 'future'}), T_MATIN)]));

  ok('classification : INFORMATION, STOP_MOVED, ascenseur/escalator/accessibilité exclus (sauf NO_SERVICE/REDUCED_SERVICE)',
    estMajeure(disr({severity: {name: 'information', effect: 'INFORMATION'}}), T_MATIN) === false
    && estMajeure(disr({severity: {name: 'travaux', effect: 'ADDITIONAL_SERVICE'}}), T_MATIN) === false
    && estMajeure(disr({severity: {name: 'arrêt déplacé', effect: 'STOP_MOVED'}}), T_MATIN) === false
    && estMajeure(disr({tags: ['Ascenseur'], severity: {name: 'perturbation', effect: 'SIGNIFICANT_DELAYS'}}), T_MATIN) === false
    && estMajeure(disr({cause: 'accessibilité', severity: {name: 'incident', effect: 'SIGNIFICANT_DELAYS'}}), T_MATIN) === false
    && estMajeure(disr({messages: [{text: 'Escalator en panne à La Défense', channel: {types: ['title']}}], severity: {name: 'perturbation', effect: 'SIGNIFICANT_DELAYS'}}), T_MATIN) === false
    && estMajeure(disr({tags: ['Ascenseur'], severity: {name: 'bloquante', effect: 'NO_SERVICE'}}), T_MATIN) === true,
    'bruit/équipement');

  /* 6. Clé incident stable (indépendante de updated_at) + fallback SHA-256 */
  const c1 = cleIncident('T13', disr({disruption_id: 'abc-1', updated_at: '20261203T074000'}), 'Titre 1');
  const c2 = cleIncident('T13', disr({disruption_id: 'abc-1', updated_at: '20261203T081000'}), 'Titre modifié');
  const c3 = cleIncident('RERA', disr({id: '', disruption_id: ''}), 'Incident sans ID');
  const c4 = cleIncident('RERA', disr({id: '', disruption_id: ''}), 'Incident sans ID');
  ok('cleIncident : prim:<code >:<id>, insensible à updated_at/texte, fallback SHA-256 déterministe',
    c1 === 'prim:T13:abc-1' && c1 === c2 && /^prim:RERA:h:[0-9a-f]{16}$/.test(c3) && c3 === c4,
    J([c1, c2, c3]));

  /* 7. Créneaux horaires Europe/Paris */
  ok('creneauDe : matin 06:30–09:30, soir 16:30–20:00, null dehors',
    creneauDe('06:29') === null && creneauDe('06:30') === 'matin' && creneauDe('07:45') === 'matin' && creneauDe('09:30') === 'matin'
    && creneauDe('09:31') === null && creneauDe('12:30') === null && creneauDe('16:29') === null
    && creneauDe('16:30') === 'soir' && creneauDe('17:45') === 'soir' && creneauDe('20:00') === 'soir' && creneauDe('20:01') === null,
    J([creneauDe('06:30'), creneauDe('12:30'), creneauDe('17:45')]));

  /* 8. Sans clé / droits trop larges / lien : aucun appel PRIM, sante() nul si absente */
  let T = T_MATIN;
  const pushes = [], logs = [];
  const presSurSite = async (ymd) => ({ymd, matin: 'S', apresMidi: 'S', source: 'agenda_presence', erreur: null});
  const trAbs = createTrafic({file: path.join(DIR, 't-abs.json'), cleFile: fAbs, baseUrl: PRIM_URL, now: () => T, presence: presSurSite, push: async (m) => { pushes.push(m); }, log: (m) => logs.push(m), delaiEntreLignesMs: 0});
  const eAbs = await trAbs.etat();
  const ticAbs = await trAbs.tic();
  const verAbs = await trAbs.verifier({manuel: true});
  ok('clé absente : configure=false, cleEtat=absente, etat.erreur=null, verifier.erreur défini, aucun appel PRIM, sante()=null',
    eAbs.ok === true && eAbs.configure === false && eAbs.cleEtat === 'absente' && eAbs.erreur === null && trAbs.sante() === null
    && ticAbs.skipped && verAbs.ok === false && verAbs.cleEtat === 'absente' && !!verAbs.erreur && PRIM.calls.length === 0,
    J([eAbs.configure, eAbs.cleEtat, eAbs.erreur, verAbs.erreur, trAbs.sante(), PRIM.calls.length]));

  const trLarge = createTrafic({file: path.join(DIR, 't-large.json'), cleFile: fLarge, baseUrl: PRIM_URL, now: () => T, presence: presSurSite, push: async (m) => { pushes.push(m); }, log: (m) => logs.push(m), delaiEntreLignesMs: 0});
  await trLarge.tic();
  const eLarge = await trLarge.etat();
  const sLarge = trLarge.sante();
  ok('clé 0644 : cleEtat=droits_trop_larges, erreur explicite, aucun appel PRIM, sante() signale le problème sans exposer la clé',
    eLarge.cleEtat === 'droits_trop_larges' && !!eLarge.erreur && PRIM.calls.length === 0
    && sLarge && sLarge.ok === false && sLarge.pousser === false && !J([eLarge, sLarge]).includes(CLE_VAL),
    J([eLarge.erreur, sLarge, PRIM.calls.length]));

  /* 9. Filtrage sur site (T, F, W, C, ?, X, indisponible, hors créneau, demi-journée) */
  let presCourante = {matin: 'T', apresMidi: 'T', source: 'agenda_presence', erreur: null};
  const tr = createTrafic({
    file: path.join(DIR, 'trafic.json'),
    cleFile: fBon,
    baseUrl: PRIM_URL,
    now: () => T,
    presence: async (ymd) => ({ymd, ...presCourante}),
    push: async (m) => { pushes.push(m); },
    log: (m) => logs.push(m),
    delaiEntreLignesMs: 0
  });
  PRIM.byLine['line:IDFM:C02344'] = [disr({id: 't13-maj-1', disruption_id: 't13-maj-1'})];
  PRIM.byLine['line:IDFM:C01742'] = [
    disr({id: 'rera-info', disruption_id: 'rera-info', severity: {name: 'info', effect: 'INFORMATION'}}),
    disr({id: 'rera-futur', disruption_id: 'rera-futur', status: 'future', severity: {name: 'bloquante', effect: 'NO_SERVICE'}}),
    disr({id: 'rera-asc', disruption_id: 'rera-asc', tags: ['Ascenseur'], severity: {name: 'perturbation', effect: 'SIGNIFICANT_DELAYS'}})
  ];

  const nonSurSite = [
    {matin: 'T', apresMidi: 'T', source: 'agenda_presence', erreur: null},
    {matin: 'F', apresMidi: 'F', source: 'agenda_presence', erreur: null},
    {matin: 'W', apresMidi: 'W', source: 'agenda_presence', erreur: null},
    {matin: 'C', apresMidi: 'C', source: 'agenda_presence', erreur: null},
    {matin: '?', apresMidi: '?', source: 'agenda_presence', erreur: null},
    {matin: 'X', apresMidi: 'X', source: 'agenda_presence', erreur: null},
    {matin: null, apresMidi: null, source: 'indisponible', erreur: 'Google non relié'}
  ];
  const skipNon = [];
  for (const p of nonSurSite) { presCourante = p; skipNon.push(await tr.tic()); }
  /* Midi sur un jour sur site : hors créneau */
  presCourante = {matin: 'S', apresMidi: 'S', source: 'agenda_presence', erreur: null};
  T = Date.parse('2026-12-03T12:30:00+01:00');
  const skipMidi = await tr.tic();
  ok('filtrage sur site : T/F/W/C/?/X/indisponible et midi (12h30) n’appellent jamais PRIM ni push',
    PRIM.calls.length === 0 && pushes.length === 0
    && skipNon.every((r) => r && r.skipped === 'non_sur_site')
    && skipMidi && skipMidi.skipped === 'hors_creneau',
    J([PRIM.calls.length, pushes.length, skipNon.map((r) => r && r.skipped), skipMidi]));

  /* Demi-journée matin S / après-midi T : 07h45 appelle PRIM et notifie, 17h45 n'appelle pas */
  presCourante = {matin: 'S', apresMidi: 'T', source: 'agenda_presence', erreur: null};
  T = Date.parse('2026-12-03T07:45:00+01:00');
  await tr.tic();
  const appelsApresMatin = PRIM.calls.length;
  const pushApresMatin = pushes.length;
  /* 1 minute plus tard : throttle 5 min empêche un nouvel appel */
  T += 60 * 1000;
  await tr.tic();
  const appelsApres1Min = PRIM.calls.length;
  /* Le soir à 17h45 (apresMidi = T) : aucun appel PRIM */
  T = Date.parse('2026-12-03T17:45:00+01:00');
  await tr.tic();
  const appelsApresSoirT = PRIM.calls.length;
  ok('matin sur site (07h45) : 2 appels PRIM (T13 + RER A, en-tête apiKey exact), 1 seule notif pour T13 majeure (pas info/future/ascenseur RER A), throttle 5 min, soir T silencieux',
    appelsApresMatin === 2 && appelsApres1Min === 2 && appelsApresSoirT === 2
    && PRIM.calls[0].url === '/marketplace/v2/navitia/line_reports/lines/line%3AIDFM%3AC02344/line_reports?count=100'
    && PRIM.calls[1].url === '/marketplace/v2/navitia/line_reports/lines/line%3AIDFM%3AC01742/line_reports?count=100'
    && PRIM.calls.every((c) => c.apiKey === CLE_VAL && c.accept === 'application/json')
    && pushApresMatin === 1 && pushes[0].url === '/#trafic' && /T13/.test(pushes[0].title) && pushes[0].tag,
    J([appelsApresMatin, appelsApres1Min, appelsApresSoirT, PRIM.calls, pushes]));

  /* Demi-journée matin T / après-midi S : 17h45 appelle PRIM et notifie nouvelle majeure RER A */
  PRIM.byLine['line:IDFM:C01742'] = [disr({id: 'rera-maj-1', disruption_id: 'rera-maj-1', severity: {name: 'perturbée', effect: 'REDUCED_SERVICE'}, messages: [{text: 'Trafic fortement ralenti RER A', channel: {types: ['title']}}]})];
  presCourante = {matin: 'T', apresMidi: 'S', source: 'agenda_presence', erreur: null};
  T = Date.parse('2026-12-03T17:50:00+01:00');
  await tr.tic();
  ok('soir sur site (17h50, M=T A=S) : appelle PRIM et notifie la nouvelle majeure RER A (pas T13 déjà notifiée)',
    PRIM.calls.length === 4 && pushes.length === 2 && /RER A/.test(pushes[1].title),
    J([PRIM.calls.length, pushes.length, pushes[1]]));

  /* 10. Déduplication : même ID avec texte/updated_at modifié + redémarrage depuis trafic.json (0600) */
  PRIM.byLine['line:IDFM:C02344'] = [disr({id: 't13-maj-1', disruption_id: 't13-maj-1', updated_at: '20261203T181000', messages: [{text: 'Texte mis à jour pour le même incident', channel: {types: ['title']}}]})];
  T += 6 * 60 * 1000;
  await tr.tic();
  const fTrafic = path.join(DIR, 'trafic.json');
  const stFichier = fs.existsSync(fTrafic) ? fs.statSync(fTrafic) : null;
  const trRedem = createTrafic({
    file: fTrafic,
    cleFile: fBon,
    baseUrl: PRIM_URL,
    now: () => T,
    presence: async (ymd) => ({ymd, matin: 'S', apresMidi: 'S', source: 'agenda_presence', erreur: null}),
    push: async (m) => { pushes.push(m); },
    log: (m) => logs.push(m),
    delaiEntreLignesMs: 0
  });
  T += 6 * 60 * 1000;
  await trRedem.tic();
  const pushesAvantNouvelId = pushes.length;
  PRIM.byLine['line:IDFM:C02344'].push(disr({id: 't13-maj-2', disruption_id: 't13-maj-2', messages: [{text: 'Nouvel incident T13', channel: {types: ['title']}}]}));
  T += 6 * 60 * 1000;
  await trRedem.tic();
  ok('déduplication et persistance : texte/updated_at modifié et redémarrage (trafic.json 0600) ne re-notifient pas ; nouvel ID notifié',
    !!stFichier && (stFichier.mode & 0o777) === 0o600 && pushesAvantNouvelId === 2 && pushes.length === 3 && /Nouvel incident T13|T13/.test(pushes[2].title + ' ' + pushes[2].body),
    J([stFichier ? (stFichier.mode & 0o777).toString(8) : 'absent', pushesAvantNouvelId, pushes.length]));

  /* 0.165 (sa demande du 6/12/2026 : « trop d'historique, seul le jour actuel sert ») : le lendemain, les alertes d'hier ne sont plus montrées */
  { const T0 = T; T += 24 * 3600 * 1000; const eL = await trRedem.etat(); T = T0; const eJ = await trRedem.etat();
    ok('0.165 : l’écran ne montre que les alertes du jour (celles d’hier disparaissent le lendemain, sans attendre la purge de 7 jours)',
      Array.isArray(eJ.historique) && eJ.historique.length === 3 && Array.isArray(eL.historique) && eL.historique.length === 0, J([eJ.historique.length, eL.historique.length])); }

  /* 11. Purge des IDs vus après 7 jours */
  T += 8 * 24 * 3600 * 1000;   /* +8 jours, même heure soir (18h08) */
  PRIM.byLine['line:IDFM:C02344'] = [];
  PRIM.byLine['line:IDFM:C01742'] = [];
  await trRedem.tic();
  const eApresPurge = await trRedem.etat();
  ok('purge 7 jours : les anciens incidents notifiés sont purgés de l’historique après 7 jours',
    Array.isArray(eApresPurge.historique) && eApresPurge.historique.length === 0,
    J(eApresPurge.historique));

  /* 12. Contrôle manuel (POST /api/trafic/verifier) sur jour télétravail hors créneau, sans push, forme JSON exacte */
  presCourante = {matin: 'T', apresMidi: 'T', source: 'agenda_presence', erreur: null};
  T = Date.parse('2026-12-12T12:30:00+01:00');
  PRIM.byLine['line:IDFM:C02344'] = [disr({id: 't13-man-1', disruption_id: 't13-man-1', updated_at: '20261212T120000', application_periods: [{begin: '20261212T080000', end: '20261212T200000'}]})];
  const pushAvantMan = pushes.length;
  const rMan = await tr.traiter('POST', '/api/trafic/verifier');
  const rGet = await tr.traiter('GET', '/api/trafic');
  const b = rMan && rMan.body;
  const clesRacine = ['ok', 'configure', 'cleEtat', 'jour', 'creneau', 'creneaux', 'enCours', 'dernierControle', 'dernierMode', 'erreur', 'lignes', 'historique'];
  ok('vérification manuelle : fonctionne en télétravail hors créneau, met à jour dernierMode=manuel, aucun push, contrat JSON exact',
    rMan && rMan.status === 200 && rGet && rGet.status === 200 && b.ok === true && b.configure === true && b.cleEtat === 'ok'
    && clesRacine.every((k) => k in b)
    && b.jour.surSite === false && b.jour.matin === 'T' && b.jour.apresMidi === 'T' && b.jour.source === 'agenda_presence'
    && b.creneau === null && b.dernierMode === 'manuel' && b.dernierControle === T
    && b.lignes.length === 2 && b.lignes[0].etat === 'majeure' && b.lignes[0].majeures === 1 && b.lignes[0].incidents[0].majeure === true
    && b.lignes[1].etat === 'normal' && pushes.length === pushAvantMan,
    J([rMan && rMan.status, b && {ok: b.ok, mode: b.dernierMode, jour: b.jour, l0: b.lignes && b.lignes[0] && b.lignes[0].etat}, pushes.length - pushAvantMan]));

  /* 13. Rechargement de la clé quand mtimeMs change */
  const cAvantReload = PRIM.calls.length;
  fs.writeFileSync(fBon, CLE_VAL2 + '\n', {mode: 0o600});
  const fut = new Date(Date.now() + 5000);
  fs.utimesSync(fBon, fut, fut);
  await tr.verifier({manuel: true});
  ok('clé fichier : rechargée automatiquement quand mtimeMs change',
    PRIM.calls.length === cAvantReload + 2 && PRIM.calls.slice(-2).every((c) => c.apiKey === CLE_VAL2),
    J(PRIM.calls.slice(-2).map((c) => c.apiKey === CLE_VAL2)));

  /* 14. Refus redirection 302 (hôte unique), timeout court, 401/403/429/500/badjson, zéro fuite de clé */
  PRIM.mode = 'redirect';
  const rRedir = await tr.verifier({manuel: true});
  ok('hôte unique : redirection 302 refusée sans jamais contacter l’hôte cible',
    rRedir.ok === false && Array.isArray(rRedir.lignes) && rRedir.lignes[0] && rRedir.lignes[0].etat === 'erreur' && autreTouche === 0,
    J([rRedir.erreur, autreTouche]));

  PRIM.mode = 'ok'; PRIM.delayMs = 350;
  const trTimeout = createTrafic({file: path.join(DIR, 't-to.json'), cleFile: fBon, baseUrl: PRIM_URL, timeoutMs: 80, now: () => T, presence: presSurSite, log: (m) => logs.push(m), delaiEntreLignesMs: 0});
  const rTo = await trTimeout.verifier({manuel: true});
  PRIM.delayMs = 0;
  ok('timeout court : échec doux sans plantage',
    rTo.ok === false && Array.isArray(rTo.lignes) && rTo.lignes.length === 2 && rTo.lignes.every((l) => l.etat === 'erreur') && !!rTo.erreur,
    J([rTo.ok, rTo.erreur]));

  PRIM.mode = '401';
  const r401 = await tr.verifier({manuel: true});
  /* En mode auto sur créneau sur site, 401 ne boucle pas tant que le fichier clé n'a pas changé */
  const cAvant401 = PRIM.calls.length;
  presCourante = {matin: 'S', apresMidi: 'S', source: 'agenda_presence', erreur: null};
  T = Date.parse('2026-12-14T08:00:00+01:00');
  await tr.tic();
  const cApres401 = PRIM.calls.length;
  PRIM.mode = '403';
  const r403 = await tr.verifier({manuel: true});
  PRIM.mode = '429'; PRIM.retryAfter = '180';
  const r429 = await tr.verifier({manuel: true});
  /* Vérifie le backoff 429 en mode auto */
  const cAvant429 = PRIM.calls.length;
  PRIM.mode = 'ok';
  T += 60 * 1000;
  await tr.tic();
  const cPendantBackoff = PRIM.calls.length;
  T += 181 * 1000;
  await tr.tic();
  const cApresBackoff = PRIM.calls.length;
  PRIM.mode = '500';
  const r500 = await tr.verifier({manuel: true});
  PRIM.mode = 'badjson';
  const rBad = await tr.verifier({manuel: true});
  PRIM.mode = 'ok';
  const brutTrafic = fs.existsSync(fTrafic) ? fs.readFileSync(fTrafic, 'utf8') : '';
  const toutTexte = J([r401, r403, r429, r500, rBad, tr.sante(), logs, pushes, brutTrafic]);
  ok('erreurs HTTP 401/403/429 (Retry-After backoff)/500/JSON invalide gérées proprement, zéro fuite de clé',
    r401.ok === false && /cle_invalide|401|refusée/i.test(String(r401.erreur || '')) && cApres401 === cAvant401
    && r403.ok === false && /acces_refuse|403|refusé/i.test(String(r403.erreur || ''))
    && r429.ok === false && /quota_depasse|429|quota/i.test(String(r429.erreur || '')) && cPendantBackoff === cAvant429 && cApresBackoff > cAvant429
    && r500.ok === false && rBad.ok === false
    && !toutTexte.includes(CLE_VAL) && !toutTexte.includes(CLE_VAL2),
    J([r401.erreur, cApres401 - cAvant401, r403.erreur, r429.erreur, cPendantBackoff - cAvant429, cApresBackoff - cAvant429, r500.erreur, rBad.erreur]));

  {
    const avant = PRIM.calls.length, notifications = pushes.length;
    PRIM.mode = 'ok';
    /* 0.207.0 : un incident du jour même (T est le 14/12 à 8 h 04) ; le filtre « du jour » s'applique aussi ici. */
    const ceJour = {application_periods: [{begin: '20261214T070000', end: '20261214T100000'}], updated_at: '20261214T074000'};
    PRIM.byLine['line:IDFM:C05555'] = [disr({id: 'info', status: 'active', ...ceJour}), disr({id: 'demain', status: 'future'})];
    const lireInfos = ligne => tr.traiter('GET', '/api/trafic/incidents', new URLSearchParams({ligne}));
    const [a,b] = await Promise.all([lireInfos('C05555'), lireInfos('C05555')]);
    ok('Suivi station : rapport partagé hors des lignes habituelles, sans push ni secret',
      a.status === 200 && a.body.incidents.length === 1 && J(a) === J(b) && !J(a).includes(CLE_VAL)
      && PRIM.calls.length === avant + 1 && pushes.length === notifications, J(a));
    const invalide = await lireInfos('C05555/../../');
    ok('Suivi station : identifiant invalide rejeté sans requête', invalide.status === 400 && PRIM.calls.length === avant + 1);
  }

  {
    /* 0.207.0 : les cartes de passages suivent le même filtre « du jour » que les alertes (choix de la 0.192.0),
       et chaque incident dit quelles gares il touche, pour placer d'abord ceux de sa gare. */
    PRIM.mode = 'ok';
    PRIM.byLine['line:IDFM:C05556'] = [
      disr({id: 'jour', disruption_id: 'jour', application_periods: [{begin: '20261214T070000', end: '20261214T100000'}], updated_at: '20261214T074000', impacted_objects: [
        {pt_object: {embedded_type: 'stop_area', id: 'stop_area:IDFM:43198', name: 'Saint-Germain-en-Laye'}},
        {pt_object: {embedded_type: 'line', id: 'line:IDFM:C05556', name: 'Ligne'}}]}),
      disr({id: 'travaux', disruption_id: 'travaux', severity: {name: 'perturbée', effect: 'REDUCED_SERVICE'},
        application_periods: [{begin: '20260901T000000', end: '20270301T000000'}], updated_at: '20260901T000000'})
    ];
    const r = await tr.traiter('GET', '/api/trafic/incidents', new URLSearchParams({ligne: 'C05556'}));
    const i = r.body.incidents || [];
    ok('Suivi station : les travaux de plusieurs mois ne reviennent pas sur les cartes (même filtre que les alertes)',
      r.status === 200 && i.length === 1 && i[0].titre.length > 0, J(r));
    ok('Suivi station : chaque incident donne son début et les gares touchées',
      i.length === 1 && i[0].debut === '20261214T070000' && J(i[0].arrets) === J(['Saint-Germain-en-Laye']), J(i));
  }

  /* 15. Fichier trafic.json corrompu mis de côté proprement */
  const fCor = path.join(DIR, 'trafic-corrompu.json');
  fs.writeFileSync(fCor, '{abime', {mode: 0o600});
  const trCor = createTrafic({file: fCor, cleFile: fBon, baseUrl: PRIM_URL, now: () => T, presence: presSurSite, log: (m) => logs.push(m), delaiEntreLignesMs: 0});
  const eCor = await trCor.etat();
  const misDeCote = fs.readdirSync(DIR).some((f) => f.startsWith('trafic-corrompu.json.abime-'));
  ok('trafic.json corrompu : mis de côté (.abime-...) et repart proprement sans planter',
    misDeCote && eCor.ok === true && Array.isArray(eCor.lignes) && eCor.lignes.length === 2,
    J([misDeCote, eCor.ok]));

  /* 16. Filtrage strict du jour actuel (0.191.0) : pannes d'ascenseur multi-mois et incidents des jours passés écartés */
  {
    const T_JOUR = Date.parse('2026-12-08T10:00:00+01:00');
    const T_NUIT = Date.parse('2026-12-08T05:30:00+01:00');
    const incJour = {id: 'j1', debut: '20261208T070000', fin: '20261208T120000', updatedAt: '20261208T071000'};
    const ascLong = {id: 'asc', debut: '20261009T095000', fin: '20271009T000000', updatedAt: '20261009T095000'};
    const incHier = {id: 'h1', debut: '20261204T080000', fin: '20261204T200000', updatedAt: '20261204T190000'};
    const incNuit = {id: 'n1', debut: '20261207T230000', fin: '20261208T060000', updatedAt: '20261207T230500'};
    ok('0.191 estDuJour : accepte incident du jour et incident nocturne <= 24 h en cours ; rejette panne multi-mois et veille révolue',
      estDuJour(incJour, T_JOUR) === true
      && estDuJour(incNuit, T_NUIT) === true
      && estDuJour(ascLong, T_JOUR) === false
      && estDuJour(incHier, T_JOUR) === false,
      J([estDuJour(incJour, T_JOUR), estDuJour(incNuit, T_NUIT), estDuJour(ascLong, T_JOUR), estDuJour(incHier, T_JOUR)]));

    const fJour = path.join(DIR, 'trafic-jour.json');
    let tJour = Date.parse('2026-12-08T12:00:00+01:00');
    PRIM.mode = 'ok';
    PRIM.byLine['line:IDFM:C02344'] = [];
    PRIM.byLine['line:IDFM:C01742'] = [
      disr({id: 'rera-asc-long', disruption_id: 'rera-asc-long', tags: ['Ascenseur'], updated_at: '20261009T095000', severity: {name: 'info', effect: 'INFORMATION'}, application_periods: [{begin: '20261009T095000', end: '20271009T000000'}], messages: [{text: 'Ascenseur indisponible depuis octobre', channel: {types: ['title']}}]}),
      disr({id: 'rera-vieux', disruption_id: 'rera-vieux', updated_at: '20261204T140000', application_periods: [{begin: '20261204T080000', end: '20261204T180000'}], messages: [{text: 'Alerte du 4 décembre', channel: {types: ['title']}}]}),
      disr({id: 'rera-du-jour', disruption_id: 'rera-du-jour', updated_at: '20261208T113000', application_periods: [{begin: '20261208T100000', end: '20261208T150000'}], messages: [{text: 'Perturbation du jour sur RER A', channel: {types: ['title']}}]})
    ];
    const trJour = createTrafic({file: fJour, cleFile: fBon, baseUrl: PRIM_URL, now: () => tJour, presence: presSurSite, log: () => {}, delaiEntreLignesMs: 0});
    const rV = await trJour.traiter('POST', '/api/trafic/verifier');
    const lRera = rV.body.lignes.find((l) => l.code === 'RERA');
    ok('0.191 RER A : ne garde que l’incident du jour (écarte ascenseur d’octobre et alerte du 4 déc)',
      lRera && lRera.incidents.length === 1 && lRera.incidents[0].titre === 'Perturbation du jour sur RER A' && lRera.majeures === 1 && lRera.mineures === 0,
      J(lRera));

    tJour = Date.parse('2026-12-10T09:00:00+01:00');
    const rLendemain = await trJour.traiter('GET', '/api/trafic');
    const lReraL = rLendemain.body.lignes.find((l) => l.code === 'RERA');
    ok('0.191 GET /api/trafic un autre jour : les incidents stockés d’avant aujourd’hui ne s’affichent plus (ligne normale)',
      lReraL && lReraL.incidents.length === 0 && lReraL.majeures === 0 && lReraL.mineures === 0 && lReraL.etat === 'normal',
      J(lReraL));
  }

  /* 18. 0.210.0 : les trajets suivis envoyés par la page fixent les lignes surveillées ; retard ou suppression du premier départ
     qu'il peut encore prendre (marche comprise), signalé une fois, seulement par le contrôle automatique. */
  {
    const t0 = Date.parse('2026-12-17T08:00:00+01:00');
    let tS = t0;
    const isoS = (m) => new Date(tS + m * 60000).toISOString();
    const appels = [], pushS = [];
    const course = (id, aimed, attendu) => ({LineRef: {value: 'STIF:Line::C12345:'}, DatedVehicleJourneyRef: {value: id},
      DestinationName: [{value: 'Terminus'}], RecordedAtTime: isoS(-90), EstimatedCalls: {EstimatedCall: [
        {StopPointRef: {value: 'STIF:StopPoint:Q:123:'}, AimedDepartureTime: isoS(aimed), ExpectedDepartureTime: isoS(attendu)},
        {StopPointRef: {value: 'STIF:StopPoint:Q:222:'}, AimedArrivalTime: isoS(aimed + 9), ExpectedArrivalTime: isoS(attendu + 9)}]}});
    let courses = [];
    const fetchS = async (url) => {
      const u = new URL(url);
      appels.push(u.pathname);
      if (u.pathname.includes('arrets-lignes')) return Response.json([{stop_name: 'Centre', stop_id: 'IDFM:monomodalStopPlace:42'},
        {stop_name: 'Mairie', stop_id: 'IDFM:111'}, {stop_name: 'Terminus', stop_id: 'IDFM:222'}]);
      if (u.pathname.includes('relations')) return Response.json([{zdaid: '42', arrid: '123'}]);
      if (u.pathname.includes('line_reports')) return Response.json({disruptions: []});
      if (u.pathname.includes('requete-ligne')) return Response.json({Siri: {ServiceDelivery: {ResponseTimestamp: isoS(0),
        EstimatedTimetableDelivery: [{EstimatedJourneyVersionFrame: [{EstimatedVehicleJourney: courses}]}]}}});
      return new Response('{}', {status: 404});
    };
    const fS = path.join(DIR, 't-suivis.json');
    const creer = () => createTrafic({file: fS, cleFile: fBon, baseUrl: PRIM_URL, now: () => tS, fetch: fetchS, presence: presSurSite,
      push: async (m) => { pushS.push(m); }, log: () => {}, delaiEntreLignesMs: 0, pollMs: 0});
    const trS = creer();
    const corps = (suivis) => async () => ({suivis});
    const tram = {id: 'C12345', mode: 'Tram', code: 'T99', nom: 'Centre', quai: 'SP:42', arrivee: 'Q:222', descente: 'Terminus', marche: 5};
    const rera = {id: 'C01742', mode: 'RER', code: 'A', nom: 'Saint-Germain-en-Laye', quai: 'SP:43198'};
    const refus = await Promise.all([
      trS.traiter('POST', '/api/trafic/suivis', undefined, corps([{...tram, id: 'C1; rm'}])),
      trS.traiter('POST', '/api/trafic/suivis', undefined, corps([{...tram, quai: '../x'}])),
      trS.traiter('POST', '/api/trafic/suivis', undefined, corps(Array.from({length: 13}, (_, i) => ({...tram, quai: 'Q:' + i})))),
      trS.traiter('POST', '/api/trafic/suivis', undefined, async () => null)]);
    const rOk = await trS.traiter('POST', '/api/trafic/suivis', undefined, corps([tram, rera, {...tram}]));
    ok('0.210 suivis : refus (ligne, arrêt, plus de 12, corps vide) ; les lignes surveillées suivent les trajets, RER A garde son code',
      refus.every((r) => r && r.status === 400) && rOk.status === 200 && rOk.body.suivis === 2
      && J(rOk.body.lignes.map((l) => [l.id, l.code, l.nom])) === J([['line:IDFM:C12345', 'T99', 'Tram T99'], ['line:IDFM:C01742', 'RERA', 'RER A']]),
      J([refus.map((r) => r && r.status), rOk.body.lignes]));

    // c1 : en retard de 10 min mais parti avant qu'il puisse l'attraper (5 min de marche) ; c2 : 6 min de retard, à signaler.
    courses = [course('c1', -7, 3), course('c2', 8, 14), course('c3', 20, 20)];
    await trS.tic();
    const nPush = pushS.length;
    tS += 6 * 60000;
    courses = [course('c2', 2, 8), course('c3', 14, 14)];
    await trS.tic();
    ok('0.210 retard : un seul message, pour le premier départ qu’il peut prendre (pas celui qu’il rate), heure prévue, marche comprise',
      nPush === 1 && pushS.length === 1 && /Tram T99/.test(pushS[0].title) && /le 08 h 08 a 6 min de retard/.test(pushS[0].title)
      && /Centre → Terminus\. Pars à 08 h 09\./.test(pushS[0].body) && pushS[0].url === '/#trafic' && appels.some((a) => a.includes('requete-ligne')),
      J(pushS));

    tS += 6 * 60000;
    courses = [{...course('c3', 8, 8), Cancellation: true}, course('c4', 20, 20)];
    const avantManuel = pushS.length;
    await trS.traiter('POST', '/api/trafic/verifier');
    const apresManuel = pushS.length;
    await trS.tic();
    ok('0.210 suppression : la vérification manuelle n’envoie rien ; le contrôle automatique signale le départ supprimé',
      avantManuel === 1 && apresManuel === 1 && pushS.length === 2 && /le 08 h 20 est supprimé/.test(pushS[1].title),
      J(pushS));

    const trS2 = creer();
    const e2 = await trS2.etat();
    ok('0.210 redémarrage : trajets et lignes relus depuis trafic.json (0600)',
      e2.suivis === 2 && e2.lignes.length === 2 && e2.lignes[0].id === 'line:IDFM:C12345' && (fs.statSync(fS).mode & 0o777) === 0o600,
      J(e2.lignes));
  }

  /* 17. Contrôles statiques de sécurité sur server.mjs et mcp.mjs */
  const SRV_SRC = fs.readFileSync(path.join(HERE, '..', 'server.mjs'), 'utf8');
  const MCP_SRC = fs.readFileSync(path.join(HERE, '..', 'mcp.mjs'), 'utf8');
  const iAuthed = SRV_SRC.indexOf('if (!authed(req))');
  const iRoute = SRV_SRC.indexOf("'/api/trafic'");
  const iJeux = SRV_SRC.indexOf('const JEUX = createJeux(');
  const iTrafic = SRV_SRC.indexOf('const TRAFIC = createTrafic(');
  const iMcpStart = SRV_SRC.indexOf('const MCP_OUTILS = [');
  const iMcpEnd = SRV_SRC.indexOf("].map((o) => exeOutil(o, {google: !['courrier_a_traiter'");
  const mcpOutilsBloc = iMcpStart >= 0 && iMcpEnd > iMcpStart ? SRV_SRC.slice(iMcpStart, iMcpEnd) : '';
  ok('sécurité statique : /api/trafic après authed, TRAFIC après JEUX, zéro trafic dans mcp.mjs et MCP_OUTILS, VERSION 0.150.0 ou plus',
    iAuthed > 0 && iRoute > iAuthed && iJeux > 0 && iTrafic > iJeux
    && !/trafic/i.test(MCP_SRC) && mcpOutilsBloc.length > 20000 && !/trafic/i.test(mcpOutilsBloc)
    && ((m) => !!m && (+m[1] > 0 || +m[2] >= 150))(/const VERSION = '(\d+)\.(\d+)\.\d+';/.exec(SRV_SRC)),   /* 3/12 (Claude) : 0.150.0 ou plus, la version avance */
    J({iAuthed, iRoute, iJeux, iTrafic, mcpMatch: /trafic/i.test(MCP_SRC), outilsMatch: /trafic/i.test(mcpOutilsBloc)}));
} finally {
  PRIM_SRV.close();
  AUTRE.close();
  fs.rmSync(DIR, {recursive: true, force: true});
}

console.log(ko ? ko + ' échec(s) sur ' + n : 'Tout passe (' + n + ' vérifications).');
process.exit(ko ? 1 : 0);
