import test from 'node:test';
import assert from 'node:assert/strict';
import {createPassages, passagesSiri} from '../passages.mjs';

const t = Date.parse('2026-03-04T11:00:00Z');
const iso = minutes => new Date(t + 60000 * minutes).toISOString();
const appel = (id, minutes) => ({
  StopPointRef: {value: 'STIF:StopPoint:Q:' + id + ':'}, ExpectedDepartureTime: iso(minutes),
  AimedDepartureTime: iso(minutes - 2), DeparturePlatformName: {value: 'B'}
});
const station = {nom: 'Centre', quais: ['SP:42', 'Q:123']};
const stations = [{nom: 'Mairie', quais: ['Q:111']}, station];
const course = {
  LineRef: {value: 'STIF:Line::C12345:'}, DatedVehicleJourneyRef: {value: 'train'},
  DestinationName: [{value: 'Terminus'}], RecordedAtTime: iso(0),
  EstimatedCalls: {EstimatedCall: [{...appel(111, 1), VehicleAtStop: true}, appel(123, 6)]}
};
const siri = d => ({Siri: {ServiceDelivery: {ResponseTimestamp: iso(0), ...d}}});
const ligne = (...courses) => siri({EstimatedTimetableDelivery: [{EstimatedJourneyVersionFrame: [{EstimatedVehicleJourney: courses}]}]});
const extraire = (data, date = t) => passagesSiri(data, 'C12345', station, stations, date);

test('tri, suppression, horaires Paris, filtrage de la ligne et des appels passés', () => {
  const data = ligne(course, {...course, LineRef: {value: 'STIF:Line::C00002:'}},
    {...course, DatedVehicleJourneyRef: 'annule', Cancellation: true, EstimatedCalls: {EstimatedCall: [appel(123, 4)]}},
    {...course, DatedVehicleJourneyRef: 'passe', EstimatedCalls: {EstimatedCall: [appel(123, -1)]}});
  const r = extraire(data);
  assert.equal(r.length, 2);
  assert.equal(r[0].annule, true);
  assert.equal(r[0].position, null);
  assert.equal(r[1].heure, t + 360000);
  assert.equal(r[1].retard, 2);
  assert.equal(r[1].quai, 'B');
  assert.equal(r[1].position.texte, 'À quai · Mairie');
  assert.deepEqual(r[1].trajet.map(a => a.nom), ['Mairie', 'Centre']);
  const perime = extraire(data, t + 125000);
  assert.equal(perime[1].position, null);
  assert.equal(perime[1].direct, false);
});

test('StopMonitoring : coordonnées fraîches seulement, aucune position inventée', () => {
  const donnees = v => siri({StopMonitoringDelivery: [{MonitoredStopVisit: [
    {RecordedAtTime: iso(0), MonitoredVehicleJourney: {...course, MonitoredCall: appel(123, 3), ...v}}
  ]}]});
  const gps = {VehicleLocation: {Latitude: 48.8, Longitude: 2.2}};
  assert.equal(extraire(donnees(gps))[0].position.lat, 48.8);
  assert.equal(extraire(donnees({}))[0].position, null);
  assert.equal(extraire(donnees({...gps, Monitored: false}))[0].position, null);
});

function banc(prim) {
  const appels = [];
  let maintenant = t;
  const traiter = createPassages({
    now: () => maintenant, baseCheck: {ok: true, origin: 'https://prim.iledefrance-mobilites.fr'},
    timeoutMs: 2000, lireCle: () => ({ok: true, cle: 'test-secret', mtimeMs: 1}), parseRetryAfterMs: () => 60000,
    fetchFn: async (url, opts) => {
      const u = new URL(url);
      appels.push({u, opts});
      if (u.pathname.includes('arrets-lignes')) return Response.json([{stop_name: 'Centre', stop_id: 'IDFM:monomodalStopPlace:42'}]);
      if (u.pathname.includes('relations')) return Response.json([{zdaid: '42', arrid: '123'}]);
      return prim(u);
    }
  });
  const lire = (id = 'C12345', direction = '') => traiter('/api/trafic/passages', new URLSearchParams({ligne: id, quai: 'SP:42', direction}));
  return {lire, appels, avancer: ms => { maintenant += ms; }};
}

test('quais associés, clé réservée à PRIM, cache et validation des paramètres', async () => {
  const b = banc(() => Response.json(ligne(course)));
  assert.equal((await b.lire("C12345' OR 1=1")).status, 400);
  assert.equal(b.appels.length, 0);
  const [a, c] = await Promise.all([b.lire(), b.lire()]);
  assert.deepEqual(a, c);
  assert.equal(a.body.passages[0].destination, 'Terminus');
  assert.equal(b.appels.length, 3);
  assert.ok(b.appels.every(({opts, u}) => opts.redirect === 'manual' &&
    (u.host === 'prim.iledefrance-mobilites.fr' ? opts.headers.apiKey === 'test-secret' : !opts.headers.apiKey)));
  assert.ok(!JSON.stringify(a).includes('test-secret'));
  b.avancer(31000);
  await b.lire();
  assert.equal(b.appels.length, 4);
});

