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
const lignesRer = new Set(['C01742', 'C01743', 'C01727', 'C01728', 'C01729']);
const tri = new Intl.Collator('fr', {numeric: true});

function catalogue(rows) {
  return rows.filter(r => Object.hasOwn(modes, r.transportmode) && /^C\d+$/.test(r.id_line) && r.shortname_line)
    .map(r => {
      const secours = r.type === 'REPLACEMENT_LINE_TYPE';
      const mode = r.networkname === 'RER' && r.transportmode === 'rail' ? 'RER' : modes[r.transportmode];
      const detail = secours ? [r.name_line, r.operatorname, r.id_line].filter(Boolean).join(' · ')
        : r.name_line && r.name_line !== r.shortname_line ? r.name_line : r.operatorname || r.networkname || '';
      return {id: r.id_line, code: r.shortname_line, mode, detail, couleur: r.colourweb_hexa};
    }).sort((a, b) => tri.compare(a.code, b.code));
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

// Ne relier que deux arrêts consécutifs de la même course. Les heures de passage
// servent à estimer une progression temporelle, jamais à inventer des coordonnées.
function etapesCourse(arrets, nom, coord, now) {
  const etapes = [];
  for (const c of arrets) {
    if (c.Cancellation || [c.DepartureStatus, c.ArrivalStatus].some(s => ['missed', 'cancelled'].includes(s))) continue;
    const entree = heure(c.ActualArrivalTime || c.ExpectedArrivalTime);
    const sortie = heure(c.ActualDepartureTime || c.ExpectedDepartureTime);
    const a = {
      nom: nom(c), ordre: Number(c.Order), arrivee: entree || sortie || heure(c.AimedArrivalTime || c.AimedDepartureTime),
      depart: sortie || entree || heure(c.AimedDepartureTime || c.AimedArrivalTime),
      prevision: !!(entree || sortie), departConfirme: !!c.ActualDepartureTime, mesure: heure(c.ActualDepartureTime || c.ActualArrivalTime),
      ...coord(c)
    };
    if (!a.mesure && c.DepartureStatus === 'departed') a.mesure = sortie;
    if (!a.mesure && c.ArrivalStatus === 'arrived') a.mesure = entree;
    if (a.mesure > now) a.mesure = null;
    const ancien = etapes.at(-1);
    if (ancien && ancien.nom && ancien.nom === a.nom && Math.abs(ancien.depart - a.arrivee) < 120000) {
      // Un arrêt peut se trouver à la fois dans les relevés et dans les prévisions.
      if (!ancien.departConfirme && a.depart) ancien.depart = a.depart;
      ancien.mesure ||= a.mesure;
      ancien.prevision ||= a.prevision;
    } else etapes.push(a);
  }
  return etapes;
}

function segments(etapes) {
  const resultat = [];
  for (let i = 1; i < etapes.length; ++i) {
    const a = etapes[i - 1], b = etapes[i];
    if (!a.nom || !b.nom || a.nom === b.nom || !a.depart || !b.arrivee ||
        b.arrivee <= a.depart || b.arrivee - a.depart > 30 * 60000 ||
        a.arrivee > a.depart || b.arrivee > b.depart) continue;
    if (Number.isInteger(a.ordre) && Number.isInteger(b.ordre) && b.ordre !== a.ordre + 1) continue;
    // Des compteurs RATP peuvent regrouper plusieurs arrêts à la même heure.
    if (etapes[i - 2]?.depart >= a.arrivee || (etapes[i + 1]?.arrivee && etapes[i + 1].arrivee <= b.depart)) continue;
    resultat.push({de: a.nom, vers: b.nom, depart: a.depart, arrivee: b.arrivee,
      estime: a.prevision && b.prevision, sortie: b.depart});
  }
  return resultat;
}

function position(v, appels, nom, now, date, direct, coord, etapes, troncons) {
  if (!direct) return null;
  const surPlace = appels.find(c => c.DepartureStatus !== 'departed' && (c.VehicleAtStop === true ||
    (c.ArrivalStatus === 'arrived' && dateAppel(c) >= now)));
  if (surPlace && nom(surPlace)) return {texte: 'À quai · ' + nom(surPlace), date, arret: nom(surPlace), confirme: true, fin: dateAppel(surPlace), ...coord(surPlace)};
  const segment = troncons.find(s => s.depart <= now && now < s.arrivee && s.estime);
  const gps = v.VehicleLocation;
  if (gps && +gps.Latitude > 47 && +gps.Latitude < 51 && +gps.Longitude > 0 && +gps.Longitude < 5) {
    return {texte: 'Position GPS', lat: +gps.Latitude, lon: +gps.Longitude, date, gps: true};
  }
  if (segment) return {...segment, texte: 'Trajet estimé · ' + segment.de + ' → ' + segment.vers, date};
  const actuel = etapes.find(a => a.nom && a.prevision && a.arrivee <= now && now < a.depart);
  if (actuel) return {texte: 'Arrêt estimé · ' + actuel.nom, arret: actuel.nom, date};
  const dernier = etapes.findLast(a => a.nom && a.mesure);
  if (dernier) return {texte: 'Dernier passage · ' + dernier.nom, date: dernier.mesure, historique: true,
    arret: dernier.nom, lat: dernier.lat, lon: dernier.lon};
  const prochain = etapes.find(a => a.nom && a.prevision && a.arrivee > now);
  if (prochain && troncons.length) return {texte: 'Prochain arrêt estimé · ' + prochain.nom, date, prochain: prochain.nom};
  return null;
}


const normaliser = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
function parDirection(passages, direction, selection) {
  const destinations = new Map();
  for (const p of passages) {
    if (p.destination !== 'Destination inconnue') destinations.set(normaliser(p.destination), p.destination);
  }
  // Un ancien favori peut encore contenir un terminus en plus des deux arrêts.
  const cible = selection?.arret ? '' : normaliser(direction);
  const compatibles = [], dessertes = new Map(), descente = selection?.arret;
  let incomplets = 0, interrompus = 0;
  for (const p of passages) {
    // Référence temporelle = départ à la station de montée, pas à l'origine de la course.
    const apres = p.trajet.filter(a => a.arrivee > p.heure);
    if (selection?.editeur && p.destination !== 'Destination inconnue' && !p.annule && !p.parti) for (const a of apres) {
      if (!a.quai) continue;
      if (!dessertes.has(a.quai)) dessertes.set(a.quai, new Set());
      dessertes.get(a.quai).add(p.destination);
    }
    const sens = normaliser(p.destination);
    if (cible && sens !== cible) continue;
    if (!descente) { compatibles.push(p); continue; }
    if (p.annule) {
      if (p.descenteAnnoncee || normaliser(descente.nom) === sens) compatibles.push(p);
      continue;
    }
    const fin = apres.find(a => a.quai === descente.quais[0] ||
      (!a.quai && normaliser(a.nom) === normaliser(descente.nom)));
    if (!fin) {
      if (p.parti) continue;
      if (p.descenteSupprimee) { interrompus++; continue; }
      // Le suivi au quai seul peut indiquer le terminus sans les arrêts intermédiaires.
      if (normaliser(descente.nom) === sens) compatibles.push({...p, descente: {nom: descente.nom}});
      else if (!apres.length || normaliser(apres.at(-1).nom) !== sens) incomplets++;
      continue;
    }
    compatibles.push({...p, descente: {nom: descente.nom, heure: fin.arrivee},
      trajet: p.trajet.slice(0, p.trajet.indexOf(fin) + 1),
      troncons: p.troncons.filter(s => s.arrivee <= fin.arrivee)});
  }
  const enCours = compatibles.filter(p => p.parti).reverse();
  const choix = enCours.find(p => p.id === selection?.id);
  const aVenir = compatibles.filter(p => !p.parti).sort((a, b) => a.montee - b.montee);
  const premiers = aVenir.slice(0, 12);
  const prochain = aVenir.find(p => !p.annule);
  if (prochain && !premiers.includes(prochain)) premiers[11] = prochain;
  return {
    enCours: choix ? [choix, ...enCours.filter(p => p !== choix).slice(0, 11)] : enCours.slice(0, 12),
    directions: [...destinations.values()].sort(tri.compare),
    ...(selection?.editeur && {dessertes: Object.fromEntries([...dessertes].map(([q, noms]) => [q, [...noms]]))}),
    incomplets, interrompus,
    passages: premiers
  };
}

// Une course de ligne contient plusieurs appels. Un StopMonitoring n'en donne parfois qu’un.
export function passagesSiri(body, ligne, station, stations, now, selection) {
  const service = body?.Siri?.ServiceDelivery;
  const parQuai = new Map(stations.flatMap(s => s.quais.map(q => [q, s])));
  const point = x => valeur(x).split(':').filter(Boolean).slice(-2).join(':');
  const nom = c => parQuai.get(point(c.StopPointRef))?.nom || valeur(c.StopPointName) || '';
  const coords = new Map(stations.flatMap(s => Object.entries(s.coords || {})));
  const coord = c => {
    const q = point(c.StopPointRef), quai = parQuai.get(q)?.quais[0];
    return {quai, ...(coords.get(q) || coords.get(quai))};
  };
  const cibles = new Set(station.quais);
  const resultats = new Map();
  // 0.210.0 : la station est un terminus si des courses de la même réponse s'y arrêtent pour finir
  // (sans Saint-Germain-en-Laye codée en dur ; une course y prend alors son départ quand son premier appel connu est là).
  const courses = [...liste(service?.EstimatedTimetableDelivery).flatMap(d => liste(d.EstimatedJourneyVersionFrame).flatMap(f => liste(f.EstimatedVehicleJourney))),
    ...liste(service?.StopMonitoringDelivery).flatMap(d => liste(d.MonitoredStopVisit).map(x => x.MonitoredVehicleJourney).filter(Boolean))];
  const terminus = courses.some(v => ref(v.LineRef) === ligne &&
    (cibles.has(point(v.DestinationRef)) || normaliser(valeur(v.DestinationName)) === normaliser(station.nom)));
  function ajouter(v, appels, date) {
    if (!v || ref(v.LineRef) !== ligne) return;
    const direct = !!recent(date, now) && v.Monitored !== false;
    const appelsDe = (groupe, champ) => liste(groupe).flatMap(g => liste(g[champ] || (g.StopPointRef && g)));
    const parcours = [...appelsDe(v.PreviousCalls, 'PreviousCall'), ...appels, ...appelsDe(v.OnwardCalls, 'OnwardCall')];
    const arrets = [...appelsDe(v.RecordedCalls, 'RecordedCall'), ...parcours];
    // Si SIRI donne un rang à chacun, c’est lui qui fixe l’ordre, pas le retard prévu.
    if (arrets.every(a => Number.isInteger(+a.Order))) {
      arrets.sort((a, b) => a.Order - b.Order);
      parcours.sort((a, b) => a.Order - b.Order);
    }
    const course = valeur(v.DatedVehicleJourneyRef || v.FramedVehicleJourneyRef?.DatedVehicleJourneyRef);
    const mission = valeur(v.JourneyNote) || valeur(v.VehicleJourneyName);
    const pointSuivi = c => cibles.has(point(c.StopPointRef));
    // Si la gare de départ a quitté la fenêtre SIRI, seule la référence de
    // course déjà choisie permet de continuer le suivi après le départ.
    const suivi = course && course === selection?.id && selection.heure <= now &&
      selection.heure > now - 4 * 3600000 && !arrets.some(pointSuivi);
    const c = arrets.find(a => pointSuivi(a) && a.ActualDepartureTime) || parcours.find(pointSuivi) || arrets.find(pointSuivi) || (suivi ? {} : null);
    if (!c || c.DepartureBoardingActivity === 'noBoarding' || c.DepartureStatus === 'missed') return;
    const t = suivi ? selection.heure : heure(c.ActualDepartureTime) || dateAppel(c) || heure(c.ActualArrivalTime);
    if (!t || (!suivi && !c.ExpectedDepartureTime && !c.AimedDepartureTime && !c.ActualDepartureTime && c === parcours.at(-1) && parcours.length > 1)) return;
    const parti = t < now || c.DepartureStatus === 'departed' || !!c.ActualDepartureTime;
    const destination = valeur(v.DestinationName) || parQuai.get(point(v.DestinationRef))?.nom || valeur(c.DestinationDisplay)
      || (parcours.length > 1 && nom(parcours.at(-1))) || valeur(v.DirectionName) || 'Destination inconnue';
    const id = course || [mission, destination, heure(c.AimedDepartureTime) || t].join('/');
    const annule = !!v.Cancellation || !!c.Cancellation || /cancel/i.test(c.DepartureStatus || c.ArrivalStatus || '');
    const prevu = heure(c.AimedDepartureTime || c.AimedArrivalTime);
    const etapes = annule ? [] : etapesCourse(arrets, nom, coord, now);
    const descenteAnnoncee = annule && selection?.arret && parcours.slice(parcours.indexOf(c) + 1)
      .some(a => selection.arret.quais.includes(point(a.StopPointRef)) && dateAppel(a) > t);
    const trajet = etapes.filter(a => a.nom && a.depart >= now).map(a =>
      ({nom: a.nom, quai: a.quai, heure: a.depart, arrivee: a.arrivee}));
    const montee = Math.min(t, heure(c.ActualArrivalTime || c.ExpectedArrivalTime || (!c.ExpectedDepartureTime && c.AimedArrivalTime)) || t);
    const descenteSupprimee = !!selection?.arret && parcours.some(a =>
      selection.arret.quais.includes(point(a.StopPointRef)) && (a.Cancellation ||
        [a.ArrivalStatus, a.DepartureStatus].some(s => s === 'missed' || s === 'cancelled')));
    if (parti && (annule || !trajet.length || trajet.at(-1).heure <= Math.max(t, now))) return;
    const troncons = segments(etapes).filter(s => s.sortie >= now - 120000);
    const live = !!(direct && (c.ExpectedDepartureTime || c.ExpectedArrivalTime || c.VehicleAtStop || (parti && etapes.some(a => a.prevision))));
    // 0.209.1 : PRIM ne date une prévision que de son dernier changement (relevés du 18/12/2026 : à sa gare, la plupart
    // des trains à venir avaient un relevé de plus d'une heure). Une heure attendue que la réponse fraîche porte encore
    // est donc la prévision du moment, quel que soit son âge. La position, elle, exige toujours un relevé frais.
    const prevue = !!((c.ExpectedDepartureTime || c.ExpectedArrivalTime) && v.Monitored !== false);
    const origine = point(v.OriginRef);
    const departIci = !parti && !annule && (origine ? cibles.has(origine) : +c.Order === 1 || (terminus && arrets[0] === c));
    resultats.set(id, {
      ...(course && {reference: true}), ...(departIci && {departIci}), ...(descenteAnnoncee && {descenteAnnoncee}),
      id, destination, mission, trajet, montee, descenteSupprimee, heure: t, quai: valeur(c.DeparturePlatformName || c.ArrivalPlatformName),
      direct: live || prevue, annule, retard: (live || prevue) && prevu ? Math.round((t - prevu) / 60000) : 0,
      parti, date, troncons, debutParcours: !annule && etapes[0]?.arrivee > now ? etapes[0].nom : null, position: annule ? null : position(v, arrets, nom, now, date, direct, coord, etapes, troncons)
    });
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
  async function lire(url, cle, delai = timeoutMs) {
    const headers = {Accept: 'application/json'};
    if (cle) headers.apiKey = cle;
    const r = await fetchFn(url.href, {headers, redirect: 'manual', signal: AbortSignal.timeout(delai)});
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
      u.searchParams.set('select', ligne ? 'stop_id,stop_name,nom_commune,stop_lat,stop_lon' : 'id_line,shortname_line,transportmode,networkname,colourweb_hexa,name_line,operatorname,type');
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
  async function tableau(ligne, quai, info, direction, selection) {
    const stations = await referentiel(ligne);
    const station = stations.find(s => s.quais.includes(quai));
    if (!station) return {erreur: 'Arrêt introuvable. Choisis un autre arrêt.'};
    if (selection.descente) {
      selection.arret = stations.find(s => s.quais.includes(selection.descente));
      if (!selection.arret || selection.arret === station) return {erreur: 'Choisis un arrêt de descente différent sur cette ligne.'};
    }
    const prim = (point = '', complement = false) => {
      const u = new URL('/marketplace/' + (point ? 'stop-monitoring' : 'requete-ligne'), baseCheck.origin);
      u.searchParams.set('LineRef', 'STIF:Line::' + ligne + ':');
      // La SNCF fournit les passages par zone de gare, les autres réseaux par quai.
      if (point) u.searchParams.set('MonitoringRef', (point.startsWith('SP:') ? 'STIF:StopArea:' : 'STIF:StopPoint:') + point + ':');
      return memo([info.mtimeMs, ligne, point].join('/'), 30000, async () => {
        if (now() < reprise) throw Object.assign(new Error(), {status: 429});
        const data = await lire(u, info.cle, complement ? Math.min(timeoutMs, 1800) : timeoutMs);
        return {data, at: now()};
      });
    };
    const extraire = r => passagesSiri(r.data, ligne, station, stations, now(), selection);
    // La requête à l’arrêt peut rester autorisée quand l’accès par ligne est refusé.
    let ligneRefusee = false;
    let enCours = [];
    try {
      const r = await prim();
      const passages = extraire(r);
      if (passages.some(p => !p.parti)) {
        const tableau = parDirection(passages, direction, selection);
        const cible = tableau.passages.find(p => p.id === selection.id && !p.annule) || tableau.passages.find(p => !p.annule);
        // Une seule lecture complémentaire par gare (cache partagé, 30 s). Une visite
        // au quai peut confirmer le train que la requête de ligne ne situe pas.
        const aSituer = p => p?.reference && !p.annule && !p.parti && p.montee <= now() + 15 * 60000 &&
          (!p.position || p.position.prochain || p.position.historique) &&
          !p.troncons.some(s => s.depart <= now() && now() < s.arrivee);
        if (!selection.editeur && !selection.directions && lignesRer.has(ligne) && aSituer(cible)) {
          const gare = station.quais.find(q => q.startsWith('SP:')) || quai;
          const complement = await prim(gare, true).catch(() => null);
          if (complement) {
            const visites = extraire(complement);
            for (const p of tableau.passages.filter(aSituer)) {
              const visite = visites.find(v => v.reference && v.id === p.id && !v.annule && !v.parti &&
                v.destination !== 'Destination inconnue' && normaliser(v.destination) === normaliser(p.destination) &&
                (!p.mission || !v.mission || v.mission === p.mission) && Math.abs(v.heure - p.heure) <= 60000);
              const pos = visite?.position;
              if (!pos || !(pos.gps || pos.confirme || pos.de || pos.historique)) continue;
              if (p.position?.historique && pos.historique && p.position.date >= pos.date) continue;
              p.position = pos;
              if (pos.de) p.troncons.unshift(...visite.troncons.filter(s => s.depart === pos.depart));
            }
          }
        }
        return {...tableau, at: r.at};
      }
      enCours = passages;
    } catch (e) {
      if (e.status === 429) throw e;
      ligneRefusee = e.status === 401 || e.status === 403;
    }
    const zones = station.quais.filter(q => q.startsWith('SP:'));
    const points = zones.length ? zones : station.quais;
    const reponses = await Promise.allSettled(points.slice(0, 8).map(q => prim(q)));
    const valides = reponses.filter(r => r.status === 'fulfilled').map(r => r.value);
    if (!valides.length && !enCours.length) throw reponses[0].reason;
    const uniques = new Map([...valides.flatMap(extraire), ...enCours].map(p => [p.id, p]));
    const passages = [...uniques.values()].sort((a, b) => a.heure - b.heure);
    return {...parDirection(passages, direction, selection), ligneRefusee, at: Math.min(now(), ...valides.map(r => r.at)), partiel: valides.length !== points.length};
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
      const selection = {id: params.get('course'), heure: Number(params.get('depart')),
        descente: params.get('descente'), directions: params.get('directions') === '1', editeur: params.get('dessertes') === '1'};
      const body = await tableau(ligne, quai, info, params.get('direction') || '', selection);
      return {status: 200, body};
    } catch (e) {
      if (e.status === 429) return erreur('Quota atteint. Réessaie plus tard.', 429);
      if ([401, 403].includes(e.status)) return erreur('Accès refusé. Vérifie les droits PRIM pour les passages.');
      return erreur('Données Île-de-France Mobilités indisponibles.');
    }
  };
}
