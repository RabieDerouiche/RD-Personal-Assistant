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
  // 0.208.1 : la position exige un relevé frais ; l'heure attendue, elle, reste du temps réel (voir le dernier test).
  assert.equal(perime[1].direct, true);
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

function banc(prim, autres = []) {
  const appels = [];
  let maintenant = t;
  const traiter = createPassages({
    now: () => maintenant, baseCheck: {ok: true, origin: 'https://prim.iledefrance-mobilites.fr'},
    timeoutMs: 2000, lireCle: () => ({ok: true, cle: 'test-secret', mtimeMs: 1}), parseRetryAfterMs: () => 60000,
    fetchFn: async (url, opts) => {
      const u = new URL(url);
      appels.push({u, opts});
      if (u.pathname.includes('arrets-lignes')) return Response.json([{stop_name: 'Centre', stop_id: 'IDFM:monomodalStopPlace:42'}, ...autres]);
      if (u.pathname.includes('relations')) return Response.json([{zdaid: '42', arrid: '123'}]);
      return prim(u);
    }
  });
  const lire = (id = 'C12345', direction = '', options = {}) => traiter('/api/trafic/passages', new URLSearchParams({ligne: id, quai: 'SP:42', direction, ...options}));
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

const suivant = (id, nom, minutes) => ({...appel(id, minutes), StopPointName: [{value: nom}]});
const enRoute = {...course, DatedVehicleJourneyRef: 'roule', EstimatedCalls: {EstimatedCall: [
  appel(123, -2), {...suivant(124, 'Parc', 2), ExpectedArrivalTime: iso(1)}, suivant(125, 'Terminus', 6)
]}};

test('courses déjà parties et suivantes distinctes, correspondance des heures à quai', async () => {
  const b = banc(() => Response.json(ligne(course, enRoute, {...enRoute, DatedVehicleJourneyRef: 'fini', Cancellation: true})));
  const {passages, enCours} = (await b.lire()).body;
  assert.deepEqual(passages.map(p => p.id), ['train']);
  assert.deepEqual(enCours.map(p => p.id), ['roule']);
  const [p] = enCours;
  assert.deepEqual(p.trajet.map(a => a.nom), ['Parc', 'Terminus']);
  assert.equal(p.trajet[0].arrivee, t + 60000);
  assert.equal(p.trajet[0].heure, t + 120000);
  assert.deepEqual(p.troncons.map(s => [s.de, s.vers]), [['Centre', 'Parc'], ['Parc', 'Terminus']]);
  assert.equal(p.troncons[0].sortie, p.troncons[1].depart);
  assert.equal(p.position.vers, 'Parc');
  assert.equal(extraire(ligne(enRoute), t + 70000)[0].position.arret, 'Parc');
  assert.deepEqual((await b.lire('C12345', 'Autre')).body.enCours, []);
});

test('après la disparition de la gare de départ, seule la course sélectionnée continue', async () => {
  const reste = {...enRoute, EstimatedCalls: {EstimatedCall: enRoute.EstimatedCalls.EstimatedCall.slice(1)}};
  const b = banc(() => Response.json(ligne(course, reste, {...reste, DatedVehicleJourneyRef: 'autre'})));
  assert.equal((await b.lire()).body.enCours.length, 0);
  const retrouver = depart => b.lire('C12345', 'Terminus', {course: 'roule', depart});
  const suivi = (await retrouver(t - 120000)).body.enCours;
  assert.deepEqual(suivi.map(p => p.id), ['roule']);
  assert.equal(suivi[0].debutParcours, 'Parc');
  assert.equal((await retrouver(t + 120000)).body.enCours.length, 0);
  assert.equal((await retrouver(t - 5 * 3600000)).body.enCours.length, 0);
});

test('les relevés de départ priment sur la prévision et les horaires théoriques restent identifiables', () => {
  const v = {...enRoute, RecordedCalls: {RecordedCall: [{...appel(123, -2), ActualDepartureTime: iso(-1)}]}};
  const [p] = extraire(ligne(v));
  assert.equal(p.heure, t - 60000);
  assert.equal(p.troncons[0].depart, p.heure);
  const horaires = [appel(111, 1), appel(123, 6)].map(({ExpectedDepartureTime, ...reste}) => reste);
  const [theorique] = extraire(ligne({...course, EstimatedCalls: {EstimatedCall: horaires}}));
  assert.equal(theorique.direct, false);
  assert.equal(theorique.position, null);
  assert.equal(theorique.troncons[0].estime, false);
});

test('aucune interpolation sur des heures ambiguës ou à travers une station inconnue', () => {
  for (const appels of [[appel(111, -2), appel(123, 35)], [appel(111, -2), appel(222, -1), appel(123, 3)],
    [appel(111, -1), appel(123, 2), suivant(125, 'Parc', 2)]]) {
    const [p] = extraire(ligne({...course, EstimatedCalls: {EstimatedCall: appels}}));
    assert.deepEqual(p.troncons, []);
    assert.equal(p.position, null);
  }
});

test('les départs du quai complètent les véhicules déjà en route de la requête par ligne', async () => {
  const b = banc(u => u.pathname.endsWith('requete-ligne') ? Response.json(ligne(enRoute)) :
    Response.json(siri({StopMonitoringDelivery: [{MonitoredStopVisit: [{
      MonitoredVehicleJourney: {...course, MonitoredCall: appel(123, 6)}
    }]}]})));
  const {body} = await b.lire();
  assert.equal(body.enCours[0].id, 'roule');
  assert.equal(body.passages[0].id, 'train');
});

test('le RER A est distinct des deux bus de remplacement du même réseau', async () => {
  const traiter = createPassages({
    now: () => t, timeoutMs: 2000, fetchFn: async () => Response.json(['C01742', 'C01849', 'C02442'].map((id_line, i) => ({
      id_line, shortname_line: 'A', transportmode: i ? 'bus' : 'rail', networkname: 'RER', operatorname: 'SNCF',
      type: i ? 'REPLACEMENT_LINE_TYPE' : null, name_line: i ? 'Remplacement RER A' : 'A'
    })))
  });
  const {body} = await traiter('/api/trafic/lignes', new URLSearchParams());
  assert.deepEqual(body.lignes.map(s => s.mode), ['RER', 'Bus', 'Bus']);
  assert.match(body.lignes[1].detail, /Remplacement RER A/);
  assert.notEqual(body.lignes[1].detail, body.lignes[2].detail);
});

const reseau = ['Saint-Cyr', 'Noisy-le-Roi', 'Saint-Nom-la-Bretèche', 'Camp des Loges', 'Saint-Germain-en-Laye']
  .map((stop_name, i) => ({stop_name, stop_id: 'IDFM:' + (201+i)}));
const tram = (id, ecart, modif = {}) => ({...course, DatedVehicleJourneyRef: id, DestinationName: 'Saint-Germain-en-Laye',
  EstimatedCalls: {EstimatedCall: [
    {...appel(201, -15), DepartureStatus: 'departed'}, {...appel(202, -1), DepartureStatus: 'departed'},
    appel(203, ecart-2), {...appel(123, ecart), ExpectedArrivalTime: iso(ecart-0.5)},
    {...appel(204, ecart+8), ExpectedArrivalTime: iso(ecart+7.5), ...modif}, appel(205, ecart+11)
  ]}});
const desserte = {descente: 'Q:204'};

test('le tram parti de Saint-Cyr reste le prochain à la montée et la fiche s’arrête à la descente', async () => {
  const b = banc(() => Response.json(ligne(tram('prochain',4), tram('suivant',9))), reseau);
  const lecture = await b.lire(undefined, '', {dessertes: '1'});
  assert.deepEqual(lecture.body.dessertes['Q:204'], ['Saint-Germain-en-Laye']);
  assert.equal(lecture.body.dessertes['Q:203'], undefined);
  const {body} = await b.lire(undefined, '', desserte);
  const p = body.passages[0];
  assert.equal(p.id, 'prochain');
  assert.equal(p.parti, false);
  assert.equal(p.montee, t + 210000);
  assert.equal(p.position.de, 'Noisy-le-Roi');
  assert.equal(p.position.vers, 'Saint-Nom-la-Bretèche');
  assert.equal(p.destination, 'Saint-Germain-en-Laye');
  assert.equal(p.trajet.at(-1).nom, 'Camp des Loges');
  assert.equal(p.descente.heure, t + 690000);
  assert.equal(p.troncons.at(-1).vers, 'Camp des Loges');
  assert.equal(b.appels.length, 3);
  b.avancer(250000);
  const suite = (await b.lire(undefined, '', desserte)).body;
  assert.equal(suite.passages[0].id, 'suivant');
  assert.equal(suite.enCours[0].id, 'prochain');
});

test('descente supprimée, sens inverse et desserte incomplète ne remplacent jamais le prochain direct', async () => {
  const inverse = tram('inverse', 5);
  inverse.EstimatedCalls.EstimatedCall = [appel(204,-2), appel(123,5), appel(203,9), appel(201,16)];
  inverse.DestinationName = 'Saint-Cyr';
  const manque = {...course, EstimatedCalls: {EstimatedCall: [appel(123,2)]}};
  const b = banc(() => Response.json(ligne(inverse, manque, tram('saute', 3, {ArrivalStatus:'cancelled'}),
    tram('direct',9))), reseau);
  const {body} = await b.lire(undefined, '', desserte);
  assert.deepEqual(body.passages.map(p => p.id), ['direct']);
  assert.equal(body.interrompus, 1);
  assert.equal(body.incomplets, 1);
  assert.ok((await b.lire(undefined, '', {descente: 'Q:123'})).body.erreur);
  assert.ok((await b.lire(undefined, '', {descente: 'Q:999'})).body.erreur);
});

test('la descente est filtrée avant la limite des douze, même pour plusieurs terminus', async () => {
  const express = Array.from({length: 13}, (_,i) => {
    const p = tram('express'+i,3+i);
    p.EstimatedCalls.EstimatedCall.splice(4,1);
    return p;
  });
  const b = banc(() => Response.json(ligne(...express,tram('omnibus',19))), reseau);
  assert.deepEqual((await b.lire(undefined,'',desserte)).body.passages.map(p=>p.id), ['omnibus']);
});

test('une série de suppressions ne masque pas le premier tram encore annoncé', async () => {
  const supprimes = Array.from({length: 13}, (_, i) => ({...tram('supprime' + i, 3+i), Cancellation: true}));
  const b = banc(() => Response.json(ligne(...supprimes, tram('annonce', 18))), reseau);
  const {body} = await b.lire(undefined, '', desserte);
  assert.equal(body.passages.length, 12);
  assert.equal(body.passages.find(p => !p.annule).id, 'annonce');
});

test('un ancien terminus enregistré ne masque plus les autres trains qui desservent la descente', async () => {
  const b = banc(() => Response.json(ligne({...tram('direct', 4), DestinationName: 'Autre terminus'},
    {...tram('inverse', 5), Cancellation: true, EstimatedCalls: {EstimatedCall: [appel(204, 2), appel(123, 5)]}},
    tram('suivant', 8))), reseau);
  const {body} = await b.lire(undefined, 'Saint-Germain-en-Laye', desserte);
  assert.deepEqual(body.passages.map(p => p.id), ['direct', 'suivant']);
});

const rer = {...course, LineRef: 'STIF:Line::C01742:', EstimatedCalls: {EstimatedCall: [appel(123, 3)]}};
const quaiRer = (v, date = iso(0)) => siri({StopMonitoringDelivery: [{MonitoredStopVisit: [
  {RecordedAtTime: date, MonitoredVehicleJourney: {...rer, MonitoredCall: appel(123, 3), ...v}}
]}]});
const lectureRer = (visite, train = rer) => banc(u => u.pathname.endsWith('requete-ligne')
  ? Response.json(ligne(train)) : visite(), [{stop_name: 'Mairie', stop_id: 'IDFM:111'}]);

test('RER A, observation à quai ou GPS de la même course et cache commun aux filtres', async () => {
  for (const [donnee, marque] of [[{MonitoredCall: {...appel(123, 3), VehicleAtStop: true}}, 'confirme'],
    [{VehicleLocation: {Latitude: 48.84, Longitude: 2.3}}, 'gps']]) {
    const b = lectureRer(() => Response.json(quaiRer(donnee)));
    const [premier, second] = await Promise.all([b.lire('C01742'), b.lire('C01742', 'Terminus')]);
    assert.equal(premier.body.passages[0].position[marque], true);
    assert.deepEqual(premier.body.passages, second.body.passages);
    assert.equal(b.appels.length, 4);
    assert.equal(b.appels.at(-1).u.searchParams.get('MonitoringRef'), 'STIF:StopArea:SP:42:');
  }
});

test('RER A, le quai complète le trajet par un départ amont, sans changer l’horaire de montée', async () => {
  const b = lectureRer(() => Response.json(quaiRer({PreviousCalls: [{PreviousCall: [
    {...appel(111, -3), ActualDepartureTime: iso(-1)}]}]})));
  const [p] = (await b.lire('C01742')).body.passages;
  assert.equal(p.position.de, 'Mairie');
  assert.equal(p.position.vers, 'Centre');
  assert.equal(p.troncons[0].depart, t - 60000);
  assert.equal(p.heure, t + 180000);
});

test('RER A, aucun emprunt à une autre course, à un relevé ancien ou à un quai indisponible', async () => {
  const gps = {VehicleLocation: {Latitude: 48.84, Longitude: 2.3}};
  for (const visite of [quaiRer({...gps, DatedVehicleJourneyRef: 'autre'}), quaiRer({...gps, DestinationName: 'Opposée'}),
    quaiRer({...gps, MonitoredCall: appel(123, 8)}), quaiRer(gps, iso(-3)), null]) {
    const b = lectureRer(() => visite ? Response.json(visite) : new Response('', {status: 429}));
    const [p] = (await b.lire('C01742')).body.passages;
    assert.equal(p.position, null);
    assert.equal(p.heure, t + 180000);
  }
});

test('RER A, les rangs rétablissent le sens, sans interpoler à travers un rang manquant', async () => {
  for (const rang of [2, 3]) {
    const b = lectureRer(() => Response.json(quaiRer({})), {...rer, EstimatedCalls: {EstimatedCall: [
      {...appel(123, 3), Order: rang}, {...appel(111, -2), Order: 1, DepartureStatus: 'departed'}]}});
    const [p] = (await b.lire('C01742')).body.passages;
    if (rang === 2) {
      assert.equal(p.position.de, 'Mairie');
      assert.equal(p.position.vers, 'Centre');
      assert.equal(b.appels.length, 3);
    } else {
      assert.equal(p.troncons.length, 0);
      assert.equal(p.position.historique, true);
      assert.equal(p.position.date, t - 120000);
    }
  }
});

test('départ à l’origine du RER, aucune rame inventée en amont et pas de demande de quai lointaine', async () => {
  const b = lectureRer(() => Response.json(quaiRer({})), {...rer, OriginRef: 'STIF:StopArea:SP:42:',
    EstimatedCalls: {EstimatedCall: [appel(123, 24)]}});
  const [p] = (await b.lire('C01742')).body.passages;
  assert.equal(p.departIci, true);
  assert.equal(p.position, null);
  assert.equal(b.appels.length, 3);
});

test('0.208.1 : une heure attendue reste du temps réel tant que PRIM ne la change pas (relevé ancien), retard compris ; jamais de position ancienne', () => {
  // Relevé PRIM du 18/12/2026 : la plupart des prévisions de la gare ont plus de 10 minutes, car elles ne sont renvoyées qu'à leur changement.
  const ancien = {...course, RecordedAtTime: iso(-15)};
  const [p] = extraire(ligne(ancien));
  assert.equal(p.direct, true);
  assert.equal(p.retard, 2);
  assert.equal(p.position, null);
  // 0.209.1 : relevé du serveur après la 0.208.1 : les trains à venir de sa gare restaient sans temps réel,
  // leur prévision datant de plus d'une heure. Tant que la réponse fraîche de PRIM la porte, elle vaut.
  for (const minutes of [-75, -360]) {
    const [vieux] = extraire(ligne({...course, RecordedAtTime: iso(minutes)}));
    assert.equal(vieux.direct, true, 'relevé de ' + -minutes + ' min');
    assert.equal(vieux.retard, 2);
    assert.equal(vieux.position, null);
  }
  const sansAttendu = c => { const {ExpectedDepartureTime, ...reste} = c; return reste; };
  const [horaire] = extraire(ligne({...course, RecordedAtTime: iso(-75),
    EstimatedCalls: {EstimatedCall: course.EstimatedCalls.EstimatedCall.map(sansAttendu)}}));
  assert.equal(horaire.direct, false);
  assert.equal(horaire.retard, 0);
  const [nonSuivi] = extraire(ligne({...ancien, Monitored: false}));
  assert.equal(nonSuivi.direct, false);
});

test('0.210.0 : « départ ici » sans gare codée en dur, quand la station est un terminus de la ligne dans la même réponse', () => {
  const premierIci = {...course, DatedVehicleJourneyRef: {value: 'part'}, EstimatedCalls: {EstimatedCall: [appel(123, 6), appel(111, 12)]}};
  const arrive = {...course, DatedVehicleJourneyRef: {value: 'arrive'}, DestinationName: [{value: 'Centre'}],
    EstimatedCalls: {EstimatedCall: [appel(111, 2), appel(123, 30)]}};
  const terminus = extraire(ligne(premierIci, arrive)).find(p => p.id === 'part');
  assert.equal(terminus.departIci, true);
  const milieu = extraire(ligne(premierIci)).find(p => p.id === 'part');
  assert.equal(milieu.departIci, undefined);
  // Le RER A à Saint-Germain-en-Laye suit la même règle, sans exception.
  const sgl = {nom: 'Saint-Germain-en-Laye', quais: ['SP:43198', 'Q:123']};
  const rerA = c => ({...c, LineRef: {value: 'STIF:Line::C01742:'}});
  const lire = (...cs) => passagesSiri(ligne(...cs.map(rerA)), 'C01742', sgl, [{nom: 'Mairie', quais: ['Q:111']}, sgl], t);
  assert.equal(lire(premierIci, {...arrive, DestinationName: [{value: 'Saint-Germain-en-Laye'}]}).find(p => p.id === 'part').departIci, true);
  assert.equal(lire(premierIci).find(p => p.id === 'part').departIci, undefined);
});