test('repli par quai et pause sur quota PRIM', async () => {
  const b = banc(u => u.pathname.endsWith('requete-ligne') ? Response.json(ligne()) : new Response('', {status: 429}));
  assert.equal((await b.lire()).status, 429);
  assert.equal(b.appels.at(-1).u.searchParams.get('MonitoringRef'), 'STIF:StopArea:SP:42:');
  await b.lire();
  assert.equal(b.appels.length, 4);
});

test('position estimée entre arrêts et dernier passage confirmé sans GPS', () => {
  const estimation = {...course, EstimatedCalls: {EstimatedCall: [appel(111, -1), appel(123, 6)]}};
  assert.equal(extraire(ligne(estimation))[0].position.texte, 'Trajet estimé · Mairie → Centre');
  const confirme = {...course, EstimatedCalls: {EstimatedCall: [appel(123, 6)]},
    RecordedCalls: {RecordedCall: [{...appel(111, -2), ActualDepartureTime: iso(-1)}]}};
  assert.equal(extraire(ligne(confirme))[0].position.depart, t - 60000);
  assert.equal(extraire(ligne(confirme))[0].position.vers, 'Centre');
});

test('référentiel de lignes filtré par mode et sans clé', async () => {
  const traiter = createPassages({
    now: () => t, timeoutMs: 2000, fetchFn: async (url, opts) => {
      assert.equal(opts.headers.apiKey, undefined);
      assert.equal(new URL(url).hostname, 'data.iledefrance-mobilites.fr');
      return Response.json(['rail', 'bus', 'tram', 'rail', 'metro', 'inconnu'].map((transportmode, i) => ({
        id_line: 'C0000' + i, shortname_line: String(i), networkname: i === 0 ? 'RER' : '', transportmode
      })));
    }
  });
  const {body} = await traiter('/api/trafic/lignes', new URLSearchParams());
  assert.deepEqual(body.lignes.map(s => s.mode), ['RER', 'Bus', 'Tram', 'Train', 'Métro']);
});

test('requête par ligne, terminus filtré avant les douze passages et cache partagé', async () => {
  const courses = Array.from({length: 14}, (_, i) => ({
    ...course, DatedVehicleJourneyRef: 'train' + i,
    DestinationName: [{value: i === 13 ? 'Marne-la-Vallée – Chessy' : 'Boissy'}],
    EstimatedCalls: [{EstimatedCall: [{...appel(111, -1), StopPointName: [{value: 'Mairie'}]}, appel(123, i + 2)]}]
  }));
  const b = banc(() => Response.json(ligne(...courses)));
  const normal = (await b.lire()).body;
  assert.equal(normal.passages.length, 12);
  assert.deepEqual(normal.directions, ['Boissy', 'Marne-la-Vallée – Chessy']);
  const cible = (await b.lire('C12345', 'Marne la Vallée - Chessy')).body;
  assert.equal(cible.passages.length, 1);
  assert.equal(cible.passages[0].id, 'train13');
  assert.equal(cible.passages[0].position.vers, 'Centre');
  assert.equal(b.appels.length, 3);
  assert.equal(b.appels.at(-1).u.pathname, '/marketplace/requete-ligne');
  assert.equal(b.appels.at(-1).u.searchParams.get('LineRef'), 'STIF:Line::C12345:');
});

test('pas de position fictive en cas d’horaires simultanés ou de données périmées', () => {
  const v = {...course, EstimatedCalls: {EstimatedCall: [appel(111, 4), appel(123, 4)]}};
  assert.equal(extraire(ligne(v))[0].position, null);
  const occupe = {...course, EstimatedCalls: {EstimatedCall: [{...appel(111, 1), ExpectedArrivalTime: iso(-1)}, appel(123, 4)]}};
  assert.equal(extraire(ligne(occupe))[0].position.texte, 'Arrêt estimé · Mairie');
  assert.equal(extraire(ligne(occupe), t + 125000)[0].position, null);
});

test('repli SNCF par zone de gare et position à quai', async () => {
  const b = banc(u => u.pathname.endsWith('requete-ligne') ? new Response('', {status: 403}) :
    Response.json(siri({StopMonitoringDelivery: [{MonitoredStopVisit: [{
      MonitoredVehicleJourney: {...course, MonitoredCall: {...appel(123, 2), VehicleAtStop: true, StopPointRef: {value: 'STIF:StopArea:SP:42:'}}}
    }]}]})));
  const reponse = await b.lire();
  assert.equal(b.appels.at(-1).u.searchParams.get('MonitoringRef'), 'STIF:StopArea:SP:42:');
  assert.equal(reponse.body.ligneRefusee, true);
  assert.equal(reponse.body.passages[0].position.texte, 'À quai · Centre');
});
