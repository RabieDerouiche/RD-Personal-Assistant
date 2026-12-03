/* Banc du suivi La Poste (0.153.0) : node jarvis-os/server/tests/laposte.test.mjs — faux fetch, aucun réseau, données inventées.
   L'appel (adresse, en-tête de la clé), le numéro vérifié avant tout appel, la réponse lue et nettoyée, les refus, la limite par heure. */
const out = []; let fails = 0;
const ok = (nom, cond, info) => { out.push((cond ? 'OK    ' : 'ÉCHEC ') + nom + (info && !cond ? ' :: ' + info : '')); if (!cond) fails++; };
let M = null; try { M = await import('../laposte.mjs'); } catch (e) { ok('le module laposte.mjs se charge', false, String(e && e.message)); }
if (M) try {
  const {createLaPoste} = M; let T = Date.parse('2026-12-03T10:00:00Z');
  const appels = []; let rep = null;
  const f = async (u, o) => { appels.push({u, h: o.headers, m: o.method || 'GET', redirect: o.redirect}); const r = typeof rep === 'function' ? rep(u) : rep; return new Response(JSON.stringify(r.body), {status: r.status}); };
  const LP = createLaPoste({cle: 'k'.repeat(64), fetch: f, now: () => T, parHeure: 4});
  rep = {status: 200, body: {lang: 'fr_FR', scope: 'open', returnCode: 200, shipment: {idShip: '8A00000000001', product: 'colissimo', isFinal: false,
    event: [{code: 'MD2', label: 'Votre colis est en cours de livraison.‮', date: '2026-12-03T08:10:00+01:00', order: 3},
      {code: 'DR1', label: 'Votre colis est prêt chez l’expéditeur.', date: '2026-12-01T18:00:00+01:00', order: 1},
      {code: 'PC1', label: 'Votre colis est pris en charge par La Poste. '.repeat(20), date: '2026-12-02T09:00:00+01:00', order: 2},
      {code: '<b>', label: 'x', date: 'pas une date'}]}}};
  const r1 = await LP.suivre('8A00000000001');
  ok('0.153 La Poste : l’appel va à api.laposte.fr/suivi/v2/idships/<numéro>?lang=fr_FR, la clé dans l’en-tête X-Okapi-Key, sans suivre de redirection',
    appels.length === 1 && appels[0].u === 'https://api.laposte.fr/suivi/v2/idships/8A00000000001?lang=fr_FR' && appels[0].h['X-Okapi-Key'] === 'k'.repeat(64) && appels[0].m === 'GET' && appels[0].redirect === 'error', JSON.stringify(appels[0]));
  ok('0.153 La Poste : les événements lus du plus ancien au plus récent ; libellé nettoyé (caractères de contrôle retirés) et coupé à 120 ; un code ou une date invalides écartés ; le produit et « fini » rendus',
    r1.ok && r1.evenements.map((e) => e.code).join() === 'DR1,PC1,MD2' && r1.evenements[2].libelle === 'Votre colis est en cours de livraison.' && r1.evenements[1].libelle.length <= 120 && r1.evenements[0].date === Date.parse('2026-12-01T18:00:00+01:00') && r1.produit === 'colissimo' && r1.final === false, JSON.stringify(r1));
  const n0 = appels.length, bad = await Promise.all(['8a00000000001', '../admin', '8A0000', '8A00000000001?x=1', 'A'.repeat(16), '', null].map((x) => LP.suivre(x)));
  ok('0.153 La Poste : un numéro qui n’est pas 11 à 15 lettres majuscules ou chiffres est refusé avant tout appel', appels.length === n0 && bad.every((x) => !x.ok && x.status === 400), JSON.stringify(bad.map((x) => x.status)));
  rep = {status: 404, body: {returnCode: 404, returnMessage: 'Numéro non trouvé'}}; const r404 = await LP.suivre('8A00000000002');
  rep = {status: 401, body: {code: 'UNAUTHORIZED', message: 'This action requires an authorization'}}; const r401 = await LP.suivre('8A00000000003');
  rep = {status: 429, body: {code: 'TOO_MANY_REQUESTS'}}; const r429 = await LP.suivre('8A00000000004');
  ok('0.153 La Poste : numéro inconnu (404), clé refusée (401), trop d’appels (429) : un refus clair, jamais une exception', !r404.ok && r404.status === 404 && /inconnu/i.test(r404.raison) && !r401.ok && /clé/i.test(r401.raison) && !r429.ok && r429.status === 429, JSON.stringify([r404, r401, r429]));
  rep = {status: 200, body: {returnCode: 200, shipment: {idShip: '8A00000000001', event: []}}}; const r5 = await LP.suivre('8A00000000005');
  ok('0.153 La Poste : au-delà de la limite par heure (4 au banc), plus d’appel', !r5.ok && r5.status === 429 && appels.length === n0 + 3, JSON.stringify([r5, appels.length - n0]));
  T += 3600001; const r6 = await LP.suivre('8A00000000005');
  ok('0.153 La Poste : une heure après, les appels reprennent', r6.ok && r6.evenements.length === 0, JSON.stringify(r6));
  const sans = createLaPoste({cle: '', fetch: async () => { throw new Error('appel'); }});
  ok('0.153 La Poste : sans clé, rien n’est appelé (« pas configuré »)', !sans.pret() && LP.pret() && (await sans.suivre('8A00000000001')).status === 503);
  const panne = createLaPoste({cle: 'k'.repeat(64), fetch: async () => { throw new Error('ECONNRESET'); }});
  ok('0.153 La Poste : une panne du réseau : un refus, pas une exception', (await panne.suivre('8A00000000001')).status === 502);
} catch (e) { ok('exception', false, (e && e.stack) || String(e)); }
fs_end();
function fs_end() { process.stdout.write(out.join('\n') + '\n' + (fails ? fails + ' échec(s)' : 'Tout passe (' + out.length + ' vérifications).') + '\n'); process.exit(fails ? 1 : 0); }
