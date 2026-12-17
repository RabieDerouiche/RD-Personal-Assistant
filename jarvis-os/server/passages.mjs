// Référentiels publics IDFM (sans clé), prévisions SIRI de PRIM (clé côté serveur).
const ODS = 'https://data.iledefrance-mobilites.fr/api/explore/v2.1/catalog/datasets/';
const modes = {bus: 'Bus', tram: 'Tram', rail: 'Train', metro: 'Métro'};
const liste = x => Array.isArray(x) ? x : x ? [x] : [];
function valeur(x) {
  const champ = Array.isArray(x) ? x[0] : x;
  return String(champ?.value ?? (typeof champ === 'string' ? champ : '')).trim();
}
const ref = x => valeur(x).split(':').filter(Boolean).pop();
const heure = x => Date.parse(x) || null;
const dateAppel = c => heure(c.ExpectedDepartureTime || c.ExpectedArrivalTime || c.AimedDepartureTime || c.AimedArrivalTime);
const recent = (t, now) => t && now - t < 120000 && t <= now + 10000;
const tri = new Intl.Collator('fr', {numeric: true});

function catalogue(rows) {
  return rows.filter(r => Object.hasOwn(modes, r.transportmode) && /^C\d+$/.test(r.id_line) && r.shortname_line)
    .map(r => ({
      id: r.id_line, code: r.shortname_line, mode: r.networkname === 'RER' ? 'RER' : modes[r.transportmode],
      detail: r.shortname_groupoflines || r.networkname || '', couleur: r.colourweb_hexa
    })).sort((a, b) => tri.compare(a.code, b.code));
}

function arrets(rows) {
  const groupes = new Map();
  for (const r of rows) {
    const m = /^IDFM:(monomodalStopPlace:)?(\d+)$/.exec(r.stop_id);
    if (!m || !r.stop_name) continue;
    const cle = r.stop_name + '|' + r.nom_commune;
    if (!groupes.has(cle)) groupes.set(cle, {nom: r.stop_name, ville: r.nom_commune, quais: []});
    const station = groupes.get(cle);
    const q = (m[1] ? 'SP:' : 'Q:') + m[2];
    if (!station.quais.includes(q)) station.quais.push(q);
    if (+r.stop_lat > 47 && +r.stop_lat < 51 && +r.stop_lon > 0 && +r.stop_lon < 5) {
      (station.coords ??= {})[q] = {lat: +r.stop_lat, lon: +r.stop_lon};
    }
  }
  return [...groupes.values()].sort((a, b) => tri.compare(a.nom, b.nom));
}

function position(v, appels, nom, now, date, direct, coord) {
  if (!direct) return null;
  const surPlace = appels.find(c => c.VehicleAtStop === true ||
    (c.ArrivalStatus === 'arrived' && c.DepartureStatus !== 'departed' && dateAppel(c) >= now));
  if (surPlace && nom(surPlace)) return {texte: 'À quai · ' + nom(surPlace), date, arret: nom(surPlace), ...coord(surPlace)};
  const gps = v.VehicleLocation;
  if (gps && +gps.Latitude > 47 && +gps.Latitude < 51 && +gps.Longitude > 0 && +gps.Longitude < 5) {
    return {texte: 'Position GPS', lat: +gps.Latitude, lon: +gps.Longitude, date, gps: true};
  }

  const dernier = liste(v.RecordedCalls?.RecordedCall).at(-1);
  const passage = dernier && heure(dernier.ActualDepartureTime || dernier.ActualArrivalTime);
  const historique = passage && passage <= now && nom(dernier);
  // Des compteurs techniques peuvent regrouper des arrêts simultanés (RATP).
  // Ne pas placer le véhicule sur un tronçon sans une suite d'horaires cohérente.
  const etapes = appels.filter(c => !['missed', 'cancelled'].includes(c.DepartureStatus) && nom(c))
    .map(c => ({nom: nom(c), arrivee: heure(c.ExpectedArrivalTime || c.ExpectedDepartureTime),
      depart: heure(c.ExpectedDepartureTime || c.ExpectedArrivalTime)}))
    .filter(a => a.arrivee && a.depart);
  const coherent = etapes.every((a, i) => a.depart >= a.arrivee && (!i || a.arrivee > etapes[i - 1].depart));
  if (coherent) {
    const i = etapes.findIndex(a => a.depart >= now);
    const prochain = etapes[i];
    if (prochain && prochain.arrivee <= now) return {texte: 'Arrêt estimé · ' + prochain.nom, arret: prochain.nom, date};
    const precedent = etapes[i - 1] || (historique && dernier.ActualDepartureTime && {nom: nom(dernier), depart: passage});
    if (precedent && prochain && precedent.nom !== prochain.nom && prochain.arrivee - precedent.depart <= 30 * 60000) {
      return {texte: 'Trajet estimé · ' + precedent.nom + ' → ' + prochain.nom, date,
        de: precedent.nom, vers: prochain.nom, depart: precedent.depart, arrivee: prochain.arrivee};
    }
    if (prochain && !historique && etapes.length > 1) {
      return {texte: 'Prochain arrêt estimé · ' + prochain.nom, date, prochain: prochain.nom};
    }
  }
  if (historique) return {texte: 'Dernier passage · ' + nom(dernier), date: passage, historique: true, arret: nom(dernier), ...coord(dernier)};
  return null;
}

