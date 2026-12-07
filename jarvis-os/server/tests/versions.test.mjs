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
    '/repos/nightly-labs/openbot/releases?per_page=30': [
      {tag_name: 'v0.85.0', draft: false, prerelease: false, published_at: '2026-12-05T18:36:00Z', html_url: 'https://github.com/nightly-labs/openbot/releases/tag/v0.85.0', body: '- Retry card'},
      {tag_name: 'v0.86.0', draft: false, prerelease: false, published_at: '2026-12-06T09:00:00Z', html_url: 'https://github.com/nightly-labs/openbot/releases/tag/v0.86.0',
        body: "## What's Changed\n- **Voice**: faster [dictation](https://exemple.invalid/x) on iPhone <img src=x>\n* Skills can be shared‮ between agents\n![capture](https://img.invalid/a.png)\n- by @someone in #123\nFull Changelog: v0.85.0...v0.86.0\n1. Routines show their next run"},
      {tag_name: 'v0.87.0-beta.1', draft: false, prerelease: true, published_at: '2026-12-06T10:00:00Z', html_url: 'https://github.com/nightly-labs/openbot/releases/tag/v0.87.0-beta.1', body: 'beta'},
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
    appels.length >= 3 && appels.every((a) => a.u.startsWith('https://api.github.com/repos/') && a.o.method === 'GET' && a.o.redirect === 'error' && a.o.headers['User-Agent'] === 'jarvis-os' && /github/.test(a.o.headers.Accept) && !a.o.headers.Authorization), JSON.stringify(appels.map((a) => a.u)));
  ok('0.164 versions : OpenBot : la version du kit (0.85.0), la dernière publiée (0.86.0 ; ni la bêta ni le brouillon), sa date et son lien',
    ob.installee === '0.85.0' && ob.derniere === '0.86.0' && ob.le === '2026-12-06T09:00:00Z' && ob.url === 'https://github.com/nightly-labs/openbot/releases/tag/v0.86.0' && !ob.aJour && ob.nouvelles.map((x) => x.version).join() === '0.86.0', JSON.stringify(ob));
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
  REP['/repos/nightly-labs/openbot/releases?per_page=30'].push({tag_name: 'v0.87.0', draft: false, prerelease: false, published_at: '2026-12-07T09:00:00Z', html_url: 'https://github.com/nightly-labs/openbot/releases/tag/v0.87.0', body: '- Calendar sync'});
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
        JSON.stringify(V.demandes()) === JSON.stringify([{id: 'openbot', nom: 'OpenBot', depot: 'nightly-labs/openbot', installee: '0.85.0', demandee: '0.87.0', at: T}]), JSON.stringify(V.demandes()));
      const a1 = V.demander('openbot', {annuler: true});
      ok('0.165 versions : une demande s’annule', a1.ok && !V.etat().agents.find((a) => a.id === 'openbot').demande && V.demandes().length === 0, JSON.stringify(a1));
      V.demander('openbot'); KITS['openbot/install.sh'] = 'OB_VERSION=0.87.0\n';
      ok('0.165 versions : une fois la version installée (kit à 0.87.0), la demande disparaît d’elle-même', !V.etat().agents.find((a) => a.id === 'openbot').demande && V.demandes().length === 0, JSON.stringify(V.demandes()));
    } }
  /* 0.177.0 (7/12/2026 ; défaut constaté : deux mises à jour demandées dans Équipe, restées sans suite ni explication) :
     une étiquette datée (« v2026.9.24 ») n'est pas une version ; une demande a une SUITE visible ; sans suite, JARVIS le dit */
  { const KITS2 = {'hermes/install.sh': 'HERMES_VERSION=v0.23.3\n', 'nod/versions.conf': 'NOD_VERSION=0.10.6\n', 'openbot/install.sh': 'OB_VERSION=0.85.0\n'};
    const REP2 = {'/repos/NousResearch/hermes-agent/releases?per_page=30': [{tag_name: 'v2026.9.24', draft: false, prerelease: false, published_at: '2026-09-24T10:00:00Z', body: '- Ancienne'}, {tag_name: 'v0.23.6', draft: false, prerelease: false, published_at: '2026-12-04T10:00:00Z', body: '- Fix'}, {tag_name: 'v0.23.3', draft: false, prerelease: false, body: '- Avant'}],
      '/repos/n8n-io/nod/tags?per_page=50': [{name: 'nod-v0.10.6'}, {name: 'nod-v0.10.9'}], '/repos/nightly-labs/openbot/releases?per_page=30': [{tag_name: 'v0.85.0', draft: false, prerelease: false, body: '-'}]};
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
} catch (e) { ok('exception', false, String((e && e.stack) || e).slice(0, 600)); }
console.log(out.join('\n')); console.log(fails ? fails + ' échec(s)' : 'Tout passe (' + out.length + ' vérifications).'); process.exit(fails ? 1 : 0);
