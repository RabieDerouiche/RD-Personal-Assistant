/* Banc des nouvelles versions des agents (0.164.0) : node jarvis-os/server/tests/versions.test.mjs — faux fetch, aucun réseau, données inventées.
   L'appel (hôte, en-têtes, sans redirection), la version du kit, les publications et, à défaut, les étiquettes, les notes nettoyées, une seule
   notification par version, rien pendant l'heure de la Veille, une erreur qui n'arrête pas les autres agents. */
const out = []; let fails = 0;
const ok = (nom, cond, info) => { out.push((cond ? 'OK    ' : 'ÉCHEC ') + nom + (info && !cond ? ' :: ' + info : '')); if (!cond) fails++; };
let M = null; try { M = await import('../versions.mjs'); } catch (e) { ok('le module versions.mjs se charge', false, String(e && e.message)); }
if (M) try {
  const {createVersions, notesDe, cmpVersion} = M; let T = Date.parse('2026-12-05T10:00:00Z');
  const KITS = {'openbot/install.sh': 'set -e\nOB_VERSION=0.85.0\nOB_SHA512=x\n', 'nod/versions.conf': '# Nod\nNOD_VERSION=0.10.6\nNOD_COMMIT=abc\n', 'hermes/install.sh': 'HERMES_VERSION=v0.23.3\n'};
  const REP = {
    '/repos/openbot-hub/openbot/releases?per_page=30': [
      {tag_name: 'v0.85.0', draft: false, prerelease: false, published_at: '2026-12-05T18:36:00Z', html_url: 'https://github.com/openbot-hub/openbot/releases/tag/v0.85.0', body: '- Retry card'},
      {tag_name: 'v0.86.0', draft: false, prerelease: false, published_at: '2026-12-06T09:00:00Z', html_url: 'https://github.com/openbot-hub/openbot/releases/tag/v0.86.0',
        body: "## What's Changed\n- **Voice**: faster [dictation](https://exemple.invalid/x) on iPhone <img src=x>\n* Skills can be shared‮ between agents\n![capture](https://img.invalid/a.png)\n- by @someone in #123\nFull Changelog: v0.85.0...v0.86.0\n1. Routines show their next run"},
      {tag_name: 'v0.87.0-beta.1', draft: false, prerelease: true, published_at: '2026-12-06T10:00:00Z', html_url: 'https://github.com/openbot-hub/openbot/releases/tag/v0.87.0-beta.1', body: 'beta'},
      {tag_name: 'v0.88.0', draft: true, prerelease: false, body: 'brouillon'}],
    '/repos/n8n-io/nod/releases?per_page=30': [{tag_name: 'n8n@1.120.0', draft: false, prerelease: false, body: 'autre paquet'}],
    '/repos/n8n-io/nod/tags?per_page=50': [{name: 'nod-v0.10.6'}, {name: 'nod-v0.10.10'}, {name: 'n8n@1.120.0'}],
    '/repos/NousResearch/hermes-agent/releases?per_page=30': [{tag_name: 'v0.23.3', draft: false, prerelease: false, published_at: '2026-11-20T10:00:00Z', html_url: 'https://evil.invalid/x', body: '- Fix'}]};
  const appels = []; let panne = null;
  const f = async (u, o) => { appels.push({u, o}); const p = u.replace('https://api.github.com', '');
    if (panne && p.includes(panne)) return new Response('{"message":"API rate limit exceeded"}', {status: 403});
    return new Response(JSON.stringify(REP[p] || []), {status: 200}); };
  const notifs = [], ecrits = []; let pauseV = false, etatSauve = null;
  const mk = () => createVersions({fetch: f, now: () => T, lireKit: (k) => KITS[k] || null, lire: () => etatSauve, ecrire: (s) => { etatSauve = JSON.parse(JSON.stringify(s)); ecrits.push(1); },
    notifier: async (m) => { notifs.push(m); }, pause: () => pauseV});
  let V = mk();
  const e1 = await V.verifier(), ob = e1.agents.find((a) => a.id === 'openbot'), nod = e1.agents.find((a) => a.id === 'nod'), he = e1.agents.find((a) => a.id === 'hermes');
  ok('0.164 versions : l’appel va à api.github.com, en GET, sans suivre de redirection, en-têtes GitHub et « jarvis-os » (rien de personnel)',
    appels.length >= 3 && appels.every((a) => a.u.startsWith('https://api.github.com/repos/') && a.o.method === 'GET' && a.o.redirect === 'manual' && a.o.headers['User-Agent'] === 'jarvis-os' && /github/.test(a.o.headers.Accept) && !a.o.headers.Authorization), JSON.stringify(appels.map((a) => a.u)));
  ok('0.164 versions : OpenBot : la version du kit (0.85.0), la dernière publiée (0.86.0 ; ni la bêta ni le brouillon), sa date et son lien',
    ob.installee === '0.85.0' && ob.derniere === '0.86.0' && ob.le === '2026-12-06T09:00:00Z' && ob.url === 'https://github.com/openbot-hub/openbot/releases/tag/v0.86.0' && !ob.aJour && ob.nouvelles.map((x) => x.version).join() === '0.86.0', JSON.stringify(ob));
  ok('0.164 versions : les nouveautés nettoyées : ni lien, ni image, ni balise, ni caractère de contrôle, ni titre, ni « Full Changelog », ni « by @ » ; puces retirées',
    JSON.stringify(ob.notes) === JSON.stringify(['Voice: faster dictation on iPhone', 'Skills can be shared between agents', 'Routines show their next run']), JSON.stringify(ob.notes));
  ok('0.164 versions : Nod n’a pas de publication à lui : ses étiquettes « nod-v… » (0.10.10 > 0.10.6, ordre des nombres et non du texte), celles d’un autre paquet ignorées',
    nod.installee === '0.10.6' && nod.derniere === '0.10.10' && nod.notes.length === 0 && nod.url === 'https://github.com/n8n-io/nod/releases/tag/nod-v0.10.10' && cmpVersion('0.10.10', '0.9.99') > 0, JSON.stringify(nod));
  ok('0.164 versions : Hermes à jour (v0.23.3 = kit) ; un lien hors de son dépôt GitHub est remplacé par la page de ses publications',
    he.installee === '0.23.3' && he.derniere === '0.23.3' && he.aJour && he.nouvelles.length === 0 && he.url === 'https://github.com/NousResearch/hermes-agent/releases', JSON.stringify(he));
  ok('0.164 versions : une notification par agent en retard (OpenBot, Nod), aucune pour Hermes ; titre, 3 nouveautés au plus, la version installée, et Claude Code qui relit avant d’installer',
    notifs.length === 2 && notifs[0].title === 'OpenBot 0.86.0 est sortie' && /^• Voice: faster dictation on iPhone\n• Skills/.test(notifs[0].body) && /Installée : 0\.85\.0\. Claude Code la relit avant de l’installer\./.test(notifs[0].body)
      && notifs[0].url === '/#voir-versions' && notifs[0].tag === 'version-openbot' && notifs[1].title === 'Nod 0.10.10 est sortie' && /Notes de version non publiées/.test(notifs[1].body), JSON.stringify(notifs));
  const n1 = notifs.length; T += 3600e3; const t1 = await V.tick(); T += 6 * 3600e3; await V.tick();
  ok('0.164 versions : pas de nouveau tour avant 6 heures ; ensuite, la même version ne renotifie pas', t1 === null && notifs.length === n1 && ecrits.length === 2, JSON.stringify([t1, notifs.length, ecrits.length]));
  V = mk(); T += 6 * 3600e3; await V.tick();
  ok('0.164 versions : l’état survit à un redémarrage (déjà signalée : pas de seconde notification)', notifs.length === n1, JSON.stringify(notifs.slice(n1)));
  REP['/repos/openbot-hub/openbot/releases?per_page=30'].push({tag_name: 'v0.87.0', draft: false, prerelease: false, published_at: '2026-12-07T09:00:00Z', html_url: 'https://github.com/openbot-hub/openbot/releases/tag/v0.87.0', body: '- Calendar sync'});
  pauseV = true; T += 6 * 3600e3; const tP = await V.tick(); pauseV = false;
  panne = 'n8n-io'; const e3 = await V.tick(); panne = null;
  ok('0.164 versions : rien pendant l’heure de la Veille ; ensuite une nouvelle version (0.87.0, 2 versions de retard) notifie ; la panne de Nod (403) est dite sans arrêter les autres',
    tP === null && notifs.length === n1 + 1 && notifs[n1].title === 'OpenBot 0.87.0 est sortie (2 versions)' && /Calendar sync/.test(notifs[n1].body)
      && e3.agents.find((a) => a.id === 'openbot').nouvelles.map((x) => x.version).join() === '0.87.0,0.86.0' && /403.*limite/.test(e3.agents.find((a) => a.id === 'nod').erreur) && e3.agents.find((a) => a.id === 'nod').derniere === '0.10.10', JSON.stringify([tP, notifs.slice(n1), e3.agents]));
  KITS['openbot/install.sh'] = 'OB_VERSION=0.87.0\n'; const e4 = V.etat().agents.find((a) => a.id === 'openbot');
  ok('0.164 versions : le kit passé à 0.87.0 (mise à jour faite) : OpenBot à jour, plus rien de nouveau', e4.installee === '0.87.0' && e4.aJour && e4.nouvelles.length === 0, JSON.stringify(e4));
  ok('0.164 versions : des notes vides ou hostiles ne cassent rien', JSON.stringify(notesDe(null)) === '[]' && notesDe('- a\n'.repeat(5) + '- ok ok\n'.repeat(40)).length === 1 && notesDe(Array.from({length: 30}, (_, i) => '- point numéro ' + i).join('\n')).length === 12);
  /* 0.165 (sa demande du 6/12/2026 : « lancer une demande à Claude Code pour faire la mise à jour » depuis l'app) */
  { KITS['openbot/install.sh'] = 'OB_VERSION=0.85.0\n'; const n0 = ecrits.length;
    ok('0.165 versions : demander existe', typeof V.demander === 'function');
    if (typeof V.demander === 'function') {
      const d1 = V.demander('openbot'), d2 = V.demander('hermes'), d3 = V.demander('pirate');
      const ob = V.etat().agents.find((a) => a.id === 'openbot');
      ok('0.165 versions : « Demander la mise à jour » : gardée pour OpenBot (la dernière sortie, l’heure), écrite ; refusée pour un agent à jour (409) ou inconnu (404)',
        d1.ok && ob.demande && ob.demande.version === '0.87.0' && ob.demande.at === T && ecrits.length === n0 + 1 && d2.ok === false && d2.status === 409 && d3.ok === false && d3.status === 404, JSON.stringify([d1, d2, d3, ob.demande]));
      ok('0.165 versions : la liste des demandes pour Claude Code (agent, version demandée, installée, dépôt)',
        JSON.stringify(V.demandes()) === JSON.stringify([{id: 'openbot', nom: 'OpenBot', depot: 'openbot-hub/openbot', installee: '0.85.0', demandee: '0.87.0', at: T}]), JSON.stringify(V.demandes()));
      const a1 = V.demander('openbot', {annuler: true});
      ok('0.165 versions : une demande s’annule', a1.ok && !V.etat().agents.find((a) => a.id === 'openbot').demande && V.demandes().length === 0, JSON.stringify(a1));
      V.demander('openbot'); KITS['openbot/install.sh'] = 'OB_VERSION=0.87.0\n';
      ok('0.165 versions : une fois la version installée (kit à 0.87.0), la demande disparaît d’elle-même', !V.etat().agents.find((a) => a.id === 'openbot').demande && V.demandes().length === 0, JSON.stringify(V.demandes()));
    } }
  /* 0.218.0 : Claude ouvre lui-même la demande (« en cours » ou « prête ») quand une version plus récente est connue ; jamais autrement */
  { let T3 = Date.UTC(2026, 11, 26, 9, 0), ecrit = null;
    const kits = {'openbot/install.sh': 'OB_VERSION=0.89.0\n', 'nod/versions.conf': 'NOD_VERSION=0.11.1\n', 'hermes/install.sh': 'HERMES_VERSION=v1.0.7\n'};
    const der = {'openbot-hub/openbot': 'v0.89.0', 'n8n-io/nod': 'nod-v0.11.4', 'NousResearch/hermes-agent': 'v1.1.1'};
    const V = createVersions({now: () => T3, lireKit: (k) => kits[k], ecrire: (o) => { ecrit = JSON.parse(JSON.stringify(o)); }, notifier: async () => {},
      fetch: async (u) => { const d = Object.keys(der).find((x) => u.includes('/repos/' + x + '/')); return {status: 200, text: async () => JSON.stringify([{tag_name: der[d], published_at: '2026-12-24T00:00:00Z', body: ''}])}; }});
    const tot = V.suite('nod', {etat: 'prete', texte: 'avant tout regard'});
    await V.verifier();
    const n = V.suite('nod', {etat: 'prete', texte: 'Relue.'}), o = V.suite('openbot', {etat: 'prete', texte: 'x'}), h = V.suite('hermes', {etat: 'reportee', texte: 'x'}), d = V.demandes();
    ok('0.218 versions : sans clic, « prête » ouvre la demande vers la dernière version connue, écrite sur le disque, marquée « claude »',
      n.ok && d.length === 1 && d[0].id === 'nod' && d[0].demandee === '0.11.4' && ecrit.demandes.nod.version === '0.11.4' && ecrit.demandes.nod.par === 'claude' && ecrit.demandes.nod.suite.etat === 'prete', JSON.stringify([n.ok, n.error, d]));
    ok('0.218 versions : rien ne s’ouvre pour un agent à jour, avant le premier regard, ni pour « reportée »', tot.status === 409 && o.status === 409 && h.status === 409, JSON.stringify([tot.status, o.status, h.status])); }
  /* 0.177.0 (7/12/2026 ; défaut constaté : deux mises à jour demandées dans Équipe, restées sans suite ni explication) :
     une étiquette datée (« v2026.9.24 ») n'est pas une version ; une demande a une SUITE visible ; sans suite, JARVIS le dit */
  { const KITS2 = {'hermes/install.sh': 'HERMES_VERSION=v0.23.3\n', 'nod/versions.conf': 'NOD_VERSION=0.10.6\n', 'openbot/install.sh': 'OB_VERSION=0.85.0\n'};
    const REP2 = {'/repos/NousResearch/hermes-agent/releases?per_page=30': [{tag_name: 'v2026.9.24', draft: false, prerelease: false, published_at: '2026-09-24T10:00:00Z', body: '- Ancienne'}, {tag_name: 'v0.23.6', draft: false, prerelease: false, published_at: '2026-12-04T10:00:00Z', body: '- Fix'}, {tag_name: 'v0.23.3', draft: false, prerelease: false, body: '- Avant'}],
      '/repos/n8n-io/nod/tags?per_page=50': [{name: 'nod-v0.10.6'}, {name: 'nod-v0.10.9'}], '/repos/openbot-hub/openbot/releases?per_page=30': [{tag_name: 'v0.85.0', draft: false, prerelease: false, body: '-'}]};
    let T2 = Date.parse('2026-12-06T21:30:00Z'), sauve2 = {vu: {hermes: '2026.9.24'}, agents: {hermes: {nom: 'Hermes', derniere: '2026.9.24'}}, verifieLe: T2 - 3600e3, demandes: {hermes: {version: '2026.9.24', at: T2 - 60e3}}}; const notifs2 = [];
    const V2 = createVersions({fetch: async (u) => new Response(JSON.stringify(REP2[u.replace('https://api.github.com', '')] || []), {status: 200}), now: () => T2, lireKit: (k) => KITS2[k] || null, lire: () => sauve2, ecrire: (x) => { sauve2 = JSON.parse(JSON.stringify(x)); }, notifier: async (m) => { notifs2.push(m); }});
    await V2.tick(); const he = V2.etat().agents.find((a) => a.id === 'hermes');
    ok('0.177 versions : une étiquette datée (v2026.9.24) n’est pas une version : la dernière d’Hermes est 0.23.6 ; l’état gardé avec l’étiquette datée est relu sans attendre 6 heures', he.derniere === '0.23.6' && he.nouvelles.map((x) => x.version).join() === '0.23.6', JSON.stringify([he.derniere, he.nouvelles]));
    ok('0.177 versions : une demande faite sur l’étiquette datée vise la vraie dernière version (0.23.6)', !!he.demande && he.demande.version === '0.23.6' && V2.demandes()[0].demandee === '0.23.6', JSON.stringify([he.demande, V2.demandes()]));
    ok('0.177 versions : suite existe', typeof V2.suite === 'function');
    if (typeof V2.suite === 'function') {
      V2.demander('nod'); const n0 = notifs2.length;
      T2 += 17 * 3600e3; await V2.tick(); const avant = notifs2.length - n0; T2 += 2 * 3600e3; await V2.tick(); await V2.tick(); const al = notifs2.slice(n0).filter((m) => /^version-demande-/.test(m.tag));
      ok('0.177 versions : une demande que personne n’a prise au bout de 18 heures : JARVIS le lui dit, une fois par demande, sans promettre', avant === 0 && al.length === 2 && al.every((m) => /personne ne l’a prise/.test(m.title) && /Claude Code/.test(m.body)) && al.map((m) => m.tag).sort().join() === 'version-demande-hermes,version-demande-nod', JSON.stringify([avant, al]));
      const s1 = V2.suite('nod', {etat: 'en_cours', texte: 'Relue, banc 24 sur 24 ; demande de fusion ouverte.'}), s2 = V2.suite('hermes', {etat: 'refusee', texte: 'La 2026.9.24 est une ancienne étiquette <b>datée</b>.'}), s3 = V2.suite('openbot', {etat: 'prete'}), s4 = V2.suite('nod', {etat: 'magique'}), s5 = V2.suite('pirate', {etat: 'prete'});
      const nd = V2.etat().agents.find((a) => a.id === 'nod').demande, hd = V2.etat().agents.find((a) => a.id === 'hermes').demande;
      ok('0.177 versions : la suite d’une demande (en cours, prête, pas installée et pourquoi) se lit dans l’état et dans la liste de Claude Code ; texte nettoyé ; refusée sans demande (409), pour un état inconnu (400) ou un agent inconnu (404)',
        s1.ok && s2.ok && nd.suite.etat === 'en_cours' && /24 sur 24/.test(nd.suite.texte) && nd.suite.at === T2 && hd.suite.etat === 'refusee' && !/[<>]/.test(hd.suite.texte) && s3.status === 409 && s4.status === 400 && s5.status === 404 && V2.demandes().find((x) => x.id === 'nod').suite.etat === 'en_cours', JSON.stringify([nd, hd, s3, s4, s5]));
      const n1 = notifs2.length; T2 += 25 * 3600e3; await V2.tick(); await V2.tick(); const bl = notifs2.slice(n1).filter((m) => /^version-demande-/.test(m.tag));
      ok('0.177 versions : une suite restée « en cours » plus de 24 heures est signalée une fois ; une demande refusée (expliquée) ne l’est pas', bl.length === 1 && bl[0].tag === 'version-demande-nod' && /toujours en cours/.test(bl[0].title), JSON.stringify(bl));
      V2.suite('nod', {etat: 'prete', texte: 'Attend ton oui dans la session du serveur.'}); const n2 = notifs2.length; T2 += 30 * 3600e3; await V2.tick();
      ok('0.177 versions : « prête » (elle attend son oui au serveur) ne déclenche plus d’alerte ; annuler la demande efface sa suite', notifs2.slice(n2).filter((m) => /^version-demande-/.test(m.tag)).length === 0 && V2.demander('nod', {annuler: true}).ok && !V2.etat().agents.find((a) => a.id === 'nod').demande);
    } }
  /* 27/12/2026 (défaut constaté : le dépôt d'OpenBot a changé d'organisation ; JARVIS, qui refuse les redirections, est resté sur la 0.89.0 en
     disant « à jour » alors que la 0.96.7 était sortie) : un regard en échec n'est jamais « à jour », et un dépôt déménagé se dit */
  { let sauve5 = null, dem = false, appels5 = 0;
    const V5 = createVersions({fetch: async (u) => { appels5++; if (dem && u.includes('openbot')) return new Response('{"message":"Moved Permanently"}', {status: 301, headers: {location: 'https://api.github.com/repositories/1/releases'}});
      return new Response(JSON.stringify(u.includes('openbot/releases') ? [{tag_name: 'v0.89.0', draft: false, prerelease: false, body: '-'}] : []), {status: 200}); }, now: () => T,
    lireKit: (k) => (k === 'openbot/install.sh' ? 'OB_VERSION=0.89.0\n' : null), lire: () => sauve5, ecrire: (x) => { sauve5 = JSON.parse(JSON.stringify(x)); }});
    const o1 = (await V5.verifier()).agents.find((a) => a.id === 'openbot'); dem = true; appels5 = 0; const o2 = (await V5.verifier()).agents.find((a) => a.id === 'openbot');
    ok('0.218.1 versions : à jour quand le regard a réussi ; dépôt déménagé (301) : la redirection n’est pas suivie, c’est dit, et l’agent n’est plus « à jour »',
      o1.aJour === true && o2.aJour === false && /déménagé/.test(o2.erreur) && o2.derniere === '0.89.0' && appels5 === 5, JSON.stringify([o1.aJour, o2, appels5])); }
  /* 31/12/2026 (défaut constaté : /opt/rd à jour mais rien d'installé ; JARVIS lisait la version du kit, disait « installée 0.97.0 » quand la
     0.89.0 tournait, et la demande tombait d'elle-même : agents-maj n'avait plus rien à installer) : la version qui tourne, relevée par root */
  { const K6 = {'openbot/install.sh': 'OB_VERSION=0.97.0\n', 'nod/versions.conf': 'NOD_VERSION=0.11.4\n', 'hermes/install.sh': 'HERMES_VERSION=v1.1.2\n'}; let reel = {at: 1, versions: {openbot: '0.89.0', nod: '0.11.4'}}, s6 = null;
    const V6 = createVersions({fetch: async (u) => new Response(JSON.stringify(u.includes('openbot/releases') ? [{tag_name: 'v0.98.0', draft: false, prerelease: false, body: '-'}, {tag_name: 'v0.97.0', draft: false, prerelease: false, body: '-'}] : u.includes('nod/tags') ? [{name: 'nod-v0.11.4'}] : []), {status: 200}), now: () => T,
      lireKit: (k) => K6[k] || null, lireInstallees: () => reel, lire: () => s6, ecrire: (x) => { s6 = JSON.parse(JSON.stringify(x)); }});
    const e = await V6.verifier(), de = (id) => e.agents.find((a) => a.id === id);
    ok('31/12 versions : la version installée est celle qui tourne (0.89.0), pas celle du kit (0.97.0) ; un agent absent du relevé : inconnue, jamais celle du kit',
      de('openbot').installee === '0.89.0' && !de('openbot').aJour && de('openbot').nouvelles.length === 2 && de('nod').installee === '0.11.4' && de('nod').aJour && de('hermes').installee === null, JSON.stringify(e.agents.map((a) => [a.id, a.installee, a.aJour])));
    const p1 = V6.suite('openbot', {etat: 'prete', texte: 'x'}), d1 = V6.demandes()[0];
    ok('31/12 versions : « prête » demande la version du kit (0.97.0), pas la dernière publiée que Claude n’a pas prise (0.98.0)', p1.ok && d1 && d1.demandee === '0.97.0' && d1.installee === '0.89.0', JSON.stringify([p1.ok, d1]));
    const p2 = V6.suite('openbot', {etat: 'prete', texte: 'x', version: '0.98.0'}), d2 = V6.demandes()[0], p3 = V6.suite('openbot', {etat: 'prete', texte: 'x', version: '0.99.0'}), p4 = V6.suite('openbot', {etat: 'prete', texte: 'x', version: '0.88.0'}), p5 = V6.suite('openbot', {etat: 'prete', texte: 'x', version: '1;rm'});
    ok('31/12 versions : la version fusionnée peut être donnée ; inconnue, plus vieille que celle qui tourne ou mal écrite : refusée (400)', p2.ok && d2.demandee === '0.98.0' && p3.status === 400 && p4.status === 400 && p5.status === 400 && V6.demandes()[0].demandee === '0.98.0', JSON.stringify([d2, p3, p4, p5]));
    V6.suite('openbot', {etat: 'prete', texte: 'x', version: '0.97.0'}); reel = {at: 2, versions: {openbot: '0.97.0', nod: '0.11.4', hermes: '1.0.7'}};
    ok('31/12 versions : la demande ne tombe qu’une fois la version vraiment installée', V6.demandes().length === 0 && V6.etat().agents.find((a) => a.id === 'hermes').installee === '1.0.7', JSON.stringify(V6.demandes()));
    reel = 'illisible'; ok('31/12 versions : sans relevé lisible, la version du kit comme avant', V6.etat().agents.find((a) => a.id === 'openbot').installee === '0.97.0'); }
  /* 19/12/2026 (sa décision : son clic dans JARVIS suffit) : le serveur installe lui-même (agents-maj, root) et écrit son résultat ;
     JARVIS le lit, le lui notifie une fois, et une installation refusée ou ratée devient la suite « pas installée » avec la raison */
  { const KITS3 = {'openbot/install.sh': 'OB_VERSION=0.86.1\n', 'nod/versions.conf': 'NOD_VERSION=0.10.9\n', 'hermes/install.sh': 'HERMES_VERSION=v0.23.3\n'};
    const REP3 = {'/repos/openbot-hub/openbot/releases?per_page=30': [{tag_name: 'v0.89.0', draft: false, prerelease: false, body: '-'}], '/repos/n8n-io/nod/tags?per_page=50': [{name: 'nod-v0.11.1'}]};
    let T3 = Date.parse('2026-12-19T21:00:00Z'), sauve3 = null, auto = null; const notifs3 = [];
    const V3 = createVersions({fetch: async (u) => new Response(JSON.stringify(REP3[u.replace('https://api.github.com', '')] || []), {status: 200}), now: () => T3,
      lireKit: (k) => KITS3[k] || null, lire: () => sauve3, ecrire: (x) => { sauve3 = JSON.parse(JSON.stringify(x)); }, notifier: async (m) => { notifs3.push(m); }, lireAuto: () => auto});
    await V3.verifier(); V3.demander('openbot'); V3.demander('nod'); V3.suite('openbot', {etat: 'prete', texte: 'x'}); V3.suite('nod', {etat: 'prete', texte: 'x'});
    const n0 = notifs3.length;
    auto = {openbot: {ok: true, version: '0.89.0', texte: 'OpenBot 0.89.0 installée par le serveur, service actif.', at: 1000},
      nod: {ok: false, version: '0.11.1', texte: 'Nod 0.11.1 : pas installée seule : le kit a changé au-delà de la version (jarvis-os/nod/install.sh). <b>x</b>', at: 1001}};
    await V3.tick(); await V3.tick(); const m = notifs3.slice(n0), nd = V3.etat().agents.find((a) => a.id === 'nod').demande;
    ok('agents-maj : le résultat du serveur est notifié une seule fois par passage (installée ; pas installée)', m.length === 2 && m.some((x) => /OpenBot 0\.89\.0 installée/.test(x.title)) && m.some((x) => /Nod/.test(x.title) && /pas installée/.test(x.title) && /au-delà de la version/.test(x.body)), JSON.stringify(m));
    ok('agents-maj : une installation refusée devient la suite « pas installée », avec la raison nettoyée', !!nd && nd.suite && nd.suite.etat === 'refusee' && /au-delà/.test(nd.suite.texte) && !/[<>]/.test(nd.suite.texte), JSON.stringify(nd));
    const V4 = createVersions({fetch: async () => new Response('[]', {status: 200}), now: () => T3, lireKit: (k) => KITS3[k] || null, lire: () => sauve3, ecrire: (x) => { sauve3 = JSON.parse(JSON.stringify(x)); }, notifier: async (x) => { notifs3.push(x); }, lireAuto: () => auto});
    const n1 = notifs3.length; await V4.tick();
    ok('agents-maj : après un redémarrage de JARVIS, un résultat déjà dit ne l’est pas une seconde fois', notifs3.length === n1, JSON.stringify(notifs3.slice(n1)));
    KITS3['openbot/install.sh'] = 'OB_VERSION=0.89.0\n'; auto = {openbot: {ok: true, version: '0.89.0', texte: 'x', at: 2000}}; const n3 = notifs3.length; await V4.tick(); auto.openbot.at = 3000; await V4.tick();
    ok('22/12/2026 agents-maj : la même version réinstallée en boucle par le serveur n’est pas renotifiée', notifs3.length === n3, JSON.stringify(notifs3.slice(n3)));
    ok('22/12/2026 agents-maj : une demande satisfaite quitte le fichier (le serveur ne la relit plus)', !!sauve3 && !sauve3.demandes.openbot && !!sauve3.demandes.nod, JSON.stringify(sauve3 && sauve3.demandes));
    auto = {openbot: 'pas un objet', nod: {ok: true, version: '1.0.0;x', at: 'non'}}; const n2 = notifs3.length; await V4.tick();
    ok('agents-maj : un fichier de résultat invalide est ignoré', notifs3.length === n2);
  }
} catch (e) { ok('exception', false, String((e && e.stack) || e).slice(0, 600)); }
console.log(out.join('\n')); console.log(fails ? fails + ' échec(s)' : 'Tout passe (' + out.length + ' vérifications).'); process.exit(fails ? 1 : 0);