const normaliser = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
function parDirection(passages, direction) {
  const destinations = new Map();
  for (const p of passages) {
    if (p.destination !== 'Destination inconnue') destinations.set(normaliser(p.destination), p.destination);
  }
  const cible = normaliser(direction);
  return {
    directions: [...destinations.values()].sort(tri.compare),
    passages: passages.filter(p => !cible || normaliser(p.destination) === cible).slice(0, 12)
  };
}

// Une course de ligne contient plusieurs appels. Un StopMonitoring n'en donne parfois qu’un.
export function passagesSiri(body, ligne, station, stations, now) {
  const service = body?.Siri?.ServiceDelivery;
  const noms = new Map(stations.flatMap(s => s.quais.map(q => [q, s.nom])));
  const point = x => valeur(x).split(':').filter(Boolean).slice(-2).join(':');
  const nom = c => valeur(c.StopPointName) || noms.get(point(c.StopPointRef)) || '';
  const coords = new Map(stations.flatMap(s => Object.entries(s.coords || {})));
  const coord = c => coords.get(point(c.StopPointRef));
  const cibles = new Set(station.quais);
  const resultats = new Map();
  function ajouter(v, appels, date) {
    if (!v || ref(v.LineRef) !== ligne) return;
    const direct = recent(date, now) && v.Monitored !== false;
    const parcours = [...liste(v.PreviousCalls?.PreviousCall), ...appels, ...liste(v.OnwardCalls?.OnwardCall)];
    for (const c of appels) {
      if (!cibles.has(point(c.StopPointRef)) || c.DepartureBoardingActivity === 'noBoarding' || ['departed', 'missed'].includes(c.DepartureStatus)) continue;
      const t = dateAppel(c);
      if (!t || t < now || (!c.ExpectedDepartureTime && !c.AimedDepartureTime && c === appels.at(-1) && appels.length > 1)) continue;
      const destination = valeur(v.DestinationName) || noms.get(point(v.DestinationRef)) || valeur(c.DestinationDisplay)
        || (parcours.length > 1 && nom(parcours.at(-1))) || valeur(v.DirectionName) || 'Destination inconnue';
      const mission = valeur(v.JourneyNote) || valeur(v.VehicleJourneyName);
      const course = valeur(v.DatedVehicleJourneyRef || v.FramedVehicleJourneyRef?.DatedVehicleJourneyRef);
      const id = course || [mission, destination, heure(c.AimedDepartureTime) || t].join('/');
      const annule = !!v.Cancellation || !!c.Cancellation || /cancel/i.test(c.DepartureStatus || c.ArrivalStatus || '');
      const prevu = heure(c.AimedDepartureTime || c.AimedArrivalTime);
      const live = !!(direct && (c.ExpectedDepartureTime || c.ExpectedArrivalTime || c.VehicleAtStop));
      const trajet = annule ? [] : parcours.map(a => ({nom: nom(a), heure: dateAppel(a)}))
        .filter(a => a.nom && a.heure >= now);
      resultats.set(id, {
        id, destination, mission, trajet, heure: t, quai: valeur(c.DeparturePlatformName || c.ArrivalPlatformName),
        direct: live, annule, retard: live && prevu ? Math.round((t - prevu) / 60000) : 0,
        position: annule ? null : position(v, parcours, nom, now, date, direct, coord)
      });
    }
  }
  for (const d of liste(service?.EstimatedTimetableDelivery)) {
    for (const f of liste(d.EstimatedJourneyVersionFrame)) {
      for (const v of liste(f.EstimatedVehicleJourney)) {
        ajouter(v, liste(v.EstimatedCalls).flatMap(g => liste(g.EstimatedCall || (g.StopPointRef && g))), heure(v.RecordedAtTime || f.RecordedAtTime || d.ResponseTimestamp || service.ResponseTimestamp));
      }
    }
  }
  for (const d of liste(service?.StopMonitoringDelivery)) {
    for (const visite of liste(d.MonitoredStopVisit)) {
      const v = visite.MonitoredVehicleJourney;
      if (!v?.MonitoredCall) continue;
      const appel = {...v.MonitoredCall, StopPointRef: v.MonitoredCall.StopPointRef || visite.MonitoringRef};
      ajouter(v, [appel], heure(visite.RecordedAtTime || d.ResponseTimestamp || service.ResponseTimestamp));
    }
  }
  return [...resultats.values()].sort((a, b) => a.heure - b.heure);
}

