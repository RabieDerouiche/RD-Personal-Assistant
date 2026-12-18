// Contrôle en lecture seule du Trafic sur les vraies données PRIM (0.207.0).
// Sous l'utilisateur du service, avec le chemin du fichier de clé du service :
//   sudo -u jarvis env JARVIS_PRIM_CLE_FICHIER=<chemin> node /opt/rd/jarvis-os/trafic/essai-reel.mjs
// N'affiche que des comptes, des types et des noms de gares : jamais la clé, jamais le texte d'un message.
// « PRIM brut » : pour les courses qui desservent la gare, combien ont une heure attendue (temps réel) ou seulement prévue,
// l'âge du relevé, le GPS et la présence à quai, tels que PRIM les envoie, avant tout calcul de JARVIS.
// Rien n'est écrit hors d'un dossier temporaire effacé à la fin ; aucune notification n'est envoyée.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createTrafic} from '../server/trafic.mjs';

const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'trafic-essai-'));
// Les réponses SIRI brutes sont gardées le temps de l'essai pour dire ce que PRIM donne vraiment (temps réel ou horaire prévu).
const brutes = [];
const fetchEspion = async (url, init) => {
  const r = await fetch(url, init);
  if (/\/marketplace\/(requete-ligne|stop-monitoring)/.test(url) && r.status === 200) {
    const copie = r.clone();
    brutes.push({service: /stop-monitoring/.test(url) ? 'arret' : 'ligne', ligne: (/Line::(C\d+)/.exec(decodeURIComponent(url)) || [])[1],
      corps: await copie.json().catch(() => null), recu: Date.now()});
  }
  return r;
};
const tr = createTrafic({file: path.join(dossier, 'trafic.json'), push: async () => [], log: () => {}, fetch: fetchEspion});
const liste = x => Array.isArray(x) ? x : x ? [x] : [];
const val = x => String((Array.isArray(x) ? x[0] : x)?.value ?? (typeof x === 'string' ? x : '')).trim();
const point = x => val(x).split(':').filter(Boolean).slice(-2).join(':');
// Pour chaque course qui dessert la gare : heure attendue ou seulement prévue, âge du relevé, GPS, à quai.
function bilan(brute, quais, ligne) {
  const service = brute.corps?.Siri?.ServiceDelivery, b = {courses: 0, aLaGare: 0, attendu: 0, prevuSeul: 0,
    nonSuivi: 0, releve: {'<2min': 0, '2-10min': 0, '10-60min': 0, '>60min': 0, absent: 0}, gps: 0, aQuai: 0, ecartNonNul: 0,
    aVenir: 0, ecartAVenir: {'<30s': 0, '30s-2min': 0, '2-5min': 0, '>5min': 0, avance: 0}, ecarts: []};
  const compter = (j, appels, date) => {
    if (val(j.LineRef).split(':').filter(Boolean).pop() !== ligne) return;
    b.courses++;
    const c = appels.find(a => quais.includes(point(a.StopPointRef)));
    if (!c) return;
    b.aLaGare++;
    const attendu = c.ExpectedDepartureTime || c.ExpectedArrivalTime, prevu = c.AimedDepartureTime || c.AimedArrivalTime;
    if (attendu) b.attendu++; else b.prevuSeul++;
    if (attendu && prevu && Date.parse(attendu) !== Date.parse(prevu)) b.ecartNonNul++;
    // Taille de l'écart pour les seuls départs à venir : JARVIS arrondit le retard à la minute.
    if (attendu && Date.parse(attendu) > brute.recu) {
      b.aVenir++;
      const e = prevu ? (Date.parse(attendu) - Date.parse(prevu)) / 1000 : 0;
      if (e) b.ecartAVenir[e < 0 ? 'avance' : e < 30 ? '<30s' : e < 120 ? '30s-2min' : e <= 300 ? '2-5min' : '>5min']++;
      // 0.210.1 : course par course, pour confronter un écart d'au moins une minute au retard que JARVIS affiche.
      if (Math.abs(e) >= 60) b.ecarts.push({course: val(j.DatedVehicleJourneyRef || j.FramedVehicleJourneyRef?.DatedVehicleJourneyRef),
        ecart: Math.round(e), dans: Math.round((Date.parse(attendu) - brute.recu) / 60000), vers: val(j.DestinationName)});
    }
    if (j.Monitored === false) b.nonSuivi++;
    const age = date ? (brute.recu - Date.parse(date)) / 60000 : NaN;
    b.releve[!Number.isFinite(age) ? 'absent' : age < 2 ? '<2min' : age <= 10 ? '2-10min' : age <= 60 ? '10-60min' : '>60min']++;
    if (j.VehicleLocation?.Latitude) b.gps++;
    if (c.VehicleAtStop === true) b.aQuai++;
  };
  for (const d of liste(service?.EstimatedTimetableDelivery)) for (const f of liste(d.EstimatedJourneyVersionFrame))
    for (const j of liste(f.EstimatedVehicleJourney)) compter(j, [...liste(j.RecordedCalls).flatMap(g => liste(g.RecordedCall || g)),
      ...liste(j.EstimatedCalls).flatMap(g => liste(g.EstimatedCall || g))], j.RecordedAtTime || f.RecordedAtTime || d.ResponseTimestamp);
  for (const d of liste(service?.StopMonitoringDelivery)) for (const v of liste(d.MonitoredStopVisit)) {
    const j = v.MonitoredVehicleJourney;
    if (j?.MonitoredCall) compter(j, [{...j.MonitoredCall, StopPointRef: j.MonitoredCall.StopPointRef || v.MonitoringRef}], v.RecordedAtTime || d.ResponseTimestamp);
  }
  return b;
}
const lire = (p, q) => tr.traiter('GET', p, new URLSearchParams(q));
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const essais = [
  {ligne: 'C01742', nom: 'RER A', quai: 'SP:43198', descente: 'rueil'},
  {ligne: 'C02344', nom: 'T13', quai: 'Q:480904', descente: 'mareil'}
];
try {
  for (const e of essais) {
    const inc = await lire('/api/trafic/incidents', {ligne: e.ligne});
    console.log(e.nom, 'incidents', inc.status, JSON.stringify((inc.body.incidents || []).map(i =>
      ({majeure: i.majeure, debut: i.debut, gares: i.arrets}))));
    const arrets = await lire('/api/trafic/arrets', {ligne: e.ligne});
    const gare = (arrets.body.arrets || []).find(a => norm(a.nom).includes(e.descente));
    const station = (arrets.body.arrets || []).find(a => a.quais.includes(e.quai));
    const vus = new Map();
    for (const descente of [null, gare?.quais[0]]) {
      const q = {ligne: e.ligne, quai: e.quai, ...(descente && {descente})};
      const r = await lire('/api/trafic/passages', q);
      const b = r.body, tous = [...(b.passages || []), ...(b.enCours || [])];
      const types = {};
      if (!descente) for (const p of tous) vus.set(p.id, p);
      for (const p of tous) {
        const pos = p.position, t = !pos ? 'aucune' : pos.gps ? 'gps' : pos.confirme ? 'a-quai' : pos.de ? 'entre-arrets'
          : pos.historique ? 'dernier-passage' : pos.prochain ? 'prochain-arret' : 'autre';
        types[t] = (types[t] || 0) + 1;
      }
      console.log(e.nom, descente ? 'vers ' + gare.nom : 'tous', r.status, JSON.stringify({
        erreur: b.erreur || null, passages: (b.passages || []).length, enCours: (b.enCours || []).length,
        direct: tous.filter(p => p.direct).length, aVenirDirect: (b.passages || []).filter(p => p.direct).length,
        aVenirRetard: (b.passages || []).filter(p => p.retard).length, positions: types, ligneRefusee: !!b.ligneRefusee,
        partiel: !!b.partiel, incomplets: b.incomplets || 0, interrompus: b.interrompus || 0}));
    }
    for (const brute of brutes.filter(x => x.ligne === e.ligne).slice(0, 3)) {
      const {ecarts, ...resume} = bilan(brute, station?.quais || [e.quai], e.ligne);
      console.log(e.nom, 'PRIM brut', brute.service, JSON.stringify(resume));
      // Chaque écart PRIM d'au moins une minute : la course est-elle affichée par JARVIS, et avec quel retard ?
      for (const x of ecarts) {
        const p = vus.get(x.course);
        console.log(e.nom, 'écart', brute.service, JSON.stringify({ecartS: x.ecart, dansMin: x.dans, vers: x.vers,
          jarvis: p ? {retard: p.retard, direct: p.direct, parti: p.parti, annule: p.annule} : 'absente'}));
      }
    }
  }
} finally {
  fs.rmSync(dossier, {recursive: true, force: true});
}
