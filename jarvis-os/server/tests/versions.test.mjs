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
} catch (e) { ok('exception', false, String((e && e.stack) || e).slice(0, 600)); }
console.log(out.join('\n')); console.log(fails ? fails + ' échec(s)' : 'Tout passe (' + out.length + ' vérifications).'); process.exit(fails ? 1 : 0);