export function createPassages({fetchFn, now, timeoutMs, baseCheck, lireCle, parseRetryAfterMs}) {
  const cache = new Map();
  let reprise = 0;
  function memo(cle, duree, charger) {
    const entree = cache.get(cle);
    if (entree && entree.fin > now()) return entree.promesse;
    for (const [k, item] of cache) if (item.fin <= now()) cache.delete(k);
    if (cache.size >= 100) cache.delete(cache.keys().next().value);
    const promesse = charger().catch(e => {
      if (cache.get(cle)?.promesse === promesse) cache.delete(cle);
      throw e;
    });
    cache.set(cle, {fin: now() + duree, promesse});
    return promesse;
  }
  async function lire(url, cle) {
    const headers = {Accept: 'application/json'};
    if (cle) headers.apiKey = cle;
    const r = await fetchFn(url.href, {headers, redirect: 'manual', signal: AbortSignal.timeout(timeoutMs)});
    if (cle && r.status === 429) reprise = now() + parseRetryAfterMs(r.headers?.get('retry-after'), now());
    if (r.status !== 200) throw Object.assign(new Error(), {status: r.status});
    const body = await r.json();
    if (cle) {
      const service = body?.Siri?.ServiceDelivery;
      const livraisons = liste(service?.EstimatedTimetableDelivery || service?.StopMonitoringDelivery);
      if (!livraisons.length || livraisons.every(d => d.ErrorCondition || d.Status === false)) throw new Error();
    }
    return body;
  }
  function referentiel(ligne) {
    return memo(ligne || 'lignes', 86400000, async () => {
      const u = new URL((ligne ? 'arrets-lignes' : 'referentiel-des-lignes') + '/exports/json', ODS);
      u.searchParams.set('select', ligne ? 'stop_id,stop_name,nom_commune,stop_lat,stop_lon' : 'id_line,shortname_line,transportmode,networkname,colourweb_hexa,shortname_groupoflines');
      u.searchParams.set('where', ligne ? "id='IDFM:" + ligne + "'" : "status='active'");
      const rows = await lire(u);
      if (!ligne) return catalogue(rows);
      const stations = arrets(rows);
      // Le GTFS des trains utilise la zone de gare (SP), SIRI peut désigner le quai physique (Q).
      const gares = new Map();
      for (const s of stations) for (const q of s.quais) if (q.startsWith('SP:')) gares.set(q.slice(3), s);
      if (gares.size) {
        const relations = new URL('relations/exports/json', ODS);
        relations.searchParams.set('select', 'zdaid,arrid');
        relations.searchParams.set('where', "zdaid in ('" + [...gares.keys()].join("','") + "')");
        const correspondances = await lire(relations).catch(() => []);
        for (const {zdaid, arrid} of correspondances) {
          const s = gares.get(String(zdaid));
          if (s && /^\d+$/.test(arrid) && !s.quais.includes('Q:' + arrid)) s.quais.push('Q:' + arrid);
        }
      }
      return stations;
    });
  }
  async function tableau(ligne, quai, info, direction) {
    const stations = await referentiel(ligne);
    const station = stations.find(s => s.quais.includes(quai));
    if (!station) return {erreur: 'Arrêt introuvable. Choisis un autre arrêt.'};
    const prim = (point = '') => {
      const u = new URL('/marketplace/' + (point ? 'stop-monitoring' : 'requete-ligne'), baseCheck.origin);
      u.searchParams.set('LineRef', 'STIF:Line::' + ligne + ':');
      // La SNCF fournit les passages par zone de gare, les autres réseaux par quai.
      if (point) u.searchParams.set('MonitoringRef', (point.startsWith('SP:') ? 'STIF:StopArea:' : 'STIF:StopPoint:') + point + ':');
      return memo([info.mtimeMs, ligne, point].join('/'), 30000, async () => {
        if (now() < reprise) throw Object.assign(new Error(), {status: 429});
        const data = await lire(u, info.cle);
        return {data, at: now()};
      });
    };
    const extraire = r => passagesSiri(r.data, ligne, station, stations, now());
    // La requête à l’arrêt peut rester autorisée quand l’accès par ligne est refusé.
    let ligneRefusee = false;
    try {
      const r = await prim();
      const passages = extraire(r);
      if (passages.length) return {...parDirection(passages, direction), at: r.at};
    } catch (e) {
      if (e.status === 429) throw e;
      ligneRefusee = e.status === 401 || e.status === 403;
    }
    const zones = station.quais.filter(q => q.startsWith('SP:'));
    const points = zones.length ? zones : station.quais;
    const reponses = await Promise.allSettled(points.slice(0, 8).map(prim));
    const valides = reponses.filter(r => r.status === 'fulfilled').map(r => r.value);
    if (!valides.length) throw reponses[0].reason;
    const uniques = new Map(valides.flatMap(extraire).map(p => [p.id, p]));
    const passages = [...uniques.values()].sort((a, b) => a.heure - b.heure);
    return {...parDirection(passages, direction), ligneRefusee, at: Math.min(...valides.map(r => r.at)), partiel: valides.length !== points.length};
  }

  return async function traiter(p, params) {
    const ligne = params.get('ligne'), quai = params.get('quai');
    const erreur = (message, status = 503) => ({status, body: {erreur: message}});
    try {
      if (p === '/api/trafic/lignes') return {status: 200, body: {lignes: await referentiel()}};
      if (!/^C\d{5,7}$/.test(ligne)) return erreur('Ligne invalide.', 400);
      if (p === '/api/trafic/arrets') return {status: 200, body: {arrets: (await referentiel(ligne)).map(({nom, ville, quais}) => ({nom, ville, quais}))}};
      if (!/^(Q|SP):\d{1,10}$/.test(quai)) return erreur('Arrêt invalide.', 400);
      const info = lireCle();
      if (!info.ok || !baseCheck.ok) return erreur('Accès PRIM à configurer.');
      const body = await tableau(ligne, quai, info, params.get('direction') || '');
      return {status: 200, body};
    } catch (e) {
      if (e.status === 429) return erreur('Quota atteint. Réessaie plus tard.', 429);
      if ([401, 403].includes(e.status)) return erreur('Accès refusé. Vérifie les droits PRIM pour les passages.');
      return erreur('Données Île-de-France Mobilités indisponibles.');
    }
  };
}
