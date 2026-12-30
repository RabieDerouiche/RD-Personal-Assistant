/* Banc de la nouvelle app JARVIS OS (mode maquette, données d'exemple), en émulation iPhone 15 Pro Max.
   Lancer : NODE_PATH=/opt/node-tools/node_modules node essais/jarvis-os-maquette/banc/banc.cjs   (Playwright requis)
   Captures dans le dossier temporaire du système (jarvis-os-banc). Sortie : une ligne OK/ÉCHEC par vérification. */
const {chromium, devices} = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const ROOT = path.join(__dirname, '..'), SH = path.join(os.tmpdir(), 'jarvis-os-banc'); fs.mkdirSync(SH, {recursive: true});
const TYPES = {'.js': 'text/javascript', '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.css': 'text/css'};
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, {'content-type': TYPES[path.extname(f)] || 'application/octet-stream'}); r.end(d); }); });
/* 01/12/2026 : l'horloge faussée. Trois contrôles sont tombés le 1er du mois vers 1 h du matin (« En pause depuis hier », « Déjà dépensé »,
   le détail des dépenses) : leurs données d'essai sont datées par rapport à « maintenant » et ne tenaient ni le 1er du mois ni entre minuit
   et 3 h. `fausseDate(écart)` décale `Date` (constructeur sans argument et `Date.now`) de « écart » millisecondes, sans arrêter le temps
   (minuteries et animations inchangées). Deux usages :
   - un contrôle qui ne vaut qu'à une date précise ouvre sa page avec `{horloge: <instant voulu, en ms>}` (`page`, `pageWith`) ;
   - `BANC_HORLOGE=2027-01-01T00:20` (heure de la machine, donc de `TZ`) fait tourner TOUT le banc à cet instant, navigateur et node ensemble,
     pour chercher ce qui ne tient pas un 1er du mois, un dernier soir, un jour de changement d'heure : à lancer avec `BANC_SEGS`, `BANC_FILTRE`
     ou par le lanceur (`BANC_HORLOGE=… node essais/bancs.mjs app --seg "…"`). */
const fausseDate = (ecart) => { const R = Date; function D(...a) { if (!new.target) return new D().toString(); return Reflect.construct(R, a.length ? a : [R.now() + ecart], new.target); }
  Object.setPrototypeOf(D, R); D.prototype = R.prototype; D.now = () => R.now() + ecart; try { R.prototype.constructor = D; } catch (e) { /* rien */ } globalThis.Date = D; };
const ECART = process.env.BANC_HORLOGE ? Date.parse(process.env.BANC_HORLOGE) - Date.now() : 0;
if (process.env.BANC_HORLOGE && !Number.isFinite(ECART)) { console.error('BANC_HORLOGE illisible : ' + process.env.BANC_HORLOGE + ' (attendu : 2027-01-01T00:20)'); process.exit(2); }
if (ECART) fausseDate(ECART);
const out = []; let fails = 0, SEGC = 0; const rates = new Set(); const ok = (n, c, i) => { out.push((c ? 'OK    ' : 'ÉCHEC ') + n + (i ? ' :: ' + i : '')); if (!c) { fails++; rates.add(SEGC); } };
srv.listen(0, async () => {
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const b = await chromium.launch(); const errs = [];
  if (ECART) { const nc = b.newContext.bind(b); b.newContext = async (o) => { const c = await nc(o); await c.addInitScript(fausseDate, ECART); return c; }; }   /* BANC_HORLOGE : toutes les pages du banc à l'instant demandé */
  /* 17/11/2026 : la pause de Grok de la maquette se déduisait d'une activité « d'hier » ; du mardi 12h47 au mercredi, elle était donc « finie »
     et la sonnette automatique de reprise masquait des boutons. Le banc pose une pause explicite (onglet Faits), la même quel que soit le jour. */
  const PAUSE_INIT = () => { let v; const d = new Date(Date.now() + 2 * 864e5), p2 = (n) => String(n).padStart(2, '0'); const until = p2(d.getDate()) + '/' + p2(d.getMonth() + 1) + '/' + d.getFullYear() + ' 12h47';
    Object.defineProperty(window, '__SCEN', {configurable: true, get: () => v, set: (x) => { v = Object.assign({pauseUntil: until, sansPile: true, sansOrbite: true}, x || {}); }});
    /* 28/11/2026 : les animations en continu (le globe, à chaque page) saturaient la machine quand plusieurs navigateurs tournent ensemble :
       dans le banc, une image toutes les 100 ms au lieu de 60 par seconde. Les durées (minuteries, transitions CSS) ne changent pas. */
    { const raf = window.requestAnimationFrame.bind(window), caf = window.cancelAnimationFrame.bind(window), m = new Map(); let n = 0;
      window.requestAnimationFrame = (cb) => { const id = ++n; m.set(id, setTimeout(() => { m.delete(id); raf(cb); }, 100)); return id; };
      window.cancelAnimationFrame = (id) => { const t = m.get(id); if (t !== undefined) { clearTimeout(t); m.delete(id); } else caf(id); }; } };   /* 0.99.0 : les vérifications d'avant portent sur la liste de « Pour moi » ; la pile a les siennes (sansPile: false) */
  /* une page avec un scénario de la maquette en plus (micro, voix) */
  /* 28/11/2026 (sa demande : des bancs plus rapides, pas moins de bancs) : une page ouverte n'attend plus 3,5 secondes fixes. Elle est rendue
     quand l'app est montée (une page affichée, la barre d'onglets) et que plus rien ne bouge depuis 0,6 seconde, 1,5 seconde au moins après
     l'ouverture et 6 au plus. Mesuré : prête en 0,3 seconde et calme vers 0,9 sur une machine libre ; sur une machine chargée, l'attente
     s'allonge d'elle-même (une attente fixe, elle, devenait trop courte). BANC_ATTENTE_FIXE=1 : l'attente d'avant. */
  const prete = async (p) => {
    if (process.env.BANC_ATTENTE_FIXE === '1') { await p.waitForTimeout(3500); return; }
    const t0 = Date.now();
    try {
      await p.waitForFunction(() => !!document.querySelector('#view .view-in, #view > *') && !!document.querySelector('#tabs .tab'), null, {timeout: 15000});
      await p.evaluate(() => new Promise((ok) => { const d0 = performance.now(); let dernier = d0; const vue = document.getElementById('view');
        const o = new MutationObserver(() => { dernier = performance.now(); }); o.observe(vue, {childList: true, subtree: true, characterData: true});
        const i = setInterval(() => { const n = performance.now(); if (n - dernier > 600 || n - d0 > 6000) { clearInterval(i); o.disconnect(); ok(); } }, 80); }));
    } catch (e) { await p.waitForTimeout(3500); return; }
    const reste = 1500 - (Date.now() - t0); if (reste > 0) await p.waitForTimeout(reste);
  };
  /* 30/11/2026 (sa demande : des contrôles de non-régression sans allonger les bancs) : après un changement de vue, `calme` rend la main dès que
     la vue ne bouge plus depuis 0,35 seconde (3 secondes au plus), au lieu d'une attente fixe ; le lanceur la compte pour 0,6 seconde. */
  const calme = (p, max = 3000) => p.evaluate((max) => new Promise((ok) => { const d0 = performance.now(); let dernier = d0; const vue = document.getElementById('view');
    const o = new MutationObserver(() => { dernier = performance.now(); }); o.observe(vue, {childList: true, subtree: true, characterData: true});
    const i = setInterval(() => { const n = performance.now(); if (n - dernier > 350 || n - d0 > max) { clearInterval(i); o.disconnect(); ok(); } }, 50); }), max);
  /* 30/11/2026 (sa demande : « commence par les contrôles instables ») : huit contrôles ne passaient qu'à la reprise de leur segment seul, tous
     pour la même raison : ils lisaient l'écran après un délai fixe, qu'une machine chargée n'avait pas fini d'animer. Trois aides attendent
     l'ÉTAT : `jusqua` (une condition, sans jamais lever : le contrôle qui suit dit ce qui manque), `ditFini` (la phrase tapée lettre à lettre
     d'une feuille ne change plus), `suivreCopie` (retient la copie de l'ancienne page dès sa pose, même si elle est déjà repartie). */
  const jusqua = (p, fn, arg, ms = 8000) => p.waitForFunction(fn, arg, {timeout: ms}).catch(() => {});
  const ditFini = (p, max = 6000) => p.evaluate((max) => new Promise((ok) => { const t0 = performance.now(); let av = null, depuis = t0;
    const tic = () => { const sh = document.getElementById('sheet'), e = sh && !sh.hidden ? sh.querySelector('.sheet-say') : null, n = performance.now(); if (!e) return ok(); const t = e.textContent; if (t !== av) { av = t; depuis = n; } if (n - depuis > 450 || n - t0 > max) return ok(); setTimeout(tic, 60); }; tic(); }), max);
  const suivreCopie = (p) => p.evaluate(() => { window.__gh = null; window.__inn = ''; if (window.__ghO) return;
    window.__ghO = new MutationObserver((ms) => { ms.forEach((m) => m.addedNodes.forEach((n) => { if (n.nodeType === 1) { const g = n.classList.contains('ux-ghost') ? n : n.querySelector('.ux-ghost'); if (g) window.__gh = g; } }));
      const v = document.querySelector('#view .view-in'), c = v ? [...v.classList].filter((x) => /^ux-in-/.test(x)).join('') : ''; if (c) window.__inn = c; });
    window.__ghO.observe(document.body, {childList: true, subtree: true, attributes: true, attributeFilter: ['class']}); });
  const aLHeure = async (ctx, opt) => { if (opt && opt.horloge != null) await ctx.addInitScript(fausseDate, opt.horloge - Date.now()); };   /* avant PAUSE_INIT : la pause du banc se date à l'horloge de la page */
  const pageWith = async (scen, url, opt = {}) => { const ctx = await b.newContext({...devices['iPhone 15 Pro Max']}); await aLHeure(ctx, opt); await ctx.addInitScript(PAUSE_INIT); await ctx.addInitScript((sc) => { const d = Object.getOwnPropertyDescriptor(window, '__SCEN'); Object.defineProperty(window, '__SCEN', {configurable: true, get: d.get, set: (x) => d.set.call(window, Object.assign({}, sc, x || {}))}); }, scen); const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(url + ' : ' + e.message)); await p.goto(base + url); if (!opt.tot) await prete(p); return p; };   /* tot : la page est rendue tout de suite (pour ce qui se joue au lancement) */
  const page = async (url, opt) => { const ctx = await b.newContext({...devices['iPhone 15 Pro Max']}); await aLHeure(ctx, opt); await ctx.addInitScript(PAUSE_INIT); const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(url + ' : ' + e.message)); await p.goto(base + url); await prete(p); return p; };
  /* 0.87.0 : Achats en un seul filtre ; « Trouver une idée » et « Mes recherches » sont sous « Idées » */
  const versIdees = async (q) => { await q.evaluate(() => { const x = document.querySelector('#view .dm-seg [data-f="idees"]'); if (x) x.click(); }); await q.waitForTimeout(400); };
  /* 28/11/2026 (sa demande : « refais une passe sur comment les bancs sont lancés et gérés, ça devient beaucoup trop lent ; pas moins de
     bancs, mais de façon plus intelligente ») : le banc est découpé en SEGMENTS indépendants (une page ouverte et ce qu'on y vérifie ; un bloc
     qui ouvre sa propre page est un segment à lui seul). Chacun peut tourner seul : BANC_SEGS=3,7,12 (ceux-là seulement), BANC_FILTRE=expression
     (ceux dont le code la contient), BANC_LISTE=1 (les lister avec leur durée d'attente, sans rien lancer). `node essais/bancs.mjs` s'en sert
     pour les lancer à plusieurs en même temps et relancer seul un segment en échec. Une exception n'arrête plus que son segment. Sans
     variable : tout, dans l'ordre. RÈGLE pour un nouveau contrôle : un bloc `await seg(n, async () => { … })` qui ouvre sa page (`pageWith`)
     et la ferme ; il ne dépend d'aucun autre segment. */
  const SEGS = process.env.BANC_SEGS ? new Set(process.env.BANC_SEGS.split(',').map(Number)) : null, FILTRE = process.env.BANC_FILTRE ? new RegExp(process.env.BANC_FILTRE, 'i') : null, LISTE = process.env.BANC_LISTE === '1' || process.env.BANC_LISTE === '2', vus = {}, sig = {}, corps = [];
  const seg = async (id, fn) => { const src = fn.toString();
    if (LISTE) { vus[id] = (src.match(/waitForTimeout\((\d+)\)/g) || []).reduce((t, x) => t + +x.replace(/\D/g, ''), 0) + 1500 * (src.match(/await page(With)?\(/g) || []).length + 600 * (src.match(/await calme\(/g) || []).length * (/for \(const v of VUES\)/.test(src) ? 13 : 1);
      sig[id] = require('crypto').createHash('sha1').update(src).digest('hex').slice(0, 16); corps.push(src); return; }
    if ((SEGS && !SEGS.has(id)) || (FILTRE && !FILTRE.test(src))) return;
    SEGC = id; try { await fn(); } catch (e) { ok('exception (segment ' + id + ')', false, String((e && e.stack) || e).slice(0, 700)); } SEGC = 0; };
  let p = null;
  try {
    await seg(1, async () => {
      /* service worker (0.12.0) : notification reçue, pastille, appui qui ouvre la bonne rubrique ; exécuté hors navigateur avec un faux « self » */
      { const vm = require('vm'), H = {}, shown = [], badges = [], opened = [], waits = [];
        const self = {addEventListener: (t, f) => { H[t] = f; }, registration: {scope: 'https://jarvis.essai/', showNotification: (t, o) => { shown.push([t, o]); return Promise.resolve(); }},
          navigator: {setAppBadge: (n) => { badges.push(n); return Promise.resolve(); }, clearAppBadge: () => { badges.push(0); return Promise.resolve(); }},
          clients: {matchAll: () => Promise.resolve([]), openWindow: (u) => { opened.push(u); return Promise.resolve(); }, claim: () => Promise.resolve()}, skipWaiting: () => Promise.resolve()};
        vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8'), {self, caches: {open: () => Promise.resolve({add: () => Promise.resolve()}), keys: () => Promise.resolve([])}, fetch: () => Promise.reject(new Error('x')), URL, Promise});
        H.push({data: {json: () => ({web_push: 8030, notification: {title: 'Iris a répondu', body: 'Prix relevés', navigate: '/#demandes', app_badge: '2', tag: 'canal'}})}, waitUntil: (p) => waits.push(p)});
        await Promise.all(waits);
        H.notificationclick({notification: {close: () => {}, data: shown[0] && shown[0][1].data}, waitUntil: (p) => waits.push(p)}); await Promise.all(waits);
        ok('service worker : notification affichée, pastille à 2, un appui ouvre « Pour moi »', shown.length === 1 && shown[0][0] === 'Iris a répondu' && shown[0][1].body === 'Prix relevés' && badges[0] === 2 && opened[0] === 'https://jarvis.essai/#demandes', JSON.stringify({shown, badges, opened})); }
        /* 0.27.0 (comme Panier) : jamais de relève pendant un chargement (pas de skipWaiting à l'installation), seulement quand l'app est à
           l'arrière-plan (message « active ») ; une erreur 5xx du serveur qui redémarre retombe sur la copie gardée */
        { let skips = 0; const vm = require('vm'), H2 = {}, gardes = {'https://jarvis.essai/index.html': {ok: true, status: 200, copie: true}};
          const self2 = {addEventListener: (t, f) => { H2[t] = f; }, registration: {scope: 'https://jarvis.essai/'}, clients: {claim: () => Promise.resolve()}, skipWaiting: () => { skips++; return Promise.resolve(); }};
          const cachesF = {open: () => Promise.resolve({add: () => Promise.resolve(), put: () => Promise.resolve()}), keys: () => Promise.resolve([]), match: (r) => Promise.resolve(gardes[typeof r === 'string' ? 'https://jarvis.essai/index.html' : r.url] || null)};
          let rep = {ok: false, status: 502}; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8'), {self: self2, caches: cachesF, fetch: () => Promise.resolve(rep), URL, Promise, location: {origin: 'https://jarvis.essai'}});
          const w2 = []; H2.install({waitUntil: (p) => w2.push(p)}); await Promise.all(w2); const apresInstall = skips;
          H2.message({data: {type: 'autre'}}); const apresAutre = skips; H2.message({data: {type: 'active'}});
          let rendu = null; H2.fetch({request: {method: 'GET', url: 'https://jarvis.essai/index.html', mode: 'navigate', clone: () => ({})}, respondWith: (p) => { rendu = p; }}); const r502 = await rendu;
          rep = {ok: false, status: 404}; H2.fetch({request: {method: 'GET', url: 'https://jarvis.essai/index.html', mode: 'navigate'}, respondWith: (p) => { rendu = p; }}); const r404 = await rendu;
          ok('service worker : pas de relève pendant un chargement (seulement sur « active », à l\'arrière-plan) ; un serveur qui redémarre (502) rend la copie gardée, pas une page d\'erreur', apresInstall === 0 && apresAutre === 0 && skips === 1 && r502 && r502.copie === true && r404.status === 404, JSON.stringify({apresInstall, apresAutre, skips, r502, r404})); }
    });
    await seg(2, async () => {
      /* accueil et thème */
      p = await page('');
      ok('mode maquette sur un serveur local', await p.evaluate(() => window.__JARVIS_MODE === 'maquette'));
      ok('thème Hologramme par défaut', await p.evaluate(() => document.documentElement.classList.contains('theme-holo')));
      ok('nom : J.A.R.V.I.S OS (titre de la page, nom à l\'installation, manifeste) ; plus de « Jarvis v17 copie » à l\'écran', await p.evaluate(async () => document.title === 'J.A.R.V.I.S OS' && (document.querySelector('meta[name="apple-mobile-web-app-title"]') || {}).content === 'J.A.R.V.I.S OS' && (await fetch('manifest.webmanifest').then((r) => r.json())).name === 'J.A.R.V.I.S OS' && !/v17 copie/i.test(document.body.innerText)));
      /* refonte UX (22/11/2026) : l'accueil s'ouvre sur l'écran de JARVIS (heure, globe et ses anneaux, 4 relevés reliés, phrase du jour) ; « pour toi » y est ; mails et bons prix restent en chiffres */
      ok('accueil : écran de JARVIS (heure, globe, 4 relevés reliés au globe, phrase du jour ; 0.87.0 : plus de bouton « Parler à JARVIS », l’orbe suffit), puis en un coup d’œil (mails, bons prix), à faire, aujourd\'hui, 14 prochains jours, à surveiller', await p.evaluate(() => !!document.querySelector('.hud .holo-stage canvas') && document.querySelectorAll('.hud .hud-ro').length === 4 && document.querySelectorAll('.hud-lines path').length === 4 && /^\d\d:\d\d\d\d$/.test(document.getElementById('hud-clock').textContent) && /Rabie\./.test(document.querySelector('.hud-say').textContent) && !document.querySelector('.hud-act') && ![...document.querySelectorAll('#view button')].some((x) => /Parler à JARVIS/.test(x.textContent)) && ['En un coup d’œil', 'À faire maintenant', "Aujourd'hui", 'Les 14 prochains jours', 'À surveiller'].every((t) => [...document.querySelectorAll('.hm-h h2')].some((x) => x.textContent === t)) && document.querySelectorAll('.kpi-t').length === 2 && !document.querySelector('#view .intent') && !document.querySelector('.hm-hello')));
      ok('accueil : la météo dans son relevé ; « Pour toi » compte comme l\'en-tête et ouvre Pour moi', await p.evaluate(() => /\d+°/.test(document.querySelector('.hud-ro.q-tr').textContent) && document.querySelector('.hud-ro.q-bl b').textContent.startsWith(String(document.querySelector('#status .st.is-demande b') ? document.querySelector('#status .st.is-demande b').textContent : document.querySelector('.tab[data-tab="demandes"] .badge').textContent))));
      { await p.evaluate(() => document.querySelector('.hud-ro.q-bl').click()); await p.waitForTimeout(500); const tab = await p.evaluate(() => location.hash); await p.goto(base + '#accueil'); await p.waitForTimeout(1500); ok('accueil : le relevé « Pour toi » ouvre Pour moi', tab === '#demandes', tab); }
      { await p.evaluate(() => [...document.querySelectorAll('.kpi-t')].find((x) => /bons? prix/.test(x.textContent)).click()); await p.waitForTimeout(500); const tab = await p.evaluate(() => location.hash); await p.goto(base + '#accueil'); await p.waitForTimeout(1500); ok('accueil : la tuile « bon prix » ouvre Achats', tab === '#achats', tab); }
      /* 0.25.0 : en-tête sur une ligne, la pause dite une fois (la pastille de l'en-tête, qui ouvre le détail) */
      ok('en-tête sur une ligne : JARVIS, l\'état, la loupe et la mise à jour à la même hauteur ; plus d\'horloge ni de « 0 au travail », « en veille »', await p.evaluate(() => { const y = (e) => { const r = e.getBoundingClientRect(); return r.top + r.height / 2; }, a = y(document.querySelector('.brand b')), b = y(document.getElementById('status')), c = y(document.getElementById('gs-btn')), d = y(document.querySelector('.refresh-btn'));
        const hid = (id) => getComputedStyle(document.getElementById(id)).display === 'none'; return Math.max(a, b, c, d) - Math.min(a, b, c, d) < 12 && hid('clock') && hid('today') && !document.querySelector('#status .st.is-veille') && ![...document.querySelectorAll('#status .st.is-travail')].some((x) => /^0\b/.test(x.textContent.trim())) && document.querySelector('.top').getBoundingClientRect().height < 62; }),
        JSON.stringify(await p.evaluate(() => [document.querySelector('.top').getBoundingClientRect().height, [...document.querySelectorAll('#status .st')].map((x) => x.textContent)])));
      ok('pause de Grok dite une fois : pastille de l\'en-tête seulement (plus de pastille sur l\'accueil)', await p.evaluate(() => !!document.querySelector('#status .st.is-pause') && !document.querySelector('.pause-pill') && !document.querySelector('#dir .pause-b')));
      await p.tap('#status .st.is-pause'); await p.waitForTimeout(500);
      ok('pause de Grok : la pastille de l\'en-tête ouvre le détail (file d\'attente, date de reprise, « Grok est reparti »)', await p.evaluate(() => { const s = document.getElementById('sheet'); return !s.hidden && /La pause de Grok/.test(s.textContent) && /Grok est reparti/.test(s.textContent) && /file d'attente/.test(s.textContent); }));
      await p.evaluate(() => [...document.querySelectorAll('#sheet button')].find((x) => /^Fermer$/.test(x.textContent.trim())).click()); await p.waitForTimeout(400);
      ok('accueil : un rendez-vous écrit dans l\'agenda et dans Échéances n\'apparaît qu\'une fois dans « Les 14 prochains jours »', await p.evaluate(() => { const h2 = [...document.querySelectorAll('.hm-h h2')].find((x) => /14 prochains/.test(x.textContent)); return [...h2.closest('section').querySelectorAll('.hm-row')].filter((r) => /notaire/i.test(r.textContent)).length === 1; }));
      await p.screenshot({path: path.join(SH, 'accueil.png')});
      /* refonte UX (22/11/2026, maquette validée) : 5 portes fixes ; plus de favoris ni de « Tout » ; Espaces mène aux domaines, « ‹ Espaces » et le bord gauche en reviennent */
      const bar = await p.evaluate(() => [...document.querySelectorAll('.fav-row .tab')].map((t) => t.dataset.tab));
      ok('barre : Aujourd’hui, Pour moi, l’orbe, Agenda, Espaces ; plus de poignée « Tout » ni de favoris', bar.join(',') === 'accueil,demandes,agenda,espaces' && await p.evaluate(() => !!document.querySelector('.fav-row > .talk-slot .jv-btn') && document.querySelector('.fav-row').children[3].classList.contains('talk-slot') && !document.querySelector('.fav-handle, .all-sheet') && /Aujourd’hui/.test(document.querySelector('.tab[data-tab="accueil"]').textContent)), bar.join(','));
      await p.tap('.tab[data-tab="espaces"]'); await p.waitForTimeout(600);
      ok('Espaces : une tuile vivante par domaine (Argent, Achats, Voyages, Sorties, Papiers, Équipe) et Réglages', await p.evaluate(() => location.hash === '#espaces' && ['argent', 'achats', 'voyages', 'sorties', 'papiers', 'equipe'].every((k) => document.querySelector('.esp-tile[data-go="' + k + '"] .esp-v')) && !!document.querySelector('.esp-row[data-go="reglages"]') && !!document.querySelector('.esp-tile[data-go="argent"] .esp-v .rad-flou')));
      await p.screenshot({path: path.join(SH, 'espaces.png')});
      await p.tap('.esp-tile[data-go="papiers"]'); await p.waitForTimeout(600);
      ok('domaine ouvert depuis Espaces : Espaces reste allumé, « ‹ Espaces » dans l’en-tête', await p.evaluate(() => /papiers/i.test(document.getElementById('view-title').textContent) && document.querySelector('.tab[data-tab="espaces"]').getAttribute('aria-current') === 'page' && !document.getElementById('nav-back').hidden && /Espaces/.test(document.getElementById('nav-back').textContent)));
      { const cdp = await p.context().newCDPSession(p); const tt = (type, x, y) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: /End|Cancel/.test(type) ? [] : [{x, y}]});
        await tt('touchStart', 4, 400); for (let i = 1; i <= 8; i++) { await tt('touchMove', 4 + i * 28, 404); await p.waitForTimeout(16); } await tt('touchEnd'); await p.waitForTimeout(600);
        ok('glisser depuis le bord gauche : retour à Espaces', await p.evaluate(() => location.hash === '#espaces'));
        await p.tap('.esp-tile[data-go="achats"]'); await p.waitForTimeout(500); await p.tap('.tab[data-tab="espaces"]'); await p.waitForTimeout(500);
        ok('onglet Espaces touché depuis un domaine : retour à Espaces', await p.evaluate(() => location.hash === '#espaces')); }
      /* l'app fluide (22/11/2026) : l'ancienne page part dans le sens du geste pendant que la nouvelle arrive ; le titre suit ; rien n'en reste ; les chiffres comptent sans valeur fausse */
      { await p.goto(base + '#espaces'); await p.waitForTimeout(2500);
        /* 30/11/2026 : la copie de l'ancienne page est retenue dès qu'elle est posée (machine chargée, un fondu était déjà fini 40 ms plus tard) */
        await suivreCopie(p);
        const probe = () => p.evaluate(() => { const g = document.querySelector('.ux-ghost') || window.__gh; return {g: g ? g.className.replace('ux-ghost ', '') : '', ids: g ? g.querySelectorAll('[id]').length : 0, inn: [...document.querySelector('#view .view-in').classList].filter((c) => /^ux-in-/.test(c)).join('') || window.__inn || '', t: [...document.getElementById('view-title').classList].filter((c) => /^ux-in-/.test(c)).join('')}; });
        const seq = [];
        for (const [act, want] of [[() => p.evaluate(() => document.querySelector('.esp-tile[data-go="achats"]').click()), 'push'], [() => p.evaluate(() => document.getElementById('nav-back').click()), 'pop'], [() => p.evaluate(() => document.querySelector('.tab[data-tab="demandes"]').click()), 'left'], [() => p.evaluate(() => document.querySelector('.ux-seg [data-f="decider"]').click()), 'fade']]) {
          await suivreCopie(p); await act(); await p.waitForTimeout(40); const a = await probe(); await p.waitForTimeout(700); const z = await p.evaluate(() => document.querySelectorAll('.ux-ghost').length); seq.push(want + ':' + a.g + '/' + a.inn + '/' + a.ids + '/' + z); }
        ok('fluidité : entrer, revenir, changer d’onglet, changer de filtre : l’ancienne page part dans le bon sens pendant que la nouvelle arrive, sans identifiant en double, et rien n’en reste', seq.join(' ') === 'push:ux-out-push/ux-in-push/0/0 pop:ux-out-pop/ux-in-pop/0/0 left:ux-out-left/ux-in-left/0/0 fade:ux-out-fade/ux-in-fade/0/0', seq.join(' '));
        await p.evaluate(() => document.querySelector('.tab[data-tab="espaces"]').click()); await p.waitForTimeout(40);
        ok('fluidité : le titre de la page glisse avec elle', /^ux-in-right$/.test((await probe()).t), JSON.stringify(await probe()));
        await p.waitForTimeout(700); await p.evaluate(() => document.querySelector('.tab[data-tab="accueil"]').click());
        const vals = []; for (let i = 0; i < 12; i++) { vals.push(await p.evaluate(() => (document.querySelector('.hud-ro.q-bl b') || {}).textContent || '')); await p.waitForTimeout(80); }
        ok('fluidité : « Pour toi » compte jusqu’à sa valeur, jamais négatif, puis s’arrête sur la vraie valeur', vals.every((x) => !/^-/.test(x)) && vals[vals.length - 1] === vals[vals.length - 2] && /^\d+ décisions?$/.test(vals[vals.length - 1]), vals.join(' | '));
        await p.evaluate(() => document.querySelector('.talk-slot .jv-btn').click()); await p.waitForTimeout(700); await p.evaluate(() => document.querySelector('#chat .chat-head button').click()); await p.waitForTimeout(40);
        const sink = await p.evaluate(() => document.querySelectorAll('.ux-ov-out').length); await p.waitForTimeout(500);
        ok('fluidité : la discussion redescend en s’effaçant, puis disparaît ; le ciel vit derrière', sink === 1 && await p.evaluate(() => !document.querySelector('.ux-ov-out') && document.getElementById('chat').hidden && !!document.querySelector('.ux-sky i'))); }
      /* 0.57.0 : l'effet « waouh » et la vitesse */
      { await p.goto(base + '#espaces'); await p.waitForTimeout(2500);
        await suivreCopie(p); await p.tap('.esp-tile[data-go="achats"]'); await p.waitForTimeout(60);
        const z = await p.evaluate(() => { const v = document.querySelector('#view .view-in'); return {cls: [...v.classList].filter((c) => /^ux-in-/.test(c)).join('') || window.__inn || '', zt: v.style.getPropertyValue('--zt'), g: (document.querySelector('.ux-ghost') || window.__gh || {}).className}; });
        ok('waouh : une tuile touchée s’ouvre en page depuis la tuile (zoom découpé), l’ancienne page recule', z.cls === 'ux-in-zoom' && /px$/.test(z.zt) && /ux-out-zoom/.test(z.g || ''), JSON.stringify(z));
        await p.waitForTimeout(900);
        ok('waouh : lumière sur la page (reflets qui balaient, bord néon tournant sur la carte phare, 3 au plus), cartes inclinables, titre holographique', await p.evaluate(() => document.querySelectorAll('#view .ux-shine').length > 0 && document.querySelectorAll('#view .ux-neon').length >= 1 && document.querySelectorAll('#view .ux-neon').length <= 3 && document.querySelectorAll('#view .ux-tiltable').length > 0 && !!document.querySelector('.ux-floor i')));
        { const el = await p.$('#view .shop-hero'); const bb = await el.boundingBox(); await p.mouse.move(bb.x + bb.width * 0.85, bb.y + bb.height * 0.2); await p.mouse.down(); await p.waitForTimeout(200);
          const tf = await p.evaluate(() => document.querySelector('#view .shop-hero').style.transform); await p.mouse.up(); await p.waitForTimeout(700);
          ok('waouh : la carte s’incline vers le doigt (3D) puis revient', /perspective\(700px\) rotateX\(.+\) rotateY\(.+\)/.test(tf) && await p.evaluate(() => !document.querySelector('#view .shop-hero').style.transform), tf); }
        await p.goto(base); await p.waitForTimeout(2500);
        ok('vitesse : le globe de l’écran de JARVIS en calques que l’affichage fait tourner (pas de redessin), 2 pixels par point au plus', await p.evaluate(() => { const st = document.querySelector('.hud-core .holo-stage'), c = st && st.querySelector(':scope > canvas'); return !!st && st.querySelectorAll('.hl > i').length >= 7 && document.getAnimations().filter((a) => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('.hud-core .hl')).length >= 5 && c.width <= Math.ceil(st.clientWidth * 2) + 2; }));
        await p.evaluate(() => document.querySelector('.talk-slot .jv-btn').click()); await p.waitForTimeout(80);
        ok('waouh : l’orbe s’ouvre en cercle de lumière sur la discussion', await p.evaluate(() => { const c = document.getElementById('chat'); return !c.hidden && c.classList.contains('ux-circ') && /px$/.test(c.style.getPropertyValue('--ox')); }));
        await p.waitForTimeout(800); await p.evaluate(() => document.querySelector('#chat .chat-head button').click()); await p.waitForTimeout(60);
        ok('waouh : elle se referme dans l’orbe', await p.evaluate(() => !!document.querySelector('.ux-ov-out.ux-circ-out')));
        await p.goto(base + '#demandes'); await p.waitForTimeout(2500);
        const rv = await p.evaluate(() => document.querySelectorAll('#view .ux-rv').length);
        await p.evaluate(() => { const sc = document.getElementById('scroller'); sc.scrollTop = sc.scrollHeight; }); await p.waitForTimeout(1300);
        const vis = await p.evaluate(() => [...document.querySelectorAll('#view .ux-rv:not(.ux-rv-on)')].filter((x) => { const r = x.getBoundingClientRect(); return r.height && r.bottom > 90 && r.top < innerHeight * 0.9; }).length);
        ok('waouh : les blocs plus bas apparaissent en 3D quand on y arrive (aucun bloc caché dans l’écran)', rv > 0 && vis === 0, 'en attente au départ : ' + rv + ', cachés à l’écran : ' + vis); }
      /* 0.58.0 : fini les blocs bleus (son choix : verre noir, une couleur par rubrique, bord irisé sur les cartes phares) */
      { await p.goto(base + '#espaces'); await p.waitForTimeout(1800);
        const c = await p.evaluate(() => { const bg = (s) => { const e = document.querySelector(s); return e ? getComputedStyle(e).backgroundImage : ''; }; return {tile: bg('.esp-tile[data-go="sorties"]'), pg: document.documentElement.style.getPropertyValue('--pg'), top: getComputedStyle(document.querySelector('.top')).backgroundColor}; });
        await p.goto(base + '#argent'); await p.waitForTimeout(1800);
        const a = await p.evaluate(() => ({hero: getComputedStyle(document.querySelector('#view .rad-hero')).backgroundImage, pg: document.documentElement.style.getPropertyValue('--pg')}));
        ok('cartes : plus de bleu marine (verre presque noir), la couleur de la rubrique (rose pour Sorties), une teinte de fond par page (Argent en vert), le bord irisé sur la carte phare',
          /rgb\(21, 23, 31\)/.test(c.tile) && /0\.95\d*,? 0\.44\d*,? 0\.71|244, 114, 182|srgb 0\.95\d* 0\.44\d* 0\.71/.test(c.tile) && c.pg === '#22d3ee' && a.pg === '#34d399' && /conic-gradient/.test(a.hero) && !/rgb\(4, 11, 31\)/.test(c.top), JSON.stringify({tile: c.tile.slice(0, 160), top: c.top, pg: [c.pg, a.pg]})); }
      /* 0.59.0 (son retour du 22/11 : chargement de l'accueil, appuis sur la barre qui buggent) */
      { const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
        ok('démarrage : ni « Maquette » ni « Vue d’ensemble » avant que l’app soit prête, une lueur à la place, l’orbe de la barre esquissée', /<p class="demo" id="demo"><\/p>/.test(html) && /<h1 class="view-title" id="view-title"><\/h1>/.test(html) && /#view:empty \{/.test(html) && /\.talk-slot:not\(:has\(\.jv-btn\)\)::before/.test(html));
        await p.goto(base + '#agenda'); await p.waitForTimeout(1500);
        const hit = await p.evaluate(() => { const t = document.querySelector('.tab[data-tab="espaces"]'), row = document.querySelector('.fav-row').getBoundingClientRect(), r = t.getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, row.top + 3); return {ok: !!(e && e.closest('.tab[data-tab="espaces"]')), h: Math.round(r.height)}; });
        ok('barre : un appui tout en haut de l’onglet compte (avant : 12 px morts au-dessus de chaque onglet)', hit.ok && hit.h >= 60, JSON.stringify(hit));
        /* 0.65.0 : seul un second appui sur le MÊME onglet pendant sa transition est ignoré ; un autre onglet répond tout de suite */
        await p.evaluate(() => { window.__g = 0; new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => { if (n.classList && n.classList.contains('ux-ghost')) window.__g++; }))).observe(document.body, {childList: true});
          document.querySelector('.tab[data-tab="espaces"]').click(); setTimeout(() => document.querySelector('.tab[data-tab="espaces"]').click(), 90); }); await p.waitForTimeout(1000);
        const deux = await p.evaluate(() => ({cur: (document.querySelector('.tab[aria-current="page"]') || {dataset: {}}).dataset.tab, g: window.__g}));
        await p.evaluate(() => { document.querySelector('.tab[data-tab="accueil"]').click(); setTimeout(() => document.querySelector('.tab[data-tab="agenda"]').click(), 120); }); await p.waitForTimeout(1000);
        ok('barre : un second appui sur le même onglet pendant sa transition est ignoré ; un autre onglet touché aussitôt répond tout de suite (0.65.0)', deux.cur === 'espaces' && deux.g === 1 && await p.evaluate(() => (document.querySelector('.tab[aria-current="page"]') || {dataset: {}}).dataset.tab === 'agenda'), JSON.stringify(deux)); }
      /* 0.65.0 (son retour : « au chargement, toujours du clignotement sur l'accueil ; les menus, Espaces, pas réactifs des fois ») */
      { await p.goto(base + '#espaces'); await p.waitForTimeout(2000);
        ok('barre : hors de la zone qui défile (sur iPhone, un appui pendant que la page glisse ne sert plus seulement à l’arrêter)', await p.evaluate(() => document.getElementById('tabs').parentElement === document.body && !document.getElementById('scroller').contains(document.getElementById('tabs'))));
        /* doigt posé sur une tuile pendant que des données arrivent : la page n'est pas remplacée sous le doigt ; l'appui ouvre la tuile ; un seul rafraîchissement ensuite */
        await p.locator('#view .esp-tile[data-go="sorties"]').evaluate(t => t.scrollIntoView({block: 'center', behavior: 'instant'}));
        await p.waitForTimeout(650);
        const c = await p.context().newCDPSession(p); const r = await p.evaluate(() => { const b = document.querySelector('.esp-tile[data-go="sorties"]').getBoundingClientRect(); window.__t0 = document.querySelector('.esp-tile[data-go="sorties"]'); return [b.left + b.width / 2, b.top + b.height / 2]; });
        await c.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x: r[0], y: r[1]}]}); await p.waitForTimeout(60);
        const pendant = await p.evaluate(() => { window.__uxRerender(); window.__uxRerender(); return document.querySelector('.esp-tile[data-go="sorties"]') === window.__t0; });
        await c.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []}); await p.waitForTimeout(1400);
        ok('données qui arrivent pendant un appui : la page n’est pas remplacée sous le doigt, l’appui ouvre la tuile (Sorties), le rafraîchissement suit', pendant && await p.evaluate(() => /sorties/.test(location.hash) || /Sorties/.test(document.getElementById('view-title').textContent)), String(pendant));
        await p.goto(base); await p.waitForTimeout(2500);
        const cal = await p.evaluate(() => { const v = document.getElementById('view'); window.__uxRerender(); const lignes = document.querySelectorAll('.hud-lines path').length; const an = v.getAnimations({subtree: true}).filter((a) => a.effect.getTiming().iterations === Infinity && a instanceof CSSAnimation); return {lignes, n: an.length, cales: an.filter((a) => a.startTime === 0).length}; });
        ok('accueil rafraîchi : les lignes de l’écran de JARVIS là tout de suite, les animations en boucle reprennent où elles en étaient (calées sur l’horloge de la page)', cal.lignes >= 3 && cal.n > 0 && cal.cales === cal.n, JSON.stringify(cal)); }
      await p.goto(base + '#suivi'); await p.waitForTimeout(2500);
      ok('#suivi (liens des notifications) : Équipe, filtre Demandes, avec les panneaux de Suivi ; l’adresse reste #suivi', await p.evaluate(() => location.hash === '#suivi' && document.getElementById('view-title').textContent === 'Les bots' && document.querySelector('.ux-seg [aria-pressed="true"]').dataset.f === 'dem' && !!document.querySelector('.pend-x') && [...document.querySelectorAll('#view h2')].some((x) => /Tes ordres/.test(x.textContent))));
      await p.goto(base + '#automatisations'); await p.waitForTimeout(2500);
      ok('#automatisations : Équipe, filtre Routines (frises de suivi de livraison)', await p.evaluate(() => location.hash === '#automatisations' && document.querySelector('.ux-seg [aria-pressed="true"]').dataset.f === 'rout' && document.querySelectorAll('.auto.card').length > 0));
      await p.evaluate(() => document.querySelector('.ux-seg [data-f="cout"]').click()); await p.waitForTimeout(400);
      ok('Équipe, filtre Coût : coût de la semaine et file d’attente', await p.evaluate(() => [...document.querySelectorAll('#view h2')].some((x) => /Coût de la semaine/.test(x.textContent)) && ![...document.querySelectorAll('#view h2')].some((x) => /En cours chez tes bots/.test(x.textContent))));
      await p.goto(base + '#reglages'); await p.waitForTimeout(2500);
      ok('Réglages : l’état des systèmes (venu de Suivi) en bas', await p.evaluate(() => [...document.querySelectorAll('#view h2')].some((x) => /État des systèmes/.test(x.textContent))));
      await p.goto(base + '#demandes'); await p.waitForTimeout(2500);
      { const segs = await p.evaluate(() => [...document.querySelectorAll('.ux-seg button')].map((b) => b.dataset.f).join(','));
        await p.evaluate(() => document.querySelector('.ux-seg [data-f="decider"]').click()); await p.waitForTimeout(400);
        ok('Pour moi : filtres Tout, Décider, À faire, Infos ; « Décider » ne garde que « À décider »', segs === 'tout,decider,faire,infos' && await p.evaluate(() => !document.getElementById('pm-dec').hidden && [...document.querySelectorAll('.pm-sec')].filter((x) => !x.hidden).length === 1 && !document.querySelector('.pm-sum:not([hidden])')), segs);
        await p.tap('.tab[data-tab="accueil"]'); await p.waitForTimeout(400); await p.tap('.tab[data-tab="demandes"]'); await p.waitForTimeout(500);
        ok('Pour moi rouvert : de nouveau sur « Tout » (0.86 : tout ce qui attend ta réponse ; les réponses des bots restent sous « Infos »)', await p.evaluate(() => document.querySelector('.ux-seg [aria-pressed="true"]').dataset.f === 'tout' && [...document.querySelectorAll('.pm-sec')].every((x) => x.id === 'pm-rep' ? x.hidden : !x.hidden))); }
      // 0.73.0 — B3-page-5-pont
      /* Pour moi en filtres, recherche, Équipe, Athéna sans accent, brief, langue, CSS du menu « Tout », page d'un proche */
      { const ctxF = async (init) => { const c = await b.newContext({...devices['iPhone 15 Pro Max']}); await c.addInitScript(PAUSE_INIT); if (init) await c.addInitScript(init); const q = await c.newPage(); q.on('pageerror', (e) => errs.push('0.70 : ' + e.message)); return q; };
        const filtre = (q, k) => q.evaluate((f) => document.querySelector('.ux-seg [data-f="' + f + '"]').click(), k).then(() => q.waitForTimeout(500));
        const etat = (q) => q.evaluate(() => {
          const vis = (id) => { const x = document.getElementById(id); return !!x && !x.hidden && !!x.offsetParent; }, nb = (id, sel) => { const x = document.getElementById(id); return x && !x.hidden ? x.querySelectorAll(sel).length : 0; };
          const chiffre = (f) => { const bt = document.querySelector('.ux-seg [data-f="' + f + '"]'), bb = bt && bt.querySelector('b'); return bb ? +bb.textContent : 0; };
          return {f: (document.querySelector('.ux-seg [aria-pressed="true"]') || {dataset: {}}).dataset.f, vis: ['pm-dec', 'pm-todo', 'pm-proj', 'pm-rep', 'pm-wait', 'pm-mail', 'pm-taches'].filter(vis),
            montres: nb('pm-dec', '.pm-list > *') + nb('pm-todo', '.pm-list > *') + nb('pm-proj', '.pm-list > *') + nb('pm-rep', '.pm-list > .pm-rep') + nb('pm-wait', '.cote-it') + nb('pm-mail', 'li.tri') + nb('pm-taches', '.card.item, .rec-it'),
            chiffres: {decider: chiffre('decider'), faire: chiffre('faire'), infos: chiffre('infos')}, vide: [...document.querySelectorAll('#view .empty')].filter((x) => !x.hidden && x.offsetParent).map((x) => x.textContent)}; });
        let q = await ctxF();
        ok('0.70 : la page se déclare en français (lecteur d’écran, césure)', await (async () => { await q.goto(base + '#demandes'); await q.waitForTimeout(2500); return q.evaluate(() => document.documentElement.lang === 'fr'); })());
        const e0 = {}; for (const k of ['decider', 'faire', 'infos']) { await filtre(q, k); e0[k] = await etat(q); }
        ok('0.70 : Pour moi : « En attente, plus tard, en rappel » n’apparaît que sous « À faire » (plus sous Décider ni Infos)', !e0.decider.vis.includes('pm-wait') && !e0.infos.vis.includes('pm-wait') && e0.faire.vis.includes('pm-wait') && e0.decider.vis.join() === 'pm-dec' && e0.infos.vis.join() === 'pm-rep', JSON.stringify([e0.decider.vis, e0.faire.vis, e0.infos.vis]));
        ok('0.70 : Pour moi : le chiffre de chaque filtre compte exactement ce qu’il montre (« À faire » : demandes, tâches, courrier, cartes de côté)', ['decider', 'faire', 'infos'].every((k) => e0[k].chiffres[k] === e0[k].montres && e0[k].montres > 0) && e0.faire.vis.includes('pm-taches') && e0.faire.vis.includes('pm-mail'), JSON.stringify(Object.fromEntries(Object.entries(e0).map(([k, v]) => [k, [v.chiffres[k], v.montres]]))));
        await filtre(q, 'decider'); await q.evaluate(() => { location.hash = '#voir-cote'; }); await q.waitForTimeout(1500);
        const vc = await q.evaluate(() => { const x = document.getElementById('pm-wait'), r = x && x.getBoundingClientRect(); return {f: document.querySelector('.ux-seg [aria-pressed="true"]').dataset.f, vis: !!x && !x.hidden, dans: !!r && r.bottom > 0 && r.top < innerHeight, hash: location.hash}; });
        ok('0.70 : « Voir » (#voir-cote, #voir-recent…) depuis Pour moi déjà filtré sur Décider : la liste entière revient et la section est à l’écran', vc.f === 'tout' && vc.vis && vc.dans && vc.hash === '#demandes', JSON.stringify(vc));
        /* recherche partout : une tâche s'ouvre dans Pour moi, centrée et mise en évidence */
        await q.goto(base + '#accueil'); await q.waitForTimeout(2000);
        await q.tap('#gs-btn'); await q.waitForTimeout(300); await q.fill('#gs-in', 'plombier'); await q.waitForTimeout(300);
        await q.evaluate(() => [...document.querySelectorAll('#gsearch .gs-grp')].find((x) => /^Mes tâches/.test(x.querySelector('h3').textContent)).querySelector('.gs-row').click()); await q.waitForTimeout(400);
        await jusqua(q, () => { const v = document.querySelector('[data-vise]'), r = v && v.getBoundingClientRect(); return !!v && r.top >= 60 && r.bottom <= innerHeight; }); await q.waitForTimeout(250);   /* le défilement en douceur est fini */
        const rt = await q.evaluate(() => { const v = document.querySelector('[data-vise]'), r = v && v.getBoundingClientRect(); return {hash: location.hash, f: (document.querySelector('.ux-seg [aria-pressed="true"]') || {dataset: {}}).dataset.f, dans: !!v && !!v.closest('#pm-taches') && /plombier/i.test(v.textContent) && r.top >= 60 && r.bottom <= innerHeight}; });
        ok('0.70 : recherche : une tâche touchée ouvre Pour moi (sur « Tout ») sur cette tâche, à l’écran (avant : Équipe › Demandes, sans la tâche)', rt.hash === '#demandes' && rt.f === 'tout' && rt.dans, JSON.stringify(rt));
        await q.tap('#gs-btn'); await q.waitForTimeout(300); await q.fill('#gs-in', 'suivi'); await q.waitForTimeout(300);
        ok('0.70 : recherche : « suivi » trouve la rubrique sous son nom d’aujourd’hui (« Équipe › Demandes »), plus « Suivi »', await q.evaluate(() => { const r = [...document.querySelectorAll('#gsearch .gs-grp')].find((x) => /^Rubriques/.test(x.querySelector('h3').textContent)); const t = r ? [...r.querySelectorAll('.gs-row')].map((x) => x.textContent) : []; return t.some((x) => /^Équipe › Demandes/.test(x)) && !t.some((x) => /^Suivi/.test(x)); }));
        await q.fill('#gs-in', 'budget'); await q.waitForTimeout(300);
        ok('0.70 : recherche : les rubriques Argent et Espaces se trouvent aussi (« budget » mène à Argent)', await q.evaluate(() => { const r = [...document.querySelectorAll('#gsearch .gs-grp')].find((x) => /^Rubriques/.test(x.querySelector('h3').textContent)); return !!r && [...r.querySelectorAll('.gs-row')].some((x) => /^Argent/.test(x.textContent)); }));
        await q.tap('#gsearch .gs-x'); await q.waitForTimeout(200);
        /* Équipe : les chiffres mènent où ils disent */
        await q.goto(base + '#equipe'); await q.waitForTimeout(2500);
        await q.evaluate(() => [...document.querySelectorAll('#view .stats .stat')].find((x) => /ordres? en cours/.test(x.textContent)).click()); await q.waitForTimeout(400);
        await jusqua(q, () => { const pn = [...document.querySelectorAll('#dir .panel')].find((x) => /^Tes ordres/.test((x.querySelector('h2') || {}).textContent || '')), r = pn && pn.getBoundingClientRect(); return location.hash === '#suivi' && !!r && r.top < innerHeight && r.bottom > 0; }); await q.waitForTimeout(250);   /* la page est arrivée et a défilé jusqu'au bloc */
        const so = await q.evaluate(() => { const pn = [...document.querySelectorAll('#dir .panel')].find((x) => /^Tes ordres/.test((x.querySelector('h2') || {}).textContent || '')), r = pn && pn.getBoundingClientRect(); return {f: document.querySelector('.ux-seg [aria-pressed="true"]').dataset.f, hash: location.hash, dans: !!r && r.top < innerHeight && r.bottom > 0}; });
        await filtre(q, 'bots');   /* Équipe garde son filtre : retour sur « Bots », où sont les chiffres */
        await q.waitForFunction(() => [...document.querySelectorAll('#view .stats .stat')].some((x) => /passages? cette semaine/.test(x.textContent)), null, {timeout: 8000}).catch(() => null);   /* le Journal est lu un peu après */
        const aPass = await q.evaluate(() => { const s = [...document.querySelectorAll('#view .stats .stat')].find((x) => /passages? cette semaine/.test(x.textContent)); if (s) s.click(); return !!s; }); await q.waitForTimeout(800);
        const sp = await q.evaluate(() => ({f: document.querySelector('.ux-seg [aria-pressed="true"]').dataset.f, cout: [...document.querySelectorAll('#view h2')].some((x) => /Coût de la semaine/.test(x.textContent))}));
        ok('0.70 : Équipe : « ordres en cours » ouvre Demandes sur « Tes ordres » ; « passages cette semaine » ouvre le filtre Coût', so.f === 'dem' && so.hash === '#suivi' && so.dans && aPass && sp.f === 'cout' && sp.cout, JSON.stringify([so, aPass, sp]));
        /* brief : « Voir dans Pour moi › » garde la police de son parent, comme avant (son ancien style de police, mal écrit, était ignoré : pas de
           changement visuel sans son accord) ; plus de style du menu « Tout » ; l'indicateur de la barre sous l'onglet allumé */
        const st = await q.evaluate(() => { const bt = document.createElement('button'); bt.className = 'bf-go'; bt.textContent = 'Voir dans Pour moi ›'; document.body.append(bt); const c = getComputedStyle(bt), bc = getComputedStyle(document.body), f = c.fontWeight + ' ' + c.fontSize, fb = bc.fontWeight + ' ' + bc.fontSize; bt.remove();
          let propre = 0; for (const sh of document.styleSheets) { try { for (const r of sh.cssRules) if (r.selectorText === '.bf-go' && !r.style.fontWeight && !r.style.fontSize && !r.style.font) propre++; } catch (e) { /* feuille externe */ } }
          let mort = 0; for (const sh of document.styleSheets) { try { for (const r of sh.cssRules) if (/all-sheet|all-panel|all-grid|all-close|fav-handle|fav-pick|is-elsewhere/.test(r.cssText)) mort++; } catch (e) { /* feuille externe */ } }
          const ind = document.querySelector('.fav-ind'), t = document.querySelector('.fav-row .tab[aria-current="page"]'), ri = ind && ind.getBoundingClientRect(), rt2 = t && t.getBoundingClientRect();
          return {f, fb, propre, mort, ind: !!ri && !!rt2 && Math.abs((ri.left + ri.width / 2) - (rt2.left + rt2.width / 2)) < 12 && getComputedStyle(ind).opacity === '1'}; });
        ok('0.70 : brief : « Voir dans Pour moi › » garde la police héritée, comme avant (pas de gras ni de 13,5 px) ; le style mort du menu « Tout » est retiré, la barre garde son indicateur', st.f === st.fb && st.propre === 1 && st.mort === 0 && st.ind, JSON.stringify(st));
        await q.context().close();
        /* un filtre vide le dit en une phrase (ici : aucune réponse de bot ces 3 derniers jours) */
        q = await ctxF(() => { let g; Object.defineProperty(window, '__G', {configurable: true, get: () => g, set: (v) => { (v['Canal'] || []).forEach((r, i) => { if (i) r[6] = ''; }); g = v; }}); });
        await q.goto(base + '#demandes'); await q.waitForTimeout(2500); await filtre(q, 'infos');
        const ev = await etat(q);
        ok('0.70 : Pour moi : un filtre vide (Infos sans réponse) le dit en une phrase, sans chiffre sur le filtre', ev.f === 'infos' && !ev.vis.length && ev.vide.length === 1 && /^Aucune réponse de tes bots ces 3 derniers jours\.$/.test(ev.vide[0]) && ev.chiffres.infos === 0, JSON.stringify(ev));
        await q.context().close();
        /* un bot qui écrit « Athena » sans accent dans État et Routines reste Athéna (plus de bot fantôme) */
        q = await ctxF(() => { let g; Object.defineProperty(window, '__G', {configurable: true, get: () => g, set: (v) => { ['État', 'Routines'].forEach((k) => (v[k] || []).forEach((r) => { if (r[0] === 'Athéna') r[0] = 'Athena'; })); g = v; }}); });
        await q.goto(base + '#equipe'); await q.waitForTimeout(3000);
        const at = await q.evaluate(() => [...document.querySelectorAll('.team .mate')].map((m) => ({n: m.querySelector('b').textContent, p: m.querySelector('.pill').textContent})));
        ok('0.70 : « Athena » sans accent dans Pilotage : toujours 7 bots, et la carte d’Athéna n’est plus « Pas encore dans Pilotage »', at.length === 7 && !at.some((x) => x.n === 'Athena') && at.some((x) => x.n === 'Athéna' && !/Pas encore dans Pilotage/.test(x.p)), JSON.stringify(at));
        await q.context().close();
        /* page d'un proche : « Envoyer » ne part qu'une fois, même touché deux fois sur un réseau lent */
        q = await ctxF(); let posts = 0;
        await q.route('**/api/invite/**', async (route) => { if (/\/api\/invite\/tache$/.test(route.request().url())) { posts++; await new Promise((z) => setTimeout(z, 1200)); return route.fulfill({status: 200, contentType: 'text/plain; charset=utf-8', body: 'Envoyée : il la voit tout de suite.'}); }
          return route.fulfill({status: 200, contentType: 'application/json', body: '{"taches":[]}'}); });
        await q.goto(base + 'invite/#cle=cle-essai-0123&pour=Sami'); await q.waitForTimeout(1200);
        await q.evaluate(() => document.querySelector('#form button[type=submit]').click()); await q.waitForTimeout(200);
        const vide = await q.evaluate(() => document.getElementById('msg').textContent);
        await q.fill('#texte', 'Acheter du pain'); await q.evaluate(() => { const bt = document.querySelector('#form button[type=submit]'); bt.click(); bt.click(); bt.click(); }); await q.waitForTimeout(300);
        const pendant = await q.evaluate(() => document.querySelector('#form button[type=submit]').disabled); await q.waitForTimeout(1800);
        const fin = await q.evaluate(() => ({msg: document.getElementById('msg').textContent, actif: !document.querySelector('#form button[type=submit]').disabled, texte: document.getElementById('texte').value}));
        ok('0.70 : page d’un proche : trois appuis rapides sur « Envoyer » = une seule tâche ; le bouton est grisé pendant l’envoi, puis revient ; vide, elle dit quoi faire', posts === 1 && pendant && fin.actif && /Envoyée/.test(fin.msg) && fin.texte === '' && /Écris d’abord la tâche/.test(vide), JSON.stringify({posts, pendant, fin, vide}));
        await q.context().close(); }
      await p.goto(base); await p.waitForTimeout(2500);
      /* 0.25.0, un seul Claude : l'orbe ouvre la discussion avec Claude (celle qui a ses données) ; plus de page vocale ni de « Conversation » en continu */
      await p.tap('.talk-slot .jv-btn'); await p.waitForTimeout(1000);
      ok('orbe : ouvre la discussion avec Claude, sans page vocale ni mode « Conversation »', await p.evaluate(() => !document.getElementById('chat').hidden && !document.querySelector('.jv') && !!document.querySelector('#chat .lire-toggle') && ![...document.querySelectorAll('#chat .chat-head button')].some((x) => /Conversation|Fil/.test(x.textContent)) && /Claude/.test(document.querySelector('#chat .chat-id b').textContent)));
      ok('orbe sans micro (maquette) : pas de bouton micro, le clavier de l\'iPhone est proposé', await p.evaluate(() => !document.getElementById('dict-btn') && /micro du clavier/.test((document.querySelector('#chat .dict-note') || {}).textContent || '')));
      await p.fill('#chat-in', 'Bonjour'); await p.tap('#chat .chat-row .btn.main'); await p.waitForTimeout(1500);
      ok('orbe : la question écrite part à Claude avec l\'heure, la météo, l\'agenda, les tâches, les sorties et les voyages', await p.evaluate(() => { const s = window.__samples[window.__samples.length - 1]; return [...document.querySelectorAll('#chat .msg.me')].some((m) => /Bonjour/.test(m.textContent)) && document.querySelectorAll('#chat .msg.them').length >= 2 && s && s.ctx.length === 6; }), JSON.stringify(await p.evaluate(() => (window.__samples[window.__samples.length - 1] || {}).ctx)));
      await p.tap('#chat .chat-head .icon-btn'); await p.waitForTimeout(300);
      /* 0.26.0 : Plutus (bot ajouté le 20/11/2026) et les bots à venir */
      { const q = await page('#equipe');
        const t0 = await q.evaluate(() => [...document.querySelectorAll('.team .mate')].map((m) => ({n: m.querySelector('b').textContent, t: m.querySelector('.mate-t').textContent, p: m.querySelector('.pill').textContent, neuf: m.classList.contains('is-new')})));
        const pl = t0.find((x) => x.n === 'Plutus');
        ok('Plutus : dans l\'équipe ; sans ligne dans Pilotage, sa carte le dit (« Pas encore dans Pilotage »), pas celles des autres', !!pl && pl.t === 'Générateur de revenus' && /Pas encore dans Pilotage/.test(pl.p) && pl.neuf && t0.filter((x) => x.neuf).length === 1, JSON.stringify(t0));
        await q.evaluate(() => [...document.querySelectorAll('.team .mate')].find((m) => m.querySelector('b').textContent === 'Plutus').click()); await q.waitForTimeout(900);
        const pg = await q.evaluate(() => { const n = document.getElementById('bot-new'); return {hero: document.querySelector('.hero-id').textContent, ex: /ex-Plutus/.test(document.querySelector('.hero-id').textContent), txt: n ? n.textContent : '', btn: n ? [...n.querySelectorAll('button')].map((b) => b.textContent) : []}; });
        ok('Plutus : sa page explique pourquoi rien ne remonte et donne la phrase à coller dans son chat (État, Routines, Sonnette, « Via chat », Journal, aucune donnée bancaire)', /dieu de la richesse/.test(pg.hero) && !pg.ex && ['onglet État', 'onglet Routines', 'Sonnette Plutus', '« Via chat »', 'onglet Journal', 'Aucune donnée bancaire'].every((k) => pg.txt.includes(k)) && pg.btn.some((b) => /Copier la phrase/.test(b)), JSON.stringify(pg).slice(0, 300));
        await q.screenshot({path: path.join(SH, 'plutus-a-brancher.png')});
        await q.context().close(); }
      { const q = await pageWith({newBots: true}, '#equipe');
        const t1 = await q.evaluate(() => [...document.querySelectorAll('.team .mate')].map((m) => ({n: m.querySelector('b').textContent, t: m.querySelector('.mate-t').textContent, p: m.querySelector('.pill').textContent, neuf: m.classList.contains('is-new')})));
        const pl = t1.find((x) => x.n === 'Plutus'), mi = t1.find((x) => x.n === 'Midas'), ir = t1.find((x) => x.n === 'Iris');
        ok('nouveaux bots : Plutus inscrit dans Pilotage n\'a plus l\'avis et sa question lui est attribuée (pas à Iris)', !!pl && !pl.neuf && /Te demande/.test(pl.p) && /Te demande · 8/.test(ir.p), JSON.stringify(t1));
        ok('nouveaux bots : un bot inconnu de la page mais présent dans État et Routines (« Midas ») rejoint l\'équipe seul ; un nom vu seulement dans le Canal (« Pegasus ») non', t1.length === 8 && !!mi && mi.t === 'Nouveau bot' && !mi.neuf && !t1.some((x) => x.n === 'Pegasus'), t1.map((x) => x.n).join(', '));
        await q.evaluate(() => [...document.querySelectorAll('.team .mate')].find((m) => m.querySelector('b').textContent === 'Plutus').click()); await q.waitForTimeout(900);
        const pg = await q.evaluate(() => ({neuf: !!document.getElementById('bot-new'), txt: document.getElementById('dir').textContent.replace(/\s+/g, ' ')}));
        ok('Plutus inscrit : sa page montre son dernier passage, ses routines et son fil du Canal', !pg.neuf && /Dernier passage\d{2}\/\d{2} · 08h05/.test(pg.txt) && /Point du matin · Lun-ven 8h/.test(pg.txt) && /Sonnette Plutus/.test(pg.txt) && /Piste freelance/.test(pg.txt), pg.txt.slice(0, 300));
        await q.screenshot({path: path.join(SH, 'plutus-inscrit.png')});
        await q.goto(base + '#demandes'); await q.waitForTimeout(1500);
        const pm = await q.evaluate(() => [...document.querySelectorAll('.pm-card')].filter((c) => /freelance/i.test(c.textContent)).map((c) => c.querySelector('.pm-who').textContent));
        ok('Plutus : sa question arrive dans « Pour moi » sous son nom', pm.length === 1 && /^Plutus/.test(pm[0]), JSON.stringify(pm));
        await q.tap('#gs-btn'); await q.waitForTimeout(300); await q.fill('#gs-in', 'revenus'); await q.waitForTimeout(300);
        ok('Plutus : la recherche trouve ce qu\'il a répondu', await q.evaluate(() => [...document.querySelectorAll('#gsearch .gs-row')].some((r) => /Plutus/.test(r.textContent))));
        await q.tap('#gsearch .gs-x'); await q.tap('.talk-slot .jv-btn'); await q.waitForTimeout(800); await q.fill('#chat-in', 'Où en est Plutus ?'); await q.tap('#chat .chat-row .btn.main'); await q.waitForTimeout(1500);
        ok('Plutus : Claude reçoit la vraie liste de l\'équipe (Plutus et Midas compris)', await q.evaluate(() => { const s = window.__samples[window.__samples.length - 1]; return /Argus, Plutus, Midas\)/.test(s.first); }), await q.evaluate(() => (window.__samples[window.__samples.length - 1] || {}).first));
        await q.context().close(); }
    });
    await seg(3, async () => {
      { const ctxR = await b.newContext({...devices['iPhone 15 Pro Max'], reducedMotion: 'reduce'}); const q = await ctxR.newPage(); await q.goto(base + '#espaces'); await q.waitForTimeout(2500);
        await q.evaluate(() => document.querySelector('.esp-tile[data-go="achats"]').click()); await q.waitForTimeout(40);
        ok('fluidité : « réduire les animations » de l’iPhone respecté (aucun calque, aucun glissé)', await q.evaluate(() => !document.querySelector('.ux-ghost') && !document.querySelector('#view .view-in.ux-in'))); await ctxR.close(); }
    });
    await seg(4, async () => {
      /* la dictée d'une question (fausse reconnaissance de l'iPhone) : l'orbe écoute, la phrase arrive dans le champ, rien ne part sans « Envoyer » */
      { const q = await pageWith({ear: 'ok', tts: 'ok'}, '');
        await q.tap('.talk-slot .jv-btn'); await q.waitForTimeout(500);
        const ecoute = await q.evaluate(() => ({strip: !!document.querySelector('#chat .dict-strip'), txt: (document.querySelector('#chat .dict-txt') || {}).textContent, on: (document.getElementById('dict-btn') || {className: ''}).className.includes('is-on'), sugg: !!document.querySelector('#chat .chat-form .sugg')}));
        ok('dictée : l\'orbe ouvre Claude et écoute tout de suite (bandeau « Je t\'écoute », micro allumé)', ecoute.strip && /écoute/.test(ecoute.txt) && ecoute.on && !ecoute.sugg, JSON.stringify(ecoute));
        await q.evaluate(() => window.__say.push("qu'est-ce que j'ai demain")); await q.waitForTimeout(1300);
        const pret = await q.evaluate(() => ({v: document.getElementById('chat-in').value, note: (document.querySelector('#chat .dict-note') || {}).textContent, strip: !!document.querySelector('#chat .dict-strip'), moi: document.querySelectorAll('#chat .msg.me').length}));
        ok('dictée : la phrase arrive dans le champ, à relire ; rien ne part tout seul', pret.v === "Qu'est-ce que j'ai demain" && /Relis/.test(pret.note || '') && !pret.strip && pret.moi === 0, JSON.stringify(pret));
        await q.screenshot({path: path.join(SH, 'dictee.png')});
        await q.tap('#chat .lire-toggle'); await q.waitForTimeout(200);
        await q.tap('#chat .chat-row .btn.main'); await q.waitForTimeout(1800);
        const lu = await q.evaluate(() => ({moi: [...document.querySelectorAll('#chat .msg.me')].map((m) => m.textContent), voix: window.__voice.slice(), lire: localStorage.getItem('jarvis.lire'), press: document.querySelector('#chat .lire-toggle').getAttribute('aria-pressed')}));
        ok('lecture : « Lecture : oui » retenu, la réponse est lue à voix haute sans autre appui', lu.moi.length === 1 && lu.lire === 'oui' && lu.press === 'true' && lu.voix.some((x) => /^claude:fr:Voici ma réponse/.test(x)), JSON.stringify(lu));
        /* « j'ai fini » d'un appui, puis annuler */
        await q.tap('#dict-btn'); await q.waitForTimeout(400);
        await q.tap('#chat .dict-no'); await q.waitForTimeout(800); await q.evaluate(() => window.__say.push('phrase dite après « Annuler » : elle ne doit pas arriver')); await q.waitForTimeout(700);
        ok('dictée : « Annuler » referme le micro sans rien écrire', await q.evaluate(() => !document.querySelector('#chat .dict-strip') && !document.getElementById('dict-btn').className.includes('is-on') && window.__ear.includes('abort') && document.getElementById('chat-in').value === ''), JSON.stringify(await q.evaluate(() => [document.getElementById('chat-in').value, window.__ear])));
        await q.context().close(); }
    });
    await seg(5, async () => {
      /* 0.28.0 : un événement sur plusieurs jours (formulaire « Jusqu'au », affichage sur chaque jour, lecture de l'agenda Google) */
      { const q = await page('#agenda'); const isoN = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
        await q.evaluate(() => [...document.querySelectorAll('button')].find((x) => /Nouvel événement important/.test(x.textContent)).click()); await q.waitForTimeout(600);
        await q.fill('.ev-form input[type=text]', 'Visite des grands-parents'); await q.fill('.ev-form input[type=date]:not(.ev-fin)', isoN(2)); await q.fill('.ev-form input[type=time]', '10:00');
        await q.fill('.ev-form .ev-fin', isoN(1)); await q.waitForTimeout(150); const avantDebut = await q.evaluate(() => ({note: document.querySelector('.ev-fin-note').textContent, bad: document.querySelector('.ev-fin-note').classList.contains('is-bad')}));
        await q.evaluate(() => document.querySelector('.ev-form button[type=submit]').click()); await q.waitForTimeout(300); const refuse = await q.evaluate(() => !!document.querySelector('.ev-form'));
        await q.fill('.ev-form .ev-fin', isoN(4)); await q.waitForTimeout(150);
        const f = await q.evaluate(() => ({note: document.querySelector('.ev-fin-note').textContent, heure: document.querySelector('.ev-form input[type=time]').disabled, hv: document.querySelector('.ev-form input[type=time]').value}));
        ok('plusieurs jours : « Jusqu\'au » dans le formulaire ; une fin avant le début est refusée ; avec une fin, 3 jours en journées entières (l\'heure ne sert plus)', /avant le début/.test(avantDebut.note) && avantDebut.bad && refuse && /^3 jours, en journées entières/.test(f.note) && f.heure && f.hv === '', JSON.stringify([avantDebut, refuse, f]));
        await q.screenshot({path: path.join(SH, 'plusieurs-jours-formulaire.png')});
        await q.evaluate(() => document.querySelector('.ev-form button[type=submit]').click()); await q.waitForTimeout(1000);
        const vue = () => q.evaluate(() => ({liste: [...document.querySelectorAll('.ech-date.is-multi')].map((x) => x.textContent), mois: [...document.querySelectorAll('.mlist .dl-row')].map((x) => x.textContent).filter((t) => /grands-parents/.test(t)), toast: (document.getElementById('toasts') || {}).textContent || ''}));
        /* 28/11/2026 : en fin de mois, l'événement (de J+2 à J+4) déborde sur le mois suivant : le mois affiché ne montre que ses jours à lui (ce banc échouait depuis le 27, puis s'arrêtait net le 28) */
        const DM = [2, 3, 4].filter((n) => isoN(n).slice(0, 7) === isoN(0).slice(0, 7)).length;
        const a1 = await vue();
        ok('plusieurs jours : l\'événement est listé avec sa période et apparaît sur chacun de ses jours du mois affiché (les trois, hors fin de mois)', a1.liste.length === 1 && /au .+3 jours/.test(a1.liste[0]) && a1.mois.length === DM && (!DM || (/jour 1\/3/.test(a1.mois[0]) && new RegExp('jour ' + DM + '/3').test(a1.mois[DM - 1]))) && / du .+ au /.test(a1.toast), JSON.stringify(a1));
        await q.waitForTimeout(7000);   /* les 5 secondes d'annulation passées : l'événement part dans l'agenda (faux), puis est relu */
        const ev = await q.evaluate(() => (window.__calls || []).filter((c) => c.tool === 'create_event').map((c) => c.input).pop()), a2 = await vue();
        ok('plusieurs jours : écrit dans l\'agenda en journées entières, fin au lendemain du dernier jour (règle de Google), et relu sur ses trois jours', !!ev && ev.allDay === true && ev.startTime.slice(0, 10) === isoN(2) && ev.endTime.slice(0, 10) === isoN(5) && a2.mois.length === DM && a2.liste.length === 1, JSON.stringify([ev, a2]));
        await q.evaluate(() => { const l = [...document.querySelectorAll('.mlist .dl-row')].filter((x) => /grands-parents/.test(x.textContent)), c = l[1] || l[0] || (document.querySelector('.ech-date.is-multi') || document.body).closest('button, .dl-row, li, article') || document.querySelector('.ech-date.is-multi'); if (c) c.click(); }); await q.waitForTimeout(700);
        /* 30/11/2026 : les deux ou trois derniers jours du mois, l'événement (J+2 à J+4) est tout entier dans le mois suivant : aucune ligne à toucher dans le mois affiché (ce contrôle échouait alors chaque fin de mois, sans défaut de la page) ; il est vérifié tous les autres jours */
        ok('plusieurs jours : la feuille donne la période entière (du … au …, 3 jours)' + (DM ? '' : ' [fin de mois : événement hors du mois affiché, non vérifié aujourd’hui]'), !DM || await q.evaluate(() => /Du .+ au .+ · 3 jours, journées entières/.test(document.getElementById('sheet').textContent)));
        await q.screenshot({path: path.join(SH, 'plusieurs-jours.png')});
        await q.context().close(); }
    });
    await seg(6, async () => {
      { const q = await pageWith({multi: true}, '#agenda');
        const m = await q.evaluate(() => { const rows = [...document.querySelectorAll('.mlist .dl-row')].map((x) => x.textContent); const k = (t) => rows.filter((r) => r.indexOf(t) >= 0); return {cousins: k('Vacances chez les cousins'), salon: k('Salon professionnel'), soir: k('Soirée théâtre'), stage: k('Stage déjà commencé'), multi: [...document.querySelectorAll('.ech-date.is-multi')].length}; });
        const fin = new Date(); fin.setDate(fin.getDate() + 13); const memeMois = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.getMonth() === new Date().getMonth(); };
        ok('plusieurs jours : un événement de l\'agenda Google sur 3 journées entières est lu sur 3 jours (pas 4), un événement à heures sur deux jours aussi ; une soirée qui finit à minuit reste sur un jour', (!memeMois(3) || m.cousins.length === 3) && (!memeMois(11) || m.salon.length === 2) && (!memeMois(12) || (m.soir.length === 1 && /20h00/.test(m.soir[0]))) && m.multi >= 3, JSON.stringify(m));
        await q.goto(base + '#accueil'); await q.waitForTimeout(1200);
        const h1 = await q.evaluate(() => ({jour: (document.querySelector('.tl-day') || {}).textContent || '', suite: [...document.querySelectorAll('.hm-row')].map((r) => r.textContent).filter((t) => /cousins/.test(t))}));
        ok('plusieurs jours : l\'accueil montre aujourd\'hui un événement déjà commencé (« jusqu\'à … ») et annonce la période de celui qui arrive', /Stage déjà commencé \(jusqu'à /.test(h1.jour) && h1.suite.length === 1 && /jusqu'à .+3 jours/.test(h1.suite[0]), JSON.stringify(h1));
        await q.context().close(); }
    });
    await seg(7, async () => {
      /* 0.25.0 : la recherche partout (loupe de l'en-tête), dans ce que la page a déjà lu */
      { const q = await page('#accueil');
        await q.tap('#gs-btn'); await q.waitForTimeout(300); await q.fill('#gs-in', 'notaire'); await q.waitForTimeout(300);
        const r1 = await q.evaluate(() => ({rows: [...document.querySelectorAll('#gsearch .gs-grp .gs-row')].map((r) => r.textContent), grp: [...document.querySelectorAll('#gsearch .gs-grp h3')].map((x) => x.firstChild.textContent), mark: !!document.querySelector('#gsearch .gs-row mark'), pap: !!document.querySelector('#gsearch .gs-pap')}));
        ok('recherche : « notaire » trouve le rendez-vous une seule fois, surligné, avec le lien vers les papiers', r1.rows.length === 1 && /notaire/i.test(r1.rows[0]) && r1.grp[0] === 'Agenda et échéances' && r1.mark && r1.pap, JSON.stringify(r1));
        await q.fill('#gs-in', 'robot'); await q.waitForTimeout(300);
        const r2 = await q.evaluate(() => [...document.querySelectorAll('#gsearch .gs-grp h3')].map((x) => x.firstChild.textContent));
        ok('recherche : « robot » ressort dans plusieurs rubriques (Pour moi, Achats, échanges avec les bots…)', ['Pour moi', 'Achats', 'Échanges avec les bots'].every((g) => r2.includes(g)), r2.join(' | '));
        await q.screenshot({path: path.join(SH, 'recherche.png')});
        await q.evaluate(() => [...document.querySelectorAll('#gsearch .gs-grp')].find((g) => /^Achats/.test(g.querySelector('h3').textContent)).querySelector('.gs-row').click()); await q.waitForTimeout(700);
        ok('recherche : un appui ouvre l\'élément là où il vit (la fiche de l\'achat)', await q.evaluate(() => document.getElementById('gsearch').hidden && location.hash === '#achats' && /Robot Alpha/.test(document.getElementById('dir').textContent) && /Tous les achats/.test(document.getElementById('dir').textContent)), await q.evaluate(() => location.hash));
        await q.tap('#gs-btn'); await q.waitForTimeout(300); await q.fill('#gs-in', 'passeport'); await q.waitForTimeout(300);
        await q.evaluate(() => document.querySelector('#gsearch .gs-pap').click()); await q.waitForTimeout(900);
        ok('recherche : « dans mes papiers » ouvre Papiers avec le mot déjà cherché', await q.evaluate(() => location.hash === '#papiers' && (document.querySelector('.pap-search') || {}).value === 'passeport'));
        await q.tap('#gs-btn'); await q.waitForTimeout(300); await q.fill('#gs-in', 'zzzqqq'); await q.waitForTimeout(300);
        ok('recherche : rien trouvé est dit clairement, « Fermer » referme', await q.evaluate(() => /Rien pour « zzzqqq »/.test(document.getElementById('gs-res').textContent)) && await (async () => { await q.tap('#gsearch .gs-x'); await q.waitForTimeout(200); return q.evaluate(() => document.getElementById('gsearch').hidden); })());
        await q.context().close(); }
    });
    await seg(8, async () => {
      /* 0.25.0 : « Pour moi », une par une */
      { const q = await page('#demandes');
        const top = await q.evaluate(() => { const b = document.getElementById('fc-start'), r = b && b.getBoundingClientRect(); return {btn: !!b, y: r ? r.bottom : 9999, banner: !!document.querySelector('#dir .view-in > .pause-b'), vh: innerHeight}; });
        ok('Pour moi : « Traiter une par une » visible dès l\'ouverture, sans le grand cadre de pause au-dessus', top.btn && top.y < top.vh * 0.5 && !top.banner, JSON.stringify(top));
        await q.tap('#fc-start'); await q.waitForTimeout(500);
        const st = () => q.evaluate(() => ({count: (document.querySelector('.fc-count') || {}).textContent, done: (document.querySelector('.fc-done') || {}).textContent, cards: document.querySelectorAll('.fc-view .card, .fc-view article').length, t: (document.querySelector('.fc-view .pm-title') || {}).textContent, prog: (document.querySelector('.fc-prog i') || {style: {}}).style.width, badge: (document.querySelector('.tab[data-tab="demandes"] .badge') || {}).textContent}));
        const a0 = await st(), n0 = +a0.count.split(' sur ')[1];
        ok('une par une : une seule demande à l\'écran, « 1 sur N », la barre du bas reste', /^1 sur \d+$/.test(a0.count) && n0 >= 10 && await q.evaluate(() => document.querySelectorAll('.fc-view .fc-card, .fc-view > .card, .fc-view > article').length === 1 && !!document.querySelector('.fav-bar') && !document.getElementById('fc-start')), JSON.stringify(a0));
        for (let i = 0; i < 3; i++) { await q.tap('.fc-nav .btn:last-child'); await q.waitForTimeout(300); }
        const a1 = await st();
        ok('une par une : « Passer » avance sans rien écrire (4 sur N, rien de traité)', a1.count === '4 sur ' + n0 && !a1.done && a1.badge === a0.badge, JSON.stringify(a1));
        await q.evaluate(() => [...document.querySelectorAll('.fc-view .pm-tile')].find((x) => /^Oui/.test(x.textContent)).click()); await q.waitForTimeout(900);
        const a2 = await st();
        ok('une par une : après une réponse, la suivante prend la place (4 sur N-1, « 1 traitée »), sans feuille « Et ensuite ? », avec « Annuler »', a2.count === '4 sur ' + (n0 - 1) && /^1 traitée$/.test(a2.done) && a2.t !== a1.t && await q.evaluate(() => document.getElementById('sheet').hidden && [...document.querySelectorAll('.toast button')].some((b) => /Annuler/.test(b.textContent))), JSON.stringify([a1.t, a2]));
        await q.screenshot({path: path.join(SH, 'une-par-une.png')});
        await q.tap('.fc-nav .btn:first-child'); await q.waitForTimeout(300);
        ok('une par une : « Précédente » revient en arrière', (await st()).count === '3 sur ' + (n0 - 1));
        for (let i = 0; i < n0 + 2; i++) { const more = await q.evaluate(() => { const b = document.querySelector('.fc-nav .btn:last-child'); if (b) b.click(); return !!b; }); if (!more) break; await q.waitForTimeout(100); }
        ok('une par une : au bout de la liste, le bilan (traitées, restantes) et le retour à la liste', await q.evaluate(() => /Tu as fait le tour/.test(document.querySelector('.fc-end').textContent) && /1 demande traitée/.test(document.querySelector('.fc-end').textContent)));
        await q.evaluate(() => [...document.querySelectorAll('.fc-end button')].find((b) => /Revenir/.test(b.textContent)).click()); await q.waitForTimeout(400);
        ok('une par une : retour à toute la liste', await q.evaluate(() => !document.querySelector('.fc-view') && !!document.getElementById('fc-start') && !!document.getElementById('pm-dec')));
        await q.tap('#fc-start'); await q.waitForTimeout(300); await q.tap('.fav-row .tab[data-tab="agenda"]'); await q.waitForTimeout(500); await q.tap('.fav-row .tab[data-tab="demandes"]'); await q.waitForTimeout(500);
        ok('une par une : changer de rubrique referme le mode (au retour, toute la liste)', await q.evaluate(() => !document.querySelector('.fc-view') && !!document.getElementById('fc-start')));
        await q.context().close(); }
    });
    await seg(9, async () => {
      { const q = await page('#agenda');
        ok('agenda : le rendez-vous écrit aussi dans Échéances n\'est listé qu\'une fois dans le mois, avec le bot qui le suit', await q.evaluate(() => { const rows = [...document.querySelectorAll('#dir .mlist .dl-row')].filter((r) => /notaire/i.test(r.textContent)), j6 = new Date(); j6.setDate(j6.getDate() + 6);
          if (j6.getMonth() !== new Date().getMonth()) return rows.length === 0;   /* 28/11/2026 : le rendez-vous d'exemple est à J+6 ; à partir du 25, il tombe le mois suivant : le mois affiché ne le liste pas (ce contrôle échouait chaque fin de mois) */
          return rows.length === 1 && /14h30/.test(rows[0].textContent) && /Iris/.test(rows[0].textContent); }));
        await q.context().close(); }
    });
    await seg(10, async () => {
      /* agenda plus vivant (16/11/2026) */
      p = await page('#agenda');
      ok('agenda : carte « Aujourd\'hui » (date, présence, événements du jour)', await p.evaluate(() => { const c = document.querySelector('.agt'); return !!c && c.querySelector('.agt-date b').textContent === String(new Date().getDate()) && /Télétravail/.test(c.querySelector('.agt-pr').textContent) && c.querySelectorAll('.agt-row').length >= 2; }));
      ok('agenda : « Maintenant » placé entre les heures du jour', await p.evaluate(() => { const l = [...document.querySelectorAll('.agt-list > *')]; const i = l.findIndex((x) => x.classList.contains('agt-now')); return i >= 0 && l.slice(0, i).every((x) => !x.querySelector('.agt-t.is-day')); }));
      ok('agenda : bande des 7 prochains jours, week-end teinté', await p.evaluate(() => document.querySelectorAll('.agw-d').length === 7 && document.querySelectorAll('.agw-d.is-we').length === 2 && document.querySelectorAll('.agw-dots i').length > 0));
      ok('agenda : légende repliée par défaut', await p.evaluate(() => { const d = document.querySelector('.lg-fold'); return !!d && !d.open && /Légende et filtres/.test(d.querySelector('summary').textContent); }));
      ok('agenda : grille en couleurs vives, aujourd\'hui en dégradé', await p.evaluate(() => { const dark = ['#0f766e', '#6d28d9', '#be185d', '#1d4ed8', '#b45309', '#b91c1c']; const ics = [...document.querySelectorAll('.mgrid .mg-ic[style]')]; const t = document.querySelector('.mgrid .mg-d.is-today'); const reste = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate() - new Date().getDate();   /* 30/11/2026 : en fin de mois, les événements d'essai (à J+n) sont dans le mois suivant : la grille peut n'avoir aucune pastille */
        return (ics.length > 0 || reste < 3) && ics.every((x) => !dark.some((c) => x.getAttribute('style').includes(c))) && !!t && /gradient/.test(getComputedStyle(t).backgroundImage); }));
      ok('agenda : liste du mois avec une barre de couleur par type', await p.evaluate(() => { const r = [...document.querySelectorAll('.mrow .dl-row')]; return r.length > 0 && r.every((x) => /--kc:/.test(x.getAttribute('style') || '')); }));
      await p.screenshot({path: path.join(SH, 'agenda.png')});
      await p.tap('.agw-d'); await p.waitForTimeout(700);
      ok('agenda : un appui sur un jour de la bande ouvre ce jour', await p.evaluate(() => { const s = document.getElementById('sheet'); const d = new Date(); d.setDate(d.getDate() + 1); return !!s && !s.hidden && s.textContent.includes(d.toLocaleDateString('fr-FR', {weekday: 'long', day: 'numeric', month: 'long'})) && /Télétravail/.test(s.textContent); }));
      await p.evaluate(() => { if (typeof closeSheet === 'function') closeSheet(true); });
    });
    await seg(11, async () => {
      p = await page('#agenda');
      await p.evaluate(() => { document.querySelector('.lg-fold summary').click(); }); await p.waitForTimeout(300);
      await p.evaluate(() => document.querySelector('.lg-chip').click()); await p.waitForTimeout(500);
      ok('agenda : un filtre garde la légende ouverte et s\'affiche', await p.evaluate(() => { const d = document.querySelector('.lg-fold'); return d.open && !!d.querySelector('.lg-on') && document.querySelectorAll('.mg-d.is-dim').length > 0; }));
    });
    await seg(12, async () => {
      p = await page('#agenda');
      await p.evaluate(() => [...document.querySelectorAll('.seg button')].find((b) => b.textContent === 'Année').click()); await p.waitForTimeout(500);
      ok('agenda : vue Année inchangée (petites cases sans fond)', await p.evaluate(() => { const c = document.querySelector('.mini .mg-d:not(.is-today):not(.has)'); return !!c && getComputedStyle(c).backgroundImage === 'none' && parseFloat(getComputedStyle(c).minHeight || '0') === 0; }));
    });
    await seg(13, async () => {
      /* achats */
      p = await page('#achats');
      ok('achats : mini-courbes, « Suivre un produit », « Ne plus suivre »', await p.evaluate(() => document.querySelectorAll('.pc').length > 0 && !!document.querySelector('.shop-add') && document.querySelectorAll('.fam-stop .btn').length > 0));
      await p.tap('.fam.is-big .fam-hit'); await p.waitForTimeout(800);
      ok('fiche achat : courbe complète avec seuils', await p.evaluate(() => !!document.querySelector('.pc.is-big') && document.querySelectorAll('.pc-lab').length >= 2));
    });
    await seg(14, async () => {
      /* voyages, sorties */
      p = await page('#voyages');
      ok('voyages : carte d\'embarquement', await p.evaluate(() => document.querySelectorAll('.vp-codes').length > 0));
    });
    await seg(15, async () => {
      p = await page('#sorties');
      ok('sorties : tuiles de date', await p.evaluate(() => document.querySelectorAll('.sor-date').length > 0));
      /* 18/11/2026 (retour du propriétaire) : « À faire » sans les sorties passées, filtre « Expirées » ; pastille à texte long dans sa forme */
      ok('sorties : « À faire » ne compte pas les expirées, filtre « Expirées » à part', await p.evaluate(() => { const seg = [...document.querySelectorAll('.seg button')].map((x) => x.textContent); return seg[0] === 'À faire (3)' && seg[1] === 'Expirées (2)' && ![...document.querySelectorAll('.sor')].some((x) => x.classList.contains('is-exp')); }), await p.evaluate(() => [...document.querySelectorAll('.seg button')].map((x) => x.textContent).join(', ')));
      ok('sorties : texte long d\'une pastille sur plusieurs lignes, dans sa forme (coins de 13 px) et dans la carte', await p.evaluate(() => { const ch = [...document.querySelectorAll('.sor-chip')], tall = ch.filter((c) => c.getBoundingClientRect().height > 30); return tall.length >= 1 && ch.every((c) => c.scrollWidth <= c.clientWidth + 1 && c.getBoundingClientRect().right <= c.closest('.sor-in').getBoundingClientRect().right && getComputedStyle(c).borderTopLeftRadius === '13px'); }));
      await p.evaluate(() => [...document.querySelectorAll('.seg button')].find((x) => /^Expirées/.test(x.textContent)).click()); await p.waitForTimeout(500);
      ok('sorties : filtre « Expirées » : les 2 sorties passées, rien d\'autre', await p.evaluate(() => { const c = [...document.querySelectorAll('.sor')]; return c.length === 2 && c.every((x) => x.classList.contains('is-exp')); }));
    });
    await seg(16, async () => {
      /* suivi, demandes, équipe : rien de perdu de l'ancien accueil */
      p = await page('#suivi');
      ok('suivi : en cours chez tes bots, avec étapes', await p.evaluate(() => !!document.querySelector('.pend-x .track')));
    });
    await seg(17, async () => {
      p = await page('#demandes');
      ok('demandes : réponses reçues dans « À décider », courrier arrivé replié dans « Courrier à trier »', await p.evaluate(() => /Réponse reçue/.test((document.getElementById('pm-dec') || {}).textContent || '') && [...document.querySelectorAll('details.pm-sec')].some((x) => /Courrier à trier/.test(x.querySelector('summary').textContent) && /Arrivés depuis/.test(x.textContent))));
      /* 18/11/2026 (retour du propriétaire : « cet onglet est très mal fait ») : résumé, sections, cartes illustrées, historique parti dans Suivi */
      ok('Pour moi : résumé, « À décider » et « À faire », plus d\'historique du Canal ni de paragraphe d\'explication', await p.evaluate(() => !!document.querySelector('.pm-sum') && !!document.getElementById('pm-dec') && !!document.getElementById('pm-todo') && !document.querySelector('#dir .hist-panel') && !document.querySelector('#dir p.lead')));
      ok('CRA (oui attendu, texte vide dans À toi) : la demande lue dans le Canal, « Oui depuis JARVIS » (Charte, section 7), sa semaine', await p.evaluate(() => { const c = [...document.querySelectorAll('.pm-card')].find((x) => x.querySelector('.pm-title').textContent === 'CRA client'); return !!c && /Soumettre le CRA client/.test(c.textContent) && !!c.querySelector('.week') && [...c.querySelectorAll('.pm-row .btn')].some((b) => /^Oui depuis JARVIS/.test(b.textContent)); }));
      ok('Pour moi : chaque demande a son image (mail, semaine, oui/non, choix, étapes ou échéancier)', await p.evaluate(() => { const c = [...document.querySelectorAll('.pm-card')]; const kinds = new Set(c.flatMap((x) => [...x.querySelectorAll('.pm-viz > *')].map((v) => v.classList[0] || v.className))); return c.length >= 8 && ['pm-mail', 'pm-yn', 'pm-opts', 'pm-tl'].every((k) => kinds.has(k)) && c.filter((x) => x.querySelector('.pm-viz')).length >= c.length * 0.7; }), await p.evaluate(() => [...document.querySelectorAll('.pm-card')].map((x) => x.querySelector('.pm-title').textContent + ':' + [...x.querySelectorAll('.pm-viz > *')].map((v) => v.classList[0] || v.className).join('+')).join(' | ')));
      /* 18/11/2026 (retour du propriétaire, choix QCM « Court, selon la demande ») : feuille d'une demande raccourcie, « Revérifie » selon le sujet */
      { await p.evaluate(() => document.querySelectorAll('#toasts .toast').forEach((t) => t.remove()));
        await p.evaluate(() => { const c = [...document.querySelectorAll('article')].find((x) => /Date du bail/.test(x.textContent) && /Plus…|Ouvrir ›/.test(x.textContent)); [...c.querySelectorAll('button')].find((x) => /^(Plus…|Ouvrir ›)$/.test(x.textContent.trim())).click(); }); await p.waitForTimeout(900);
        const f = await p.evaluate(() => ({vis: [...document.querySelectorAll('#sheet .sheet-actions > div:not(.sa-more) .btn')].map((x) => x.firstChild.textContent.trim()), more: [...document.querySelectorAll('#sheet .sa-more .btn')].map((x) => x.firstChild.textContent.trim()), sum: (document.querySelector('#sheet .sa-more summary') || {}).textContent || '', open: (document.querySelector('#sheet .sa-more') || {}).open, txt: document.getElementById('sheet').textContent, inp: !!document.querySelector('#sheet .free-row')}));
        ok('demande : 3 réponses en haut (C\'est fait, Revérifie dans mes papiers, Plus tard), le reste replié', f.vis.join('|') === "C'est fait|Revérifie dans mes papiers|Plus tard" && f.open === false && f.sum === 'Autres réponses (5)' && ['Prépare-moi tout', 'Non, pas besoin', 'Non, plutôt…', 'Revérifie dans mes mails', 'Confier à un autre bot'].every((x) => f.more.includes(x)), JSON.stringify(f.vis) + ' / ' + JSON.stringify(f.more));
        ok('demande : sans doublons (ni « Explique-moi », ni « Autre chose ? », ni « Écrire à Iris ») ; second avis et discussion de Claude gardés', !/Explique-moi|Écrire à Iris/.test(f.txt) && !f.inp && /Un second avis de Claude|Aide à la décision/.test(f.txt) && /Discuter avec Claude/.test(f.txt));
        const n0 = await p.evaluate(() => document.querySelectorAll('#toasts .toast').length);
        await p.evaluate(() => [...document.querySelectorAll('#sheet .sheet-actions .btn')].find((x) => /^Revérifie dans mes papiers/.test(x.textContent)).click()); await p.waitForTimeout(700);
        const ts = await p.evaluate(() => [...document.querySelectorAll('#toasts .toast')].map((x) => x.textContent).join(' || '));
        ok('demande : « Revérifie dans mes papiers » (maquette) explique ce que fait le serveur, rien n\'est écrit dans le Canal', /Revérification \(maquette\)/.test(ts) && /écrit à Iris et la sonne/.test(ts) && !/Dans 5 s/.test(ts) && await p.evaluate(() => document.getElementById('sheet').hidden), ts.slice(0, 200));
        await p.evaluate(() => { const c = [...document.querySelectorAll('article')].find((x) => /Dates du voyage/.test(x.textContent) && /Plus…|Ouvrir ›/.test(x.textContent)); [...c.querySelectorAll('button')].find((x) => /^(Plus…|Ouvrir ›)$/.test(x.textContent.trim())).click(); }); await p.waitForTimeout(900);
        const g = await p.evaluate(() => [...document.querySelectorAll('#sheet .sheet-actions > div:not(.sa-more) .btn')].map((x) => x.firstChild.textContent.trim()).join('|'));
        ok('demande : sujet sans papier ni mail (dates du voyage) : pas de « Revérifie » en haut', !/Revérifie/.test(g) && /^Répondre à Ulysse/.test(g), g);
        await p.evaluate(() => document.querySelector('#sheet .sheet-close').click()); await p.waitForTimeout(400); }
      /* 18/11/2026 (retour du propriétaire) : brouillon et demande du même sujet = une seule carte avec son historique ; envoi = dossier à jour, ligne et sonnette pour Iris */
      { const open = async (re) => { await p.evaluate((src) => { document.querySelectorAll('#toasts .toast').forEach((t) => t.remove()); const c = [...document.querySelectorAll('article')].find((x) => new RegExp(src).test(x.textContent) && /Plus…|Ouvrir ›/.test(x.textContent)); [...c.querySelectorAll('button')].find((x) => /^(Plus…|Ouvrir ›)$/.test(x.textContent.trim())).click(); }, re); await p.waitForTimeout(900); };
        const vis = () => p.evaluate(() => [...document.querySelectorAll('#sheet .sheet-actions > div:not(.sa-more) .btn')].map((x) => x.firstChild.textContent.trim()));
        const close = () => p.evaluate(() => { const b = document.querySelector('#sheet .sheet-close'); if (b) b.click(); }).then(() => p.waitForTimeout(400));
        ok('brouillon lié : il quitte « Brouillons prêts à partir » (lien par l\'objet du fil et le n° de ticket)', await p.evaluate(() => ![...document.querySelectorAll('article')].some((x) => /Brouillon prêt/.test(x.textContent) && /4521/.test(x.textContent))));
        await open('Résiliation StreamPlus');
        const f = await p.evaluate(() => ({t: document.getElementById('sheet').textContent, hist: [...document.querySelectorAll('#sheet .hist-l li')].map((x) => x.textContent)}));
        const v0 = await vis();
        ok('brouillon lié : une seule carte, « Envoyer ce mail » en premier, le mail dedans et l\'historique (dossier, brouillon)', v0[0] === 'Envoyer ce mail' && /contact@streamplus\.example/.test(f.t) && /Historique \(\d+\)/.test(f.t) && f.hist.some((x) => /Brouillon prêt dans Gmail : « Re: Votre demande a bien été reçue \(#4521\) »/.test(x)) && f.hist.some((x) => /Dossier : Ticket #4521/.test(x)) && !/Pourquoi : Brouillon\./.test(f.t), JSON.stringify([v0, f.hist]));
        await p.evaluate(() => [...document.querySelectorAll('#sheet .sheet-actions .btn')].find((x) => /^Envoyer ce mail/.test(x.textContent)).click()); await p.waitForTimeout(500);
        await p.evaluate(() => [...document.querySelectorAll('#sheet .btn')].find((x) => /^Oui : envoyer ce mail/.test(x.textContent)).click()); await p.waitForTimeout(800);
        const t1 = await p.evaluate(() => document.getElementById('sheet').textContent + ' || ' + [...document.querySelectorAll('#toasts .toast')].map((x) => x.textContent).join(' || '));
        await p.waitForTimeout(6500);
        const g = await p.evaluate(() => ({canal: (window.__G.Canal || []).slice(-3).map((r) => r.join(' ¦ ')), dos: (window.__G.Dossiers || []).find((r) => r[0] === 'Résiliation StreamPlus'), drafts: window.__MAIL.drafts.map((d) => d.id)}));
        /* 0.85.0 (sa règle du 26/11/2026) : JARVIS envoie lui-même ; ni ligne ni sonnette pour Iris */
        ok('brouillon envoyé : le mail part par JARVIS, le dossier passe en attente de la réponse, aucune ligne ni sonnette pour un bot', /Dans 5 s/.test(t1) && !/sonnette/.test(t1) && !/ligne pour Iris|réveille/.test(t1) && !g.drafts.includes('DRAFT3') && g.dos && g.dos[4] === 'contact@streamplus.example' && /^Attendre la réponse au mail du/.test(g.dos[2]) && !g.canal.some((x) => /Brouillon envoyé par Rabie/.test(x)), JSON.stringify([t1.slice(0, 200), g]));
        /* demande dépassée : Expirée, C'est fait / Clôturer / J'ai fait…, sans « Plus tard » ; offre terminée dans le texte : Expirée en partie */
        await open('Offre de bienvenue'); const v1 = await vis(), m1 = await p.evaluate(() => [...document.querySelectorAll('#sheet .sheet-actions .btn')].map((x) => x.firstChild.textContent.trim()));
        ok('demande dépassée : « Expirée », Clôturer (suggéré) / C\'est fait / J\'ai fait…, sans « Plus tard », clôture au prochain passage', v1.join('|') === "Clôturer|C'est fait|J'ai fait…" && !m1.includes('Plus tard') && await p.evaluate(() => /Expirée/.test(document.querySelector('#sheet .sheet-kicker').textContent) && /prochain passage/.test(document.querySelector('#sheet .sheet-actions').textContent)), JSON.stringify([v1, m1]));
        await p.evaluate(() => [...document.querySelectorAll('#sheet .sheet-actions .btn')].find((x) => x.firstChild.textContent.trim() === 'Clôturer').click()); await p.waitForTimeout(700);
        const t2 = await p.evaluate(() => document.getElementById('sheet').textContent + ' || ' + [...document.querySelectorAll('#toasts .toast')].map((x) => x.textContent).join(' || '));
        ok('demande dépassée : « Clôturer » écrit pour Iris sans sonnette', /Dans 5 s/.test(t2) && /prochain passage \(sans sonnette\)/.test(t2) && !/puis la sonnette/.test(t2), t2.slice(0, 300));
        await p.waitForTimeout(5800); await close();
        await open("Rachat de l'abonnement"); const v2 = await vis();
        ok('offre terminée dans le texte : « Expirée en partie », « Clôturer la partie expirée » en premier, le reste de la demande gardé', v2[0] === 'Clôturer la partie expirée' && v2.includes("J'ai fait…") && v2.includes("C'est fait") && !v2.includes('Plus tard'), JSON.stringify(v2)); await close();
        /* fermeture de crèche : la décision attend « en rappel » jusqu'à 1 mois avant ; « Mettre de côté » */
        ok('décision liée à une fermeture de crèche : en rappel jusqu\'à 1 mois avant, avec ses paliers', await p.evaluate(() => ![...document.querySelectorAll('article')].some((x) => /Garde pendant la fermeture/.test(x.textContent)) && [...document.querySelectorAll('.cote-it')].some((x) => /Garde pendant la fermeture/.test(x.textContent) && /En rappel · revient le/.test(x.textContent) && /vendredi d'avant/.test(x.textContent))));
        await open('Passeport'); const lt = await p.evaluate(() => { const b = [...document.querySelectorAll('#sheet .sheet-actions > div:not(.sa-more) .btn')].find((x) => /^Plus tard/.test(x.textContent)); const c = b && b.querySelector('.cost'); b.click(); return c ? c.textContent : ''; }); await p.waitForTimeout(600);
        ok('« Plus tard » ne réveille aucun bot (0.86 : plus de badge « gratuit ») et dans les gestes principaux ; plus de « Mettre de côté » en double', lt === '' && await p.evaluate(() => !!document.querySelector('#sheet .sheet-pick') && !/Mettre de côté/.test(document.getElementById('sheet').textContent)), lt);
        await p.evaluate(() => [...document.querySelectorAll('#sheet .sheet-pick .btn')].find((x) => /Sans date/.test(x.textContent)).click()); await p.waitForTimeout(800);
        const c1 = await p.evaluate(() => ({card: [...document.querySelectorAll('article')].some((x) => /^IrisÀ faire/.test(x.textContent) && /Passeport/.test(x.textContent)), cote: [...document.querySelectorAll('.cote-it')].map((x) => x.textContent)}));
        ok('« Plus tard » sans date : la carte quitte Pour moi pour « En attente, plus tard, en rappel », sans ligne pour un bot', !c1.card && c1.cote.some((x) => /^Passeport/.test(x) && /Plus tard, sans date · rappel chaque dimanche à 18 h/.test(x)), JSON.stringify(c1));
        /* 18/11/2026 : un appui sur la carte de côté l'ouvre (rappel de ce que c'est), avec « Remettre dans Pour moi » */
        await p.evaluate(() => [...document.querySelectorAll('.cote-it')].find((x) => /^Passeport/.test(x.textContent)).querySelector('.cote-tx').click()); await p.waitForTimeout(900);
        const cs = await p.evaluate(() => { const s = document.getElementById('sheet'); return s && !s.hidden ? s.innerText : ''; });
        ok('carte de côté : un appui l\'ouvre (de côté, pourquoi, « Remettre dans Pour moi »)', /De côté/i.test(cs) && /Passeport/.test(cs) && /Remettre dans Pour moi/.test(cs), cs.replace(/\s+/g, ' ').slice(0, 120));
        await p.evaluate(() => document.getElementById('sheet-back').click()); await p.waitForTimeout(400);
        await p.evaluate(() => [...[...document.querySelectorAll('.cote-it')].find((x) => /^Passeport/.test(x.textContent)).querySelectorAll('button')].find((b) => b.textContent === 'Remettre').click()); await p.waitForTimeout(500);
        /* réponse mémorisée : la carte ne revient pas à la relecture de Pilotage avant le passage du bot ; une tâche en retard n'est pas « Expirée » */
        await open('Formulaire de la mutuelle'); const v3 = await vis(), k3 = await p.evaluate(() => document.querySelector('#sheet .sheet-kicker').textContent);
        ok('tâche en retard (sans offre) : pas « Expirée », « Plus tard » toujours là', !/Expirée/.test(k3) && v3.includes('Plus tard') && v3.includes("C'est fait"), JSON.stringify([k3, v3]));
        const y0 = await p.evaluate(() => { const s2 = document.getElementById('sheet'), a = s2.querySelector('.sheet-actions .btn'); return Math.round(a.getBoundingClientRect().top - s2.getBoundingClientRect().top); });
        await p.evaluate(() => [...document.querySelectorAll('#sheet .sheet-actions .btn')].find((x) => /^C'est fait/.test(x.textContent)).click()); await p.waitForTimeout(6200);
        await p.reload(); await p.waitForTimeout(3000);
        const rp = await p.evaluate(() => ({card: [...document.querySelectorAll('article')].some((x) => /Formulaire de la mutuelle/.test(x.textContent) && /Plus…|Ouvrir ›/.test(x.textContent)), pan: [...document.querySelectorAll('.cote-it')].map((x) => x.textContent)}));
        ok('réponse donnée : la carte reste cachée au rechargement, « en attente du passage » du bot', !rp.card && rp.pan.some((x) => /^Formulaire de la mutuelle/.test(x) && /Répondu le .* en attente du passage de Iris/.test(x)), JSON.stringify(rp));
        ok('feuille : les gestes en haut, visibles sans faire défiler (premier bouton à moins de 400 px du haut de la feuille)', y0 > 0 && y0 < 400, String(y0));
        ok('« Remettre » : la carte revient dans Pour moi', await p.evaluate(() => [...document.querySelectorAll('article')].some((x) => /Passeport/.test(x.textContent) && /Plus…|Ouvrir ›/.test(x.textContent)) && ![...document.querySelectorAll('.cote-it')].some((x) => /^Passeport/.test(x.textContent)))); }
    });
    await seg(18, async () => {
      p = await page('#equipe');
      ok('équipe : « En ce moment », fil en direct (maintenant, bientôt, plus tôt = Journal)', await p.evaluate(() => { const f = document.querySelector('.lf'); const hs = f ? [...f.querySelectorAll('.lf-h')].map((x) => x.textContent) : []; return !!f && hs.join(',') === 'Maintenant,Bientôt,Plus tôt' && /En direct/.test(f.textContent) && f.querySelectorAll('.lf-r.is-past').length >= 3 && f.querySelectorAll('.lf-r.is-wait').length >= 1 && ![...document.querySelectorAll('.panel-h h2')].some((x) => /^Journal/.test(x.textContent)); }));
      /* 20/11/2026 : indépendant du jour. Du vendredi après-midi au samedi, aucune routine d'exemple ne tombe dans les 24 heures : le bloc « Bientôt » le dit (« Aucun passage prévu dans les 24 heures »), ce qui est juste */
      ok('équipe : passages des 24 heures avec « dans … » (ou « Aucun passage prévu » quand rien ne tombe d\'ici demain)', await p.evaluate(() => { const r = [...document.querySelectorAll('.lf-r.is-soon')], vide = [...document.querySelectorAll('.lf-calm')].some((x) => /Aucun passage prévu dans les 24 heures/.test(x.textContent)); return r.length ? r.every((x) => /dans |maintenant/.test(x.textContent)) : vide; }));
      /* équipe harmonisée (16/11/2026) */
      ok('équipe : une seule grille de 7 cartes identiques (Plutus compris), plus de liste des bots en double', await p.evaluate(() => { const m = [...document.querySelectorAll('.team .mate')]; return m.length === 7 && m.every((x) => x.querySelector('.mate-log span') && /^Prochain · /.test(x.querySelector('.mate-next small').textContent)) && !document.querySelector('.units'); }));
      ok('équipe : texte en Exo 2, plus de police machine à écrire', await p.evaluate(() => /Exo 2/.test(getComputedStyle(document.querySelector('.mate-log')).fontFamily) && /Oxanium/.test(getComputedStyle(document.querySelector('.mate b')).fontFamily)));
      ok('équipe : l\'ambre ne remplit plus les cartes', await p.evaluate(() => { const d = document.querySelector('.mate[data-mode="demande"]'); return !!d && !/251, 191, 36, 0\.12/.test(getComputedStyle(d).backgroundImage); }));
      ok('équipe : « Te demande » une seule fois par carte', await p.evaluate(() => [...document.querySelectorAll('.mate[data-mode="demande"]')].every((x) => !/^Te demande/.test(x.querySelector('.mate-log span').textContent))));
      await p.screenshot({path: path.join(SH, 'equipe.png')});
      await p.evaluate(() => document.querySelector('.ux-seg [data-f="dem"]').click()); await p.waitForTimeout(500);   /* refonte UX : tes ordres sont dans Équipe, filtre Demandes */
      ok('équipe : tes ordres en lignes, pastilles de chiffres sans débordement', await p.evaluate(() => { const st = document.querySelector('.stats') || document.createElement('div'); const t = [...document.querySelectorAll('.panel')].find((x) => x.querySelector('h2') && /^Tes ordres/.test(x.querySelector('h2').textContent)); return !!t && t.querySelectorAll('.canal-row').length > 0 && !/\[object/.test(t.textContent) && !!st && st.scrollWidth <= st.clientWidth + 1; }));

      await p.evaluate(() => [...document.querySelectorAll('.panel')].find((x) => x.querySelector('h2') && /^Tes ordres/.test(x.querySelector('h2').textContent)).querySelector('.canal-row').click()); await p.waitForTimeout(700);
      ok('équipe : un ordre s\'ouvre avec ses gestes', await p.evaluate(() => { const s = document.getElementById('sheet'); return !!s && !s.hidden && /Relancer|Merci/.test(s.textContent); }));
    });
    await seg(19, async () => {
      /* papiers lus dans le Drive (16/11/2026) */
      p = await page('#papiers');
      ok('papiers : tuiles par personne et par thème, lues dans le Drive', await p.evaluate(() => { const h = [...document.querySelectorAll('.hm-h h2')].map((x) => x.textContent); return h.includes('Par personne') && h.includes('Par thème') && document.querySelectorAll('.pt').length >= 8 && /\d+ documents/.test(document.querySelector('.pap-n').textContent); }));
      ok('papiers : le propriétaire en premier, puis les autres personnes par ordre alphabétique', await p.evaluate(() => { const h2 = [...document.querySelectorAll('.hm-h h2')].find((x) => x.textContent === 'Par personne'); const names = [...h2.closest('section').querySelectorAll('.pt b')].map((x) => x.textContent); return names.join(',') === 'Lui,Léa,Sarah'; }), await p.evaluate(() => [...document.querySelectorAll('.pt b')].map((x) => x.textContent).join(',')));
      ok('papiers : papiers privés masqués par défaut', await p.evaluate(() => ![...document.querySelectorAll('.hm-h h2')].some((x) => x.textContent === 'Papiers privés') && /Afficher les papiers privés/.test(document.querySelector('.pap-priv').textContent)));
      await p.fill('.pap-search', 'passeport'); await p.waitForTimeout(300);
      ok('papiers : recherche instantanée avec le chemin du dossier', await p.evaluate(() => { const r = [...document.querySelectorAll('.pap-res .pf')]; return r.length >= 3 && r.every((x) => /passeport/i.test(x.textContent)) && r.some((x) => / › /.test(x.textContent)) && r.every((x) => /^https:\/\/drive\.google\.com\//.test(x.href)); }));
      /* 0.15.0 : recherche dans le texte des documents (lu par Google), sous les noms */
      await p.fill('.pap-search', 'loyer'); await p.waitForTimeout(1400);
      ok('papiers : recherche dans le texte des documents (« loyer » trouve les quittances)', await p.evaluate(() => { const hd = document.querySelector('.pap-txt-h'), r = [...document.querySelectorAll('.pap-res-txt .pf')]; return !!hd && /Dans le texte des documents · \d+/.test(hd.textContent) && r.length > 0 && r.every((x) => /quittance/i.test(x.textContent)) && !/null|undefined/.test(document.querySelector('.pap-res').textContent); }));
      await p.screenshot({path: path.join(SH, 'papiers-texte.png')});
      await p.fill('.pap-search', ''); await p.waitForTimeout(200);
      await p.evaluate(() => [...document.querySelectorAll('.pt')].find((b) => /Logement/.test(b.textContent)).click()); await p.waitForTimeout(500);
      ok('papiers : un dossier montre ses sous-dossiers en sections', await p.evaluate(() => document.querySelectorAll('.pap-sec').length >= 3 && /Logement/.test(document.querySelector('.pap-h').textContent) && !/\[object/.test(document.getElementById('view').innerText)));
      await p.screenshot({path: path.join(SH, 'papiers.png')});
    });
    await seg(20, async () => {
      p = await page('#papiers');
      await p.evaluate(() => document.querySelector('.pap-priv').click()); await p.waitForTimeout(800);
      ok('papiers : papiers privés affichés à la demande (gardé dans le téléphone)', await p.evaluate(() => [...document.querySelectorAll('.hm-h h2')].some((x) => x.textContent === 'Papiers privés') && localStorage.getItem('jarvis.papiers.prive') === '1'));
      ok('papiers : dates de validité de Pilotage gardées, avec leurs gestes (venus de Suivi)', await p.evaluate(() => !!document.querySelector('.pap-dates') && document.querySelectorAll('.pap-dates .card').length > 0 && /Où est-il/.test(document.querySelector('.pap-dates').textContent) && !document.querySelector('.pap-dates input')));
    });
    await seg(21, async () => {
      /* voyages plus riches (16/11/2026) : Wikipédia et Open-Meteo simulés, aucun appel réel */
      { const ctx = await b.newContext({...devices['iPhone 15 Pro Max']}); const q = await ctx.newPage(); q.on('pageerror', (e) => errs.push('voyages : ' + e.message));
        await q.route('https://fr.wikipedia.org/**', (r) => r.fulfill({status: 200, headers: {'access-control-allow-origin': '*'}, contentType: 'application/json', body: JSON.stringify({type: 'standard', originalimage: {source: 'https://photo.essai/img.png', width: 960}})}));
        await q.route('https://photo.essai/**', (r) => r.fulfill({status: 200, contentType: 'image/png', body: fs.readFileSync(path.join(ROOT, 'icon-192.png'))}));
        await q.route('https://geocoding-api.open-meteo.com/**', (r) => r.fulfill({status: 200, headers: {'access-control-allow-origin': '*'}, contentType: 'application/json', body: JSON.stringify({results: [{name: new URL(r.request().url()).searchParams.get('name') || 'Tunis', latitude: 36.8, longitude: 10.18}]})}));
        await q.route('https://archive-api.open-meteo.com/**', (r) => r.fulfill({status: 200, headers: {'access-control-allow-origin': '*'}, contentType: 'application/json', body: JSON.stringify({daily: {time: Array.from({length: 16}, (_, i) => '2026-03-' + String(5 + i).padStart(2, '0')), temperature_2m_max: Array(16).fill(19), temperature_2m_min: Array(16).fill(11), precipitation_sum: [0, 0, 3, 0, 0, 0, 1.5, 0, 0, 0, 0, 0, 0, 2, 0, 0]}})}));
        await q.goto(base + '#voyages'); await q.waitForTimeout(3500);
        ok('voyages : photo de la destination en bandeau sur chaque projet', await q.evaluate(() => document.querySelectorAll('.voy .vh').length >= 2 && document.querySelectorAll('.voy .vh.has-img').length >= 1));
        await q.evaluate(() => document.querySelector('.voy .fam-hit').click()); await q.waitForTimeout(1200);
        ok('voyage : photo en grand, carte d\'embarquement, carnet à préparer', await q.evaluate(() => !!document.querySelector('.vh.is-big h2') && /TUNIS/i.test(document.querySelector('.vh-k').textContent) && !!document.querySelector('.vp-codes') && !!document.querySelector('.cn-cta .btn')));
        ok('voyage : météo attendue (l\'an dernier aux mêmes dates)', await q.evaluate(() => { const c = document.querySelector('.clim'); return !!c && !c.hidden && /11° à 19°/.test(c.textContent) && /3 jours de pluie/.test(c.textContent); }));
        await q.evaluate(() => document.querySelector('.cn-cta .btn').click()); await q.waitForTimeout(1200);
        ok('voyage : carnet préparé par Claude (temps forts, itinéraire, à savoir)', await q.evaluate(() => document.querySelectorAll('.tf').length >= 4 && document.querySelectorAll('.it > li').length >= 3 && document.querySelectorAll('.as li').length >= 3 && (window.__samples || []).some((x) => /agent de voyage/.test(x.first))));
        await q.screenshot({path: path.join(SH, 'voyage.png'), fullPage: true});
        await q.reload(); await q.waitForTimeout(3000); await q.evaluate(() => document.querySelector('.voy .fam-hit').click()); await q.waitForTimeout(800);
        ok('voyage : carnet gardé dans le téléphone', await q.evaluate(() => document.querySelectorAll('.tf').length >= 4 && !document.querySelector('.cn-cta')));
        await q.reload(); await q.waitForTimeout(3000);
        await q.evaluate(() => document.querySelectorAll('.voy .fam-hit')[1].click()); await q.waitForTimeout(800);
        ok('voyage : budget par poste face au maximum', await q.evaluate(() => document.querySelectorAll('.bd-l li').length >= 2 && /Total .*reste/.test(document.querySelector('.bd-t').textContent) && !!document.querySelector('.bd-max')));
        await ctx.close(); }
    });
    await seg(22, async () => {
      p = await page('#voyages');
      await p.evaluate(() => document.querySelector('.voy .fam-hit').click()); await p.waitForTimeout(800);
      ok('voyage sans réseau : la page reste entière (photo de secours, pas de météo)', await p.evaluate(() => !!document.querySelector('.vh.is-big') && !!document.querySelector('.vp-codes')));
    });
    await seg(23, async () => {
      /* check-up du 16/11/2026 : défauts 1 à 13 corrigés */
      p = await page('#equipe');
      await p.evaluate(() => document.querySelector('.team .mate').click()); await p.waitForTimeout(800);
      ok('check-up : page d\'un bot, prochain passage calculé (jamais une date passée)', await p.evaluate(() => { const d = [...document.querySelectorAll('.pgrid > div')].find((x) => /Prochain passage/.test(x.textContent)); return !!d && /^(aujourd'hui|demain|lun|mar|mer|jeu|ven|sam|dim|\d\d\/\d\d) \d\dh\d\d · /.test(d.querySelector('dd').textContent); }));
      ok('check-up : « Toi » dans le fil d\'un bot, « en attente du … »', await p.evaluate(() => { const t = document.getElementById('view').innerText; return !/\brabie →/.test(t) && !/en attente de (le|les) /.test(t) && /Toi → /.test(t); }));
      ok('check-up : page profonde, la date laisse la place au logo', await p.evaluate(() => getComputedStyle(document.getElementById('today')).display === 'none' && document.querySelector('.brand').scrollWidth <= document.querySelector('.brand').clientWidth + 1));
    });
    await seg(24, async () => {
      p = await page('#automatisations');
      ok('check-up : automatisations, dernier passage repris de l\'onglet État', await p.evaluate(() => !/pas encore vu dans le journal/.test(document.querySelector('.auto.card').textContent)));
      ok('check-up : en-tête qui défile avec un fondu au lieu d\'être coupé', await p.evaluate(() => { const s = document.getElementById('status'); return getComputedStyle(s).overflowX === 'auto' && (s.scrollWidth <= s.clientWidth + 2 || s.classList.contains('is-more')); }));
    });
    await seg(25, async () => {
      p = await page('');
      ok('check-up : frise, aucun repère horaire sous l\'heure actuelle', await p.evaluate(() => { const n = document.querySelector('.tl-now small').getBoundingClientRect(); return [...document.querySelectorAll('.tl-tick small')].every((t) => { const r = t.getBoundingClientRect(); return r.right < n.left || r.left > n.right; }); }));
      ok('check-up : texte secondaire lisible (gris assez clair)', await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--dim').trim().toLowerCase() === '#8aa9d1'));
      await p.tap('.talk-slot .jv-btn'); await p.waitForTimeout(900);
      ok('check-up : la discussion ouverte par l\'orbe dans les polices de la charte (plus d\'Inter)', await p.evaluate(() => { const els = [...document.querySelectorAll('#chat, #chat *')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())); return els.length > 5 && els.every((e) => /^("?Exo 2|"?Oxanium|Orbitron)/.test(getComputedStyle(e).fontFamily)); }));
    });
    await seg(26, async () => {
      p = await page('#demandes');
      /* 17/11/2026 : routine conforme à la fiche → « Oui depuis JARVIS » (ligne Réponse + sonnette) ; le reste garde la phrase à coller */
      ok('oui : « Oui depuis JARVIS » pour une demande de routine (carte seule), phrase à coller pour les oui groupés d\'Argus', await p.evaluate(() => { const u = [...document.querySelectorAll('.pm-card')].find((c) => /Ulysse/.test(c.textContent) && /Ton oui/i.test(c.textContent)), a = [...document.querySelectorAll('.card.item')].find((c) => c.querySelector('.yes-l') && /Argus/.test(c.textContent)); const b = u && [...u.querySelectorAll('.pm-row .btn')].find((x) => /^Oui depuis JARVIS/.test(x.textContent)); return !!b && /1 passage|à la reprise/.test(b.textContent) && !!a && !a.querySelector('.yes-jarvis') && /Copier/.test(a.textContent) && ![...document.querySelectorAll('.card.item')].some((c) => c.querySelector('.yes-l') && /Ulysse/.test(c.textContent)); }));
      await p.evaluate(() => { const u = [...document.querySelectorAll('.pm-card')].find((c) => /Ulysse/.test(c.textContent) && /Ton oui/i.test(c.textContent)); [...u.querySelectorAll('.pm-row .btn')].find((x) => /^Oui depuis JARVIS/.test(x.textContent)).click(); }); await p.waitForTimeout(1200);
      const ysheet = await p.evaluate(() => (document.getElementById('sheet').hidden ? '' : document.getElementById('sheet').textContent) + ' ' + [...document.querySelectorAll('#toasts .toast')].map((x) => x.textContent).join(' '));
      await p.waitForTimeout(5600);
      ok('oui depuis JARVIS : une ligne pour Ulysse dans le Canal (5 s pour annuler), la demande quitte la liste', /une ligne pour Ulysse dans le Canal/.test(ysheet) && await p.evaluate(() => ![...document.querySelectorAll('.pm-card')].some((c) => /Ulysse/.test(c.textContent) && /Ton oui/i.test(c.textContent))), ysheet.slice(0, 160));
      ok('check-up : phrase des oui groupés sans police machine à écrire', await p.evaluate(() => [...document.querySelectorAll('.yes-p')].every((e) => /Exo 2/.test(getComputedStyle(e).fontFamily))));
    });
    await seg(27, async () => {
      /* doublons 14 à 16 (choix du 16/11/2026) */
      p = await page('#achats');
      /* 0.87.0 : Achats en un seul filtre (À décider, Suivis, Idées, Achetés) ; le doublon 14 tient toujours : le produit à décider n'est que sous « À décider » */
      ok('doublon 14 : le produit à décider est sous « À décider » (le filtre ouvert), pas répété sous « Suivis »', await p.evaluate(() => { const pn = (t) => [...document.querySelectorAll('#view .panel')].find((x) => x.querySelector('h2').textContent.trim() === t); const top = pn('À décider maintenant'), all = pn('Suivis'); const nm = (c) => (c.querySelector('b') || {}).textContent; const hot = [...top.querySelectorAll('.fam')].map(nm); return hot.length > 0 && !top.hidden && !!all && all.hidden && ![...all.querySelectorAll('.fam')].some((c) => hot.includes(nm(c))); }));
      await p.evaluate(() => document.querySelector('#view .dm-seg [data-f="suivi"]').click()); await p.waitForTimeout(400);
      ok('0.87 : Achats, « Suivis » : les autres produits, sans le filtre d’avant ni le renvoi « affiché plus haut » ; « À décider » caché', await p.evaluate(() => { const pn = (t) => [...document.querySelectorAll('#view .panel')].find((x) => x.querySelector('h2').textContent.trim() === t); const all = pn('Suivis'), top = pn('À décider maintenant'); return !!all && !all.hidden && all.querySelectorAll('.fam').length > 0 && !all.querySelector(':scope > .seg, .ach-up') && !!top && top.hidden && document.querySelectorAll('#view .dm-seg').length === 1; }));
    });
    await seg(28, async () => {
      p = await page('#voyages');
      await p.evaluate(() => document.querySelector('.voy .fam-hit').click()); await p.waitForTimeout(800);
      ok('doublon 15 : « Valider ces dates » une seule fois, le conseil renvoie aux dates proposées', await p.evaluate(() => [...document.querySelectorAll('#view button')].filter((x) => /Valider ces dates/.test(x.innerText)).length === 1 && !!document.querySelector('.verdict .verdict-go') && !!document.getElementById('plan-dates')));
    });
    await seg(29, async () => {
      p = await page('#espaces');   /* refonte UX : plus de Suivi ; Papiers est une tuile d'Espaces */
      ok('doublon 16 : Papiers est une tuile d’Espaces (plus de ligne dans Suivi) ; Équipe sans dépôt ; Papiers avec le dépôt', await p.evaluate(() => /suivis?/.test((document.querySelector('.esp-tile[data-go="papiers"]') || {}).textContent || '') && !document.querySelector('#view .pap-search')) && await (async () => { const q = await page('#suivi'); const e = await q.evaluate(() => ![...document.querySelectorAll('#view .panel h2')].some((x) => /Déposer un document/.test(x.textContent))); const r = await page('#papiers'); return e && await r.evaluate(() => [...document.querySelectorAll('#view .panel h2')].some((x) => /Déposer un document/.test(x.textContent))); })());
    });
    await seg(30, async () => {
      /* marges d'un vrai iPhone (capture du 17/11/2026) : barre d'état 59 px, barre d'accueil 34 px. L'en-tête ne cache plus le haut de la page. */
      { const ctx = await b.newContext({...devices['iPhone 15 Pro Max']}); const q = await ctx.newPage(); q.on('pageerror', (e) => errs.push('marges : ' + e.message));
        const c = await ctx.newCDPSession(q); await c.send('Emulation.setSafeAreaInsetsOverride', {insets: {top: 59, bottom: 34, left: 0, right: 0}});
        await q.goto(base + '?theme=holo#accueil'); await q.waitForTimeout(3000);
        const m = await q.evaluate(() => { const t = document.querySelector('.top').getBoundingClientRect(), v = document.getElementById('view'), first = {getBoundingClientRect: () => ({top: v.getBoundingClientRect().top + parseFloat(getComputedStyle(v).paddingTop || '0')})}, fav = document.querySelector('.fav-bar').getBoundingClientRect();
          return {top: Math.round(t.top), bottom: Math.round(t.bottom), first: Math.round(first.getBoundingClientRect().top), fav: Math.round(fav.bottom), ih: innerHeight}; });
        ok('iPhone réel : l\'en-tête sous la zone floutée par iOS (1,4 × la barre d\'état : 83 px) ne cache pas le haut de la page ; barre du bas au ras de l\'écran', m.top === 83 && m.first >= m.bottom && m.fav === m.ih, JSON.stringify(m));
        await q.evaluate(() => { document.getElementById('scroller').scrollTop = 400; }); await q.waitForTimeout(300);
        ok('iPhone réel : en défilant, l\'en-tête reste sous la zone floutée, sur une bande opaque', await q.evaluate(() => Math.round(document.querySelector('.top').getBoundingClientRect().top) === 83 && Math.round(parseFloat(getComputedStyle(document.body, '::before').height)) === 83));
        await ctx.close(); }
    });
    await seg(31, async () => {
      /* 17/11/2026 (captures du propriétaire) : bouton rouge lisible en thème Hologramme ; notification fermée d'un appui */
      { p = await page('?theme=holo#equipe');
        const lum = (c) => { const m = c.match(/[\d.]+/g).map(Number).slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]; };
        const st = await p.evaluate(() => { const b = document.createElement('button'); b.className = 'btn danger-fill'; b.textContent = 'Oui : supprimer'; document.body.append(b); const cs = getComputedStyle(b); const r = {fg: cs.color, bg: cs.backgroundImage !== 'none' ? (cs.backgroundImage.match(/rgba?\([^)]+\)/) || [cs.backgroundColor])[0] : cs.backgroundColor}; b.remove(); return r; });
        const L1 = lum(st.fg), L2 = lum(st.bg), ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
        ok('Hologramme : « Oui : supprimer » lisible (contraste ≥ 3)', ratio >= 3, JSON.stringify(st) + ' ' + ratio.toFixed(2));
        await p.evaluate(() => { const b = document.querySelector('.ux-seg [data-f="dem"]'); if (b) b.click(); }); await p.waitForTimeout(500);   /* refonte UX : tes ordres sont sous « Demandes » */
        await p.evaluate(() => [...document.querySelectorAll('.panel')].find((x) => x.querySelector('h2') && /^Tes ordres/.test(x.querySelector('h2').textContent)).querySelector('.canal-row').click()); await p.waitForTimeout(700);
        for (let k = 0; k < 3 && !(await p.$('#toasts .toast')); k++) { await p.evaluate(() => { const b = document.querySelector('#sheet:not([hidden]) .sa-main .btn, #sheet:not([hidden]) .btn.main'); if (b) b.click(); }); await p.waitForTimeout(900); }
        const had = !!(await p.$('#toasts .toast'));
        /* la notification touchée est marquée, puis sa croix est touchée dans la page : le clic de Playwright attendait la fin de l'animation
           (2,6 s et plus sur une machine chargée) et une autre notification (« Écrit dans Pilotage », 5 s après l'action) arrivait avant le contrôle */
        if (had) { await p.evaluate(() => { const t = document.querySelector('#toasts .toast'); t.setAttribute('data-banc', '1'); t.querySelector('.toast-x').click(); }); await p.waitForTimeout(450); }
        ok('notification de la page : croix « Fermer », fermée tout de suite', had && await p.evaluate(() => !document.querySelector('#toasts .toast[data-banc]:not(.out)')), 'toast vu : ' + had); }
      /* glisser vers le bas ferme la fenêtre (demande du 16/11/2026) : vrais gestes tactiles */
      { const drag = async (q, x, y, dx, dy, ms) => { const c = await q.context().newCDPSession(q); await c.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x, y}]}); for (let i = 1; i <= 8; i++) { await c.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{x: x + dx * i / 8, y: y + dy * i / 8}]}); await q.waitForTimeout(ms / 8); } await c.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []}); await q.waitForTimeout(900); };
        p = await page('#agenda'); await p.tap('.agw-d'); await p.waitForTimeout(700);
        /* attendre la fin de l'animation d'ouverture : sinon le point de départ, mesuré trop tôt, tombe sur le champ du bas (où le geste est ignoré exprès) */
        await p.waitForFunction(() => { const s = document.getElementById('sheet'), t = s.getBoundingClientRect().top; const ok = s.classList.contains('on') && t < innerHeight * 0.6 && window.__sheetTop === t; window.__sheetTop = t; return ok; }, null, {polling: 150, timeout: 5000});
        const box = await p.evaluate(() => { const r = document.getElementById('sheet').getBoundingClientRect(); return {x: r.left + r.width / 2, y: r.top + 40, tag: (document.elementFromPoint(r.left + r.width / 2, r.top + 40) || {}).tagName}; });
        await drag(p, box.x, box.y, 0, 35, 500);
        const shortOk = await p.evaluate(() => !document.getElementById('sheet').hidden && !document.getElementById('sheet').style.transform);
        await drag(p, box.x - 80, box.y + 30, 170, 15, 300);
        const sideOk = await p.evaluate(() => !document.getElementById('sheet').hidden);
        await drag(p, box.x, box.y, 0, 220, 350);
        /* boutons d'une feuille tous pareils (retour du 17/11/2026) */
        { const q = await page('#demandes');
          await q.evaluate(() => { const c = [...document.querySelectorAll('article')].find((x) => /Passeport/.test(x.textContent) && /Plus…|Ouvrir ›/.test(x.textContent)); [...c.querySelectorAll('button')].find((x) => /^(Plus…|Ouvrir ›)$/.test(x.textContent.trim())).click(); }); await q.waitForTimeout(900);
          const m = await q.evaluate(() => [...document.querySelectorAll('#sheet .sheet-actions .btn')].map((x) => { const r = x.getBoundingClientRect(), cs = getComputedStyle(x), c = x.querySelector('.cost'); return {rad: cs.borderRadius, pl: cs.paddingLeft, gap: c ? r.right - c.getBoundingClientRect().right : 0}; }));
          ok('feuille : boutons de même forme et même marge, coût calé à droite', m.length >= 5 && new Set(m.map((x) => x.rad + x.pl)).size === 1 && m.every((x) => x.gap <= 40), JSON.stringify(m)); }
        ok('glisser : la feuille du bas se ferme (pas sur un petit glissé ni un glissé de côté)', shortOk && sideOk && await p.evaluate(() => document.getElementById('sheet').hidden), shortOk + ' ' + sideOk + ' ' + box.tag);
        p = await page(''); await p.evaluate(() => document.querySelector('.talk-slot .jv-btn').click()); await p.waitForTimeout(900);   /* 0.87.0 : l'orbe de la barre (plus de bouton « Parler à JARVIS ») */
        const opened = await p.evaluate(() => !document.getElementById('chat').hidden);
        await drag(p, 215, 40, 0, 260, 350);
        ok('glisser : la discussion se ferme d\'un glissé vers le bas', opened && await p.evaluate(() => document.getElementById('chat').hidden));
        await p.tap('.talk-slot .jv-btn'); await p.waitForTimeout(900);
        const vOpen = await p.evaluate(() => !document.getElementById('chat').hidden);
        await drag(p, 215, 40, 0, 260, 350);
        ok('glisser : la discussion ouverte par l\'orbe se ferme d\'un glissé vers le bas', vOpen && await p.evaluate(() => document.getElementById('chat').hidden)); }
      // 0.73.0 — B1-page-1-2
      /* 0.73.0 — B1-page-1-2 (fiabilité et petits conforts) : jour qui change, boutons qui ouvrent un lien, erreurs de la discussion, échéances
         et dossiers, Papiers (lecture en échec, réponse en retard, clavier, Face ID), Radar, Achats, adresses, sphères. Données inventées. */
      { const p2 = (n) => String(n).padStart(2, '0'), frD = (n, an) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); if (an) d.setFullYear(d.getFullYear() + an); return p2(d.getDate()) + '/' + p2(d.getMonth() + 1) + '/' + d.getFullYear(); };
        const isoD = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
        const vis = (q, hd) => q.evaluate((x) => { Object.defineProperty(document, 'hidden', {configurable: true, get: () => x}); Object.defineProperty(document, 'visibilityState', {configurable: true, get: () => (x ? 'hidden' : 'visible')}); document.dispatchEvent(new Event('visibilitychange')); }, hd);
        /* page-1#1, page-2#4, page-4#2 : app ouverte lundi 23h59, reprise mardi 8h, sans rechargement par iOS */
        { const ctx = await b.newContext({...devices['iPhone 15 Pro Max']}); await ctx.addInitScript(PAUSE_INIT); const q = await ctx.newPage(); q.on('pageerror', (e) => errs.push('B1 jour : ' + e.message));
          await q.clock.setFixedTime(new Date('2026-11-23T23:59:00')); await q.goto(base); await q.waitForTimeout(3000);
          const jour = () => q.evaluate(() => ({mark: window.__b1jour || 0, hud: (document.querySelector('.hud-date') || {}).textContent || '', today: document.getElementById('today').textContent, sheet: !document.getElementById('sheet').hidden}));
          await q.evaluate(() => { window.__b1jour = 1; }); const j0 = await jour();
          await q.evaluate(() => document.querySelector('#status .st.is-pause').click()); await q.waitForTimeout(500);
          await vis(q, true); await q.clock.setFixedTime(new Date('2026-11-24T08:00:00')); await vis(q, false); await q.waitForTimeout(2000);
          const j1 = await jour();
          await q.keyboard.press('Escape'); await q.waitForTimeout(500); await vis(q, true); await vis(q, false); await q.waitForTimeout(3500);
          const j2 = await jour();
          ok('0.73.0 — B1 : app restée ouverte passé minuit, reprise le matin : pas rechargée sous une feuille ouverte ; au retour suivant, rechargée sur le nouveau jour (« Mardi 24 novembre », plus lundi 23)', /lundi 23 novembre/i.test(j0.hud) && j1.mark === 1 && j1.sheet && j2.mark === 0 && /mardi 24 novembre/i.test(j2.hud), JSON.stringify([j0, j1, j2]));
          /* une écriture « Dans 5 s » en attente quand l'app passe derrière : le rechargement attend qu'elle soit partie */
          await q.evaluate(() => { window.__b1jour = 2; document.getElementById('gs-btn').click(); }); await q.waitForTimeout(300); await q.fill('#gs-in', 'attestation école'); await q.waitForTimeout(400);
          await q.evaluate(() => { const r = [...document.querySelectorAll('#gsearch .gs-row')].find((y) => /Envoyer l.attestation/.test(y.textContent)); if (r) r.click(); }); await q.waitForTimeout(600);
          await jusqua(q, () => !document.getElementById('sheet').hidden && [...document.querySelectorAll('#sheet button')].some((y) => /^C'est fait/.test(y.textContent.trim())));   /* 30/11 : la feuille est ouverte (sous charge, elle ne l'était pas toujours après un délai fixe, et « C'est fait » n'était pas touché) */
          await q.evaluate(() => { const x = [...document.querySelectorAll('#sheet button')].find((y) => /^C'est fait/.test(y.textContent.trim())); if (x) x.click(); }); await q.waitForTimeout(400);
          await vis(q, true); await q.clock.setFixedTime(new Date('2026-11-25T08:00:00')); await vis(q, false); await q.waitForTimeout(2000);
          const w1 = await jour(); await q.waitForTimeout(5000);
          await jusqua(q, () => (window.__calls || []).some((c) => c.tool === 'update_values' && /^'?Échéances'?!/.test(c.input.range || '') && /"Fait"/.test(JSON.stringify(c.input.values))), null, 10000);
          const w2 = await q.evaluate(() => ({mark: window.__b1jour || 0, ecrit: (window.__calls || []).some((c) => c.tool === 'update_values' && /^'?Échéances'?!/.test(c.input.range || '') && /"Fait"/.test(JSON.stringify(c.input.values)))}));
          await q.waitForTimeout(23000); let w3 = await jour().catch(() => ({mark: -1, today: ''})); for (let k = 0; k < 30 && w3.mark !== 0; k++) { await q.waitForTimeout(500); w3 = await jour().catch(() => ({mark: -1, today: ''})); }   /* 30/11 : sous charge, le rechargement peut finir un peu après */
          ok('0.73.0 — B1 : une écriture « Dans 5 s » encore en attente au changement de jour : la page attend qu’elle soit partie (statut « Fait » écrit), puis se recharge sur le nouveau jour', w1.mark === 2 && w2.mark === 2 && w2.ecrit && w3.mark === 0 && /\b25\b/.test(w3.today) && /nov/.test(w3.today), JSON.stringify([w1, w2, w3]));
          await ctx.close(); }
        /* page#3 : une question tapée dans la discussion, puis la discussion fermée sans l'envoyer (le brouillon est gardé hors du champ) :
           passé minuit, le retour ne recharge pas la page et le texte reste ; une fois vidé, le retour suivant passe au nouveau jour */
        { const ctx = await b.newContext({...devices['iPhone 15 Pro Max']}); await ctx.addInitScript(PAUSE_INIT); const q = await ctx.newPage(); q.on('pageerror', (e) => errs.push('B1 brouillon : ' + e.message));
          await q.clock.setFixedTime(new Date('2026-11-23T23:50:00')); await q.goto(base + '#accueil'); await q.waitForTimeout(3000);
          await q.evaluate(() => { window.__b1jour = 3; });
          await q.tap('.talk-slot .jv-btn'); await q.waitForTimeout(900); await q.fill('#chat-in', 'Une longue question pour Claude, pas encore envoyée (essai)'); await q.keyboard.press('Escape'); await q.waitForTimeout(600);
          const ferme = await q.evaluate(() => document.getElementById('chat').hidden);
          await vis(q, true); await q.clock.setFixedTime(new Date('2026-11-24T08:00:00')); await vis(q, false); await q.waitForTimeout(2500);
          const d1 = await q.evaluate(() => ({mark: window.__b1jour || 0, brouillon: (document.getElementById('chat-in') || {}).value || ''}));
          await q.evaluate(() => { const c = document.getElementById('chat-in'); if (c) c.value = ''; }); await vis(q, true); await vis(q, false); await q.waitForTimeout(3500);
          const d2 = await q.evaluate(() => ({mark: window.__b1jour || 0, hud: (document.querySelector('.hud-date') || {}).textContent || ''}));
          ok('0.73.0 — B1 : un brouillon laissé dans la discussion fermée, passé minuit : pas de rechargement au retour, le texte reste ; vidé, la page passe au nouveau jour au retour suivant',
            ferme && d1.mark === 3 && /longue question/.test(d1.brouillon) && d2.mark === 0 && /mardi 24 novembre/i.test(d2.hud), JSON.stringify([ferme, d1, d2]));
          await ctx.close(); }
        /* échéances, dossiers, liens, page d'un bot, Achats, Papiers, adresses : sur les données d'exemple en direct, plus quelques lignes inventées */
        { const q = await page('#agenda'); const e0 = errs.length;
          await q.evaluate((r) => { const G = window.__G;
            G['Échéances'].push([r.d3, "Renouveler l'assurance habitation (essai)", 'Famille', '', 'À venir', 'Iris', '', 'À faire par moi'], [r.dm5, 'Fin de validité du badge (essai)', 'Papiers', '', 'À venir', 'Iris', '', 'Fin de validité']);
            G['Dossiers'].push(['Dossier sans date (essai)', 'En attente', 'Attendre la réponse', '', 'le syndic', '', '', 'Iris', '', ''], ['Toit qui fuit (essai)', 'En attente', 'Attendre la réponse', '', 'le syndic', r.dm12, '', 'Iris', r.dm12, '']);
            G['Canal'].push([r.d0, 'Iris', 'Tous', 'Question', 'Une question pour toute l’équipe (essai).', 'Fait', 'Réponse d’essai pour toute l’équipe.', '']);
            G['Prix'].push(['Bouilloire Essai Z', '', '', '', '', 'Fnac', '', '45', r.d0 + ' 09h00', 'Fnac', 'Suivi', '', '']);
            window.__ouv = []; window.open = (u) => { window.__ouv.push(String(u)); return null; };
            location.hash = '#voir-recent'; }, {d0: frD(0), d3: frD(3), dm5: frD(-5), dm12: frD(-12)});
          await q.waitForTimeout(2500); await q.evaluate(() => { location.hash = '#agenda'; }); await q.waitForTimeout(1200);
          const ouvre = async (cherche, ligne) => { await q.keyboard.press('Escape'); await q.waitForTimeout(250); await q.evaluate(() => document.getElementById('gs-btn').click()); await q.waitForTimeout(300); await q.fill('#gs-in', cherche); await q.waitForTimeout(400);
            await q.evaluate((x) => { const r = [...document.querySelectorAll('#gsearch .gs-row')].find((y) => y.textContent.includes(x)); if (r) r.click(); }, ligne); await q.waitForTimeout(2600); await ditFini(q);
            return q.evaluate(() => { const s = document.getElementById('sheet'); return s.hidden ? null : {say: (s.querySelector('.sheet-say') || {}).textContent || '', smart: (s.querySelector('.smart') || {}).textContent || '', txt: s.innerText.replace(/\s+/g, ' '), btns: [...s.querySelectorAll('button')].map((x) => x.textContent.trim())}; }); };
          const clic = (re) => q.evaluate((src) => { const r = new RegExp(src), x = [...document.querySelectorAll('#sheet button')].find((y) => r.test(y.textContent.trim())); if (x) x.click(); return !!x; }, re);
          /* page-1#8 : une date passée se dit au passé */
          const s1 = await ouvre('attestation école', "Envoyer l'attestation");
          ok('0.73.0 — B1 : une échéance « à faire par moi » en retard se dit au passé (« C’est à toi de jouer : en retard de 2 jours. », plus « …, il y a 2 jours »)', !!s1 && s1.say === "C'est à toi de jouer : en retard de 2 jours.", JSON.stringify(s1 && s1.say));
          /* page-1#7 : pas de « Fin de validité dans -5 j » */
          const s2 = await ouvre('badge essai', 'badge');
          ok('0.73.0 — B1 : une fin de validité passée n’a plus de conseil « Fin de validité dans -5 j » ; la feuille dit « Expirée depuis le… »', !!s2 && !/-\d/.test(s2.smart) && /Expirée depuis le/.test(s2.say), JSON.stringify(s2 && [s2.smart, s2.say]));
          /* page-1#9 : dossier sans date de dernier contact, et « du syndic » */
          const s3 = await ouvre('Dossier sans date', 'Dossier sans date');
          const s4 = await ouvre('Toit qui fuit', 'Toit qui fuit');
          ok('0.73.0 — B1 : dossier sans « Dernier contact » : ni « depuis 0 jours », ni date inventée, ni conseil ; un dossier vieux de 12 jours : « Sans nouvelles du syndic depuis 12 jours »', !!s3 && s3.say === "J'attends le syndic." && !/\b[01] jours|depuis le/.test(s3.txt) && !s3.smart && !!s4 && /Sans nouvelles du syndic depuis 12 jours/.test(s4.smart), JSON.stringify([s3 && [s3.say, s3.smart], s4 && s4.smart]));
          /* page-1#2 : « Ouvrir le document » et « Voir l'offre » ouvrent le lien ; sans lien, pas de bouton qui ne fait rien */
          const s5 = await ouvre('validité attestation assurance', "validité de l'attestation"); const o5 = await clic('^Ouvrir le document'); await q.waitForTimeout(400);
          const s6 = await ouvre('Robot Alpha offre lancement', 'offre de lancement'); const o6 = await clic("^Voir l'offre"); await q.waitForTimeout(400);
          const s7 = await ouvre('Black Friday', 'Black Friday');
          const ouv = await q.evaluate(() => window.__ouv.slice());
          ok('0.73.0 — B1 : « Ouvrir le document » (fin de validité) ouvre le lien Drive du papier ; « Voir l’offre » ouvre la page du vendeur du prix suivi ; une offre sans lien n’a plus de « Voir l’offre » qui ne fait rien', !!s5 && o5 && !!s6 && o6 && ouv[0] === 'https://drive.google.com/file/d/abc/view' && ouv[1] === 'https://example.org/x7' && !!s7 && !s7.btns.some((x) => /^Voir l'offre/.test(x)), JSON.stringify([o5, o6, ouv, s7 && s7.btns]));
          /* page-1#4 : « Prévoir la prochaine » ajoute une ligne neuve dans Échéances (même jour l'an prochain), sans ligne Canal ni écriture sur l'ancienne */
          await ouvre('Renouveler assurance habitation', 'Renouveler'); const c0 = await q.evaluate(() => window.__calls.length);
          const f1 = await clic("^C'est fait"); await q.waitForTimeout(700); const f2 = await clic('^Prévoir la prochaine'); await q.waitForTimeout(6500);
          const nx = await q.evaluate((c0) => window.__calls.slice(c0).map((c) => ({tool: c.tool, range: c.input.range || '', v: JSON.stringify(c.input.values || '')})), c0);
          const app = nx.filter((c) => c.tool === 'append_values' && /Renouveler l'assurance habitation/.test(c.v));
          ok('0.73.0 — B1 : « C’est fait » puis « Prévoir la prochaine » : une ligne neuve dans Échéances, le même jour l’an prochain, et aucune ligne Canal pour le bot', f1 && f2 && app.length === 1 && /^'?Échéances'?!A1/.test(app[0].range) && app[0].v.includes(frD(3, 1)) && /À venir/.test(app[0].v), JSON.stringify(nx));
          /* page-2#5 : une ligne du Canal pour « Tous » ne fait plus planter la page d'Iris */
          await q.keyboard.press('Escape'); await q.evaluate(() => { location.hash = '#equipe'; }); await q.waitForTimeout(1200);
          await q.evaluate(() => { const f = document.querySelector('.ux-seg [data-f="bots"]'); if (f) f.click(); }); await q.waitForTimeout(700);
          await q.evaluate(() => { const m = [...document.querySelectorAll('.team .mate')].find((x) => x.querySelector('b').textContent === 'Iris'); if (m) m.click(); }); await q.waitForTimeout(1200);
          ok('0.73.0 — B1 : la page d’Iris s’ouvre même avec une ligne du Canal « Pour : Tous » qui a une réponse (« Réponse de Tous »)', await q.evaluate(() => /Iris/.test(document.getElementById('view-title').textContent) && /Réponse de Tous/.test(document.getElementById('view').textContent)) && errs.length === e0, errs.slice(e0).join(' | '));
          /* page-2#10 : un produit sans seuils */
          await q.evaluate(() => { location.hash = '#achats'; }); await q.waitForTimeout(1500);
          const bo = await q.evaluate(() => { const c = [...document.querySelectorAll('#view .fam')].find((x) => /Bouilloire/.test(x.textContent)); return c ? {g: !!c.querySelector('.gauge'), t: c.innerText.replace(/\s+/g, ' ')} : null; });
          ok('0.73.0 — B1 : un produit suivi sans seuils : pas de jauge « Achat ≤ 0,00 € », et « Seuils pas encore fixés » au lieu de « Au-dessus de tes seuils »', !!bo && !bo.g && /Seuils pas encore fixés/.test(bo.t) && !/≤ 0,00|Au-dessus de tes seuils/.test(bo.t), JSON.stringify(bo));
          /* page-1#2 : « Ouvrir » d'un papier de Pilotage ouvre son lien Drive */
          await q.evaluate(() => { location.hash = '#papiers'; }); await q.waitForTimeout(1500);
          const op = await q.evaluate(() => { window.__ouv = []; const c = [...document.querySelectorAll('.pap-dates .card')].find((x) => /Attestation assurance/.test(x.textContent)); const bt = c && [...c.querySelectorAll('button')].find((y) => /^Ouvrir/.test(y.textContent.trim()) && !/^Ouvrir le/.test(y.textContent.trim())); if (bt) bt.click(); return !!bt; });
          await q.waitForTimeout(500);
          const op2 = await q.evaluate(() => ({ouv: window.__ouv.slice(), toast: document.getElementById('toasts').textContent}));
          ok('0.73.0 — B1 : Papiers, « Ouvrir » ouvre le lien Drive de l’onglet Papiers (plus seulement « Document ouvert : rien à écrire »)', op && op2.ouv.length === 1 && op2.ouv[0] === 'https://drive.google.com/file/d/abc/view' && !/Rien à écrire/.test(op2.toast), JSON.stringify(op2));
          /* page-2#14 : « 1 suivi » */
          await q.evaluate(() => { window.__G['Papiers'].splice(2); location.hash = '#voir-recent'; }); await q.waitForTimeout(2500); await q.evaluate(() => { location.hash = '#espaces'; }); await q.waitForTimeout(1200);
          ok('0.73.0 — B1 : Espaces, un seul papier suivi : « 1 suivi » (plus « 1 suivis »)', await q.evaluate(() => document.querySelector('.esp-tile[data-go="papiers"] .esp-v').textContent === '1 suivi'), await q.evaluate(() => document.querySelector('.esp-tile[data-go="papiers"] .esp-v').textContent));
          /* page-2#11 : « #__proto__ », « #constructor », « #toString » ne font plus planter le rendu */
          await q.context().close();
          const e1 = errs.length, q1 = await page('#__proto__');
          const a1 = await q1.evaluate(() => ({hud: !!document.querySelector('.hud'), t: document.getElementById('view-title').textContent}));
          await q1.context().close(); const q2 = await page('#constructor'); await q2.evaluate(() => { location.hash = '#toString'; }); await q2.waitForTimeout(800);
          const a2 = await q2.evaluate(() => ({hud: !!document.querySelector('.hud'), t: document.getElementById('view-title').textContent}));
          ok('0.73.0 — B1 : les adresses #__proto__, #constructor et #toString mènent à l’accueil, sans erreur ni titre « [object Object] »', a1.hud && a2.hud && !/object/i.test(a1.t + a2.t) && errs.length === e1, JSON.stringify([a1, a2, errs.slice(e1)]));
          await q2.context().close(); }
        /* page-1#3, pont-sw-voix#3, page-1#6 : la discussion (Claude simulé : un refus du serveur, puis deux échéances proposées) */
        { const ctx = await b.newContext({...devices['iPhone 15 Pro Max']}); await ctx.addInitScript(PAUSE_INIT);
          await ctx.addInitScript(() => { let c; Object.defineProperty(window, 'claude', {configurable: true, get: () => c, set: (v) => { const use0 = v.use; c = Object.assign({}, v, {use: async (n) => { const r = await use0(n); if (n !== 'sample' || !r) return r;
            const s = async (input, opts) => { const last = String((input[input.length - 1] || {}).content || '');
              if (/abonnement refus/.test(last)) throw {code: 'tool_error', message: 'Claude ne peut plus utiliser ton abonnement sur le serveur (essai) : vérifie la facturation.'};
              if (/promo du robot/.test(last)) { const t = (opts.tools || []).find((x) => x.name === 'ajouter_echeance');
                if (t) { await t.execute({sujet: 'Fin de la promo du robot (essai)', date: window.__b1iso, nature: 'Offre', remarque: 'vue en magasin'}); await t.execute({sujet: 'Inscription à la cantine (essai)', date: window.__b1iso, nature: 'Un bot s’en occupe', bot: 'Iris', remarque: 'avant la rentrée'}); }
                const tx = 'Je te propose ces deux échéances.'; if (opts.onText) opts.onText({text: tx, delta: tx}); return {text: tx}; }
              return r(input, opts); };
            return Object.assign(s, {limits: r.limits, json: r.json}); }}); }}); });
          const q = await ctx.newPage(); q.on('pageerror', (e) => errs.push('B1 discussion : ' + e.message));
          await q.goto(base); await q.waitForTimeout(3500); await q.evaluate((iso) => { window.__b1iso = iso; }, isoD(7));
          await q.tap('.talk-slot .jv-btn'); await q.waitForTimeout(1000);
          const dern = () => q.evaluate(() => { const m = [...document.querySelectorAll('#chat .msg.them p')]; return m.length ? m[m.length - 1].textContent : ''; });
          await q.fill('#chat-in', 'Test : abonnement refusé ?'); await q.tap('#chat .chat-row .btn.main'); await q.waitForTimeout(1500);
          const r1 = await dern();
          ok('0.73.0 — B1 : discussion, le message français du serveur (abonnement refusé) est dit tel quel, plus « Réponse interrompue : réessaie. »', /ne peut plus utiliser ton abonnement sur le serveur \(essai\)/.test(r1) && !/interrompue/.test(r1), r1);
          await q.fill('#chat-in', 'Rappelle-moi la fin de la promo du robot'); await q.tap('#chat .chat-row .btn.main'); await q.waitForTimeout(1800);
          const pr = await q.evaluate(() => [...document.querySelectorAll('#chat .msg.proposal.is-act')].map((x) => x.innerText.replace(/\s+/g, ' ')));
          const c0 = await q.evaluate(() => window.__calls.length);
          await q.evaluate(() => { const x = [...document.querySelectorAll('#chat .msg.proposal.is-act')].find((y) => /promo du robot/.test(y.textContent)); if (x) x.querySelector('.btn.main').click(); }); await q.waitForTimeout(6500);
          const ap = await q.evaluate((c0) => window.__calls.slice(c0).filter((c) => c.tool === 'append_values' && /promo du robot/.test(JSON.stringify(c.input.values))).map((c) => c.input.values[0]), c0);
          ok('0.73.0 — B1 : outil ajouter_echeance, nature « Offre » (valeur de Pilotage) et « Un bot s’en occupe » (apostrophe typographique) reconnues ; l’offre arrive dans Échéances en « Offre », domaine Achats', pr.length === 2 && /Offre qui se termine/.test(pr[0]) && /Un bot s'en occupe/.test(pr[1]) && ap.length === 1 && ap[0].includes('Offre') && ap[0].includes('Achats') && !ap[0].includes('À faire par moi'), JSON.stringify([pr, ap]));
          await ctx.close(); }
        /* page-2#1 : une lecture du Drive en échec ne se relance plus en boucle ; « Réessayer » relance une fois */
        { const q = await pageWith({fail: {folder_tree: 'tool_error'}}, '#papiers');
          const n1 = await q.evaluate(() => window.__calls.filter((c) => c.tool === 'folder_tree').length), carte = await q.evaluate(() => !!document.querySelector('.pap-note') && /Réessayer/.test(document.querySelector('.pap-note').textContent));
          await q.evaluate(() => { const x = [...document.querySelectorAll('.pap-note button')].find((y) => /Réessayer/.test(y.textContent)); if (x) x.click(); }); await q.waitForTimeout(1500);
          const n2 = await q.evaluate(() => window.__calls.filter((c) => c.tool === 'folder_tree').length);
          ok('0.73.0 — B1 : Papiers, Drive illisible : une seule lecture (plus de boucle), la carte « Drive illisible » et « Réessayer » s’affichent ; « Réessayer » relance une seule lecture', n1 === 1 && carte && n2 === 2 && await q.evaluate(() => !!document.querySelector('.pap-note')), JSON.stringify([n1, carte, n2]));
          await q.context().close(); }
        /* page-2#13 et page-2#6 : l'arbre du Drive qui arrive pendant une recherche ne ferme pas le clavier ; une réponse arrivée en retard est ignorée */
        { const ctx = await b.newContext({...devices['iPhone 15 Pro Max']}); await ctx.addInitScript(PAUSE_INIT);
          await ctx.addInitScript(() => { window.__lent = {pub: 3000, prive: 0}; let c; Object.defineProperty(window, 'claude', {configurable: true, get: () => c, set: (v) => { const use0 = v.use; c = Object.assign({}, v, {use: async (n) => { const r = await use0(n); if (n !== 'mcp' || !r) return r;
            const ct = r.callTool; return Object.assign({}, r, {callTool: (sv, t, i) => { const pr = ct(sv, t, i); if (t !== 'folder_tree') return pr; const ms = ((i && i.roots) || []).some((x) => x.key === 'prive') ? window.__lent.prive : window.__lent.pub; return pr.then((x) => new Promise((z) => setTimeout(() => z(x), ms))); }}); }}); }}); });
          const q = await ctx.newPage(); q.on('pageerror', (e) => errs.push('B1 papiers lents : ' + e.message));
          await q.goto(base + '#papiers'); await q.waitForTimeout(1500);
          const avant = await q.evaluate(() => { const i = document.querySelector('.pap-search'); i.__b1 = 1; i.focus(); return !document.querySelector('.pt:not(.is-ghost)'); });
          await q.keyboard.type('passeport', {delay: 40}); await q.waitForTimeout(3000);
          const kb = await q.evaluate(() => ({meme: !!(document.activeElement && document.activeElement.__b1 === 1), val: document.activeElement && document.activeElement.value, res: document.querySelectorAll('.pap-res .pf').length, tuiles: document.querySelectorAll('.pt:not(.is-ghost)').length}));
          ok('0.73.0 — B1 : Papiers, l’arbre du Drive arrive pendant la saisie : le champ garde le clavier (même élément, même texte) et les résultats s’affichent', avant && kb.meme && kb.val === 'passeport' && kb.res >= 3, JSON.stringify(kb));
          await q.evaluate(() => { document.activeElement.blur(); }); await q.fill('.pap-search', ''); await q.waitForTimeout(300);
          await q.evaluate(() => { window.__lent = {pub: 50, prive: 900}; document.querySelector('.pap-priv').click(); }); await q.waitForTimeout(150);
          await q.evaluate(() => document.querySelector('.pap-priv').click()); await q.waitForTimeout(1600);
          const pv = await q.evaluate(() => ({h: [...document.querySelectorAll('.hm-h h2')].some((x) => x.textContent === 'Papiers privés'), t: [...document.querySelectorAll('.pt b')].some((x) => /Impôts|Banque/.test(x.textContent)), lien: (document.querySelector('.pap-priv') || {}).textContent || ''}));
          ok('0.73.0 — B1 : Papiers, « Afficher » puis aussitôt « Masquer » les papiers privés : la lecture des privés arrivée en retard est ignorée (rien de privé affiché)', !pv.h && !pv.t && /Afficher les papiers privés/.test(pv.lien), JSON.stringify(pv));
          await ctx.close(); }
        /* page-2#2 : Face ID ne se contourne plus (recherche, recherche partout, « Retirer », dossier resté ouvert) */
        { const ctx = await b.newContext({...devices['iPhone 15 Pro Max']}); await ctx.addInitScript(PAUSE_INIT); const q = await ctx.newPage(); q.on('pageerror', (e) => errs.push('B1 faceid : ' + e.message));
          const cdp = await ctx.newCDPSession(q); await cdp.send('WebAuthn.enable'); const {authenticatorId} = await cdp.send('WebAuthn.addVirtualAuthenticator', {options: {protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true}});
          const lb = base.replace('127.0.0.1', 'localhost');
          await q.goto(lb + '#papiers'); await q.waitForTimeout(2500);
          await q.evaluate(() => document.querySelector('.face-set').click()); await q.waitForTimeout(1200);
          await q.evaluate(() => localStorage.setItem('jarvis.papiers.prive', '1')); await q.reload(); await q.waitForTimeout(2800);
          await q.fill('.pap-search', 'impot'); await q.waitForTimeout(500);
          const f1 = await q.evaluate(() => document.querySelectorAll('.pap-res .pf').length);
          await q.fill('.pap-search', ''); await q.waitForTimeout(200);
          await q.evaluate(() => document.getElementById('gs-btn').click()); await q.waitForTimeout(300); await q.fill('#gs-in', 'impot'); await q.waitForTimeout(400);
          const f2 = await q.evaluate(() => [...document.querySelectorAll('#gsearch .gs-grp .gs-row')].filter((r) => /imp[ôo]t/i.test(r.textContent)).length);
          await q.evaluate(() => { const x = document.querySelector('#gsearch .gs-x'); if (x) x.click(); }); await q.waitForTimeout(300);
          await cdp.send('WebAuthn.setUserVerified', {authenticatorId, isUserVerified: false});
          await q.evaluate(() => { const x = document.querySelector('.face-note button'); if (x) x.click(); }); await q.waitForTimeout(2500);
          const f3 = await q.evaluate(() => !!localStorage.getItem('jarvis.faceid') && !!document.querySelector('.face-open'));
          await cdp.send('WebAuthn.setUserVerified', {authenticatorId, isUserVerified: true});
          await q.evaluate(() => document.querySelector('.face-open').click()); await q.waitForTimeout(1500);
          await q.evaluate(() => { const t = [...document.querySelectorAll('.pt')].find((x) => /Impôts/.test(x.textContent)); if (t) t.click(); }); await q.waitForTimeout(800);
          const f4 = await q.evaluate(() => /Impôts/.test((document.querySelector('.pap-h') || {}).textContent || ''));
          await q.evaluate(() => { location.hash = '#accueil'; }); await q.waitForTimeout(800);
          await q.clock.setFixedTime(new Date(Date.now() + 6 * 60000)); await q.evaluate(() => { location.hash = '#papiers'; }); await q.waitForTimeout(1200);
          const f5 = await q.evaluate(() => !document.querySelector('.pap-h') && !!document.querySelector('.face-open'));
          ok('0.73.0 — B1 : Face ID, papiers privés verrouillés : absents de la recherche de Papiers et de la recherche partout ; « Retirer » demande Face ID (refusé : la protection reste) ; un dossier privé resté ouvert ne se rouvre pas une fois le verrou revenu', f1 === 0 && f2 === 0 && f3 && f4 && f5, JSON.stringify([f1, f2, f3, f4, f5]));
          await ctx.close(); }
        /* page-2#3, page-2#14, page-2#9 : Radar, la facture du mois ne compte qu'une fois ; « Fixes (N) » = la liste ; abonnement trimestriel */
        { const ctx = await b.newContext({...devices['iPhone 15 Pro Max']}); await ctx.addInitScript(PAUSE_INIT);
          await ctx.addInitScript(() => { try { localStorage.setItem('jarvis.radar.reste', JSON.stringify({jusqua: 'paie', rev: {jour: 5, avance: true}, fx: [
            {id: 'tb1', service: 'Box essai', cat: 'Abonnements', montant: 40, jour: 28, rythme: 'mensuel', source: 'toi', prochain: {date: '2027-03-01', montant: 50}},
            {id: 'tb2', service: 'Ancien forfait essai', cat: 'Autres', montant: 10, jour: 3, rythme: 'mensuel', source: 'toi', fin: '2027-01-31'}]})); } catch (e) { /* rien */ } });
          const q = await ctx.newPage(); q.on('pageerror', (e) => errs.push('B1 radar : ' + e.message));
          await q.clock.setFixedTime(new Date('2027-02-20T10:00:00')); await q.goto(base + '#argent'); await q.waitForTimeout(3000);
          const rd = await q.evaluate(() => { const pn = [...document.querySelectorAll('.rad-fixes .panel')].find((x) => /^D’ici/.test((x.querySelector('h2') || {}).textContent || ''));
            return {rows: pn ? [...pn.querySelectorAll('.rad-fx')].map((x) => x.innerText.replace(/\s+/g, ' ')).filter((t) => /Box essai/.test(t)) : null, seg: (document.querySelector('.rad-seg button') || {}).textContent, liste: ([...document.querySelectorAll('.rad-fixes .panel h2')].find((x) => /^Mes dépenses fixes/.test(x.textContent)) || {}).textContent}; });
          ok('0.73.0 — B1 : Radar, prélèvement du 28 reporté au 1er mars (week-end) et facture de mars annoncée : comptée une seule fois (50 € le 01/03, plus deux fois) ; « Fixes (1) » comme « Mes dépenses fixes (1) » (une dépense finie ne compte plus)', !!rd.rows && rd.rows.length === 1 && /01\/03/.test(rd.rows[0]) && /50,00/.test(rd.rows[0]) && rd.seg === 'Fixes (1)' && rd.liste === 'Mes dépenses fixes (1)', JSON.stringify(rd));
          await q.evaluate(() => { window.__RADAR.abonnements.push({service: 'Assurance essai', cat: 'Assurances', prix: 45, rythme: 'trimestriel'}); const x = [...document.querySelectorAll('.rad-seg button')].find((y) => /^Abonnements/.test(y.textContent)); if (x) x.click(); }); await q.waitForTimeout(800);
          const ab = await q.evaluate(() => ([...document.querySelectorAll('.rad-abo')].find((x) => /Assurance essai/.test(x.textContent)) || {}).innerText || '');
          ok('0.73.0 — B1 : Radar, un abonnement trimestriel de 45 € : « 45,00 € par trimestre » et « 180,00 € par an » (plus « par mois »)', /45,00\s€ par trimestre/.test(ab) && /180,00\s€ par an/.test(ab), ab.replace(/\s+/g, ' '));
          await ctx.close(); }
        /* page-2#8 : « Mettre en pause » propose le vrai Black Friday et les soldes à venir */
        { const ctx = await b.newContext({...devices['iPhone 15 Pro Max']}); await ctx.addInitScript(PAUSE_INIT); const q = await ctx.newPage(); q.on('pageerror', (e) => errs.push('B1 pause : ' + e.message));
          await q.clock.setFixedTime(new Date('2026-11-24T10:00:00')); await q.goto(base + '#achats'); await q.waitForTimeout(3000);
          await q.evaluate(() => { const f = [...document.querySelectorAll('#view .fam')].find((x) => /Robot Alpha/.test(x.textContent)); if (f) f.querySelector('.fam-hit').click(); }); await q.waitForTimeout(1000);
          await q.evaluate(() => { const x = [...document.querySelectorAll('#view button')].find((y) => /^Mettre en pause/.test(y.textContent.trim())); if (x) x.click(); }); await q.waitForTimeout(1000);
          const ch = await q.evaluate(() => { const s = document.getElementById('sheet'); return s.hidden ? '' : s.innerText.replace(/\s+/g, ' '); });
          ok('0.73.0 — B1 : Achats, « Mettre en pause » le 24/11/2026 : « Jusqu’au Black Friday (27/11) » et « Jusqu’aux soldes de janvier (06/01) » (plus le 23/11 écrit en dur)', /Jusqu'au Black Friday \(27\/11\)/.test(ch) && /Jusqu'aux soldes de janvier \(06\/01\)/.test(ch) && !/23\/11/.test(ch), ch.slice(0, 300));
          await ctx.close(); }
        /* page-1#5 : « Réduire les animations » : aucune sphère gardée en mémoire */
        { const ctx = await b.newContext({...devices['iPhone 15 Pro Max'], reducedMotion: 'reduce'}); await ctx.addInitScript(PAUSE_INIT); const q = await ctx.newPage(); q.on('pageerror', (e) => errs.push('B1 sphères : ' + e.message));
          await q.goto(base + '#equipe'); await q.waitForTimeout(2500);
          for (const t of ['accueil', 'demandes', 'equipe', 'accueil', 'equipe']) { await q.evaluate((x) => { location.hash = '#' + x; }, t); await q.waitForTimeout(500); }
          const ns = await q.evaluate(() => ({n: window.__nSpheres(), vues: document.querySelectorAll('.chr canvas').length}));
          ok('0.73.0 — B1 : « Réduire les animations » : les sphères s’affichent, aucune n’est gardée pour une animation qui ne tourne pas (fuite de canevas)', ns.n === 0 && ns.vues > 0, JSON.stringify(ns));
          await ctx.close(); }
        /* page-1#11 : contexte WebGL perdu (iOS, mémoire) : les sphères restent dessinées, puis le globe revient */
        { const ctx = await b.newContext({...devices['iPhone 15 Pro Max']}); await ctx.addInitScript(PAUSE_INIT);
          await ctx.addInitScript(() => { const g0 = HTMLCanvasElement.prototype.getContext; window.__gls = []; HTMLCanvasElement.prototype.getContext = function (t, o) { const c = g0.call(this, t, o); if (t === 'webgl' && c && !this.isConnected && this.width === 512 && !window.__gls.includes(c)) window.__gls.push(c); return c; }; });
          const q = await ctx.newPage(); q.on('pageerror', (e) => errs.push('B1 webgl : ' + e.message));
          await q.goto(base + '#equipe'); await q.waitForTimeout(2500);
          const px = () => q.evaluate(() => { const cv = document.querySelector('.team .mate .chr canvas'); if (!cv) return -1; const g = cv.getContext('2d'), d = g.getImageData(Math.round(cv.width * 0.5), Math.round(cv.height * 0.24), 1, 1).data; return d[3]; });
          const w0 = await q.evaluate(() => window.__gls.length), a0 = await px();
          await q.evaluate(() => { window.__b1ext = window.__gls[0] && window.__gls[0].getExtension('WEBGL_lose_context'); if (window.__b1ext) window.__b1ext.loseContext(); }); await q.waitForTimeout(700);
          const a1 = await px();
          await q.evaluate(() => { if (window.__b1ext) window.__b1ext.restoreContext(); }); await q.waitForTimeout(900);
          const a2 = await px();
          /* avant : après la perte, seule la silhouette restait (pixel à moitié transparent, alpha 105), même une fois le contexte rendu */
          ok('0.73.0 — B1 : contexte WebGL perdu : les sphères restent pleines (dessin simple), puis le globe revient avec le contexte', w0 === 1 && a0 >= 250 && a1 >= 250 && a2 >= 250, JSON.stringify({w0, a0, a1, a2}));
          await ctx.close(); }
      }
    });
    await seg(32, async () => {
      /* Face ID pour les papiers privés (0.14.0) : authentificateur virtuel du navigateur, sur « localhost » (Face ID refuse une adresse IP) */
      { const ctx = await b.newContext({...devices['iPhone 15 Pro Max']}); const q = await ctx.newPage(); q.on('pageerror', (e) => errs.push('faceid : ' + e.message));
        const cdp = await ctx.newCDPSession(q); await cdp.send('WebAuthn.enable'); await cdp.send('WebAuthn.addVirtualAuthenticator', {options: {protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true}});
        const lb = base.replace('127.0.0.1', 'localhost');
        await q.goto(lb + '#papiers'); await q.waitForTimeout(2500);
        await q.evaluate(() => document.querySelector('.face-set').click()); await q.waitForTimeout(1200);
        const on = await q.evaluate(() => !!localStorage.getItem('jarvis.faceid') && !!document.querySelector('.face-note'));
        await q.evaluate(() => localStorage.setItem('jarvis.papiers.prive', '1')); await q.reload(); await q.waitForTimeout(2800);
        const locked = await q.evaluate(() => !!document.querySelector('.face-open') && ![...document.querySelectorAll('.hm-h')].some((x) => /Papiers privés/.test(x.textContent) && x.parentElement.querySelector('.pt')));
        await q.evaluate(() => document.querySelector('.face-open').click()); await q.waitForTimeout(1200);
        const open = await q.evaluate(() => !document.querySelector('.face-open') && [...document.querySelectorAll('.hm-h h2')].some((x) => x.textContent === 'Papiers privés') && document.querySelectorAll('.pt').length > 8);
        ok('Face ID : activé dans Papiers, papiers privés verrouillés au retour, ouverts après Face ID', on && locked && open, [on, locked, open].join(' '));
        await ctx.close(); }
    });
    await seg(33, async () => {
      /* 18/11/2026, passe globale : notifications (lien profond, bandeau qui se ferme, « Voir »), compteurs, Équipe, champs date */
      { p = await page('#accueil');
        const row = await p.evaluate(() => { let k = -1; window.__G['Canal'].forEach((x, i) => { if (i && x[1] === 'Rabie' && x[6]) k = i; }); return k + 1; });
        const nums = await p.evaluate(() => { const k = document.querySelector('.hud-ro.q-bl b'); return [(document.querySelector('#status .st.is-demande') || {}).textContent, (document.querySelector('.tab[data-tab="demandes"] .badge') || {}).textContent, k ? (k.textContent.match(/^\d+/) || [''])[0] : '', document.getElementById('view').innerText];   /* refonte UX : « pour toi » est le relevé de l'écran de JARVIS */ });
        const n0 = (nums[0].match(/^(\d+) pour toi$/) || [])[1];
        ok('compteurs : un seul « pour toi », le même dans l\'en-tête, la pastille et l\'accueil', n0 != null && nums[1] === n0 && nums[2] === n0, nums.slice(0, 3).join(' / '));
        ok('accueil : jamais « J-- » (voyage en cours ou passé)', !/J--/.test(nums[3]));
        p = await page('#voir-' + row);
        const sh = await p.evaluate(() => { const s = document.getElementById('sheet'); return [location.hash, s && !s.hidden ? s.innerText : '']; });
        ok('notification : « /#voir-<ligne du Canal> » ouvre ton ordre et la réponse du bot, l\'adresse revient à Pour moi', sh[0] === '#demandes' && /Ton ordre/i.test(sh[1]), sh[0] + ' ' + sh[1].slice(0, 80));
        await p.evaluate(() => document.getElementById('sheet-back').click()); await p.waitForTimeout(400);
        const add = (txt) => p.evaluate((t) => { const c = window.__G['Canal']; c.push([c[c.length - 1][0], 'Rabie', 'Iris', 'Ordre', t, 'À faire', '', '']); location.hash = '#voir-recent'; return c.length; }, txt);
        const answer = (r, txt) => p.evaluate(([rr, t]) => { const x = window.__G['Canal'][rr - 1]; x[5] = 'Fait'; x[6] = t; location.hash = '#voir-recent'; }, [r, txt]);
        const r1 = await add('Cherche le bail'); await p.waitForTimeout(1500); await answer(r1, 'Bail trouvé dans Logement.'); await p.waitForTimeout(2200);
        const a1 = await p.evaluate(() => [...document.querySelectorAll('.alert-t:not(.out)')].map((t) => t.innerText).join(' | '));
        await p.evaluate(() => { const v = [...document.querySelectorAll('.alert-t .btn')].find((x) => x.textContent === 'Voir'); if (v) v.click(); }); await p.waitForTimeout(2200);   /* la bulle du bot s'écrit lettre à lettre */
        const v1 = await p.evaluate(() => { const s = document.getElementById('sheet'); return [s && !s.hidden ? s.innerText : '', document.querySelectorAll('.alert-t:not(.out)').length]; });
        ok('notification dans l\'app : « Iris a répondu », « Voir » ouvre sa réponse et ferme le bandeau', /Iris a répondu/.test(a1) && /Bail trouvé dans Logement/.test(v1[0]) && v1[1] === 0, a1.slice(0, 80) + ' :: ' + v1[1] + ' ' + v1[0].slice(0, 120));
        await p.evaluate(() => document.getElementById('sheet-back').click()); await p.waitForTimeout(400);
        const r2 = await add('Cherche la quittance'); await p.waitForTimeout(1500); await answer(r2, 'Quittance de mai trouvée.'); await p.waitForTimeout(2200);
        const a2 = await p.evaluate(() => document.querySelectorAll('.alert-t:not(.out)').length);
        await p.evaluate(() => { const x = document.querySelector('.alert-t:not(.out) .toast-x'); if (x) x.click(); }); await p.waitForTimeout(500);
        const gone = await p.evaluate(() => [document.querySelectorAll('.alert-t:not(.out)').length, document.getElementById('sheet').hidden]);
        ok('notification dans l\'app : la croix la ferme sans rien ouvrir', a2 === 1 && gone[0] === 0 && gone[1] === true, a2 + ' ' + gone.join(' '));
        const rep = await p.evaluate(() => { const x = document.getElementById('pm-rep'); return x ? x.innerText : ''; });
        ok('Pour moi : « Réponses de tes bots » (3 derniers jours), la plus récente en tête', /Réponses de tes bots/.test(rep) && rep.indexOf('Quittance de mai trouvée') >= 0 && rep.indexOf('Quittance de mai trouvée') < rep.indexOf('Bail trouvé'), rep.slice(0, 120));
        const wait = await p.evaluate(() => { const x = document.getElementById('pm-wait'); return x ? (x.tagName !== 'DETAILS' || x.open) : null; });
        ok('Pour moi : « En attente, plus tard, en rappel » ouvert par défaut', wait === true, String(wait));
        p = await page('#equipe');
        const eq = await p.evaluate(() => [[...document.querySelectorAll('#view .panel h2')].map((x) => x.textContent).join(' | '), (document.querySelector('#view .stats') || {}).innerText || '']);
        ok('Équipe : plus de doublon « Échanges récents », des chiffres d\'équipe (ordres en cours, réponses)', !/Échanges récents/.test(eq[0]) && !/Tes ordres/.test(eq[0]) /* refonte UX : sous « Demandes » */ && /en cours/.test(eq[1]) && /répons/.test(eq[1]) && !/prix suivis|papiers/.test(eq[1]), eq.join(' :: ').replace(/\s+/g, ' ').slice(0, 160));
        p = await page('#agenda');
        const di = await p.evaluate(() => { const x = document.querySelector('input.inp[type="date"]'); if (!x) return null; const c = getComputedStyle(x); return c.minWidth + ' ' + c.appearance; });
        ok('Agenda : le champ date ne peut plus sortir de sa carte sur iPhone (largeur min. 0, sans apparence native)', di === '0px none', String(di)); }
    });
    await seg(34, async () => {
      /* 18/11/2026 : une échéance « Un bot s'en occupe » que le bot a faite (son Journal) sans passer sa ligne à « Fait » s'affiche faite */
      { p = await page('#agenda');
        await p.evaluate(() => { const G = window.__G, d = new Date(), p2 = (n) => String(n).padStart(2, '0'), dd = p2(d.getDate()) + '/' + p2(d.getMonth() + 1), fr = dd + '/' + d.getFullYear();
          G['Échéances'].push([fr, 'Timesheet Démo de la semaine du ' + dd, 'Travail', '', 'À venir', 'Chronos', '', "Un bot s'en occupe"], [fr, 'CRA Autre client du mois', 'Travail', '', 'À venir', 'Chronos', '', "Un bot s'en occupe"]);
          G['Journal'].push([fr + ' ' + p2(Math.max(0, d.getHours() - 1)) + 'h05', 'Chronos', 'ETAT', 'CRA Démo semaine du ' + dd, 'Soumis, en attente de validation.']);
          location.hash = '#voir-recent'; });
        await p.waitForTimeout(2500); await p.evaluate(() => { location.hash = '#agenda'; }); await p.waitForTimeout(1500);
        const rows = await p.evaluate(() => [...document.querySelectorAll('#view .dl-row, #view .agt-row')].map((x) => x.innerText.replace(/\s+/g, ' ')));
        const done = rows.some((t) => /Timesheet Démo .* · fait ✓/.test(t)), other = rows.some((t) => /CRA Autre client du mois/.test(t) && !/fait ✓/.test(t));
        await p.evaluate(() => { const x = [...document.querySelectorAll('#view .dl-row, #view .agt-row')].find((y) => /Timesheet Démo/.test(y.innerText)); if (x) x.click(); }); await p.waitForTimeout(1500);
        const sh = await p.evaluate(() => { const s = document.getElementById('sheet'); return s && !s.hidden ? s.innerText : ''; });
        ok('Agenda : une échéance qu\'un bot a faite (son Journal) s\'affiche « fait ✓ », sa feuille dit « Fait par Chronos » et propose « Oui, c\'est fait » (gratuit) ; une autre du même bot reste à venir', done && other && /Fait par Chronos/i.test(sh) && /Oui, c'est fait/.test(sh) && !/Fais-le maintenant/.test(sh), [done, other, sh.replace(/\s+/g, ' ').slice(0, 120)].join(' | ')); }
    });
    await seg(35, async () => {
      /* 0.23.0 : comparatif des variantes (préparé par Claude ; ici, celui des données d'exemple) */
      { p = await page('#achats');
        const lead = await p.evaluate(() => [...document.querySelectorAll('.fam-rqp')].map((x) => x.textContent).join(' | '));
        const pic = await p.evaluate(() => { const c = [...document.querySelectorAll('.fam-hit')].find((x) => /Beta/.test(x.textContent)); return !!(c && c.querySelector('.fam-ic.has-pic img')); });
        ok('Achats : la carte d\'un produit montre sa photo', pic);
        await p.evaluate(() => [...document.querySelectorAll('.fam-hit')].find((x) => /Beta/.test(x.textContent)).click()); await p.waitForTimeout(1200);
        const cp = await p.evaluate(() => { const pn = [...document.querySelectorAll('.panel')].find((x) => /^Le comparatif/.test((x.querySelector('h2') || {}).textContent || '')); return pn ? {t: pn.innerText, bars: pn.querySelectorAll('.cmp-bar').length, best: pn.querySelectorAll('.cmp-bar.is-best').length, pics: pn.querySelectorAll('.cmp-pic img').length, ex: document.querySelectorAll('.var-x').length, exT: (document.querySelector('.var-x') || {}).innerText || ''} : null; });
        ok('Achats : chaque produit dit son meilleur rapport qualité/prix', /Meilleur rapport qualité\/prix : (Absolute|Submarine) \(\d/.test(lead), lead);
        ok('Achats : comparatif clair (résumé, différence qui compte, photos, schéma par critère, qualité/prix au prix du jour, conseil, sources)', cp && /La différence qui compte/.test(cp.t) && /Rapport qualité\/prix/.test(cp.t) && /Le conseil de Claude/.test(cp.t) && cp.bars >= 8 && cp.best >= 2 && cp.pics === 2, JSON.stringify(cp && {bars: cp.bars, best: cp.best, pics: cp.pics}));
        const bars = await p.evaluate(() => { const c = [...document.querySelectorAll('.cmp-crit')].find((x) => /^Prix du jour/.test(x.textContent)); return c ? [...c.querySelectorAll('.cmp-bar')].map((b) => ({v: b.querySelector('.cmp-v').textContent, w: b.querySelector('.cmp-track i').getBoundingClientRect().width, best: b.classList.contains('is-best')})) : []; });
        ok('Achats : la barre est la valeur (le prix le plus bas a la barre la plus courte, en vert)', bars.length === 2 && bars[0].best && !bars[1].best && bars[0].w < bars[1].w && +bars[0].v < +bars[1].v, JSON.stringify(bars));
        ok('Achats : sous chaque variante, pour qui, à quoi elle sert, forces et limites, les deux notes', cp && cp.ex === 2 && /Pour qui/.test(cp.exT) && /À quoi elle sert/.test(cp.exT) && /Qualité\/prix \d/.test(cp.exT) && /Qualité \d/.test(cp.exT), cp && cp.exT.replace(/\s+/g, ' ').slice(0, 140)); }
    });
    await seg(36, async () => {
      /* 0.24.0 (19/11/2026) : Hologramme seul (classique retiré, Ambre et Néon essayés puis retirés à sa demande) */
      { p = await page('#achats');
        await p.evaluate(() => { try { localStorage.setItem('jarvis.theme', 'neon'); } catch (e) { /* rien */ } }); await p.reload(); await p.waitForTimeout(2000);
        const th = await p.evaluate(() => ({cls: document.documentElement.className, th: document.documentElement.getAttribute('data-th'), c1: getComputedStyle(document.documentElement).getPropertyValue('--c1').trim(), jv: getComputedStyle(document.documentElement).getPropertyValue('--jv1').trim()}));
        ok('thème : Hologramme seul, un ancien choix (classique, Ambre, Néon) retombe sur Hologramme', th.cls === 'theme-holo' && th.th === 'holo' && th.c1 === '56, 189, 248' && th.jv === '', JSON.stringify(th));
        await p.click('.tab[data-tab="espaces"]'); await p.waitForTimeout(600);
        ok('thème : plus de ligne « Thème » (un seul thème)', await p.evaluate(() => !document.querySelector('.theme-row, .th-pick') && !!document.querySelector('.esp-grid')));
      }
    });
    await seg(37, async () => {
      /* 0.24.0 : chercher un produit à partir d'une idée (ici, la recherche d'exemple et une recherche simulée) */
      { p = await page('#achats'); await versIdees(p);
        const f = await p.evaluate(() => { const b = document.querySelector('.idee-box'); return b && {idee: !!b.querySelector('#ix-idee'), pour: !!b.querySelector('#ix-pour'), min: !!b.querySelector('#ix-min'), max: !!b.querySelector('#ix-max'), n: b.querySelectorAll('#ix-n option').length, after: !!(b.closest('.idee-wrap') && b.closest('.idee-wrap').previousElementSibling && b.closest('.idee-wrap').previousElementSibling.classList.contains('dm-seg') && b.closest('.idee-wrap').offsetParent !== null)}; });
        ok('idées : « Trouver une idée » sous le filtre « Idées » d\'Achats (0.87.0) : idée, pour qui, budget min et max, 1 à 20 propositions', f && f.idee && f.pour && f.min && f.max && f.n === 20 && f.after, JSON.stringify(f));
        ok('idées : mes recherches (photo, pour qui, budget, nombre)', await p.evaluate(() => { const it = document.querySelector('.idee-it'); return !!it && /fille de 3 ans · 30 à 60 € · 6 propositions/.test(it.textContent) && !!it.querySelector('.idee-th.has-pic img'); }));
        await p.click('.idee-it'); await p.waitForTimeout(800);
        const pg = await p.evaluate(() => ({t: document.querySelector('.view-title').textContent, cards: document.querySelectorAll('.idee-card:not(.is-presque)').length, first: (document.querySelector('.idee-rank') || {}).textContent, why: !!document.querySelector('.cmp-key'), warn: [...document.querySelectorAll('.idee-warn')].map((x) => x.textContent).join('|'), note: [...document.querySelectorAll('.idee-note')].map((x) => x.textContent).join('|'), bars: document.querySelectorAll('.idee-card:not(.is-presque) .idee-bar').length, links: document.querySelectorAll('.idee-card:not(.is-presque) a.btn[target="_blank"]').length,
          presque: [...document.querySelectorAll('.idee-card.is-presque')].map((c) => c.querySelector('.idee-ecart').textContent + ' · ' + c.querySelector('.idee-nom').textContent), pistes: [...document.querySelectorAll('.idee-piste')].map((b) => b.textContent)}));
        ok('idées : la page des propositions (meilleur choix en tête, conseil, photo, prix TTC avec vendeur et date, pourquoi, forces et limites, deux notes, lien vers le vendeur)', /Maison de poupée/.test(pg.t) && pg.cards === 6 && pg.first === 'Meilleur choix' && pg.why && pg.bars === 12 && pg.links === 6, JSON.stringify(pg));
        ok('idées : un prix différent sur la page du vendeur est signalé ; une page illisible aussi', /64,90/.test(pg.warn) && /non revérifié/.test(pg.note), pg.warn + ' / ' + pg.note);
        /* 0.29.0 (son retour : « archi nulle, ça ne trouve que dalle ») : ce qui manque de peu n'est plus jeté, et les pistes de Claude se relancent d'un appui */
        ok('idées : « Presque » montre ce qui manque de peu, avec l\'écart ; « Pour en trouver plus » donne les pistes de Claude', pg.presque.length === 1 && /^10 € au-dessus · Maison lumineuse Étoile/.test(pg.presque[0]) && pg.pistes.length === 2 && /Monte le maximum à 70 €/.test(pg.pistes[0]) && /Relancer : Maison de poupée · 30 à 70 €/.test(pg.pistes[0]), JSON.stringify([pg.presque, pg.pistes]));
        await p.click('.idee-tri button:has-text("Prix")'); await p.waitForTimeout(300);
        const px = await p.evaluate(() => [...document.querySelectorAll('.idee-card:not(.is-presque) .idee-prix b')].map((x) => parseFloat(x.textContent.replace(/\s/g, '').replace(',', '.'))));
        ok('idées : tri par prix', px.length === 6 && px.every((v, i) => !i || v >= px[i - 1]), px.join(' '));
        await p.click('.idee-card .btn:has-text("Suivre le prix")'); await p.waitForTimeout(700);
        const sv = await p.evaluate(() => [...document.querySelectorAll('.pick-form input')].map((x) => x.value));
        ok('idées : « Suivre le prix » ouvre la fiche pour Kairos préremplie (produit, lien, prix max = budget)', /Cottage en tissu Doudou/.test(sv[0]) && /^https:/.test(sv[1]) && sv[2] === '60', sv.join(' | '));
        p = await page('#achats'); await versIdees(p);
        await p.fill('#ix-idee', 'Trottinette'); await p.fill('#ix-pour', 'garçon de 6 ans'); await p.fill('#ix-max', '50'); await p.selectOption('#ix-n', '3'); await p.click('.idee-go'); await p.waitForTimeout(500);
        const w = await p.evaluate(() => ({t: document.querySelector('.view-title').textContent, wait: !!document.querySelector('.cmp-wait .cmp-spin')}));
        await p.waitForTimeout(2800);
        const d = await p.evaluate(() => [...document.querySelectorAll('.idee-card:not(.is-presque) .idee-prix b')].map((x) => parseFloat(x.textContent.replace(/\s/g, '').replace(',', '.'))));
        ok('idées : une nouvelle recherche ouvre sa page (attente, puis propositions dans le budget, au nombre demandé)', /Trottinette/.test(w.t) && w.wait && d.length === 3 && d.every((v) => v <= 50), JSON.stringify(w) + ' ' + d.join(' '));
        await p.screenshot({path: path.join(SH, 'idees.png')});
        /* 0.29.0 : rien dans le budget, mais du « presque » : la recherche n'est plus « vide » ; la piste se relance et trouve */
        p = await page('#achats'); await versIdees(p);
        await p.fill('#ix-idee', 'Maison de poupée'); await p.fill('#ix-max', '30'); await p.selectOption('#ix-n', '4'); await p.click('.idee-go'); await p.waitForTimeout(3300);
        const v0 = await p.evaluate(() => ({vide: (document.querySelector('.idee-vide') || {}).textContent || '', titres: [...document.querySelectorAll('.panel-h h2')].map((x) => x.textContent), presque: [...document.querySelectorAll('.idee-card.is-presque .idee-ecart')].map((x) => x.textContent), pistes: [...document.querySelectorAll('.idee-piste b')].map((x) => x.textContent)}));
        ok('idées : rien dans le budget n\'est plus un échec muet : « Rien qui coche tout », puis le plus proche (5 € au-dessus) et une piste', /n’a rien trouvé qui respecte/.test(v0.vide) && v0.titres.includes('Presque') && v0.presque.length === 1 && /^5 € au-dessus$/.test(v0.presque[0]) && /Monte le maximum à 35 €/.test(v0.pistes[0] || ''), JSON.stringify(v0));
        await p.screenshot({path: path.join(SH, 'idees-presque.png')});
        await p.click('.idee-piste'); await p.waitForTimeout(3300);
        const v1 = await p.evaluate(() => ({t: document.querySelector('.view-title').textContent, sub: (document.querySelector('.idee-hero small') || {}).textContent || '', prix: [...document.querySelectorAll('.idee-card:not(.is-presque) .idee-prix b')].map((x) => x.textContent)}));
        ok('idées : une piste se relance d\'un appui (même idée, maximum monté à 35 €) et trouve', /Maison de poupée/.test(v1.t) && /jusqu’à 35 €/.test(v1.sub) && v1.prix.length === 1 && /34,90/.test(v1.prix[0]), JSON.stringify(v1));
        await p.click('.back-link'); await p.waitForTimeout(500);
        ok('idées : dans « Mes recherches », la recherche sans rien dans le budget dit « Rien dans ton budget · 1 presque »', await p.evaluate(() => [...document.querySelectorAll('.idee-it .idee-st')].some((x) => /^Rien dans ton budget · 1 presque/.test(x.textContent))), await p.evaluate(() => [...document.querySelectorAll('.idee-it .idee-st')].map((x) => x.textContent).join(' | ')));
      }
    });
    await seg(38, async () => {
      /* 19/11/2026 (capture : « 186 320 € TTC » pour une sortie à 18 €) : prix écrit en phrase, trajet en une ligne */
      { p = await page('#sorties');
        await p.evaluate(() => { const G = window.__G, d = new Date(Date.now() + 10 * 864e5), p2 = (n) => String(n).padStart(2, '0'), fr = p2(d.getDate()) + '/' + p2(d.getMonth() + 1) + '/' + d.getFullYear();
          G['Sorties'].push(['Lumières de test', 'Ville test', fr, fr, '18 € TTC au guichet (tarif unique 6 € × 3 personnes) ou 19,50 € TTC en ligne (6 € + 0,50 € de frais × 3)', 'Voiture : 5,7 km, 9 min depuis la mairie (itinéraire OSRM). Transports : bus 1, 14 min tout compris dont 7 min de bus (Rome2Rio, https://exemple.fr).', 'à partir de 3 ans', '', 'Proposée', fr, 'Ulysse', ''],
            ['Conte de test', 'Ville test', fr, fr, '0 € TTC (accès libre sur réservation)', '', '', '', 'Proposée', fr, 'Ulysse', '']);
          location.hash = '#voir-recent'; });
        await p.waitForTimeout(2500); await p.evaluate(() => { location.hash = '#sorties'; }); await p.waitForTimeout(1500);
        const t = await p.evaluate(() => [...document.querySelectorAll('#view .mchips')].map((x) => x.innerText.replace(/\s+/g, ' ')).join(' | '));
        ok('Sorties : un prix écrit en phrase donne son premier montant (« 18 € TTC au guichet », pas « 186 320 € »), 0 € = « Gratuit », trajet en une ligne', /18 € TTC au guichet/.test(t) && !/186/.test(t) && /Gratuit/.test(t) && /Voiture 9 min \(5,7 km\) · transports 14 min/.test(t) && !/rome2rio/i.test(t), t.slice(0, 200)); }
    });
    await seg(209, async () => {
      const q = await pageWith({grokOff: true, registre: true, commandes: true}, '#espaces');
      await calme(q);
      const visuels = await q.evaluate(async () => {
        const tiles = [...document.querySelectorAll('#view .esp-tile')];
        const fonds = tiles.map(t => getComputedStyle(t.querySelector('.esp-ic')).backgroundImage);
        const images = await Promise.all(fonds.map(async fond => {
          const image = new Image();
          image.src = fond.slice(5, -2);
          try { await image.decode(); return image.naturalWidth > 0; } catch { return false; }
        }));
        return {total: tiles.length, distincts: new Set(fonds).size, lisibles: images.filter(Boolean).length};
      });
      ok('Espaces, une illustration distincte et lisible pour chaque espace', visuels.total >= 16 &&
        visuels.total === visuels.distincts && visuels.total === visuels.lisibles, JSON.stringify(visuels));
      const verifier = async (mode) => {
        const resultat = await q.evaluate(() => {
          const t = document.querySelector('#view .esp-argent'), carte = t.getBoundingClientRect();
          const interieur = ['.esp-ic', '.esp-n', '.esp-v', '.esp-sig', '.rad-prive'].map(s => t.querySelector(s).getBoundingClientRect());
          const image = interieur[0], oeil = interieur.at(-1);
          const distincts = interieur.every((a, i) => interieur.slice(i + 1).every(b =>
            a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top));
          return {distincts, oeil: oeil.width >= 44 && oeil.height >= 44, visible: image.width >= 36 &&
            interieur.every(r => r.width > 0 && r.left >= carte.left && r.right <= carte.right && r.top >= carte.top && r.bottom <= carte.bottom),
            masque: !!t.querySelector('.rad-flou') && /Montant masqué/.test(t.querySelector('.esp-ouvrir').getAttribute('aria-label')) && !/\d/.test(t.querySelector('.esp-v').textContent),
            mode: t.classList.contains('es-grand') ? 'grand' : t.classList.contains('es-fav') ? 'petit' : 'liste'};
        });
        ok('Argent en format ' + mode + ', illustration, valeur, compteur et œil séparés', resultat.mode === mode && resultat.distincts &&
          resultat.oeil && resultat.visible && resultat.masque, JSON.stringify(resultat));
      };
      await q.addStyleTag({content: '#view *,#view *::before,#view *::after{animation:none!important;transition:none!important}'});
      await verifier('liste');
      for (const [mode, favoris] of [['grand', ['argent','travail','trafic']], ['petit', ['commandes','argent','achats']]]) {
        await q.evaluate(ids => localStorage.setItem('jv-favoris-espaces', JSON.stringify(ids)), favoris);
        await q.setViewportSize({width: mode === 'grand' ? 390 : 320, height: 844});
        await q.reload(); await prete(q); await calme(q);
        await verifier(mode);
        await q.tap('.esp-argent .rad-prive'); await calme(q);
        ok('Argent en favori ' + mode + ', révéler le montant sans ouvrir la fiche', q.url().endsWith('#espaces') &&
          /\d/.test(await q.textContent('.esp-argent .esp-v')));
      }
      await q.context().close();
    });
    await seg(196, async () => {
      const q = await pageWith({}, '#espaces');
      const tuile = '#view .esp-tile[data-go="argent"]', montant = tuile + ' .esp-v', oeil = '#view .rad-prive';
      const flou = (sel) => q.evaluate((s) => {
        const e = document.querySelector(s + ' .rad-flou');
        return !!e && getComputedStyle(e, '::before').filter.startsWith('blur(') && e.offsetWidth > 0;
      }, sel);
      ok('Argent : la tuile est floutée dès la première ouverture', await flou(montant) && !/\d/.test(await q.textContent(montant)));
      await q.tap(oeil); await calme(q);
      const total = await q.textContent(montant);
      ok('Argent : toucher l’œil révèle le total sans quitter Espaces', q.url().endsWith('#espaces') && /\d/.test(total));
      await q.tap(oeil); await calme(q);
      ok('Argent : un deuxième appui remasque la tuile', await flou(montant));
      await q.screenshot({path: path.join(SH, 'argent-prive-espaces.png')});
      await q.tap(tuile);
      await calme(q);
      const resume = '#view .rad-hero';
      const masque = async () => {
        const t = await q.textContent(resume);
        return !/\d\s*€/.test(t) && await flou(resume + ' .rad-big') && await flou(resume + ' .rad-deja-mois');
      };
      ok('Argent : reste, prélèvements et dépenses masqués en entrant', await masque());
      await q.screenshot({path: path.join(SH, 'argent-prive.png')});
      await q.tap(oeil); await calme(q);
      await q.evaluate(() => localStorage.setItem('jarvis.radar.reste', JSON.stringify({masquer: false})));
      await q.reload(); await prete(q);
      ok('Argent : recharger remasque même avec un ancien choix visible', await masque());
      await q.tap(oeil); await calme(q);
      ok('Argent : le total est visible avant de quitter l’application', await q.textContent(resume + ' .rad-big') === total);
      await q.evaluate(() => window.dispatchEvent(new Event('pagehide'))); await calme(q);
      ok('Argent : quitter l’application remasque le résumé', await masque());
      await q.tap(resume + ' .rad-deja-mois');
      await calme(q);
      ok('Argent : les totaux du mois restent masqués', await q.evaluate(() => {
        const montants = [...document.querySelectorAll('#view .rad-mois .rad-big')];
        return montants.length > 0 && montants.every((b) => /Montant masqué/.test(b.textContent));
      }));
      await q.tap(oeil); await calme(q);
      ok('Argent : l’œil du résumé réaffiche les montants', await q.textContent(resume + ' .rad-big') === total && /\d/.test(await q.textContent(resume + ' .rad-deja-mois .nw')));
      await q.tap('.tab[data-tab="espaces"]');
      await jusqua(q, (t) => document.querySelector('#view .esp-argent .esp-v')?.textContent === t, total);
      ok('Argent : le même choix s’applique à la tuile', await q.textContent(montant) === total);
      await q.tap(tuile); await calme(q);
      await q.tap(oeil); await calme(q);
      ok('Argent : le résumé peut aussi activer le masquage', await masque());
      await q.tap('.tab[data-tab="accueil"]'); await calme(q);
      ok('Argent : le reste à payer est aussi masqué sur l’accueil', await q.evaluate(() => /Montant masqué/.test(document.querySelector('#view .hud-ro[data-k="ARGENT"] b')?.textContent)));
      await q.context().close();
    });
    await seg(39, async () => {
      /* Radar (maquette du 21/11/2026, rubrique Argent) : prélèvements à venir, alertes, abonnements, total du mois, conseil Navigo ; données d'exemple */
      { p = await page('#argent'); await p.click('#view .rad-prive');
        const r0 = await p.evaluate(() => ({t: document.getElementById('view-title').textContent, k: (document.querySelector('.rad-hero .rad-k') || {}).textContent || '', big: (document.querySelector('.rad-hero .rad-big') || {}).textContent || '',
          chips: (document.querySelector('.rad-hero .mchips') || {}).textContent || '', segs: [...document.querySelectorAll('.rad-seg button')].map((x) => x.textContent), fixes: document.querySelectorAll('.rad-fixes').length,
          nav: (document.querySelector('.rad-nav b') || {}).textContent || '', large: document.documentElement.scrollWidth <= innerWidth + 1}));
        ok('Radar : la rubrique Argent s\'ouvre sur le reste à payer d\'ici la paie, 5 filtres (Fixes d\'abord), le conseil Navigo, sans déborder', r0.t === 'Argent' && /^Reste à payer d’ici ta paie du \S+ \d\d\/\d\d$/.test(r0.k) && /^\d[\d\s]*,\d\d €$/.test(r0.big)
          && /2 échéances sous 7 jours/.test(r0.chips) && /En plusieurs fois : 59,10 €/.test(r0.chips) && r0.segs.length === 5 && /^Fixes \(16\)$/.test(r0.segs[0]) && /^À venir \(7\)$/.test(r0.segs[1]) && r0.fixes === 1 && /^Navigo de .+ : reste en Liberté\+$/.test(r0.nav) && r0.large, JSON.stringify(r0));
        const avenir = () => p.evaluate(() => [...document.querySelectorAll('.rad-seg button')].find((x) => /^À venir/.test(x.textContent)).click()).then(() => p.waitForTimeout(400));
        await avenir();
        ok('Radar : à venir dans l\'ordre des dates ; le plus proche signalé, avec la hausse par rapport à l\'an dernier', await p.evaluate(() => { const c = [...document.querySelectorAll('.rad-due')], j = c.map((x) => +((x.querySelector('.ech-date span').textContent.match(/\d+/) || [0])[0]));
          return c.length === 7 && c[0].classList.contains('is-soon') && /dans 3 j/.test(c[0].textContent) && /\+33 % \(avant : 59,99 €\)/.test(c[0].textContent) && j.every((v, i) => !i || v >= j[i - 1]) && /montant à venir/.test(c[6].textContent); }));
        /* 0.68.0 : une échéance d'un paiement en plusieurs fois : son achat (PayPal, 4 fois, ce qui reste), « Voir le paiement » ; ni « Je garde » ni « Résilier » */
        ok('Radar 0.68 : dans « À venir », l’échéance d’un paiement en 4 fois dit son achat et ce qui reste, avec « Voir le paiement » (plus « Je garde », « Comparer », « Résilier »)', await p.evaluate(() => { const c = document.querySelector('.rad-due-ech'); if (!c) return false; const b = [...c.querySelectorAll('.row-actions button')].map((x) => x.textContent.trim());
          return /Paiement en 4 fois · PayPal/i.test(c.querySelector('.nature').textContent) && /Boutique/.test(c.textContent) && /reste 59,10 € sur 118,20 €/.test(c.textContent) && /Échéance 4 sur 4/.test(c.textContent) && b.join() === 'Voir le paiement' && !/Je garde|Résilier|Comparer/.test(c.textContent); }));
        await p.evaluate(() => [...document.querySelectorAll('.rad-due')][0].querySelector('.row-actions button').click()); await p.waitForTimeout(500);
        const r1 = await p.evaluate(() => ({kept: document.querySelector('.rad-due').classList.contains('is-kept') && /gardé/.test(document.querySelector('.rad-due .nature').textContent), toast: [...document.querySelectorAll('.toast')].some((x) => /Gardé/.test(x.textContent))}));
        await p.reload(); await p.waitForTimeout(1800); await p.click('#view .rad-prive'); await avenir();
        const r2 = await p.evaluate(() => ({kept: document.querySelector('.rad-due').classList.contains('is-kept'), p: document.querySelector('.rad-hero .mchips').textContent}));
        ok('Radar : « Je garde » marque le prélèvement, prévient, et tient après un rechargement (plus qu\'une échéance à surveiller dans les 7 jours)', r1.kept && r1.toast && r2.kept && /1 échéance sous 7 jours/.test(r2.p), JSON.stringify([r1, r2]));
        await p.evaluate(() => [...document.querySelectorAll('.rad-seg button')].find((x) => /^Alertes/.test(x.textContent)).click()); await p.waitForTimeout(400);
        ok('Radar : 4 alertes, une icône par type (paiement échoué, essai, hausse, montant inhabituel) ; plus d\'alerte sur la facture mobile (seul le prix de l\'abonnement compte)', await p.evaluate(() => { const a = [...document.querySelectorAll('.rad-alert')];
          return a.length === 4 && ['echec', 'essai', 'hausse', 'inhabituel'].every((k) => a.some((x) => x.classList.contains('is-' + k))) && !a.some((x) => /facture mobile/i.test(x.textContent)) && a.every((x) => x.querySelector('.hm-ic svg')) && /avant : 48,20 €/.test(a[3].textContent); }));
        await p.evaluate(() => document.querySelector('.rad-alert .row-actions button').click()); await p.waitForTimeout(400);
        ok('Radar : « Vu » retire l\'alerte et met les compteurs à jour', await p.evaluate(() => document.querySelectorAll('.rad-alert').length === 3 && [...document.querySelectorAll('.rad-seg button')].some((x) => x.textContent === 'Alertes (3)') && /3 alertes/.test(document.querySelector('.rad-hero .mchips').textContent)));
        /* 0.68.0 (« j'ai supprimé toutes les alertes par erreur… j'arrive plus à les récupérer ») : « Déjà vues » et « Remettre », et « Annuler » dans la notification */
        const vu1 = await p.evaluate(() => ({s: (document.querySelector('.rad-vues summary') || {}).textContent || '', annuler: [...document.querySelectorAll('.toast')].some((x) => /Vu/.test(x.textContent) && /Annuler/.test(x.textContent))}));
        await p.evaluate(() => { const d = document.querySelector('.rad-vues'); d.open = true; d.dispatchEvent(new Event('toggle')); }); await p.waitForTimeout(300);
        const vu2 = await p.evaluate(() => [...document.querySelectorAll('.rad-vues .rad-alert')].map((x) => x.innerText.replace(/\s+/g, ' ')));
        await p.evaluate(() => [...document.querySelectorAll('.rad-vues .rad-alert .row-actions button')].find((x) => /Remettre/.test(x.textContent)).click()); await p.waitForTimeout(400);
        const vu3 = await p.evaluate(() => document.querySelectorAll('.rad-alert').length === 4 && !document.querySelector('.rad-vues') && /4 alertes/.test(document.querySelector('.rad-hero .mchips').textContent));
        ok('Radar 0.68 : une alerte vue reste dans « Déjà vues (1) » (« Annuler » dans la notification) ; « Remettre » la rend (4 alertes)', vu1.s === 'Déjà vues (1)' && vu1.annuler && vu2.length === 1 && /Remettre/.test(vu2[0]) && /Paiement échoué/.test(vu2[0]) && vu3, JSON.stringify([vu1, vu2, vu3]));
        await p.evaluate(() => document.querySelector('.rad-alert .row-actions button').click()); await p.waitForTimeout(300);
        await p.evaluate(() => [...document.querySelectorAll('.rad-seg button')].find((x) => /^Abonnements/.test(x.textContent)).click()); await p.waitForTimeout(400);
        ok('Radar : abonnements rangés par catégorie, total juste (991,60 € par an, 82,63 € par mois), aucune ligne ne déborde', await p.evaluate(() => { const v = document.getElementById('view').getBoundingClientRect();
          return /9 abonnements : 991,60 € par an, soit 82,63 € par mois/.test(document.querySelector('.rad-tot').textContent) && document.querySelectorAll('#view .panel').length === 4 && document.querySelectorAll('.rad-abo').length === 9
            && [...document.querySelectorAll('.rad-abo')].every((x) => x.getBoundingClientRect().right <= v.right + 1) && /119,88 € par an/.test(document.querySelector('.rad-abo').textContent); }));
        await p.evaluate(() => [...document.querySelectorAll('.rad-seg button')].find((x) => x.textContent === 'Le mois').click()); await p.waitForTimeout(400);
        ok('Radar : le mois, un poste par barre, la plus longue pour le plus gros poste, comparé au mois précédent', await p.evaluate(() => { const b = [...document.querySelectorAll('.rad-bar')], w = b.map((x) => parseFloat(x.querySelector('.rad-bar-t i').style.width));
          return b.length === 5 && w[0] === 100 && w.every((v, i) => !i || v <= w[i - 1]) && /641,37 €, contre 598,20 € .+ \(\+7 %\)/.test(document.getElementById('view').textContent) && /10 commandes, 21,16 € en moyenne/.test(b[1].textContent); }));
        await p.screenshot({path: path.join(SH, 'radar-mois.png')});
        await p.evaluate(() => [...document.querySelectorAll('.rad-seg button')].find((x) => /^À venir/.test(x.textContent)).click()); await p.waitForTimeout(400);
        await p.evaluate(() => [...document.querySelectorAll('.rad-due')][1].querySelectorAll('.row-actions button')[1].click()); await p.waitForTimeout(800);
        ok('Radar : « Comparer avec Claude » ouvre la discussion avec la question déjà écrite (rien n\'est envoyé)', await p.evaluate(() => { const ta = document.getElementById('chat-in'); return !!ta && /Compare pour moi « Assistant IA » \(21,60 €, mensuel\)/.test(ta.value); }));
        p = await page('');
        await p.tap('.tab[data-tab="espaces"]'); await p.waitForTimeout(600);
        ok('Radar : la rubrique Argent est une tuile d’Espaces (maquette)', await p.evaluate(() => !!document.querySelector('.esp-tile[data-go="argent"]')));
        p = await page('#argent'); await p.screenshot({path: path.join(SH, 'radar.png')}); }
      /* Reste à payer (21/11/2026 ; ses choix : dans JARVIS, ses dépenses seulement, notification la veille + la page Radar). Date fixée au lundi
         23/11/2026 : paie le 28 (un samedi : avancée au vendredi 27) ; prélèvements du week-end et des jours fériés décalés au jour ouvré suivant. */
      { const ctx = await b.newContext({...devices['iPhone 15 Pro Max']}); await ctx.addInitScript(PAUSE_INIT); const q = await ctx.newPage(); q.on('pageerror', (e) => errs.push('reste à payer : ' + e.message));
        await q.clock.setFixedTime(new Date('2026-11-23T10:00:00')); await q.goto(base + '#argent'); await q.waitForTimeout(3000);
        await q.click('#view .rad-prive');
        const rs = () => q.evaluate(() => ({k: document.querySelector('.rad-k').textContent, big: document.querySelector('.rad-big').textContent, p: document.querySelector('.rad-hero p').textContent,
          prog: document.querySelector('.rad-prog-l').textContent, w: document.querySelector('.rad-prog i').style.width, rows: [...document.querySelectorAll('.rad-fixes > .panel:first-child .rad-fx')].map((x) => x.innerText.replace(/\s+/g, ' ').trim()),
          deja: (document.querySelector('.rad-deja summary') || {}).textContent || '', rules: document.querySelectorAll('.rad-rule').length, seg: (document.querySelector('.rad-seg button') || {}).textContent, large: document.documentElement.scrollWidth <= innerWidth + 1}));
        const ra = await rs();
        ok('Reste à payer : d\'ici la paie du 28 avancée au vendredi 27/11, 140,03 € en 4 prélèvements (celui du dimanche 22 part le lundi 23 ; l\'échéance d\'un paiement en 4 fois comptée) ; 1 435,07 € déjà prélevés depuis la paie du 28/10', ra.k === 'Reste à payer d’ici ta paie du ven. 27/11' && ra.big === '140,03 €'
          && /^4 prélèvements · prochain : Livraison de repas, abonnement, aujourd’hui, 5,99 €$/.test(ra.p) && /depuis ta paie du mer\. 28\/10 : 1\s435,07 €$/.test(ra.prog) && ra.w === '91%' && ra.rows.length === 4
          && /^lun\. 23\/11 Livraison de repas, abonnement Abonnements · décalé du dim\. 22\/11 5,99 €$/.test(ra.rows[0]) && /^mer\. 25\/11 Paiement en 4 fois : Boutique Ponctuel · annoncé par mail 29,55 €$/.test(ra.rows[1]) && /^jeu\. 26\/11 Console de jeux/.test(ra.rows[3])
          && /^Déjà prélevé \(12\) : 1\s435,07 €$/.test(ra.deja) && ra.rules === 16 && ra.large, JSON.stringify(ra));
        /* 0.68.0 (« les paiements en plusieurs fois ne sont pas bien gérés… rien ne s'affiche ») : un achat par ligne, sa fiche, « Plus à payer » et « Remettre » */
        const pl0 = await q.evaluate(() => ({h: (document.querySelector('.rad-plans .panel-h') || {}).innerText || '', row: (document.querySelector('.rad-plans .rad-plan') || {}).innerText || '', fin: (document.querySelector('.rad-plans-fin summary') || {}).textContent || ''}));
        await q.evaluate(() => document.querySelector('.rad-plans .rad-plan').click()); await q.waitForTimeout(800);
        const pl1 = await q.evaluate(() => ({l: [...document.querySelectorAll('.rad-plan-l li')].map((x) => x.textContent), b: [...document.querySelectorAll('.rad-plan-sheet button')].map((x) => x.textContent.trim())}));
        await q.evaluate(() => [...document.querySelectorAll('.rad-plan-sheet button')].find((x) => /Plus à payer/.test(x.textContent)).click()); await q.waitForTimeout(800);
        const pl2 = await rs(), pl2b = await q.evaluate(() => ({act: document.querySelectorAll('.rad-plans .rad-plan:not(.is-retire):not(.is-fini)').length, ret: document.querySelectorAll('.rad-plan.is-retire').length, chip: !!document.querySelector('.rad-chip-plans')}));
        await q.evaluate(() => document.querySelector('.rad-plan.is-retire').click()); await q.waitForTimeout(800);
        await q.evaluate(() => [...document.querySelectorAll('.rad-plan-sheet button')].find((x) => /Remettre/.test(x.textContent)).click()); await q.waitForTimeout(800);
        const pl3 = await rs();
        ok('Radar 0.68 : « En plusieurs fois » : l’achat (PayPal, 4 fois, 2 sur 4 payées, 59,10 € restent) ; sa fiche liste les 4 échéances ; « Plus à payer » sort l’échéance du reste à payer (110,48 €), « Remettre » la rend (140,03 €)',
          /^En plusieurs fois \(1\)\s+59,10 € restent$/.test(pl0.h) && /Boutique/.test(pl0.row) && /PayPal · 4 fois · 118,20 €/.test(pl0.row) && /2 sur 4 payées/.test(pl0.row) && /Terminés ou plus à payer \(1\)/.test(pl0.fin)
          && pl1.l.length === 4 && pl1.l.filter((x) => /payée/.test(x)).length === 2 && pl1.b.includes('Plus à payer') && pl2.big === '110,48 €' && !pl2.rows.some((x) => /Boutique/.test(x)) && pl2b.act === 0 && pl2b.ret === 1 && !pl2b.chip
          && pl3.big === '140,03 €' && pl3.rows.some((x) => /Paiement en 4 fois : Boutique/.test(x)), JSON.stringify([pl0, pl1, pl2.big, pl2b, pl3.big]));
        await q.evaluate(() => [...document.querySelectorAll('.rad-notif button')].find((x) => /exemple/.test(x.textContent)).click()); await q.waitForTimeout(500);
        const ex = await q.evaluate(() => [...document.querySelectorAll('.toast')].map((x) => x.textContent).join(' | '));
        ok('Reste à payer : l\'exemple de notification part la veille (mar. 24/11 à 19 h), avec tous les prélèvements d\'au moins 20 € du lendemain et le reste d\'ici la paie', /mar\. 24\/11 à 19 h : « Demain : 2 prélèvements \(Paiement en 4 fois : Boutique, 29,55 € ; Complémentaire santé, 24,50 €\)\. Reste à payer d’ici ta paie du ven\. 27\/11 : 134,04 €\. »/.test(ex), ex);
        await q.evaluate(() => [...document.querySelectorAll('.rad-to button')][1].click()); await q.waitForTimeout(400);
        const rb = await rs();
        ok('Reste à payer : « Jusqu\'à la fin du mois » donne 161,63 € (le prélèvement du dimanche 29 part le lundi 30) et 1 413,47 € déjà prélevés depuis le 1er novembre', rb.k === 'Reste à payer d’ici la fin du mois (lun. 30/11)' && rb.big === '161,63 €' && rb.rows.length === 5
          && /^lun\. 30\/11 Assistant IA .*décalé du dim\. 29\/11/.test(rb.rows[4]) && /depuis le 1er novembre : 1\s413,47 €$/.test(rb.prog), JSON.stringify(rb));
        const ajoute = async (nom, mt, j) => { await q.evaluate(() => [...document.querySelectorAll('.rad-act button')][0].click()); await q.waitForTimeout(700);
          await q.fill('.rad-form input[type="text"]', nom); await q.fill('.rad-form input[inputmode="decimal"]', mt); await q.fill('.rad-form input[type="number"]', j);
          await q.evaluate(() => document.querySelector('.rad-form button[type="submit"]').click()); await q.waitForTimeout(700); };
        await ajoute('Salle de sport', '29,90', '26');
        const rc = await rs(); await q.reload(); await q.waitForTimeout(2500); await q.click('#view .rad-prive'); const rd = await rs();
        ok('Reste à payer : une dépense fixe ajoutée (29,90 € le 26) compte tout de suite (191,53 €) ; l\'ajout et « fin du mois » tiennent après un rechargement', rc.big === '191,53 €' && rc.rules === 17 && rd.big === '191,53 €' && /fin du mois/.test(rd.k) && rd.seg === 'Fixes (17)', JSON.stringify([rc, rd]));
        await q.evaluate(() => [...document.querySelectorAll('.rad-to button')][0].click()); await q.waitForTimeout(300);
        await q.evaluate(() => [...document.querySelectorAll('.rad-act button')][1].click()); await q.waitForTimeout(700);
        await q.selectOption('.rad-form select', 'dernier'); await q.evaluate(() => document.querySelector('.rad-form button[type="submit"]').click()); await q.waitForTimeout(700);
        const re = await rs();
        ok('Reste à payer : paie au dernier jour du mois (lundi 30/11) : le reste court jusqu\'au 30 (191,53 €)', re.k === 'Reste à payer d’ici ta paie du lun. 30/11' && re.big === '191,53 €', JSON.stringify(re));
        await q.evaluate(() => [...document.querySelectorAll('.rad-rule')].find((x) => /Salle de sport/.test(x.textContent)).click()); await q.waitForTimeout(700);
        await q.evaluate(() => [...document.querySelectorAll('.rad-form button')].find((x) => /Retirer/.test(x.textContent)).click()); await q.waitForTimeout(700);
        const rf = await rs();
        ok('Reste à payer : « Retirer cette dépense » l\'enlève du calcul (161,63 € d\'ici la paie du 30/11)', rf.big === '161,63 €' && rf.rules === 16, JSON.stringify(rf));
        await ajoute('Cotisation', '40', '11');
        const fer = await q.evaluate(() => { document.querySelector('.rad-deja').open = true; return [...document.querySelectorAll('.rad-deja .rad-fx')].map((x) => x.innerText.replace(/\s+/g, ' ').trim()); });
        ok('Reste à payer : un prélèvement prévu le 11 novembre (férié) part le jeudi 12', fer.some((x) => /^jeu\. 12\/11 Cotisation Autres · décalé du mer\. 11\/11 40,00 €$/.test(x)), JSON.stringify(fer));
        /* les dépenses trouvées dans ses mails : « Ajouter » (Stockage en ligne, le 14 : un samedi, donc le lundi 16, déjà passé) et « Pas une dépense fixe » */
        const pr0 = await q.evaluate(() => [...document.querySelectorAll('.rad-prop')].map((x) => x.innerText.replace(/\s+/g, ' ')));
        await q.evaluate(() => [...document.querySelectorAll('.rad-prop')].find((x) => /Stockage en ligne/.test(x.textContent)).querySelector('.row-actions button').click()); await q.waitForTimeout(600);
        await q.evaluate(() => [...[...document.querySelectorAll('.rad-prop')].find((x) => /Club de sport/.test(x.textContent)).querySelectorAll('.row-actions button')].find((b) => /Pas une/.test(b.textContent)).click()); await q.waitForTimeout(600);
        const pr1 = await q.evaluate(() => { document.querySelector('.rad-deja').open = true; return {props: document.querySelectorAll('.rad-prop').length, rules: document.querySelectorAll('.rad-rule').length, deja: [...document.querySelectorAll('.rad-deja .rad-fx')].map((x) => x.innerText.replace(/\s+/g, ' ').trim())}; });
        /* 0.49.0 : une dépense dont le montant n'est que dans la pièce jointe : « montant à compléter », « Ajouter » ouvre la feuille */
        await q.evaluate(() => [...document.querySelectorAll('.rad-prop')].find((x) => /Garde d’enfant/.test(x.textContent)).querySelector('.row-actions button').click()); await q.waitForTimeout(700);
        const vide = await q.evaluate(() => document.querySelector('.rad-form input[inputmode="decimal"]').value);
        await q.fill('.rad-form input[inputmode="decimal"]', '310'); await q.evaluate(() => document.querySelector('.rad-form button[type="submit"]').click()); await q.waitForTimeout(700);
        await q.reload(); await q.waitForTimeout(2500);
        const pr2 = await q.evaluate(() => ({props: document.querySelectorAll('.rad-prop').length, rules: [...document.querySelectorAll('.rad-rule')].map((x) => x.innerText.replace(/\s+/g, ' '))}));
        ok('Reste à payer : 3 dépenses trouvées dans les mails à valider ; « Ajouter » la range (déjà prélevée le lundi 16), « Pas une dépense fixe » l\'écarte, et c\'est gardé après un rechargement',
          pr0.length === 3 && pr0.some((x) => /Stockage en ligne/.test(x) && /le 14 de chaque mois · vue 12 fois, depuis 11\/2025/.test(x)) && pr1.props === 1 && pr1.rules === 18 && pr1.deja.some((x) => /^lun\. 16\/11 Stockage en ligne Abonnements · décalé du sam\. 14\/11 1,99 €$/.test(x)), JSON.stringify([pr0, pr1]));
        ok('Reste à payer : une dépense « montant à compléter » (vers le 5 de chaque mois) s\'ajoute en saisissant son montant (310 €)', pr0.some((x) => /Garde d’enfant/.test(x) && /vers le 5 de chaque mois/.test(x) && /montant à compléter/.test(x)) && vide === '' && pr2.props === 0 && pr2.rules.length === 19
          && pr2.rules.some((x) => /Garde d’enfant \(exemple\) .*310,00 €/.test(x)), JSON.stringify([vide, pr2]));
        /* 0.50.0 : la preuve de chaque proposition (dernier mail) ; les raccourcis pour ce qu'aucun mail n'annonce */
        ok('Reste à payer : chaque dépense proposée montre son dernier mail (objet et date)', pr0.every((x) => /Dernier mail : « .+ », le \d\d\/\d\d/.test(x)), JSON.stringify(pr0));
        const rac0 = await q.evaluate(() => [...document.querySelectorAll('.rad-raccourci')].map((x) => x.textContent));
        await q.evaluate(() => [...document.querySelectorAll('.rad-raccourci')].find((x) => /Mutuelle/.test(x.textContent)).click()); await q.waitForTimeout(700);
        const nomPre = await q.evaluate(() => document.querySelector('.rad-form input[type="text"]').value);
        await q.fill('.rad-form input[inputmode="decimal"]', '24'); await q.fill('.rad-form input[type="number"]', '3'); await q.evaluate(() => document.querySelector('.rad-form button[type="submit"]').click()); await q.waitForTimeout(700);
        const rac1 = await q.evaluate(() => ({chips: [...document.querySelectorAll('.rad-raccourci')].map((x) => x.textContent), rules: [...document.querySelectorAll('.rad-rule')].map((x) => x.innerText.replace(/\s+/g, ' '))}));
        ok('Reste à payer : raccourcis « sans mail » (crédit déjà là : pas proposé ; « + Mutuelle » ouvre la feuille au nom écrit, et disparaît une fois ajoutée)', !rac0.some((x) => /Crédit immobilier/.test(x)) && rac0.some((x) => /Mutuelle/.test(x)) && nomPre === 'Mutuelle'
          && !rac1.chips.some((x) => /Mutuelle/.test(x)) && rac1.rules.some((x) => /^Mutuelle le 3 de chaque mois · ajouté par toi 24,00 €$/.test(x)), JSON.stringify([rac0, nomPre, rac1.chips]));
        await q.screenshot({path: path.join(SH, 'radar-reste.png')}); await ctx.close(); }
      // 0.73.0 — B2-page-3-4
      /* 0.97.0 : le CRA signé déposé sur le portail par Hermes après son oui (scénarios « reponses » + « signe ») : la carte « CRA du mois », sa feuille, la ligne de « Pour moi » */
      { const carte = (q) => q.evaluate(() => { const k = document.querySelector('.trv-card[data-trv="mois"]'); return {fait: k.querySelectorAll('.trv-et .fait').length, bloque: (k.querySelector('.trv-et .bloque') || {}).textContent || '', alerte: [...k.querySelectorAll('.trv-alerte')].map((x) => x.textContent), signe: [...k.querySelectorAll('.trv-signe')].map((x) => x.getAttribute('data-signe') + ' ' + x.textContent), liens: k.querySelectorAll('a').length}; });
        const feuille = async (q) => { await q.evaluate(() => document.querySelector('.trv-card[data-trv="mois"]').click()); await q.waitForTimeout(700);
          return q.evaluate(() => ({acts: [...document.querySelectorAll('#sheet .sheet-actions .btn')].map((x) => x.firstChild.textContent.trim()), signe: [...document.querySelectorAll('#sheet .trv-signe')].map((x) => x.getAttribute('data-signe') + ' ' + [...x.querySelectorAll('p')].map((p) => p.textContent).join(' | ')), lien: [...document.querySelectorAll('#sheet .trv-signe a.trv-ouvrir')].map((a) => a.textContent + ' ' + a.getAttribute('href'))})); };
        const appui = async (q, re) => { await q.evaluate((src) => [...document.querySelectorAll('#sheet .sheet-actions .btn')].find((x) => new RegExp(src).test(x.textContent)).click(), re); await q.waitForTimeout(700); };
        const toasts = (q) => q.evaluate(() => [...document.querySelectorAll('#toasts .toast')].map((x) => x.textContent).join(' || '));
        let q = await pageWith({reponses: true, signe: 'pret'}, '#travail'); await q.waitForTimeout(1200);
        const c = await carte(q), s = await feuille(q);
        ok('0.97 : CRA signé prêt : la carte dit « À toi : CRA signé reçu : Hermes le dépose sur le portail ? » avec le fichier et sa taille ; « Rattaché » reste en cours', c.fait === 4 && c.alerte.some((x) => /^À toi : CRA signé reçu : Hermes le dépose sur le portail \? « CRA signé\.pdf », 47 Ko\. Il a trouvé où le déposer \(essai à blanc : rien n’est déposé\)\./.test(x)) && c.liens === 0, JSON.stringify(c));
        ok('0.97 : feuille : « Oui, déposer » puis « Je le fais moi-même » (plus de « C’est rattaché » tant qu’il n’a pas choisi) ; le fichier, sa taille et « Ouvrir le mail »', s.acts[0] === 'Oui, déposer' && s.acts[1] === 'Je le fais moi-même' && !s.acts.includes('C’est rattaché') && s.signe.length === 1 && s.signe[0] === 'pret Fichier : CRA signé.pdf · 47 Ko' && s.lien.join() === 'Ouvrir le mail https://mail.google.com/mail/#all/filcra0001', JSON.stringify(s));
        await appui(q, '^Oui, déposer'); await q.waitForTimeout(2200);   /* la question s'écrit lettre à lettre */
        const conf = await q.evaluate(() => ({texte: document.getElementById('sheet').textContent.replace(/\s+/g, ' '), oui: [...document.querySelectorAll('#sheet .sa-main .btn.danger-fill')].map((x) => x.textContent), fichier: !!document.querySelector('#sheet .trv-signe')}));
        ok('0.97 : « Oui, déposer » demande une confirmation, en un appui : « Hermes dépose « CRA signé.pdf » (47 Ko) sur le portail ? », le fichier reste affiché, bouton « Oui, déposer »', /Hermes dépose « CRA signé\.pdf » \(47 Ko\) sur le portail \?/.test(conf.texte) && conf.oui.join() === 'Oui, déposer' && conf.fichier, JSON.stringify([conf.oui, conf.fichier]));
        await q.evaluate(() => document.querySelector('#sheet .sa-main .btn.danger-fill').click()); await q.waitForTimeout(900);
        const c2 = await carte(q), t2 = await toasts(q), s2 = await feuille(q);
        ok('0.97 : son oui donné : « Ton oui est noté : Hermes dépose… » dans la carte, plus de « À toi » pour le CRA signé, plus aucun bouton de dépôt', /Ton oui est noté/.test(t2) && c2.signe.length === 1 && /^oui Ton oui est noté : Hermes dépose le CRA signé sur le portail/.test(c2.signe[0]) && !c2.alerte.some((x) => /CRA signé/.test(x)) && !s2.acts.some((x) => /déposer|moi-même|rattaché/i.test(x)), JSON.stringify([t2, c2, s2.acts]));
        await q.context().close();
        q = await pageWith({reponses: true, signe: 'pret'}, '#travail'); await q.waitForTimeout(1200); await feuille(q); await appui(q, '^Je le fais moi-même'); await q.waitForTimeout(400);
        const c3 = await carte(q), t3 = await toasts(q), s3 = await feuille(q);
        ok('0.97 : « Je le fais moi-même » : l’ancien chemin revient (« à rattacher sur le portail », « C’est rattaché » en premier)', /Dépose-le sur le portail, puis « C’est rattaché »/.test(t3) && c3.alerte.some((x) => /^À toi : CRA signé reçu : à rattacher sur le portail/.test(x)) && s3.acts[0] === 'C’est rattaché' && !s3.acts.includes('Oui, déposer'), JSON.stringify([t3, c3.alerte, s3.acts]));
        await q.context().close();
        q = await pageWith({reponses: true, signe: 'pret'}, '#demandes'); await q.waitForTimeout(2600);
        const l = await q.evaluate(() => [...document.querySelectorAll('.pm-travail')].map((x) => ({t: x.firstElementChild.textContent, toi: x.classList.contains('toi')})));
        ok('0.97 : « Pour moi » : la ligne de Travail dit « CRA signé reçu : Hermes le dépose sur le portail ? »', l.length === 1 && l[0].toi && l[0].t === 'CRA signé reçu : Hermes le dépose sur le portail ? · Réponse à ton mail de prolongation : à lire', JSON.stringify(l));
        await q.context().close();
        q = await pageWith({reponses: true, signe: 'verifie'}, '#travail'); await q.waitForTimeout(1200);
        const c4 = await carte(q), s4 = await feuille(q);
        ok('0.97 : tant qu’Hermes vérifie le portail : la carte le dit sans rien lui demander pour le CRA signé ; « C’est rattaché » reste possible, pas de « Oui, déposer »', c4.signe.join() === 'verifie CRA signé reçu : Hermes vérifie le portail…' && !c4.alerte.some((x) => /CRA signé/.test(x)) && s4.acts[0] === 'C’est rattaché' && !s4.acts.includes('Oui, déposer') && /^verifie CRA signé reçu : Hermes vérifie le portail… \| Fichier : CRA signé\.pdf · 47 Ko$/.test(s4.signe[0]), JSON.stringify([c4, s4]));
        await q.context().close();
        q = await pageWith({reponses: true, signe: 'echec'}, '#travail'); await q.waitForTimeout(1200);
        const c5 = await carte(q), s5 = await feuille(q);
        ok('0.97 : dépôt en échec : « CRA signé pas déposé : à faire à la main » avec la raison, étape « Rattaché » bloquée ; « Réessayer avec Hermes » et « C’est rattaché »', /Rattaché/.test(c5.bloque) && c5.alerte.some((x) => /^À toi : CRA signé pas déposé : à faire à la main\. Le portail a refusé le fichier\. Le PDF reste gardé\./.test(x)) && s5.acts[0] === 'Réessayer avec Hermes' && s5.acts[1] === 'C’est rattaché', JSON.stringify([c5, s5.acts]));
        await q.context().close();
        q = await pageWith({reponses: true, signe: 'fait'}, '#travail'); await q.waitForTimeout(1200);
        const c6 = await carte(q), s6 = await feuille(q);
        ok('0.97 : déposé par Hermes : 5 étapes sur 5, « CRA signé déposé sur le portail par Hermes le 27/11 à 14 h 05. », plus aucun bouton de dépôt ni de rattachement', c6.fait === 5 && c6.signe.join() === 'fait CRA signé déposé sur le portail par Hermes le 27/11 à 14 h 05.' && !c6.alerte.some((x) => /CRA signé/.test(x)) && !s6.acts.some((x) => /déposer|moi-même|rattaché/i.test(x)), JSON.stringify([c6, s6.acts]));
        await q.context().close();
        /* 0.98.0 : le PDF comparé à la saisie */
        q = await pageWith({reponses: true, signe: 'ecart'}, '#travail'); await q.waitForTimeout(1200);
        const c7 = await carte(q), s7 = await feuille(q);
        ok('0.98 : le PDF ne correspond pas à la saisie : la carte le dit avec l’écart ; la feuille propose « Déposer quand même » et « Je le fais moi-même », l’écart sous le fichier', c7.alerte.some((x) => /^À toi : CRA signé reçu, mais il ne correspond pas à la saisie : « CRA signé\.pdf », 47 Ko\. Le PDF ne correspond pas à la saisie : le PDF dit 16 jours, la saisie 17\./.test(x))
          && s7.acts[0] === 'Déposer quand même' && s7.acts[1] === 'Je le fais moi-même' && !s7.acts.includes('Oui, déposer') && /^pret Fichier : CRA signé\.pdf · 47 Ko \| Le PDF ne correspond pas à la saisie : le PDF dit 16 jours, la saisie 17\.$/.test(s7.signe[0]), JSON.stringify([c7.alerte, s7]));
        await appui(q, '^Déposer quand même'); await q.waitForTimeout(2800);
        const conf7 = await q.evaluate(() => ({texte: document.getElementById('sheet').textContent.replace(/\s+/g, ' '), oui: [...document.querySelectorAll('#sheet .sa-main .btn.danger-fill')].map((x) => x.textContent)}));
        ok('0.98 : « Déposer quand même » rappelle l’écart avant de confirmer (« Le PDF ne correspond pas à la saisie. Hermes dépose … ? »)', /Le PDF ne correspond pas à la saisie\. Hermes dépose « CRA signé\.pdf » \(47 Ko\) sur le portail \?/.test(conf7.texte) && conf7.oui.join() === 'Oui, déposer', JSON.stringify(conf7.oui));
        await q.context().close();
        q = await pageWith({reponses: true, signe: 'auto'}, '#travail'); await q.waitForTimeout(1200);
        const c8 = await carte(q), s8 = await feuille(q);
        ok('0.98 : conforme, déposé sans attendre : la carte dit « CRA signé conforme à la saisie : Hermes le dépose… sans attendre ton oui », rien ne l’attend pour le CRA signé, aucun bouton de dépôt', c8.signe.join() === 'oui CRA signé conforme à la saisie : Hermes le dépose sur le portail (dans le quart d’heure), sans attendre ton oui.'
          && !c8.alerte.some((x) => /CRA signé/.test(x)) && !s8.acts.some((x) => /déposer|rattaché|moi-même/i.test(x)), JSON.stringify([c8, s8.acts]));
        await q.context().close(); }
      // 0.73.0 — C (décisions du 23/11/2026)
      /* aucune rubrique n'affiche de texte cassé */
      const broken = [];
      for (const t of ['accueil', 'demandes', 'agenda', 'suivi', 'achats', 'voyages', 'sorties', 'papiers', 'argent', 'equipe', 'automatisations', 'reglages']) {
        p = await page('#' + t);
        if (await p.evaluate(() => /\[object \w+\]|\bundefined\b|\bNaN\b/.test(document.getElementById('view').innerText))) broken.push(t);
      }
      ok('aucune rubrique n\'affiche « [object …] », « undefined » ou « NaN »', !broken.length, broken.join(', '));
    });
    await seg(40, async () => {
      /* 0.69.0 (son retour du 23/11/2026 : « elle rouvre Jarvis sur la page déjà ouverte, pas sur l'alerte ») : une notification ouvre ce qu'elle annonce,
         mis en évidence : l'alerte du Radar, les dates clés, l'état des systèmes ; l'app déjà ouverte reçoit l'adresse du service worker */
      { const q = await page('#voir-radar-ra1');
        const etat = () => q.evaluate(() => ({hash: location.hash, seg: (document.querySelector('.rad-seg button[aria-pressed="true"]') || {}).textContent || '', cible: [...document.querySelectorAll('[data-vise]')].map((x) => x.getAttribute('data-alerte') || ((x.querySelector('h2') || {}).textContent || '').trim() || x.id)}));
        const a = await etat();
        await q.evaluate(() => { location.hash = '#voir-echeances'; }); await q.waitForTimeout(1300); const c1 = await etat();
        await q.evaluate(() => { location.hash = '#voir-sante'; }); await q.waitForTimeout(1300); const c2 = await etat();
        await q.evaluate(() => { location.hash = '#accueil'; }); await q.waitForTimeout(1000);
        await q.evaluate(() => navigator.serviceWorker && navigator.serviceWorker.dispatchEvent(new MessageEvent('message', {data: {type: 'jarvis-notif', url: '/?n=abcdef012345#voir-radar-ra2'}}))); await q.waitForTimeout(1300); const c3 = await etat();
        ok('Notifications 0.69 : « #voir-radar-<alerte> » ouvre Argent sur l’alerte, mise en évidence ; « #voir-echeances » les dates clés ; « #voir-sante » l’état des systèmes ; app déjà ouverte : l’adresse transmise par le service worker ouvre l’alerte',
          a.hash === '#argent' && /^Alertes/.test(a.seg) && a.cible.includes('ra1') && c1.hash === '#agenda' && c1.cible.some((x) => /Dates clés/.test(x)) && c2.hash === '#reglages' && c2.cible.some((x) => /État des systèmes/.test(x)) && c3.hash === '#argent' && c3.cible.includes('ra2') && !c3.cible.includes('ra1'), JSON.stringify([a, c1, c2, c3])); }
    });
    await seg(41, async () => {
      /* 0.51.0 : la facture du mois annoncée remplace l'habituel ; une dépense qui commence plus tard (impôts mensualisés) ne compte pas avant
         (lundi 23/11/2026, paie du 28 avancée au 27 ; dépenses d'exemple posées dans le téléphone) */
      { const ctx = await b.newContext({...devices['iPhone 15 Pro Max']}); await ctx.addInitScript(PAUSE_INIT);
        await ctx.addInitScript(() => { try { localStorage.setItem('jarvis.radar.reste', JSON.stringify({jusqua: 'paie', fx: [
          {id: 'td', service: 'Impôts (exemple)', cat: 'Impôts', montant: 90, jour: 25, rythme: 'mensuel', source: 'mail', debut: '2027-01-15'},
          {id: 'tp', service: 'Téléphone (exemple)', cat: 'Télécoms', montant: 16, jour: 25, rythme: 'mensuel', source: 'mail', estime: true, variable: true, prochain: {date: '2026-11-26', montant: 87.5}}]})); } catch (e) { /* rien */ } });
        const q = await ctx.newPage(); q.on('pageerror', (e) => errs.push('radar 0.51 : ' + e.message));
        await q.clock.setFixedTime(new Date('2026-11-23T10:00:00')); await q.goto(base + '#argent'); await q.waitForTimeout(3000);
        await q.click('#view .rad-prive');
        const r = await q.evaluate(() => ({big: document.querySelector('.rad-big').textContent, rows: [...document.querySelectorAll('.rad-fixes > .panel:first-child .rad-fx')].map((x) => x.innerText.replace(/\s+/g, ' ').trim()),
          rules: [...document.querySelectorAll('.rad-rule')].map((x) => x.innerText.replace(/\s+/g, ' ').trim()), large: document.documentElement.scrollWidth <= innerWidth + 1}));
        ok('Radar 0.51 : la facture du mois annoncée (87,50 € le 26/11) remplace l\'habituel (16 €, estimé) ; une dépense qui commence en janvier ne compte pas en novembre et le dit (« à partir du 15/01/2027 »)',
          r.big === '117,05 €' && r.rows.some((x) => /Téléphone \(exemple\)/.test(x) && /87,50 €/.test(x) && !/≈/.test(x)) && !r.rows.some((x) => /Impôts/.test(x)) && r.rules.some((x) => /Impôts \(exemple\)/.test(x) && /à partir du 15\/01\/2027/.test(x))
          && r.rules.some((x) => /Téléphone \(exemple\)/.test(x) && /facture du mois : 87,50 €/.test(x)) && r.large, JSON.stringify(r));
        await q.screenshot({path: path.join(SH, 'radar-051.png')}); await ctx.close(); }
    });
    await seg(42, async () => {
      /* 0.52.0 : une paie qui arrive « entre le 5 et le 10 » (jeudi 03/12/2026) : le reste à payer court jusqu'au 10 et le dit */
      { const ctx = await b.newContext({...devices['iPhone 15 Pro Max']}); await ctx.addInitScript(PAUSE_INIT);
        await ctx.addInitScript(() => { try { localStorage.setItem('jarvis.radar.reste', JSON.stringify({jusqua: 'paie', rev: {jour: 10, des: 5, avance: true}})); } catch (e) { /* rien */ } });
        const q = await ctx.newPage(); q.on('pageerror', (e) => errs.push('radar 0.52 : ' + e.message));
        await q.clock.setFixedTime(new Date('2026-12-03T10:00:00')); await q.goto(base + '#argent'); await q.waitForTimeout(3000);
        const r = await q.evaluate(() => ({k: document.querySelector('.rad-k').textContent, paie: [...document.querySelectorAll('.rad-act button')].map((x) => x.textContent).find((x) => /Ma paie/.test(x)) || ''}));
        await q.evaluate(() => [...document.querySelectorAll('.rad-act button')].find((x) => /Ma paie/.test(x.textContent)).click()); await q.waitForTimeout(600);
        const f = await q.evaluate(() => ({labels: [...document.querySelectorAll('.rad-form .pick-label')].map((x) => x.textContent), des: (document.querySelectorAll('.rad-form select')[1] || {}).value}));
        ok('Radar 0.52 : paie « entre le 5 et le 10 » : « Reste à payer d’ici ta paie (au plus tard le jeu. 10/12) », « Ma paie : entre le 5 et le 10 », la fiche propose « Ils peuvent arriver plus tôt » (dès le 5)',
          r.k === 'Reste à payer d’ici ta paie (au plus tard le jeu. 10/12)' && /entre le 5 et le 10/.test(r.paie) && f.labels.includes('Ils peuvent arriver plus tôt') && f.des === '5', JSON.stringify([r, f]));
        await ctx.close(); }
    });
    await seg(43, async () => {
      /* 0.56.0 : une dépense dont les factures ont cessé : l'alerte « Plus de facture » propose Retirer ou Garder ; Retirer la sort du reste à payer
         (lundi 23/11/2026, paie du 28 avancée au 27 ; dépense et alerte d'exemple) */
      { const ctx = await b.newContext({...devices['iPhone 15 Pro Max']}); await ctx.addInitScript(PAUSE_INIT);
        await ctx.addInitScript(() => { try { localStorage.setItem('jarvis.radar.reste', JSON.stringify({jusqua: 'paie', fx: [{id: 'fs', service: 'Salle (exemple)', cat: 'Autres', montant: 29.9, jour: 26, rythme: 'mensuel', source: 'mail'}]})); } catch (e) { /* rien */ } });
        const q = await ctx.newPage(); q.on('pageerror', (e) => errs.push('radar 0.56 : ' + e.message));
        await q.clock.setFixedTime(new Date('2026-11-23T10:00:00')); await q.goto(base + '#argent'); await q.waitForTimeout(3000);
        await q.evaluate(() => { window.__RADAR.alertes.push({id: 'zfs', date: '2026-11-23', type: 'silence', titre: 'Plus de facture', service: 'Salle (exemple)', montant: 29.9, fixe: 'fs', dernier: '2026-08-05', texte: 'Dernière facture le 05/08. Toujours d’actualité ?'}); });
        await q.click('#view .rad-prive');
        const av = await q.evaluate(() => ({big: document.querySelector('.rad-big').textContent, rows: [...document.querySelectorAll('.rad-fixes > .panel:first-child .rad-fx')].map((x) => x.innerText.replace(/\s+/g, ' ').trim())}));
        await q.evaluate(() => [...document.querySelectorAll('.rad-seg button')].find((x) => /^Alertes/.test(x.textContent)).click()); await q.waitForTimeout(600);
        const al = await q.evaluate(() => { const a = document.querySelector('.rad-alert.is-silence'); return a ? {t: a.innerText.replace(/\s+/g, ' '), b: [...a.querySelectorAll('.row-actions button')].map((x) => x.textContent.trim())} : null; });
        await q.evaluate(() => [...document.querySelectorAll('.rad-alert.is-silence .row-actions button')].find((x) => /Retirer/.test(x.textContent)).click()); await q.waitForTimeout(700);
        const toast1 = await q.evaluate(() => (document.querySelector('.toast') || {}).textContent || '');
        await q.evaluate(() => [...document.querySelectorAll('.rad-seg button')].find((x) => /^Fixes/.test(x.textContent)).click()); await q.waitForTimeout(600);
        const ap = await q.evaluate(() => ({big: document.querySelector('.rad-big').textContent, rules: [...document.querySelectorAll('.rad-rule')].map((x) => x.innerText.replace(/\s+/g, ' ').trim()), alerte: !!document.querySelector('.rad-alert.is-silence')}));
        ok('Radar 0.56 : « Plus de facture » propose Retirer ou Garder ; « Retirer » sort la dépense du reste à payer (29,90 € de moins) et de la liste, et l’alerte disparaît',
          av.rows.some((x) => /Salle \(exemple\)/.test(x)) && !!al && /Toujours d’actualité/.test(al.t) && al.b.some((x) => /Retirer/.test(x)) && al.b.some((x) => /Garder/.test(x)) && /Retirée/.test(toast1)
          && !ap.rules.some((x) => /Salle \(exemple\)/.test(x)) && !ap.alerte && av.big !== ap.big, JSON.stringify([av, al, toast1, ap]));
        /* 0.68.0 : « Retirer » par erreur se défait : « Tes réponses », « Annuler » ; la dépense et l'alerte reviennent */
        await q.evaluate(() => [...document.querySelectorAll('.rad-seg button')].find((x) => /^Alertes/.test(x.textContent)).click()); await q.waitForTimeout(500);
        const tr = await q.evaluate(() => ({s: (document.querySelector('.rad-traitees summary') || {}).textContent || '', t: ((document.querySelector('.rad-tr') || {}).textContent || '').replace(/\s+/g, ' ')}));
        await q.evaluate(() => [...document.querySelectorAll('.rad-tr button')].find((x) => /Annuler/.test(x.textContent)).click()); await q.waitForTimeout(700);
        const an = await q.evaluate(() => ({alerte: !!document.querySelector('.rad-alert.is-silence'), tr: !!document.querySelector('.rad-traitees')}));
        await q.evaluate(() => [...document.querySelectorAll('.rad-seg button')].find((x) => /^Fixes/.test(x.textContent)).click()); await q.waitForTimeout(500);
        const an2 = await q.evaluate(() => ({big: document.querySelector('.rad-big').textContent, rules: [...document.querySelectorAll('.rad-rule')].map((x) => x.innerText.replace(/\s+/g, ' ').trim())}));
        ok('Radar 0.68 : « Retirer » par erreur : « Tes réponses (1) » dit « retirée » ; « Annuler » remet la dépense (reste à payer d’avant) et l’alerte revient',
          tr.s === 'Tes réponses (1)' && /Plus de facture · Salle \(exemple\)/.test(tr.t) && /retirée/.test(tr.t) && an.alerte && !an.tr && an2.big === av.big && an2.rules.some((x) => /Salle \(exemple\)/.test(x)), JSON.stringify([tr, an, an2.big, av.big]));
        await ctx.close(); }
    });
    await seg(44, async () => {
      /* 0.66.0 (sa demande : « mon assurance emprunteur n'est pas fixe, le contrat d'adhésion a toutes les infos ») : l'alerte « Montants de ton contrat »
         propose Appliquer ; la dépense suit alors le tableau (montant du mois, prochains changements, dernier prélèvement) ; données d'exemple */
      { const ctx = await b.newContext({...devices['iPhone 15 Pro Max']}); await ctx.addInitScript(PAUSE_INIT);
        await ctx.addInitScript(() => { try { localStorage.setItem('jarvis.radar.reste', JSON.stringify({jusqua: 'mois', fx: [{id: 'fa', service: 'Assurance de prêt (exemple)', cat: 'Assurances', montant: 31.2, jour: 5, rythme: 'mensuel', source: 'toi'}]})); } catch (e) { /* rien */ } });
        const q = await ctx.newPage(); q.on('pageerror', (e) => errs.push('radar 0.66 : ' + e.message));
        await q.clock.setFixedTime(new Date('2026-11-23T10:00:00')); await q.goto(base + '#argent'); await q.waitForTimeout(3000);
        await q.evaluate(() => { window.__RADAR.alertes.push({id: 'cfa', date: '2026-11-23', type: 'calendrier', titre: 'Montants de ton contrat', service: 'Assurance de prêt (exemple)', montant: 30.9, avant: 31.2, fixe: 'fa',
          calendrier: {paliers: [{du: '2025-09', montant: 61.2}, {du: '2025-10', montant: 31.2}, {du: '2026-08', montant: 32.5}, {du: '2026-09', montant: 35.9}, {du: '2026-10', montant: 30.9}, {du: '2027-08', montant: 32.1}, {du: '2027-09', montant: 36.4}],
            jour: 5, debut: '2025-09-05', fin: '2047-12-05', contrat: {objet: 'Votre contrat (exemple)', date: '2025-07-30'}}, texte: 'Le tableau de ton contrat donne le montant de chaque mois : 30,90 € ce mois-ci, puis 32,10 € en août 2027 (il change encore ensuite), jusqu’en décembre 2047. Appliquer ces montants ?'}); });
        await q.evaluate(() => [...document.querySelectorAll('.rad-seg button')].find((x) => /^Alertes/.test(x.textContent)).click()); await q.waitForTimeout(600);
        const al = await q.evaluate(() => { const a = document.querySelector('.rad-alert.is-calendrier'); return a ? {t: a.innerText.replace(/\s+/g, ' '), b: [...a.querySelectorAll('.row-actions button')].map((x) => x.textContent.trim())} : null; });
        await q.screenshot({path: path.join(SH, 'radar-066-alerte.png')});
        await q.evaluate(() => [...document.querySelectorAll('.rad-alert.is-calendrier .row-actions button')].find((x) => /Appliquer/.test(x.textContent)).click()); await q.waitForTimeout(700);
        const toast1 = await q.evaluate(() => (document.querySelector('.toast') || {}).textContent || '');
        await q.evaluate(() => [...document.querySelectorAll('.rad-seg button')].find((x) => /^Fixes/.test(x.textContent)).click()); await q.waitForTimeout(600);
        const rule = await q.evaluate(() => [...document.querySelectorAll('.rad-rule')].map((x) => x.innerText.replace(/\s+/g, ' ').trim()).find((x) => /Assurance de prêt/.test(x)) || '');
        await q.evaluate(() => [...document.querySelectorAll('.rad-rule')].find((x) => /Assurance de prêt/.test(x.textContent)).click()); await q.waitForTimeout(900);
        const fiche = await q.evaluate(() => { const s = document.getElementById('sheet'), pal = s.querySelector('.rad-pal'), mt = [...s.querySelectorAll('.rad-form input.inp')][1];
          return {pal: pal ? [...pal.querySelectorAll('li')].map((x) => x.textContent) : [], lu: pal ? (pal.querySelector('.muted') || {}).textContent : '', ro: !!(mt && mt.readOnly), v: mt ? mt.value : '', suit: pal ? !!pal.querySelector('input[type=checkbox]:checked') : false}; });
        await q.screenshot({path: path.join(SH, 'radar-066-fiche.png')});
        await q.evaluate(() => { const f = document.querySelector('#sheet .rad-form'); f.requestSubmit(); }); await q.waitForTimeout(600);
        const garde = await q.evaluate(() => { try { const fx = JSON.parse(localStorage.getItem('jarvis.radar.reste') || '{}').fx || []; const a = fx.find((x) => x.id === 'fa'); return a ? {n: (a.paliers || []).length, fin: a.fin, m: a.montant} : null; } catch (e) { return null; } });
        ok('Radar 0.66 : « Montants de ton contrat » propose Appliquer ou Garder mon montant ; Appliquer : la dépense suit le tableau (30,90 € ce mois-ci, « selon ton contrat »), sa fiche montre les prochains changements et le dernier prélèvement, montant non modifiable tant qu’elle le suit, et l’enregistrer garde le tableau',
          !!al && /30,90 € ce mois-ci/.test(al.t) && al.b.includes('Appliquer') && al.b.includes('Garder mon montant') && /Montants appliqués/.test(toast1) && /selon ton contrat/.test(rule) && /30,90/.test(rule)
          && fiche.pal[0] === 'Ce mois-ci : 30,90 €' && fiche.pal.includes('Dès août 2027 : 32,10 €') && fiche.pal.includes('Dès septembre 2027 : 36,40 €') && fiche.pal.includes('Dernier prélèvement : décembre 2047') && /Votre contrat \(exemple\)/.test(fiche.lu)
          && fiche.ro && fiche.v === '30,90' && fiche.suit && !!garde && garde.n === 7 && garde.fin === '2047-12-05' && garde.m === 30.9, JSON.stringify([al, toast1, rule, fiche, garde]));
        await ctx.close(); }
    });
    await seg(45, async () => {
      /* lot B2 (pages 3 et 4) : fonctions pures relues dans index.html et jouées hors navigateur, puis les gestes dans la maquette */
      { const vm = require('vm'), HTML = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
        const fnSrc = (start) => { const i = HTML.indexOf(start); if (i < 0) throw new Error('introuvable : ' + start); return HTML.slice(i, HTML.indexOf('\n  }\n', i) + 4); };
        const lineSrc = (start) => { const i = HTML.indexOf(start); if (i < 0) throw new Error('introuvable : ' + start); return HTML.slice(i, HTML.indexOf('\n', i)); };
        const run = (src, ctx) => { vm.runInNewContext(src, ctx); return ctx.out; };
        const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
        /* page-4#9 : « Revérifier demain à 9 h » vise le lendemain civil, même la nuit d'un changement d'heure (fuseau de Paris) */
        { const code = 'const vm = require("vm"), R = Date, res = []; for (const t of ["2027-03-27T23:30:00", "2026-10-25T00:30:00", "2026-12-31T22:00:00"]) { const now = new R(t).getTime(); class D extends R { constructor(...a) { if (a.length) super(...a); else super(now); } static now() { return now; } } const c = {Date: D, String}; vm.runInNewContext(' + JSON.stringify(lineSrc('  const demain9 = ')) + ' + "; out = demain9();", c); res.push(c.out); } console.log(JSON.stringify(res));';
          const r = JSON.parse(require('child_process').execFileSync(process.execPath, ['-e', code], {env: Object.assign({}, process.env, {TZ: 'Europe/Paris'})}).toString());
          ok('0.73.0 : « Revérifier demain à 9 h » vise le lendemain, même la nuit des changements d\'heure (samedi 27/03 23 h 30, dimanche 25/10 0 h 30, 31/12)', r.join(' ') === '2027-03-28T09:00 2026-10-26T09:00 2027-01-01T09:00', r.join(' ')); }
        /* page-3#7 : la météo d'un voyage porte sur le voyage, pas sur la date où les dates ont été fixées ; voyage à cheval sur deux années */
        { const src = fnSrc('  function voyRange(v) {'), f = (t) => { const r = run(src + '; out = voyRange({when: ' + JSON.stringify(t) + '});', {TODAY: new Date(2026, 10, 23, 12)}); return r ? r.map(iso).join('→') : null; };
          const a = f('Fixées par Ulysse le 16/11/2026 : aller le 27/02/2027, retour le 06/03/2027'), c = f('du 26/12 au 02/01/2027'), d = f('aller le 05/03/2027, retour le 20/03/2027'), e = f('Départ fixé le 12/03/2027, retour le 20/03/2027'), g = f('aller le 26/12/2026, retour le 02/01');
          ok('0.73.0 : météo du voyage sur la bonne période (« Fixées le 16/11 : aller le 27/02, retour le 06/03 » ; « du 26/12 au 02/01/2027 » ; « Départ fixé le 12/03 » garde son départ)', a === '2027-02-27→2027-03-06' && c === '2026-12-26→2027-01-02' && d === '2027-03-05→2027-03-20' && e === '2027-03-12→2027-03-20' && g === '2026-12-26→2027-01-02', [a, c, d, e, g].join(' | ')); }
        /* page-3#8 : « Oui depuis JARVIS » jamais pour supprimer, arrêter ou mettre en pause une routine */
        { const src = lineSrc('  function isRoutineDem(d)'), f = (ask) => run(src + '; out = isRoutineDem(' + JSON.stringify({kind: 'oui', title: 'Routines (exemple)', ask, f: {}}) + ');', {});
          const r = [f('Crée ta routine Sonnette Ulysse'), f('Supprimer la routine Pegasus'), f('Arrêter la routine du soir'), f('Mets ta routine du soir en pause'), f('Désactiver la routine X')];
          ok('0.73.0 : « Oui depuis JARVIS » pour créer une routine, jamais pour la supprimer, l\'arrêter, la désactiver ou la mettre en pause', r.join(',') === 'true,false,false,false,false', r.join(',')); }
        /* page-3#9 : dates sans année au passage du Nouvel An (semaine du CRA, rappel de fermeture, offre terminée) */
        { const base0 = lineSrc('  const nearYear = '), pad2 = (n) => String(n).padStart(2, '0');
          const h0 = (tag, attrs, ...kids) => ({tag, attrs: attrs || {}, kids, append(...k) { this.kids.push(...k); }});
          const T4 = new Date(2027, 0, 4, 12), dayDiff = (x) => { const q = x.split('-').map(Number); return Math.round((new Date(q[0], q[1] - 1, q[2], 12) - T4) / 864e5); };
          const cra = run(base0 + '\n' + fnSrc('  function craWeek(d) {') + '; out = craWeek({title: "CRA client semaine du 28/12", ask: "", f: {}}).kids[0].attrs.text;',
            {TODAY: T4, pad2, dayDiff, h: h0, S: {presence: {}}, holiday: () => null, isoOf: iso, day: (n) => new Date(2027, 0, 4 + n, 12), fmt: () => 'lun', short: (n) => String(n), longDay: () => '', closeSheet: () => {}, openItem: () => {}});
          const rap = run(base0 + '\n' + fnSrc('  function rappelOf(d) {') + '; const r = rappelOf({id: "a:x", title: "Garde pendant la fermeture", ask: "Fermeture de la crèche du 24/12 au 02/01/2027"}); out = r ? r.e.iso : null;',
            {TODAY: new Date(2026, 9, 1, 12), pad2, lsGet: () => [], RAPPEL_SORTIS: 'x', S: {echeances: [{iso: '2026-12-24', title: 'Fermeture de la crèche', rem: '1 mois avant, la semaine d’avant'}]}});
          const exp = run(base0 + '\n' + lineSrc('  const OFFRE = ') + '\n' + fnSrc('  function expOf(d) {') + '; out = !!expOf({live: true, due: null, title: "Offre de bienvenue", ask: "Activer l\'offre de bienvenue, terminée le 15/12"});',
            {TODAY: new Date(2027, 0, 5, 12), pad2, expAcked: () => false, short: String});
          ok('0.73.0 : au Nouvel An, « semaine du 28/12 » lue le 4 janvier est la semaine passée ; « du 24/12 au 02/01/2027 » commence en 2026 ; « terminée le 15/12 » lue en janvier est expirée', cra === 'Ta présence, semaine du -7' && rap === '2026-12-24' && exp === true, [cra, rap, exp].join(' | ')); }
        /* page-3#12 : les échecs de Claude dits en français */
        { const f = (e) => run(fnSrc('  function aiErr(e) {') + '; out = aiErr(' + e + ');', {});
          const r = [f('new SyntaxError("JSON Parse error: Unexpected identifier")'), f('{code: "réponse illisible"}'), f('{code: "tool_error", message: "Serveur JARVIS injoignable."}'), f('{code: "tool_error"}'), f('{code: "tool_error", message: "tool_error"}')];
          ok('0.73.0 : échec du carnet ou de l\'aide à la décision en français (ni message JSON anglais, ni « tool_error »)', r.join(' | ') === 'réponse illisible | réponse illisible | Serveur JARVIS injoignable | Claude ne répond pas pour l’instant | Claude ne répond pas pour l’instant', r.join(' | ')); }
        /* page-4#1 et page-4#5 : « pas encore soumis » n'est pas « fait » ; le Journal (5000 lignes) n'est mis en forme qu'une fois pour toutes les échéances */
        { let calls = 0; const now = new Date().toISOString(), rows = [];
          for (let i = 0; i < 4999; i++) rows.push({'Bot': 'Athéna', 'Date et heure': now, 'Sujet': 'Veille', 'Détail': 'Envoyée.'});
          rows.push({'Bot': 'Chronos', 'Date et heure': now, 'Sujet': 'CRA client novembre', 'Détail': 'pas encore soumis, le portail est en panne'});
          const ctx = {pad2: (n) => String(n).padStart(2, '0'), BOT: {medusa: {name: 'Chronos'}}, HIST_VIDES: new Set(), day: (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d; }, LV: {t: {jour: {rows}}}, S: {canal: [], activite: []},
            lvBot: (x) => { calls++; return x === 'Chronos' ? 'medusa' : 'griffon'; }, lvStamp: (s) => (s ? new Date(s) : null), fmt: () => '01/01', lvName: () => 'Chronos', lvFrIso: () => null, N: () => 0};
          const src = [lineSrc('  const nrm = '), lineSrc('  const ECH_FAIT = '), lineSrc('  const ECH_NEG = '), lineSrc('  const ECH_VIDES = '), lineSrc('  const ECH_JR = '), fnSrc('  function echJr() {'), fnSrc('  function echDone(e, jr0) {')].join('\n');
          vm.runInNewContext(src + '\n; this.echDone = echDone;', ctx);
          const es = [...Array(10)].map((_, i) => ({bot: 'medusa', nature: 'bot', n: 0, title: i ? 'Échéance numéro ' + i : 'CRA client novembre'}));
          const neg = es.map((e) => ctx.echDone(e)), calls1 = calls;
          ctx.LV.t.jour = {rows: rows.slice(0, 4999).concat([{'Bot': 'Chronos', 'Date et heure': now, 'Sujet': 'CRA client novembre', 'Détail': 'Soumis sur le portail.'}])};
          const pos = ctx.echDone(es[0]);
          ok('0.73.0 : échéance « faite par le bot » : « pas encore soumis » ne compte pas, « soumis sur le portail » oui ; le Journal de 5000 lignes mis en forme une seule fois pour 10 échéances', neg.every((x) => x === null) && calls1 === 5000 && !!pos && /Soumis sur le portail/.test(pos.text), JSON.stringify({neg: neg.filter(Boolean).length, calls1, pos: pos && pos.text})); } }
    });
    await seg(46, async () => {
      /* 0.85.0 (son retour du 26/11/2026) : le brouillon en tête comme un vrai mail, complété ou modifié ici, puis envoyé par JARVIS, jamais par Iris */
      { const q = await page('#demandes');
        const btn = (re, sel) => q.evaluate(([src, s]) => { const b = [...document.querySelectorAll(s || '#sheet .sheet-actions .btn')].find((x) => new RegExp(src).test(x.textContent)); if (!b) return false; b.click(); return true; }, [re, sel]);
        const champ = (o) => q.evaluate((o) => { for (const [id, v] of Object.entries(o)) { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input')); } }, o);
        await q.evaluate(() => { const c = [...document.querySelectorAll('article.draft-card')].find((x) => /Sans destinataire/.test(x.textContent)); [...c.querySelectorAll('button')].find((x) => /^Compléter/.test(x.textContent)).click(); }); await q.waitForTimeout(700);
        const v = await q.evaluate(() => ({acts: [...document.querySelectorAll('#sheet .sheet-actions .btn')].map((x) => x.firstChild.textContent.trim()), t: document.getElementById('sheet').textContent, mailAvant: !!document.querySelector('#sheet .mailx + .sheet-actions')}));
        ok('brouillon sans destinataire : le mail d\'abord, « Ajouter un destinataire » en premier, rien pour Iris ni de payant', v.mailAvant && v.acts[0] === 'Ajouter un destinataire' && !v.acts.includes('Envoyer ce mail') && !/Iris/.test(v.t) && !/passage/.test(v.t) && /Texte sans destinataire/.test(v.t), JSON.stringify(v).slice(0, 400));
        await btn('^Ajouter un destinataire'); await q.waitForTimeout(400);
        const f = await q.evaluate(() => ({form: !!document.querySelector('#sheet form.mailx.is-edit'), to: (document.getElementById('mx-to') || {}).value, body: (document.getElementById('mx-body') || {}).value, acts: document.querySelectorAll('#sheet .sheet-actions .btn').length}));
        ok('brouillon : la modification ouvre À, Cc, Objet et Texte remplis, sans les boutons d\'envoi de l\'ancien texte', f.form && f.to === '' && /Texte sans destinataire/.test(f.body) && f.acts === 0, JSON.stringify(f));
        await champ({'mx-to': 'pas-une-adresse'}); await btn('^Enregistrer sans envoyer', '#sheet .mailx-btns .btn'); await q.waitForTimeout(400);
        const e1 = await q.evaluate(() => ({err: (document.querySelector('#sheet .mailx-err') || {}).textContent || '', majs: (window.__MAIL.majs || []).length}));
        ok('brouillon : une adresse à corriger est dite, rien n\'est enregistré', /Adresse à corriger : pas-une-adresse/.test(e1.err) && e1.majs === 0, JSON.stringify(e1));
        await champ({'mx-to': 'gestion@syndic-dupont.example; copro@example.org', 'mx-subject': 'Relance syndic : dégât des eaux', 'mx-body': 'Bonjour,\nJe me permets de vous relancer.\nJe serai absent le 30 novembre.\nCordialement'});
        await btn('^Enregistrer sans envoyer', '#sheet .mailx-btns .btn'); await q.waitForTimeout(700);
        const e2 = await q.evaluate(() => ({maj: (window.__MAIL.majs || []).slice(-1)[0], titre: document.getElementById('sheet-title').textContent, lu: !document.querySelector('#sheet form.mailx'), body: (document.querySelector('#sheet .mailx-body') || {}).textContent || '', chips: [...document.querySelectorAll('#sheet .mailx-chip')].map((x) => x.textContent), acts: [...document.querySelectorAll('#sheet .sheet-actions .btn')].map((x) => x.firstChild.textContent.trim()), toasts: [...document.querySelectorAll('#toasts .toast')].map((x) => x.textContent).join(' || '), sends: (window.__calls || []).filter((c) => c.tool === 'send_message').length}));
        ok('brouillon : « Enregistrer sans envoyer » le remplace dans Gmail (deux destinataires, objet, texte) ; la feuille montre le nouveau mail, « Envoyer ce mail » puis « Modifier » ; rien ne part', e2.maj && e2.maj.draftId === 'DRAFT2' && e2.maj.to.join() === 'gestion@syndic-dupont.example,copro@example.org' && e2.maj.subject === 'Relance syndic : dégât des eaux' && /absent le 30 novembre/.test(e2.maj.body) && e2.lu && /absent le 30 novembre/.test(e2.body) && e2.chips.length === 2 && e2.titre === 'Relance syndic : dégât des eaux' && e2.acts[0] === 'Envoyer ce mail' && e2.acts[1] === 'Modifier' && /Brouillon enregistré/.test(e2.toasts) && e2.sends === 0, JSON.stringify(e2).slice(0, 500));
        await btn('^Modifier'); await q.waitForTimeout(300);
        await q.evaluate(() => { const e = document.getElementById('mx-body'); e.value = e.value.replace('Cordialement', 'Bien à vous'); e.dispatchEvent(new Event('input')); });
        await btn('^Enregistrer et envoyer', '#sheet .mailx-btns .btn'); await q.waitForTimeout(700);
        const c1 = await q.evaluate(() => ({confirm: [...document.querySelectorAll('#sheet .btn')].some((x) => /^Oui : envoyer ce mail/.test(x.textContent)), body: (document.querySelector('#sheet .mailx-body') || {}).textContent || '', majs: (window.__MAIL.majs || []).length}));
        ok('brouillon : « Enregistrer et envoyer » enregistre, puis demande la même confirmation, le nouveau texte sous les yeux', c1.confirm && /Bien à vous/.test(c1.body) && c1.majs === 2, JSON.stringify(c1).slice(0, 300));
        const avant = await q.evaluate(() => window.__G.Canal.length);
        await btn('^Oui : envoyer ce mail', '#sheet .btn'); await q.waitForTimeout(6500);
        const s1 = await q.evaluate(() => ({sends: (window.__calls || []).filter((c) => c.tool === 'send_message').map((c) => c.input.draftId), drafts: window.__MAIL.drafts.map((d) => d.id), canal: window.__G.Canal.length, toasts: [...document.querySelectorAll('#toasts .toast')].map((x) => x.textContent).join(' || ')}));
        ok('brouillon : envoyé par JARVIS (le brouillon modifié), aucune ligne dans le Canal, aucune sonnette', s1.sends.join() === 'DRAFT2' && !s1.drafts.includes('DRAFT2') && s1.canal === avant && !/sonnette/.test(s1.toasts), JSON.stringify(s1).slice(0, 400));
        /* un brouillon lié à une demande : « Modifier le mail » ouvre la même modification */
        await q.evaluate(() => { document.querySelectorAll('#toasts .toast').forEach((t) => t.remove()); const c = [...document.querySelectorAll('article')].find((x) => /Relance syndic/.test(x.textContent) && /Plus…|Ouvrir ›/.test(x.textContent)); [...c.querySelectorAll('button')].find((x) => /^(Plus…|Ouvrir ›)$/.test(x.textContent.trim())).click(); }); await q.waitForTimeout(900);
        const dm = await q.evaluate(() => [...document.querySelectorAll('#sheet .sheet-actions .btn')].map((x) => x.firstChild.textContent.trim()));
        await btn('^Modifier le mail'); await q.waitForTimeout(500);
        const dm2 = await q.evaluate(() => ({to: (document.getElementById('mx-to') || {}).value, sujet: (document.getElementById('mx-subject') || {}).value}));
        ok('demande avec brouillon : « Envoyer ce mail » puis « Modifier le mail », qui ouvre le brouillon en modification', dm[0] === 'Envoyer ce mail' && dm[1] === 'Modifier le mail' && dm2.to === 'gestion@syndic-dupont.example' && dm2.sujet === 'Relance syndic', JSON.stringify([dm, dm2]));
        await q.context().close(); }
    });
    await seg(47, async () => {
      /* 0.85.0 : l'espace « Travail » (maquette : window.__TRAVAIL, même forme que GET /api/travail) */
      { const q = await page('#espaces');
        const tile = await q.evaluate(() => { const b = document.querySelector('.esp-tile[data-go="travail"]'); return b ? b.textContent : ''; });
        ok('Travail : une tuile dans Espaces, la première', /Travail/.test(tile) && await q.evaluate(() => document.querySelector('.esp-grid').firstElementChild.dataset.go === 'travail'), tile);
        await q.evaluate(() => document.querySelector('.esp-tile[data-go="travail"]').click()); await q.waitForTimeout(800);
        const v = await q.evaluate(() => ({titres: [...document.querySelectorAll('.trv-card h3')].map((x) => x.textContent), frise: document.querySelectorAll('.trv-ev').length, etapes: document.querySelectorAll('.trv-card[data-trv="mois"] .trv-et > div').length, fait: document.querySelectorAll('.trv-card[data-trv="mois"] .trv-et .fait').length, barre: (document.querySelector('.trv-card[data-trv="mois"] .trv-barre') || {}).getAttribute('aria-label')}));
        ok('Travail : une carte par routine avec son titre précis, « Ce qui vient », les étapes et la barre d’avancement', v.titres.includes('Abonnement Claude') && v.titres.includes('CRA du client (hebdo)') && v.titres.length === 7 && v.frise === 3 && v.etapes === 5 && v.fait === 3 && v.barre === '3 étapes sur 5', JSON.stringify(v));
        await q.evaluate(() => document.querySelector('.ux-seg button[data-f="cra"]').click()); await q.waitForTimeout(400);
        const c = await q.evaluate(() => [...document.querySelectorAll('.trv-card h3')].map((x) => x.textContent));
        ok('Travail : le filtre « CRA » ne garde que les deux CRA', c.length === 2 && c.every((x) => /CRA/.test(x)), JSON.stringify(c));
        await q.evaluate(() => document.querySelector('.trv-card[data-trv="mois"]').click()); await q.waitForTimeout(700);
        const s = await q.evaluate(() => ({titre: document.getElementById('sheet-title').textContent, mails: document.querySelectorAll('#sheet .trv-mails > div').length, acts: [...document.querySelectorAll('#sheet .sheet-actions .btn')].map((x) => x.firstChild.textContent.trim())}));
        ok('Travail : le détail en feuille du bas (étapes, mails envoyés, « Voir mes jours du mois »)', s.titre === 'CRA de la société de portage' && s.mails === 1 && s.acts[0] === 'Voir mes jours du mois', JSON.stringify(s));
        await q.context().close(); }
    });
    await seg(48, async () => {
      /* 0.94.0 : les réponses aux deux mails du mois (scénario « reponses ») : la carte « CRA du mois », sa feuille, la ligne de « Pour moi » */
      { const q = await pageWith({reponses: true}, '#travail'); await q.waitForTimeout(1200);
        const c = await q.evaluate(() => { const k = document.querySelector('.trv-card[data-trv="mois"]'); return {fait: k.querySelectorAll('.trv-et .fait').length, encours: (k.querySelector('.trv-et .encours') || {}).textContent || '', toi: k.classList.contains('toi'), alerte: [...k.querySelectorAll('.trv-alerte')].map((x) => x.textContent), mails: [...k.querySelectorAll('.trv-mails > .trv-mail')].map((m) => ({t: m.querySelector('.trv-mail-t').textContent, rep: [...m.querySelectorAll('.trv-rep')].map((x) => x.textContent)})), liens: k.querySelectorAll('a').length}; });
        ok('0.94 : carte « CRA du mois » : 4 étapes faites, « Rattaché » en cours, « CRA signé reçu : à rattacher » en « À toi », l’alerte de fin de mission dit « réponse reçue … : à lire »', c.fait === 4 && /Rattaché/.test(c.encours) && c.toi && c.alerte.some((x) => /Fin de mission le 30\/11\/2026\. Réponse à ton mail de prolongation reçue le 26\/11 à 16 h 20 : à lire\./.test(x)) && c.alerte.some((x) => /^À toi : CRA signé reçu : à rattacher sur le portail/.test(x)), JSON.stringify(c));
        ok('0.94 : carte : chaque mail « envoyé le … », puis « Réponse de <nom> le … », PDF signalé, extrait de 160 caractères au plus ; aucun lien dans la carte (c’est un bouton)', c.mails.length === 2 && /CRA Novembre 2026 » · envoyé le 26\/11 à 09 h 02/.test(c.mails[0].t) && /CRA signé reçu$/.test(c.mails[0].t) && /^Réponse de Contact Client le 26\/11 à 14 h 05PDF« Bonjour, ci-joint le CRA signé/.test(c.mails[0].rep[0]) && /^Réponse de Équipe Missions le 26\/11 à 16 h 20« /.test(c.mails[1].rep[0]) && (c.mails[1].rep[0].match(/« (.*) »$/) || ['', ''])[1].length === 160 && c.liens === 0, JSON.stringify(c.mails));
        await q.evaluate(() => document.querySelector('.trv-card[data-trv="mois"]').click()); await q.waitForTimeout(700);
        const s = await q.evaluate(() => ({acts: [...document.querySelectorAll('#sheet .sheet-actions .btn')].map((x) => x.firstChild.textContent.trim()), liens: [...document.querySelectorAll('#sheet .trv-mails a.trv-ouvrir')].map((a) => a.textContent + ' ' + a.getAttribute('href') + ' ' + a.target + ' ' + a.rel), rep: document.querySelectorAll('#sheet .trv-rep').length}));
        ok('0.94 : feuille : « C’est rattaché » en premier ; « Ouvrir le mail » sur la réponse (le fil dans Gmail, nouvel onglet) ; une adresse qui n’est pas http(s) ne donne aucun bouton', s.acts[0] === 'C’est rattaché' && s.rep === 2 && s.liens.length === 1 && s.liens[0] === 'Ouvrir le mail https://mail.google.com/mail/#all/filcra0001 _blank noopener', JSON.stringify(s));
        await q.evaluate(() => [...document.querySelectorAll('#sheet .sheet-actions .btn')].find((x) => /^C’est rattaché/.test(x.textContent)).click()); await q.waitForTimeout(900);
        const r = await q.evaluate(() => { const k = document.querySelector('.trv-card[data-trv="mois"]'); return {fait: k.querySelectorAll('.trv-et .fait').length, toasts: [...document.querySelectorAll('#toasts .toast')].map((x) => x.textContent).join(' || ')}; });
        ok('0.94 : « C’est rattaché » : l’étape « Rattaché » passe à faite (5 sur 5)', r.fait === 5 && /CRA signé rattaché/.test(r.toasts), JSON.stringify(r));
        await q.context().close(); }
    });
    await seg(49, async () => {
      { const q = await pageWith({reponses: true}, '#demandes'); await q.waitForTimeout(2600);
        const l = await q.evaluate(() => [...document.querySelectorAll('.pm-travail')].map((x) => ({t: x.firstElementChild.textContent, toi: x.classList.contains('toi')})));
        ok('0.94 : « Pour moi » : la ligne de Travail dit ce qui attend (« CRA signé reçu : à rattacher », la réponse à lire), une seule ligne', l.length === 1 && l[0].toi && l[0].t === 'CRA signé reçu : à rattacher · Réponse à ton mail de prolongation : à lire', JSON.stringify(l));
        await q.evaluate(() => document.querySelector('.pm-travail').click()); await q.waitForTimeout(900);
        ok('0.94 : cette ligne ouvre l’espace Travail', await q.evaluate(() => location.hash === '#travail' && !!document.querySelector('.trv-card[data-trv="mois"]')));
        await q.context().close(); }
    });
    await seg(50, async () => {
      /* 0.99.0 : « Pour moi », la pile « Attend ton oui » (son QCM du 27/11/2026 : « Oui, dans l'app ») */
      { const SCP = {grokOff: true, sujets: true, reponses: true, signe: 'pret', sansPile: false};
        let q = await pageWith(SCP, '#demandes'); await q.waitForTimeout(1200);
        const etat = () => q.evaluate(() => { const l = document.querySelector('.pm-list.pile'), sec = [...document.querySelectorAll('section.pm-sec')].find((x) => (x.querySelector('h2') || {}).textContent === 'À décider');
          const c = sec ? [...sec.querySelectorAll('.pm-list > *')].filter((x) => !x.classList.contains('pile-g')) : [], v = c.filter((x) => !x.hidden), une = document.querySelector('.fc-start');
          return {pile: !!l, n: c.length, vus: v.length, tete: ((document.querySelector('.pile-h') || {}).textContent || ''), pos: ((document.querySelector('.pile-pos') || {}).textContent || ''), titre: !!(sec && sec.querySelector('.panel-h.pile-sr h2')), top: v[0] ? v[0].textContent.slice(0, 50) : '', une: !!(une && !une.hidden),
            travail: !!(l && l.querySelector('.pm-travail')), bascule: ((document.querySelector('.pile-liste') || {}).textContent || ''), garde: (() => { try { return localStorage.getItem('jv-pile-liste'); } catch (e) { return 'x'; } })()}; });
        const appui = async (re) => { await q.evaluate((src) => [...document.querySelectorAll('.pile-bar .btn, .pile-liste')].find((x) => new RegExp(src).test(x.textContent)).click(), re); await q.waitForTimeout(700); };
        const e1 = await etat();
        ok('0.99 pile : « Pour moi » montre une décision à la fois sous « Attend ton oui » (le compte, « 1 sur n »), la ligne de Travail qui l’attend est dans la pile, le titre « À décider » reste pour les lecteurs d’écran, « Traiter une par une » est masqué',
          e1.pile && e1.n >= 3 && e1.vus === 1 && new RegExp('^Attend ton oui' + e1.n).test(e1.tete) && e1.pos === '1 sur ' + e1.n && e1.titre && !e1.une && e1.travail && /^CRA signé reçu/.test(e1.top), JSON.stringify(e1));
        await appui('^Plus tard'); const e2 = await etat(); await appui('^Précédente'); const e3 = await etat();
        ok('0.99 pile : « Plus tard » passe à la carte suivante (« 2 sur n »), « Précédente » revient ; une seule carte visible à chaque fois ; rien n’est retiré', e2.pos === '2 sur ' + e1.n && e2.vus === 1 && e2.top !== e1.top && e2.n === e1.n && e3.pos === '1 sur ' + e1.n && e3.top === e1.top, JSON.stringify([e2.pos, e3.pos]));
        await appui('^Tout voir en liste'); await q.waitForTimeout(600); const e4 = await etat();
        ok('0.99 pile : « Tout voir en liste » rend la liste d’avant (toutes les cartes), le choix est gardé sur l’appareil, « Une décision à la fois » la remet', !e4.pile && e4.vus === e4.n && e4.n >= e1.n - 1 && e4.garde === '1' && /^Une décision à la fois/.test(e4.bascule), JSON.stringify(e4));
        await appui('^Une décision à la fois'); await q.waitForTimeout(600); const e5 = await etat();
        ok('0.99 pile : remise, elle reprend (une carte visible, choix gardé)', e5.pile && e5.vus === 1 && e5.garde === '0', JSON.stringify([e5.pile, e5.vus, e5.garde]));
        await q.context().close();
        q = await pageWith(SCP, '?pile=0#demandes'); await q.waitForTimeout(1200); const e6 = await etat();
        ok('0.99 pile : « ?pile=0 » dans l’adresse la coupe (la liste, comme avant)', !e6.pile && e6.vus === e6.n && e6.n >= 2 && !e6.bascule, JSON.stringify(e6));
        await q.context().close(); }
    });
    await seg(51, async () => {
      /* 0.101.0 : Travail, on agit depuis la carte (sa remarque du 28/11/2026) ; « Ce qui vient » mène à la carte ; les étapes dans le thème */
      { let q = await pageWith({grokOff: true, reponses: true, signe: 'pret'}, '#travail'); await q.waitForTimeout(1400);
        const lire = () => q.evaluate(() => { const k = document.querySelector('.trv-card[data-trv="mois"]'), a = k && k.querySelector('.trv-acts'), et = document.querySelector('.trv-et .fait i');
          return {balise: k ? k.tagName : '', acts: a ? [...a.querySelectorAll('.btn')].map((x) => x.textContent.trim()) : [], avant: !!(a && k.querySelector('.trv-quand') && (a.compareDocumentPosition(k.querySelector('.trv-quand')) & 4)), atoi: !!(k && k.querySelector('.trv-atoi')),
            sansAction: [...document.querySelectorAll('.trv-card')].filter((c) => !c.querySelector('.trv-acts')).length, frise: [...document.querySelectorAll('button.trv-ev[data-vers]')].map((x) => x.dataset.vers), fait: et ? getComputedStyle(et).backgroundColor + ' ' + getComputedStyle(et).color : '', feuille: !document.getElementById('sheet').hidden}; });
        const t1 = await lire();
        ok('0.101 Travail : la carte du CRA du mois porte ses boutons en haut, sous « À toi » et avant le suivi (« Oui, déposer », « Je le fais moi-même ») ; une carte où rien ne l’attend n’en a pas ; la carte n’est plus un bouton',
          t1.balise === 'ARTICLE' && t1.acts[0] === 'Oui, déposer' && t1.acts.includes('Je le fais moi-même') && t1.avant && t1.atoi && t1.sansAction >= 1 && !t1.feuille, JSON.stringify(t1));
        ok('0.101 Travail : une étape faite est aux couleurs du thème (plus de vert)', !!t1.fait && !/rgb\(52, 211, 153\)|rgb\(16, 185, 129\)|rgb\(34, 197, 94\)/.test(t1.fait), t1.fait);
        await q.evaluate(() => [...document.querySelectorAll('.trv-card[data-trv="mois"] .trv-acts .btn')].find((x) => /moi-même/.test(x.textContent)).click()); await q.waitForTimeout(900);
        const t2 = await lire(), to = await q.evaluate(() => (document.getElementById('toasts') || {}).textContent || '');
        ok('0.101 Travail : « Je le fais moi-même » se fait depuis la carte, sans ouvrir la feuille ; la carte propose alors « C’est rattaché »', /Noté/.test(to) && !t2.feuille && t2.acts.includes('C’est rattaché') && !t2.acts.includes('Oui, déposer'), JSON.stringify([to.slice(0, 80), t2.acts]));
        await q.evaluate(() => document.querySelector('.trv-card[data-trv="mois"] h3').click()); await q.waitForTimeout(700);
        ok('0.101 Travail : un appui ailleurs sur la carte ouvre toujours sa feuille', (await lire()).feuille);
        await q.context().close();
        q = await pageWith({grokOff: true, reponses: true}, '#travail'); await q.waitForTimeout(1400);
        const f0 = await lire(), cible = f0.frise[f0.frise.length - 1];
        await q.evaluate((id) => [...document.querySelectorAll('button.trv-ev[data-vers]')].find((x) => x.dataset.vers === id).click(), cible); await q.waitForTimeout(300);
        /* la carte brille un instant (« vise ») pendant que la page défile : sous charge le défilement finit après l'éclat ; on retient l'éclat dès qu'il est vu, puis on attend la carte à l'écran */
        await jusqua(q, (id) => { const c = document.querySelector('.trv-card[data-trv="' + id + '"]'), r = c && c.getBoundingClientRect(); if (c && c.classList.contains('vise')) window.__viseVu = id; return !!c && window.__viseVu === id && r.top < innerHeight && r.bottom > 0; }, cible);
        const vise = await q.evaluate((id) => { const c = document.querySelector('.trv-card[data-trv="' + id + '"]'), r = c.getBoundingClientRect(); return {vise: c.classList.contains('vise') || window.__viseVu === id, visible: r.top < innerHeight && r.bottom > 0}; }, cible);
        ok('0.101 Travail : « Ce qui vient » : chaque ligne est un bouton qui mène à sa carte (elle défile jusqu’à elle et la fait briller)', f0.frise.length >= 2 && vise.vise && vise.visible, JSON.stringify([f0.frise, cible, vise]));
        await q.context().close(); }
    });
    await seg(52, async () => {
      /* 0.100.0 : l'accueil en orbite et le globe de particules (son choix du 28/11/2026 ; l'accueil d'avant est gardé : « ?accueil=ancien ») */
      { const SCO = {grokOff: true, sujets: true, reponses: true, sansOrbite: false}, VERS = {AGENDA: '#agenda', 'POUR TOI': '#demandes', TRAVAIL: '#travail', ARGENT: '#argent', OPENBOT: '#equipe', PAPIERS: '#papiers'};   /* 0.158.0 : OpenBot à la place d'Hermes */
        let q = await pageWith(SCO, '#accueil'); await q.waitForTimeout(2500);
        const etat = () => q.evaluate(() => { const c = [...document.querySelectorAll('.hud-core .orb-c')], f = document.querySelector('.orb-c.is-front'), foc = document.querySelector('.orb-foc'), anc = document.querySelector('.hud-core .holo-stage');
          return {hud: !!document.querySelector('section.hud.hud-o'), n: c.length, noms: c.map((x) => x.dataset.k).join(), front: f ? f.dataset.k : '', ligne: foc ? foc.textContent : '', globe: !!document.querySelector('.hud-core canvas.g-neuf'), ancien: anc ? getComputedStyle(anc).visibility : '',
            met: (document.querySelector('.hud-met') || {}).textContent || '', regl: !!document.getElementById('regl-btn'), cachees: [...document.querySelectorAll('.hud-core .hud-ro')].length >= 3 && [...document.querySelectorAll('.hud-core .hud-ro')].every((x) => x.hidden), pos: c.map((x) => x.style.transform).join('|'), derriere: c.filter((x) => x.style.zIndex === '0').length}; });
        const e1 = await etat(); await q.waitForTimeout(400); /* 30/11 : on attend que ça ait bougé (6 s au plus), au lieu d'une seconde et demie fixe */ const e2 = await (async () => { for (let k = 0; k < 20; k++) { const e = await etat(); if (e.pos !== e1.pos) return e; await q.waitForTimeout(300); } return etat(); })();
        ok('0.100 orbite : six hologrammes autour du globe (Agenda, Pour toi, Travail, Argent, OpenBot, Papiers), un « au point » dont la ligne sous le globe dit le détail ; le globe de particules remplace celui d’avant (caché, pas retiré) ; les quatre tuiles d’avant sont cachées',
          e1.hud && e1.n === 6 && e1.noms === 'AGENDA,POUR TOI,TRAVAIL,ARGENT,OPENBOT,PAPIERS' && !!e1.front && e1.ligne.startsWith(e1.front) && /›$/.test(e1.ligne) && e1.globe && e1.ancien === 'hidden' && e1.cachees, JSON.stringify(e1).slice(0, 500));
        ok('0.100 orbite : ça tourne (les hologrammes ont bougé en une seconde et demie), certains passent derrière le globe ; la météo est une ligne en haut à droite, Réglages une roue dans l’en-tête', e2.pos !== e1.pos && e1.derriere >= 1 && e1.derriere <= 4 && e1.met.length > 2 && e1.regl, JSON.stringify([e1.derriere, e1.met, e1.regl]));
        const box = await q.evaluate(() => { const r = document.querySelector('.hud-core').getBoundingClientRect(); return {x: r.left + r.width / 2, y: r.top + r.height * 0.5}; });
        await q.mouse.move(box.x + 100, box.y); await q.mouse.down(); for (let k = 1; k <= 20; k++) { await q.mouse.move(box.x + 100 - k * 10, box.y); await q.waitForTimeout(20); } await q.mouse.up(); await q.waitForTimeout(700);
        const e3 = await etat();
        ok('0.100 orbite : glisser du doigt fait tourner l’anneau (un autre hologramme est au point, la ligne suit)', !!e3.front && e3.front !== e2.front && e3.ligne.startsWith(e3.front), JSON.stringify([e2.front, e3.front, e3.ligne]));
        await q.evaluate(() => document.querySelector('.orb-c.is-front').click()); await q.waitForTimeout(1200);
        const h1 = await q.evaluate(() => location.hash);
        ok('0.100 orbite : un appui sur l’hologramme au point ouvre sa rubrique', h1 === VERS[e3.front], JSON.stringify([e3.front, h1]));
        await q.evaluate(() => { location.hash = '#accueil'; }); await q.waitForTimeout(1500);
        await jusqua(q, () => !!document.querySelector('.orb-foc')); await q.evaluate(() => document.querySelector('.orb-foc').click()); await q.waitForTimeout(300); await jusqua(q, () => location.hash !== '#accueil', null, 5000);   /* 30/11 : on attend le changement de page, pas un délai */
        const f2 = await q.evaluate(() => location.hash); await q.evaluate(() => document.getElementById('regl-btn').click()); await q.waitForTimeout(300); await jusqua(q, () => location.hash === '#reglages', null, 5000); const h3 = await q.evaluate(() => location.hash);
        ok('0.100 orbite : la ligne sous le globe ouvre la rubrique au point ; la roue de l’en-tête ouvre Réglages', Object.values(VERS).includes(f2) && h3 === '#reglages', JSON.stringify([f2, h3]));
        await q.context().close();
        q = await pageWith(SCO, '#accueil'); await q.emulateMedia({reducedMotion: 'reduce'}); await q.reload(); await q.waitForTimeout(3500);
        const r1 = await etat(); await q.waitForTimeout(1300); const r2 = await etat();
        ok('0.100 orbite : « réduire les animations » : rien ne tourne, les six hologrammes restent répartis et un reste au point', r1.n === 6 && r1.pos === r2.pos && !!r1.front && r1.globe, JSON.stringify([r1.front, r1.pos === r2.pos]));
        await q.context().close();
        q = await pageWith(SCO, '?accueil=ancien#accueil'); await q.waitForTimeout(2500);
        const a1 = await q.evaluate(() => ({orbite: !!document.querySelector('.hud-o, .orb-c, .g-neuf, #regl-btn'), tuiles: [...document.querySelectorAll('.hud-core .hud-ro')].filter((x) => !x.hidden && x.offsetParent).map((x) => x.dataset.k).join(), globe: !!document.querySelector('.hud-core .holo-stage canvas')}));
        ok('0.100 orbite : l’accueil d’avant est gardé tel quel (« ?accueil=ancien » : ses quatre tuiles, son globe, ni orbite ni roue)', !a1.orbite && /^AGENDA,MÉTÉO,POUR TOI,(ARGENT|BONS PRIX)$/.test(a1.tuiles) && a1.globe, JSON.stringify(a1));
        await q.context().close(); }
    });
    await seg(53, async () => {
      { const q = await page('#demandes'); await q.waitForTimeout(2400);
        ok('0.94 : sans rien qui attend dans Travail, « Pour moi » n’a pas de ligne de Travail en plus', await q.evaluate(() => document.querySelectorAll('.pm-travail.toi').length === 0));
        await q.context().close(); }
    });
    await seg(54, async () => {
      /* 0.86.0 : une note de frais d'Hermes à valider (la première de sa sorte) : dans « Pour moi », la note entière, « Valider et créer » */
      { const q = await pageWith({notes: true}, '#demandes');
        await q.waitForTimeout(800);
        const c = await q.evaluate(() => ({panel: [...document.querySelectorAll('#view h2')].some((x) => /Notes de frais à valider/.test(x.textContent)), card: !!document.querySelector('article.ndf-card[data-note="box:2026-11"]'), first: (document.querySelector('#view h2') || {}).textContent || ''}));
        ok('note à valider : en tête de « Pour moi », sa carte (montant, « Relire et valider »)', c.panel && c.card && /Notes de frais à valider/.test(c.first), JSON.stringify(c));
        await q.evaluate(() => [...document.querySelector('article.ndf-card').querySelectorAll('button')].find((x) => /^Relire et valider/.test(x.textContent)).click()); await q.waitForTimeout(700);
        const s = await q.evaluate(() => ({titre: document.getElementById('sheet-title').textContent, acts: [...document.querySelectorAll('#sheet .sheet-actions .btn')].map((x) => x.firstChild.textContent.trim()), champs: [...document.querySelectorAll('#sheet .ndf-box dt')].map((x) => x.textContent), montant: (document.querySelector('#sheet .ndf-sum b') || {}).textContent || '', pj: (document.querySelector('#sheet .ndf-pj') || {}).textContent || ''}));
        ok('note à valider : la feuille montre la note entière (champs, montant, justificatif) avant « Valider et créer »', s.titre === 'Note de la box de novembre' && s.acts[0] === 'Valider et créer' && s.champs.includes('Vendeur') && s.champs.includes('Montant TTC') && /39,00/.test(s.montant) && /facture\.pdf/.test(s.pj), JSON.stringify(s));
        await q.evaluate(() => [...document.querySelectorAll('#sheet .sheet-actions .btn')].find((x) => /^Valider et créer/.test(x.textContent)).click()); await q.waitForTimeout(400);
        const conf = await q.evaluate(() => [...document.querySelectorAll('#sheet .btn')].some((x) => /^Oui : valider et créer/.test(x.textContent)));
        await q.evaluate(() => { const b = [...document.querySelectorAll('#sheet .btn')].find((x) => /^Oui : valider et créer/.test(x.textContent)); if (b) b.click(); }); await q.waitForTimeout(900);
        const f = await q.evaluate(() => ({toasts: [...document.querySelectorAll('#toasts .toast')].map((x) => x.textContent).join(' || '), card: !!document.querySelector('article.ndf-card')}));
        ok('note à valider : « Valider et créer » demande confirmation, puis la note quitte « Pour moi » (Hermes la crée)', conf && /Note validée/.test(f.toasts) && !f.card, JSON.stringify(f));
        await q.evaluate(() => { location.hash = '#voir-note-box-2026-11'; }); await q.waitForTimeout(900);
        ok('note : le lien d’une notification (#voir-note-…) ouvre la note', await q.evaluate(() => !document.getElementById('sheet').hidden && document.getElementById('sheet-title').textContent === 'Note de la box de novembre'));
        await q.context().close(); }
    });
    await seg(193, async () => {
      /* 0.194.0 (16/12/2026 : la note de la box de décembre coupée en route ; son oui effacé, plus aucun bouton, alors que la notification
         disait « à relancer ») : la dernière note pas créée de sa sorte revient dans « Pour moi », « Réessayer la création » la relance */
      { const q = await pageWith({notesEchec: true}, '#demandes'); await q.waitForTimeout(900);
        const c = await q.evaluate(() => { const W = document.documentElement.clientWidth, a = document.querySelector('article.ndf-card[data-note="box:2026-12"]');
          return {panel: [...document.querySelectorAll('#view h2')].map((x) => x.textContent).find((t) => /Notes de frais/.test(t)) || '', dec: !!a, nov: !!document.querySelector('article.ndf-card[data-note="box:2026-11"]'), etat: a ? a.querySelector('.ndf-etat').textContent : '', faits: a ? a.querySelector('.ndf-faits').textContent : '',
            bouton: a ? [...a.querySelectorAll('button')].map((x) => x.firstChild.textContent.trim()).join() : '', dehors: a ? [...a.querySelectorAll('*')].filter((e) => { const k = e.getBoundingClientRect(); return k.width && (k.right > W + 1 || k.left < -1); }).length : -1}; });
        ok('0.194 note pas créée : dans « Pour moi » (« Pas créée », la raison, « Relire et réessayer ») ; celle du mois d’avant ne revient pas ; rien ne dépasse', /Notes de frais pas créées/.test(c.panel) && c.dec && !c.nov && c.etat === 'Pas créée' && /coupée en route/.test(c.faits) && c.bouton === 'Relire et réessayer' && c.dehors === 0, JSON.stringify(c));
        await q.evaluate(() => [...document.querySelector('article.ndf-card').querySelectorAll('button')].find((x) => /^Relire et réessayer/.test(x.textContent)).click()); await q.waitForTimeout(700);
        const dit = await q.waitForFunction(() => /rien en double/.test((document.querySelector('#sheet') || {}).textContent || ''), null, {timeout: 8000}).then(() => true, () => false);   /* la phrase s'écrit lettre par lettre */
        const s = await q.evaluate(() => ({acts: [...document.querySelectorAll('#sheet .sheet-actions .btn')].map((x) => x.firstChild.textContent.trim())})); s.say = dit ? 'rien en double' : '';
        ok('0.194 feuille de la note pas créée : « Réessayer la création » en premier, et le doublon cherché d’abord est dit', s.acts[0] === 'Réessayer la création' && /rien en double/.test(s.say), JSON.stringify(s.acts));
        await q.evaluate(() => [...document.querySelectorAll('#sheet .sheet-actions .btn')].find((x) => /^Réessayer la création/.test(x.textContent)).click()); await q.waitForTimeout(400);
        const conf = await q.evaluate(() => [...document.querySelectorAll('#sheet .btn')].some((x) => /^Oui : réessayer la création/.test(x.textContent)));
        await q.evaluate(() => { const b = [...document.querySelectorAll('#sheet .btn')].find((x) => /^Oui : réessayer la création/.test(x.textContent)); if (b) b.click(); }); await q.waitForTimeout(900);
        const f = await q.evaluate(() => ({toasts: [...document.querySelectorAll('#toasts .toast')].map((x) => x.textContent).join(' || '), card: !!document.querySelector('article.ndf-card')}));
        ok('0.194 « Réessayer la création » demande confirmation, puis la note quitte « Pour moi » (relancée)', conf && /Création relancée/.test(f.toasts) && !f.card, JSON.stringify(f));
        await q.context().close(); }
    });
    await seg(55, async () => {
      { const q = await pageWith({draftPj: true}, '#demandes');
        await q.evaluate(() => { const c = [...document.querySelectorAll('article.draft-card')].find((x) => /Dossier location/.test(x.textContent)); if (c) [...c.querySelectorAll('button')].find((x) => /^Relire et envoyer/.test(x.textContent)).click(); }); await q.waitForTimeout(700);
        const pj = await q.evaluate(() => ({acts: [...document.querySelectorAll('#sheet .sheet-actions .btn')].map((x) => x.firstChild.textContent.trim()), note: (document.querySelector('#sheet .mailx-note') || {}).textContent || '', pj: (document.querySelector('#sheet .mailx-pj') || {}).textContent || ''}));
        ok('brouillon avec pièce jointe : montrée, « Modifier » absent, la note dit d\'ouvrir Gmail', !pj.acts.includes('Modifier') && pj.acts[0] === 'Envoyer ce mail' && /pièce jointe/.test(pj.note) && /dossier\.pdf/.test(pj.pj), JSON.stringify(pj));
        await q.context().close(); }
    });
    await seg(56, async () => {
      /* page-3#1 : Gmail refuse l'envoi : ni ligne « Brouillon envoyé », ni dossier « en attente », ni sonnette ; le brouillon et la demande restent */
      { const q = await pageWith({fail: {send_message: 'tool_error'}}, '#demandes');
        await q.evaluate(() => { document.querySelectorAll('#toasts .toast').forEach((t) => t.remove()); const c = [...document.querySelectorAll('article')].find((x) => /Résiliation StreamPlus/.test(x.textContent) && /Plus…|Ouvrir ›/.test(x.textContent)); [...c.querySelectorAll('button')].find((x) => /^(Plus…|Ouvrir ›)$/.test(x.textContent.trim())).click(); }); await q.waitForTimeout(900);
        const avant = await q.evaluate(() => ({canal: window.__G.Canal.length, dos: JSON.stringify(window.__G.Dossiers.find((r) => r[0] === 'Résiliation StreamPlus'))}));
        await q.evaluate(() => [...document.querySelectorAll('#sheet .sheet-actions .btn')].find((x) => /^Envoyer ce mail/.test(x.textContent)).click()); await q.waitForTimeout(500);
        const t0 = await q.evaluate(() => Date.now());
        await q.evaluate(() => [...document.querySelectorAll('#sheet .btn')].find((x) => /^Oui : envoyer ce mail/.test(x.textContent)).click()); await q.waitForTimeout(6500);
        const r = await q.evaluate((t) => ({writes: (window.__calls || []).filter((c) => c.t >= t && /append_values|update_values/.test(c.tool)).map((c) => c.input.range), sends: (window.__calls || []).filter((c) => c.t >= t && c.tool === 'send_message').length,
          canal: window.__G.Canal.length, dos: JSON.stringify(window.__G.Dossiers.find((x) => x[0] === 'Résiliation StreamPlus')), toasts: [...document.querySelectorAll('#toasts .toast')].map((x) => x.textContent).join(' || '),
          card: [...document.querySelectorAll('article')].some((x) => /Résiliation StreamPlus/.test(x.textContent)), drafts: window.__MAIL.drafts.map((d) => d.id)}), t0);
        ok('0.73.0 : envoi refusé par Gmail : rien d\'autre n\'est écrit (ni Canal, ni dossier, ni sonnette), « Mail non envoyé », la demande et le brouillon restent', !r.writes.length && r.sends === 1 && r.canal === avant.canal && r.dos === avant.dos && /Mail non envoyé/.test(r.toasts) && /aucune sonnette/.test(r.toasts) && r.card && r.drafts.includes('DRAFT3'), JSON.stringify(r).slice(0, 400));
        await q.context().close(); }
    });
    await seg(57, async () => {
      /* page-3#2, page-3#4, page-3#5, page-3#11, page-3#12 dans Pour moi */
      { const q = await page('#demandes');
        const ouvre = async (re) => { await q.evaluate(() => { const s = document.querySelector('#sheet:not([hidden]) .sheet-close'); if (s) s.click(); }); await q.waitForTimeout(400);
          await q.evaluate((src) => { document.querySelectorAll('#toasts .toast').forEach((t) => t.remove()); const c = [...document.querySelectorAll('article')].find((x) => new RegExp(src).test(x.textContent) && /Plus…|Ouvrir ›/.test(x.textContent)); [...c.querySelectorAll('button')].find((x) => /^(Plus…|Ouvrir ›)$/.test(x.textContent.trim())).click(); }, re); await q.waitForTimeout(900);
          return q.evaluate(() => [...document.querySelectorAll('#sheet button')].map((x) => x.textContent.trim())); };
        /* page-3#11 : la remise à zéro dite avec ses minutes */
        await q.tap('#status .st.is-pause'); await q.waitForTimeout(500);
        await q.evaluate(() => { const b = [...document.querySelectorAll('#sheet button')].find((x) => /^Changer la date/.test(x.textContent.trim())); if (b) b.click(); }); await q.waitForTimeout(700);
        const ps = await q.evaluate(() => document.getElementById('sheet').innerText.replace(/\s+/g, ' '));
        ok('0.73.0 : la fenêtre « Pause de Grok » donne l\'heure de la remise à zéro avec ses minutes (12h47)', /Chaque \S+ à 12h47 \(prochaine :/.test(ps), (ps.match(/Remise à zéro.{0,60}/) || [''])[0]);
        /* page-3#12 : l'aide à la décision dit « probable », pas « Likely » */
        await ouvre('Passeport'); await q.evaluate(() => [...document.querySelectorAll('#sheet button')].find((x) => /second avis de Claude|Aide à la décision/.test(x.textContent)).click()); await q.waitForTimeout(1500);
        const aid = await q.evaluate(() => (document.querySelector('#sheet .aid') || {}).textContent || '');
        ok('0.73.0 : aide à la décision en français : « (probable) », jamais « (Likely) »', /\(probable\)/.test(aid) && !/Likely/.test(aid), aid.slice(0, 160));
        /* page-3#2 : un « Lien : javascript:… » écrit par un bot n'a pas de bouton ; un lien https en a un */
        await q.evaluate(() => { const G = window.__G, d0 = G['À toi'][3][0]; G['À toi'].push([d0, 'Iris', 'Lien piégé (exemple)', 'À faire : Confirmer le rendez-vous | Lien : javascript:alert(1)'], [d0, 'Iris', 'Lien sûr (exemple)', 'À faire : Confirmer le rendez-vous | Lien : https://exemple.fr/rdv']); location.hash = '#voir-recent'; });
        await q.waitForTimeout(2500);
        const bad = await ouvre('Lien piégé \\(exemple\\)'), good = await ouvre('Lien sûr \\(exemple\\)');
        ok('0.73.0 : « Lien : javascript:… » d\'une demande : aucun bouton « Ouvrir le lien » ; un lien https garde le sien', !bad.some((x) => /^Ouvrir le lien/.test(x)) && good.some((x) => /^Ouvrir le lien/.test(x)), JSON.stringify([bad.slice(0, 4), good.slice(0, 4)]));
        await q.evaluate(() => { const s = document.querySelector('#sheet:not([hidden]) .sheet-close'); if (s) s.click(); }); await q.waitForTimeout(400);
        /* page-3#5 : « Rien à faire » puis « Annuler » : le mail revient ; « Supprimer ce brouillon » puis « Annuler » : le brouillon revient */
        const tri = () => q.evaluate(() => [...document.querySelectorAll('#pm-mail li.tri b')].map((x) => x.textContent));
        const m0 = await tri();
        await q.evaluate(() => { document.querySelectorAll('#toasts .toast').forEach((t) => t.remove()); [...document.querySelector('#pm-mail li.tri').querySelectorAll('button')].find((x) => /^Rien à faire/.test(x.textContent)).click(); }); await q.waitForTimeout(600);
        const m1 = await tri();
        await q.evaluate(() => document.querySelector('#toasts .toast-undo').click()); await q.waitForTimeout(800);
        const m2 = await tri(), hid = await q.evaluate(() => localStorage.getItem('jarvis.mails.tries') || '[]');
        const annul = () => q.evaluate(() => { const b = [...document.querySelectorAll('#toasts .toast-undo, #sheet button')].find((x) => /^Annuler$/.test(x.textContent.trim())); if (b) b.click(); return !!b; });
        const brou = () => q.evaluate(() => [...document.querySelectorAll('article')].some((x) => /Brouillon prêt/.test(x.textContent) && /Texte sans destinataire/.test(x.textContent)));
        const b0 = await brou();
        await q.evaluate(() => { document.querySelectorAll('#toasts .toast').forEach((t) => t.remove()); const c = [...document.querySelectorAll('article')].find((x) => /Brouillon prêt/.test(x.textContent) && /Texte sans destinataire/.test(x.textContent)); [...c.querySelectorAll('button')].find((x) => /^Supprimer/.test(x.textContent.trim())).click(); }); await q.waitForTimeout(900);
        await q.evaluate(() => { const b = [...document.querySelectorAll('#sheet .btn')].find((x) => /^Oui : supprimer/.test(x.textContent)); if (b) b.click(); }); await q.waitForTimeout(700);
        const b1 = await brou(), un = await annul(); await q.waitForTimeout(900); const b2 = await brou();
        ok('0.73.0 : « Annuler » après « Rien à faire » fait revenir le mail (plus caché sur l\'appareil) ; après « Supprimer ce brouillon », le brouillon revient', m0.length >= 2 && m1.length === m0.length - 1 && m2.join('|') === m0.join('|') && hid === '[]' && b0 && !b1 && un && b2, JSON.stringify({m0, m1, m2, hid, b0, b1, un, b2}));
        /* page-3#4 : la ligne de la tâche a bougé (tri, suppression) : rien n'est écrit sur la ligne d'une autre tâche */
        await q.evaluate(() => { const T = window.__G['Tâches'], a = T[1]; T[1] = T[2]; T[2] = a; });
        const t0 = await q.evaluate(() => Date.now());
        await q.evaluate(() => { document.querySelectorAll('#toasts .toast').forEach((t) => t.remove()); const c = [...document.querySelectorAll('#pm-taches article')].find((x) => /Appeler le plombier/.test(x.textContent)); [...c.querySelectorAll('button')].find((x) => /^C'est fait/.test(x.textContent.trim())).click(); });
        await q.waitForTimeout(6500);
        const tk = await q.evaluate((t) => ({upd: (window.__calls || []).filter((c) => c.t >= t && c.tool === 'update_values' && /Tâches/.test(c.input.range)).length, st: window.__G['Tâches'].slice(1).map((x) => x[1] + ':' + x[3]), toasts: [...document.querySelectorAll('#toasts .toast')].map((x) => x.textContent).join(' || ')}), t0);
        ok('0.73.0 : Tâches : « C\'est fait » vérifie que la ligne n\'a pas bougé (rien écrit sur une autre tâche)', tk.upd === 0 && /la ligne a bougé/.test(tk.toasts) && tk.st.filter((x) => /:Fait$/.test(x)).join() === 'Vieille tâche:Fait', JSON.stringify(tk).slice(0, 300));
        await q.context().close(); }
    });
    await seg(58, async () => {
      /* page-3#3 et page-3#6 : un voyage mis en pause puis repris garde son étape ; une case cochée reste cochée après la relecture */
      { let q = await page('#voyages');
        const voy = (re) => q.evaluate((src) => [...document.querySelectorAll('.voy .fam-hit')].find((x) => new RegExp(src).test(x.textContent)).click(), re).then(() => q.waitForTimeout(800));
        const statut = () => q.evaluate(() => window.__G['Voyages'].find((r) => r[0] === 'Lisbonne')[1]);
        const btn = (re) => q.evaluate((src) => { const b = [...document.querySelectorAll('#view button')].find((x) => new RegExp(src).test(x.innerText)); if (b) b.click(); return !!b; }, re);
        await voy('Lisbonne'); const p1 = await btn('^Mettre en pause'); await q.waitForTimeout(6500); const s1 = await statut();
        await q.waitForTimeout(1200); const p2 = await btn('^Reprendre le projet'); await q.waitForTimeout(6500); const s2 = await statut();
        ok('0.73.0 : voyage mis en pause puis repris : « En pause (Options) », puis « Options » de nouveau (plus « Dates »)', p1 && p2 && s1 === 'En pause (Options)' && s2 === 'Options', JSON.stringify([p1, s1, p2, s2]));
        await q.context().close(); q = await page('#voyages'); await voy('Tunisie');
        const t = await q.evaluate(() => { const li = [...document.querySelectorAll('ul.checks li:not(.is-done)')].find((x) => /passeports/i.test(x.textContent)); li.querySelector('.chk').click(); return li.querySelector('.chk-t').textContent; });
        await q.waitForTimeout(7500);
        const ck = await q.evaluate((tt) => ({todo: [...document.querySelectorAll('ul.checks li:not(.is-done) .chk-t')].map((x) => x.textContent).includes(tt), mem: localStorage.getItem('jarvis.voy.coches') || ''}), t);
        ok('0.73.0 : voyage : une case cochée de « Ce qui attend » ne se décoche plus à la relecture du Canal', !ck.todo && ck.mem.includes(t), JSON.stringify(ck));
        await q.context().close(); }
    });
    await seg(59, async () => {
      /* page-3#10 : deux fins de pause dans la même page ouverte : la sonnette est proposée les deux fois ;
         horloge figée un mercredi matin (après la remise à zéro du mardi 12h47) pour garder ce cas couvert chaque jour */
      { const H59 = Date.parse('2026-12-02T09:00:00'), q = await page('#demandes', {horloge: H59});
        const st = (ms) => { const d = new Date(ms), p2 = (n) => String(n).padStart(2, '0'); return p2(d.getDate()) + '/' + p2(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + p2(d.getHours()) + 'h' + p2(d.getMinutes()); };
        const fin = (v) => q.evaluate((vv) => { document.querySelectorAll('#toasts .toast').forEach((t) => t.remove()); window.__G['Faits'].find((x) => x[1] === "Grok en pause jusqu'au")[2] = vv; location.hash = '#voir-recent'; }, v);
        const toasts = () => q.evaluate(() => [...document.querySelectorAll('#toasts .toast')].map((x) => x.textContent).join(' || '));
        await fin(st(H59 - 3 * 3600000)); await q.waitForTimeout(2000); const a1 = await toasts();
        await q.waitForTimeout(6000); const v1 = await q.evaluate(() => window.__G['Faits'].find((x) => x[1] === "Grok en pause jusqu'au")[2]);
        await fin(st(H59 - 3600000)); await q.waitForTimeout(2000); const a2 = await toasts();
        await q.evaluate(() => { const b = document.querySelector('#toasts .toast-undo'); if (b) b.click(); });
        ok('0.73.0 : Grok repart deux fois dans la même page ouverte : la sonnette de reprise est proposée les deux fois', /Grok est reparti/.test(a1) && /^Reprise sonnée le/.test(v1) && /Grok est reparti/.test(a2) && !/Remise à zéro/.test(a2), JSON.stringify([a1.slice(0, 90), v1, a2.slice(0, 90)]));
        await q.context().close(); }
    });
    await seg(60, async () => {
      /* page-4#1 : une échéance que le Journal dit « pas encore soumise » n'est pas « faite » */
      { const q = await page('#agenda');
        await q.evaluate(() => { const G = window.__G, d = new Date(), p2 = (n) => String(n).padStart(2, '0'), dd = p2(d.getDate()) + '/' + p2(d.getMonth() + 1), fr = dd + '/' + d.getFullYear();
          G['Échéances'].push([fr, 'Timesheet Négatif de la semaine du ' + dd, 'Travail', '', 'À venir', 'Chronos', '', "Un bot s'en occupe"]);
          G['Journal'].push([fr + ' ' + p2(Math.max(0, d.getHours() - 1)) + 'h05', 'Chronos', 'ETAT', 'Timesheet Négatif semaine du ' + dd, 'Pas encore soumis, le portail est en panne.']);
          location.hash = '#voir-recent'; });
        await q.waitForTimeout(2500); await q.evaluate(() => { location.hash = '#agenda'; }); await q.waitForTimeout(1500);
        const rows = await q.evaluate(() => [...document.querySelectorAll('#view .dl-row, #view .agt-row')].map((x) => x.innerText.replace(/\s+/g, ' ')).filter((t) => /Timesheet Négatif/.test(t)));
        ok('0.73.0 : Journal « Pas encore soumis » : l\'échéance reste à venir (plus « fait ✓ »)', rows.length > 0 && rows.every((t) => !/fait ✓/.test(t)), rows.join(' | ').slice(0, 160));
        await q.context().close(); }
    });
    await seg(61, async () => {
      /* page-4#3 : aucune lecture ne réussit (serveur sans iPhone relié) : l'accueil le dit et cesse d'écrire */
      { const ctx = await b.newContext({...devices['iPhone 15 Pro Max']}); await ctx.addInitScript(PAUSE_INIT);
        await ctx.addInitScript(() => { const si = window.setInterval, ci = window.clearInterval; window.__iv = new Set(); window.setInterval = function (f, ms, ...a) { const id = si.call(window, f, ms, ...a); if (ms === 34) window.__iv.add(id); return id; }; window.clearInterval = function (id) { window.__iv.delete(id); return ci.call(window, id); }; });
        const q = await ctx.newPage(); q.on('pageerror', (e) => errs.push('accueil sans lecture : ' + e.message)); await q.goto(base + '?serveur#accueil'); await q.waitForTimeout(6500);
        const r = await q.evaluate(() => ({n: window.__iv.size, tiles: [...document.querySelectorAll('.hud-ro')].map((x) => x.innerText.replace(/\s+/g, ' ')), say: (document.querySelector('.hud-say') || {}).textContent || ''}));
        ok('0.73.0 : accueil sans aucune lecture réussie : « lecture impossible » (agenda, pour toi), la phrase le dit, plus de minuterie qui tourne', r.n === 0 && r.tiles.some((x) => /^AGENDA — lecture impossible/.test(x)) && r.tiles.some((x) => /^POUR TOI — lecture impossible/.test(x)) && /Je n’arrive pas à lire/.test(r.say), JSON.stringify(r).slice(0, 300));
        await q.context().close(); }
    });
    await seg(62, async () => {
      /* page-4#4 : le Canal arrive bien avant « À toi » : aucune alerte « Nouvelle demande » au lancement */
      { const ctx = await b.newContext({...devices['iPhone 15 Pro Max']}); await ctx.addInitScript(PAUSE_INIT);
        await ctx.addInitScript(() => { let real; Object.defineProperty(window, 'claude', {configurable: true, get: () => real, set: (v) => { real = {use: async (n) => { const x = await v.use(n); if (n !== 'mcp' || !x) return x;
          return Object.assign({}, x, {watchTool: (server, tool, input, handler, opts) => { if (!/À toi/.test((input && input.range) || '')) return x.watchTool(server, tool, input, handler, opts); let stop = null, dead = false; const t = setTimeout(() => { if (!dead) stop = x.watchTool(server, tool, input, handler, opts); }, 1500); return () => { dead = true; clearTimeout(t); if (stop) stop(); }; }}); }}; }}); });
        const q = await ctx.newPage(); q.on('pageerror', (e) => errs.push('alertes au lancement : ' + e.message)); await q.goto(base + '#accueil'); await q.waitForTimeout(5500);
        const n = await q.evaluate(() => [...document.querySelectorAll('.alert-t')].map((x) => x.innerText.replace(/\s+/g, ' ')));
        ok('0.73.0 : lancement avec « À toi » lu 1,5 s après le Canal : aucune alerte « Nouvelle demande » en rafale', n.length === 0, n.join(' | ').slice(0, 200));
        await ctx.close(); }
    });
    await seg(63, async () => {
      /* page-4#6, page-4#7, srv-a#9 : la discussion ouvre Papiers et Pour moi ; État des systèmes ; sonnette suivie du point final */
      { const q = await page('#accueil');
        const dis = async (t) => { if (await q.evaluate(() => document.getElementById('chat').hidden)) { await q.tap('.talk-slot .jv-btn'); await q.waitForTimeout(900); } await q.fill('#chat-in', t); await q.tap('#chat .chat-row .btn.main'); await q.waitForTimeout(1500); return q.evaluate(() => [location.hash, !!document.getElementById('pm-taches')]); };
        const h1 = await dis('Ouvre mes papiers'), h2 = await dis('Ouvre mes tâches');
        ok('0.73.0 : « Ouvre mes papiers » mène à Papiers, « Ouvre mes tâches » à Pour moi (Mes tâches)', h1[0] === '#papiers' && h2[0] === '#demandes' && h2[1], JSON.stringify([h1, h2]));
        await q.evaluate(() => { const x = document.querySelector('#chat:not([hidden]) .chat-head .icon-btn'); if (x) x.click(); window.__G['Faits'].push(['Assistants', 'Sonnette Chronos', 'Ma sonnette : bots+chronos@mail.grokbot.com.', '', '']); location.hash = '#voir-recent'; }); await q.waitForTimeout(2500);
        await q.evaluate(() => { location.hash = '#reglages'; }); await q.waitForTimeout(1500);
        const t = await q.evaluate(() => document.getElementById('view').innerText.replace(/\s+/g, ' '));
        ok('0.73.0 : État des systèmes : la voix nommée comme sur l\'iPhone (Contenu énoncé), plus « Read & Speak » ni « téléphone »', /Voix Voix de l'iPhone \(Réglages, Accessibilité, Contenu énoncé\)/.test(t) && !/Read & Speak|du téléphone/.test(t), (t.match(/Micro .{0,140}/) || [''])[0]);
        ok('0.73.0 : sonnette écrite dans une phrase qui finit par un point : l\'adresse est reconnue (1 bot en direct)', /Sonnettes 1 bot en direct, les autres par Iris/.test(t), (t.match(/Sonnettes .{0,60}/) || [''])[0]);
        await q.context().close(); }
    });
    await seg(64, async () => {
      /* page-4#10 : « Courrier à trier » compte tous les mails, pas les 8 affichés */
      { const q = await page('#demandes');
        await q.evaluate(() => { const M = window.__MAIL, t = M.inbox[1]; for (let i = 0; i < 9; i++) { const c = JSON.parse(JSON.stringify(t)); c.id = 'tx' + i; (c.messages || []).forEach((m) => { m.id = 'mx' + i; m.threadId = 'tx' + i; m.subject = 'Exemple ' + i; m.internalDate = String(Date.now() - 600000 * (i + 1)); }); M.inbox.push(c); } location.hash = '#voir-courrier'; });
        await q.waitForTimeout(2500);
        const r = await q.evaluate(() => ({sum: (document.querySelector('#pm-mail summary .aside') || {}).textContent || '', fils: (document.querySelector('#pm-mail .live-mail .panel-h .aside') || {}).textContent || '', li: document.querySelectorAll('#pm-mail li.tri').length}));
        const n1 = +(r.sum.match(/^(\d+) mails$/) || [])[1], n2 = +(r.fils.match(/^(\d+) fils/) || [])[1];
        ok('0.73.0 : « Courrier à trier » annonce le même nombre que le panneau (plus de plafond à 8)', r.li === 8 && n1 > 8 && n1 === n2, JSON.stringify(r));
        await q.context().close(); }
    });
    await seg(65, async () => {
      /* page-4#11 et page-4#12 : accords (« sa sonnette », « 1 terminée ») ; deux réponses d'Iris ensemble : un bandeau qui les compte */
      { const q = await page('#accueil');
        const rows = await q.evaluate(() => { const c = window.__G['Canal'], d = c[c.length - 1][0]; c.push([d, 'Rabie', 'Iris', 'Ordre', 'Cherche le bail (exemple)', 'À faire', '', ''], [d, 'Rabie', 'Iris', 'Ordre', 'Cherche la quittance (exemple)', 'À faire', '', '']); location.hash = '#voir-recent'; return [c.length - 1, c.length]; });
        await q.waitForTimeout(2200);
        await q.evaluate((rr) => { const c = window.__G['Canal']; rr.forEach((r, i) => { c[r - 1][5] = 'Fait'; c[r - 1][6] = i ? 'Quittance trouvée (exemple).' : 'Bail trouvé (exemple).'; }); document.querySelectorAll('#toasts .toast').forEach((t) => t.remove()); location.hash = '#voir-recent'; }, rows);
        await q.waitForTimeout(2500);
        const a = await q.evaluate(() => [...document.querySelectorAll('.alert-t:not(.out)')].map((t) => t.innerText.replace(/\s+/g, ' ')));
        ok('0.73.0 : deux réponses d\'Iris dans la même relecture : un seul bandeau « Iris a répondu » qui dit « 2 réponses »', a.length === 1 && /Iris a répondu/.test(a[0]) && /2 réponses/.test(a[0]), a.join(' | ').slice(0, 200));
        await q.evaluate(() => { document.querySelectorAll('.alert-t').forEach((t) => t.remove()); const c = window.__G['Canal']; c.forEach((r, i) => { if (i && /^À faire/.test(r[5]) && !['Iris', 'Kairos'].includes(r[2])) r[5] = 'Fait'; }); location.hash = '#voir-recent'; }); await q.waitForTimeout(2500);
        await q.evaluate(() => { location.hash = '#equipe'; }); await q.waitForTimeout(1200); await q.evaluate(() => document.querySelector('.ux-seg [data-f="cout"]').click()); await q.waitForTimeout(800);
        const fq = await q.evaluate(() => { const pn = [...document.querySelectorAll('.panel')].find((x) => /^File d'attente des bots/.test((x.querySelector('h2') || {}).textContent || '')); return pn ? pn.innerText.replace(/\s+/g, ' ') : ''; });
        await q.evaluate(() => { const c = window.__G['Canal']; let one = false; c.forEach((r, i) => { if (!i || (r[1] !== 'Rabie' && r[2] !== 'Rabie')) return; if (!one && /^Fait/.test(r[5])) { one = true; return; } r[5] = 'Attend ton oui'; }); location.hash = '#voir-recent'; }); await q.waitForTimeout(2500);
        await q.evaluate(() => { location.hash = '#suivi'; }); await q.waitForTimeout(1500);
        const hc = await q.evaluate(() => ([...document.querySelectorAll('.aside')].find((x) => / en cours · \d+ terminées?$/.test(x.textContent)) || {}).textContent || '');
        ok('0.73.0 : accords : « Kairos n\'a pas encore sa sonnette … qui lui relaie », « 1 terminée »', /Kairos n'a pas encore sa sonnette : un mail réveille Iris, qui lui relaie le mot « Canal »\./.test(fq) && / · 1 terminée$/.test(hc), JSON.stringify([(fq.match(/Kairos n'a.{0,90}/) || [''])[0], hc]));
        await q.context().close(); }
    });
    await seg(66, async () => {
      /* page-4#13 (décision du propriétaire) : un appui sur MÉTÉO redemande la position quand elle a plus de 3 h */
      { const ctx = await b.newContext({...devices['iPhone 15 Pro Max'], geolocation: {latitude: 43.3, longitude: 5.37}, permissions: ['geolocation']}); await ctx.addInitScript(PAUSE_INIT);
        await ctx.addInitScript(() => { try { localStorage.setItem('jarvis.pos', JSON.stringify({lat: 48.85, lon: 2.35, at: Date.now() - 864e5})); } catch (e) { /* rien */ } });
        const urls = []; await ctx.route('https://api.open-meteo.com/**', (r) => { urls.push(r.request().url()); r.fulfill({status: 200, contentType: 'application/json', body: JSON.stringify({current: {temperature_2m: 18, apparent_temperature: 17, weather_code: 0}, daily: {time: ['a', 'b'], weather_code: [0, 1], temperature_2m_min: [12, 11], temperature_2m_max: [20, 19], precipitation_probability_max: [0, 10]}})}); });
        const q = await ctx.newPage(); q.on('pageerror', (e) => errs.push('météo : ' + e.message)); await q.goto(base + '#accueil'); await q.waitForTimeout(3500);
        await q.evaluate(() => { delete window.__METEO; }); const n0 = urls.length;
        await q.evaluate(() => document.querySelector('.hud-ro.q-tr').click()); await q.waitForTimeout(2000);
        const r = await q.evaluate(() => { try { return JSON.parse(localStorage.getItem('jarvis.pos')); } catch (e) { return null; } }), got = urls.slice(n0);
        ok('0.73.0 : MÉTÉO touchée avec une position de la veille : la position est redemandée et la météo relue au nouvel endroit', got.some((u) => /latitude=43\.3&longitude=5\.37/.test(u)) && r && r.lat === 43.3 && Date.now() - r.at < 120000, JSON.stringify({got: got.map((u) => u.slice(0, 80)), r}));
        await ctx.close(); }
    });
    await seg(67, async () => {
      /* srv-routes#3 « Retirer dans Réglages » : la liste des appareils reliés dans la carte « Serveur JARVIS » (serveur simulé : ses réponses
         sont écrites ici ; le vrai serveur a son banc, jarvis-os/server/tests/fiab-c.test.mjs). Noms et dates inventés. */
      { const ctx = await b.newContext({...devices['iPhone 15 Pro Max']}); await ctx.addInitScript(PAUSE_INIT);
        await ctx.addInitScript(() => { try { localStorage.setItem('jarvis.settings', JSON.stringify({serverToken: 'jeton-essai'})); } catch (e) { /* rien */ } });
        const T = new Date(2026, 10, 23, 14, 5).getTime(), AP = [{id: 'aaaaaaaaaaaa', nom: 'JARVIS OS · iPhone', at: T, moi: true}, {id: 'bbbbbbbbbbbb', nom: 'JARVIS OS · iPad', at: T - 864e5, moi: false}], retraits = [];
        await ctx.route(base + 'api/**', async (r) => { const u = new URL(r.request().url()), j = (s, o) => r.fulfill({status: s, contentType: 'application/json', body: JSON.stringify(o)});
          if (u.pathname === '/api/appareils') return j(200, {appareils: AP});
          if (u.pathname === '/api/appareils/retirer') { const bd = JSON.parse(r.request().postData() || '{}'); retraits.push(bd.id); const i = AP.findIndex((x) => x.id === bd.id); const n = AP[i].nom; AP.splice(i, 1); return j(200, {ok: true, nom: n, notifications: 1, raccourci: true, appareils: AP}); }
          return j(404, {error: 'Adresse inconnue du serveur.'}); });
        const q = await ctx.newPage(); q.on('pageerror', (e) => errs.push('appareils : ' + e.message)); await q.goto(base + '?serveur#reglages'); await q.waitForTimeout(3500);
        const lis = () => q.evaluate(() => [...document.querySelectorAll('.set-card .app-it')].map((x) => ({t: x.innerText.replace(/\s+/g, ' ').trim(), btn: [...x.querySelectorAll('button')].map((y) => y.textContent.trim())})));
        const l0 = await lis(), carte = await q.evaluate(() => { const c = [...document.querySelectorAll('.set-card')].find((x) => /^Serveur JARVIS/.test(x.textContent)); return c ? c.innerText.replace(/\s+/g, ' ') : ''; });
        ok('0.73.0 — C : Réglages, carte « Serveur JARVIS » : les appareils reliés (nom, « relié le … »), « Cet appareil » sans bouton sur le sien, « Retirer » sur l’autre ; « Délier cet iPhone » reste',
          l0.length === 2 && /^JARVIS OS · iPhone · relié le 23 novembre( 2026)? à 14h05 Cet appareil$/.test(l0[0].t) && !l0[0].btn.length && /^JARVIS OS · iPad · relié le 22 novembre/.test(l0[1].t) && l0[1].btn.join() === 'Retirer' && /Délier cet iPhone/.test(carte), JSON.stringify([l0, carte]));
        await q.evaluate(() => [...document.querySelectorAll('.app-it')][1].querySelector('button').click()); await q.waitForTimeout(700);
        const conf = await q.evaluate(() => { const s = document.getElementById('sheet'); return s && !s.hidden ? s.innerText.replace(/\s+/g, ' ') : ''; }), avant = retraits.length;
        await q.waitForFunction(() => /« Recréer la clé »\)\./.test(document.getElementById('sheet').innerText), null, {timeout: 6000}).catch(() => null);   /* la phrase s'écrit peu à peu (environ 2 s) */
        const confTout = await q.evaluate(() => { const s = document.getElementById('sheet'); return s && !s.hidden ? s.innerText.replace(/\s+/g, ' ') : ''; });
        await q.evaluate(() => { const x = [...document.querySelectorAll('#sheet button')].find((y) => /Oui, retirer/.test(y.textContent)); if (x) x.click(); }); await q.waitForTimeout(1800);
        const l1 = await lis(), dit = await q.evaluate(() => [...document.querySelectorAll('.set-wrap .set-msg')].map((x) => x.textContent).join(' | '));
        ok('0.73.0 — C : « Retirer » demande d’abord confirmation (« Retirer « JARVIS OS · iPad » ? », rien ne part avant), puis le retire et le dit ; la liste ne garde que cet appareil',
          /Retirer « JARVIS OS · iPad » \?/.test(conf) && /Oui, retirer/.test(conf) && avant === 0 && retraits.join() === 'bbbbbbbbbbbb' && /« JARVIS OS · iPad » est retiré/.test(dit) && l1.length === 1 && /Cet appareil$/.test(l1[0].t), JSON.stringify([conf.slice(0, 200), retraits, dit, l1]));
        ok('0.73.0 — C : « Retirer » dit que la clé du raccourci « Jarvis » marche encore et renvoie à « Recréer la clé » (confirmation et message, le serveur ayant une clé)',
          /sa clé marche encore : recrée-la aussi \(carte « Siri et bouton Action », « Recréer la clé »\)/.test(confTout) && /S’il avait ton raccourci « Jarvis », recrée sa clé : carte « Siri et bouton Action », « Recréer la clé »/.test(dit), JSON.stringify([confTout.slice(0, 400), dit]));
        await q.screenshot({path: path.join(SH, 'reglages-appareils.png')});
        /* doc-ouverts#3 « Feuille Pendant ton absence » : de retour au premier plan, une notification de 20 minutes (envoyée pendant l'absence,
           pas encore vue) est proposée dans la feuille, rien ne bouge sans son geste ; une seule de 5 minutes s'ouvre directement, comme avant */
        const vis = (hd) => q.evaluate((x) => { Object.defineProperty(document, 'hidden', {configurable: true, get: () => x}); Object.defineProperty(document, 'visibilityState', {configurable: true, get: () => (x ? 'hidden' : 'visible')}); document.dispatchEvent(new Event('visibilitychange')); }, hd);
        let NOTIFS = [], vues = [];
        await ctx.route(base + 'api/notifs**', async (r) => { const u = new URL(r.request().url()); if (u.pathname === '/api/notifs/vue') { vues.push(...(JSON.parse(r.request().postData() || '{}').ids || [])); return r.fulfill({status: 200, contentType: 'application/json', body: '{"ok":true}'}); } return r.fulfill({status: 200, contentType: 'application/json', body: JSON.stringify({notifs: NOTIFS})}); });
        const etatN = () => q.evaluate(() => { const s = document.getElementById('sheet'); return {hash: location.hash, feuille: s && !s.hidden ? s.innerText.replace(/\s+/g, ' ') : '', toast: [...document.querySelectorAll('.toast')].map((x) => x.innerText.replace(/\s+/g, ' ')).join(' | ')}; });
        const fermer = () => q.evaluate(() => { const s = document.getElementById('sheet'), f = s && [...s.querySelectorAll('button')].find((x) => /Fermer/.test(x.textContent)); if (f) f.click(); document.querySelectorAll('.toast').forEach((t) => t.remove()); });
        const H0 = new Date(2026, 10, 24, 10, 0).getTime();
        await fermer(); await q.clock.setFixedTime(new Date(H0)); await q.evaluate(() => { location.hash = '#reglages'; }); await q.waitForTimeout(600);
        await vis(true); await q.clock.setFixedTime(new Date(H0 + 25 * 60e3)); NOTIFS = [{id: 'n20', at: H0 + 5 * 60e3, title: 'Paiement refusé (essai)', body: 'Abonnement Exemple', url: '/#agenda'}];
        await vis(false); await q.waitForTimeout(2000); const r20 = await etatN();
        ok('0.73.0 — C : notification de 20 minutes au retour : la feuille « Pendant ton absence » la propose, la page ne bouge pas toute seule', /pendant ton absence/i.test(r20.feuille) && /1 notification\b/.test(r20.feuille) && /Paiement refusé \(essai\)/.test(r20.feuille) && r20.hash === '#reglages' && vues.includes('n20'), JSON.stringify(r20));
        await q.evaluate(() => { const x = [...document.querySelectorAll('#sheet .notif-row')].find((y) => /Paiement refusé/.test(y.textContent)); if (x) x.click(); }); await q.waitForTimeout(1200);
        const r20b = await etatN();
        ok('0.73.0 — C : un appui sur la notification de la feuille ouvre ce qu’elle annonce', r20b.hash === '#agenda' && !r20b.feuille, JSON.stringify(r20b));
        await fermer(); await q.evaluate(() => { location.hash = '#reglages'; }); await q.waitForTimeout(800);
        const H1 = H0 + 40 * 60e3; await q.clock.setFixedTime(new Date(H1)); await vis(true); await q.clock.setFixedTime(new Date(H1 + 10 * 60e3));
        NOTIFS = [{id: 'n5', at: H1 + 5 * 60e3, title: 'Rappel (essai)', body: '', url: '/#agenda'}, {id: 'n20', at: H0 + 5 * 60e3, title: 'Paiement refusé (essai)', body: '', url: '/#agenda', vue: H0 + 26 * 60e3}];
        await vis(false); await q.waitForTimeout(2000); const r5 = await etatN();
        ok('0.73.0 — C : une seule notification de 5 minutes au retour : ouverte directement (comme avant), et dite', r5.hash === '#agenda' && !r5.feuille && /Ouvert depuis ta notification/.test(r5.toast), JSON.stringify(r5));
        await ctx.close(); }
    });
    await seg(68, async () => {
      /* page#1 : l'app laissée ouverte la nuit (chargée le 24 à 23h50), deux notifications à 7h30 et 7h40, retour le 25 à 8h00, serveur lent
         (300 ms) : la feuille « Pendant ton absence » s'ouvre et la page ne se recharge pas avant (avant : rechargée à 0,6 s, tout était perdu) ;
         fermée, le retour suivant passe au nouveau jour. page#2 : une fiche ouverte avant l'absence n'est pas remplacée : un bandeau à toucher,
         et les notifications ne sont marquées vues qu'une fois la feuille montrée. Titres inventés. */
      { const ctx = await b.newContext({...devices['iPhone 15 Pro Max']}); await ctx.addInitScript(PAUSE_INIT);
        await ctx.addInitScript(() => { try { localStorage.setItem('jarvis.settings', JSON.stringify({serverToken: 'jeton-essai'})); } catch (e) { /* rien */ } });
        let NOTIFS = []; const vues = [];
        await ctx.route(base + 'api/**', async (r) => { const u = new URL(r.request().url()), j = (st, o) => r.fulfill({status: st, contentType: 'application/json', body: JSON.stringify(o)});
          if (u.pathname === '/api/notifs/vue') { vues.push(...(JSON.parse(r.request().postData() || '{}').ids || [])); return j(200, {ok: true}); }
          if (u.pathname === '/api/notifs') { await new Promise((z) => setTimeout(z, 300)); return j(200, {notifs: NOTIFS}); }
          if (u.pathname === '/api/appareils') return j(200, {appareils: [{id: 'aaaaaaaaaaaa', nom: 'JARVIS OS · iPhone', at: new Date(2026, 10, 20, 9, 0).getTime(), moi: true}]});
          return j(404, {error: 'Adresse inconnue du serveur.'}); });
        const q = await ctx.newPage(); q.on('pageerror', (e) => errs.push('nuit : ' + e.message));
        const vis = (hd) => q.evaluate((x) => { Object.defineProperty(document, 'hidden', {configurable: true, get: () => x}); Object.defineProperty(document, 'visibilityState', {configurable: true, get: () => (x ? 'hidden' : 'visible')}); document.dispatchEvent(new Event('visibilitychange')); }, hd);
        const etatN = () => q.evaluate(() => { const s = document.getElementById('sheet'); return {mark: window.__nuit || 0, hash: location.hash, feuille: s && !s.hidden ? s.innerText.replace(/\s+/g, ' ') : '', toast: [...document.querySelectorAll('.toast')].map((x) => x.innerText.replace(/\s+/g, ' ')).join(' | '), today: document.getElementById('today').textContent}; });
        await q.clock.setFixedTime(new Date(2026, 10, 24, 23, 50)); await q.goto(base + '?serveur#reglages'); await q.waitForTimeout(3500);
        await q.evaluate(() => { window.__nuit = 1; });
        await vis(true); await q.clock.setFixedTime(new Date(2026, 10, 25, 8, 0));
        NOTIFS = [{id: 'nn2', at: new Date(2026, 10, 25, 7, 40).getTime(), title: 'Kairos : prix en baisse (essai)', body: '', url: '/#achats'}, {id: 'nn1', at: new Date(2026, 10, 25, 7, 30).getTime(), title: 'Iris a répondu (essai)', body: '', url: '/#demandes'}];
        await vis(false); await q.waitForTimeout(2500); const n1 = await etatN();
        ok('0.73.0 : app ouverte toute la nuit, deux notifications à 7h30 et 7h40, retour à 8h00 (serveur lent) : la feuille « Pendant ton absence » s’ouvre, sans rechargement de minuit avant',
          n1.mark === 1 && n1.hash === '#reglages' && /pendant ton absence/i.test(n1.feuille) && /2 notifications/.test(n1.feuille) && /Iris a répondu \(essai\)/.test(n1.feuille) && vues.includes('nn1') && vues.includes('nn2'), JSON.stringify([n1, vues]));
        await q.keyboard.press('Escape'); await q.waitForTimeout(500); await vis(true); await vis(false); await q.waitForTimeout(3500); const n2 = await etatN();
        ok('0.73.0 : la feuille fermée, au retour suivant la page passe au nouveau jour (le 25)', n2.mark === 0 && /\b25\b/.test(n2.today), JSON.stringify(n2));
        await q.evaluate(() => { const x = [...document.querySelectorAll('.set-card button')].find((y) => /Délier cet iPhone/.test(y.textContent)); if (x) x.click(); }); await q.waitForTimeout(700);
        const avantF = (await etatN()).feuille, H = new Date(2026, 10, 25, 9, 0).getTime(), v0 = vues.length;
        await q.clock.setFixedTime(new Date(H)); await vis(true); await q.clock.setFixedTime(new Date(H + 40 * 60e3));
        NOTIFS = [{id: 'nb2', at: H + 30 * 60e3, title: 'Rappel (essai 2)', body: '', url: '/#agenda'}, {id: 'nb1', at: H + 20 * 60e3, title: 'Iris a répondu (essai 2)', body: '', url: '/#demandes'}];
        await vis(false); await q.waitForTimeout(1200); await jusqua(q, () => [...document.querySelectorAll('.toast')].some((x) => /Pendant ton absence/.test(x.innerText)), null, 8000); await q.waitForTimeout(300); const p1 = await etatN();   /* 30/11 : on attend le bandeau, pas un délai */
        ok('0.73.0 : une fiche ouverte avant l’absence (« Délier cet iPhone ? ») reste ; un bandeau « Pendant ton absence · 2 notifications » s’affiche à la place de la feuille, rien n’est encore marqué vu',
          /Délier cet iPhone/.test(avantF) && /Délier cet iPhone/.test(p1.feuille) && /Pendant ton absence/.test(p1.toast) && /2 notifications : touche pour les voir/.test(p1.toast) && vues.length === v0, JSON.stringify([avantF.slice(0, 60), p1, vues.slice(v0)]));
        await q.evaluate(() => { const t = [...document.querySelectorAll('.alert-t')].find((x) => /Pendant ton absence/.test(x.textContent)), v = t && [...t.querySelectorAll('button')].find((y) => y.textContent.trim() === 'Voir'); if (v) v.click(); }); await q.waitForTimeout(900);
        const p2 = await etatN();
        ok('0.73.0 : « Voir » sur ce bandeau montre la feuille « Pendant ton absence » ; elles sont marquées vues à ce moment-là', /pendant ton absence/i.test(p2.feuille) && /2 notifications/.test(p2.feuille) && /Rappel \(essai 2\)/.test(p2.feuille) && vues.slice(v0).sort().join() === 'nb1,nb2', JSON.stringify([p2, vues.slice(v0)]));
        await ctx.close(); }
    });
    await seg(69, async () => {
      /* page-5#1 « Oui à la voix seulement » : en discussion écrite, un « oui » tapé n'exécute pas la proposition de Claude : il part à Claude, et le
         bouton de la carte reste la seule validation (en mains libres, le « oui » l'exécute toujours : banc-serveur.mjs, « voix : un ordre à un bot… ») */
      { const q = await page('#accueil');
        const dis = async (t) => { if (await q.evaluate(() => document.getElementById('chat').hidden)) { await q.tap('.talk-slot .jv-btn'); await q.waitForTimeout(900); } await q.fill('#chat-in', t); await q.tap('#chat .chat-row .btn.main'); await q.waitForTimeout(1800); };
        const etat = () => q.evaluate(() => ({n: (window.__samples || []).length, dernier: ((window.__samples || []).slice(-1)[0] || {}).last || '', cartes: [...document.querySelectorAll('#chat .msg.proposal')].map((x) => x.innerText.replace(/\s+/g, ' ')), eux: [...document.querySelectorAll('#chat .msg.them')].map((x) => x.innerText.replace(/\s+/g, ' ')).slice(-2)}));
        await dis('Prépare un ordre pour Iris'); const e1 = await etat(); await dis('oui'); const e2 = await etat(), canal = await q.evaluate(() => (window.__calls || []).filter((c) => c.tool === 'append_values' && /Canal/.test((c.input && c.input.range) || '')).length);
        ok('0.73.0 — C : discussion écrite : « Prépare un ordre pour Iris » puis « oui » tapé : la carte reste ouverte (« Envoyer à Iris »), rien n’est écrit dans le Canal, et le « oui » part à Claude',
          e1.cartes.some((c) => /Iris/.test(c) && /Envoyer à Iris/.test(c)) && e2.cartes.some((c) => /Envoyer à Iris/.test(c)) && !e2.cartes.some((c) => /Envoyé/.test(c)) && e2.n === e1.n + 1 && /\boui\b/i.test(e2.dernier) && !e2.eux.some((x) => /C’est parti/.test(x)) && canal === 0, JSON.stringify([e1.n, e2.n, e2.dernier.slice(-40), e2.cartes.slice(-1), e2.eux, canal]));
        await q.context().close(); }
    });
    await seg(70, async () => {
      /* B3 (reste) : Équipe › Coût ne construit plus tout l'ancien Suivi (missions, relances, santé…) pour n'en garder que le coût */
      { const q = await page('#equipe'); await q.evaluate(() => document.querySelector('.ux-seg [data-f="cout"]').click()); await q.waitForTimeout(900);
        const t = await q.evaluate(() => [...document.querySelectorAll('#view .panel h2, #view section > header h2')].map((x) => x.textContent.trim()));
        ok('0.73.0 — C : Équipe › Coût ne montre que le coût (Coût de la semaine, file d’attente des bots, Claude cette semaine)', t.length > 0 && t.every((x) => /^(Coût de la semaine|File d'attente des bots|Claude cette semaine)/.test(x)), JSON.stringify(t));
        await q.context().close(); }
    });
    await seg(71, async () => {
      p = await page('#reglages');
      ok('réglages en maquette : explication', await p.evaluate(() => /Maquette/.test(document.querySelector('.view-in').textContent)));
    });
    await seg(72, async () => {
      p = await page('#automatisations');
      ok('automatisations : frise', await p.evaluate(() => document.querySelectorAll('.track').length > 0));
      /* 0.92.0 : « Hermes et ses routines » en direct (le résumé du cron d'Hermes ; données inventées de la maquette), ou « indisponible » */
      { const q = await pageWith({grokOff: true}, '#equipe');
        const p = await q.evaluate(() => { const dl = {}; document.querySelectorAll('.hm-hermes .hmh-l div').forEach((d) => { dl[d.querySelector('dt').textContent] = d.querySelector('dd').textContent; });
          const li = (n) => { const x = document.querySelector('#hr-routines li[data-hr="' + n + '"]'); return x ? {ko: x.classList.contains('ko'), t: [...x.querySelectorAll('b, .pill, small')].map((y) => y.textContent).join(' | ')} : null; };
          return {dl, n: document.querySelectorAll('#hr-routines li.hr-li').length, modes: [...document.querySelectorAll('#hr-routines .hr-mode')].map((x) => x.textContent).join(), aside: document.querySelector('#hr-routines .panel-h .aside').textContent,
            veille: li('veille-du-matin'), reveil: li('reveil'), bilan: li('bilan-hebdo'), mig: (document.querySelector('#hr-routines .hr9-mig') || {}).textContent || '', vue: document.getElementById('view').innerText}; });
        /* 0.158.0 : la veille du matin, le réveil et le bilan sont chez OpenBot (`openbot`) : la carte dit son dernier et son prochain passage
           (JARVIS tient leur horaire) ; plus de passerelle ni de garde (ceux d'Hermes, qui n'a plus de routine) */
        ok('0.92 : page en direct (0.158.0 : celle d’OpenBot) : sa carte dit le dernier et le prochain passage ; ni passerelle ni garde du forfait d’Hermes ; rien de Pilotage sans date',
          /^(aujourd’hui|hier) à \d\d:\d\d · [^·]+ · (réussi|en erreur : limite du forfait)$/.test(p.dl['Dernier passage'] || '') && /^(aujourd’hui|demain) à \d\d:\d\d · [^·]+$/.test(p.dl['Prochain'] || '') && !p.dl['Passerelle'] && !p.dl['Garde du forfait'] && Object.keys(p.dl).length === 2 + (p.dl['Sa dernière note'] ? 1 : 0), JSON.stringify(p.dl));
        ok('0.92 : page en direct : les trois routines d’OpenBot (libellé, moment, mode, dernier passage et résultat, prochain passage), l’heure du résumé, et renvoi discret des routines reprises par Nod',
          p.n === 3 && p.modes === 'réel,réel,réel' && /^3 · à jour à \d\d:\d\d$/.test(p.aside) && !!p.veille && !p.veille.ko && /^Veille du matin \| réel \| Du lundi au vendredi à 7 h 40 \| Dernier passage : .+ à 07:40 · réussi \| Prochain passage : .+ à 07:40$/.test(p.veille.t) && /Reprises par Nod : Veille IA, Prix suivis, Sorties du week-end/.test(p.mig), JSON.stringify([p.n, p.modes, p.aside, p.veille, p.mig]));
        ok('0.92 : une routine en erreur dit sa catégorie (« limite du forfait »), jamais un texte d’erreur ; une routine en pause le dit (0.158.0 : plus de mode « en double ») ; plus aucune ligne de l’onglet Routines de Pilotage',
          !!p.reveil && p.reveil.ko && /Dernier passage : .+ à (09|13|18):15 · en erreur : limite du forfait \|/.test(p.reveil.t) && !!p.bilan && /\| réel \|/.test(p.bilan.t) && /Dernier passage : jamais passée \| Prochain passage : en pause$/.test(p.bilan.t) && !/Semaine à venir|Dim 18h10|Lun-ven 7h40/.test(p.vue), JSON.stringify([p.reveil, p.bilan]));
        await q.evaluate(() => { location.hash = '#espaces'; }); await q.waitForTimeout(1200);
        const tu = await q.evaluate(() => [...document.querySelectorAll('.esp-tile[data-go="equipe"] .esp-n, .esp-tile[data-go="equipe"] .esp-v, .esp-tile[data-go="equipe"] .esp-s')].map((x) => x.textContent).join(' | '));
        ok('0.92 : la tuile d’Espaces (0.158.0 : OpenBot) : le nombre de routines en direct et ce qui cloche d’abord', tu === 'OpenBot | 3 routines | en erreur : Réveil', tu);
        await q.evaluate(() => { location.hash = '#automatisations'; }); await q.waitForTimeout(1500);
        const ro = await q.evaluate(() => ({aj: [...document.querySelectorAll('.auto-jump .aj')].map((x) => x.innerText.replace(/\s+/g, ' ')), cartes: [...document.querySelectorAll('#auto-openbot li.hr-li.hr9')].map((x) => x.dataset.hr), pills: [...document.querySelectorAll('#auto-openbot li.hr-li')].map((x) => (x.classList.contains('pause') ? 'pause' : x.querySelector('.hr-mode').textContent) + (x.querySelector('.hr9-quoi') && x.querySelector('.hr9-orb circle.p') ? '' : ' (sans anneau)')).join(), vieux: document.querySelectorAll('#auto-openbot article.auto, #auto-openbot .track').length,
          titre: (document.querySelector('#auto-openbot .panel-h h2') || {}).textContent, aside: (document.querySelector('#auto-openbot .panel-h .aside') || {}).textContent, hermes: !!document.getElementById('auto-hermes'), reveil: [...document.querySelectorAll('#auto-openbot li[data-hr="reveil"] .hr-m, #auto-openbot li[data-hr="reveil"] .hr-d, #auto-openbot li[data-hr="reveil"] .hr-p')].map((x) => x.textContent).join(' | '), vue: document.getElementById('view').innerText}));
        ok('0.92 : Équipe › Routines : les lignes viennent du direct ; 0.158.0 : un panneau « OpenBot » (ses trois routines, les mêmes cartes que sa page : ce que fait la routine, anneau), pas de panneau « Hermes » (il n’a plus de routine), plus de frise ; plus de Pilotage',
          ro.aj.length === 1 && /^OpenBot\s+3 routines · (aujourd’hui|demain) à \d\d:\d\d$/.test(ro.aj[0]) && ro.titre === 'OpenBot' && !ro.hermes && ro.cartes.join() === 'veille-du-matin,bilan-hebdo,reveil' && ro.pills === 'réel,pause,réel' && ro.vieux === 0 && /^3 routines · à jour à \d\d:\d\d$/.test(ro.aside || '')
          && /^Chaque jour à 9 h 15, 13 h 15 et 18 h 15 \| Dernier passage : .+ à (09|13|18):15 · en erreur : limite du forfait \| Prochain passage : .+ à (09|13|18):15$/.test(ro.reveil) && !/Semaine à venir|Dim 18h10|Aucune routine lue dans Pilotage/.test(ro.vue), JSON.stringify({...ro, vue: ro.vue.length}));
        await q.context().close(); }
      { const q = await pageWith({grokOff: true, hermesIndispo: true}, '#equipe');
        const p = await q.evaluate(() => { const dl = {}; document.querySelectorAll('.hm-hermes .hmh-l div').forEach((d) => { dl[d.querySelector('dt').textContent] = d.querySelector('dd').textContent; });
          return {dl, cartes: [...document.querySelectorAll('#hr-routines li.hr-li')].map((x) => x.dataset.hr).join(), hermes: !!document.getElementById('hr-hermes'), msg: (document.querySelector('#view .hr-indispo') || {textContent: ''}).textContent, aside: document.querySelector('#hr-routines .panel-h .aside').textContent, vue: document.getElementById('view').innerText}; });
        ok('0.92 : résumé d’Hermes indisponible (0.158.0) : les routines d’OpenBot restent affichées (elles n’en dépendent pas), aucun panneau ni message pour Hermes, jamais la liste périmée de Pilotage',
          p.cartes === 'veille-du-matin,bilan-hebdo,reveil' && !p.hermes && p.msg === '' && /^3 · à jour à \d\d:\d\d$/.test(p.aside) && !!p.dl['Dernier passage'] && !p.dl['En direct'] && !/Semaine à venir|Prix suivis|Dim 18h10/.test(p.vue), JSON.stringify({...p, vue: p.vue.length}));
        await q.evaluate(() => { location.hash = '#espaces'; }); await q.waitForTimeout(1200);
        const tu = await q.evaluate(() => [...document.querySelectorAll('.esp-tile[data-go="equipe"] .esp-n, .esp-tile[data-go="equipe"] .esp-v, .esp-tile[data-go="equipe"] .esp-s')].map((x) => x.textContent).join(' | '));
        await q.evaluate(() => { location.hash = '#automatisations'; }); await q.waitForTimeout(1500);
        const ro = await q.evaluate(() => ({n: document.querySelectorAll('#auto-hermes article.auto, #auto-hermes li.hr-li').length, ob: document.querySelectorAll('#auto-openbot li.hr-li').length, msg: (document.querySelector('#view .hr-indispo') || {textContent: ''}).textContent, aj: [...document.querySelectorAll('.auto-jump .aj')].map((x) => x.innerText.replace(/\s+/g, ' ')).join(), vue: document.getElementById('view').innerText}));
        ok('0.92 : résumé d’Hermes indisponible (0.158.0) : la tuile d’Espaces et Équipe › Routines montrent toujours OpenBot et ses trois routines, rien pour Hermes, aucune ligne de Pilotage',
          tu === 'OpenBot | 3 routines | en erreur : Réveil' && ro.n === 0 && ro.ob === 3 && ro.msg === '' && /^OpenBot\s+3 routines · (aujourd’hui|demain) à \d\d:\d\d$/.test(ro.aj) && !/Semaine à venir|Prix suivis/.test(ro.vue), JSON.stringify([tu, {...ro, vue: ro.vue.length}]));
        await q.context().close(); }
      /* 0.96.0 : administrer les routines d'Hermes (sa demande du 27/11/2026) : la feuille d'une routine, lancer, mettre en pause, reprendre,
         changer l'horaire, l'historique, l'erreur en détail, tout mettre en pause ; la maquette joue JARVIS et root (données inventées).
         0.158.0 : ce sont celles d'OpenBot (JARVIS tient leur horaire : les mêmes gestes) ; le bilan n'est plus « en double » */
      { const q = await pageWith({grokOff: true}, '#equipe');
        const feuille = () => q.evaluate(() => { const s = document.getElementById('sheet'), g = (c) => { const x = s.querySelector('[data-ra="' + c + '"]'); return x ? x.textContent : null; };
          const faits = {}; s.querySelectorAll('.ra-faits div').forEach((d) => { faits[d.querySelector('dt').textContent] = d.querySelector('dd').textContent; });
          return {ouverte: !s.hidden && !!s.querySelector('#ra'), titre: (s.querySelector('.sheet-title') || {}).textContent, kicker: (s.querySelector('.sheet-kicker') || {}).textContent, etat: g('etat'), codeEtat: (s.querySelector('[data-ra="etat"]') || {dataset: {}}).dataset.etat, faits,
            ordre: g('ordre'), etatOrdre: (s.querySelector('[data-ra="ordre"]') || {dataset: {}}).dataset.etat || null, refus: g('refus'), pourquoi: g('pourquoi'), evenement: g('evenement'), stats: g('stats'), apercu: g('apercu'),
            boutons: [...s.querySelectorAll('.ra button[data-ra]')].map((x) => x.dataset.ra + (x.disabled ? ' (inactif)' : '')), sections: [...s.querySelectorAll('[data-ra-sec]')].map((x) => x.dataset.raSec).join(),
            erreur: s.querySelector('[data-ra-sec="erreur"]') ? s.querySelector('[data-ra-sec="erreur"]').innerText : null, fait: s.querySelector('[data-ra-sec="fait"]').innerText, passages: [...s.querySelectorAll('.ra-hist .ra-p')].map((x) => x.querySelector('.ra-pb').innerText.replace(/\s*\n\s*/g, ' | ')), detailPassage: [...s.querySelectorAll('.ra-pd')].map((x) => x.innerText).join(' / ')}; });
        const ouvrir = async (nom) => { await q.evaluate(() => { const b = document.querySelector('#sheet .sheet-close'); if (b && !document.getElementById('sheet').hidden) b.click(); }); await q.waitForTimeout(400); await q.click('#hr-routines li[data-hr="' + nom + '"]'); await q.waitForTimeout(700); };
        const appui = async (cle) => { await q.click('#sheet .ra [data-ra="' + cle + '"]'); await q.waitForTimeout(250); };
        const li = await q.evaluate(() => [...document.querySelectorAll('#hr-routines li[data-hr]')].map((x) => x.dataset.hr + ':' + (x.getAttribute('role') || '') + ':' + (x.getAttribute('tabindex') || '') + ':' + ((x.querySelector('.ra-pst') || {}).textContent || '')).join(' ; '));
        ok('0.96 : dans la liste, chaque routine s’ouvre d’un appui (bouton accessible au clavier) et porte une pastille quand elle est en pause ou en erreur (« En pause », « En erreur »), rien quand elle est simplement active',
          li === 'veille-du-matin:button:0: ; bilan-hebdo:button:0:En pause ; reveil:button:0:En erreur', li);
        await ouvrir('veille-du-matin'); let f = await feuille();
        ok('0.96 : toucher une routine ouvre SA feuille (la feuille du bas) : son nom, son état en clair, son moment, son mode, dernier et prochain passage',
          f.ouverte && f.titre === 'Veille du matin' && f.kicker === 'Routine d’OpenBot' && f.etat === 'Active' && f.codeEtat === 'active' && f.faits['Quand'] === 'Du lundi au vendredi à 7 h 40' && f.faits['Mode'] === 'en réel' && /à 07:40 · réussi$/.test(f.faits['Dernier']) && /à 07:40$/.test(f.faits['Prochain']), JSON.stringify(f));
        ok('0.96 : la feuille : « Dernier résultat » (0.109.0), les gestes (Lancer maintenant, Mettre en pause), puis « Ce qu’elle a fait » (le dernier compte rendu), « Changer l’horaire », « Historique » ; pas d’« erreur en détail » quand tout va bien',
          f.boutons.slice(0, 2).join() === 'lancer,pause' && f.sections === 'resultat,fait,horaire,historique' && f.erreur === null && /Trois mails à voir signalés, agenda du jour relu/.test(f.fait), JSON.stringify([f.boutons, f.sections, f.fait]));
        ok('0.96 : historique : les passages (date, résultat, durée, comment il a été lancé), le taux de réussite et la durée moyenne', f.passages.length === 6 && /^.+ à 07:4\d \| réussi \| \d+ min( \d\d)? · programmé$/.test(f.passages[0]) && /^6 passages · 100 % réussis · durée moyenne \d+ min( \d\d)?$/.test(f.stats), JSON.stringify([f.passages, f.stats]));
        await q.click('#sheet .ra-hist .ra-p:first-child .ra-pb'); await q.waitForTimeout(250); f = await feuille();
        ok('0.96 : toucher un passage montre ce qu’il a fait (son compte rendu)', /Trois mails à voir signalés/.test(f.detailPassage), f.detailPassage);
        /* lancer : confirmation en un appui, « Demandé à … — en cours… », puis le résultat */
        await appui('lancer'); let c = await feuille();
        const ordreDit = (re, ms) => jusqua(q, (src) => { const x = document.querySelector('#sheet [data-ra="ordre"]'); return !!x && new RegExp(src).test(x.textContent); }, re, ms);
        /* l'état « en cours » ne dure que le temps du passage : sous charge, une lecture par à-coups le manquait ; il est noté au moment où il paraît */
        await q.evaluate(() => { const s = document.getElementById('sheet'); window.__ord = {seq: [], encours: null};
          const note = () => { const x = s.querySelector('[data-ra="ordre"]'), t = x ? x.textContent : ''; if (!t || window.__ord.seq[window.__ord.seq.length - 1] === t) return; window.__ord.seq.push(t);
            if (/en cours…$/.test(t) && !window.__ord.encours) window.__ord.encours = {ordre: t, codeEtat: (s.querySelector('[data-ra="etat"]') || {dataset: {}}).dataset.etat, boutons: [...s.querySelectorAll('.ra button[data-ra]')].map((b) => b.dataset.ra + (b.disabled ? ' (inactif)' : ''))}; };
          new MutationObserver(note).observe(s, {childList: true, subtree: true, characterData: true, attributes: true}); note(); });
        await appui('lancer-oui'); const d1v = await feuille(); await ordreDit('^Lancée à ', 25000); await q.waitForTimeout(300); const d3 = await feuille();
        const suite = await q.evaluate(() => window.__ord), d1 = {...d1v, ordre: suite.seq.find((t) => /en attente du serveur…$/.test(t)) || d1v.ordre}, d2 = suite.encours || {ordre: null, codeEtat: null, boutons: []};
        ok('0.96 : « Lancer maintenant » : un premier appui demande confirmation (« Confirmer : lancer maintenant », « Annuler »), rien n’est parti', c.boutons.includes('lancer-oui') && c.boutons.includes('lancer-non') && c.ordre === null, JSON.stringify(c.boutons));
        ok('0.96 : … confirmé : « Demandé à … — en attente du serveur… » puis « — en cours… » (les gestes sont inactifs pendant ce temps), puis le résultat « Lancée à …, terminée à … : réussie. »',
          /^Demandé à \d\d h \d\d — en attente du serveur…$/.test(d1.ordre) && /^Demandé à \d\d h \d\d — en cours…$/.test(d2.ordre) && d2.codeEtat === 'en cours' && d2.boutons.includes('lancer (inactif)') && /^Lancée à \d\d h \d\d, terminée à \d\d h \d\d : réussie\.$/.test(d3.ordre) && d3.etatOrdre === 'terminé' && d3.codeEtat === 'active', JSON.stringify([d1.ordre, d2.ordre, d2.boutons, d3.ordre]));
        ok('0.96 : … le passage est dans l’historique (« lancé à la main depuis JARVIS »), « Ce qu’elle a fait » est à jour', d3.passages.length === 7 && /réussi \| 3 s · lancé à la main depuis JARVIS$/.test(d3.passages[0]) && /Passage lancé à la main/.test(d3.fait) && /^7 passages/.test(d3.stats), JSON.stringify([d3.passages[0], d3.fait]));
        ok('0.96 : relancer moins de 5 minutes après n’est pas possible : « Lancer maintenant » est inactif et dit pourquoi (« déjà lancée il y a moins de 5 minutes : possible à … »)', d3.boutons.includes('lancer (inactif)') && /^« Lancer maintenant » : déjà lancée il y a moins de 5 minutes : possible à \d\d h \d\d\.$/.test(d3.pourquoi || ''), JSON.stringify([d3.boutons, d3.pourquoi]));
        /* pause (second appui de confirmation), la pastille dans la liste, reprendre */
        await appui('pause'); c = await feuille(); await appui('pause-oui'); await q.waitForTimeout(1900); const p1 = await feuille();
        const pst = await q.evaluate(() => { const x = document.querySelector('#hr-routines li[data-hr="veille-du-matin"]'); return (x.querySelector('.ra-pst') || {}).textContent + ' | ' + x.querySelector('.hr-p').textContent; });
        ok('0.96 : « Mettre en pause » : un second appui confirme (« Confirmer la pause, jusqu’à nouvel ordre ») ; la feuille dit « En pause depuis … , depuis JARVIS — jusqu’à nouvel ordre », plus de prochain passage, « Lancer » inactif avec sa raison, « Reprendre » à la place',
          c.boutons.includes('pause-oui') && /^En pause depuis aujourd’hui à \d\d:\d\d, depuis JARVIS — jusqu’à nouvel ordre$/.test(p1.etat) && p1.faits['Prochain'] === 'aucun : en pause' && /^En pause depuis \d\d h \d\d, jusqu’à nouvel ordre\.$/.test(p1.ordre) && p1.boutons.slice(0, 2).join() === 'lancer (inactif),reprendre' && /en pause : reprends-la d’abord/.test(p1.pourquoi || ''), JSON.stringify(p1));
        ok('0.96 : … et la routine en pause se voit d’un coup d’œil dans la liste (pastille « En pause », prochain passage : en pause)', pst === 'En pause | Prochain passage : en pause', pst);
        await appui('reprendre'); await q.waitForTimeout(1900); const p2 = await feuille();
        ok('0.96 : « Reprendre » : la routine est de nouveau active, avec son prochain passage', p2.etat === 'Active' && /^Reprise à \d\d h \d\d\.$/.test(p2.ordre) && /à 07:40$/.test(p2.faits['Prochain']) && /^lancer( \(inactif\))?,pause$/.test(p2.boutons.slice(0, 2).join()), JSON.stringify([p2.etat, p2.ordre, p2.faits]));
        /* changer l'horaire : des jours et des heures, aperçu en clair, confirmation, retour à l'origine */
        await q.click('#sheet .ra-hor > summary'); await q.waitForTimeout(250); const h0 = await feuille();
        const reglages = () => q.evaluate(() => ({jours: [...document.querySelectorAll('#sheet [data-ra-jours][aria-pressed="true"]')].map((x) => x.dataset.raJours).join(), heures: [...document.querySelectorAll('#sheet [data-ra-heure]')].map((x) => x.dataset.raHeure).join(), sem: [...document.querySelectorAll('#sheet [data-ra-jour][aria-pressed="true"]')].map((x) => x.dataset.raJour).join(), minutes: [...document.querySelector('#sheet .ra-h select:nth-of-type(2)').options].map((x) => x.value).join()}));
        const g0 = await reglages();
        ok('0.96 : « Changer l’horaire » : prérempli avec l’horaire en vigueur (du lundi au vendredi, 07:40), minutes par pas de 5, aperçu en clair ; le bouton est inactif tant que rien ne change',
          g0.jours === 'ouvres' && g0.heures === '07:40' && g0.minutes === '00,05,10,15,20,25,30,35,40,45,50,55' && h0.apercu === 'Aperçu : du lundi au vendredi à 7 h 40.' && h0.boutons.includes('horaire (inactif)') && !h0.boutons.includes('origine'), JSON.stringify([g0, h0.apercu, h0.boutons]));
        await q.click('#sheet [data-ra-jours="tous"]'); await q.waitForTimeout(150); await q.click('#sheet [data-ra="heure-plus"]'); await q.waitForTimeout(150);
        await q.selectOption('#sheet .ra-h:nth-child(2) select:nth-of-type(1)', '13'); await q.waitForTimeout(150); await q.selectOption('#sheet .ra-h:nth-child(2) select:nth-of-type(2)', '15'); await q.waitForTimeout(200); const h1 = await feuille();
        ok('0.96 : … des heures qui ne tiennent pas dans un seul horaire (7 h 40 et 13 h 15) : dit clairement, rien à demander', /^Ces heures ne tiennent pas dans un seul horaire : garde la même minute/.test(h1.apercu) && !h1.boutons.some((x) => /^horaire/.test(x)), JSON.stringify([h1.apercu, h1.boutons]));
        await q.selectOption('#sheet .ra-h:nth-child(2) select:nth-of-type(1)', '07'); await q.waitForTimeout(150); await q.selectOption('#sheet .ra-h:nth-child(2) select:nth-of-type(2)', '55'); await q.waitForTimeout(200); const h2 = await feuille();
        await appui('horaire'); const h3 = await feuille(); await appui('horaire-oui'); await q.waitForTimeout(1900); const h4 = await feuille();
        ok('0.96 : … deux heures rapprochées acceptées (7 h 40 et 7 h 55, tous les jours) : aperçu « chaque jour à 7 h 40 et 7 h 55 », confirmation en un appui',
          h2.apercu === 'Aperçu : chaque jour à 7 h 40 et 7 h 55.' && h2.boutons.includes('horaire') && h3.boutons.includes('horaire-oui'), JSON.stringify([h2.apercu, h2.boutons, h3.boutons]));
        ok('0.96 : … « Horaire changé — pris en compte à … », le moment dit « horaire modifié ; à l’origine : … », le prochain passage est recalculé, « Revenir à l’horaire d’origine » apparaît',
          /^Horaire changé — pris en compte à \d\d h \d\d : chaque jour à 7 h 40 et 7 h 55\.$/.test(h4.ordre) && h4.faits['Quand'] === 'Chaque jour à 7 h 40 et 7 h 55 (horaire modifié ; à l’origine : du lundi au vendredi à 7 h 40)' && /à 07:(40|55)$/.test(h4.faits['Prochain']), JSON.stringify([h4.ordre, h4.faits]));
        await q.evaluate(() => { const d = document.querySelector('#sheet .ra-hor'); if (!d.open) d.querySelector('summary').click(); }); await q.waitForTimeout(250); const h5 = await feuille();
        await appui('origine'); await appui('origine-oui'); await q.waitForTimeout(1900); const h6 = await feuille();
        ok('0.96 : … « Revenir à l’horaire d’origine » (confirmé) : l’horaire d’origine est remis', h5.boutons.includes('origine') && /^Horaire d’origine remis — pris en compte à \d\d h \d\d\.$/.test(h6.ordre) && h6.faits['Quand'] === 'Du lundi au vendredi à 7 h 40', JSON.stringify([h5.boutons, h6.ordre, h6.faits]));
        /* une routine en erreur + lancée aussi sur un événement : le réveil */
        await ouvrir('reveil'); const e1 = await feuille();
        ok('0.96 : une routine en erreur : « L’erreur en détail » avec la cause en clair, ce qu’il peut faire (« reprise vers 17 h 40, elle repartira seule ») et le texte de l’erreur',
          e1.titre === 'Réveil' && /^En erreur au dernier passage : limite du forfait$/.test(e1.etat) && e1.sections === 'resultat,erreur,fait,horaire,historique' && /^L’ERREUR EN DÉTAIL\n+Limite du forfait · .+ à (09|13|18):1\d\n+La limite du forfait Claude a coupé ce passage : reprise vers 17 h 40, elle repartira seule\.\n+RuntimeError: You've hit your 5-hour limit/i.test(e1.erreur || '')
          && /en erreur : limite du forfait/.test(e1.passages[0]) && /83 % réussis/.test(e1.stats), JSON.stringify([e1.etat, e1.sections, e1.erreur, e1.passages[0], e1.stats]));
        await q.click('#sheet .ra-hist .ra-p:first-child .ra-pb'); await q.waitForTimeout(250); const e2 = await feuille();
        ok('0.96 : … toucher le passage en erreur dans l’historique montre aussi son erreur', /RuntimeError: You've hit your 5-hour limit/.test(e2.detailPassage), e2.detailPassage);
        await q.click('#sheet .ra-hor > summary'); await q.waitForTimeout(250);
        const v2 = await q.evaluate(() => [...document.querySelectorAll('#sheet .ra-hor .ra-note')].map((x) => x.textContent).join(' '));
        ok('0.96 : le réveil : la feuille dit qu’il se lance aussi sur un événement, et « Changer l’horaire » que l’horaire ne change que ses passages programmés ; un passage « réveil par JARVIS » est dans son historique',
          /^Se lance aussi sur un événement : un courrier qui arrive, une ligne du Canal\.$/.test(e1.evenement || '') && /l’horaire ne change que ses passages programmés/.test(v2) && e1.passages.some((x) => /réveil par JARVIS \(courrier, Canal\)$/.test(x)), JSON.stringify([e1.evenement, v2, e1.passages]));
        await ouvrir('bilan-hebdo'); const g1 = await feuille();
        ok('0.96 : une routine en pause, jamais passée : « En pause depuis hier …, depuis JARVIS », « Reprendre », « aucun compte rendu reçu » (0.158.0 : en réel, plus « en double »)', /^En pause depuis hier à \d\d:\d\d, depuis JARVIS — jusqu’à nouvel ordre$/.test(g1.etat) && g1.boutons.slice(0, 2).join() === 'lancer (inactif),reprendre' && /Aucun compte rendu reçu pour le moment/.test(g1.fait) && g1.faits['Mode'] === 'en réel', JSON.stringify([g1.etat, g1.boutons, g1.fait, g1.faits]));
        /* la carte d'Hermes : tout mettre en pause, tout reprendre */
        await q.evaluate(() => { document.querySelector('#sheet .sheet-close').click(); }); await q.waitForTimeout(500);
        const t0 = await q.evaluate(() => [...document.querySelectorAll('.hm-hermes .ra-tout button')].map((x) => x.textContent).join());
        await q.click('.hm-hermes [data-ra="tout-pause"]'); await q.waitForTimeout(200); const t1 = await q.evaluate(() => [...document.querySelectorAll('.hm-hermes .ra-tout button')].map((x) => x.textContent).join());
        await q.click('.hm-hermes [data-ra="tout-pause-oui"]'); await q.waitForTimeout(6500);
        const t2 = await q.evaluate(() => ({msg: (document.querySelector('.hm-hermes [data-ra="tout-msg"]') || {}).textContent, pst: [...document.querySelectorAll('#hr-routines li[data-hr]')].map((x) => (x.querySelector('.ra-pst') || {}).textContent || '-').join(), boutons: [...document.querySelectorAll('.hm-hermes .ra-tout button')].map((x) => x.textContent).join()}));
        ok('0.96 : la carte (0.158.0 : celle d’OpenBot) : « Tout mettre en pause » et « Tout reprendre » ; un appui demande confirmation avec le nombre de routines (« Confirmer : 2 routines »)', t0 === 'Tout mettre en pause,Tout reprendre' && /^Confirmer : 2 routines,Annuler/.test(t1), JSON.stringify([t0, t1]));
        ok('0.96 : … confirmé : « Pause demandée pour 2 routines. », les trois routines portent la pastille « En pause », il ne reste que « Tout reprendre »', t2.msg === 'Pause demandée pour 2 routines.' && t2.pst === 'En pause,En pause,En pause' && t2.boutons === 'Tout reprendre', JSON.stringify(t2));
        /* Équipe › Routines : les cartes d'Hermes s'ouvrent aussi ; une notification « #voir-routine-<nom> » ouvre la feuille */
        await q.evaluate(() => { location.hash = '#automatisations'; }); await q.waitForTimeout(1500);
        await q.click('#auto-openbot li[data-hr="bilan-hebdo"]');   /* 0.158.0 : le panneau d'OpenBot */ await q.waitForTimeout(700); const a1 = await feuille();
        ok('0.96 : Équipe › Routines : toucher une carte d’OpenBot (0.158.0) ouvre la même feuille', a1.ouverte && a1.titre === 'Bilan de la semaine' && a1.codeEtat === 'en pause', JSON.stringify([a1.titre, a1.codeEtat]));
        await q.evaluate(() => { document.querySelector('#sheet .sheet-close').click(); }); await q.waitForTimeout(400);
        await q.evaluate(() => { location.hash = '#voir-routine-reveil'; }); await q.waitForTimeout(2200); const n1 = await feuille();
        ok('0.96 : la notification de fin d’un passage lancé à la main (#voir-routine-<nom>) ouvre « OpenBot et ses routines » et la feuille de la routine', n1.ouverte && n1.titre === 'Réveil', JSON.stringify([n1.ouverte, n1.titre]));
        await q.screenshot({path: path.join(SH, '096-feuille-routine.png')});
        await q.context().close(); }
      /* ================= 0.93.0 : trois retours de l'app ================= */
      /* 1. Argent : « Déjà dépensé ce mois » et l'historique mois par mois (données d'exemple, même forme que le serveur) */
      /* 01/12/2026 : ces contrôles lisent des dépenses déjà passées (total > 0, « jusqu'à hier », le détail). Les données d'essai suivent le
         jour, comme le serveur : le 1er du mois il n'y a encore rien (0,00 €, pas de détail) et ils tombaient (exception comprise). La page
         s'ouvre donc le 15 du mois en cours à midi ; le 1er du mois a son contrôle à lui, juste après. */
      { const le = (j, hh) => { const d = new Date(); return +new Date(d.getFullYear(), d.getMonth(), j, hh, 0); };
        { const q = await page('#argent', {horloge: le(1, 1)}); await q.waitForTimeout(800); await q.click('#view .rad-prive');
          const un = await q.evaluate(() => { const b = document.querySelector('.rad-hero .rad-deja-mois'), D = window.__RADAR.mois.depense; if (b) b.click(); return {jour: new Date().getDate(), hero: b ? b.textContent : '', total: D.total, n: D.lignes.length, jusqua: D.jusqua}; });
          await jusqua(q, () => !!document.querySelector('#view .rad-mois .rad-depense')); await calme(q);
          const c1 = await q.evaluate(() => { const c = document.querySelector('#view .rad-mois .rad-depense'); return c ? {t: c.innerText, big: c.querySelector('.rad-big').textContent, det: !!c.querySelector('details'), lignes: c.querySelectorAll('.rad-dep-r').length} : null; });
          ok('0.93 : Argent, le 1er du mois à 1 h : « Déjà dépensé en <mois> : 0,00 € », « Rien de passé ni de noté pour l’instant », aucune dépense fixe encore passée, pas de détail vide, rien d’absent affiché',
            un.jour === 1 && un.total === 0 && un.n === 0 && un.jusqua === '' && /^Déjà dépensé en \S+ : 0,00\s€/.test(un.hero) && !!c1 && /^0,00\s€$/.test(c1.big) && /Rien de passé ni de noté pour l’instant\./.test(c1.t) && /Aucune dépense fixe n’est encore passée ce mois-ci\./.test(c1.t) && !c1.det && c1.lignes === 0 && !/null|undefined|NaN/.test(c1.t), JSON.stringify([un, c1 && {...c1, t: c1.t.slice(0, 200)}]));
          await q.context().close(); }
        const q = await page('#argent', {horloge: le(15, 12)}); await q.waitForTimeout(800); await q.click('#view .rad-prive');
        const hero = await q.evaluate(() => { const b = document.querySelector('.rad-hero .rad-deja-mois'), D = window.__RADAR.mois.depense; return {t: b ? b.textContent : '', sous: !!(b && b.previousElementSibling && b.previousElementSibling.classList.contains('rad-prog-l')), nw: b ? b.querySelectorAll('.nw').length : 0, total: D.total, somme: Math.round((D.fixes + D.plans + D.courantes) * 100) / 100}; });
        const eurM = (n) => Number(n).toLocaleString('fr-FR', {minimumFractionDigits: 2, maximumFractionDigits: 2}).replace(/[   ]/g, ' ') + ' €', plat = (t) => String(t).replace(/[  ]/g, ' ');
        ok('0.93 : Argent : la grande carte dit « Déjà dépensé en <mois> : <total> » sous « Déjà prélevé », montant insécable, égal aux dépenses fixes passées + dépenses courantes notées',
          /^Déjà dépensé en \S+ : /.test(hero.t) && plat(hero.t).includes(eurM(hero.total)) && hero.sous && hero.nw === 1 && hero.total === hero.somme && hero.total > 0, JSON.stringify(hero));
        await q.evaluate(() => document.querySelector('.rad-hero .rad-deja-mois').click()); await q.waitForTimeout(900);
        const dep = await q.evaluate(() => { const c = document.querySelector('#view .rad-mois .rad-depense'), D = window.__RADAR.mois.depense; if (!c) return null; c.querySelector('details').open = true;
          return {t: c.innerText, big: c.querySelector('.rad-big').textContent, lignes: c.querySelectorAll('.rad-dep-r').length, n: D.lignes.length, nF: D.nFixes, nN: D.nNotes, mois: [...document.querySelectorAll('#view .ux-seg button, #view .rad-seg button')].some((b) => /Le mois/.test(b.textContent) && b.getAttribute('aria-pressed') === 'true'),
            apresVivre: !!(c.previousElementSibling && /rad-vivre|rad-mois-dont|lead/.test(c.previousElementSibling.className))}; });
        ok('0.93 : Argent › Le mois : la carte « Déjà dépensé » avec le détail (dépenses fixes déjà passées, dépenses courantes notées, comptées jusqu’à hier), une ligne par dépense, rien d’absent affiché',
          !!dep && dep.mois && plat(dep.big) === eurM(hero.total) && new RegExp('de dépenses fixes déjà passées \\(' + dep.nF + '\\)').test(dep.t) && new RegExp('de dépenses courantes notées \\(' + dep.nN + '\\)').test(dep.t) && /jusqu’à hier \(\d\d\/\d\d\)/.test(dep.t)
          && dep.lignes === dep.n && dep.n > 0 && /Le détail \(\d+\)/.test(dep.t) && !/null|undefined|NaN/.test(dep.t) && dep.apresVivre, JSON.stringify(dep && {...dep, t: dep.t.slice(0, 300)}));
        const hist = await q.evaluate(() => { const p = document.querySelector('#view .rad-hist'); if (!p) return null; const rows = [...p.querySelectorAll('.rad-hm')];
          return {titre: p.querySelector('h2').textContent, aside: p.querySelector('.aside').textContent, n: rows.length, mois: rows.map((r) => r.dataset.mois), cours: rows[0].classList.contains('is-cours') && /en cours/.test(rows[0].textContent), six: /Six derniers mois/.test(document.querySelector('#view').textContent), plus: (p.querySelector('.rad-hist-plus') || {}).textContent,
            gardes: window.__RADAR.mois.historique.filter((g) => !g.estime).length, insecables: rows.every((r) => !!r.querySelector('summary .rad-evo-v .nw'))}; });
        const cur = (() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); })();
        ok('0.93 : Argent : l’historique remplace « Six derniers mois » : le mois en cours en tête (en direct), puis les mois clos du plus récent au plus ancien (12 affichés, « Tous les mois » pour le reste), 24 mois gardés',
          !!hist && hist.titre === 'Historique' && hist.aside === '24 mois gardés' && hist.gardes >= 24 && hist.n === 13 && hist.mois[0] === cur && hist.cours && hist.mois.every((m, i, l) => !i || l[i - 1] > m) && !hist.six && hist.plus === 'Tous les mois (26)' && hist.insecables, JSON.stringify(hist));
        await q.evaluate(() => document.querySelector('#view .rad-hist-plus').click()); await q.waitForTimeout(600);
        const tous = await q.evaluate(() => { const rows = [...document.querySelectorAll('#view .rad-hist .rad-hm')]; return {n: rows.length, estimes: rows.filter((r) => r.classList.contains('is-estime') && /≈/.test(r.querySelector('summary').textContent)).length, recon: rows.filter((r) => /reconstitué/.test(r.querySelector('summary').textContent)).length, note: document.querySelector('#view .rad-hist .rad-evo-note').textContent, plus: document.querySelector('#view .rad-hist-plus').textContent}; });
        ok('0.93 : Argent : « Tous les mois » montre les 26 mois (24 gardés dont un « reconstitué », 2 plus anciens « ≈ » estimés) et le dit', tous.n === 27 && tous.estimes === 2 && tous.recon === 1 && /24 mois au moins/.test(tous.note) && /« ≈ »/.test(tous.note) && tous.plus === 'Seulement les 12 derniers mois', JSON.stringify(tous));
        await q.evaluate(() => document.querySelectorAll('#view .rad-hist .rad-hm')[2].querySelector('summary').click()); await q.waitForTimeout(500);
        const det = await q.evaluate(() => { const r = document.querySelectorAll('#view .rad-hist .rad-hm')[2], g = window.__RADAR.mois.historique[1]; return {open: r.open, mois: r.dataset.mois === g.mois, t: r.querySelector('.rad-hm-b').innerText, postes: r.querySelectorAll('.rad-hm-p li').length, n: g.postes.length}; });
        await q.evaluate(() => document.querySelector('#view .rad-hist-plus').click()); await q.waitForTimeout(600);
        const reste = await q.evaluate(() => { const r = document.querySelectorAll('#view .rad-hist .rad-hm')[2]; return !!r && r.open && document.querySelectorAll('#view .rad-hist .rad-hm').length === 13; });
        ok('0.93 : Argent : un mois s’ouvre sur son détail (dépenses fixes payées, dépenses courantes notées sur le budget prévu, reste à vivre, postes, « Bilan gardé le … ») et reste ouvert quand la liste se redessine',
          det.open && det.mois && /Dépenses fixes payées/.test(det.t) && /Dépenses courantes notées/.test(det.t) && /sur 520,00\s€ prévus/.test(plat(det.t)) && /Reste à vivre/.test(det.t) && /paie de 3 000,00 €/.test(plat(det.t)) && /Bilan gardé le \d\d\/\d\d\/\d{4} : il ne change plus\./.test(det.t) && det.postes === det.n && det.n >= 5 && reste, JSON.stringify({...det, t: det.t.slice(0, 260), reste}));
        await q.context().close(); }
    });
    await seg(73, async () => {
      /* 0.83.0 : les jours du mois (« Hermes remplace Chronos », étape 2) : la carte de « Pour moi », ouverte par sa notification ; Confirmer seulement
         quand tout est connu ; « Corriger » en une phrase ; sans bilan (maquette de base), rien de nouveau dans Pour moi */
      { const JOURS_INIT = () => {
          const SEMJ = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'], code = {2: 'S', 3: 'S', 4: 'T', 5: 'T', 6: 'T', 9: 'T', 10: 'S', 11: 'F', 12: 'C', 13: 'C', 16: 'S', 17: 'T', 18: 'T', 19: 'S', 20: 'T', 23: 'C', 24: 'S', 25: 'T', 30: 'T'};   /* un mois inventé */
          const jours = []; for (let d = 1; d <= 30; d++) { const dt = new Date(Date.UTC(2026, 10, d)), dow = dt.getUTCDay(), ouvre = dow >= 1 && dow <= 5, c = ouvre ? (code[d] || '?') : 'W';
            jours.push({date: '2026-11-' + String(d).padStart(2, '0'), jour: SEMJ[dow] + ' ' + (d === 1 ? '1er' : d), ouvre, ferie: d === 11 ? 'Armistice Day' : null, cal: {M: c, A: c}, M: c, A: c, corrige: false}); }
          window.__JOURS = {mois: '2026-11', libelle: 'novembre 2026', aujourdhui: '2026-11-25', etat: 'a_valider', demande: true, texte: 'Novembre 2026 : 17 jours travaillés (9 en télétravail, 6 sur site, 2 lieu à venir), 3 de congé (jeudi 12, vendredi 13, lundi 23), 1 férié.', erreur: '', corrections: 0, valide: null,
            bilan: {mois: '2026-11', jours, totaux: {teletravail: 9, surSite: 6, conges: 3, feries: 1, ouvres: 21, aConfirmer: 2, aResoudre: 0, aVenir: 2, travailles: 17}, conges: [{date: '2026-11-12', fraction: null}, {date: '2026-11-13', fraction: null}, {date: '2026-11-23', fraction: null}],
              aConfirmer: ['2026-11-26', '2026-11-27'], nonNotes: [], aResoudre: [], remarques: [], validable: true, complet: false, empreinte: 'x'}}; };
        const ctx = await b.newContext({...devices['iPhone 15 Pro Max']}); await ctx.addInitScript(PAUSE_INIT); await ctx.addInitScript(JOURS_INIT);
        const q = await ctx.newPage(); q.on('pageerror', (e) => errs.push('jours : ' + e.message)); await q.goto(base + '#voir-jours-2026-11'); await q.waitForTimeout(3500);
        const lu = () => q.evaluate(() => { const c = document.getElementById('pm-jours'), cf = c && c.querySelector('.jrs-confirmer');
          return {tab: (document.querySelector('.tab[aria-current="page"], .tab.is-on') || {}).dataset ? (document.querySelector('.tab[aria-current="page"], .tab.is-on') || {}).dataset.tab : '', vu: !!c && c.offsetParent !== null, vise: !!c && c.hasAttribute('data-vise'),
            titre: c ? c.querySelector('h2').textContent : '', jours: c ? c.querySelectorAll('.jrs-j').length : 0, q: c ? c.querySelectorAll('.jrs-v').length : 0, conf: cf ? {dis: cf.disabled, t: cf.textContent} : null,
            txt: c ? c.textContent : '', dec: ([...document.querySelectorAll('.ux-seg button')].find((x) => x.dataset.f === 'decider') || {}).textContent || '', large: document.documentElement.scrollWidth <= window.innerWidth + 1}; });
        const a = await lu();
        ok('jours : la notification ouvre « Pour moi » sur la carte, mise en évidence ; 21 jours ouvrés, congés nommés, 2 au lieu à venir ; « Confirmer mes congés » ouvert (le lieu n’est pas nécessaire au CRA) ; compté dans « Décider »', a.vu && a.vise && a.titre === 'Tes jours de novembre 2026' && a.jours === 21 && a.q === 2 && a.conf && !a.conf.dis && a.conf.t === 'Confirmer mes congés' && /jeudi 12, vendredi 13, lundi 23/.test(a.txt) && /Lieu à venir : jeudi 26, vendredi 27/.test(a.txt) && /Décider\s*[1-9]/.test(a.dec) && a.large, JSON.stringify({...a, txt: a.txt.slice(0, 200)}));
        await q.screenshot({path: path.join(SH, 'jours-1.png')});
        await q.click('#pm-jours .jrs-corriger'); await q.waitForTimeout(400);
        await q.fill('#pm-jours .jrs-txt', 'jeudi 26 et vendredi 27 : télétravail'); await q.click('#pm-jours .jrs-envoyer'); await q.waitForTimeout(800);
        const c = await lu();
        ok('jours : « Corriger » ouvre un champ ; la phrase envoyée, le bilan corrigé est remontré (« Compris : … »), plus de lieu à venir', /Compris : jeudi 26, vendredi 27 : télétravail/.test(c.txt) && c.q === 0 && c.conf && !c.conf.dis && /Effacer mes corrections/.test(c.txt) && !/Lieu à venir/.test(c.txt), JSON.stringify({...c, txt: c.txt.slice(0, 200)}));
        await q.click('#pm-jours .jrs-confirmer'); await q.waitForTimeout(800);
        const d = await lu();
        ok('jours : « Confirmer » : congés validés, dit, plus de bouton Confirmer', /sont validés pour le CRA/.test(d.txt) && !d.conf && /congés validés/.test(d.txt), d.txt.slice(0, 200));
        await q.screenshot({path: path.join(SH, 'jours-2.png')});
        /* 0.84.0 : le CRA de la semaine, ouvert par sa notification ; « Confirmer et soumettre » ; un jour bloqué ferme le bouton */
        const CRA_INIT = (bloque) => { const j = (d, n, q, lieu, bl) => ({date: '2026-11-' + d, jour: n, M: lieu === 'C' ? 'C' : 'T', A: lieu === 'C' ? 'C' : 'T', q, lieu, bloque: bl || ''});
          const s = {lundi: '2026-11-23', libelle: 'du lundi 23 au vendredi 27 novembre', etat: 'a_valider', demande: true, confirmable: true, empreinte: 'e', erreur: '', valide: null, retour: null,
            jours: [j(23, 'lundi 23', 0, 'C'), j(24, 'mardi 24', 1, 'S'), j(25, 'mercredi 25', 1, 'T'), bloque ? j(26, 'jeudi 26', null, '', 'demi-journée de congé : à saisir à la main') : j(26, 'jeudi 26', 1, '?'), j(27, 'vendredi 27', 1, 'T')]};
          s.bloque = !!bloque; window.__JOURS = {mois: '2026-11', libelle: 'novembre 2026', etat: 'valide', demande: false, semaine: s, bilan: null}; };
        for (const bl of [false, true]) {
          const cx = await b.newContext({...devices['iPhone 15 Pro Max']}); await cx.addInitScript(PAUSE_INIT); await cx.addInitScript(CRA_INIT, bl);
          const w = await cx.newPage(); w.on('pageerror', (e) => errs.push('cra : ' + e.message)); await w.goto(base + '#voir-cra-2026-11-23'); await w.waitForTimeout(3500);
          const v = await w.evaluate(() => { const c = document.getElementById('pm-cra'), cf = c && c.querySelector('.cra-confirmer');
            return {vu: !!c && c.offsetParent !== null, vise: !!c && c.hasAttribute('data-vise'), jours: c ? c.querySelectorAll('.cra-j').length : 0, uns: c ? c.querySelectorAll('.cra-j.is-1').length : 0, conf: cf ? {dis: cf.disabled, t: cf.textContent} : null, txt: c ? c.textContent : '', large: document.documentElement.scrollWidth <= window.innerWidth + 1}; });
          if (!bl) {
            ok('cra : la notification ouvre « Pour moi » sur la semaine, mise en évidence ; 5 jours, 4 à « 1 » ; « Confirmer et soumettre » ouvert', v.vu && v.vise && v.jours === 5 && v.uns === 4 && v.conf && !v.conf.dis && v.conf.t === 'Confirmer et soumettre' && /rien/.test(v.txt) && v.large, JSON.stringify({...v, txt: v.txt.slice(0, 160)}));
            await w.screenshot({path: path.join(SH, 'cra-1.png')});
            await w.click('#pm-cra .cra-confirmer'); await w.waitForTimeout(800);
            const v2 = await w.evaluate(() => document.getElementById('pm-cra').textContent);
            ok('cra : « Confirmer et soumettre » : confirmé, Hermes s’en occupe, plus de bouton', /Confirmé : Hermes saisit et soumet/.test(v2) && !/Confirmer et soumettre/.test(v2), v2.slice(0, 200));
          } else ok('cra : un jour bloqué (demi-journée de congé) ferme le bouton et le dit', v.conf && v.conf.dis && /demi-journée de congé/.test(v.txt), JSON.stringify(v.conf));
          await cx.close();
        }
        const e0 = errs.length, r = await page('#demandes');
        ok('jours : sans bilan (maquette de base), rien de nouveau dans « Pour moi »', await r.evaluate(() => !document.getElementById('pm-jours')) && errs.length === e0, errs.slice(e0).join(' | ')); }
    });
    await seg(74, async () => {
      /* 0.86.0 : refonte UX du 26/11 (« encombré, pas super simple ni intuitif ») et la fin de Grok Bot (interrupteur « Grok Bot arrêté le » de Faits) */
      { const q = await page('#demandes');
        const u = await q.evaluate(() => ({rep: (document.getElementById('pm-rep') || {}).hidden, gratuit: [...document.querySelectorAll('#view .cost')].filter((x) => /gratuit/.test(x.textContent)).length,
          fc: (() => { const b = document.getElementById('fc-start'); return b ? Math.round(b.getBoundingClientRect().height) : 0; })(), aide: /un appui ouvre le détail/.test(document.getElementById('view').textContent)}));
        ok('0.86 : Pour moi « Tout » : ce qui attend ta réponse (les réponses des bots sous « Infos »), plus de badge « gratuit », « Traiter une par une » sur une ligne, plus de phrase d’aide', u.rep === true && u.gratuit === 0 && u.fc > 0 && u.fc < 56 && !u.aide, JSON.stringify(u));
        await q.evaluate(() => document.querySelector('.ux-seg [data-f="infos"]').click()); await q.waitForTimeout(500);
        ok('0.86 : Pour moi « Infos » : les réponses des bots', await q.evaluate(() => { const r = document.getElementById('pm-rep'); return !!r && !r.hidden && !!r.offsetParent; }));
        await q.evaluate(() => document.querySelector('.ux-seg [data-f="faire"]').click()); await q.waitForTimeout(500);
        const t = await q.evaluate(() => { const d = document.querySelector('#pm-taches details.nt-fold'); return d ? {open: d.open, sum: d.querySelector('summary').textContent} : null; });
        ok('0.86 : Mes tâches : « Nouvelle tâche » replié derrière un bouton', !!t && t.open === false && /Nouvelle tâche/.test(t.sum), JSON.stringify(t));
        await q.context().close(); }
    });
    await seg(75, async () => {
      { const q = await page('#espaces');
        const e = await q.evaluate(() => ({lead: !!document.querySelector('#view .esp-lead'), eqRow: !!document.querySelector('.esp-row[data-go="equipe"]'), eqTile: !!document.querySelector('.esp-tile[data-go="equipe"]'), reg: !!document.querySelector('.esp-row[data-go="reglages"]')}));
        ok('0.86 : Espaces : une seule porte vers Équipe (la tuile), Réglages gardé, plus de phrase d’introduction', !e.lead && !e.eqRow && e.eqTile && e.reg, JSON.stringify(e));
        await q.evaluate(() => { location.hash = '#equipe'; }); await q.waitForTimeout(1200);
        ok('0.86 : Grok actif : Équipe inchangée (les bots, le filtre Coût)', await q.evaluate(() => /Les bots/.test(document.querySelector('.view-title').textContent) && !!document.querySelector('.ux-seg [data-f="cout"]')));
        await q.context().close(); }
    });
    await seg(76, async () => {
      { const q = await pageWith({grokOff: true}, '#equipe');
        const g = await q.evaluate(() => ({titre: document.querySelector('.view-title').textContent, seg: [...document.querySelectorAll('#view .ux-seg button')].map((x) => x.firstChild.textContent), routines: [...document.querySelectorAll('.hmh-r li b')].map((x) => x.textContent), pause: /Grok en pause/.test(document.getElementById('status') ? document.getElementById('status').textContent : '')}));
        ok('0.86 : Grok arrêté : Équipe devient « OpenBot et ses routines » (0.158.0 ; sa carte, ses routines ; depuis 0.92.0 en direct, plus celles de Pilotage), plus de coût de Grok, plus de « Grok en pause »', g.titre === 'OpenBot et ses routines' && g.seg.join() === 'OpenBot,Demandes,Routines' && g.routines.join() === 'Veille du matin,Bilan de la semaine,Réveil' && !g.pause, JSON.stringify(g));
        await q.evaluate(() => { location.hash = '#espaces'; }); await q.waitForTimeout(1200);
        ok('0.86 : Grok arrêté : la tuile d’Espaces dit OpenBot et ses routines (0.158.0)', await q.evaluate(() => { const t = document.querySelector('.esp-tile[data-go="equipe"]'); return !!t && /OpenBot/.test(t.textContent) && /3 routines/.test(t.textContent); }));
        await q.evaluate(() => { location.hash = '#demandes'; }); await q.waitForTimeout(1500);
        const d = await q.evaluate(() => ({oui: /dans son chat|Tes oui à donner dans Grok/i.test(document.getElementById('view').textContent), couts: [...document.querySelectorAll('#view .cost')].map((x) => x.textContent).filter((x) => /passage|chat Grok|reprise/.test(x))}));
        ok('0.86 : Grok arrêté : Pour moi sans « oui à donner dans Grok » ni badge de passage, de chat ou de reprise', !d.oui && !d.couts.length, JSON.stringify(d));
        await q.evaluate(() => { document.querySelectorAll('#toasts .toast').forEach((t) => t.remove()); const c = [...document.querySelectorAll('article')].find((x) => /Dates du voyage/.test(x.textContent) && /Plus…|Ouvrir ›/.test(x.textContent)); [...c.querySelectorAll('button')].find((x) => /^(Plus…|Ouvrir ›)$/.test(x.textContent.trim())).click(); }); await q.waitForTimeout(900);
        await q.evaluate(() => [...document.querySelectorAll('#sheet .sheet-actions .btn')].find((x) => /^Répondre/.test(x.textContent)).click()); await q.waitForTimeout(500);
        const avant = await q.evaluate(() => ({canal: window.__G.Canal.length, sends: (window.__calls || []).filter((c) => c.tool === 'send_message').length}));
        await q.evaluate(() => { const t = document.querySelector('#sheet .sheet-pick textarea'); t.value = 'Plutôt début avril.'; t.closest('form').requestSubmit(); }); await q.waitForTimeout(900);
        const eff = await q.evaluate(() => document.getElementById('sheet').textContent + ' || ' + [...document.querySelectorAll('#toasts .toast')].map((x) => x.textContent).join(' || '));
        await q.waitForTimeout(6000);
        const apres = await q.evaluate(() => ({ligne: (window.__G.Canal[window.__G.Canal.length - 1] || []).join(' ¦ '), canal: window.__G.Canal.length, sends: (window.__calls || []).filter((c) => c.tool === 'send_message').length}));
        ok('0.86 : Grok arrêté : répondre à un bot écrit une ligne pour OpenBot (0.158.0), JARVIS le réveille, sans sonnette', apres.canal === avant.canal + 1 && / ¦ Rabie ¦ OpenBot ¦ /.test(apres.ligne) && /Plutôt début avril/.test(apres.ligne) && apres.sends === avant.sends && /pour OpenBot/.test(eff) && !/sonnette/.test(eff), JSON.stringify([apres, eff.slice(0, 200)]));
        await q.context().close(); }
    });
    await seg(77, async () => {
      /* 0.87.0 : suite de la refonte UX (ses choix au QCM du 26/11/2026) : Achats, Voyages, Argent, Papiers sur le modèle de la maquette (carte phare,
         un seul filtre collé sous l'en-tête, le secondaire replié en bas) ; plus de rubrique par-dessus ; la discussion en feuille du bas ; Grok arrêté :
         les cartes des anciens bots confiées à Hermes, Routines d'Hermes et de JARVIS seulement */
      { const q = await page('#achats');
        const a = await q.evaluate(() => { const s = document.querySelector('#view .dm-seg'); return {apres: !!s && !!s.previousElementSibling && s.previousElementSibling.matches('.shop-hero'), seg: [...document.querySelectorAll('#view .dm-seg button')].map((x) => x.firstChild.textContent), on: (document.querySelector('#view .dm-seg [aria-pressed="true"]') || {dataset: {}}).dataset.f, sticky: s ? getComputedStyle(s).position : '', idees: document.querySelector('#view .idee-wrap').offsetParent === null, plus: [...document.querySelectorAll('#view details.dm-plus')].map((x) => (x.open ? 'ouvert ' : '') + x.querySelector('summary').textContent).join()}; });
        ok('0.87 : Achats : la carte de Kairos, puis un seul filtre collé (À décider, Suivis, Idées, Achetés), ouvert sur « À décider » ; les autres veilles repliées en bas', a.apres && a.seg.join() === 'À décider,Suivis,Idées,Achetés' && a.on === 'dec' && a.sticky === 'sticky' && a.idees && /^Autres veilles de Kairos/.test(a.plus), JSON.stringify(a));
        ok('0.87 : Grok actif : les noms des bots restent (« Kairos suit » dans Achats, une carte de Chronos dans Pour moi)', await q.evaluate(() => /Kairos suit/.test(document.querySelector('.shop-hero').textContent)) && await (async () => { const z = await page('#demandes'); const r2 = await z.evaluate(() => [...document.querySelectorAll('.pm-card')].some((c) => /CRA client/.test(c.textContent) && /^Chronos/.test(c.querySelector('.pm-who').textContent)) && !document.querySelector('.pm-travail')); await z.context().close(); return r2; })());
        await versIdees(q);
        ok('0.87 : Achats, « Idées » : « Trouver une idée » et mes recherches, rien d’autre', await q.evaluate(() => document.querySelector('#view .idee-wrap').offsetParent !== null && !document.querySelector('#view .fam')?.offsetParent && !!document.querySelector('#ix-idee')));
        await q.evaluate(() => document.querySelector('#view .dm-seg [data-f="fini"]').click()); await q.waitForTimeout(400);
        ok('0.87 : Achats, « Achetés » : les achetés ou retirés', await q.evaluate(() => { const p2 = [...document.querySelectorAll('#view .panel')].find((x) => /^Achetés ou retirés$/.test(x.querySelector('h2').textContent)); return !!p2 && p2.offsetParent !== null && p2.querySelectorAll('.fam').length > 0; }));
        await q.evaluate(() => { location.hash = '#voyages'; }); await q.waitForTimeout(1300);
        const v = await q.evaluate(() => { const pn = (t) => [...document.querySelectorAll('#view .panel')].find((x) => x.querySelector('h2').textContent.trim() === t); return {seg: [...document.querySelectorAll('#view .dm-seg button')].map((x) => x.firstChild.textContent), hero: !!document.querySelector('#view .trip-hero + .dm-seg'), projets: pn('Tes projets').offsetParent !== null, envies: pn('Tes envies').offsetParent === null, regles: [...document.querySelectorAll('#view details.dm-plus summary')].map((x) => x.textContent).join()}; });
        ok('0.87 : Voyages : le prochain départ, puis Projets · Envies ; les règles repliées en bas', v.hero && v.seg.join() === 'Projets,Envies' && v.projets && v.envies && /Tes règles de voyage/.test(v.regles), JSON.stringify(v));
        await q.evaluate(() => { location.hash = '#argent'; }); await q.waitForTimeout(1500);
        const g = await q.evaluate(() => { const d = [...document.querySelectorAll('#view details.dm-plus')].find((x) => /notifications/i.test(x.querySelector('summary').textContent)), c = document.querySelector('.rad-courantes'); return {sticky: getComputedStyle(document.querySelector('.rad-seg')).position, plie: !!d && !d.open && !!d.querySelector('.rad-notif') && !!d.querySelector('.rad-sans-mail'), courantes: !!c && c.offsetParent !== null, act: !!document.querySelector('.rad-act') && document.querySelector('.rad-act').offsetParent !== null}; });
        ok('0.87 : Argent : le filtre du Radar collé sous l’en-tête ; ajouts rapides et notifications repliés en bas ; dépenses courantes et « Ajouter une dépense fixe » visibles', g.sticky === 'sticky' && g.plie && g.courantes && g.act, JSON.stringify(g));
        /* 01/12/2026 : contrôle instable sous charge (« pers » faux, le reste juste). Les dossiers du Drive arrivent après le premier dessin
           de la page, et la page ne se redessine qu'une fois la transition finie (0.65.0) : « Par personne » apparaît 1 à 1,4 s après le
           premier dessin, soit jusqu'à 2,1 s après le changement de page sur une machine chargée ; le banc lisait à 1,8 s fixe. Il attend
           l'état : la carte phare posée et les dossiers lus (plus de cases d'attente), puis la vue calme. */
        await q.evaluate(() => { location.hash = '#papiers'; });
        await jusqua(q, () => !!document.querySelector('#view .pap-hero') && !!document.querySelector('#view .pt-grid:not(.is-wait)')); await calme(q);
        const vu = () => q.evaluate(() => { const sec = (t) => [...document.querySelectorAll('#view .hm-h h2, #view .panel-h h2')].find((x) => x.textContent === t); const vis = (t) => { const x = sec(t); return !!x && x.closest('section').offsetParent !== null; };
          return {hero: !!document.querySelector('.pap-hero .pap-search') && !!document.querySelector('.pap-hero .pap-quick'), seg: [...document.querySelectorAll('#view .dm-seg button')].map((x) => x.firstChild.textContent), on: (document.querySelector('#view .dm-seg [aria-pressed="true"]') || {dataset: {}}).dataset.f, pers: vis('Par personne'), theme: vis('Par thème'), dates: vis('Dates de validité et pièces à fournir'), dep: vis('Déposer un document')}; });
        const pa = await vu();
        ok('0.87 : Papiers : la recherche en carte phare, puis Personnes · Thèmes · Validité · Déposer, ouvert sur Personnes', pa.hero && pa.seg.join() === 'Personnes,Thèmes,Validité,Déposer' && pa.on === 'personnes' && pa.pers && !pa.theme && !pa.dates && !pa.dep, JSON.stringify(pa));
        await q.fill('.pap-search', 'passeport'); await q.waitForTimeout(300);
        const s1 = await q.evaluate(() => ({seg: document.querySelector('#view .dm-seg').hidden, res: document.querySelectorAll('.pap-res .pf').length}));
        await q.fill('.pap-search', ''); await q.waitForTimeout(300);
        const s2 = await q.evaluate(() => !document.querySelector('#view .dm-seg').hidden);
        ok('0.87 : Papiers : une recherche montre ses résultats, sans le filtre ; il revient quand le champ se vide', s1.seg && s1.res >= 3 && s2, JSON.stringify([s1, s2]));
        await q.evaluate(() => document.querySelector('#view .dm-seg [data-f="themes"]').click()); await q.waitForTimeout(500);
        const pt = await vu();
        await q.evaluate(() => document.querySelector('#view .dm-seg [data-f="validite"]').click()); await q.waitForTimeout(500);
        const pv = await vu();
        ok('0.87 : Papiers : « Thèmes » (thèmes, vrac, privés) et « Validité » (dates de Pilotage, avec leurs gestes)', pt.theme && !pt.pers && pv.dates && !pv.theme && !pv.dep, JSON.stringify([pt, pv]));
        /* étape 7 : « Le scanner et le ranger » ouvre Papiers › Déposer (une page de la pile, plus une rubrique par-dessus) */
        await q.evaluate(() => { const c = [...document.querySelectorAll('.pap-dates .card')].find((x) => /Passeport/.test(x.textContent)); [...c.querySelectorAll('button')].find((y) => /Plus/.test(y.textContent)).click(); }); await q.waitForTimeout(800);
        await q.evaluate(() => [...document.querySelectorAll('#sheet button')].find((y) => /Le scanner et le ranger/.test(y.textContent)).click()); await q.waitForTimeout(1500);
        const dp = await vu();
        ok('0.87 : étape 7 : « Le scanner et le ranger » ouvre Papiers › Déposer, plus de rubrique par-dessus (#app)', dp.on === 'depot' && dp.dep && !dp.dates && await q.evaluate(() => document.getElementById('app').hidden && document.getElementById('sheet').hidden && location.hash === '#papiers'), JSON.stringify(dp));
        /* étape 7 : la discussion, feuille du bas plein écran */
        await q.evaluate(() => document.querySelector('.talk-slot .jv-btn').click()); await q.waitForTimeout(900);
        const ch = await q.evaluate(() => { const c = document.getElementById('chat'), s = getComputedStyle(c), hd = getComputedStyle(c.querySelector('.chat-head'), '::before'); return {open: !c.hidden, top: c.getBoundingClientRect().top, rad: s.borderTopLeftRadius, poignee: hd.content !== 'none' && hd.width === '40px', bas: Math.round(c.getBoundingClientRect().bottom) === innerHeight}; });
        ok('0.87 : étape 7 : la discussion est une feuille du bas plein écran (bord arrondi, poignée, jusqu’en bas)', ch.open && ch.top >= 8 && ch.rad === '24px' && ch.poignee && ch.bas, JSON.stringify(ch));
        await q.context().close(); }
    });
    await seg(78, async () => {
      { const q = await pageWith({grokOff: true, depot: false}, '#demandes');   /* 0.91.0 : « depot: false » = serveur pas encore à jour : Papiers › Déposer garde la carte « À trier » vérifiée plus bas */
        await q.waitForTimeout(2500);
        const r = await q.evaluate(() => { const atoi = (window.__G['À toi'] || []).slice(3).filter((x) => x[2] && x[3] && /^(Iris|Kairos|Ulysse|Athéna|Argus|Plutus)\b/.test(x[1]) && !/^Ton oui dans le chat/.test(x[3])), rep = window.__G.Canal.filter((x) => x[2] === 'OpenBot' && x[3] === 'Reprise');   /* « À toi » : Depuis le, Bot, Sujet, Ce qu'on attend de toi ; 0.158.0 : pour OpenBot */
          return {atoi: atoi.length, rep: rep.length, sujets: atoi.every((x) => rep.some((y) => y[7] === x[2])), forme: rep.every((y) => y[1] === 'Rabie' && y[5] === 'À faire' && /^À faire : reprends la demande d(’|e )\S+ à Rabie \(« .+ »\) : .+ \| Pourquoi : Grok Bot est arrêté/.test(y[4]) && /rien de sortant sans son oui/.test(y[4])), elision: rep.some((y) => /demande d’Iris/.test(y[4])),
            who: [...document.querySelectorAll('.pm-card .pm-who')].map((x) => x.textContent.split(' · ')[0]), boutons: [...document.querySelectorAll('.pm-card button')].map((b) => b.textContent).filter((t) => /Iris|Chronos|Kairos|Ulysse|Athéna|Argus|Plutus/.test(t))}; });
        ok('0.87 : Grok arrêté : chaque demande ouverte d’un ancien bot devient une ligne « Reprise » pour OpenBot (0.158.0 ; sujet en Objet, rien de sortant sans son oui) ; les cartes disent « OpenBot »', r.atoi > 3 && r.rep === r.atoi && r.sujets && r.forme && r.elision && r.who.length > 3 && r.who.every((x) => x === 'OpenBot') && !r.boutons.length, JSON.stringify(r));
        await q.evaluate(() => { location.hash = '#accueil'; }); await q.waitForTimeout(1200); await q.evaluate(() => { location.hash = '#demandes'; }); await q.waitForTimeout(3000);
        ok('0.87 : Grok arrêté : la reprise ne s’écrit qu’une fois (relectures de Pilotage)', await q.evaluate(() => window.__G.Canal.filter((x) => x[2] === 'OpenBot' && x[3] === 'Reprise').length) === r.rep);
        /* ses décisions du 26/11/2026 (par le coordinateur) : 1. les cartes de Chronos quittent Pour moi, une ligne mène à Travail ; 2. Papiers › Déposer sans bot ;
           3. ce qui dit qui fait quoi aujourd'hui dit Hermes, l'historique garde son nom ; Hermes reconnu partout (plus « Iris » pour une ligne d'Hermes) */
        const ch = await q.evaluate(() => ({cartes: [...document.querySelectorAll('.pm-card')].filter((c) => /CRA client/.test(c.textContent)).length, ligne: [...document.querySelectorAll('.pm-travail')].map((x) => x.textContent.replace('›', '').trim()), repCra: window.__G.Canal.some((x) => /^(Hermes|OpenBot)$/.test(x[2]) && x[3] === 'Reprise' && /CRA/.test(x[7]))}));
        await q.evaluate(() => document.querySelector('.pm-travail').click()); await q.waitForTimeout(1200);
        const tr = await q.evaluate(() => location.hash);
        ok('0.87 : Grok arrêté : les cartes de Chronos quittent Pour moi (pas confiées à Hermes) ; une seule ligne « CRA et notes de frais : voir Travail » ouvre Travail', ch.cartes === 0 && ch.ligne.length === 1 && ch.ligne[0] === 'CRA et notes de frais : voir Travail' && !ch.repCra && tr === '#travail', JSON.stringify([ch, tr]));
        await q.evaluate(() => { location.hash = '#papiers'; }); await q.waitForTimeout(2200);
        await q.evaluate(() => document.querySelector('#view .dm-seg [data-f="depot"]').click()); await q.waitForTimeout(500);
        const dep = await q.evaluate(() => { const pn = [...document.querySelectorAll('#view .panel')].find((x) => /Déposer un document/.test(x.querySelector('h2').textContent)); return pn ? pn.innerText.replace(/\s+/g, ' ') : ''; });
        await q.evaluate(() => [...document.querySelectorAll('#view button')].find((x) => /Ouvrir « À trier »/.test(x.textContent)).click()); await q.waitForTimeout(800);
        const atr = await q.evaluate(() => (document.querySelector('.pap-h') || {}).textContent || '');
        ok('0.87 : Grok arrêté : Papiers › Déposer : le fichier va dans « À trier », il le range lui-même (JARVIS plus tard), aucun bot nommé ; « Ouvrir « À trier » » ouvre le dossier', /Le fichier va dans « À trier »/.test(dep) && /Range-le toi-même pour l’instant/.test(dep) && /le rangement par JARVIS viendra plus tard/.test(dep) && !/\b(Iris|Chronos|Kairos|Ulysse|Athéna|Argus|Plutus|Grok)\b/.test(dep) && /À trier/.test(atr), dep.slice(0, 300) + ' / ' + atr);
        await q.evaluate(() => { location.hash = '#accueil'; }); await q.waitForTimeout(1500);
        const acc = await q.evaluate(() => document.getElementById('view').innerText.replace(/\s+/g, ' '));
        await q.evaluate(() => { location.hash = '#agenda'; }); await q.waitForTimeout(1500);
        const ag = await q.evaluate(() => ({t: document.getElementById('view').innerText.replace(/\s+/g, ' '), seuls: [...document.querySelectorAll('#view *')].filter((x) => x.children.length === 0 && /^(Iris|Chronos|Kairos|Ulysse|Athéna|Argus|Plutus)$/.test(x.textContent.trim())).length}));
        await q.evaluate(() => { location.hash = '#suivi'; }); await q.waitForTimeout(1500);
        const dm = await q.evaluate(() => [...document.querySelectorAll('#view .canal-row')].map((r) => r.innerText.replace(/\s+/g, ' ')).filter((t) => /reprends la demande/.test(t)));
        const QUI = /\b(Iris|Chronos|Kairos|Ulysse|Athéna|Argus|Plutus)( s’en occupe| suit\b| · (à faire|en retard))|Préparer avec (Iris|Chronos|Kairos|Ulysse|Athéna|Argus|Plutus)/;
        ok('0.87 : Grok arrêté : qui fait quoi aujourd’hui dit OpenBot ou Nod (0.158.0 ; accueil, Agenda) ; 0.133 : l’historique ne nomme plus le bot (« Sortie proposée », plus « par Ulysse ») ; une ligne pour OpenBot s’affiche « OpenBot » (plus « Iris ») dans Équipe › Demandes', !QUI.test(acc) && /(OpenBot s’en occupe|Nod suit|OpenBot suit)/.test(acc) && /Sortie proposée/.test(acc) && !/proposée par/.test(acc) && !QUI.test(ag.t) && ag.seuls === 0 && /Préparer avec OpenBot/.test(ag.t) && dm.length > 3 && dm.every((t) => /OpenBot · À faire/.test(t) && !/Iris · À faire/.test(t)), JSON.stringify({acc: (acc.match(QUI) || [])[0], ag: (ag.t.match(QUI) || [])[0], seuls: ag.seuls, dm: dm.slice(0, 2)}));
        await q.evaluate(() => { location.hash = '#demandes'; }); await q.waitForTimeout(1500);
        await q.evaluate(() => { document.querySelectorAll('#toasts .toast').forEach((t) => t.remove()); const c = [...document.querySelectorAll('article.pm-card')].find((x) => /Dates du voyage/.test(x.textContent)); [...c.querySelectorAll('button')].find((x) => /^(Plus…|Ouvrir ›)$/.test(x.textContent.trim())).click(); }); await q.waitForTimeout(900);
        ok('0.87 : Grok arrêté : la feuille d’une carte d’Ulysse dit OpenBot (0.158.0 ; « Répondre à OpenBot »)', await q.evaluate(() => { const t = document.getElementById('sheet').innerText; return /OPENBOT|OpenBot/.test(t) && /Répondre à OpenBot/.test(t) && !/Ulysse/.test([...document.querySelectorAll('#sheet .sheet-actions .btn')].map((x) => x.textContent).join()); }));
        await q.evaluate(() => { const b = document.querySelector('#sheet .sheet-close'); if (b) b.click(); location.hash = '#automatisations'; }); await q.waitForTimeout(1500);
        const ro = await q.evaluate(() => ({aj: [...document.querySelectorAll('.auto-jump .aj b')].map((x) => x.textContent), titres: [...document.querySelectorAll('#view h3, #view .auto h3, #view [id^="auto-"] h2')].map((x) => x.textContent).filter((x) => /^(Iris|Chronos|Kairos|Ulysse|Athéna|Argus)$/.test(x))}));
        ok('0.87 : Grok arrêté : Équipe › Routines ne montre que celles d’OpenBot (0.158.0 ; Hermes n’en a plus) et de JARVIS', ro.aj.join() === 'OpenBot' && !ro.titres.length, JSON.stringify(ro));
        await q.evaluate(() => { location.hash = ''; }); await q.waitForTimeout(1500);
        ok('0.87 : Grok arrêté : la phrase de l’accueil ne dit plus « Tes bots sont au travail » (0.158.0 : « OpenBot, Nod et JARVIS font tes routines. ») ; « En ce moment » sans les lignes « Reprise »', await q.evaluate(() => /OpenBot, Nod et JARVIS font tes routines\./.test(document.querySelector('.hud-say').textContent) && !/Tes bots sont au travail/.test(document.querySelector('.hud-say').textContent) && !/reprends la demande/.test(document.getElementById('view').textContent)));
        await q.context().close(); }
    });
    await seg(79, async () => {
      /* ================= 0.91.0 : rangement des papiers par JARVIS (Papiers › Déposer ; données inventées de window.__DEPOT) ================= */
      { const versDepot = async (q) => { await q.evaluate(() => document.querySelector('#view .dm-seg [data-f="depot"]').click()); await q.waitForTimeout(900); };
        const lu = (q) => q.evaluate(() => { const pn = [...document.querySelectorAll('#view .panel')].find((x) => /Déposer un document/.test(x.querySelector('h2').textContent)), c = [...document.querySelectorAll('.dep-item')];
          return {txt: pn ? pn.innerText.replace(/\s+/g, ' ') : '', champ: (() => { const f = document.querySelector('.dep-jarvis input[type=file]'); return f ? f.accept : ''; })(), puce: (document.querySelector('#view .dm-seg [data-f="depot"] b') || {}).textContent || '',
            cartes: c.map((x) => ({nom: x.querySelector('.dep-recu-t b').textContent, dossier: x.querySelector('.dep-dossier').selectedOptions[0].textContent, fichier: x.querySelector('.dep-nom').value + x.querySelector('.dep-ext').textContent, raison: x.querySelector('.dep-raison').textContent, meta: x.querySelector('.dep-recu-t small').textContent})),
            options: c[0] ? [...c[0].querySelectorAll('.dep-dossier option')].map((o) => o.textContent) : [], ranges: [...document.querySelectorAll('.dep-ranges .pf')].map((x) => x.innerText.replace(/\s+/g, ' ')), toasts: [...document.querySelectorAll('#toasts .toast')].map((x) => x.textContent).join(' || ')}; });
        const sansToasts = (q) => q.evaluate(() => document.querySelectorAll('#toasts .toast').forEach((t) => t.remove()));
        const q = await page('#papiers'); await versDepot(q);
        const d0 = await lu(q);
        ok('0.91 : Papiers › Déposer : « JARVIS range tes papiers », un vrai champ fichier (PDF, images), rien ne part avant son oui ; plus aucun bot nommé ; le filtre porte le nombre en attente', /JARVIS range tes papiers/.test(d0.txt) && /Rien ne part dans ton Drive avant ton oui/.test(d0.txt) && /application\/pdf/.test(d0.champ) && /image\/heic/.test(d0.champ)
          && !/\b(Iris|Chronos|Kairos|Ulysse|Athéna|Argus|Plutus|Grok|Canal)\b/.test(d0.txt) && !/Range-le toi-même/.test(d0.txt) && d0.puce === '2' && /Gardé 30 jours sur ton serveur, puis effacé/.test(d0.txt), JSON.stringify([d0.txt.slice(0, 260), d0.champ, d0.puce]));
        ok('0.91 : ce qui attend : le dossier proposé (choisi dans l’arbre de Papiers, sans « Papiers privés »), le nom modifiable avec l’extension fixe, la raison, la date limite ; un dépôt par le Raccourci est dit',
          d0.cartes.length === 2 && d0.cartes[0].nom === 'Quittance novembre.pdf' && d0.cartes[0].dossier === 'Logement' && d0.cartes[0].fichier === 'Quittance de loyer 2026-11.pdf' && /Reconnu : quittance de loyer/.test(d0.cartes[0].raison) && /gardé jusqu’au \d\d\/\d\d/.test(d0.cartes[0].meta)
          && d0.cartes[1].dossier === 'À trier' && /par le Raccourci/.test(d0.cartes[1].meta) && /image n’est pas lue/.test(d0.cartes[1].raison) && d0.options.includes('Lui › Identité et séjour') && d0.options.includes('Papiers') && !d0.options.some((o) => /priv|Impôts|Banque|Salaires/i.test(o)), JSON.stringify([d0.cartes, d0.options.length]));
        await q.setInputFiles('.dep-jarvis input[type=file]', [{name: 'Passeport scan.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 exemple inventé')}, {name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('pas un papier')}]); await q.waitForTimeout(1500);
        const d1 = await lu(q);
        ok('0.91 : déposer un PDF par le champ fichier : il s’ajoute à la liste avec sa proposition (« Lui › Identité et séjour », « Passeport Lui.pdf ») ; un fichier qui n’est ni PDF ni image est refusé et le dit',
          d1.cartes.length === 3 && d1.cartes[0].nom === 'Passeport scan.pdf' && d1.cartes[0].dossier === 'Lui › Identité et séjour' && d1.cartes[0].fichier === 'Passeport Lui.pdf' && d1.puce === '3' && /Pas déposé/.test(d1.toasts) && /notes\.txt/.test(d1.toasts) && /ni un PDF ni une image/.test(d1.toasts), JSON.stringify([d1.cartes.map((x) => x.nom), d1.puce, d1.toasts]));
        /* il corrige (dossier dans l'arbre, nom), puis son oui */
        await sansToasts(q);
        await q.evaluate(() => { const c = [...document.querySelectorAll('.dep-item')].find((x) => /Quittance novembre/.test(x.textContent)), s = c.querySelector('.dep-dossier'); s.value = [...s.options].find((o) => o.textContent === 'Logement › Locations 2018-2022').value; s.dispatchEvent(new Event('change', {bubbles: true})); });
        await q.fill('.dep-item:nth-of-type(2) .dep-nom', 'Quittance corrigée 2026-11'); await q.waitForTimeout(200);
        const avantOui = await q.evaluate(() => window.__DEPOT.etat().then((e) => e.ranges.length));
        await q.evaluate(() => [...document.querySelectorAll('.dep-item')].find((x) => /Quittance novembre/.test(x.textContent)).querySelector('.dep-oui').click()); await q.waitForTimeout(1500);
        const d2 = await lu(q);
        ok('0.91 : il corrige le dossier et le nom, puis « Oui, ranger ici » : rien n’était parti avant ; le fichier est rangé là où il a dit, sous son nom, sort de la liste et passe dans « Rangés récemment »',
          avantOui === 0 && d2.cartes.length === 2 && !d2.cartes.some((x) => /Quittance novembre/.test(x.nom)) && /Rangé dans ton Drive/.test(d2.toasts) && /Quittance corrigée 2026-11\.pdf/.test(d2.toasts) && /Logement › Locations 2018-2022/.test(d2.toasts) && d2.ranges.length === 1 && /Quittance corrigée 2026-11/.test(d2.ranges[0]) && /Locations 2018-2022/.test(d2.ranges[0]) && d2.puce === '2', JSON.stringify([d2.cartes.map((x) => x.nom), d2.toasts, d2.ranges]));
        await q.evaluate(() => document.querySelector('#view .dm-seg [data-f="themes"]').click()); await q.waitForTimeout(900);
        await q.fill('.pap-search', 'Quittance corrigée'); await q.waitForTimeout(700);
        ok('0.91 : le fichier rangé apparaît dans Papiers (l’arbre est relu)', await q.evaluate(() => [...document.querySelectorAll('.pap-res .pf')].some((x) => /Quittance corrigée 2026-11/.test(x.textContent) && /Locations 2018-2022/.test(x.textContent))));
        await q.fill('.pap-search', ''); await q.waitForTimeout(300); await versDepot(q); await sansToasts(q);
        await q.evaluate(() => [...document.querySelectorAll('.dep-item')].find((x) => /IMG_4521/.test(x.textContent)).querySelector('.dep-non').click()); await q.waitForTimeout(400);
        const conf = await q.evaluate(() => ({b: [...document.querySelectorAll('.dep-item')].find((x) => /IMG_4521/.test(x.textContent)).querySelector('.dep-non').textContent, n: document.querySelectorAll('.dep-item').length}));
        await q.evaluate(() => [...document.querySelectorAll('.dep-item')].find((x) => /IMG_4521/.test(x.textContent)).querySelector('.dep-non').click()); await q.waitForTimeout(1200);
        const d3 = await lu(q);
        ok('0.91 : « Retirer » demande un second appui (« Retirer pour de bon ? »), puis efface le fichier en attente sans rien ranger', conf.b === 'Retirer pour de bon ?' && conf.n === 2 && d3.cartes.length === 1 && /Retiré/.test(d3.toasts) && /rien n’est parti dans ton Drive/.test(d3.toasts) && d3.ranges.length === 1, JSON.stringify([conf, d3.cartes.map((x) => x.nom), d3.toasts]));
        const aide = await q.evaluate(() => { const a = document.querySelector('.dep-aide'); a.querySelector('summary').click(); return a.innerText.replace(/\s+/g, ' '); });
        ok('0.91 : « Depuis le menu Partager de l’iPhone » : le Raccourci (Safari n’offre pas le partage aux apps de l’écran d’accueil), son adresse /api/raccourci/depot, et la réserve sur les noms de menus', /Safari sur iPhone ne laisse pas/.test(aide) && /Raccourci/.test(aide) && /\/api\/raccourci\/depot/.test(aide) && /peuvent changer selon la version d’iOS/.test(aide) && /Android/.test(aide), aide.slice(0, 300));
        await q.context().close();
        /* la portée « drive » pas accordée : il peut déposer, la validation dit quoi faire */
        const r = await pageWith({depotPortee: 'non'}, '#papiers'); await versDepot(r);
        const p0 = await lu(r);
        await r.evaluate(() => document.querySelector('.dep-item .dep-oui').click()); await r.waitForTimeout(1200);
        const p1 = await lu(r);
        ok('0.91 : sans la portée Google « drive » : l’écran dit « Reconnecte Google une fois » (Réglages, Google, Reconnecter), le dépôt reste possible ; « Oui, ranger ici » le redit et le fichier attend toujours', /Reconnecte Google une fois/.test(p0.txt) && /Réglages, Google, Reconnecter/.test(p0.txt) && /Tu peux déjà déposer/.test(p0.txt) && !!p0.champ && p0.cartes.length === 2 && /Reconnecte Google une fois/.test(p1.toasts) && p1.cartes.length === 2 && !p1.ranges.length, JSON.stringify([p0.txt.slice(0, 300), p1.toasts]));
        await r.context().close();
        /* serveur pas encore à jour, Grok PAS arrêté : la carte « À trier » de la 0.87.0, jamais l'ancien « Iris range » (chemin cassé depuis l'arrêt de Grok) */
        const s = await pageWith({depot: false}, '#papiers'); await versDepot(s);
        const v0 = await lu(s);
        ok('0.91 : serveur pas encore à jour (pas de dépôt), même sans arrêt de Grok : la carte « À trier » ; plus aucun chemin par Iris ni par le Canal', /Le fichier va dans « À trier »/.test(v0.txt) && !/\b(Iris|Canal|sonnette)\b/.test(v0.txt) && !/Envoyer à Iris|Iris range/.test(v0.txt) && !v0.champ, v0.txt.slice(0, 300));
        await s.context().close();
        /* l'adresse d'une notification ou du partage : « /#voir-papiers-depot » ouvre Papiers › Déposer */
        const u = await page('#voir-papiers-depot'); await u.waitForTimeout(1500);
        const h0 = await u.evaluate(() => ({hash: location.hash, on: (document.querySelector('#view .dm-seg [aria-pressed="true"]') || {dataset: {}}).dataset.f, vu: !!document.querySelector('.dep-jarvis') && document.querySelector('.dep-jarvis').offsetParent !== null}));
        await u.evaluate(() => { location.hash = '#accueil'; }); await u.waitForTimeout(900); await u.evaluate(() => { location.hash = '#voir-papiers-partage-vide'; }); await u.waitForTimeout(1500);
        const h1 = await u.evaluate(() => ({hash: location.hash, toasts: [...document.querySelectorAll('#toasts .toast')].map((x) => x.textContent).join(' || ')}));
        ok('0.91 : « #voir-papiers-depot » (notification du Raccourci, retour du partage) ouvre Papiers › Déposer ; « #voir-papiers-partage-vide » dit que le partage n’est pas arrivé', h0.hash === '#papiers' && h0.on === 'depot' && h0.vu && h1.hash === '#papiers' && /Partage pas reçu/.test(h1.toasts), JSON.stringify([h0, h1]));
        await u.context().close();
        /* le service worker : le partage du système (POST multipart sur « partage ») est gardé dans un cache à part puis renvoyé à l'app ; hors navigateur */
        { const vm = require('vm'), H = {}, mis = []; let skips = 0, vides = 0;
          const self3 = {addEventListener: (t, f) => { H[t] = f; }, registration: {scope: 'https://jarvis.essai/'}, clients: {claim: () => Promise.resolve()}, skipWaiting: () => { skips++; return Promise.resolve(); }};
          const cachesF = {open: (n) => Promise.resolve({add: () => Promise.resolve(), put: (rq, rp) => { mis.push({cache: n, url: rq.url || String(rq), nom: rp.headers.get('x-nom'), type: rp.headers.get('content-type')}); return Promise.resolve(); }}), keys: () => Promise.resolve(['jarvis-os-partage', 'jarvis-os-app-v1']), delete: (k) => { if (k === 'jarvis-os-partage') vides++; return Promise.resolve(true); }, match: () => Promise.resolve(null)};
          vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8'), {self: self3, caches: cachesF, fetch: () => Promise.reject(new Error('réseau')), URL, Promise, Request, Response, Date, encodeURIComponent, location: {origin: 'https://jarvis.essai'}});
          const w = []; H.install({waitUntil: (x) => w.push(x)}); H.activate({waitUntil: (x) => w.push(x)}); await Promise.all(w);
          const fichier = new File([Buffer.from('%PDF-1.4 exemple')], 'Reçu crèche.pdf', {type: 'application/pdf'}), gros = {name: 'gros.pdf', type: 'application/pdf', size: 26 * 1024 * 1024};
          let rendu = null; const ev = (method, url, files) => ({request: {method, url, mode: 'navigate', formData: () => Promise.resolve({getAll: (k) => (k === 'fichiers' ? files : [])}), clone: () => ({})}, respondWith: (x) => { rendu = x; }});
          H.fetch(ev('POST', 'https://jarvis.essai/partage', [fichier, 'du texte', gros])); const rp = await rendu;
          rendu = null; H.fetch(ev('POST', 'https://jarvis.essai/partage', [])); const rv = await rendu;
          rendu = null; H.fetch(ev('POST', 'https://jarvis.essai/api/depot', [fichier])); const api = rendu;
          rendu = null; H.fetch(ev('POST', 'https://jarvis.essai/courses/partage', [fichier])); const courses = rendu;
          ok('0.91 : service worker : le partage du système est gardé dans le cache « jarvis-os-partage » (nom et type, un fichier de plus de 25 Mo écarté), puis l’app est rouverte sur Papiers › Déposer ; sans fichier : « partage vide » ; /api/ et /courses ne sont pas touchés ; ni skipWaiting à l’installation, ni cache du partage effacé à l’activation',
            mis.length === 1 && mis[0].cache === 'jarvis-os-partage' && /^https:\/\/jarvis\.essai\/partage-recu\//.test(mis[0].url) && decodeURIComponent(mis[0].nom) === 'Reçu crèche.pdf' && mis[0].type === 'application/pdf' && rp.status === 303 && rp.headers.get('location') === 'https://jarvis.essai/#voir-papiers-depot'
            && rv.status === 303 && rv.headers.get('location') === 'https://jarvis.essai/#voir-papiers-partage-vide' && api === null && courses === null && skips === 0 && vides === 0, JSON.stringify([mis, rp.status, rp.headers.get('location'), rv.headers.get('location'), api, courses, skips, vides]));
          const mf = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8')), st = mf.share_target || {};
          ok('0.91 : manifeste : « share_target » en POST multipart vers « ./partage », fichiers PDF et images sous le nom « fichiers »', st.action === './partage' && st.method === 'POST' && st.enctype === 'multipart/form-data' && st.params.files[0].name === 'fichiers' && st.params.files[0].accept.includes('application/pdf') && st.params.files[0].accept.includes('image/heic') && mf.start_url === './' && mf.scope === './', JSON.stringify(st)); }
      }
    });
    await seg(80, async () => {
      { const q = await pageWith({grokOff: true, hermesRefus: true}, '#equipe');
        await q.click('#hr-routines li[data-hr="veille-du-matin"]'); await q.waitForTimeout(700); await q.click('#sheet .ra [data-ra="lancer"]'); await q.waitForTimeout(250); await q.click('#sheet .ra [data-ra="lancer-oui"]'); await q.waitForTimeout(4200);
        const r = await q.evaluate(() => { const x = document.querySelector('#sheet [data-ra="ordre"]'); return x ? {t: x.textContent, e: x.dataset.etat, ko: x.classList.contains('ko')} : null; });
        ok('0.96 : un refus du serveur (root) est dit avec sa raison : « Refusé à … : la limite du forfait Claude est atteinte : reprise vers 17 h 40, elle repartira seule. »', !!r && r.e === 'refusé' && r.ko && /^Refusé à \d\d h \d\d : la limite du forfait Claude est atteinte : reprise vers 17 h 40, elle repartira seule\.$/.test(r.t), JSON.stringify(r));
        await q.context().close(); }
    });
    await seg(81, async () => {
      { const q = await pageWith({grokOff: true, hermesIndispo: true}, '#equipe');
        const n = await q.evaluate(() => ({ouvrables: [...document.querySelectorAll('#view .ra-ouvre')].map((x) => x.dataset.hr).join(), tout: document.querySelectorAll('#view .ra-tout').length, hermes: !!document.getElementById('hr-hermes')}));
        ok('0.96 : résumé d’Hermes indisponible : pas de « Tout mettre en pause » (rien à l’aveugle) ; 0.158.0 : les routines d’OpenBot (rendues à part) s’ouvrent toujours', n.ouvrables === 'veille-du-matin,bilan-hebdo,reveil' && n.tout === 0 && !n.hermes, JSON.stringify(n));
        await q.context().close(); }
    });
    await seg(82, async () => {
      /* 2. Agenda, Grok arrêté : JARVIS ou Hermes à la place des bots (feuille d'un jour, fiches, légende) ; 0.158.0 : OpenBot (relances), Nod (prix), Hermes du portail (CRA) */
      { const BOTS_RE = /Iris|Chronos|Kairos|Ulysse|Athéna|Argus|Plutus/, VIEUX = /par le Canal, réponse à son passage|Un bot s'en occupe|Un bot suit|Confier à un autre bot/;
        /* le jour d'une échéance d'exemple : dans le mois affiché, sinon le mois d'avant ou d'après (le banc ne dépend pas de la date) */
        const jourDe = async (q, re) => { for (const sens of [null, 'Mois suivant', 'Mois précédent', 'Mois précédent']) { if (sens) { await q.evaluate((s) => document.querySelector('.cal-head button[aria-label="' + s + '"]').click(), sens); await q.waitForTimeout(500); }
          const i = await q.evaluate((src) => [...document.querySelectorAll('#view .mg-d')].findIndex((x) => new RegExp(src).test(x.getAttribute('aria-label') || '')), re.source); if (i >= 0) { await q.evaluate((i) => document.querySelectorAll('#view .mg-d')[i].click(), i); await q.waitForTimeout(900); return true; } } return false; };
        const feuille = (q) => q.evaluate(() => { const s = document.getElementById('sheet'), hd = s.querySelector('.sheet-head .chr'); return {t: s.innerText, avatar: hd ? hd.className : '', lignes: [...s.querySelectorAll('.day-list .dl-row')].map((r) => [r.querySelector('span:not(.dl-ic)').textContent, (r.querySelector('small') || {}).textContent || '']), actions: [...s.querySelectorAll('.sheet-actions .btn')].map((b) => b.childNodes[0].textContent.trim()), talk: [...s.querySelectorAll('.sheet-after .talk > button b')].map((b) => b.textContent)}; });
        const fermer = (q) => q.evaluate(() => { const b = document.querySelector('#sheet .sheet-close'); if (b) b.click(); });
        const q = await pageWith({grokOff: true}, '#agenda'); await q.waitForTimeout(1500);
        await q.evaluate(() => { const d = document.querySelector('#view details.lg-fold'); if (d) d.open = true; }); await q.waitForTimeout(300);
        const vue = await q.evaluate(() => ({t: document.getElementById('view').innerText, lg: [...document.querySelectorAll('#view .cal-legend .lg-t')].map((x) => x.textContent), puces: [...document.querySelectorAll('#view .cal-legend .lg-row')][1] ? [...[...document.querySelectorAll('#view .cal-legend .lg-row')][1].querySelectorAll('.lg-chip span:not(.mg-ic)')].map((x) => x.textContent) : []}));
        ok('0.93 : Agenda, Grok arrêté : plus aucun nom de bot ni « Un bot s’en occupe » dans la vue ; la légende dit « Fait par tes assistants » avec une seule ligne (plus les sept bots)',
          !BOTS_RE.test(vue.t) && !VIEUX.test(vue.t) && vue.lg.includes('Fait par tes assistants, rien à faire pour toi') && !vue.lg.some((x) => /un bot/i.test(x)) && vue.puces.length === 1 && /^OpenBot, Nod, Hermes du portail : /.test(vue.puces[0]), JSON.stringify({noms: (vue.t.match(BOTS_RE) || [])[0], lg: vue.lg, puces: vue.puces}));
        await q.evaluate(() => [...document.querySelectorAll('#view .cal-legend .lg-row')][1].querySelector('.lg-chip').click()); await q.waitForTimeout(500);
        const filtre = await q.evaluate(() => ({on: (document.querySelector('#view .lg-on') || {}).textContent, hits: document.querySelectorAll('#view .mg-d.is-hit').length, n: +(([...document.querySelectorAll('#view .cal-legend .lg-row')][1].querySelector('.lg-chip b') || {}).textContent || 0)}));
        await q.evaluate(() => [...document.querySelectorAll('#view .cal-legend .lg-row')][1].querySelector('.lg-chip').click()); await q.waitForTimeout(400);
        ok('0.93 : Agenda, Grok arrêté : la ligne « tes assistants » de la légende surligne les jours de ce qu’il suit (« Filtre : tes assistants »)', filtre.on === 'Filtre : tes assistants' && (filtre.n === 0 ? filtre.hits === 0 : filtre.hits >= 1), JSON.stringify(filtre));
        /* la feuille d'un jour : avatar de JARVIS, « Écrire à OpenBot », « Voir Travail » ; à côté d'un prix suivi : « Nod suit » */
        const aOffre = await jourDe(q, /Fin de l'offre de lancement/), fo = await feuille(q);
        ok('0.93 : Agenda, Grok arrêté : la feuille d’un jour montre l’avatar de JARVIS (plus Chronos), « Écrire à OpenBot » (plus « Écrire à Chronos par le Canal »), « Voir Travail » pour le CRA et les notes de frais ; à côté de l’offre que suivait Kairos : « Nod suit »',
          aOffre && /chr-claude/.test(fo.avatar) && !/chr-medusa/.test(fo.avatar) && fo.talk.join() === 'Discuter avec Claude,Écrire à OpenBot,Voir Travail' && !BOTS_RE.test(fo.t) && !VIEUX.test(fo.t) && fo.lignes.some((l) => /Fin de l'offre de lancement/.test(l[0]) && l[1] === 'Nod suit'), JSON.stringify({...fo, t: fo.t.slice(0, 200)}));
        /* la fiche de cette échéance, ouverte depuis la feuille du jour */
        await q.evaluate(() => [...document.querySelectorAll('#sheet .day-list button.dl-row')].find((r) => /Fin de l'offre de lancement/.test(r.textContent)).click()); await q.waitForTimeout(900);
        const fe = await q.evaluate(() => { const s = document.getElementById('sheet'), d = s.querySelector('details.sheet-det'); if (d) d.open = true; const hd = s.querySelector('.sheet-head .chr'); return {t: s.innerText, avatar: hd ? hd.className : '', talk: [...s.querySelectorAll('.sheet-after .talk > button b')].map((b) => b.textContent)}; });
        ok('0.93 : Agenda, Grok arrêté : la fiche d’une échéance que suivait Kairos : avatar de JARVIS, « Suivi par : Nod », « Écrire à OpenBot », plus de « Confier à un autre bot »',
          /chr-claude/.test(fe.avatar) && /suivi par\s*Nod\b/i.test(fe.t) && fe.talk.join() === 'Discuter avec Claude,Écrire à OpenBot' && !BOTS_RE.test(fe.t) && !VIEUX.test(fe.t), JSON.stringify({...fe, t: fe.t.slice(0, 300)}));
        /* « Écrire à OpenBot » depuis la fiche : une ligne pour OpenBot dans le Canal, le sujet de la fiche en Objet, sans sonnette */
        await q.evaluate(() => [...document.querySelectorAll('#sheet .sheet-after .talk > button')].find((b) => /Écrire à OpenBot/.test(b.textContent)).click()); await q.waitForTimeout(700);
        const eh = await q.evaluate(() => { const s = document.getElementById('sheet'), hd = s.querySelector('.sheet-head .chr'); return {titre: s.querySelector('.sheet-title').textContent, avatar: hd ? hd.className : ''}; });
        await q.evaluate(() => [...document.querySelectorAll('#sheet .sheet-actions .btn')].find((x) => /^Écrire/.test(x.textContent)).click()); await q.waitForTimeout(500);
        const avantE = await q.evaluate(() => ({canal: window.__G.Canal.length, sends: (window.__calls || []).filter((c) => c.tool === 'send_message').length}));
        await q.evaluate(() => { const t = document.querySelector('#sheet .sheet-pick textarea'); t.value = 'Garde un œil dessus.'; t.closest('form').requestSubmit(); }); await q.waitForTimeout(6800);
        const apresE = await q.evaluate(() => ({l: window.__G.Canal[window.__G.Canal.length - 1] || [], canal: window.__G.Canal.length, sends: (window.__calls || []).filter((c) => c.tool === 'send_message').length}));
        ok('0.93 : Agenda, Grok arrêté : « Écrire à OpenBot » depuis une fiche écrit une ligne pour OpenBot dans le Canal (le sujet de la fiche dans le message et dans l’Objet), sans sonnette',
          eh.titre === 'Écrire à OpenBot' && /chr-openbot/.test(eh.avatar) && apresE.canal === avantE.canal + 1 && apresE.l[1] === 'Rabie' && apresE.l[2] === 'OpenBot' && /À propos de « Fin de l'offre de lancement » : Garde un œil dessus\./.test(apresE.l[4]) && apresE.l[7] === "Fin de l'offre de lancement" && apresE.sends === avantE.sends, JSON.stringify([eh, apresE]));
        await fermer(q); await q.waitForTimeout(500);
        /* le CRA : « Hermes du portail · voir Travail » dans la feuille du jour, « Voir Travail » en tête de la fiche */
        const aCra = await jourDe(q, /CRA client de la semaine/), fc = await feuille(q);
        await q.evaluate(() => [...document.querySelectorAll('#sheet .day-list button.dl-row')].find((r) => /CRA client de la semaine/.test(r.textContent)).click()); await q.waitForTimeout(900);
        const fcra = await q.evaluate(() => { const s = document.getElementById('sheet'), d = s.querySelector('details.sheet-det'); if (d) d.open = true; const hd = s.querySelector('.sheet-head .chr'); return {t: s.innerText, avatar: hd ? hd.className : '', kicker: s.querySelector('.sheet-kicker').textContent, mains: [...s.querySelectorAll('.sheet-actions .sa-main .btn')].map((b) => [b.childNodes[0].textContent.trim(), b.classList.contains('main')]), talk: [...s.querySelectorAll('.sheet-after .talk > button b')].map((b) => b.textContent)}; });
        ok('0.93 : Agenda, Grok arrêté : le CRA que faisait Chronos : « Hermes du portail · voir Travail » dans la feuille du jour ; sa fiche dit « Hermes du portail s’en occupe », « Suivi par : Hermes du portail (espace Travail) », avec « Voir Travail » en action principale',
          aCra && fc.lignes.some((l) => /CRA client de la semaine/.test(l[0]) && l[1] === 'Hermes du portail · voir Travail') && /chr-hermes/.test(fcra.avatar) && /^Hermes du portail s'en occupe · /i.test(fcra.kicker) && /suivi par\s*Hermes du portail \(espace Travail\)/i.test(fcra.t) && fcra.mains[0][0] === 'Voir Travail' && fcra.mains[0][1] && fcra.mains.filter((m) => m[1]).length === 1
          && fcra.talk.join() === 'Discuter avec Claude,Écrire à OpenBot,Voir Travail' && !BOTS_RE.test(fcra.t) && !VIEUX.test(fcra.t), JSON.stringify({l: fc.lignes, ...fcra, t: fcra.t.slice(0, 200)}));
        await q.evaluate(() => [...document.querySelectorAll('#sheet .sheet-actions .btn')].find((x) => /^Voir Travail/.test(x.textContent)).click()); await q.waitForTimeout(900);
        ok('0.93 : Agenda, Grok arrêté : « Voir Travail » ferme la fiche et ouvre l’espace Travail', await q.evaluate(() => location.hash === '#travail' && document.getElementById('sheet').hidden), await q.evaluate(() => location.hash));
        await q.evaluate(() => { location.hash = '#agenda'; }); await q.waitForTimeout(900);
        /* un événement de son agenda : avatar de JARVIS, « Écrire à OpenBot » (plus « Écrire à Iris ») */
        const aEv = await jourDe(q, /Dentiste/);
        await q.evaluate(() => [...document.querySelectorAll('#sheet .day-list button.dl-row')].find((r) => /Dentiste/.test(r.textContent)).click()); await q.waitForTimeout(900);
        const fev = await q.evaluate(() => { const s = document.getElementById('sheet'), hd = s.querySelector('.sheet-head .chr'); return {t: s.innerText, avatar: hd ? hd.className : '', talk: [...s.querySelectorAll('.sheet-after .talk > button b')].map((b) => b.textContent)}; });
        ok('0.93 : Agenda, Grok arrêté : la fiche d’un événement : avatar de JARVIS, « Écrire à OpenBot » (plus « Écrire à Iris par le Canal »)', aEv && /chr-claude/.test(fev.avatar) && fev.talk.join() === 'Discuter avec Claude,Écrire à OpenBot' && !/Écrire à Iris/.test(fev.t) && !VIEUX.test(fev.t), JSON.stringify({...fev, t: fev.t.slice(0, 200)}));
        await q.context().close();
        /* tant que Grok n'est pas arrêté, l'ancien affichage reste */
        const q0 = await page('#agenda'); await q0.waitForTimeout(800);
        await q0.evaluate(() => { const d = document.querySelector('#view details.lg-fold'); if (d) d.open = true; }); await q0.waitForTimeout(300);
        const lg0 = await q0.evaluate(() => ({lg: [...document.querySelectorAll('#view .cal-legend .lg-t')].map((x) => x.textContent), puces: [...document.querySelectorAll('#view .cal-legend .lg-row')][1].querySelectorAll('.lg-chip').length}));
        const a0 = await jourDe(q0, /Fin de l'offre de lancement/), f0 = await feuille(q0);
        ok('0.93 : Agenda, Grok en service : rien ne change (avatar de Chronos, « Écrire à Chronos » par le Canal, « Kairos » à côté de l’offre, la légende des sept bots)',
          a0 && /chr-medusa/.test(f0.avatar) && f0.talk.join() === 'Discuter avec Claude,Écrire à Chronos' && /par le Canal, réponse à son passage/.test(f0.t) && f0.lignes.some((l) => /Fin de l'offre de lancement/.test(l[0]) && l[1] === 'Kairos') && lg0.lg.includes('Fait par un bot, rien à faire pour toi') && lg0.puces === 7, JSON.stringify({...f0, t: f0.t.slice(0, 160), lg0}));
        await q0.context().close(); }
    });
    await seg(83, async () => {
      /* 3. Pour moi : une seule carte par sujet lié */
      { const base0 = await (async () => { const z = await page('#demandes'); await z.waitForTimeout(800); const n = await z.evaluate(() => +document.querySelector('.tab[data-tab="demandes"] .badge').textContent); await z.context().close(); return n; })();
        const q = await pageWith({sujets: true}, '#demandes'); await q.waitForTimeout(1500);
        const cartes = () => q.evaluate(() => [...document.querySelectorAll('#view .pm-card')].map((c) => ({t: c.querySelector('.pm-title').textContent, de: (c.querySelector('.pm-sj-de') || {}).textContent || '', sec: (c.closest('.pm-sec') || {}).id, pill: (c.querySelector('.pm-head .pill') || {}).textContent || '', sujet: c.dataset.sujet || '', n: +(c.dataset.n || 0), lies: [...c.querySelectorAll('.pm-lie')].map((l) => [l.querySelector('b').textContent, l.querySelector('small').textContent, l.classList.contains('is-urgent')]), titreLies: (c.querySelector('.pm-lies-t') || {}).textContent || ''})));
        const C1 = await cartes(), de = (re) => C1.filter((c) => re.test(c.t) || re.test(c.de) || c.lies.some((l) => re.test(l[0])));
        const sin = de(/Sinistre inondations|Devis du plombier|Relancer l'assureur|Passage de l'expert/);
        const brSin = await q.evaluate(() => [...document.querySelectorAll('#view .draft-card')].filter((c) => /Déclaration de sinistre/.test(c.textContent)).length);
        ok('0.93 : Pour moi : le sinistre tient en une seule carte, au nom du dossier : la demande la plus urgente en tête (« Devis du plombier », venue du Canal, liée par son Objet), et dedans la demande du dossier, le brouillon prêt (lié par les mots de son objet : plus de carte « Brouillon prêt » à part) et ses deux échéances (liées par le nom entre parenthèses)',
          sin.length === 1 && brSin === 0 && sin[0].t === 'Sinistre inondations (appartement)' && sin[0].de === 'Devis du plombier' && sin[0].sujet === 'Sinistre inondations (appartement)' && sin[0].n === 5 && sin[0].titreLies === 'Aussi dans ce sujet · 4'
          && sin[0].lies.map((l) => l[0]).join(' | ') === "Déclarer le sinistre à l'assureur depuis son appli | Déclaration de sinistre : inondations dans l'appartement | Relancer l'assureur (Sinistre inondations) | Passage de l'expert (sinistre inondations)" && /^À faire · Iris/.test(sin[0].lies[0][1])
          && sin[0].lies[1][1] === 'Brouillon prêt · à sinistres@assureur.example' && /^À faire par toi · demain$/.test(sin[0].lies[2][1]), JSON.stringify([sin, brSin]));
        ok('0.93 : Pour moi : la plus urgente décide de la place et de la couleur : la carte est sous « À décider » (la question du devis) et sa pastille dit « Dans 1 j » (la relance de demain, avant le devis à 2 jours), ligne en ambre',
          sin.length === 1 && sin[0].sec === 'pm-dec' && sin[0].pill === 'Dans 1 j' && sin[0].lies[2][2] === true && sin[0].lies[3][2] === false, JSON.stringify(sin[0] && [sin[0].sec, sin[0].pill, sin[0].lies.map((l) => l[2])]));
        /* un sujet sans demande : deux brouillons et une échéance d'un dossier qui attend quelqu'un d'autre ; une réponse reçue et l'échéance de son dossier */
        const sans = await q.evaluate(() => { const lies = (c) => [...c.querySelectorAll('.pm-lie')].map((l) => [l.querySelector('b').textContent, l.querySelector('small').textContent]);
          const br = [...document.querySelectorAll('#view .draft-card')].filter((c) => /caution|recours/i.test(c.textContent)), rp = [...document.querySelectorAll('#view .card.item')].filter((c) => /Réponse reçue/.test((c.querySelector('.item-bot') || {}).textContent || '') && /Dégât des eaux/.test(c.textContent));
          return {br: br.map((c) => ({sujet: c.dataset.sujet || '', nom: (c.querySelector('.pm-sj-nom') || {}).textContent || '', t: c.querySelector('.item-title').textContent, lies: lies(c), boutons: [...c.querySelectorAll('.row-actions .btn')].length})), rp: rp.map((c) => ({sujet: c.dataset.sujet || '', lies: lies(c), boutons: [...c.querySelectorAll('.row-actions .btn, .row-actions a')].length}))}; });
        ok('0.93 : Pour moi : un sujet sans demande tient aussi en une carte : les deux brouillons du dossier « Remboursement de la caution » (l’un lié par son objet, l’autre par le début de son texte) et son échéance sous le premier brouillon, qui garde ses boutons et porte le nom du dossier',
          sans.br.length === 1 && sans.br[0].sujet === 'Remboursement de la caution (ancien logement)' && sans.br[0].nom === 'Remboursement de la caution (ancien logement)' && sans.br[0].boutons >= 1 && sans.br[0].lies.length === 2 && sans.br[0].lies[0][1] === 'Brouillon prêt · à bailleur@delta.example'
          && [sans.br[0].t, sans.br[0].lies[0][0]].sort().join(' | ') === 'Dernier courrier avant recours | Relance : remboursement de la caution' && sans.br[0].lies[1][0] === 'Point sur le remboursement de la caution', JSON.stringify(sans.br));
        ok('0.93 : Pour moi : la réponse reçue sur le dossier « Dégât des eaux » porte l’échéance de ce dossier (« Passage de l’expert (Dégât des eaux) »), dans la même carte, avec ses boutons',
          sans.rp.length === 1 && sans.rp[0].sujet === 'Dégât des eaux' && sans.rp[0].lies.length === 1 && sans.rp[0].lies[0][0] === "Passage de l'expert (Dégât des eaux)" && sans.rp[0].boutons >= 1, JSON.stringify(sans.rp));
        const exp = de(/Prestimo/);
        ok('0.93 : Pour moi : le rachat de crédit tient en une seule carte, même si le dossier attend quelqu’un d’autre : deux demandes du Canal (un nom raccourci entre parenthèses, « (rachat Prestimo) », et les mêmes mots que le dossier) et l’échéance de l’offre',
          exp.length === 1 && exp[0].t === 'Rachat du crédit Prestimo (organisme Alpha)' && exp[0].de === 'Offre de prêt Gamma (rachat Prestimo)' && exp[0].n === 3 && exp[0].lies.map((l) => l[0]).join(' | ') === "Pièces pour le rachat du crédit Prestimo | Fin de l'offre de prêt Gamma (rachat Prestimo)" && exp[0].pill === 'Dans 3 j', JSON.stringify(exp));
        const ass = C1.filter((c) => /ssurance/.test(c.t));
        ok('0.93 : Pour moi : les faux amis restent séparés : « Assurance habitation », « Assurance auto » et « Attestation d’assurance » font trois cartes ; le renouvellement de l’assurance auto ne va qu’avec elle ; « Assurance : point annuel » ne va avec aucune',
          ass.map((c) => c.t).sort().join(' | ') === "Assurance auto | Assurance habitation | Attestation d'assurance" && ass.find((c) => c.t === 'Assurance auto').lies.map((l) => l[0]).join() === "Renouvellement de l'assurance auto" && ass.find((c) => c.t === 'Assurance habitation').lies.length === 0
          && !C1.some((c) => c.lies.some((l) => /point annuel/.test(l[0]))) && ass.every((c) => !c.de), JSON.stringify(ass.map((c) => [c.t, c.lies.map((l) => l[0])])));
        /* les comptes : la pastille compte les sujets ; un filtre compte ce qu'il montre */
        const cpt = await q.evaluate(() => { const n = (f) => +((document.querySelector('#view .ux-seg [data-f="' + f + '"] b') || {}).textContent || 0); return {badge: +document.querySelector('.tab[data-tab="demandes"] .badge').textContent, entete: (document.querySelector('#status .st.is-demande') || {}).textContent || '', dec: n('decider'), faire: n('faire')}; });
        await q.evaluate(() => document.querySelector('#view .ux-seg [data-f="decider"]').click()); await q.waitForTimeout(500);
        const vusDec = await q.evaluate(() => ['pm-dec', 'pm-cra', 'pm-jours'].reduce((s, id) => { const x = document.getElementById(id); return s + (x && !x.hidden ? x.querySelectorAll(id === 'pm-jours' ? '.jours-card' : id === 'pm-cra' ? '.cra-card' : '.pm-list > *').length : 0); }, 0));
        await q.evaluate(() => document.querySelector('#view .ux-seg [data-f="tout"]').click()); await q.waitForTimeout(500);
        ok('0.93 : Pour moi : le compte « pour toi » compte les sujets (7 demandes et 3 brouillons de plus, dont 2 demandes et 2 brouillons rangés dans la carte de leur sujet : + 6), le même dans l’en-tête et la pastille ; le filtre « Décider » compte ce qu’il montre',
          cpt.badge === base0 + 6 && new RegExp('^\\s*' + cpt.badge + ' pour toi').test(cpt.entete) && cpt.dec === vusDec && cpt.dec > 0, JSON.stringify({base0, ...cpt, vusDec}));
        /* chaque élément garde sa feuille et ses actions */
        await q.evaluate(() => [...document.querySelectorAll('#view .pm-sujet[data-sujet^="Sinistre"] .pm-lie')].find((l) => /Déclarer le sinistre/.test(l.textContent)).click()); await q.waitForTimeout(900);
        const fd = await q.evaluate(() => { const s = document.getElementById('sheet'); return {ouvert: !s.hidden, titre: s.querySelector('.sheet-title').textContent, actions: [...s.querySelectorAll('.sheet-actions .btn')].map((b) => b.childNodes[0].textContent.trim()), lies: [...s.querySelectorAll('.pm-lie b')].map((b) => b.textContent)}; });
        await q.evaluate(() => document.querySelector('#sheet .sheet-close').click()); await q.waitForTimeout(500);
        await q.evaluate(() => [...document.querySelectorAll('#view .pm-sujet[data-sujet^="Sinistre"] .pm-lie')].find((l) => /Relancer l'assureur/.test(l.textContent)).click()); await q.waitForTimeout(900);
        const fe2 = await q.evaluate(() => { const s = document.getElementById('sheet'); return {titre: s.querySelector('.sheet-title').textContent, actions: [...s.querySelectorAll('.sheet-actions .btn')].map((b) => b.childNodes[0].textContent.trim())}; });
        await q.evaluate(() => document.querySelector('#sheet .sheet-close').click()); await q.waitForTimeout(500);
        await q.evaluate(() => [...document.querySelectorAll('#view .pm-sujet[data-sujet^="Sinistre"] .pm-lie')].find((l) => /Déclaration de sinistre/.test(l.textContent)).click()); await q.waitForTimeout(900);
        const fb = await q.evaluate(() => { const s = document.getElementById('sheet'); return {titre: s.querySelector('.sheet-title').textContent, kicker: s.querySelector('.sheet-kicker').textContent, actions: [...s.querySelectorAll('.sheet-actions .btn')].map((b) => b.childNodes[0].textContent.trim())}; });
        await q.evaluate(() => document.querySelector('#sheet .sheet-close').click()); await q.waitForTimeout(500);
        ok('0.93 : Pour moi : le brouillon rangé dans la carte s’ouvre sur sa feuille de brouillon (relire, envoyer)', /Déclaration de sinistre/.test(fb.titre) && /^Brouillon/.test(fb.kicker) && fb.actions.length >= 1, JSON.stringify(fb));
        ok('0.93 : Pour moi : un élément rangé dans la carte s’ouvre sur sa propre feuille, avec ses actions : la demande du dossier (ses réponses, et les autres éléments du sujet dessous), l’échéance (« C’est fait », « Reporter »)',
          fd.ouvert && fd.titre === 'Sinistre inondations (appartement)' && fd.actions.length >= 2 && fd.lies.join(' | ') === "Devis du plombier | Déclaration de sinistre : inondations dans l'appartement | Relancer l'assureur (Sinistre inondations) | Passage de l'expert (sinistre inondations)"
          && fe2.titre === "Relancer l'assureur (Sinistre inondations)" && fe2.actions.includes("C'est fait") && fe2.actions.includes('Reporter'), JSON.stringify([fd, fe2]));
        /* une notification « #voir-<ligne> » ouvre toujours le bon élément, même rangé dans la carte d'un autre */
        const rangs = await q.evaluate(() => ({pieces: window.__G.Canal.findIndex((r) => r[3] === 'Pièces pour le rachat du crédit Prestimo') + 1, devis: window.__G.Canal.findIndex((r) => r[3] === 'Devis du plombier') + 1}));
        await q.evaluate((r) => { location.hash = '#voir-' + r; }, rangs.pieces); await q.waitForTimeout(2500);
        const v1 = await q.evaluate(() => { const s = document.getElementById('sheet'); return {ouvert: !s.hidden, titre: (s.querySelector('.sheet-title') || {}).textContent, actions: s.querySelectorAll('.sheet-actions .btn').length}; });
        await q.evaluate(() => { const b = document.querySelector('#sheet .sheet-close'); if (b) b.click(); }); await q.waitForTimeout(500);
        await q.evaluate((r) => { location.hash = '#voir-' + r; }, rangs.devis); await q.waitForTimeout(2500);
        const v2 = await q.evaluate(() => { const s = document.getElementById('sheet'); return {ouvert: !s.hidden, titre: (s.querySelector('.sheet-title') || {}).textContent}; });
        await q.evaluate(() => { const b = document.querySelector('#sheet .sheet-close'); if (b) b.click(); }); await q.waitForTimeout(500);
        ok('0.93 : Pour moi : « #voir-<ligne> » ouvre le bon élément : la demande « Pièces… » rangée dans la carte du rachat, et « Devis du plombier » en tête de la carte du sinistre',
          rangs.pieces > 1 && rangs.devis > 1 && v1.ouvert && v1.titre === 'Pièces pour le rachat du crédit Prestimo' && v1.actions >= 1 && v2.ouvert && v2.titre === 'Devis du plombier', JSON.stringify([rangs, v1, v2]));
        /* « une par une » : chaque élément y passe, un à un (rien n'est rangé) */
        const nAv = (await cartes()).length;
        await q.evaluate(() => document.getElementById('fc-start').click()); await q.waitForTimeout(700);
        const fcn = await q.evaluate(() => ({compte: (document.querySelector('.fc-count') || {}).textContent || '', lies: document.querySelectorAll('#view .pm-lies').length}));
        await q.evaluate(() => document.querySelector('.fc-close').click()); await q.waitForTimeout(600);
        ok('0.93 : Pour moi : « Traiter une par une » passe chaque élément un à un (les deux demandes rangées y sont, sans liste « Aussi dans ce sujet ») ; au retour, les cartes par sujet reviennent',
          /^1 sur \d+$/.test(fcn.compte) && fcn.lies === 0 && (await cartes()).length === nAv && (await cartes()).filter((c) => c.sujet).length >= 3, JSON.stringify(fcn));
        /* l'accueil : un sujet n'y est qu'une fois, et le même compte */
        await q.evaluate(() => { location.hash = ''; }); await q.waitForTimeout(1500);
        /* le chiffre de l'accueil compte jusqu'à sa valeur (0.55.0) : attendre qu'il y soit, pas un délai fixe (lu trop tôt : « 5 », « 14 » pour 23) */
        await q.waitForFunction((n) => ((document.querySelector('.hud-ro.q-bl b') || {}).textContent || '').startsWith(String(n)), cpt.badge, {timeout: 8000}).catch(() => {});
        const acc = await q.evaluate(() => ({t: document.getElementById('view').innerText, hud: (document.querySelector('.hud-ro.q-bl b') || {}).textContent || ''}));
        ok('0.93 : accueil : le même compte « pour toi » que la pastille ; un sujet n’y est pas deux fois', acc.hud.startsWith(String(cpt.badge)) && (acc.t.match(/Devis du plombier|Déclarer le sinistre/g) || []).length <= 1 && (acc.t.match(/Offre de prêt Gamma|Pièces pour le rachat/g) || []).length <= 1, JSON.stringify([acc.hud, cpt.badge]));
        /* la règle seule (noms inventés) */
        const regle = await q.evaluate(() => { const L = window.__sujets93.lier, D = ['Sinistre inondations (appartement)', 'Rachat du crédit Prestimo (organisme Alpha)', 'Assurance habitation', 'Assurance auto'], N = ['Naturalisation (Alice)', 'Naturalisation (Bob)'], F = ['Fermeture du compte Alpha (02/01)', 'Garde pendant la fermeture de la crèche du 15 au 19/02'];
          return {objet: L('Question', 'Sinistre inondations (appartement)', D), objetSans: L('Question', 'sinistre INONDATIONS', D), paren: L('Relancer l’assureur (Sinistre inondations)', '', D), court: L('Fin de l’offre de prêt Gamma (rachat Prestimo)', '', D), guill: L('Représenter le dossier « Assurance auto »', '', D), message: L('Info', '', D, 'Choix pour « Assurance habitation » : la formule de base (voir assurance auto)'),
            mots: L('Pièces pour le rachat du crédit Prestimo', '', D), inverse: L('Inondations appartement', '', D), seul: L('Assurance', '', D), communs: L('Dossier assurance : relance et rappel', '', D), voisin: L('Attestation d’assurance', '', D), bon: L('Renouvellement de l’assurance auto', '', D), heure: L('Rendez-vous (14h30)', '', D), rien: L('Rendez-vous notaire', '', D),
            natVague: L('Naturalisation', '', N), natQui: L('Test de langue pour la naturalisation de Bob', '', N), natNom: L('Représenter le dossier « Naturalisation (Alice) »', '', N), natPar: L('Rendez-vous en préfecture (naturalisation)', '', N),
            ferm: L('Fermeture de la crèche du 21 au 25/12', '', F), fermBon: L('Fermeture du compte Alpha : vider le compte avant', '', F), gardeAutre: L('Garde pendant la fermeture de la crèche du 12 au 16/04', '', F), gardeMeme: L('Qui garde ? Garde pendant la fermeture de la crèche (du 15 au 19/02)', '', F), vides: window.__sujets93.mots('Relance du dossier : rappel de la demande, 3e point'), sens: window.__sujets93.mots('Rachat du crédit Prestimo (organisme Alpha) du 12/03')}; });
        ok('0.93 : la règle : lien explicite d’abord (l’Objet du Canal, le nom entre parenthèses ou entre « », avec ou sans la parenthèse du dossier ; dans un message, seulement entre « »), puis un nom raccourci entre parenthèses, puis les mêmes mots significatifs',
          regle.objet === 'Sinistre inondations (appartement)' && regle.objetSans === 'Sinistre inondations (appartement)' && regle.paren === 'Sinistre inondations (appartement)' && regle.court === 'Rachat du crédit Prestimo (organisme Alpha)' && regle.guill === 'Assurance auto' && regle.message === 'Assurance habitation'
          && regle.mots === 'Rachat du crédit Prestimo (organisme Alpha)' && regle.bon === 'Assurance auto' && regle.natQui === 'Naturalisation (Bob)' && regle.natNom === 'Naturalisation (Alice)' && regle.fermBon === 'Fermeture du compte Alpha (02/01)' && regle.gardeMeme === 'Garde pendant la fermeture de la crèche du 15 au 19/02', JSON.stringify(regle));
        ok('0.93 : la règle, faux amis : dans le doute, rien n’est réuni (un mot commun à deux dossiers, « assurance » seul, un mot trop commun des suivis, un libellé plus court que le nom du dossier, deux dossiers au même nom à une parenthèse près, une fermeture qui n’est pas celle du dossier, la même garde à d’autres dates, une heure entre parenthèses)',
          regle.seul === null && regle.communs === null && regle.voisin === null && regle.inverse === null && regle.heure === null && regle.rien === null && regle.natVague === null && regle.natPar === null && regle.ferm === null && regle.gardeAutre === null && regle.vides.length === 0 && regle.sens.join() === 'rachat,credit,prestimo,organisme,alpha', JSON.stringify(regle));
        await q.context().close();
        /* Grok arrêté : la carte du sujet (une question qu'Hermes a écrite dans le Canal : elle garde son auteur) ; ses lignes reprises d'un bot disent OpenBot (0.158.0) */
        const g = await pageWith({sujets: true, grokOff: true}, '#demandes'); await g.waitForTimeout(2500);
        const sg = await g.evaluate(() => { const c = document.querySelector('#view .pm-sujet[data-sujet^="Sinistre"]'); return c ? {who: c.querySelector('.pm-who').textContent, lies: [...c.querySelectorAll('.pm-lie small')].map((x) => x.textContent), n: document.querySelectorAll('#view .pm-sujet[data-sujet^="Sinistre"]').length} : null; });
        ok('0.93 : Pour moi, Grok arrêté : la carte du sujet garde l’auteur de sa ligne (Hermes) ; ses lignes reprises d’Iris disent OpenBot (0.158.0 ; plus Iris)', !!sg && sg.n === 1 && /^Hermes · /.test(sg.who) && /^À faire · OpenBot/.test(sg.lies[0]) && !sg.lies.some((x) => /Iris/.test(x)), JSON.stringify(sg));
        await g.context().close();
        /* la ligne de Travail du bloc 0.94.0 (réponses aux mails du mois) reste une ligne à part : le regroupement ne la range pas et ne la casse pas */
        const w = await pageWith({sujets: true, reponses: true}, '#demandes'); await w.waitForTimeout(2500);
        const lt = await w.evaluate(() => ({l: [...document.querySelectorAll('#view .pm-travail')].map((x) => ({t: x.firstElementChild.textContent, toi: x.classList.contains('toi'), dans: !!x.closest('.pm-sujet, .pm-card, .pm-lies'), parent: x.parentElement.className})), sin: document.querySelectorAll('#view .pm-sujet[data-sujet^="Sinistre"]').length, sujets: document.querySelectorAll('#view .pm-sujet').length}));
        ok('0.93 : Pour moi : avec les sujets regroupés, la ligne de Travail (0.94.0 : « CRA signé reçu : à rattacher · … ») reste une seule ligne à part, hors de toute carte de sujet',
          lt.l.length === 1 && lt.l[0].toi && lt.l[0].t === 'CRA signé reçu : à rattacher · Réponse à ton mail de prolongation : à lire' && !lt.l[0].dans && lt.sin === 1 && lt.sujets >= 5, JSON.stringify(lt));
        await w.context().close(); }
    });
    await seg(84, async () => {
      /* 0.102.0 : les commandes (la loupe de l'en-tête, sur toutes les pages) : un appui les montre, un appui lance le geste ; un mot les trouve */
      { const c = await pageWith({grokOff: true}, '#agenda'); await c.waitForTimeout(1200);
        await c.click('#gs-btn'); await c.waitForTimeout(350);
        const c1 = await c.evaluate(() => { const L = [...document.querySelectorAll('#gs-res .gs-cmd')], W = innerWidth; return {n: L.length, ids: L.map((x) => x.dataset.cmd), titres: L.slice(0, 3).map((x) => x.querySelector('b').textContent), large: L.every((x) => { const r = x.getBoundingClientRect(); return r.left >= 0 && r.right <= W + 0.5 && r.height >= 44; }),
          ph: document.getElementById('gs-in').placeholder, lab: document.getElementById('gs-btn').getAttribute('aria-label'), routines: L.filter((x) => /^routine-/.test(x.dataset.cmd)).length}; });
        ok('0.102 commandes : la loupe s’ouvre sur les commandes (deux par ligne, dans l’écran, 44 px au moins) : le CRA de la semaine, déposer un papier, l’état des systèmes en tête, une par routine d’Hermes, les réglages',
          c1.n >= 14 && c1.titres.join('|') === 'CRA de la semaine|Déposer un papier|État des systèmes' && c1.large && c1.routines >= 3 && ['tache', 'evenement', 'jours', 'maj', 'notifs', 'memoire', 'mcp', 'reglages'].every((k) => c1.ids.includes(k)) && /commande/.test(c1.ph) && /commande/.test(c1.lab), JSON.stringify(c1));
        await c.click('#gs-res .gs-cmd[data-cmd="depot"]'); await c.waitForTimeout(900);
        const c2 = await c.evaluate(() => ({h: location.hash, ferme: document.getElementById('gsearch').hidden, depot: !!document.querySelector('#view [class*="depot"], #view input[type=file]'), seg: [...document.querySelectorAll('#view .seg button[aria-pressed="true"], #view .seg button.on, #view .seg .is-on')].map((x) => x.textContent.trim()).join()}));
        ok('0.102 commandes : « Déposer un papier » depuis l’Agenda : deux appuis, on est dans Papiers › Déposer, la recherche est refermée', c2.h === '#papiers' && c2.ferme && (c2.depot || /Déposer/.test(c2.seg)), JSON.stringify(c2));
        await c.click('#gs-btn'); await c.waitForTimeout(250); await c.fill('#gs-in', 'santé'); await c.waitForTimeout(300);
        const c3 = await c.evaluate(() => { const s = document.querySelector('#gs-res .gs-grp.gs-c'); return {premier: !!s && s === document.querySelector('#gs-res .gs-grp'), lignes: s ? [...s.querySelectorAll('.gs-row b')].map((x) => x.textContent) : [], compte: (document.querySelector('#gs-res .gs-count') || {}).textContent}; });
        await c.click('#gs-res .gs-row[data-cmd="sante"]'); await c.waitForTimeout(900);
        const c4 = await c.evaluate(() => location.hash);
        ok('0.102 commandes : un mot les trouve, sans les accents (« santé » : « État des systèmes », en premier), et la commande ouvre Réglages sur l’état des systèmes', c3.premier && c3.lignes[0] === 'État des systèmes' && c4 === '#reglages', JSON.stringify([c3, c4]));
        await c.click('#gs-btn'); await c.waitForTimeout(250); await c.fill('#gs-in', 'lancer'); await c.waitForTimeout(300);
        const c5 = await c.evaluate(() => [...document.querySelectorAll('#gs-res .gs-grp.gs-c .gs-row')].map((x) => x.dataset.cmd));
        await c.click('#gs-res .gs-row[data-cmd^="routine-"]'); await c.waitForTimeout(1600);
        const c6 = await c.evaluate(() => ({h: location.hash, feuille: !document.getElementById('sheet').hidden, texte: (document.getElementById('sheet').textContent || '').slice(0, 1500)}));
        ok('0.102 commandes : « lancer » propose les routines d’Hermes ; une routine touchée ouvre sa feuille (lancer maintenant, pause, horaire, historique)', c5.filter((x) => /^routine-/.test(x)).length >= 3 && c6.h === '#equipe' && c6.feuille && /Lancer maintenant/.test(c6.texte), JSON.stringify([c5, c6.h, c6.feuille, c6.texte.slice(0, 120)]));
        await c.context().close(); }
    });
    await seg(85, async () => {
      /* 0.102.0 : l'accueil dans le dégradé de la progression de Travail (cyan → violet) : la couleur d'un hologramme suit sa place ; l'ambre reste à ce qui attend */
      { const q = await pageWith({grokOff: true, sujets: true, reponses: true, sansOrbite: false}, '#accueil', {tot: true});
        const ne = await q.waitForFunction(() => { const c = document.querySelector('.hud-core.nait'); return !!c && /ms$/.test(c.style.getPropertyValue('--nd')); }, null, {timeout: 6000}).then(() => true, () => false); await q.waitForTimeout(3600);
        const a1 = await q.evaluate(() => { const core = document.querySelector('.hud-core'), r0 = core.getBoundingClientRect(), L = [...core.querySelectorAll('.orb-c')].map((c) => { const r = c.getBoundingClientRect(); return {k: c.dataset.k, amb: c.classList.contains('amb'), m: (r.left + r.width / 2 - r0.left) / r0.width, a: c.style.getPropertyValue('--a'), a3: c.style.getPropertyValue('--a3'), op: +c.style.opacity}; });
          const foc = document.querySelector('.orb-foc'), fr = core.querySelector('.orb-c.is-front');
          return {L, deg: !!core.querySelector('svg.orb-an linearGradient#orb-deg') && getComputedStyle(core.querySelector('.orb-an ellipse')).stroke, nait: core.classList.contains('nait'), aura: getComputedStyle(core, '::before').backgroundImage.slice(0, 14), parKey: [...document.styleSheets].some((sh) => { try { return [...sh.cssRules].some((r) => /orb-c\[data-k="TRAVAIL"\]/.test(r.selectorText || '')); } catch (e) { return false; } }),
            focA: foc ? foc.style.getPropertyValue('--a') : '', frontA: fr ? (fr.classList.contains('amb') ? 'var(--warn)' : fr.style.getPropertyValue('--a')) : ''}; });
        const libres = a1.L.filter((x) => !x.amb), rouge = (x) => +String(x.a).split(',')[0], gauche = libres.slice().sort((x, y) => x.m - y.m)[0], droite = libres.slice().sort((x, y) => y.m - x.m)[0];
        ok('0.102 accueil : chaque hologramme prend la couleur de sa place dans le dégradé de Travail (cyan à gauche, violet à droite : plus de couleur propre à chacun), l’ambre reste à ce qui attend ; l’anneau est en dégradé ; une aurore tourne derrière le globe ; la ligne sous le globe suit l’hologramme au point',
          libres.length >= 2 && libres.every((x) => /^\d+,\d+,\d+$/.test(x.a) && /^\d+,\d+,\d+$/.test(x.a3)) && droite.m - gauche.m > 0.15 && rouge(droite) > rouge(gauche) + 15 && a1.L.filter((x) => x.amb).every((x) => !x.a) && /url\(/.test(a1.deg) && a1.aura === 'conic-gradient' && !a1.parKey && a1.focA === a1.frontA && a1.L.every((x) => x.op > 0.3), JSON.stringify(a1));
        ok('0.102 accueil : au lancement de l’app, le globe s’assemble et les hologrammes en sortent, une fois (le trait de lumière est posé à la première ouverture)', ne === true);
        await q.evaluate(() => { location.hash = '#agenda'; }); await q.waitForTimeout(700); await q.evaluate(() => { location.hash = '#accueil'; });
        await q.waitForFunction(() => { const c = [...document.querySelectorAll('.hud-core .orb-c')]; return c.length === 6 && c.every((x) => x.style.opacity !== ''); }, null, {timeout: 9000}).catch(() => {}); await q.waitForTimeout(300);   /* la première image posée (machine chargée : elle peut tarder) */
        const a2 = await q.evaluate(() => { const core = document.querySelector('.hud-core'); return {nait: core.classList.contains('nait'), op: [...core.querySelectorAll('.orb-c')].map((c) => +c.style.opacity)}; });
        ok('0.102 accueil : revenu à l’accueil dans la même session, rien ne rejoue : les hologrammes sont à leur place tout de suite', a2.nait === false && a1.nait === false && a2.op.length === 6 && a2.op.every((x) => x > 0.3), JSON.stringify(a2));
        await q.context().close();
        /* 0.103.0 (son choix au QCM du 28/11/2026 : « 2 Atome ») : l'atome est le mouvement par défaut ; l'orbite d'avant reste derrière « ?orbite=1 » */
        const lireM = (p) => p.evaluate(() => { const core = document.querySelector('.hud-core'), c = [...core.querySelectorAll('.orb-c')]; return {n: c.length, anneaux: [...core.querySelectorAll('svg.orb-an ellipse')].map((e) => e.getAttribute('class')).join(), arc: getComputedStyle(core.querySelector('svg.orb-an path.o3')).display, pos: c.map((x) => x.style.transform).join('|'), front: (core.querySelector('.orb-c.is-front') || {dataset: {}}).dataset.k || ''}; });
        const at = await pageWith({grokOff: true, sujets: true, reponses: true, sansOrbite: false}, '#accueil'); await at.waitForTimeout(2600); const m1 = await lireM(at); await at.waitForTimeout(1200); const m2 = await lireM(at);
        ok('0.103 accueil : par défaut, l’atome (deux anneaux croisés, plus d’arc d’orbite), six hologrammes qui bougent, un au point', m1.n === 6 && m1.anneaux === 'o1,o1' && m1.arc === 'none' && m1.pos !== m2.pos && !!m1.front, JSON.stringify([m1.anneaux, m1.arc, m1.front, m1.pos === m2.pos]));
        await at.context().close();
        const ob = await pageWith({grokOff: true, sujets: true, reponses: true, sansOrbite: false}, '?orbite=1#accueil'); await ob.waitForTimeout(2600); const o1 = await lireM(ob); await ob.waitForTimeout(1200); const o2 = await lireM(ob);
        ok('0.103 accueil : l’orbite d’avant est gardée derrière « ?orbite=1 » (son arc, ses deux ellipses), et tourne', o1.n === 6 && o1.arc !== 'none' && /o2/.test(o1.anneaux) && o1.pos !== o2.pos, JSON.stringify([o1.anneaux, o1.arc, o1.pos === o2.pos]));
        await ob.context().close(); }
    });
    await seg(86, async () => {
      /* 0.107.0 (sa capture du 28/11/2026 : « les blocs dépassent un petit peu à droite, il y a une régression, on aurait dû la voir ») : les cartes
         de Travail, devenues des <article> à la 0.101.0, n'avaient plus box-sizing:border-box (largeur 100 % + marges intérieures). Désormais, dans
         chaque vue, rien ne dépasse de l'écran à droite (hors rangées qui défilent, menus « Plus » fermés, effets centrés). */
      { const p = await page('#accueil'); const dep = {};
        for (const v of ['accueil', 'demandes', 'suivi', 'espaces', 'travail', 'argent', 'papiers', 'equipe', 'nod' /* 0.145.0 */, 'hermes' /* 0.191.0 */, 'agents' /* 0.165.0 */, 'achats', 'jeux' /* 0.136.0 */, 'trafic' /* 0.150.0 */, 'veille-ia' /* 0.140.0 */, 'pages' /* 0.152.0 */, 'sujets' /* 0.185.0 */, 'voyages', 'sorties', 'automatisations', 'reglages', 'menu']) {
          await p.evaluate((v) => { location.hash = '#' + v; }, v); await p.waitForTimeout(500);
          /* 30/11/2026 : plus de délai fixe (machine chargée, la page était mesurée en pleine entrée, décalée de 32 px) : on attend que l'entrée soit finie */
          await p.waitForFunction(() => { const x = document.querySelector('#view .view-in'); return !!x && !document.querySelector('.ux-ghost') && !x.getAnimations().some((a) => a.playState === 'running') && Math.abs(x.getBoundingClientRect().left - document.getElementById('view').getBoundingClientRect().left) < 40 && new DOMMatrixReadOnly(getComputedStyle(x).transform).e === 0; }, null, {timeout: 8000}).catch(() => {});
          await p.waitForTimeout(300);
          const r = await p.evaluate(() => { const W = document.documentElement.clientWidth, out = [], vue = document.getElementById('view');
            const hors = (e) => { for (let x = e.parentElement; x && x !== document.body; x = x.parentElement) { const o = getComputedStyle(x).overflowX; if ((o === 'auto' || o === 'scroll') && x.scrollWidth > x.clientWidth + 1) return true; if (x.tagName === 'DETAILS' && !x.open && !e.closest('summary')) return true;
              if (vue.contains(x) && x !== vue && !x.classList.contains('view-in') && (o === 'hidden' || o === 'clip') && x.getBoundingClientRect().right <= W + 3) return true; }   /* un décor rogné par son propre cadre, lui-même dans l'écran */
              return false; };
            for (const e of document.querySelectorAll('#view *')) { const k = e.getBoundingClientRect(), cs = getComputedStyle(e); if (k.width && k.height && k.right > W + 3 && k.left >= 0 && cs.position !== 'fixed' && cs.visibility !== 'hidden' && !hors(e)) out.push(e.tagName.toLowerCase() + '.' + String(e.className && e.className.baseVal !== undefined ? e.className.baseVal : e.className).trim().split(/\s+/).slice(0, 2).join('.') + ' ' + Math.round(k.left) + '→' + Math.round(k.right) + '/' + W); }
            return [...new Set(out)].slice(0, 6); });
          if (r.length) dep[v] = r; }
        ok('0.107 : dans chaque vue (accueil, Pour moi, Suivi, Espaces, Travail, Argent, Papiers, Équipe, Nod, Achats, Jeux, Trafic, Veille IA, Pages, Voyages, Sorties, Automatisations, Réglages, Menu), aucun bloc ne dépasse de l’écran à droite', !Object.keys(dep).length, JSON.stringify(dep));
        const tc = await p.evaluate(async () => { location.hash = '#travail'; await new Promise((z) => setTimeout(z, 1300)); const W = document.documentElement.clientWidth; return [...document.querySelectorAll('#view .trv-card')].map((c) => { const k = c.getBoundingClientRect(); return [Math.round(k.left), Math.round(W - k.right), getComputedStyle(c).boxSizing]; }); });
        ok('0.107 Travail : chaque carte a la même marge à droite qu’à gauche (elle ne touche plus le bord)', tc.length >= 2 && tc.every((x) => x[2] === 'border-box' && x[0] >= 8 && Math.abs(x[0] - x[1]) <= 2), JSON.stringify(tc));
        await p.context().close(); }
      /* 0.158.0 : les panneaux d'OpenBot (Équipe, Équipe › Routines, la feuille d'une de ses routines) et celui d'Hermes quand il a encore des
         routines (`hermesRoutines`) : rien ne dépasse à droite (Grok arrêté : la vue d'Équipe de la boucle ci-dessus est celle de Grok) */
      { const dep = {}, vu = [], mesure = (q) => q.evaluate(() => { const W = document.documentElement.clientWidth, out = [];
          const hors = (e) => { for (let x = e.parentElement; x && x !== document.body; x = x.parentElement) { const o = getComputedStyle(x).overflowX; if (o === 'auto' || o === 'scroll' || ((o === 'hidden' || o === 'clip') && x.getBoundingClientRect().right <= W + 3)) return true; } return false; };
          for (const e of document.querySelectorAll('#view *, #sheet:not([hidden]) *')) { const k = e.getBoundingClientRect(), cs = getComputedStyle(e); if (k.width && k.height && k.right > W + 3 && k.left >= 0 && cs.position !== 'fixed' && cs.visibility !== 'hidden' && !hors(e)) out.push((e.className && e.className.baseVal === undefined ? String(e.className).split(' ')[0] : e.tagName) + ' ' + Math.round(k.right - W)); }
          return [...new Set(out)].slice(0, 6); });
        for (const [nom, sc, h, sel] of [['equipe', {grokOff: true}, '#equipe', '.hm-openbot'], ['routines', {grokOff: true}, '#automatisations', '#auto-openbot li[data-hr]'], ['hermes', {grokOff: true, hermesRoutines: true}, '#equipe', '#hr-hermes li[data-hr]']]) {
          const q = await pageWith(sc, h); await calme(q); await jusqua(q, () => document.querySelectorAll('#view li[data-hr]').length >= 3);
          await q.addStyleTag({content: '#view *,#view *::before,#view *::after,#sheet *{animation:none!important;transition:none!important}#view .ux-rv{opacity:1!important;transform:none!important}'}); await q.waitForTimeout(200);
          let r = await mesure(q); if (r.length) dep[nom] = r; if (await q.evaluate((x) => !!document.querySelector(x), sel)) vu.push(nom);   /* le panneau mesuré est bien là */
          if (nom === 'equipe') { await q.click('#hr-routines li[data-hr="reveil"]'); await jusqua(q, () => !!document.querySelector('#sheet #ra')); await q.waitForTimeout(500); r = await mesure(q); if (r.length) dep['feuille'] = r; if (await q.evaluate(() => !!document.querySelector('#sheet [data-ra="openbot"]'))) vu.push('feuille'); }
          await q.context().close(); }
        ok('0.158 : Équipe (panneau d’OpenBot), Équipe › Routines, la feuille d’une routine d’OpenBot et le panneau d’Hermes : aucun bloc ne dépasse de l’écran à droite', vu.join() === 'equipe,feuille,routines,hermes' && !Object.keys(dep).length, JSON.stringify([vu, dep])); }
      /* 0.109.0 (sa capture du 28/11/2026, le compte rendu du CRA de la semaine sur douze lignes : « c'est bien de me dire ce qu'il a fait mais trop
         long ; s'il y a des étapes ordonnées faites il les énumère, sinon il indique brièvement que c'est bon ») */
      { const p = await page('#accueil');
        const LONG = 'Les quantités n’ont pas changé : 1 du lundi au vendredi, rien le samedi ni le dimanche. Le total de la ligne est 5.00. J’ai cliqué « Submit » une fois. Le portail a répondu « The Submit was successful ». Je n’ai pas pu relire le tableau d’état après la soumission, car la page de confirmation n’avait plus la grille. État : soumise (message de confirmation du portail) Résultat : soumise';
        const r = await p.evaluate((LONG) => { const f = window.__HM_COURT, g = window.__HM_RENDU; if (!f || !g) return null;
          const a = f(LONG), b = f('1. Quantités vérifiées : 5 jours. 2. « Submit » cliqué une fois. 3. Confirmation du portail reçue. Résultat : soumise'), c = f('Semaine soumise.');
          const n = g(LONG, true); document.body.append(n); const avant = {court: n.querySelector('.hm-court').textContent, plus: n.querySelector('.hm-plus').textContent, cache: n.querySelector('.hm-long').hidden, h: n.getBoundingClientRect().height};
          n.querySelector('.hm-plus').click(); const apres = {cache: n.querySelector('.hm-long').hidden, long: n.querySelector('.hm-long').textContent, plus: n.querySelector('.hm-plus').textContent, h: n.getBoundingClientRect().height};
          const e = g('1. Quantités vérifiées : 5 jours. 2. « Submit » cliqué une fois. 3. Confirmation du portail reçue. Résultat : soumise', true), ko = g(LONG, false); n.remove();
          return {a, b, c, avant, apres, liste: [...e.querySelectorAll('ol.hm-etapes li')].map((x) => x.textContent), koEntier: !ko.querySelector('.hm-plus') && ko.textContent.includes('la grille')}; }, LONG);
        ok('0.109 compte rendu d’Hermes : un long récit réussi tient en une phrase (la première), sans la queue technique « État : … Résultat : … », avec « Tout lire » ; un texte court reste tel quel',
          r && r.a.long === true && r.a.court === 'Les quantités n’ont pas changé : 1 du lundi au vendredi, rien le samedi ni le dimanche.' && !r.a.etapes.length && r.c.long === false && r.c.court === 'Semaine soumise.' && r.avant.court === r.a.court && r.avant.plus === 'Tout lire' && r.avant.cache === true, JSON.stringify(r && [r.a, r.c, r.avant]));
        ok('0.109 compte rendu d’Hermes : des étapes numérotées sont rendues en liste ordonnée (trois lignes courtes) ; « Tout lire » déplie le texte entier et se referme ; un échec reste entier, jamais replié',
          r && r.b.etapes.length === 3 && r.liste.length === 3 && r.liste[1] === '« Submit » cliqué une fois' && r.apres.cache === false && r.apres.long.includes('la grille') && r.apres.plus === 'Replier' && r.apres.h > r.avant.h && r.koEntier === true, JSON.stringify(r && [r.b, r.liste, r.apres.plus, r.koEntier]));
        await p.context().close(); }
      /* 0.109.0 (sa capture du 28/11/2026 de la liste des routines : « l'affichage des routines est trop fade, il mériterait un revamp afin de
         montrer ce que ça fait, mettre cette page en valeur et indiquer que ce sont les routines web car on a d'autres routines, travail, etc. » ;
         « quand je clique sur une routine je devrais avoir une belle popup plus vivante, animée, chaleureuse, et qui contient aussi le dernier
         résultat de la routine, genre la veille ou le dernier bilan de la semaine ») */
      { const q = await pageWith({grokOff: true}, '#equipe'); await q.waitForSelector('#hr-routines li.hr-li', {timeout: 9000}); await q.waitForTimeout(900);
        const L = await q.evaluate(() => { const pn = document.getElementById('hr-routines'), W = document.documentElement.clientWidth;
          return {titre: pn.querySelector('.panel-h h2').textContent, intro: (pn.querySelector('.hr9-intro') || {}).textContent || '', stats: [...pn.querySelectorAll('.hr9-st')].map((x) => x.textContent),
            cartes: [...pn.querySelectorAll('li.hr-li')].map((x) => ({nom: x.dataset.hr, quoi: (x.querySelector('.hr9-quoi') || {}).textContent || '', anneau: !!x.querySelector('.hr9-orb circle.p'), ic: !!x.querySelector('.hr9-orb .ic svg'), dit: (x.querySelector('.hr9-dit') || {}).textContent || '',
              dans: (x.querySelector('.hr9-dans') || {}).textContent || '', p: x.style.getPropertyValue('--p'), d: Math.round(W - x.getBoundingClientRect().right), g: Math.round(x.getBoundingClientRect().left), anim: getComputedStyle(x).animationName, m: (x.querySelector('.hr-m') || {}).textContent, dp: (x.querySelector('.hr-d') || {}).textContent + '|' + (x.querySelector('.hr-p') || {}).textContent}))}; });
        const c = (n) => L.cartes.find((x) => x.nom === n) || {};
        /* 0.158.0 : ce sont les routines d'OpenBot (veille du matin, réveil, bilan) ; JARVIS tient leur horaire */
        ok('0.109 routines : le titre dit « Routines d’OpenBot » (0.158.0), une phrase dit ce qu’OpenBot fait (veille, réveil, bilan), que JARVIS tient leur horaire et que leur compte rendu arrive aussi dans son app, et renvoie les veilles web vers Nod et les routines de travail (CRA, notes de frais) vers Travail ; un résumé chiffré (routines, réussies, ce qui cloche, la prochaine)',
          L.titre === 'Routines d’OpenBot' && /^Ce qu’OpenBot fait pour toi/.test(L.intro) && /JARVIS tient leur horaire/.test(L.intro) && /app OpenBot/.test(L.intro) && /Nod/.test(L.intro) && /CRA/.test(L.intro) && /notes de frais/.test(L.intro) && /Hermes du portail/.test(L.intro) && /Travail/.test(L.intro) && L.stats.length >= 3 && /^3 routines$/.test(L.stats[0]) && L.stats.some((x) => /réussie/.test(x)) && L.stats.some((x) => /en erreur|en pause/.test(x)) && L.stats.some((x) => /^Prochaine : /.test(x)), JSON.stringify([L.titre, L.intro, L.stats]));
        ok('0.109 routines : chaque carte dit ce que FAIT la routine, porte son anneau (le temps écoulé vers le prochain passage) et son icône ; « dans … » quand un passage est prévu ; sa dernière phrase (« ce qu’elle a fait ») quand elle en a une ; mêmes marges des deux côtés ; les lignes d’avant (horaire, dernier, prochain) sont toujours là',
          L.cartes.length === 3 && L.cartes.every((x) => x.quoi.length > 20 && x.anneau && x.ic && Math.abs(x.d - x.g) <= 2 && x.d >= 8 && x.m && /Dernier passage : .*\|Prochain passage : /.test(x.dp)) && /agenda/i.test(c('veille-du-matin').quoi) && /^dans /.test(c('veille-du-matin').dans) && /%$/.test(c('veille-du-matin').p) && c('veille-du-matin').dit.length > 10 && c('bilan-hebdo').dans === '' && new Set(L.cartes.map((x) => x.quoi)).size === 3, JSON.stringify(L.cartes));
        await q.evaluate(() => document.querySelector('#hr-routines li[data-hr="veille-du-matin"]').click()); await q.waitForSelector('#ra .ra9-hero', {timeout: 6000}).catch(() => {}); await q.waitForTimeout(700);
        const F = (n) => q.evaluate(() => { const s = document.getElementById('sheet'), r = s.querySelector('[data-ra-sec="resultat"]'), W = document.documentElement.clientWidth, t = r && r.querySelector('.ra9-txt');
          return {hero: (s.querySelector('.ra9-hero .ra9-dit') || {}).textContent || '', anneau: !!s.querySelector('.ra9-hero circle.p'), h3: r ? r.querySelector('h3 span').textContent : '', quand: r ? (r.querySelector('.ra9-quand') || {}).textContent || '' : '', paras: t ? t.querySelectorAll('p').length : 0, puces: t ? [...t.querySelectorAll('li')].map((x) => x.textContent) : [], note: r ? (r.querySelector('.ra-note') || {}).textContent || '' : '',
            avantGestes: !!r && !!(r.compareDocumentPosition(s.querySelector('[data-ra="gestes"]')) & 4), deb: s.querySelector('#ra') ? Math.round(s.querySelector('#ra').getBoundingClientRect().right) <= W + 1 : false, hist: s.querySelectorAll('.ra9-pts i').length, tete: Math.round(s.querySelector('.sheet-head').getBoundingClientRect().height), plus: (r && r.querySelector('.hm-plus') || {}).textContent || ''}; });
        const f1 = await F();
        ok('0.109 feuille d’une routine : en tête, l’anneau et une phrase chaleureuse (« Passée …, tout s’est bien passé. Prochain passage … ») ; puis « Dernier résultat », avant les gestes : le rendu complet de son dernier passage, en paragraphes et en puces, daté ; l’historique en pastilles',
          /^Passée .*tout s’est bien passé\. Prochain passage /.test(f1.hero) && f1.anneau && f1.h3 === 'Dernier résultat' && f1.quand.length > 4 && f1.paras >= 1 && f1.puces.length >= 3 && f1.avantGestes && f1.deb && f1.hist >= 5 && f1.tete === 0, JSON.stringify(f1));   /* tete : plus de cadre vide au-dessus du titre */
        await q.evaluate(() => { document.querySelector('#sheet .sheet-close').click(); }); await q.waitForTimeout(500);
        await q.evaluate(() => document.querySelector('#hr-routines li[data-hr="reveil"]').click()); await q.waitForSelector('#ra .ra9-hero', {timeout: 6000}).catch(() => {}); await q.waitForTimeout(700); const f2 = await F();
        await q.evaluate(() => { document.querySelector('#sheet .sheet-close').click(); }); await q.waitForTimeout(500);
        await q.evaluate(() => document.querySelector('#hr-routines li[data-hr="bilan-hebdo"]').click()); await q.waitForSelector('#ra .ra9-hero', {timeout: 6000}).catch(() => {}); await q.waitForTimeout(700); const f3 = await F();
        ok('0.109 feuille : une routine sans rendu gardé montre sa dernière phrase et dit que le résultat complet viendra à son prochain passage ; une routine en pause, jamais passée, le dit sans rien inventer',
          f2.h3 === 'Dernier résultat' && f2.paras >= 1 && /prochain passage/.test(f2.note) && /^En pause/.test(f3.hero) && /s’affichera ici/.test(f3.note) && f3.paras === 0, JSON.stringify([f2, f3]));
        await q.evaluate(() => { document.querySelector('#sheet .sheet-close').click(); }); await q.waitForTimeout(400);
        await q.evaluate(() => document.querySelector('#hr-routines .hr9-intro button[data-vers="travail"]').click()); await q.waitForTimeout(700);
        ok('0.109 routines : « Travail » dans la phrase d’introduction mène à Travail', await q.evaluate(() => location.hash === '#travail'));
        await q.context().close(); }
      /* 0.110.0 (sa demande du 28/11/2026 : « intégrer des parties de la veille du matin, voire les autres veilles, dans ton brief du matin selon la
         pertinence […] celui de JARVIS dans la page d'accueil, et la page d'accueil elle-même ») */
      { const q = await pageWith({grokOff: true, veilles: true}, '#accueil'); await q.waitForSelector('#hud-veille', {timeout: 9000}).catch(() => {}); await q.waitForTimeout(7000);   /* le mot de JARVIS finit de s'écrire */
        const A = await q.evaluate(() => { const c = document.getElementById('hud-veille'), W = document.documentElement.clientWidth, hud = document.querySelector('.hud');
          return {mot: (document.querySelector('.hud-say') || {}).textContent || '', titre: c ? c.querySelector('h2').textContent : '', lignes: c ? [...c.querySelectorAll('.hud-vr')].map((x) => ({nom: x.dataset.vl, t: x.querySelector('b').textContent, quand: (x.querySelector('small') || {}).textContent || '', pts: [...x.querySelectorAll('li')].map((y) => y.textContent), orbe: !!x.querySelector('.hr9-orb circle.p')})) : [],
            apres: !!c && !!hud && !!(hud.compareDocumentPosition(c) & 4), d: c ? Math.round(W - c.getBoundingClientRect().right) : -1, g: c ? Math.round(c.getBoundingClientRect().left) : -1}; });
        ok('0.110 accueil : le mot de JARVIS dit ce que la veille du matin a rendu d’important (ses points « à faire », pas l’agenda) ; sous le globe, « Tes veilles » (0.158.0 ; celles d’OpenBot) : la veille du jour puis le courrier prioritaire, deux points au plus chacune, avec leur anneau et leur heure ; rien d’autre ne remonte ; mêmes marges des deux côtés',
          /Veille de ce matin : Répondre au syndic \(réponse préparée en brouillon\) ; Valider les jours du mois dans JARVIS\.$/.test(A.mot) && !/point d’équipe/.test(A.mot) && A.titre === 'Tes veilles' && A.lignes.map((x) => x.nom).join() === 'veille-du-matin,reveil' && A.lignes[0].t === 'Veille de ce matin' && A.lignes[0].pts.length === 2 && A.lignes[1].pts.length === 1 && /relance du syndic/.test(A.lignes[1].pts[0]) && A.lignes.every((x) => x.orbe && x.quand) && A.apres && A.d >= 8 && Math.abs(A.d - A.g) <= 2, JSON.stringify(A));
        await q.evaluate(() => document.querySelector('#hud-veille .hud-vr[data-vl="veille-du-matin"]').click()); await q.waitForSelector('#ra .ra9-hero', {timeout: 6000}).catch(() => {}); await q.waitForTimeout(500);
        ok('0.110 accueil : une veille touchée ouvre la feuille de sa routine, sur son dernier résultat', await q.evaluate(() => { const r = document.getElementById('ra'); return !!r && r.dataset.raNom === 'veille-du-matin' && !!r.querySelector('[data-ra-sec="resultat"] .ra9-txt li'); }));
        await q.context().close();
        const q2 = await pageWith({grokOff: true}, '#accueil'); await q2.waitForTimeout(6500);
        ok('0.110 accueil : rien de pertinent (pas de veille du jour, aucun signal) : ni bloc ni phrase en plus', await q2.evaluate(() => !document.getElementById('hud-veille') && !/Veille|Prix :|Digest|Sorties :/.test((document.querySelector('.hud-say') || {}).textContent || '') && /OpenBot, Nod et JARVIS font tes routines\.$/.test(document.querySelector('.hud-say').textContent)));
        await q2.context().close(); }
      /* 0.111.0 (son choix au QCM du 28/11/2026 : le sarcasme aussi à l'écrit : accueil, petits textes de l'app) : une pique écrite d'avance,
         APRÈS l'information, jamais sur un sujet sérieux ni sur un message d'erreur ; coupée dans la maquette sauf scénario « humour » */
      { const essai = (p) => p.evaluate(async () => { const P = window.__PIQ; if (!P) return null; const v = document.getElementById('view'), mk = (t) => { const e = document.createElement('p'); e.className = 'empty'; e.textContent = t; v.append(e); return e; };
          const e1 = mk('Aucune sortie prévue.'), e2 = mk('Routines d’Hermes indisponibles : le serveur ne répond pas.'), e3 = mk('Aucun rendez-vous médecin.'); await new Promise((z) => setTimeout(z, 500));
          const lu = (e) => (e.querySelector('.jv-piq') || {textContent: ''}).textContent.trim(), r = {on: P.on(), a1: P.accueil('Rien ne t’attend. Journée libre dans ton agenda. OpenBot, Nod et JARVIS font tes routines.', ''), a2: P.accueil('3 décisions t’attendent.', 'Dentiste'), a3: P.accueil('3 décisions t’attendent, dont 1 urgente.', ''), a4: P.accueil('2 décisions t’attendent. 1 rendez-vous aujourd’hui.', 'Point d’équipe'),
            v1: lu(e1), v2: lu(e2), v3: lu(e3), base1: e1.firstChild.textContent, titres: P.titres ? P.titres() : '(sans titres)', mot: (document.querySelector('.hud-say') || {}).textContent || ''}; e1.remove(); e2.remove(); e3.remove(); return r; });
        const p = await pageWith({grokOff: true, humour: true}, '#accueil'); await p.waitForTimeout(6500); const h1 = await essai(p); await p.context().close();
        ok('0.111 humour à l’écrit : le mot de l’accueil reçoit une pique quand rien de sérieux n’est en jeu (rien n’attend, ou des décisions ordinaires), aucune quand un rendez-vous ou la phrase touche à un sujet sérieux (dentiste, urgent)',
          h1 && h1.on === true && h1.a1.length > 12 && h1.a4.length > 12 && h1.a2 === '' && h1.a3 === '' && /font tes routines\.$/.test(h1.mot) && /dentiste|médecin/i.test(h1.titres) /* les titres des rendez-vous du jour (un dentiste, un médecin dans l'agenda inventé) arrivent au filtre : pas de pique dans le mot */, JSON.stringify(h1));
        ok('0.111 humour à l’écrit : un écran vide reçoit une pique après son texte (qui ne change pas) ; un message d’indisponibilité ou un sujet sérieux n’en reçoit jamais', h1 && h1.v1.length > 8 && h1.base1 === 'Aucune sortie prévue.' && h1.v2 === '' && h1.v3 === '', JSON.stringify(h1 && [h1.v1, h1.v2, h1.v3, h1.base1]));
        const p2 = await pageWith({grokOff: true}, '#accueil'); await p2.waitForTimeout(6500); const h2 = await essai(p2); await p2.context().close();
        ok('0.111 humour à l’écrit : dans la maquette, sans le scénario « humour », rien ne change (les autres contrôles lisent les textes d’origine)', h2 && h2.on === false && h2.v1 === '' && /OpenBot, Nod et JARVIS font tes routines\.$/.test(h2.mot), JSON.stringify(h2 && [h2.on, h2.v1, h2.mot.slice(-60)])); }
      /* 0.128.0 (son choix du 1/12/2026 : « Aussi le second cerveau » ; tout passe dans la mémoire de son serveur) : l'espace « Second cerveau »
         (0.115.0 à 0.118.0 : la liste des notes, la note mise en forme, la toile) est retiré. Plus de tuile dans Espaces ; un ancien lien
         « #cerveau » (un favori, une notification) mène à Espaces, sans erreur ; ce que l'espace gardait dans ce téléphone est effacé, et rien
         d'autre ; plus aucune de ses données ni de ses styles dans la page */
      { const ctx = await b.newContext({...devices['iPhone 15 Pro Max']}); await ctx.addInitScript(PAUSE_INIT);
        await ctx.addInitScript(() => { try { localStorage.setItem('jv-vu-cerveau', '5'); localStorage.setItem('jarvis.cerveau.allure', 'b'); localStorage.setItem('jv-vu-travail', '5'); } catch (e) { /* rien */ } });
        const q = await ctx.newPage(), e128 = []; q.on('pageerror', (e) => { e128.push(e.message); errs.push('#cerveau : ' + e.message); }); await q.goto(base + '#cerveau'); await prete(q);
        const lire = () => q.evaluate(() => ({hash: location.hash, titre: document.getElementById('view-title').textContent, tuiles: [...document.querySelectorAll('#view .esp-tile[data-go], #view .esp-row[data-go]')].map((t) => t.dataset.go)}));
        const r1 = await lire(), r = await q.evaluate(() => ({texte: /second cerveau/i.test(document.getElementById('view').textContent), cles: Object.keys(localStorage).filter((k) => /cerveau/.test(k)), garde: localStorage.getItem('jv-vu-travail'), styles: [...document.querySelectorAll('style')].filter((s) => /\.crv-/.test(s.textContent)).length, restes: ['__CERVEAU', '__CRV115'].filter((k) => k in window)}));
        await q.evaluate(() => { location.hash = '#accueil'; }); await calme(q); await q.evaluate(() => { location.hash = '#cerveau'; }); await calme(q); const r2 = await lire();
        ok('0.128 : l’espace « Second cerveau » est retiré : un ancien lien « #cerveau » ouvre Espaces (à l’ouverture de l’app comme en cours de route), sans erreur ; Espaces n’a plus sa tuile ni son nom ; ses repères gardés dans ce téléphone sont effacés (pas ceux des autres espaces) ; plus aucune de ses données ni de ses styles dans la page',
          r1.hash === '#espaces' && r1.titre === 'Espaces' && r1.tuiles.length >= 6 && !r1.tuiles.includes('cerveau') && !r.texte && r.cles.length === 0 && r.garde === '5' && r.styles === 0 && r.restes.length === 0 && r2.hash === '#espaces' && r2.titre === 'Espaces' && e128.length === 0, JSON.stringify([r1, r, r2, e128]));
        await ctx.close(); }
      /* 0.112.0 (son choix au QCM du 28/11/2026 : refaire Hermes › Demandes comme la page des routines ; sur la planche : « des cartes de texte
         toutes pareilles ») : chaque demande a un titre (son sujet), ce qui est demandé en deux lignes, d'où elle vient, son état en couleur,
         son avancement visible sans l'ouvrir ; un résumé chiffré en tête */
      { const q = await pageWith({grokOff: true}, '#equipe'); await q.waitForTimeout(1200); await q.evaluate(() => { const x = document.querySelector('.ux-seg [data-f="dem"]'); if (x) x.click(); }); await q.waitForSelector('#view .pend-x li', {timeout: 9000}); await q.waitForTimeout(900);
        const D = await q.evaluate(() => { const pn = document.querySelector('#view .pend-x').closest('section.panel'), W = document.documentElement.clientWidth, li = [...pn.querySelectorAll('.pend-x > li')];
          return {titre: pn.querySelector('.panel-h h2').textContent, stats: [...pn.querySelectorAll('.pd-stats .hr9-st')].map((x) => x.textContent), n: li.length,
            cartes: li.slice(0, 8).map((x) => ({t: (x.querySelector('.pd-t') || {}).textContent || '', quoi: (x.querySelector('summary > span') || {}).textContent || '', d: (x.querySelector('.pd-de') || {}).textContent || '', ch: (x.querySelector('.pd-ch') || {}).textContent || '', cls: (x.querySelector('.pd-ch') || {className: ''}).className, bar: x.style.getPropertyValue('--pd'), pas: x.querySelectorAll('.pd-pts i').length,
              g: Math.round(x.getBoundingClientRect().left), dr: Math.round(W - x.getBoundingClientRect().right), h: Math.round(x.getBoundingClientRect().height), anim: getComputedStyle(x).animationName}))}; });
        const rep = D.cartes.find((x) => /crèche/.test(x.t)) || {};
        ok('0.112 Hermes › Demandes : le panneau dit « En cours chez OpenBot » (0.158.0), un résumé chiffré le coiffe ; chaque demande a un titre court (le sujet entre guillemets devient le titre), ce qui est demandé en dessous (sans répéter le titre), son état dans une pastille de couleur et quatre pas d’avancement visibles sans l’ouvrir ; mêmes marges des deux côtés',
          D.titre === 'En cours chez OpenBot' && D.stats.length >= 2 && /^\d+ demandes?$/.test(D.stats[0]) && D.n >= 5 && D.cartes.every((x) => x.t.length > 3 && x.t.length <= 80 && x.ch.length > 2 && /pd-ch (afaire|cours|oui)/.test(x.cls) && x.pas === 4 && /%$/.test(x.bar) && x.dr >= 8 && Math.abs(x.g - x.dr) <= 2 && !x.quoi.includes('« ' + x.t + ' »'))
          && /^Garde pendant la fermeture de la crèche/.test(rep.t) && rep.d === 'reprise' && !/reprends la demande/.test(rep.quoi) && D.cartes.every((x) => !/\b(Iris|Chronos|Kairos|Ulysse|Grok)\b|ancien assistant|Pourquoi :/.test(x.quoi + ' ' + x.d)), JSON.stringify(D).slice(0, 1500));
        await q.evaluate(() => document.querySelector('#view .pend-x > li summary').click()); await q.waitForTimeout(500);
        ok('0.112 Hermes › Demandes : une demande touchée s’ouvre toujours sur son suivi par étapes et son texte entier', await q.evaluate(() => { const li = document.querySelector('#view .pend-x > li'); return li.querySelector('details').open && li.querySelectorAll('.track .trk').length === 4 && !!li.querySelector('.pend-body'); }));
        await q.context().close(); }
      /* 0.112.0 (son choix au QCM du 28/11/2026 : refaire Réglages ; sur la planche : « une liste nue ») : l'état des systèmes en tuiles (ce qui
         marche en vert, ce qui cloche en ambre ou en rouge, en premier et en grand), un résumé « n sur m en marche », et le bouton
         « Humour à l'écrit » (0.111.0) */
      { const q = await pageWith({grokOff: true, humour: true}, '#reglages'); await q.waitForSelector('#view .sys .sys-row', {timeout: 9000}); await q.waitForTimeout(900);
        const R = await q.evaluate(() => { const sys = document.querySelector('#view .sys'), W = document.documentElement.clientWidth, rows = [...sys.querySelectorAll('.sys-row')], cs = getComputedStyle(sys), tete = sys.parentElement.querySelector('.sys-tete');
          const etat = (x) => (x.className.match(/is-(ok|warn|bad|wait)/) || [])[1], ok = rows.filter((x) => etat(x) === 'ok').length;
          return {grille: cs.display, cols: cs.gridTemplateColumns.split(' ').length, n: rows.length, ok, tete: tete ? tete.textContent : '', anneau: !!(tete && tete.querySelector('circle.p')), etats: rows.map(etat).join(), ordre: rows.map(etat),
            dep: rows.filter((x) => x.getBoundingClientRect().right > W + 1 || x.getBoundingClientRect().left < 0).length, pleines: rows.filter((x) => etat(x) === 'bad').every((x) => x.getBoundingClientRect().width > W * 0.7), hum: !!document.getElementById('reg-humour')}; });
        const rang = {bad: 0, warn: 1, wait: 2, ok: 3};
        ok('0.112 Réglages : l’état des systèmes est une grille de tuiles sur deux colonnes, coiffée d’un résumé « n sur m en marche » avec son anneau ; ce qui cloche vient en premier (rouge, ambre, en attente, puis ce qui marche) et une tuile rouge prend toute la largeur ; rien ne dépasse',
          R.grille === 'grid' && R.cols === 2 && R.n >= 6 && new RegExp('^' + R.ok + ' sur ' + R.n + ' en marche').test(R.tete) && R.anneau && R.ordre.every((x, i, a) => !i || rang[a[i - 1]] <= rang[x]) && R.dep === 0 && R.pleines, JSON.stringify(R));
        const H = await q.evaluate(async () => { const b = document.querySelector('#reg-humour [role="switch"]'); if (!b) return null; const av = {coche: b.getAttribute('aria-checked'), on: window.__PIQ.on(), cle: localStorage.getItem('jarvis.humourEcrit')};
          b.click(); await new Promise((z) => setTimeout(z, 300)); const b2 = document.querySelector('#reg-humour [role="switch"]'), ap = {coche: b2.getAttribute('aria-checked'), on: window.__PIQ.on(), cle: localStorage.getItem('jarvis.humourEcrit')};
          b2.click(); await new Promise((z) => setTimeout(z, 300)); const b3 = document.querySelector('#reg-humour [role="switch"]'); return {av, ap, re: {coche: b3.getAttribute('aria-checked'), on: window.__PIQ.on(), cle: localStorage.getItem('jarvis.humourEcrit')}, texte: document.getElementById('reg-humour').textContent}; });
        ok('0.112 Réglages : « Humour à l’écrit » est un interrupteur : allumé par défaut, un appui le coupe (plus aucune pique nulle part), un second le rallume ; il dit où il n’y a jamais de pique',
          H && H.av.coche === 'true' && H.av.on === true && H.ap.coche === 'false' && H.ap.on === false && H.ap.cle === '0' && H.re.coche === 'true' && H.re.on === true && H.re.cle === null && /jamais/.test(H.texte) && /erreur/.test(H.texte), JSON.stringify(H));
        await q.context().close(); }
      /* 0.112.0 (son choix au QCM du 28/11/2026 : refaire Pour moi › À faire, « des lignes plus lisibles, ce qui presse d'abord ») : les tâches à
         faire en lignes compactes, rangées par urgence (en retard, aujourd'hui, sous trois jours, datées, sans date), un liseré de couleur selon
         l'urgence, un résumé de ce qui presse en tête ; « À décider » garde ses cartes */
      { const q = await pageWith({grokOff: true}, '#demandes'); await q.waitForSelector('#pm-todo .pm-list > *', {timeout: 9000}); await q.waitForTimeout(900);
        const T = await q.evaluate(() => { const sec = document.getElementById('pm-todo'), W = document.documentElement.clientWidth, L = [...sec.querySelectorAll('.pm-list > .pm-card')], dec = [...document.querySelectorAll('#pm-dec .pm-list > .pm-card')];
          return {n: L.length, urg: L.map((x) => +x.dataset.urg), lignes: L.every((x) => x.classList.contains('pm-ligne')), h: L.map((x) => Math.round(x.getBoundingClientRect().height)), ask: L.map((x) => { const a = x.querySelector('.pm-ask'); return a ? Math.round(a.getBoundingClientRect().height / parseFloat(getComputedStyle(a).lineHeight)) : 0; }),
            marges: L.every((x) => { const r = x.getBoundingClientRect(); return r.left >= 8 && Math.abs(r.left - (W - r.right)) <= 2; }), liseres: L.map((x) => getComputedStyle(x, '::before').backgroundColor), chips: [...sec.querySelectorAll('.pm-urg .hr9-st')].map((x) => x.textContent), boutons: L.every((x) => !!x.querySelector('.pm-row .btn')), decLigne: dec.some((x) => x.classList.contains('pm-ligne')), decH: dec.map((x) => Math.round(x.getBoundingClientRect().height))}; });
        ok('0.112 Pour moi › À faire : des lignes compactes (la demande en deux lignes au plus, moins de 230 points de haut), rangées de ce qui presse le plus à ce qui presse le moins, un liseré par urgence, un résumé en tête ; chaque ligne garde son bouton ; « À décider » garde ses cartes',
          T.n >= 3 && T.lignes && T.urg.every((x, i, a) => x >= 0 && x <= 4 && (!i || a[i - 1] <= x)) && T.ask.every((x) => x <= 2.2) && T.h.every((x) => x < 230) && T.marges && T.liseres.every((x) => x && x !== 'rgba(0, 0, 0, 0)') && T.chips.length >= 1 && /^\d+ à faire$/.test(T.chips[0]) && T.boutons && !T.decLigne, JSON.stringify(T));
        await q.evaluate(() => document.querySelector('#pm-todo .pm-list > .pm-card').click()); await q.waitForTimeout(600);
        ok('0.112 Pour moi › À faire : une ligne touchée ouvre toujours sa feuille', await q.evaluate(() => { const s = document.getElementById('sheet'); return !!s && !s.hidden; }));
        await q.context().close(); }
      /* 0.107.0 (son retour : « dès que je lâche du doigt, ça refait une animation dans le sens inverse, ça rebrousse le chemin ») : l'élan du
         lâcher prolonge le geste, et la rotation reprend ensuite dans le sens qu'il a donné, jamais à rebours */
      { const p = await pageWith({grokOff: true, sujets: true, reponses: true, sansOrbite: false}, '#accueil'); await p.waitForTimeout(2600);
        const tire = (dx, pose) => p.evaluate(async ([dx, pose]) => { const core = document.querySelector('.hud-core'), k = core.getBoundingClientRect(), y = k.top + k.height * 0.84, x0 = k.left + k.width / 2 - dx / 2, dort = (ms) => new Promise((z) => setTimeout(z, ms)), ev = (t, x) => core.dispatchEvent(new PointerEvent(t, {clientX: x, clientY: y, bubbles: true, pointerId: 1, pointerType: 'touch'}));
          ev('pointerdown', x0); for (let i = 1; i <= 8; i++) { await dort(16); ev('pointermove', x0 + dx * i / 8); } if (pose) await dort(pose); ev('pointerup', x0 + dx);
          const a0 = core._atome.ang.slice(); await dort(280); const a1 = core._atome.ang.slice(); await dort(900); const a2 = core._atome.ang.slice(); await dort(3600); const a3 = core._atome.ang.slice(); return {a0, a1, a2, a3, sens: core._atome.sens}; }, [dx, pose || 0]);
        const d = await tire(150), g = await tire(-150), s = await tire(150, 220);
        ok('0.107 atome : glissé vers la droite puis lâché, l’élan continue vers la droite sur les deux anneaux (plus de retour en arrière), et la rotation reprend dans ce sens', d.a1[0] <= d.a0[0] && d.a1[1] >= d.a0[1] && d.a2[0] < d.a0[0] - 1 && d.a2[1] > d.a0[1] + 1 && d.a2[0] <= d.a1[0] && d.a3[0] < d.a2[0] - 3 && d.a3[1] > d.a2[1] + 3 && d.sens === 1, JSON.stringify(d));
        ok('0.107 atome : glissé vers la gauche (à contre-sens de la rotation d’origine), l’élan continue vers la gauche, puis la rotation reprend vers la gauche : ce qu’il a amené devant ne repart pas d’où il vient', g.a1[0] >= g.a0[0] && g.a1[1] <= g.a0[1] && g.a2[0] > g.a0[0] + 1 && g.a2[1] < g.a0[1] - 1 && g.a2[0] >= g.a1[0] && g.a3[0] > g.a2[0] + 3 && g.a3[1] < g.a2[1] - 3 && g.sens === -1, JSON.stringify(g));
        ok('0.107 atome : le doigt s’arrête avant de lâcher : aucun élan, les hologrammes restent où il les a posés 1,8 s, puis la rotation reprend en douceur dans le sens du geste', Math.abs(s.a1[0] - s.a0[0]) < 0.4 && s.a2[0] <= s.a1[0] + 0.01 && s.a3[0] < s.a0[0] - 2 && s.sens === 1, JSON.stringify(s));
        await p.context().close(); }
    });
    await seg(87, async () => {
      /* 0.119.0 (ses captures du 30/11/2026 : « pour moi ça veut rien dire, c'est moche, aucune info » ; « que JARVIS résume ce qu'il a fait :
         les dépenses, le calcul, la formule, les documents joints, la chronologie ») : la carte d'une note à valider et sa feuille */
      const dehors = (sel) => { const W = document.documentElement.clientWidth, box = document.querySelector(sel); if (!box) return ['absent'];
        return [...box.querySelectorAll('*')].filter((e) => { if (e.closest('details:not([open])') && !e.closest('summary')) return false; const k = e.getBoundingClientRect(); return k.width && k.height && (k.right > W + 1 || k.left < -1); }).map((e) => e.tagName + '.' + String(e.className).split(' ')[0]).slice(0, 5); };
      { const q = await pageWith({notesTT: true}, '#demandes'); await q.waitForTimeout(900);
        const c = await q.evaluate(() => { const a = document.querySelector('article.ndf-card[data-note="teletravail:2026-11"]'); if (!a) return null;
          return {texte: a.textContent, etapes: [...a.querySelectorAll('.ndf-frise > div')].map((x) => x.className + ':' + x.textContent), faits: [...a.querySelectorAll('.ndf-faits li')].map((x) => x.textContent), etat: (a.querySelector('.ndf-etat') || {}).textContent || ''}; });
        ok('0.119 note de télétravail : la carte dit où en est la note (frise : pièces et calcul faits, vérifiée à blanc, son oui en cours, création à venir) et « Attend ton oui »',
          !!c && c.etapes.length === 4 && /^fait:✓Pièces et calcul/.test(c.etapes[0]) && /^fait:✓Vérifiée à blanc/.test(c.etapes[1]) && /^encours:3Ton oui/.test(c.etapes[2]) && /^:4Créée sur le portail/.test(c.etapes[3]) && c.etat === 'Attend ton oui', JSON.stringify(c));
        ok('0.119 note de télétravail : la carte dit d’où vient le montant (jours, calcul) et ce qui est joint (cinq pièces nommées) ; plus de « préparée par Hermes, vérifiée à blanc » sans rien d’autre',
          !!c && /8 jours de télétravail/.test(c.texte) && c.faits.some((x) => /^Calcul : frais du logement du mois × part du bureau × jours télétravaillés/.test(x)) && c.faits.some((x) => /un PDF de 5 pièces/.test(x) && /appel de charges/.test(x) && /facture d’électricité/.test(x)) && !/préparée par Hermes, vérifiée à blanc/.test(c.texte), JSON.stringify(c));
        ok('0.119 note de télétravail : rien de la carte ne dépasse de l’écran', (await q.evaluate(dehors, 'article.ndf-card')).length === 0, JSON.stringify(await q.evaluate(dehors, 'article.ndf-card')));
        await q.evaluate(() => [...document.querySelector('article.ndf-card').querySelectorAll('button')].find((x) => /^Relire et valider/.test(x.textContent)).click()); await q.waitForTimeout(800);
        const s = await q.evaluate(() => { const b = document.querySelector('#sheet .ndf-box'); if (!b) return null;
          return {titres: [...b.querySelectorAll('h4, summary')].map((x) => x.textContent), facteurs: [...b.querySelectorAll('.ndf-op b')].map((x) => x.textContent), res: (b.querySelector('.ndf-op.res em') || {}).textContent || '', pose: [...b.querySelectorAll('.ndf-op')].map((x) => { const k = x.getBoundingClientRect(), e = x.querySelector('em').getBoundingClientRect(), t = x.querySelector('b'); return [Math.round(k.width), Math.round(k.right - e.right), t.scrollWidth <= t.clientWidth + 1, x.querySelector('i').textContent]; }),
            chrono: [...b.querySelectorAll('.ndf-chrono li')].map((x) => x.className + ':' + x.querySelector('b').textContent), pieces: [...b.querySelectorAll('.ndf-pieces li span')].map((x) => x.textContent), pj: (b.querySelector('.ndf-pj') || {}).textContent || '',
            replie: !b.querySelector('.ndf-champs').open, champs: b.querySelectorAll('.ndf-champs dt').length, texte: b.textContent}; });
        ok('0.119 feuille de la note : le calcul en une formule (frais du logement × part du bureau × jours = la note du mois)',
          !!s && s.titres[0] === 'Le calcul' && s.facteurs.join('|') === 'Frais du logement du mois|Part du bureau|Jours télétravaillés|Note du mois' && /21,40/.test(s.res), JSON.stringify(s && [s.titres, s.facteurs, s.res]));
        /* 30/11/2026 au soir (sa capture : « les petits blocs de texte dans calcul sont pas bien taillés, le texte dedans pas bien centré ») : une opération posée, une ligne par facteur sur toute la largeur, le signe à gauche, la valeur alignée à droite, aucun mot coupé */
        ok('0.120 feuille de la note : le calcul est une opération posée (×, ×, =), chaque ligne sur toute la largeur, valeurs alignées à droite, aucun libellé coupé', !!s && s.pose.length === 4 && s.pose.every((x) => x[0] > 300 && x[2]) && new Set(s.pose.map((x) => x[1])).size === 1 && s.pose.map((x) => x[3]).join('') === '××=', JSON.stringify(s && s.pose));
        ok('0.119 feuille de la note : ce qu’Hermes a fait, dans l’ordre : cinq étapes faites (jours lus, pièces réunies, montant calculé, justificatif assemblé, vérifié à blanc), son oui en cours, la création à venir',
          !!s && s.chrono.length === 7 && s.chrono.slice(0, 5).every((x) => /^fait:/.test(x)) && /^fait:Lu tes jours dans JARVIS/.test(s.chrono[0]) && /^fait:Vérifié à blanc sur le portail/.test(s.chrono[4]) && s.chrono[5] === 'encours:Attend ton oui' && s.chrono[6] === 'avenir:Crée la note sur le portail', JSON.stringify(s && s.chrono));
        ok('0.119 feuille de la note : le justificatif et ses cinq pièces dans l’ordre, la taille en Mo (plus de « 1936 Ko (joint par Hermes) »), les champs saisis repliés',
          !!s && s.pieces.length === 5 && /^Synthèse du mois/.test(s.pieces[0]) && /^Facture d’électricité/.test(s.pieces[4]) && /note-2026-11\.pdf/.test(s.pj) && /1,9 Mo/.test(s.pj) && !/joint par Hermes/.test(s.texte) && s.replie && s.champs === 7, JSON.stringify(s && [s.pieces, s.pj, s.replie, s.champs]));
        ok('0.119 feuille de la note : rien ne dépasse de l’écran', (await q.evaluate(dehors, '#sheet .ndf-box')).length === 0, JSON.stringify(await q.evaluate(dehors, '#sheet .ndf-box')));
        if (process.env.NDF_CAPTURE) { await q.screenshot({path: process.env.NDF_CAPTURE + '-feuille.png'}); await q.evaluate(() => { const s = document.querySelector('#sheet .sheet-body, #sheet'); s.scrollTop = 520; }); await q.waitForTimeout(300); await q.screenshot({path: process.env.NDF_CAPTURE + '-feuille2.png'}); }
        ok('0.119 feuille de la note : « Valider et créer » reste le premier bouton', await q.evaluate(() => [...document.querySelectorAll('#sheet .sheet-actions .btn')].map((x) => x.firstChild.textContent.trim())[0] === 'Valider et créer'));
        await q.context().close(); }
      { const q = await pageWith({notesTT: 'detail'}, '#demandes'); await q.waitForTimeout(900);
        if (process.env.NDF_CAPTURE) await q.screenshot({path: process.env.NDF_CAPTURE + '-carte.png'});
        const c = await q.evaluate(() => document.querySelector('article.ndf-card').textContent);
        await q.evaluate(() => [...document.querySelector('article.ndf-card').querySelectorAll('button')].find((x) => /^Relire et valider/.test(x.textContent)).click()); await q.waitForTimeout(800);
        const s = await q.evaluate(() => { const b = document.querySelector('#sheet .ndf-box'); return {fac: [...b.querySelectorAll('.ndf-op em')].map((x) => x.textContent), sous: [...b.querySelectorAll('.ndf-op small')].map((x) => x.textContent), lignes: [...b.querySelectorAll('.ndf-lignes div')].map((x) => x.textContent), pieces: [...b.querySelectorAll('.ndf-pieces li span')].map((x) => x.textContent), pj: b.querySelector('.ndf-pj').textContent}; });
        ok('0.119 note avec le détail du kit : « 8 jours de télétravail sur 21 jours ouvrés », les facteurs chiffrés (374,50 €, 9 m² sur 60, 8 sur 21)', /8 jours de télétravail sur 21 jours ouvrés/.test(c) && /374,50/.test(s.fac[0]) && /^15\s%$/.test(s.fac[1]) && /^38,1\s%$/.test(s.fac[2]) && /21,40/.test(s.fac[3]) && s.sous.includes('9 m² sur 60 m²') && s.sous.includes('8 jours sur 21 jours ouvrés'), JSON.stringify([c.slice(0, 160), s.fac, s.sous]));
        ok('0.119 note avec le détail du kit : chaque ligne du calcul avec d’où elle vient, le total des frais du mois, les pages de chaque pièce', s.lignes.length === 4 && /^Charges de copropriété210,00 €\/moisappel de charges du trimestre, divisé par 3$/.test(s.lignes[0]) && /^Appel de charges · 2 pages$/.test(s.pieces[1]) && /9 pages/.test(s.pj), JSON.stringify(s));
        ok('0.119 note avec le détail du kit : rien ne dépasse de l’écran', (await q.evaluate(dehors, '#sheet .ndf-box')).length === 0, JSON.stringify(await q.evaluate(dehors, '#sheet .ndf-box')));
        if (process.env.NDF_CAPTURE) { await q.screenshot({path: process.env.NDF_CAPTURE + '-detail.png'}); await q.evaluate(() => { let e = document.querySelector('#sheet .ndf-chrono'); for (; e && e.scrollHeight <= e.clientHeight + 4; e = e.parentElement); if (e) e.scrollTop = 560; }); await q.waitForTimeout(300); await q.screenshot({path: process.env.NDF_CAPTURE + '-detail2.png'}); }
        await q.context().close(); }
    });
    await seg(88, async () => {
      /* 0.119.0 (sa capture du 30/11/2026, la carte « CRA de la semaine » soumise : « le bloc en vert, c'est super moche et ça suit pas la même
         charte ; soit une chronologie, soit des étapes, et ça respecte les couleurs ») */
      const INIT = (etat) => { const j = (d, n, lieu) => ({date: '2026-11-' + d, jour: n, M: lieu, A: lieu, q: 1, lieu, bloque: ''});
        const s = {lundi: '2026-11-23', libelle: 'du lundi 23 au vendredi 27 novembre', etat, demande: etat === 'a_valider', confirmable: true, empreinte: 'e', erreur: '', valide: etat === 'a_valider' ? null : {at: Date.now() - 4e6}, bloque: false,
          retour: etat === 'soumise' ? {resultat: 'soumise', premiere: true, at: Date.now() - 36e5, texte: 'Les quantités n’ont pas changé : 1 du lundi au vendredi, rien le samedi ni le dimanche. Le total de la ligne est 5.00. J’ai cliqué « Submit » une fois. Résultat : soumise'}
            : etat === 'a_la_main' ? {resultat: 'echec', premiere: false, at: Date.now() - 36e5, texte: 'La feuille de temps ne s’est pas ouverte : rien n’a été saisi.'}
            : etat === 'valide' ? {resultat: 'attente', premiere: false, at: Date.now() - 36e5, texte: 'En attente : la connexion d’Hermes à ton abonnement Claude est tombée. Dans Termius : sudo hermes-portail connexion-claude. Rien d’autre à faire : il repart seul ensuite.'} : null,
          jours: [j(23, 'lundi 23', 'T'), j(24, 'mardi 24', 'T'), j(25, 'mercredi 25', 'T'), j(26, 'jeudi 26', 'S'), j(27, 'vendredi 27', 'S')]};
        window.__JOURS = {mois: '2026-11', libelle: 'novembre 2026', etat: 'valide', demande: false, semaine: s, bilan: null}; };
      const lire = () => { const c = document.querySelector('.cra-card'); if (!c) return null; const cr = c.querySelector('.hm-cr'), cs = cr ? getComputedStyle(cr) : null, W = document.documentElement.clientWidth, vert = (x) => { const m = /rgba?\((\d+), (\d+), (\d+)/.exec(x) || []; return +m[2] > +m[1] + 40 && +m[2] > +m[3] + 40; };
        return {frise: [...c.querySelectorAll('.cra-frise > div')].map((x) => x.className + ':' + x.textContent), cr: !!cr, bord: cs ? cs.borderTopWidth : '', rayon: cs ? parseFloat(cs.borderTopLeftRadius) : 0, vert: [...c.querySelectorAll('.hm-cr, .hm-cr *, .cra-verif, p')].filter((x) => vert(getComputedStyle(x).color)).map((x) => x.className || x.tagName),
          verif: (c.querySelector('.cra-verif') || {}).textContent || '', ambre: c.querySelector('.cra-verif') ? getComputedStyle(c.querySelector('.cra-verif')).borderTopColor : '', dehors: [...c.querySelectorAll('*')].filter((e) => { const k = e.getBoundingClientRect(); return k.width && k.right > W + 1; }).length}; };
      { const q = await pageWith({grokOff: true}, '#accueil'); await q.evaluate(INIT, 'soumise'); await q.evaluate(() => { location.hash = '#voir-cra-2026-11-23'; }); await q.waitForTimeout(500);
        await jusqua(q, () => !!document.querySelector('#view .cra-card .cra-frise')); await q.waitForTimeout(300);   /* 30/11 : la carte est là (plus de délai fixe : sous charge elle n'y était pas encore) */
        const c = await q.evaluate(lire);
        if (process.env.CRA_CAPTURE) { await q.evaluate(() => document.querySelector('.cra-card').scrollIntoView({block: 'center'})); await q.waitForTimeout(300); await q.screenshot({path: process.env.CRA_CAPTURE + '-soumis.png'}); }
        ok('0.119 CRA de la semaine soumis : la frise des étapes (jours notés, ton oui, saisie par Hermes, soumise : les quatre faites)', !!c && c.frise.length === 4 && c.frise.every((x) => /^fait:✓/.test(x)) && /Soumise$/.test(c.frise[3]), JSON.stringify(c));
        ok('0.119 CRA de la semaine soumis : le compte rendu d’Hermes est un encart aux couleurs du thème (bordé, arrondi), plus aucun texte vert dans la carte', !!c && c.cr && c.bord === '1px' && c.rayon >= 12 && c.vert.length === 0, JSON.stringify(c));
        ok('0.119 CRA de la semaine soumis : « À vérifier une fois » en ambre (ce qui lui revient), à la place de la ligne verte « Première exécution »', !!c && /^À vérifier une fois : c’est la première soumission d’Hermes/.test(c.verif) && /251, 191, 36/.test(c.ambre) && c.dehors === 0, JSON.stringify(c));
        await q.context().close(); }
      { const q = await pageWith({grokOff: true}, '#accueil'); await q.evaluate(INIT, 'a_valider'); await q.evaluate(() => { location.hash = '#voir-cra-2026-11-23'; }); await q.waitForTimeout(1500);
        const a = await q.evaluate(lire);
        ok('0.119 CRA de la semaine à confirmer : jours notés faits, « Ton oui » en cours (ambre), le reste à venir', !!a && /^fait:✓Jours notés/.test(a.frise[0]) && a.frise[1] === 'encours:2Ton oui' && a.frise[2] === ':3Saisie par Hermes' && a.frise[3] === ':4Soumise', JSON.stringify(a));
        await q.evaluate(INIT, 'a_la_main'); await q.evaluate(() => { location.hash = '#accueil'; }); await q.waitForTimeout(500); await q.evaluate(() => { location.hash = '#voir-cra-2026-11-23'; }); await q.waitForTimeout(500);
        await jusqua(q, () => { const d = document.querySelectorAll('#view .cra-card .cra-frise > div')[2]; return !!d && d.classList.contains('bloque'); }); await q.waitForTimeout(300);   /* 30/11 : la carte redessinée dans son nouvel état (plus de délai fixe) */
        const m = await q.evaluate(lire);
        if (process.env.CRA_CAPTURE) { await q.evaluate(() => document.querySelector('.cra-card').scrollIntoView({block: 'center'})); await q.waitForTimeout(300); await q.screenshot({path: process.env.CRA_CAPTURE + '-main.png'}); }
        ok('0.119 CRA de la semaine en échec : la saisie d’Hermes est l’étape bloquée, son compte rendu reste entier dans un encart ambre', !!m && m.frise[2] === 'bloque:!Saisie par Hermes' && m.cr && m.vert.length === 0, JSON.stringify(m));
        /* 0.219.0 : Hermes attend Claude ou le coffre : montrée dans « Pour moi » sans notification ouverte, la raison en clair, rien à relancer */
        await q.evaluate(INIT, 'valide'); await q.evaluate(() => { location.hash = '#accueil'; }); await q.waitForTimeout(500); await q.evaluate(() => { location.hash = '#voir-cra-2026-11-23'; }); await q.waitForTimeout(500);
        await jusqua(q, () => !!document.querySelector('#view .cra-card .cra-attend')); await q.waitForTimeout(300);
        const w = await q.evaluate(lire), t = await q.evaluate(() => { const c = document.querySelector('.cra-card'); return {dit: ((c && c.querySelector('.cra-attend')) || {}).textContent || '', relancer: !!(c && c.querySelector('.cra-relancer')), muet: /pas encore rendu compte/.test((c || {}).textContent || '')}; });
        ok('0.219 CRA de la semaine en attente : saisie en cours (pas bloquée), la raison et le geste en clair, ni « Relancer Hermes » ni « pas encore rendu compte », rien ne dépasse', !!w && w.frise[2] === 'encours:3Saisie par Hermes' && /connexion-claude/.test(t.dit) && !t.relancer && !t.muet && w.dehors === 0, JSON.stringify([w, t]));
        await q.context().close(); }
    });
    await seg(89, async () => {
      /* 0.119.0 (ses captures du 30/11/2026) : la page d'un achat suivi, une fois Grok Bot arrêté : rien que ce produit, plus de Kairos */
      const ouvrir = async (q) => { await q.evaluate(() => { const b = [...document.querySelectorAll('#view .dm-seg button')].find((x) => /^Suivis/.test(x.textContent)); if (b) b.click(); }); await q.waitForTimeout(500);
        await q.evaluate(() => { const c = [...document.querySelectorAll('#view .fam .fam-hit')].find((x) => x.offsetParent); c.click(); }); await q.waitForTimeout(1100); };
      const lire = () => { const v = document.getElementById('view'), W = document.documentElement.clientWidth;
        return {idee: !!v.querySelector('.idee-wrap, .idee-box'), kairos: /Kairos/.test(v.textContent) || !!v.querySelector('[placeholder*="Kairos"],[aria-label*="Kairos"]'), titres: [...v.querySelectorAll('.panel-h h2, details.ach-regles summary')].map((x) => x.textContent),
          tete: !!v.querySelector('.ach-tete .ach-pic') && !!v.querySelector('.ach-tete h2') && !!v.querySelector('.ach-tete .pill'), verdict: (v.querySelector('.verdict p') || {}).textContent || '', agir: [...v.querySelectorAll('.ach-agir .btn')].map((x) => x.firstChild.textContent), plus: [...v.querySelectorAll('.ach-plus .btn')].map((x) => x.firstChild.textContent),
          boutons: [...v.querySelectorAll('button')].map((x) => x.textContent), ordre: [...(v.querySelector('.view-in') || v).children].map((x) => x.className.split(' ')[0]),
          dehors: [...v.querySelectorAll('*')].filter((e) => { if (e.closest('details:not([open])') && !e.closest('summary')) return false; if (e.closest('.pc, .gauge')) return false; const k = e.getBoundingClientRect(); return k.width && k.height && k.right > W + 2; }).map((e) => e.tagName + '.' + String(e.className).split(' ')[0]).slice(0, 5)}; };
      { const q = await pageWith({grokOff: true}, '#achats'); await q.waitForTimeout(900); await ouvrir(q);
        const a0 = await q.evaluate(lire);
        if (process.env.ACH_CAPTURE) { await q.screenshot({path: process.env.ACH_CAPTURE + '-haut.png'}); await q.evaluate(() => { const e = document.querySelector('.ach-rel') || document.querySelector('.ach-plus'); e.scrollIntoView({block: 'start'}); }); await q.waitForTimeout(700); await q.screenshot({path: process.env.ACH_CAPTURE + '-bas.png'}); await q.evaluate(() => window.scrollTo(0, 0)); }
        /* la mesure des dépassements se fait blocs posés (un bloc qui apparaît est agrandi un instant par son animation) */
        await q.addStyleTag({content: '#view *,#view *::before,#view *::after{animation:none!important;transition:none!important;transform:none!important}'}); await q.waitForTimeout(300);
        const a = Object.assign(a0, {dehors: (await q.evaluate(lire)).dehors});
        if (0) { await q.screenshot({path: process.env.ACH_CAPTURE + '-haut.png'}); await q.evaluate(() => { const e = document.querySelector('.ach-rel') || document.querySelector('.ach-plus'); e.scrollIntoView({block: 'start'}); }); await q.waitForTimeout(400); await q.screenshot({path: process.env.ACH_CAPTURE + '-bas.png'}); }
        ok('0.119 page d’un achat : ni « Trouver une idée » ni « Mes recherches d’idées » (rien à voir avec ce produit)', !a.idee && !a.titres.some((t) => /idée/i.test(t)), JSON.stringify(a.titres));
        ok('0.119 page d’un achat : plus un seul « Kairos » (texte, champ, libellé) : c’est Hermes qui relève', !a.kairos && !a.boutons.some((b) => /Kairos/.test(b)), JSON.stringify([a.verdict, a.boutons.filter((b) => /Kairos/.test(b))]));
        ok('0.119 page d’un achat : en tête la photo ou son emplacement, le nom, l’état ; puis le verdict, puis ce qu’il vient faire (« J’ai acheté ») avant le prix',
          a.tete && a.verdict.length > 10 && /^J'ai acheté/.test(a.agir[0] || '') && a.ordre.indexOf('ach-agir') > a.ordre.indexOf('verdict') && a.ordre.indexOf('ach-agir') < a.ordre.indexOf('panel'), JSON.stringify([a.agir, a.ordre]));
        ok('0.119 page d’un achat : le prix, les derniers relevés, les réglages, une question à Claude, les règles repliées ; plus de « Toutes les actions » ni de fil avec un bot',
          /^(Le prix|Les \d+ variantes)/.test(a.titres[0]) && a.titres.includes('Derniers relevés') && a.titres.includes('Régler ce suivi') && a.titres.includes('Demander à Claude') && a.titres.includes('Tes règles pour cet achat') && !a.titres.some((t) => /^Toutes les actions|^Le fil de/.test(t)), JSON.stringify(a.titres));
        ok('0.119 page d’un achat : seules restent les actions qui marchent sans Grok Bot (seuil, vendeur, pause, ne plus suivre) ; plus de « Comparer », « Historique », « Vérifier le prix maintenant »',
          a.plus.concat(a.agir).every((b) => /^(J'ai acheté|Changer mon seuil Achat|Ajouter un vendeur|Mettre en pause|Ne plus suivre|Reprendre le suivi)$/.test(b)) && a.plus.includes('Mettre en pause') && a.plus.includes('Ne plus suivre') && !a.boutons.some((b) => /Comparer avec|Historique des prix|Vérifier le prix maintenant|^À /.test(b)), JSON.stringify([a.agir, a.plus]));
        ok('0.119 page d’un achat : rien ne dépasse de l’écran', a.dehors.length === 0, JSON.stringify(a.dehors));
        /* « J'ai acheté » : le prix payé, puis l'achat est noté sans passer par un bot */
        await q.evaluate(() => document.querySelector('.ach-agir .btn').click()); await q.waitForTimeout(700);
        const f = await q.evaluate(() => ({ouverte: !document.getElementById('sheet').hidden, texte: document.getElementById('sheet').textContent}));
        ok('0.119 « J’ai acheté » ouvre la saisie du prix payé, sans Kairos dans la feuille', f.ouverte && /Prix payé/.test(f.texte) && !/Kairos/.test(f.texte), JSON.stringify(f.texte.slice(0, 200)));
        await q.context().close(); }
      { /* avant l'arrêt de Grok Bot, la page d'avant reste telle quelle */
        const q = await page('#achats'); await q.waitForTimeout(900); await q.evaluate(() => document.querySelector('#view .fam .fam-hit').click()); await q.waitForTimeout(1100);
        const a = await q.evaluate(lire);
        ok('0.119 : sans l’arrêt de Grok Bot, la page d’un achat garde « Toutes les actions » et son fil ; mais « Trouver une idée » n’y est plus non plus', a.titres.some((t) => /^Toutes les actions/.test(t)) && a.titres.some((t) => /^Le fil de/.test(t)) && !a.idee, JSON.stringify(a.titres));
        await q.context().close(); }
    });
    await seg(92, async () => {
      /* 0.119.0 (sa capture du 30/11/2026, Radar : un achat en 4 fois annulé et remboursé restait compté en entier) */
      const q = await pageWith({rembourse: true}, '#argent'); await calme(q);
      await q.evaluate(() => { const b = [...document.querySelectorAll('#view .seg button, #view .dm-seg button')].find((x) => /^Fixes/.test(x.textContent)); if (b) b.click(); }); await calme(q);
      const a = await q.evaluate(() => { const d = document.querySelector('.rad-plans-fin'); if (d) d.open = true; const r = document.querySelector('.rad-plan[data-plan="pl3"]');
        return {h: (document.querySelector('.rad-plans .panel-h') || {}).innerText || '', dans: !!r && !!r.closest('.rad-plans-fin'), txt: r ? r.innerText : '', droite: r ? r.querySelector('.rad-yr').textContent : ''}; });
      ok('0.119 Radar : un achat remboursé en entier sort de « En plusieurs fois » (le total ne le compte plus) et se range sous « Terminés ou plus à payer », avec « remboursé le … » ; plus de « Prochaine : … »',
        /^En plusieurs fois \(1\)\s+59,10 € restent$/.test(a.h) && a.dans && /A\.B\.C/.test(a.txt) && /remboursé le \d\d\/\d\d/.test(a.txt) && !/Prochaine/.test(a.txt) && a.droite === '—', JSON.stringify(a));
      await q.evaluate(() => document.querySelector('.rad-plan[data-plan="pl3"]').click()); await q.waitForFunction(() => /ne comptent plus/.test(document.getElementById('sheet').textContent), null, {timeout: 6000}).catch(() => {});   /* la phrase s'écrit lettre à lettre : attendue, pas chronométrée */
      const f = await q.evaluate(() => document.getElementById('sheet').textContent);
      ok('0.119 Radar : la fiche d’un achat remboursé le dit (date, montant) et garde « Remettre »', /Remboursé le \d\d\/\d\d \(200,00 €\) : ses échéances ne comptent plus/.test(f) && /Remettre/.test(f), f.slice(0, 260));
      await q.context().close();
    });
    await seg(93, async () => {
      /* 0.120.0 (sa demande du 30/11/2026) : Achats › « Commandes » : ses commandes lues dans ses mails, leur livraison, ses gestes */
      const q = await pageWith({grokOff: true, commandes: true}, '#achats'); await calme(q);
      ok('Commandes quitte les filtres Achats', !await q.locator('.dm-seg button').filter({hasText: /^Commandes/}).count());
      await q.evaluate(() => { location.hash = '#espaces'; }); await calme(q);
      await q.waitForFunction(() => /4 en cours/.test(document.querySelector('.esp-tile[data-go="commandes"] .esp-v')?.textContent));
      await q.click('.es-outils button');
      await q.fill('.es-recherche', 'colis');
      ok('Espaces, la recherche colis isole le favori Commandes', await q.locator('#view .esp-tile:visible').count() === 1 && await q.locator('.es-grand[data-go="commandes"]').isVisible());
      await q.click('.es-outils button');
      await q.click('.es-mod');
      await q.click('.es-options [data-id="voyages"]');
      await q.click('.es-options [data-id="achats"]');
      await q.click('.es-actions .main'); await calme(q);
      ok('Espaces, les favoris personnalisés sont enregistrés pour cet appareil', await q.evaluate(() => !!document.querySelector('.es-fav[data-go="achats"]') && JSON.parse(localStorage.getItem('jv-favoris-espaces')).join() === 'commandes,trafic,achats'));
      await q.click('.esp-tile[data-go="commandes"]'); await calme(q);
      await q.click('.cmd-filtres [data-etat="a_retirer"]');
      ok('Espace Commandes, un appui isole le retrait', q.url().endsWith('#commandes') && await q.locator('.cmd-card:visible').count() === 1 && await q.locator('.cmd-card[data-statut="a_retirer"]').isVisible());
      await q.click('.cmd-filtres [data-etat=""]');
      const passe = await q.locator('.cmd-fin .cmd-id b').first().textContent();
      await q.fill('.cmd-recherche', passe);
      ok('Commandes, la recherche ouvre les résultats dans les archives', await q.locator('details.cmd-fin[open] .cmd-card:visible').count() > 0);
      await q.fill('.cmd-recherche', '');
      await q.evaluate(() => document.activeElement.blur());
      const lire = () => { const W = document.documentElement.clientWidth, v = document.getElementById('view'), carte = (id) => { const c = v.querySelector('.cmd-card[data-cmd="' + id + '"]'); if (!c) return null;
          return {txt: c.innerText || c.textContent, statut: c.querySelector('.cmd-st').textContent, lui: c.querySelector('.cmd-st').classList.contains('lui'), frise: [...c.querySelectorAll('.cmd-frise > div')].map((x) => x.className + ':' + x.textContent), acts: [...c.querySelectorAll('.cmd-acts .btn')].map((x) => x.textContent), suivi: (c.querySelector('.cmd-acts a') || {}).href || '', repliee: !!c.closest('details.cmd-fin')}; };
        return {ordre: [...v.querySelectorAll('.cmd-box > .cmd-card')].map((x) => x.dataset.cmd), ordreFin: [...v.querySelectorAll('details.cmd-fin .cmd-card')].map((x) => x.dataset.cmd), c1: carte('c1'), c2: carte('c2'), c3: carte('c3'), c4: carte('c4'), c5: carte('c5'), c6: carte('c6'), prop: !!v.querySelector('.cmd-box .cmd-prop'), autres: [...v.querySelectorAll('.fam, .idee-wrap, .shop-hero ~ .panel')].filter((x) => x.offsetParent).length,
          vert: [...v.querySelectorAll('.cmd-box *')].filter((e) => { const m = /rgba?\((\d+), (\d+), (\d+)/.exec(getComputedStyle(e).color) || []; return e.children.length === 0 && e.textContent.trim().length > 1 && +m[2] > +m[1] + 40 && +m[2] > +m[3] + 40; }).length, bots: /Kairos|Iris|Chronos/.test(v.querySelector('.cmd-box').textContent),
          dehors: [...v.querySelectorAll('.cmd-box *')].filter((e) => { if (e.closest('details:not([open])') && !e.closest('summary')) return false; const k = e.getBoundingClientRect(); return k.width && k.height && k.right > W + 1; }).length}; };
      await q.addStyleTag({content: '#view *,#view *::before,#view *::after{animation:none!important;transition:none!important;transform:none!important}'}); await q.waitForTimeout(250);
      const a = await q.evaluate(lire);
      if (process.env.CMD_CAPTURE) { await q.screenshot({path: process.env.CMD_CAPTURE + '-1.png'}); await q.evaluate(() => document.querySelector('.cmd-card[data-cmd="c1"]').scrollIntoView({block: 'start'})); await q.waitForTimeout(300); await q.screenshot({path: process.env.CMD_CAPTURE + '-2.png'}); await q.evaluate(() => document.querySelector('.cmd-card[data-cmd="c4"]').scrollIntoView({block: 'center'})); await q.waitForTimeout(300); await q.screenshot({path: process.env.CMD_CAPTURE + '-3.png'}); }
      ok('0.130 Commandes : rien que les commandes sous ce filtre ; tri par date de livraison d’abord puis statut le plus proche (c3, c1 en livraison avant c6 expédiée même jour, puis c2) ; livrée et annulée repliées dans « Commandes passées »', a.autres === 0 && a.ordre.join() === 'c3,c1,c6,c2' && a.ordreFin.join() === 'c5,c4' && !!a.c4 && a.c4.repliee && !!a.c5 && a.c5.repliee, JSON.stringify([a.autres, a.ordre, a.ordreFin, a.c4 && a.c4.repliee, a.c5 && a.c5.repliee]));
      ok('0.120 Commandes : une commande en livraison : l’article, le marchand, la frise (commandée et expédiée faites, en livraison en cours), la date prévue et le transporteur, « Suivre le colis » vers l’adresse du mail, « C’est livré »',
        !!a.c1 && /Lecteur audio pour enfant/.test(a.c1.txt) && /Jouet Exemple/.test(a.c1.txt) && a.c1.statut === 'En livraison' && /^fait:✓Commandée/.test(a.c1.frise[0]) && /^fait:✓Expédiée/.test(a.c1.frise[1]) && /^fait:✓En livraison/.test(a.c1.frise[2]) && a.c1.frise[3] === ':4Livrée' && /Livraison prévue : .+\d\d\/\d\d, par Colissimo/.test(a.c1.txt) && a.c1.suivi === 'https://suivi.example.org/colis/EX12345' && a.c1.acts.includes('C’est livré'), JSON.stringify(a.c1));
      ok('0.120 Commandes : une livraison « entre le … et le … » ; un colis à retirer est en ambre et dit « À toi »', !!a.c2 && /Livraison prévue : entre le .+ et le /.test(a.c2.txt) && !!a.c3 && a.c3.lui && a.c3.statut === 'À retirer' && /^encours:3À retirer/.test(a.c3.frise[2]) && /À toi : ton colis t’attend en point de retrait/.test(a.c3.txt), JSON.stringify([a.c2, a.c3]));
      ok('0.120 Commandes : une commande livrée dit jusqu’à quand la retourner (14 jours, estimé) et n’a plus « C’est livré »', !!a.c4 && a.c4.frise.every((x) => /^fait:/.test(x)) && /Retour possible : jusqu’au .+\d\d\/\d\d \(14 jours après la livraison, estimé\)/.test(a.c4.txt) && !a.c4.acts.includes('C’est livré'), JSON.stringify(a.c4));
      { const g = await q.evaluate(() => Object.fromEntries(['c1', 'c3'].map((id) => [id, [...document.querySelectorAll('#view .cmd-card[data-cmd="' + id + '"] .btn, #view .cmd-card[data-cmd="' + id + '"] button')].map((b) => b.textContent.trim()).filter((t) => /^C’est (livré|retiré)$/.test(t))])));
        ok('0.137 Commandes (sa demande du 2/12) : un colis à retirer en point relais a « C’est retiré », jamais « C’est livré » ; une livraison à domicile garde « C’est livré »', g.c3.join() === 'C’est retiré' && g.c1.join() === 'C’est livré', JSON.stringify(g)); }
      ok('0.120 Commandes : dans la charte (aucun texte vert, aucun bot nommé) et rien ne dépasse de l’écran', a.vert === 0 && !a.bots && a.dehors === 0, JSON.stringify([a.vert, a.bots, a.dehors]));
      /* 0.126.0 (ses retours du 1/12/2026 : « dans les noms il montre le nom des livreurs au lieu du vendeur ; à la base je devrais avoir le nom du produit »,
         « il indique les échantillons mais pas le parfum qui est le produit principal », « l'écran détail ne sert presque à rien : il devrait
         afficher ce qui n'est pas dans l'écran des commandes ») */
      const n = await q.evaluate(() => { const v = document.getElementById('view'), c = (id) => v.querySelector('.cmd-card[data-cmd="' + id + '"]'), t = (id, sel) => ((c(id) && c(id).querySelector(sel)) || {}).textContent || '';
        return {titre2: t('c2', '.cmd-id b'), plus2: t('c2', '.cmd-plus'), plus4: !!(c('c4') && c('c4').querySelector('.cmd-plus')), qui2: t('c2', '.cmd-id small'), qui1: t('c1', '.cmd-id small'), ou1: t('c1', '.cmd-ou'), txt1: c('c1') ? c('c1').innerText : '', retrait3: c('c3') ? c('c3').innerText : ''}; });
      ok('0.126 Commandes : le titre est le produit principal (le parfum, pas le premier échantillon), les autres articles comptés à part (« + 2 autres articles ») ; la ligne du haut nomme le vendeur, la date et le total, jamais le transporteur',
        n.titre2 === 'Parfum inventé 75 ml' && /^\+ 2 autres articles$/.test(n.plus2) && !n.plus4 && /^Boutique Exemple · commandé .+ · 200,00 €$/.test(n.qui2.replace(/[\u00a0\u202f]/g, ' ')) && /^Jouet Exemple/.test(n.qui1) && !/Colissimo/.test(n.qui1), JSON.stringify(n));
      ok('0.126 Commandes : la carte dit où en est le colis (la dernière nouvelle, son heure, qui l’a écrite) ; un colis à retirer donne la date limite du point de retrait', /Dernière nouvelle : .+ à 07:31 · En cours de livraison \(Colissimo\)/.test(n.ou1.replace(/[\u00a0\u202f]/g, ' ')) && /à retirer avant le \d\d\/\d\d/.test(n.retrait3), JSON.stringify([n.ou1, n.retrait3]));
      const fiche = async (id) => { await q.evaluate((i) => document.querySelector('.cmd-card[data-cmd="' + i + '"] .cmd-id b').click(), id);   /* 0.135.0 : toucher la carte ouvre la fiche */
        await q.waitForFunction(() => !document.getElementById('sheet').hidden && !!document.querySelector('#sheet .cmd-fiche'), null, {timeout: 6000}).catch(() => {}); await q.waitForTimeout(450);
        const r = await q.evaluate((i) => { const W = document.documentElement.clientWidth, F = document.querySelector('#sheet .cmd-fiche'), carte = document.querySelector('.cmd-card[data-cmd="' + i + '"]'); if (!F) return null; const sec = (k) => F.querySelector('.cmd-sec[data-sec="' + k + '"]'), tx = (e) => (e ? e.innerText.replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ').trim() : '');
          return {secs: [...F.querySelectorAll('.cmd-sec')].map((x) => x.dataset.sec), contenu: [...F.querySelectorAll('.cmd-arts li')].map(tx), princ: tx(F.querySelector('.cmd-arts li.princ')), prix: [...F.querySelectorAll('.cmd-prix > div')].map(tx), colis: tx(sec('colis')), suivre: ((sec('colis') || F).querySelector('a') || {}).href || '', chrono: [...F.querySelectorAll('.cmd-chrono li')].map(tx), liens: [...F.querySelectorAll('.cmd-chrono a')].map((a) => a.href), facture: tx(sec('facture')), factureLien: ((sec('facture') || document.createElement('i')).querySelector('a') || {}).href || '',
            carte: carte ? carte.innerText : '', dehors: [...F.querySelectorAll('*')].filter((e) => { const k = e.getBoundingClientRect(); return k.width && k.height && (k.right > W + 1 || k.left < -1); }).length, petits: [...F.querySelectorAll('.btn, a.btn')].filter((b) => b.getBoundingClientRect().height < 40).map((b) => b.textContent + ':' + Math.round(b.getBoundingClientRect().height)),
            vert: [...F.querySelectorAll('*')].filter((e) => { const m = /rgba?\((\d+), (\d+), (\d+)/.exec(getComputedStyle(e).color) || []; return e.children.length === 0 && e.textContent.trim().length > 1 && +m[2] > +m[1] + 40 && +m[2] > +m[3] + 40; }).length}; }, id);
        if (process.env.CMD_CAPTURE) await q.screenshot({path: process.env.CMD_CAPTURE + '-fiche-' + id + '.png'});
        await q.evaluate(() => { const b = [...document.querySelectorAll('#sheet button')].find((x) => /^Fermer$/.test(x.textContent.trim())); (b || document.getElementById('sheet-back')).click(); }); await q.waitForFunction(() => document.getElementById('sheet').hidden, null, {timeout: 4000}).catch(() => {}); return r || {secs: [], contenu: [], prix: [], chrono: [], liens: []}; };
      const f2 = await fiche('c2'), f1 = await fiche('c1');
      ok('0.126 Commandes : la fiche montre le contenu complet : chaque article avec sa quantité, sa variante et son prix (« Offert » pour un échantillon), le produit principal en tête ; puis le détail du prix (sous-total, livraison offerte, taxes, total)',
        f2.secs.join() === 'contenu,prix,chrono,facture' && f2.contenu.length === 3 && /^1 × Parfum inventé 75 ml Eau de parfum 200,00 €$/.test(f2.contenu[0]) && f2.princ === f2.contenu[0] && f2.contenu.some((x) => /^2 × Coffret découverte 7 × 1,5 ml Offert$/.test(x)) && f2.prix.join(' | ') === 'Sous-total 200,00 € | Livraison Offerte | dont taxes 33,33 € | Total 200,00 €', JSON.stringify([f2.secs, f2.contenu, f2.prix]));
      ok('0.126 Commandes : la fiche a la facture jointe (son nom, le mail à ouvrir) et, pour un colis parti, le transporteur, le numéro de suivi et « Suivre le colis »', /facture-EX20002\.pdf/.test(f2.facture) && /#all\/f2$/.test(f2.factureLien) && f1.secs.includes('colis') && /Transporteur : Colissimo/.test(f1.colis) && /N° de suivi : 6A01234567890/.test(f1.colis) && f1.suivre === 'https://suivi.example.org/colis/EX12345', JSON.stringify([f2.facture, f2.factureLien, f1.colis, f1.suivre]));
      ok('0.126 Commandes : la chronologie de la fiche : chaque mail, le plus récent en tête, à la minute, avec qui l’a écrit et son mail à ouvrir (quatre pour le lecteur audio, dont « En transit chez Colissimo » que la carte ne montre pas)',
        f1.chrono.length === 4 && /à 07:31 En cours de livraison Colissimo · Ouvrir ce mail$/.test(f1.chrono[0]) && f1.chrono.some((x) => /à 23:40 En transit chez Colissimo Colissimo/.test(x)) && /à 21:14 Commande confirmée Jouet Exemple/.test(f1.chrono[3]) && f1.liens.length === 4 && /#all\/f1d$/.test(f1.liens[0]) && !/En transit chez Colissimo/.test(f1.carte) && !/Housse de transport/.test(f1.carte) && f1.contenu.some((x) => /Housse de transport Rose 18,97 €/.test(x)), JSON.stringify([f1.chrono, f1.liens, f1.contenu]));
      ok('0.126 Commandes : dans la fiche rien ne dépasse de l’écran, aucun bouton sous 40 px, aucun texte vert', f2.dehors === 0 && f1.dehors === 0 && f2.petits.length === 0 && f1.petits.length === 0 && f2.vert === 0 && f1.vert === 0, JSON.stringify([f2.dehors, f1.dehors, f2.petits, f1.petits, f2.vert, f1.vert]));
      const codes = await q.evaluate(async () => {
        const boutons = [...document.querySelectorAll('#view .cmd-card .cmd-code')];
        const ids = boutons.map(b => b.closest('.cmd-card').dataset.cmd);
        const discret = !document.querySelector('.cmd-box').textContent.includes('012345');
        const image = document.createElement('canvas').toDataURL();
        window.__CODES_COLIS.c3[0].visuels = [image];
        document.querySelector('[data-cmd="c3"] .cmd-code').click();
        const pass = document.querySelector('#sheet .cmd-pass');
        const visible = pass?.querySelector('strong')?.textContent === '012345' && pass.querySelector('img')?.src === image && pass.querySelector('a')?.href.endsWith('/f3');
        document.querySelector('#sheet .sheet-close').click();
        return {ids, discret, visible, efface: !document.querySelector('.cmd-codes')};
      });
      ok('0.195 Commandes : bouton sur les seules commandes en cours, code et image à la demande, effacés à la fermeture',
        codes.ids.join() === 'c3,c1,c6,c2' && codes.discret && codes.visible && codes.efface, JSON.stringify(codes));
      await q.waitForTimeout(350);
      await q.evaluate(() => document.querySelector('[data-cmd="c2"] .cmd-id b').click());
      await q.evaluate(() => document.querySelector('#sheet .cmd-code').click());
      ok('0.195 Commandes : depuis la fiche, sans code, accès au mail', await q.evaluate(() => /Aucun code/.test(document.querySelector('#sheet .cmd-codes').textContent) && !!document.querySelector('#sheet .cmd-codes a')));
      await q.evaluate(() => document.querySelector('#sheet .sheet-close').click());
      await q.waitForTimeout(350);
      /* son geste : « C'est livré » */
      await q.evaluate(() => [...document.querySelectorAll('.cmd-card[data-cmd="c1"] .cmd-acts .btn')].find((x) => x.textContent === 'C’est livré').click());
      await q.waitForFunction(() => (document.querySelector('.cmd-card[data-cmd="c1"]') || {dataset: {}}).dataset.statut === 'livree', null, {timeout: 6000}).catch(() => {});
      const b = await q.evaluate(lire);
      ok('0.130 Commandes : « C’est livré » : la commande passe aussitôt dans « Commandes passées » en tête (date du jour), la frise est complète, le retour possible apparaît', !!b.c1 && b.c1.statut === 'Livrée' && b.c1.repliee && !b.ordre.includes('c1') && b.ordreFin[0] === 'c1' && b.c1.frise.every((x) => /^fait:/.test(x)) && /Retour possible : jusqu’au/.test(b.c1.txt), JSON.stringify([b.ordre, b.ordreFin, b.c1]));
      /* sa fiche : la chronologie des mails et ses gestes */
      await q.evaluate(() => document.querySelector('.cmd-card[data-cmd="c2"] .cmd-id b').click());   /* 0.135.0 : la carte, plus le bouton « Détail » */
      await q.waitForFunction(() => !document.getElementById('sheet').hidden && !!document.querySelector('#sheet .cmd-fiche'), null, {timeout: 6000}).catch(() => {});
      const f = await q.evaluate(() => ({titre: document.getElementById('sheet-title').textContent, chrono: [...document.querySelectorAll('#sheet .cmd-chrono li')].map((x) => x.textContent), btns: [...document.querySelectorAll('#sheet .cmd-fiche .btn')].map((x) => x.textContent), txt: document.querySelector('#sheet .cmd-fiche').textContent}));
      ok('0.120 Commandes : la fiche donne les articles, la chronologie des mails et ses gestes (livré, annulée, retournée, ouvrir le mail, retirer)', /^Parfum inventé 75 ml$/.test(f.titre) && /2 ×\s*Coffret découverte/.test(f.txt) && f.chrono.length === 1 && /Commande confirmée/.test(f.chrono[0]) && ['C’est livré', 'Annulée', 'Retournée', 'Ouvrir le mail', 'Retirer de la liste'].every((x) => f.btns.includes(x)), JSON.stringify(f));
      await q.evaluate(() => [...document.querySelectorAll('#sheet .cmd-fiche .btn')].find((x) => x.textContent === 'Annulée').click());
      await q.waitForFunction(() => { const c = document.querySelector('.cmd-card[data-cmd="c2"]'); return !!c && c.dataset.statut === 'annulee'; }, null, {timeout: 6000}).catch(() => {});
      const c = await q.evaluate(lire);
      ok('0.120 Commandes : « Annulée » : elle quitte les commandes en cours et rejoint les commandes repliées', !!c.c2 && c.c2.statut === 'Annulée' && c.c2.repliee && !c.ordre.includes('c2'), JSON.stringify([c.ordre, c.c2]));
      await q.context().close();
    });
    await seg(94, async () => {
      /* 0.120.0 (« il a lu que j'ai acheté ce que je suivais : qu'il me propose de fermer le suivi ») : la proposition dans « Pour moi » */
      const q = await pageWith({grokOff: true, commandes: true}, '#demandes'); await calme(q);
      await q.waitForFunction(() => !!document.querySelector('#view .cmd-prop'), null, {timeout: 8000}).catch(() => {});
      const a = await q.evaluate(() => { const p = document.querySelector('#view .cmd-prop'), W = document.documentElement.clientWidth; if (!p) return null;
        return {tete: (document.querySelector('#view h2') || {}).textContent, txt: p.innerText, btns: [...p.querySelectorAll('.btn')].map((x) => x.textContent), dehors: [...p.querySelectorAll('*')].filter((e) => { const k = e.getBoundingClientRect(); return k.width && k.right > W + 1; }).length}; });
      ok('0.120 Pour moi : en tête, « Achats à confirmer » : la commande lue et la question (fermer le suivi du prix ?), ce que fait le oui, deux boutons', !!a && a.tete === 'Achats à confirmer' && /je ferme le suivi du prix de « Aspirateur Beta V9 Absolute » \?/.test(a.txt) && /« Acheté » et le prix payé \(689,00\s€\)/.test(a.txt) && a.btns.join('|') === 'Oui, fermer le suivi|Non, continuer à suivre' && a.dehors === 0, JSON.stringify(a));
      const n0 = await q.evaluate(() => (document.querySelector('#tabs .tab[data-tab="demandes"] .badge, #tabs .badge') || {}).textContent || '');
      await q.evaluate(() => document.querySelector('#view .cmd-prop .btn.main').click());
      await q.waitForFunction(() => !document.querySelector('#view .cmd-prop'), null, {timeout: 6000}).catch(() => {});
      const b = await q.evaluate(() => ({reste: !!document.querySelector('#view .cmd-prop'), toast: (document.getElementById('toasts') || {}).textContent || '', n: (document.querySelector('#tabs .tab[data-tab="demandes"] .badge, #tabs .badge') || {}).textContent || ''}));
      ok('0.120 Pour moi : « Oui, fermer le suivi » : la proposition part, il est prévenu (« Acheté » dans ses prix suivis), le compte de « Pour moi » baisse', !b.reste && /Suivi fermé/.test(b.toast) && /Acheté/.test(b.toast) && +b.n === +n0 - 1, JSON.stringify([n0, b]));
      await q.context().close();
    });
    await seg(135, async () => {
      /* 0.135.0 (ses captures du 2/12/2026 : « les noms, c'est un peu n'importe quoi », « une commande qu'il a indiquée 2 fois », « dans le nom il rajoute
         commande… commande chez, ça ne sert à rien », « quand tu cliques sur la commande ça fait rien, tu dois cliquer sur Détail ; le bouton Détail
         sert à rien ») ; son QCM : quand c'est flou, une carte dans « Pour moi » ET une notification */
      const q = await pageWith({grokOff: true, commandes: 'doublon'}, '#commandes'); await calme(q);
      await q.addStyleTag({content: '#view *,#view *::before,#view *::after{animation:none!important;transition:none!important;transform:none!important}'}); await q.waitForTimeout(250);
      const lire = () => { const W = document.documentElement.clientWidth, v = document.getElementById('view'), cartes = [...v.querySelectorAll('.cmd-card')], c = (id) => v.querySelector('.cmd-card[data-cmd="' + id + '"]'), t = (id, sel) => ((c(id) && c(id).querySelector(sel)) || {}).textContent || '';
        return {n: cartes.length, commandeChez: cartes.filter((x) => /Commande chez|Commande ·|^Commande$/.test((x.querySelector('.cmd-id b') || {}).textContent || '')).length, detail: cartes.filter((x) => [...x.querySelectorAll('.btn')].some((b) => /^Détail$/.test(b.textContent.trim()))).length,
          t7: t('c7', '.cmd-id b'), m7: t('c7', '.cmd-marque'), q7: t('c7', '.cmd-id small'), t8: t('c8', '.cmd-id b'), q8: t('c8', '.cmd-id small'), t9: t('c9', '.cmd-id b'), q9: t('c9', '.cmd-id small'), meme: !!v.querySelector('.cmd-box .cmd-meme'),
          dehors: [...v.querySelectorAll('.cmd-box *')].filter((e) => { if (e.closest('details:not([open])') && !e.closest('summary')) return false; const k = e.getBoundingClientRect(); return k.width && k.height && (k.right > W + 1 || k.left < -1); }).map((e) => e.className).slice(0, 5),
          petits: [...v.querySelectorAll('.cmd-box .btn')].filter((b) => b.offsetParent && b.getBoundingClientRect().height < 40).map((b) => b.textContent)}; };
      const a = await q.evaluate(lire);
      ok('0.135 Commandes : aucune carte ne s’appelle « Commande chez … » ; le titre est l’article (« Maison de poupée »), la marque à part dessous ; sans article, le titre est le vendeur (pas répété sur la ligne du dessus) ; « Customer Service (…) » n’apparaît plus',
        a.n >= 7 && a.commandeChez === 0 && a.t7 === 'Maison de poupée' && a.m7 === 'Poupees Exemple' && /^Galerie Exemple · commandé /.test(a.q7) && a.t8 === 'Poupées Exemple' && !/Poupées Exemple/.test(a.q8) && /^commandé /.test(a.q8) && a.t9 === 'Coffret de parfums' && /^Parfumerie Exemple · /.test(a.q9) && !/Customer Service|via Operator/.test(JSON.stringify(a)), JSON.stringify(a));
      ok('0.135 Commandes : plus aucun bouton « Détail » sur les cartes ; la question « Est-ce la même commande ? » est aussi en tête des commandes ; rien ne dépasse de l’écran, aucun bouton sous 40 px', a.detail === 0 && a.meme && !a.dehors.length && !a.petits.length, JSON.stringify([a.detail, a.meme, a.dehors, a.petits]));
      /* toucher la carte ouvre la fiche ; « C'est livré » ne l'ouvre pas */
      await q.evaluate(() => { const b = document.querySelector('.cmd-card[data-cmd="c7"] .cmd-id b'); if (b) b.click(); });
      await q.waitForFunction(() => !document.getElementById('sheet').hidden && !!document.querySelector('#sheet .cmd-fiche'), null, {timeout: 5000}).catch(() => {});
      const f = await q.evaluate(() => ({ouverte: !document.getElementById('sheet').hidden && !!document.querySelector('#sheet .cmd-fiche'), titre: (document.getElementById('sheet-title') || {}).textContent || '', txt: (document.querySelector('#sheet .cmd-fiche') || {}).textContent || ''}));
      ok('0.135 Commandes : toucher la carte (son titre) ouvre sa fiche, au nom de l’article', f.ouverte && f.titre === 'Maison de poupée' && /Contenu/.test(f.txt), JSON.stringify(f));
      await q.evaluate(() => { const b = [...document.querySelectorAll('#sheet button')].find((x) => /^Fermer$/.test(x.textContent.trim())); (b || document.getElementById('sheet-back')).click(); }); await q.waitForFunction(() => document.getElementById('sheet').hidden, null, {timeout: 4000}).catch(() => {});
      await q.evaluate(() => { const c = document.querySelector('.cmd-card[data-cmd="c6"]'); if (c) c.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true})); });
      await q.waitForFunction(() => !document.getElementById('sheet').hidden, null, {timeout: 4000}).catch(() => {});
      const clav = await q.evaluate(() => ({ouverte: !document.getElementById('sheet').hidden, titre: (document.getElementById('sheet-title') || {}).textContent || '', focus: (document.querySelector('.cmd-card[data-cmd="c6"]') || {}).tabIndex}));
      ok('0.135 Commandes : la carte se prend au clavier (tabulation, Entrée ouvre la fiche)', clav.ouverte && clav.titre === 'Lampe de bureau LED' && clav.focus === 0, JSON.stringify(clav));
      await q.evaluate(() => { const b = [...document.querySelectorAll('#sheet button')].find((x) => /^Fermer$/.test(x.textContent.trim())); (b || document.getElementById('sheet-back')).click(); }); await q.waitForFunction(() => document.getElementById('sheet').hidden, null, {timeout: 4000}).catch(() => {});
      await q.evaluate(() => { const b = [...document.querySelectorAll('.cmd-card[data-cmd="c1"] .cmd-acts .btn')].find((x) => x.textContent === 'C’est livré'); if (b) b.click(); });
      await q.waitForFunction(() => (document.querySelector('.cmd-card[data-cmd="c1"]') || {dataset: {}}).dataset.statut === 'livree', null, {timeout: 6000}).catch(() => {}); await q.waitForTimeout(400);
      const l = await q.evaluate(() => ({statut: (document.querySelector('.cmd-card[data-cmd="c1"]') || {dataset: {}}).dataset.statut, feuille: !document.getElementById('sheet').hidden}));
      ok('0.135 Commandes : « C’est livré » sur la carte enregistre le geste sans ouvrir la fiche', l.statut === 'livree' && !l.feuille, JSON.stringify(l));
      await q.evaluate(async () => {
        window.__COMMANDES.commandes.find(c => c.id === 'c6').rapprochement = 'Référence de commande';
        window.__COMMANDES.commandes.unshift({id: 'fed', marchand: 'Atelier Lune', expediteur: 'ATELIER LUNE', transportSeul: true, transporteur: 'FedEx',
          commandeLe: '2026-12-01', statut: 'expediee', colis: {numero: '123456789012'}, etapes: [], articles: []});
        await window.__CMD120.load(true);
      });
      const orphelin = q.locator('.cmd-card[data-cmd="fed"]');
      const info = await orphelin.innerText();
      ok('0.200 Colis sans article confirmé : expéditeur en titre et suivi sans action manuelle demandée', /Atelier Lune/.test(info) && /avis du/.test(info) && /123456789012/.test(info) && !/Identifier/.test(info));
      await orphelin.locator('.cmd-id b').click();
      await q.locator('#sheet .cmd-modifier').click();
      await q.locator('#sheet .cmd-identifier input').fill('Casque de voyage');
      await q.locator('#sheet .cmd-nommer').click();
      await q.waitForTimeout(380);
      ok('0.197 Nom choisi visible après enregistrement', (await orphelin.innerText()).includes('Casque de voyage'));
      await orphelin.locator('.cmd-id b').click();
      await q.locator('#sheet .cmd-modifier').click();
      const largeur = await q.evaluate(() => [...document.querySelectorAll('#sheet .cmd-choix')].every(e => e.scrollWidth <= e.clientWidth + 1));
      await q.locator('#sheet [data-rattacher="c6"]').click();
      ok('0.197 Choisir un achat attend confirmation, liste sans débordement', largeur && (await orphelin.count()) === 1 && (await q.locator('#sheet .cmd-confirmer').count()) === 1);
      await q.locator('#sheet .cmd-confirmer').click();
      await q.waitForTimeout(380);
      ok('0.197 Fusion manuelle sans suggestion, une seule carte', !(await orphelin.count()) && (await q.locator('.cmd-card[data-cmd="c6"]').count()) === 1);
      await q.locator('.cmd-card[data-cmd="c6"] .cmd-id b').click();
      ok('0.200 La fiche explique comment le colis a été retrouvé', /Rapprochement automatique.*Référence de commande/.test(await q.locator('#sheet .cmd-fiche').innerText()));
      await q.context().close();
      /* « Pour moi » : la question, ses deux réponses */
      const p = await pageWith({grokOff: true, commandes: 'doublon'}, '#demandes'); await calme(p);
      await p.waitForFunction(() => !!document.querySelector('#view .cmd-meme'), null, {timeout: 8000}).catch(() => {});
      const d = await p.evaluate(() => { const c = document.querySelector('#view .cmd-meme'), W = document.documentElement.clientWidth; if (!c) return null;
        return {txt: c.innerText.replace(/[  ]/g, ' '), btns: [...c.querySelectorAll('.btn')].map((x) => x.textContent), h: [...c.querySelectorAll('.btn')].map((x) => Math.round(x.getBoundingClientRect().height)), tete: [...document.querySelectorAll('#view h2')].map((x) => x.textContent),
          dehors: [...c.querySelectorAll('*')].filter((e) => { const k = e.getBoundingClientRect(); return k.width && (k.right > W + 1 || k.left < -1); }).length, n: (document.querySelector('#tabs .tab[data-tab="demandes"] .badge, #tabs .badge') || {}).textContent || ''}; });
      ok('0.135 Pour moi : « Est-ce la même commande ? » : les deux commandes (article ou vendeur, date, total), « Oui, fusionner » et « Non, deux commandes » (40 px au moins), dans l’écran',
        !!d && d.tete.includes('Commandes en double ?') && /Est-ce la même commande \?/.test(d.txt) && /Maison de poupée/.test(d.txt) && /Galerie Exemple/.test(d.txt) && /Poupées Exemple/.test(d.txt) && /88,90 €/.test(d.txt) && d.btns.join('|') === 'Oui, fusionner|Non, deux commandes' && d.h.every((x) => x >= 40) && d.dehors === 0, JSON.stringify(d));
      await p.evaluate(() => document.querySelector('#view .cmd-meme .btn.main').click());
      await p.waitForFunction(() => !document.querySelector('#view .cmd-meme'), null, {timeout: 6000}).catch(() => {});
      const e = await p.evaluate(() => ({reste: !!document.querySelector('#view .cmd-meme'), toast: (document.getElementById('toasts') || {}).textContent || '', n: (document.querySelector('#tabs .tab[data-tab="demandes"] .badge, #tabs .badge') || {}).textContent || ''}));
      await p.evaluate(() => { location.hash = '#commandes'; }); await calme(p);
      const g = await p.evaluate(() => ({c7: !!document.querySelector('.cmd-card[data-cmd="c7"]'), c8: !!document.querySelector('.cmd-card[data-cmd="c8"]'), meme: !!document.querySelector('.cmd-meme')}));
      ok('0.135 Pour moi : « Oui, fusionner » : la question part, il est prévenu, le compte de « Pour moi » baisse ; dans Commandes il ne reste qu’une commande (celle qui a l’article)',
        !e.reste && /Fusionnée/.test(e.toast) && +e.n === +d.n - 1 && g.c7 && !g.c8 && !g.meme, JSON.stringify([d && d.n, e, g]));
      await p.context().close();
    });
    await seg(95, async () => {
      /* 0.120.0 (sa demande du 30/11/2026 : « me donner la main pour mettre les routines en pause jusqu'au reset hebdomadaire ») */
      const lire = () => { const s = document.getElementById('sheet'); return {ouverte: !s.hidden, boutons: [...s.querySelectorAll('.ra-acts [data-ra]')].map((x) => x.dataset.ra + ':' + x.textContent), reprise: (s.querySelector('[data-ra="reprise"]') || {}).textContent || '', msg: (s.querySelector('.ra-ordre.ko, .ra-msg') || {}).textContent || ''}; };
      { const q = await pageWith({grokOff: true, remise: true}, '#voir-routine-reveil');
        await q.waitForFunction(() => !!document.querySelector('#sheet [data-ra="pause-remise"]'), null, {timeout: 9000}).catch(() => {});
        const a = await q.evaluate(lire);
        ok('0.120 feuille d’une routine : à côté de « Mettre en pause », « En pause jusqu’à la remise à zéro »', a.ouverte && a.boutons.some((x) => x === 'pause:Mettre en pause') && a.boutons.some((x) => x === 'pause-remise:En pause jusqu’à la remise à zéro'), JSON.stringify(a));
        await q.click('#sheet [data-ra="pause-remise"]'); await q.waitForFunction(() => !!document.querySelector('#sheet [data-ra="pause-remise-oui"]'), null, {timeout: 4000}).catch(() => {});
        const b = await q.evaluate(lire);
        ok('0.120 … un appui demande confirmation en donnant la date (« Confirmer : en pause jusqu’au … à … h »)', b.boutons.some((x) => /^pause-remise-oui:Confirmer : en pause jusqu’au \S+ \d\d\/\d\d à \d{1,2} h/.test(x)), JSON.stringify(b.boutons));
        await q.click('#sheet [data-ra="pause-remise-oui"]'); await q.waitForFunction(() => !!document.querySelector('#sheet [data-ra="reprise"]'), null, {timeout: 12000}).catch(() => {});
        const c = await q.evaluate(lire);
        ok('0.120 … confirmé : la routine est en pause, la feuille dit quand elle reprendra seule (« Reprise prévue … à la remise à zéro du forfait »), « Reprendre » reste possible tout de suite', /^Reprise prévue \S+ \d\d\/\d\d à \d{1,2} h( \d\d)?, à la remise à zéro du forfait de la semaine/.test(c.reprise) && c.boutons.some((x) => x === 'reprendre:Reprendre') && !c.boutons.some((x) => /^pause/.test(x)), JSON.stringify(c));
        await q.context().close(); }
      { const q = await pageWith({grokOff: true, remise: true}, '#equipe');
        await q.waitForFunction(() => !!document.querySelector('.hm-hermes [data-ra="tout-pause-remise"]'), null, {timeout: 9000}).catch(() => {});
        const t0 = await q.evaluate(() => [...document.querySelectorAll('.hm-hermes .ra-tout button')].map((x) => x.textContent).join());
        await q.evaluate(() => document.querySelector('.hm-hermes [data-ra="tout-pause-remise"]').click()); await q.waitForFunction(() => !!document.querySelector('.hm-hermes [data-ra="tout-pause-remise-oui"]'), null, {timeout: 4000}).catch(() => {});
        await q.evaluate(() => document.querySelector('.hm-hermes [data-ra="tout-pause-remise-oui"]').click()); await q.waitForFunction(() => !!document.querySelector('.hm-hermes [data-ra="tout-msg"]'), null, {timeout: 9000}).catch(() => {});
        const t2 = await q.evaluate(() => ({msg: (document.querySelector('.hm-hermes [data-ra="tout-msg"]') || {}).textContent || '', W: document.documentElement.clientWidth, dehors: [...document.querySelectorAll('.hm-hermes .ra-tout *')].filter((e) => e.getBoundingClientRect().right > document.documentElement.clientWidth + 1).length}));
        ok('0.120 carte d’Hermes : « Tout en pause jusqu’à la remise à zéro » à côté de « Tout mettre en pause » ; confirmé : « Pause demandée pour n routines, jusqu’au … » ; rien ne dépasse', /Tout mettre en pause,Tout en pause jusqu’à la remise à zéro/.test(t0) && /^Pause demandée pour \d routines?, jusqu’au \S+ \d\d\/\d\d à \d{1,2} h/.test(t2.msg) && t2.dehors === 0, JSON.stringify([t0, t2]));
        await q.context().close(); }
      { /* sans date de remise connue (le garde ne l'a pas lue), le bouton n'existe pas */
        const q = await pageWith({grokOff: true}, '#voir-routine-reveil');
        await q.waitForFunction(() => !!document.querySelector('#sheet [data-ra="pause"]'), null, {timeout: 9000}).catch(() => {});
        ok('0.120 : sans date de remise à zéro connue, la feuille ne propose que « Mettre en pause »', await q.evaluate(() => !!document.querySelector('#sheet [data-ra="pause"]') && !document.querySelector('#sheet [data-ra="pause-remise"]')));
        await q.context().close(); }
    });
    await seg(96, async () => {
      /* 30/11/2026 au soir (ses captures de 16 h) : Travail : ce qui attend son oui en haut ; routines : la phrase du dernier passage entière
         (elle était coupée au milieu d'une ligne) et « réussi » dans la charte ; CRA : les jours centrés dans leur case */
      { const q = await pageWith({grokOff: true, notesTT: true}, '#travail'); await calme(q);
        const a = await q.evaluate(() => [...document.querySelectorAll('#view .trv-card')].map((c) => (c.classList.contains('toi') ? 'toi:' : '') + c.dataset.trv));
        ok('0.120 Travail : les cartes qui attendent son oui sont en tête, avant toutes les autres', a.length >= 2 && a.some((x) => /^toi:/.test(x)) && a.findIndex((x) => !/^toi:/.test(x)) >= a.filter((x) => /^toi:/.test(x)).length, JSON.stringify(a));
        await q.context().close(); }
      { const q = await pageWith({grokOff: true, veilles: true}, '#equipe'); await calme(q);
        await q.waitForFunction(() => !!document.querySelector('.hr9-dit'), null, {timeout: 8000}).catch(() => {});
        await q.evaluate(() => { document.querySelector('.hr9-dit').textContent = 'Prix relus chez trois vendeurs ; un prix sous le seuil déjà signalé, aucune nouvelle baisse ; deux références introuvables chez un vendeur, à revoir dimanche ; le reste est stable depuis une semaine et rien ne demande ton attention.'; });
        const b = await q.evaluate(() => { const vert = (x) => { const m = /rgba?\((\d+), (\d+), (\d+)/.exec(x) || []; return +m[2] > +m[1] + 40 && +m[2] > +m[3] + 40; };
          return {dits: [...document.querySelectorAll('.hr9-dit')].map((x) => [x.scrollHeight <= x.clientHeight + 1, x.textContent.length]), vert: [...document.querySelectorAll('.hr-res')].filter((x) => vert(getComputedStyle(x).color)).length, res: document.querySelectorAll('.hr-res').length}; });
        ok('0.120 routines : la phrase du dernier passage s’affiche en entier (plus de ligne coupée à mi-hauteur)', b.dits.length > 0 && b.dits.every((x) => x[0]), JSON.stringify(b.dits));
        ok('0.120 routines : « réussi » est dans la charte (plus de vert)', b.res > 0 && b.vert === 0, JSON.stringify([b.res, b.vert]));
        await q.context().close(); }
    });
    await seg(97, async () => {
      /* 0.120.0 (sa remarque du 30/11 : « des ralentissements en allant vers et depuis Espaces ; optimise sans compromis »). Profil du processeur :
         en entrant dans Achats, le personnage animé de Kairos (un canevas redessiné image par image) prenait à lui seul le tiers du temps de la
         page ; une fois Grok Bot arrêté, les personnages des bots ne sont plus dessinés : un médaillon fixe, aux couleurs du thème */
      const q = await pageWith({grokOff: true}, '#espaces'), vu = {};
      for (const v of ['achats', 'voyages', 'sorties', 'demandes', 'espaces']) { await q.evaluate((v) => { location.hash = '#' + v; }, v); await calme(q);
        vu[v] = await q.evaluate(() => ({canevas: document.querySelectorAll('#view canvas').length, medaillons: document.querySelectorAll('#view .chr-off').length})); }
      ok('0.120 fluidité : Grok Bot arrêté, plus aucun personnage de bot animé (canevas) dans Achats, Voyages, Sorties, Pour moi ; un médaillon fixe à la place dans Achats', ['achats', 'voyages', 'sorties', 'demandes'].every((v) => vu[v].canevas === 0) && vu.achats.medaillons >= 1, JSON.stringify(vu));
      await q.context().close();
    });
    await seg(98, async () => {
      /* 0.120.0 (sa remarque du 30/11/2026 : « les catégories ne sont pas bien gérées dans Radar ») : il range lui-même une dépense */
      const q = await pageWith({grokOff: true}, '#argent'); await calme(q);
      await q.evaluate(() => { const b = [...document.querySelectorAll('#view .seg button, #view .dm-seg button')].find((x) => /^Fixes/.test(x.textContent)); if (b) b.click(); }); await calme(q);
      await q.evaluate(() => [...document.querySelectorAll('#view button')].find((x) => x.textContent.trim() === 'Ajouter une dépense fixe').click());
      await q.waitForFunction(() => !!document.querySelector('#sheet select[data-rad="cat"]'), null, {timeout: 5000}).catch(() => {});
      const a = await q.evaluate(() => { const c = document.querySelector('#sheet select[data-rad="cat"]'); return c ? {options: [...c.options].map((o) => o.value), valeur: c.value, label: (document.querySelector('#sheet label[for="' + c.id + '"]') || {}).textContent} : null; });
      ok('0.120 Radar : le formulaire d’une dépense fixe a une « Catégorie » (Abonnements, Télécoms, Logement, Assurances, Transport, Enfants, Impôts, Crédit, Autres)', !!a && a.label === 'Catégorie' && a.options.join() === 'Abonnements,Télécoms,Logement,Assurances,Transport,Enfants,Impôts,Crédit,Autres' && a.valeur === 'Autres', JSON.stringify(a));
      await q.context().close();
    });
    await seg(99, async () => {
      /* 0.120.0 (sa demande du 30/11/2026 : « ce qui est en attente, à faire, ou juste nouveau doit avoir une indication pour que j'aille regarder ») */
      const q = await pageWith({grokOff: true, commandes: true, notesTT: true}, '#accueil'); await calme(q); await q.waitForTimeout(2200);   /* les données des espaces se chargent en fond */
      const porte = () => { const d = document.querySelector('#tabs .tab[data-tab="espaces"] .tab-sig'); return d ? (d.classList.contains('lui') ? 'ambre' : 'bleu') : ''; };
      const p0 = await q.evaluate(porte);
      await q.evaluate(() => { location.hash = '#espaces'; }); await calme(q);
      const tuiles = () => Object.fromEntries([...document.querySelectorAll('#view .esp-tile[data-go], #view .esp-row[data-go]')].map((t) => { const s = t.querySelector('.esp-sig'); return [t.dataset.go, s ? (s.classList.contains('lui') ? 'ambre:' + s.textContent : 'bleu') : '']; }));
      const a = await q.evaluate(tuiles);
      ok('0.120 indicateurs : la porte « Espaces » de la barre porte un point ambre quand quelque chose l’attend dans un espace', p0 === 'ambre', JSON.stringify(p0));
      ok('Espaces, pastilles distinctes pour le travail, les prix et les commandes', /^ambre:[1-9]/.test(a.travail || '') && /^ambre:[1-9]/.test(a.achats || '') && /^ambre:[2-9]/.test(a.commandes || ''), JSON.stringify(a));
      /* la mesure se fait tuiles posées (une tuile qui apparaît est inclinée un instant par son animation : contrôle instable sous la charge sinon) */
      await q.addStyleTag({content: '#view *,#view *::before,#view *::after{animation:none!important;transition:none!important;transform:none!important}'}); await q.waitForTimeout(250);
      const dehors = await q.evaluate(() => { const W = document.documentElement.clientWidth; return [...document.querySelectorAll('#view .esp-sig')].filter((e) => { const k = e.getBoundingClientRect(), t = e.parentElement.getBoundingClientRect(); return k.right > t.right || k.top < t.top || k.right > W; }).length; });
      ok('0.120 indicateurs : chaque pastille tient dans sa tuile', dehors === 0, String(dehors));
      await q.context().close();
      /* un changement récent sans rien à faire : point bleu, effacé par la visite. 0.128.0 : sur Travail (l'espace « Second cerveau », qui portait
         ce contrôle, est retiré) ; sans la note à valider, rien n'y attend son geste : seule compte la date de son dernier changement */
      const q2 = await pageWith({grokOff: true, commandes: true}, '#accueil'); await calme(q2); await q2.waitForTimeout(2200);
      await q2.evaluate(() => { location.hash = '#espaces'; }); await calme(q2); const b1 = (await q2.evaluate(tuiles)).travail;
      await q2.evaluate(() => { location.hash = '#travail'; }); await calme(q2); await q2.evaluate(() => { location.hash = '#espaces'; }); await calme(q2); const b2 = (await q2.evaluate(tuiles)).travail;
      ok('0.120 indicateurs : un espace changé depuis sa dernière visite, sans rien qui l’attende (ici Travail) : point bleu sur l’espace ; il y entre, le point s’en va', b1 === 'bleu' && b2 === '', JSON.stringify([b1, b2]));
      await q2.context().close();
    });
    await seg(100, async () => {
      /* 0.121.0 (sa demande du 30/11/2026 : « ça manque encore de prise d'initiative » ; son QCM : les quatre cas) : ce que JARVIS a remarqué
         dans ses mails arrive dans « Pour moi » ; un délai qui expire se lit sur la commande */
      const q = await pageWith({grokOff: true, initiatives: true}, '#demandes'); await calme(q);
      await q.waitForFunction(() => document.querySelectorAll('#view .ini-card').length === 3, null, {timeout: 8000}).catch(() => {});
      await q.addStyleTag({content: '*,*::before,*::after{animation:none!important;transition:none!important}'});
      const lire = () => { const W = document.documentElement.clientWidth, cs = [...document.querySelectorAll('#view .ini-card')], pan = cs[0] ? cs[0].closest('.panel, section') : null;
        return {tete: pan ? (pan.querySelector('h2') || {}).textContent : '', premier: (document.querySelector('#view h2') || {}).textContent, n: (document.querySelector('#tabs .tab[data-tab="demandes"] .badge') || {}).textContent || '',
          cartes: cs.map((c) => ({g: c.dataset.genre, txt: c.querySelector('p').textContent, oui: !!c.querySelector('.ndf-etat'), ambre: !!c.querySelector('.ndf-etat') && /251, 191, 36/.test(getComputedStyle(c.querySelector('.ndf-etat')).borderTopColor), btns: [...c.querySelectorAll('.btn')].map((x) => x.textContent.trim()), mail: (c.querySelector('a.btn') || {}).href || '',
            dehors: [c, ...c.querySelectorAll('*')].filter((e) => { const k = e.getBoundingClientRect(); return k.width && (k.right > W + 1 || k.left < -1); }).length, coupe: [...c.querySelectorAll('p, small')].filter((e) => e.scrollWidth > e.clientWidth + 1).length}))}; };
      const a = await q.evaluate(lire), g = (k) => a.cartes.find((c) => c.g === k) || {btns: []};
      ok('0.121 Pour moi : en tête, « JARVIS a remarqué » : trois cartes (une réponse, une date, un document demandé), chacune dit ce qu’il a lu', a.premier === 'JARVIS a remarqué' && a.cartes.length === 3 && /Claire Exemple t’a répondu/.test(g('reponse').txt) && /14 h 30.*agenda \?/.test(g('date').txt) && /te demande un document.*tâche \?/.test(g('document').txt), JSON.stringify(a));
      ok('0.121 Pour moi : les boutons de chaque cas (réponse : ouvrir le mail, vu ; date : oui à mon agenda, non ; document : oui crée la tâche, non) ; le mail s’ouvre dans Gmail', g('reponse').btns.join('|') === 'Ouvrir le mail|Vu' && /^https:\/\/mail\.google\.com\//.test(g('reponse').mail) && g('date').btns.join('|') === 'Oui, à mon agenda|Voir le mail|Non' && g('document').btns.join('|') === 'Oui, crée la tâche|Voir le mail|Non', JSON.stringify(a.cartes.map((c) => c.btns)));
      ok('0.121 Pour moi : la pastille ambre « Attend ton oui » seulement sur ce qui attend un oui (date, document), pas sur une simple réponse reçue', g('date').oui && g('date').ambre && g('document').oui && g('document').ambre && !g('reponse').oui && !g('reponse').ambre, JSON.stringify(a.cartes.map((c) => [c.g, c.oui, c.ambre])));
      ok('0.121 Pour moi : rien ne dépasse de l’écran ni n’est coupé, même avec un objet de mail long ; les trois comptent dans « Pour moi »', a.cartes.every((c) => c.dehors === 0 && c.coupe === 0) && +a.n >= 3, JSON.stringify([a.n, a.cartes.map((c) => [c.dehors, c.coupe])]));
      await q.evaluate(() => document.querySelector('#view .ini-card[data-genre="date"] .btn.main').click());
      await q.waitForFunction(() => !document.querySelector('#view .ini-card[data-genre="date"]'), null, {timeout: 6000}).catch(() => {});
      const b = await q.evaluate(() => ({reste: document.querySelectorAll('#view .ini-card').length, toast: (document.getElementById('toasts') || {}).textContent || '', n: (document.querySelector('#tabs .tab[data-tab="demandes"] .badge') || {}).textContent || ''}));
      ok('0.121 Pour moi : « Oui, à mon agenda » : la carte part, il est prévenu (ajouté à son agenda, le jour dit), le compte baisse', b.reste === 2 && /agenda/i.test(b.toast) && +b.n === +a.n - 1, JSON.stringify([a.n, b]));
      await q.evaluate(() => { document.getElementById('toasts').textContent = ''; [...document.querySelectorAll('#view .ini-card[data-genre="reponse"] .btn')].find((x) => x.textContent.trim() === 'Vu').click(); });
      await q.waitForFunction(() => !document.querySelector('#view .ini-card[data-genre="reponse"]'), null, {timeout: 6000}).catch(() => {});
      await q.evaluate(() => { [...document.querySelectorAll('#view .ini-card[data-genre="document"] .btn')].find((x) => x.textContent.trim() === 'Non').click(); });
      await q.waitForFunction(() => !document.querySelector('#view .ini-card'), null, {timeout: 6000}).catch(() => {});
      const c = await q.evaluate(() => ({reste: document.querySelectorAll('#view .ini-card').length, tete: [...document.querySelectorAll('#view h2')].map((x) => x.textContent), toast: (document.getElementById('toasts') || {}).textContent || ''}));
      ok('0.121 Pour moi : « Vu » et « Non » retirent leur carte ; le bloc « JARVIS a remarqué » disparaît quand il est vide ; un non dit qu’il ne sera pas reproposé', c.reste === 0 && !c.tete.includes('JARVIS a remarqué') && /plus/i.test(c.toast), JSON.stringify(c));
      await q.context().close();
      /* 30/11/2026 (trouvé en mesurant la 0.121.0) : ces cartes déclaraient un bord ambre que le thème ne dessinait pas (son bord est un dégradé
         teinté par --tint) : ce qui attend son oui porte maintenant la teinte ambre du thème, bord et halo */
      { const qa = await pageWith({grokOff: true, initiatives: true, commandes: true, notesTT: true}, '#demandes'); await calme(qa);
        await qa.waitForFunction(() => document.querySelectorAll('#view .ini-card').length === 3 && !!document.querySelector('#view .cmd-prop') && !!document.querySelector('#view .ndf-card'), null, {timeout: 8000}).catch(() => {});
        const t = await qa.evaluate(() => { const lire = (sel) => { const c = document.querySelector('#view ' + sel); if (!c) return null; const k = getComputedStyle(c); return {tint: k.getPropertyValue('--tint').trim().toLowerCase(), halo: k.boxShadow, bord: k.backgroundImage.slice(-220)}; };
          return {date: lire('.ini-card[data-genre="date"]'), doc: lire('.ini-card[data-genre="document"]'), rep: lire('.ini-card[data-genre="reponse"]'), achat: lire('.cmd-prop'), note: lire('.ndf-card')}; });
        const ambre = (x) => !!x && x.tint === '#fbbf24';
        ok('ambre : les cartes qui attendent son oui (une date, un document demandé, un achat à confirmer, une note de frais) portent la teinte ambre du thème, bord et halo ; une simple réponse reçue garde la teinte de la page',
          ambre(t.date) && ambre(t.doc) && ambre(t.achat) && ambre(t.note) && !!t.rep && t.rep.tint !== '#fbbf24' && t.date.halo !== t.rep.halo && t.date.bord !== t.rep.bord, JSON.stringify({date: t.date && t.date.tint, doc: t.doc && t.doc.tint, achat: t.achat && t.achat.tint, note: t.note && t.note.tint, rep: t.rep && t.rep.tint}));
        await qa.context().close(); }
      /* la notification mène à sa carte */
      const q2 = await pageWith({grokOff: true, initiatives: true}, '#accueil'); await calme(q2);
      await q2.evaluate(() => { location.hash = '#voir-initiative-i3'; });
      await q2.waitForFunction(() => !!document.querySelector('#view .ini-card[data-ini="i3"].vise'), null, {timeout: 8000}).catch(() => {});
      const v = await q2.evaluate(() => ({onglet: (document.querySelector('#tabs .tab.is-on, #tabs .tab[aria-current="page"], #tabs .tab.on') || {}).dataset || {}, vise: !!document.querySelector('#view .ini-card[data-ini="i3"].vise'), hash: location.hash}));
      ok('0.121 notification : « /#voir-initiative-<id> » ouvre « Pour moi » sur sa carte', v.vise && v.hash === '#demandes', JSON.stringify(v));
      await q2.context().close();
      /* un délai qui expire, sur la commande */
      const q3 = await pageWith({grokOff: true, commandes: 'delai'}, '#commandes'); await calme(q3);
      await q3.addStyleTag({content: '*,*::before,*::after{animation:none!important;transition:none!important}'});
      await q3.evaluate(() => { const d = document.querySelector('#view details.cmd-fin'); if (d) d.open = true; });
      const d = await q3.evaluate(() => { const W = document.documentElement.clientWidth, cs = [...document.querySelectorAll('#view .cmd-box > .cmd-card')], al = (id) => { const x = document.querySelector('#view .cmd-card[data-cmd="' + id + '"] .cmd-alerte'); return x ? {txt: x.textContent, ambre: /251, 191, 36/.test(getComputedStyle(x).borderTopColor + getComputedStyle(x).color + getComputedStyle(x.querySelector('.ic') || x).color), dehors: x.getBoundingClientRect().right > W + 1} : null; };
        return {ordre: cs.map((x) => x.dataset.cmd), c4Repliee: !!document.querySelector('#view details.cmd-fin .cmd-card[data-cmd="c4"]'), c4: al('c4'), c3: al('c3'), c1: al('c1'), retour4: [...document.querySelectorAll('#view .cmd-card[data-cmd="c4"] .cmd-faits li')].filter((x) => /retour possible/i.test(x.textContent)).length}; });
      ok('0.130 Commandes : le colis qui attend depuis cinq jours passe en tête en ambre ; la commande livrée reste dans « Commandes passées » avec son info de retour (une seule ligne « Retour »)',
        d.c4Repliee && !!d.c4 && /retour possible encore 2 jours/i.test(d.c4.txt) && d.c4.ambre && !d.c4.dehors && !!d.c3 && /depuis 5 jours/.test(d.c3.txt) && !d.c1 && d.retour4 === 1 && d.ordre[0] === 'c3' && !d.ordre.includes('c4'), JSON.stringify(d));
      await q3.context().close();
    });
    await seg(173, async () => {
      /* 0.177.0 (7/12/2026 ; défauts constatés : deux cartes pour un même mail, rien de ce que l'assistant a réglé ne remontait) : une carte
         par sujet, ce que l'assistant a fait sur le fil, le dossier lié ; mesuré à la largeur de son iPhone */
      const q = await pageWith({grokOff: true, initiatives: 'suivi'}, '#demandes'); await calme(q);
      await q.waitForFunction(() => document.querySelectorAll('#view .ini-card').length === 3, null, {timeout: 8000}).catch(() => {});
      await q.addStyleTag({content: '*,*::before,*::after{animation:none!important;transition:none!important}'});
      const lire = () => { const W = document.documentElement.clientWidth, cs = [...document.querySelectorAll('#view .ini-card')];
        return {W, n: (document.querySelector('#tabs .tab[data-tab="demandes"] .badge') || {}).textContent || '', cartes: cs.map((c) => ({id: c.dataset.ini, g: c.dataset.genre, tete: (c.querySelector('.item-bot') || {}).textContent || '', txt: c.querySelector('p').textContent, oui: !!c.querySelector('.ndf-etat'),
          suivi: [...c.querySelectorAll('small.ini-suivi')].map((x) => x.textContent), dossier: (c.querySelector('.ini-dossier') || {}).textContent || '', btns: [...c.querySelectorAll('.btn')].map((x) => x.textContent.trim()),
          dehors: [c, ...c.querySelectorAll('*')].filter((e) => { const k = e.getBoundingClientRect(); return k.width && (k.right > W + 1 || k.left < -1); }).length, coupe: [...c.querySelectorAll('p, small, .ini-dossier, .item-bot')].filter((e) => e.scrollWidth > e.clientWidth + 1).length}))}; };
      const a = await q.evaluate(lire), c1 = a.cartes.find((c) => c.id === 's1') || {btns: [], suivi: []}, c2 = a.cartes.find((c) => c.id === 's2') || {btns: [], suivi: []}, c3 = a.cartes.find((c) => c.id === 's3') || {btns: [], suivi: []};
      ok('0.177 Pour moi : une réponse qui donne une date fait UNE carte, qui dit les deux et attend son oui (oui à mon agenda, ouvrir le mail, non)', a.cartes.length === 3 && c1.g === 'date' && c1.tete === 'Tes mails · une réponse, avec une date' && /t’a répondu/.test(c1.txt) && /agenda \?/.test(c1.txt) && c1.oui && c1.btns.join('|') === 'Oui, à mon agenda|Ouvrir le mail|Non', JSON.stringify(a.cartes.map((c) => [c.id, c.g, c.tete, c.btns])));
      ok('0.177 Pour moi : ce que son assistant a fait sur le fil se lit sur la carte (brouillon prêt ; traité, avec ce qui lui reste) ; rien quand il n’a rien fait', /OpenBot a préparé une réponse/.test(c1.suivi.join()) && /OpenBot l’a traité/.test(c2.suivi.join()) && c3.suivi.length === 0, JSON.stringify(a.cartes.map((c) => c.suivi)));
      ok('0.177 Pour moi : le dossier lié en étiquette ; les deux cartes du même dossier se suivent ; une carte sans dossier n’en porte pas', /^Dossier : Assurance emprunteur/.test(c2.dossier) && c2.dossier === c3.dossier && !c1.dossier && Math.abs(a.cartes.indexOf(c2) - a.cartes.indexOf(c3)) === 1 && /2 mails sur ce sujet/.test(c2.txt), JSON.stringify(a.cartes.map((c) => [c.id, c.dossier])));
      ok('0.177 Pour moi : rien ne dépasse de l’écran ni n’est coupé (objet long, étiquette de dossier longue, ligne de suivi longue) ; trois cartes comptées, pas cinq', a.cartes.every((c) => c.dehors === 0 && c.coupe === 0) && a.W <= 430, JSON.stringify([a.W, a.n, a.cartes.map((c) => [c.dehors, c.coupe])]));
      await q.evaluate(() => document.querySelector('#view .ini-card[data-ini="s1"] .btn.main').click());
      await q.waitForFunction(() => !document.querySelector('#view .ini-card[data-ini="s1"]'), null, {timeout: 6000}).catch(() => {});
      const b = await q.evaluate(() => ({reste: document.querySelectorAll('#view .ini-card').length, toast: (document.getElementById('toasts') || {}).textContent || ''}));
      ok('0.177 Pour moi : son oui sur la carte regroupée la retire en une fois (plus de seconde carte « réponse » pour le même mail)', b.reste === 2 && /agenda/i.test(b.toast), JSON.stringify(b));
      await q.context().close();
    });
    await seg(185, async () => {
      /* 0.185.0 (8/12/2026) : « Sujets ». Le registre de ses affaires (maquette : __SCEN.registre) : « À statuer » en pile, les sujets par état,
         la fiche d'un sujet (ce qui est prêt pour lui, ses réponses, son histoire), l'inventaire des 3 mois, la tuile et la ligne de « Pour moi » */
      const dehors = () => { const W = document.documentElement.clientWidth, v = document.getElementById('view'); return [...v.querySelectorAll('*')].filter((x) => { const r = x.getBoundingClientRect(); return r.width > 0 && (r.right > W + 1 || r.left < -1) && !x.closest('details:not([open])'); }).map((x) => String(x.className || x.tagName)).slice(0, 6); };
      const petits = () => [...document.querySelectorAll('#view button, #view a.btn, #view summary')].filter((x) => { const r = x.getBoundingClientRect(); return r.width > 0 && r.height < 43.5 && !x.closest('details:not([open])'); }).map((x) => String(x.className) + ' ' + Math.round(x.getBoundingClientRect().height));
      const coupes = () => [...document.querySelectorAll('#view .btn')].filter((x) => x.getBoundingClientRect().width > 0 && x.scrollWidth > x.clientWidth + 1).map((x) => x.textContent.trim());
      { const q = await pageWith({registre: true}, '#sujets'); await calme(q); const e0 = errs.length;
        await q.addStyleTag({content: '*,*::before,*::after{animation:none!important;transition:none!important}'});
        const L = await q.evaluate(() => ({W: document.documentElement.clientWidth, tete: (document.querySelector('.sj-tete') || {}).innerText || '', pile: (document.querySelector('.sj-statuer .vi-titre') || {}).textContent, dirais: (document.querySelector('.sj-statuer .vj-une') || {}).textContent, pos: (document.querySelector('.vj-pile-pos') || {}).textContent,
          bar: [...document.querySelectorAll('.sj-bar4 .btn')].map((x) => x.textContent.trim()), grp: [...document.querySelectorAll('.sj-grp')].map((x) => x.textContent), rows: [...document.querySelectorAll('.sj-row')].map((x) => x.dataset.sujet + ':' + x.dataset.etat), plies: [...document.querySelectorAll('.vj-plie summary')].map((x) => x.textContent)}));
        const d1 = await q.evaluate(dehors), p1 = await q.evaluate(petits), k1 = await q.evaluate(coupes);
        ok('0.185 Sujets : la liste dit combien sont en cours et ce qui est prêt pour lui ; « À statuer » est une pile, une carte à la fois, avec ce que JARVIS en dirait et quatre réponses ; les sujets sont rangés par état, les clos repliés',
          /4 sujets en cours/.test(L.tete) && /2 avec quelque chose de prêt pour toi/.test(L.tete) && /3 à statuer/.test(L.tete) && L.pile === 'Passeport à refaire' && /à toi d’agir/.test(L.dirais) && L.pos === '1 sur 3' && L.bar.join() === 'Écarté,Traité,Bloqué,En cours'
          && L.grp.join() === 'Prêt pour toi,En cours,En attente d’une réponse' && L.rows.slice(0, 2).join() === 's-a1b2c3d4:attend_lui,s-b2c3d4e5:bloque' && L.plies.join() === 'Récurrents en sommeil (1),Traités (1),Écartés (1)', JSON.stringify(L));
        ok('0.185 Sujets : dans la liste, rien ne dépasse, aucun bouton sous 44 px, aucun libellé coupé (largeur de son iPhone)', L.W <= 430 && !d1.length && !p1.length && !k1.length, JSON.stringify([L.W, d1, p1, k1]));
        await q.evaluate(() => document.querySelector('.sj-bar4 .btn.main').click()); await q.waitForTimeout(500);
        const S2 = await q.evaluate(() => ({pos: (document.querySelector('.vj-pile-pos') || {}).textContent, pile: (document.querySelector('.sj-statuer .vi-titre') || {}).textContent, pret: [...document.querySelectorAll('.sj-row')].slice(0, 3).map((x) => x.dataset.sujet + ':' + x.dataset.etat), toast: (document.getElementById('toasts') || {}).textContent || ''}));
        ok('0.185 Sujets : « En cours » statue la carte (elle rejoint « Prêt pour toi » : sa liste de pièces l’attend), la pile passe à la suivante, et il est dit ce que JARVIS en fait', S2.pos === '1 sur 2' && S2.pile === 'Inscription au centre de loisirs' && S2.pret.includes('s-e5f6a7b8:en_cours') && /je prépare la suite/.test(S2.toast), JSON.stringify(S2));
        await q.evaluate(() => document.querySelector('.sj-row[data-sujet="s-a1b2c3d4"]').click()); await q.waitForTimeout(600);
        const F = await q.evaluate(() => ({titre: (document.querySelector('.sj-titre') || {}).textContent, faits: [...document.querySelectorAll('.sj-hero .sj-fait')].map((x) => x.textContent).join('|'), but: (document.querySelector('.sj-hero .sj-but') || {}).textContent || '', etape: (document.querySelector('.sj-etape') || {}).textContent || '', suivi: (document.querySelector('.sj-suivi-l') || {}).textContent || '', props: [...document.querySelectorAll('.sj-prop')].map((x) => x.dataset.genre + ':' + [...x.querySelectorAll('.btn, .vj-plus-tard')].map((y) => y.textContent.trim()).join('|')),
          gmail: (document.querySelector('.sj-prop[data-genre="brouillon"] a') || {}).href || '', hist: document.querySelectorAll('.sj-hist li').length, fil: (document.querySelector('.sj-hist a') || {}).href || '', actes: [...document.querySelectorAll('.sj-choix .btn, .sj-outils .btn')].map((x) => x.textContent.trim()).join()}));   /* 0.214.0 : la fiche « Parcours » (les états sous « Ce qui t’attend », les outils à part) */
        const d2 = await q.evaluate(dehors), p2 = await q.evaluate(petits), k2 = await q.evaluate(coupes);
        ok('0.185 Sujets : la fiche dit où en est le sujet (« réglé quand », prochaine étape, dates, ce qu’il coûte, suivi), ce qui est prêt pour lui (le brouillon s’ouvre dans Gmail ; fait, pas ça, plus tard, ou ses mots), ses gestes sur le sujet et toute son histoire',
          F.titre === 'Cantine : facture de novembre' && /^Réglé quand : Facture réglée/.test(F.but) && /^À toi : Payer la facture/.test(F.etape) && /date limite de paiement/.test(F.faits) && /86,40 €/.test(F.faits) && /^Vu le .* prochain point le /.test(F.suivi) && F.props.length === 2 && /^brouillon:Ouvrir le brouillon dans Gmail\|Répondre\|Pas ça\|C’est fait\|Plus tard$/.test(F.props[0]) && /^geste:Ouvrir le lien\|/.test(F.props[1])
          && /mail\.google\.com\/mail\/#drafts\?compose=r-555$/.test(F.gmail) && F.hist === 6 && /mail\.google\.com/.test(F.fil) && F.actes === 'En cours,J’attends une réponse,Bloqué,Traité,Écarté,Rappelle-moi le…,Refais le point,Réunir ou ranger avec…,Rendre unique', JSON.stringify(F));
        ok('0.185 Sujets : dans la fiche, rien ne dépasse, aucun bouton sous 44 px, aucun libellé coupé', !d2.length && !p2.length && !k2.length, JSON.stringify([d2, p2, k2]));
        await q.evaluate(() => document.querySelector('.sj-prop[data-genre="geste"] .sj-rep .btn.main').click()); await q.waitForTimeout(500);
        const F2 = await q.evaluate(() => ({props: [...document.querySelectorAll('.sj-prop')].map((x) => x.dataset.genre).join(), h0: (document.querySelector('.sj-hist li .sj-hist-t') || {}).textContent, deja: (document.querySelector('.vj-plie[data-grp="reponses"] summary') || {}).textContent}));
        ok('0.185 Sujets : « C’est fait » retire la proposition, l’écrit en tête de l’histoire et la range dans « déjà proposé »', F2.props === 'brouillon' && /^Fait, ou d’accord : « Payer la cantine/.test(F2.h0) && /déjà proposé \(2\)/.test(F2.deja), JSON.stringify(F2));
        await q.evaluate(() => document.querySelector('.sj-retour').click()); await q.waitForTimeout(400);
        await q.evaluate(() => document.querySelector('.sj-row[data-sujet="s-b2c3d4e5"]').click()); await q.waitForTimeout(600);
        const Q = await q.evaluate(() => ({q: (document.querySelector('.sj-prop[data-genre="question"] .vi-titre') || {}).textContent, opts: [...document.querySelectorAll('.sj-opt')].map((x) => x.textContent), retard: (document.querySelector('.sj-fiche .sj-fait.retard') || {}).textContent}));
        const d3 = await q.evaluate(dehors), p3 = await q.evaluate(petits);
        await q.evaluate(() => document.querySelector('.sj-opt').click()); await q.waitForTimeout(500);
        const Q1 = await q.evaluate(() => !document.querySelector('.sj-fiche') && !!document.querySelector('.sj-tete'));   /* 0.214.0 : sa réponse à la dernière proposition ramène à la liste */
        await q.evaluate(() => document.querySelector('.sj-row[data-sujet="s-b2c3d4e5"]').click()); await q.waitForTimeout(600);
        const Q2 = await q.evaluate(() => ({props: document.querySelectorAll('.sj-prop').length, h0: (document.querySelector('.sj-hist li .sj-hist-t') || {}).textContent}));
        ok('0.185 Sujets : un sujet reporté deux fois porte une question « qu’est-ce qui bloque ? » avec ses réponses toutes prêtes ; une réponse touchée entre dans l’histoire ; rien ne dépasse',
          /Qu’est-ce qui bloque/.test(Q.q) && Q.opts.length === 4 && /En retard de 9 j/.test(Q.retard) && Q1 && Q2.props === 0 && /^Sa réponse à « Qu’est-ce qui bloque pour l’assurance \? » : « Pas le temps/.test(Q2.h0) && !d3.length && !p3.length && errs.length === e0, JSON.stringify([Q, Q1, Q2, d3, p3, errs.slice(e0)]));
        await q.context().close(); }
      { const q = await pageWith({registre: true}, '#espaces'); await calme(q);
        const T = await q.evaluate(() => { const g = document.querySelector('.esp-grid'), t = g && g.querySelector('[data-go="sujets"]'), sg = t && t.querySelector('.esp-sig.lui'); return t ? {premier: g.firstElementChild === t, v: t.querySelector('.esp-v').textContent, s: t.querySelector('.esp-s').textContent, sig: !!sg, sigTxt: sg ? sg.textContent : ''} : null; });
        await q.evaluate(() => { location.hash = '#demandes'; }); await calme(q);
        const P = await q.evaluate(() => { const x = document.getElementById('sj-pm'), W = document.documentElement.clientWidth; return x ? {txt: x.innerText.replace(/\s+/g, ' '), h: Math.round(x.getBoundingClientRect().height), dehors: +(x.getBoundingClientRect().right > W + 1)} : null; });
        await q.evaluate(() => { location.hash = '#voir-sujet-s-c3d4e5f6'; }); await q.waitForTimeout(900);
        const V = await q.evaluate(() => (document.querySelector('.sj-titre') || {}).textContent);
        ok('0.185 Sujets : la tuile est en tête d’Espaces avec son signal ; « Pour moi » porte une ligne « Tes sujets » ; l’adresse d’une notification (#voir-sujet-…) ouvre la fiche',
          !!T && T.premier && T.v === '2 prêts pour toi' && T.s === '3 à statuer' && T.sig && T.sigTxt === '5' && !!P && /2 ont quelque chose de prêt pour toi, 3 à statuer/.test(P.txt) && P.h >= 44 && !P.dehors && V === 'Lave-linge à remplacer', JSON.stringify([T, P, V]));
        await q.context().close(); }
      { const q = await pageWith({registre: 'jamais'}, '#sujets'); await calme(q);
        const J = await q.evaluate(() => ({inv: (document.querySelector('.sj-inv') || {}).innerText || '', b: [...document.querySelectorAll('.sj-inv .btn')].map((x) => x.textContent.trim()).join()}));
        await q.evaluate(() => { window.__SJ_DELAI = 1200; window.__SJ_SUIVI = 600; document.querySelector('.sj-inv .btn.main').click(); }); await q.waitForTimeout(400);
        const J2 = await q.evaluate(() => (document.querySelector('.sj-inv') || {}).innerText || '');
        await jusqua(q, () => !document.querySelector('.sj-inv'));
        const J3 = await q.evaluate(() => !document.querySelector('.sj-inv'));
        await q.evaluate(() => document.querySelector('.sj-tete .btn').click()); await q.waitForTimeout(300); await q.fill('#sj-nouveau input', 'Changer de médecin traitant'); await q.evaluate(() => document.querySelector('#sj-nouveau .btn.main').click()); await q.waitForTimeout(700);
        const N = await q.evaluate(() => ({titre: (document.querySelector('.sj-titre') || {}).textContent, h0: (document.querySelector('.sj-hist li .sj-hist-t') || {}).textContent}));
        ok('0.185 Sujets : sans inventaire, l’écran propose de relire ses 3 derniers mois ; lancé, il dit où il en est et se relit seul jusqu’à la fin ; « Nouveau » ouvre un sujet et montre sa fiche',
          /Aucun sujet encore/.test(J.inv) && J.b === 'Les 3 derniers mois,Le dernier mois' && /Inventaire de tes 3 derniers mois en cours/.test(J2) && /semaine 3 sur 13/.test(J2) && J3 && N.titre === 'Changer de médecin traitant' && /^Sujet ouvert par lui/.test(N.h0), JSON.stringify([J, J2, J3, N]));
        await q.context().close(); }
      { const q = await page('#espaces'); await calme(q); const sans = await q.evaluate(() => !!document.querySelector('[data-go="sujets"]')); await q.context().close();
        const r = await pageWith({registre: 'panne'}, '#sujets'); await calme(r); const pa = await r.evaluate(() => (document.querySelector('.vj-panne') || {}).innerText || ''); await r.context().close();
        ok('0.185 Sujets : la maquette sans son scénario ne pose pas la tuile ; un serveur muet est dit à l’écran, avec « Réessayer »', !sans && /Tes sujets ne s’affichent pas/.test(pa) && /Réessayer/.test(pa), JSON.stringify([sans, pa])); }
    });
    await seg(187, async () => {
      /* 0.187.0 et 0.188.0 (8/12/2026) : l'inventaire se lance sur un mois d'abord, puis sur les deux mois d'avant ; les sujets en service, le panneau
         « Dossiers » d'Équipe › Demandes laisse place à un renvoi vers Sujets, et la recherche trouve les sujets (plus les dossiers) */
      { const q = await pageWith({registre: 'jamais'}, '#sujets'); await calme(q); const e0 = errs.length;
        const mes = () => { const W = document.documentElement.clientWidth, i = document.querySelector('.sj-inv'), bs = [...document.querySelectorAll('.sj-inv .btn')];
          return {b: bs.map((x) => x.textContent.trim()).join(), petits: bs.filter((x) => x.getBoundingClientRect().height < 43.5).length, coupes: bs.filter((x) => x.scrollWidth > x.clientWidth + 1).length,
            dehors: i ? [i, ...i.querySelectorAll('*')].filter((x) => { const r = x.getBoundingClientRect(); return r.width > 0 && (r.right > W + 1 || r.left < -1); }).length : 0, t: i ? i.innerText : '', inv: i ? i.dataset.inv : '',
            ecart: (() => { const t = i && i.querySelector('p'), g = i && i.querySelector('.vj-btns'); return t && g ? Math.round(g.getBoundingClientRect().top - t.getBoundingClientRect().bottom) : 99; })()}; };
        const A = await q.evaluate(mes);
        await q.evaluate(() => { window.__SJ_DELAI = 1200; window.__SJ_SUIVI = 600; const b = [...document.querySelectorAll('.sj-inv .btn')].find((x) => /dernier mois/.test(x.textContent)); if (b) b.click(); }); await q.waitForTimeout(400);
        const B = await q.evaluate(mes);
        await jusqua(q, () => (document.querySelector('.sj-inv') || {dataset: {}}).dataset.inv === 'reste');
        const C = await q.evaluate(mes);
        await q.evaluate(() => { const b = document.querySelector('.sj-inv[data-inv="reste"] .btn'); if (b) b.click(); }); await q.waitForTimeout(400);
        const D = await q.evaluate(mes);
        await jusqua(q, () => !document.querySelector('.sj-inv'));
        const E = await q.evaluate(() => !document.querySelector('.sj-inv'));
        ok('0.187 Sujets : sans inventaire, deux boutons (les 3 derniers mois, le dernier mois), entiers, dans l’écran et détachés du texte (10 px au moins) ; « Le dernier mois » lit 5 semaines et le dit ; fini, l’écran propose les deux mois d’avant (« Les relire »), qui lit les 9 semaines restantes, puis le bloc s’efface ; aucune erreur',
          A.b === 'Les 3 derniers mois,Le dernier mois' && !A.petits && !A.coupes && !A.dehors && A.ecart >= 10 && C.ecart >= 10 && B.inv === 'en_cours' && /Inventaire de ton dernier mois en cours/.test(B.t) && /semaine 3 sur 5/.test(B.t)
          && C.inv === 'reste' && /deux mois d’avant/.test(C.t) && C.b === 'Les relire' && !C.petits && !C.coupes && !C.dehors && D.inv === 'en_cours' && /deux mois d’avant/.test(D.t) && /semaine 3 sur 9/.test(D.t) && E && errs.length === e0, JSON.stringify([A, B.t, C, D.t, E, errs.slice(e0)]));
        await q.context().close(); }
      { const q = await pageWith({registre: true}, '#suivi'); await calme(q); const e0 = errs.length;
        const vue = () => ({h2: [...document.querySelectorAll('#view .panel h2')].map((x) => x.textContent.trim()), renvoi: (document.getElementById('sj-renvoi') || {}).innerText || '', haut: document.getElementById('sj-renvoi') ? Math.round(document.getElementById('sj-renvoi').getBoundingClientRect().height) : 0,
          dehors: (() => { const W = document.documentElement.clientWidth, x = document.getElementById('sj-renvoi'); if (!x) return 0; const r = x.getBoundingClientRect(); return r.right > W + 1 || r.left < -1 ? 1 : 0; })(),
          idx: window.__SJ185 && window.__SJ185.index ? (() => { const i = window.__SJ185.index(); return {dos: i.filter((x) => x.grp === 'Dossiers').length, suj: i.filter((x) => x.grp === 'Sujets').map((x) => x.title)}; })() : null});
        await jusqua(q, () => window.__SJ185 && window.__SJ185.etat && !!window.__SJ185.etat());
        const S1 = await q.evaluate(vue);
        await q.evaluate(() => { const i = window.__SJ185 && window.__SJ185.index ? window.__SJ185.index().find((x) => x.grp === 'Sujets' && /Cantine/.test(x.title)) : null; if (i) i.open(); }); await q.waitForTimeout(900);
        const S3 = await q.evaluate(() => (document.querySelector('.sj-titre') || {}).textContent || '');
        await q.evaluate(() => { location.hash = '#suivi'; }); await q.waitForTimeout(900);
        await q.evaluate(() => { const b = document.getElementById('sj-renvoi'); if (b) b.click(); }); await q.waitForTimeout(600);
        const S2 = await q.evaluate(() => ({hash: location.hash, tete: (document.querySelector('.sj-tete') || {}).innerText || ''}));
        const r = await page('#suivi'); await calme(r); const S0 = await r.evaluate(vue); await r.context().close();
        ok('0.187 : les sujets en service, Équipe › Demandes ne montre plus les panneaux des dossiers : un renvoi vers Sujets, entier et dans l’écran, qui y mène ; la recherche trouve les sujets (leur fiche s’ouvre) et plus les dossiers ; sans les sujets, le panneau et la recherche d’avant restent ; aucune erreur',
          !S1.h2.some((t) => /^Dossiers en attente|^Réponses reçues sur tes dossiers/.test(t)) && /sujets/i.test(S1.renvoi) && S1.haut >= 44 && !S1.dehors && !!S1.idx && S1.idx.dos === 0 && S1.idx.suj.some((t) => /Cantine/.test(t)) && /Cantine/.test(S3)
          && S2.hash === '#sujets' && /sujets? en cours/.test(S2.tete) && S0.h2.some((t) => /^Dossiers en attente/.test(t)) && !S0.renvoi && !!S0.idx && S0.idx.dos > 0 && !S0.idx.suj.length && errs.length === e0, JSON.stringify([S1, S3, S2, S0, errs.slice(e0)]));
        /* 0.188.0 : le serveur dit quand les sujets sont coupés (JARVIS_SUJETS=0, Google non relié) : l'écran des dossiers revient sans recharger la page, et repart quand les sujets reviennent */
        const coupe = async (v) => { await q.evaluate(async (v) => { window.__SUJETS.actif = v; location.hash = '#suivi'; await window.__SJ185.load(true); }, v); await q.waitForTimeout(700); return q.evaluate(vue); };
        const K1 = await coupe(false);
        await q.evaluate(() => { location.hash = '#espaces'; }); await q.waitForTimeout(700);
        const K2 = await q.evaluate(() => ({tuile: !!document.querySelector('.esp-tile[data-go="sujets"]'), actif: !!window.__SJ185.actif()}));
        await q.evaluate(() => { location.hash = '#sujets'; }); await q.waitForTimeout(700);
        const K3 = await q.evaluate(() => { const W = document.documentElement.clientWidth, c = document.querySelector('[data-sj="coupe"]'), b = c && c.querySelector('.btn');
          return {t: (document.getElementById('view') || {}).innerText || '', inv: !!document.querySelector('.sj-inv'), liste: document.querySelectorAll('.sj-row, .sj-grp').length, haut: b ? Math.round(b.getBoundingClientRect().height) : 0,
            dehors: c ? [c, ...c.querySelectorAll('*')].filter((x) => { const r = x.getBoundingClientRect(); return r.width > 0 && (r.right > W + 1 || r.left < -1); }).length : -1}; });
        await q.evaluate(() => { const b = document.querySelector('[data-sj="coupe"] .btn'); if (b) b.click(); }); await q.waitForTimeout(600);
        const K5 = await q.evaluate(() => location.hash);
        const K4 = await coupe(true);
        ok('0.188 : les sujets coupés sur le serveur, Équipe › Demandes remontre les panneaux des dossiers (plus de renvoi), la recherche retrouve les dossiers et plus les sujets, Espaces n’a plus la tuile, l’écran Sujets dit qu’ils sont à l’arrêt (bloc dans l’écran, bouton de 44 px qui mène aux dossiers) ; les sujets revenus, le renvoi et la recherche des sujets reviennent ; aucune erreur',
          K1.h2.some((t) => /^Dossiers en attente/.test(t)) && !K1.renvoi && !!K1.idx && K1.idx.dos > 0 && !K1.idx.suj.length && !K2.tuile && !K2.actif && /à l’arrêt/.test(K3.t) && !K3.inv && !K3.liste && K3.haut >= 44 && K3.dehors === 0 && K5 === '#suivi'
          && !K4.h2.some((t) => /^Dossiers en attente/.test(t)) && /sujets/i.test(K4.renvoi) && K4.idx.dos === 0 && K4.idx.suj.length > 0 && errs.length === e0, JSON.stringify([K1, K2, K3, K5, K4, errs.slice(e0)]));
        await q.context().close(); }
    });
    await seg(191, async () => {
      /* 0.191.0 (8/12/2026, ses retours sur l'iPhone) : aucun « null » à l'écran ; toucher la carte ouvre le sujet (plus de lien « Voir son histoire ») ;
         les réponses sont celles du sujet, les quatre états passent sous « Autre choix » ; un sujet montre ses liens (commande, agenda, mails) et la
         commande nomme son sujet ; répondre « C'est retiré » classe le sujet et marque la commande */
      { const q = await pageWith({registre: true}, '#sujets'); await calme(q); const e0 = errs.length;
        await jusqua(q, () => !!document.querySelector('.sj-statuer'));
        const A = await q.evaluate(() => { const v = document.getElementById('view'), c = document.querySelector('.sj-statuer');
          return {nuls: (v.innerText.match(/\bnull\b|\bundefined\b|\bNaN\b/g) || []).length, voir: !!document.querySelector('.sj-voir'), id: c ? c.dataset.sujet : '', role: c ? c.getAttribute('role') : '', bar: [...document.querySelectorAll('.vj-pile-bar .btn')].map((x) => x.textContent.trim()).join()}; });
        await q.evaluate(() => { const c = document.querySelector('.sj-statuer .vi-titre'); if (c) c.click(); }); await q.waitForTimeout(700);
        const B = await q.evaluate(() => { const f = document.querySelector('.sj-fiche'), v = document.getElementById('view'); return {id: f ? f.dataset.sujet : '', nuls: (v.innerText.match(/\bnull\b|\bundefined\b|\bNaN\b/g) || []).length}; });
        ok('0.191 Sujets : aucun « null » dans la liste ni dans la fiche ; la carte à statuer est un bouton, la toucher ouvre le sujet, sans lien « Voir son histoire » ; un sujet sans réponses propres garde les quatre états ; aucune erreur',
          A.nuls === 0 && B.nuls === 0 && !A.voir && A.role === 'button' && !!A.id && B.id === A.id && A.bar === 'Écarté,Traité,Bloqué,En cours' && errs.length === e0, JSON.stringify([A, B, errs.slice(e0)]));
        await q.context().close(); }
      { const q = await pageWith({registre: 'liens', commandes: true}, '#sujets'); await calme(q); const e0 = errs.length;
        await jusqua(q, () => !!document.querySelector('.sj-statuer'));
        const mes = (sel) => { const W = document.documentElement.clientWidth, bs = [...document.querySelectorAll(sel)].filter((x) => x.getBoundingClientRect().height > 0 && (!x.checkVisibility || x.checkVisibility()));   /* un bloc replié garde une hauteur : checkVisibility le dit caché */
          return {t: bs.map((x) => x.textContent.trim().replace(/\s+/g, ' ')), petits: bs.filter((x) => x.getBoundingClientRect().height < 43.5).length, coupes: bs.filter((x) => x.scrollWidth > x.clientWidth + 1).length, dehors: bs.filter((x) => { const r = x.getBoundingClientRect(); return r.right > W + 1 || r.left < -1; }).length}; };
        const C = await q.evaluate(() => ({id: (document.querySelector('.sj-statuer') || {dataset: {}}).dataset.sujet, autre: !!document.querySelector('details.sj-autre'), ouvert: !!(document.querySelector('details.sj-autre') || {}).open}));
        const R = await q.evaluate(mes, '.sj-reps .btn'), P = await q.evaluate(mes, '.sj-statuer .sj-pont'), U0 = await q.evaluate(mes, 'details.sj-autre .btn');
        await q.evaluate(() => { const d = document.querySelector('details.sj-autre summary'); if (d) d.click(); }); await q.waitForTimeout(300);
        const U = await q.evaluate(mes, 'details.sj-autre .btn');
        await q.evaluate(() => { const b = document.querySelector('.sj-statuer .sj-pont[data-genre="commande"]'); if (b) b.click(); }); await q.waitForTimeout(1200);
        const K = await q.evaluate(() => { const c = document.querySelector('.cmd-card[data-cmd="c1"]'), l = c && c.querySelector('.cmd-sujet'), W = document.documentElement.clientWidth, r = l ? l.getBoundingClientRect() : null;
          return {hash: location.hash, carte: !!c, lien: l ? l.textContent.trim().replace(/\s+/g, ' ') : '', haut: r ? Math.round(r.height) : 0, dehors: r ? (r.right > W + 1 || r.left < -1 ? 1 : 0) : -1}; });
        await q.evaluate(() => { const l = document.querySelector('.cmd-card[data-cmd="c1"] .cmd-sujet'); if (l) l.click(); }); await q.waitForTimeout(1000);
        const F = await q.evaluate(() => ({id: (document.querySelector('.sj-fiche') || {dataset: {}}).dataset.sujet || '', sheet: !!document.querySelector('#sheet.open, .sheet.open'), lies: [...document.querySelectorAll('.sj-lies .sj-pont')].map((x) => x.dataset.genre).join()}));
        const RF = await q.evaluate(mes, '.sj-fiche ~ .sj-reps .btn, .sj-reps .btn'), LF = await q.evaluate(mes, '.sj-lies .sj-pont');
        await q.evaluate(() => { const b = [...document.querySelectorAll('.sj-reps .btn')].find((x) => /C’est retiré/.test(x.textContent)); if (b) b.click(); }); await q.waitForTimeout(900);
        const Z = await q.evaluate(() => { const s = (window.__SJ185.etat().sujets || []).find((x) => x.id === 's-0a1b2c3d'), c = window.__COMMANDES.commandes.find((x) => x.id === 'c1'); return {etat: s ? s.etat : '', reps: s ? (s.reponses || []).length : -1, cmd: c ? c.statut : '', toast: (document.querySelector('.toast, #toast') || {}).innerText || ''}; });
        ok('0.191 Sujets : un sujet avec ses réponses à lui les montre à la place des quatre états (rangés sous « Autre choix », fermé), entières, 44 px, dans l’écran ; ses liens sont sur la carte (commande, agenda, mails) ; le lien de la commande ouvre directement sa carte dans Commandes, qui nomme le sujet et y ramène',
          C.id === 's-0a1b2c3d' && R.t.join('|') === 'C’est retiré|J’y vais avant samedi|Il est reparti' && !R.petits && !R.coupes && !R.dehors && C.autre && !C.ouvert && U0.t.length === 0 && U.t.join() === 'Écarté,Traité,Bloqué,En cours' && !U.petits && !U.coupes && !U.dehors
          && P.t.length === 3 && /À retirer/.test(P.t[0]) && !P.petits && !P.coupes && !P.dehors && K.hash === '#commandes' && K.carte && /Colis du lecteur audio à retirer/.test(K.lien) && K.haut >= 44 && K.dehors === 0 && F.id === 's-0a1b2c3d' && errs.length === e0, JSON.stringify([C, R, U0, U, P, K, F, errs.slice(e0)]));
        ok('0.191 Sujets : la fiche montre « Lié à ce sujet » (commande, agenda, mails) et les mêmes réponses, entières et dans l’écran ; « C’est retiré » classe le sujet, vide ses réponses et marque la commande comme livrée ; aucune erreur',
          F.lies === 'commande,agenda,mail' && RF.t.length === 3 && !RF.petits && !RF.coupes && !RF.dehors && !LF.petits && !LF.coupes && !LF.dehors && Z.etat === 'traite' && Z.reps === 0 && Z.cmd === 'livree' && errs.length === e0, JSON.stringify([F, RF, LF, Z, errs.slice(e0)]));
        await q.context().close(); }
    });
    await seg(174, async () => {
      /* 0.179.0 (7/12/2026 ; défaut constaté : une carte mise de côté revenait telle quelle, sans que rien ne soit préparé), refait en 0.185.0 :
         à la deuxième mise de côté, la carte rejoint son sujet ; ce qui y est prêt se lit sur la carte, et un toucher ouvre le sujet ; mesuré à
         la largeur de son iPhone */
      const q = await pageWith({cotePrep: true}, '#demandes'); await calme(q);
      await q.addStyleTag({content: '*,*::before,*::after{animation:none!important;transition:none!important}'});
      const carte = (re) => { const W = document.documentElement.clientWidth, a = [...document.querySelectorAll('#view article.card')].find((x) => new RegExp(re).test((x.querySelector('.pm-title, .item-title') || {}).textContent || '')), pr = a && a.querySelector('.item-prep');
        return {W, la: !!a, prep: pr ? pr.textContent : '', etat: pr ? pr.dataset.prep : '', sujet: pr ? pr.dataset.sujet || '' : '', dehors: a ? [a, ...a.querySelectorAll('*')].filter((e) => { const k = e.getBoundingClientRect(); return k.width && (k.right > W + 1 || k.left < -1); }).length : -1, coupe: pr ? +(pr.scrollWidth > pr.clientWidth + 1) : -1}; };
      const c1 = await q.evaluate(carte, '^Passeport'), c0 = await q.evaluate(carte, '^Relance syndic');
      ok('0.185 Pour moi : la carte dont le sujet a quelque chose de prêt le dit, avec sa phrase, et porte son sujet ; une carte sans sujet ne porte rien ; rien ne dépasse ni n’est coupé',
        c1.la && c1.etat === 'prete' && /^Prêt dans tes sujets/.test(c1.prep) && c1.sujet === 's-e5f6a7b8' && !/OpenBot/.test(c1.prep) && /Ton geste : réserver/.test(c1.prep) && c1.dehors === 0 && c1.coupe === 0 && c0.la && !c0.prep && c1.W <= 430, JSON.stringify([c1, c0]));
      const ouvrir = async (re) => { await q.evaluate((src) => { document.querySelectorAll('#toasts .toast').forEach((t) => t.remove()); const c = [...document.querySelectorAll('#view article.card')].find((x) => new RegExp(src).test((x.querySelector('.pm-title, .item-title') || {}).textContent || '')); [...c.querySelectorAll('button')].find((x) => /^(Plus…|Ouvrir ›)$/.test(x.textContent.trim())).click(); }, re); await q.waitForTimeout(700); };
      await ouvrir('^Passeport'); const f1 = await q.evaluate(() => { const s = document.getElementById('sheet'); return s && !s.hidden ? s.innerText : ''; });
      ok('0.185 Pour moi : la feuille de la carte dit aussi ce qui est prêt dans son sujet', /Prêt dans tes sujets/.test(f1) && /Ton geste : réserver/.test(f1), f1.slice(0, 300));
      await q.evaluate(() => { const x = document.querySelector('#sheet .sheet-close, #sheet [aria-label="Fermer"]'); if (x) x.click(); }); await q.keyboard.press('Escape').catch(() => {}); await q.waitForTimeout(400);
      /* première mise de côté : rien n'est demandé ; remise dans Pour moi, puis deuxième mise de côté : la préparation est demandée */
      const plusTard = async (re) => { await ouvrir(re); await q.evaluate(() => [...document.querySelectorAll('#sheet .sheet-actions .btn')].find((x) => /^Plus tard/.test(x.textContent)).click()); await q.waitForTimeout(400);
        await q.evaluate(() => [...document.querySelectorAll('#sheet .sheet-pick .btn')].find((x) => /Sans date/.test(x.textContent)).click()); await q.waitForTimeout(700);
        return q.evaluate(() => ({toast: (document.getElementById('toasts') || {}).textContent || '', cote: [...document.querySelectorAll('.cote-it')].map((x) => ({t: x.textContent, prep: (x.querySelector('.cote-prep') || {}).textContent || ''}))})); };
      const t1 = await plusTard('^Dates du voyage');
      await q.evaluate(() => [...document.querySelectorAll('.cote-it')].find((x) => /^Dates du voyage/.test(x.textContent)).querySelector('.btn').click()); await q.waitForTimeout(600);
      const t2 = await plusTard('^Dates du voyage'), it2 = t2.cote.find((x) => /^Dates du voyage/.test(x.t)) || {prep: ''};
      ok('0.185 Pour moi : la première mise de côté ne demande rien ; à la deuxième, la carte devient un sujet (plus d’ordre à OpenBot), dit dans le message et sur la carte de côté',
        !/sujet/.test(t1.toast) && !(t1.cote.find((x) => /^Dates du voyage/.test(x.t)) || {prep: ''}).prep && /deuxième fois/.test(t2.toast) && /j’en fais un sujet/.test(t2.toast) && !/OpenBot/.test(t2.toast) && /Suivi dans tes sujets/.test(it2.prep), JSON.stringify([t1.toast, t2.toast, it2]));
      const m = await q.evaluate(() => { const W = document.documentElement.clientWidth; return [...document.querySelectorAll('.cote-it')].map((c) => [[c, ...c.querySelectorAll('*')].filter((e) => { const k = e.getBoundingClientRect(); return k.width && (k.right > W + 1 || k.left < -1); }).length, [...c.querySelectorAll('small, b')].filter((e) => e.scrollWidth > e.clientWidth + 1).length]); });
      ok('0.179 Pour moi : dans « En attente, plus tard, en rappel », rien ne dépasse ni n’est coupé avec la ligne de préparation', m.length >= 1 && m.every((x) => x[0] === 0 && x[1] === 0), JSON.stringify(m));
      await q.context().close();
    });
    await seg(179, async () => {
      /* 0.179.0 (7/12/2026 ; défaut constaté : trois ordres proposés par Claude attendaient son accord au bas d'Équipe › Demandes, sous
         « Missions de Claude », texte coupé sur une ligne : introuvables) : ce qui attend son oui est en tête de « Pour moi », texte entier */
      const q = await pageWith({grokOff: true, accords: true}, '#demandes'); await calme(q);
      await q.addStyleTag({content: '*,*::before,*::after{animation:none!important;transition:none!important}'});
      await q.waitForFunction(() => document.querySelectorAll('#view .acc-card').length === 2, null, {timeout: 8000}).catch(() => {});
      const lis = () => q.evaluate(() => { const W = document.documentElement.clientWidth, cs = [...document.querySelectorAll('#view .acc-card')], pn = cs[0] && cs[0].closest('.panel');
        return {W, titre: pn ? (pn.querySelector('h2') || {}).textContent : '', premier: pn ? +(pn === document.querySelector('#view .panel')) : -1,
          cartes: cs.map((c) => ({id: c.dataset.acc, tete: (c.querySelector('.item-bot') || {}).textContent || '', etat: (c.querySelector('.ndf-etat') || {}).textContent || '', txt: (c.querySelector('p') || {}).textContent || '', btn: [...c.querySelectorAll('button')].map((x) => x.textContent.trim()), h: Math.min(...[...c.querySelectorAll('button')].map((x) => Math.round(x.getBoundingClientRect().height))),
            dehors: [c, ...c.querySelectorAll('*')].filter((e) => { const k = e.getBoundingClientRect(); return k.width && (k.right > W + 1 || k.left < -1); }).length, coupe: [...c.querySelectorAll('p, small, span')].filter((e) => e.scrollWidth > e.clientWidth + 1).length})),
          toast: (document.getElementById('toasts') || {}).textContent || ''}; });
      const a = await lis(), o = a.cartes.find((x) => x.id === 'acc1') || {btn: []}, m = a.cartes.find((x) => x.id === 'acc2') || {btn: []};
      ok('0.179 Pour moi : ce que Claude a proposé et qui attend son oui est en tête, en cartes « Attend ton oui » (un ordre, une mission ; une mission finie n’y est pas)',
        a.cartes.length === 2 && /^Attend ton oui/.test(a.titre) && a.premier === 1 && a.cartes.every((x) => x.etat === 'Attend ton oui'), JSON.stringify({titre: a.titre, premier: a.premier, n: a.cartes.length}));
      ok('0.179 Pour moi : l’ordre dit à qui il part (OpenBot, Grok Bot arrêté), qui le propose, et se lit EN ENTIER (jusqu’à sa dernière phrase) ; « Oui » dit où il part, « Non » à côté',
        /^Ordre pour OpenBot/.test(o.tete) && /proposé par Claude/.test(o.tete) && /Ton geste : … » quand le brouillon est dans mes brouillons\.$/.test(o.txt) && o.btn[0] === 'Oui, envoie-le à OpenBot' && o.btn[1] === 'Non' && /^Mission pour Claude/.test(m.tete) && m.btn[0] === 'Oui, lance-la', JSON.stringify([o, m]).slice(0, 700));
      ok('0.179 Pour moi : avec un texte long et un mot insécable, rien ne dépasse ni n’est coupé ; boutons d’au moins 44 px (largeur de son iPhone)', a.W <= 430 && a.cartes.every((x) => x.dehors === 0 && x.coupe === 0 && x.h >= 44), JSON.stringify(a.cartes.map((x) => [x.dehors, x.coupe, x.h])));
      await q.evaluate(() => [...document.querySelectorAll('#view .acc-card[data-acc="acc2"] button')].find((x) => x.textContent.trim() === 'Non').click()); await q.waitForTimeout(700); const b1 = await lis();
      ok('0.179 Pour moi : « Non » retire la carte et dit que rien n’est parti', b1.cartes.length === 1 && b1.cartes[0].id === 'acc1' && /Refusé/.test(b1.toast) && /Rien n’est parti/.test(b1.toast), JSON.stringify([b1.cartes.map((x) => x.id), b1.toast]));
      await q.evaluate(() => { document.querySelectorAll('#toasts .toast').forEach((t) => t.remove()); [...document.querySelectorAll('#view .acc-card[data-acc="acc1"] button')].find((x) => /^Oui/.test(x.textContent.trim())).click(); }); await q.waitForTimeout(700); const b2 = await lis();
      ok('0.179 Pour moi : « Oui » retire la carte et dit que l’ordre est parti à OpenBot', b2.cartes.length === 0 && /Ordre parti à OpenBot/.test(b2.toast), JSON.stringify([b2.cartes.length, b2.toast]));
      await q.context().close();
      /* avec un serveur (simulé : ses réponses sont écrites ici) : les mêmes cartes viennent de /api/missions, « Oui » poste l'accord ; la
         notification (#voir-mission-<id>) ouvre « Pour moi » sur la carte ; dans Équipe › Demandes, une fiche dépliée montre tout son texte */
      { const ctx = await b.newContext({...devices['iPhone 15 Pro Max']}); await ctx.addInitScript(PAUSE_INIT);
        await ctx.addInitScript(() => { try { localStorage.setItem('jarvis.settings', JSON.stringify({serverToken: 'jeton-essai'})); } catch (e) { /* rien */ } });
        const T = Date.now(), long = 'Ordre inventé pour le banc, assez long pour ne pas tenir sur une ligne : retrouve le dossier, prépare le brouillon, ne l’envoie pas, et termine par la phrase de fin.';
        let MS = [{id: 'm1', text: long, status: 'a_approuver', at: T - 6e4, agent: 'iris', agentNom: 'Iris', par: 'Claude', source: 'mcp'}, {id: 'm0', text: 'Mission finie', status: 'terminee', at: T - 9e5, done: T - 8e5, agent: 'claude', agentNom: '', result: 'Fait.'}]; const posts = [];
        await ctx.route(base + 'api/**', async (r) => { const u = new URL(r.request().url()), j = (s, x) => r.fulfill({status: s, contentType: 'application/json', body: JSON.stringify(x)});
          if (u.pathname === '/api/missions') return j(200, {missions: MS});
          if (u.pathname === '/api/missions/m1' && r.request().method() === 'POST') { const bd = JSON.parse(r.request().postData() || '{}'); posts.push(bd.status); MS = MS.map((x) => (x.id === 'm1' ? {...x, status: 'terminee', done: Date.now(), result: 'Ligne écrite dans le Canal.'} : x)); return j(200, {mission: MS[0]}); }
          return j(404, {error: 'Adresse inconnue du serveur.'}); });
        const p2 = await ctx.newPage(); p2.on('pageerror', (e) => errs.push('accords : ' + e.message)); await p2.goto(base + '?serveur#suivi'); await p2.waitForTimeout(3500);
        const eq = await p2.evaluate(() => { const d = document.querySelector('#missions .mis-it[data-mission="m1"]'), t = d && d.querySelector('.mis-t'); return {la: !!d, ouvert: !!(d && d.open), coupe: t ? +(t.scrollWidth > t.clientWidth + 1) : -1, lignes: t ? Math.round(t.getBoundingClientRect().height / parseFloat(getComputedStyle(t).lineHeight)) : 0, dehors: d ? [d, ...d.querySelectorAll('*')].filter((e) => { const k = e.getBoundingClientRect(); return k.width && (k.right > document.documentElement.clientWidth + 1 || k.left < -1); }).length : -1}; });
        ok('0.179 Équipe › Demandes : une proposition à approuver montre tout son texte (plus coupé sur une ligne), sans rien qui dépasse', eq.la && eq.ouvert && eq.coupe === 0 && eq.lignes >= 2 && eq.dehors === 0, JSON.stringify(eq));
        await p2.goto('about:blank'); await p2.goto(base + '?serveur#voir-mission-m1'); await p2.waitForTimeout(3800);
        const v = await p2.evaluate(() => { const c = document.querySelector('#view .acc-card[data-acc="m1"]'); return {hash: location.hash, la: !!c, vise: !!(c && c.classList.contains('vise')), tete: c ? (c.querySelector('.item-bot') || {}).textContent : ''}; });
        ok('0.179 notification d’une proposition (#voir-mission-<id>) : elle ouvre « Pour moi » sur sa carte (avant : le bas d’Équipe)', v.hash === '#demandes' && v.la && v.vise && /^Ordre pour Iris/.test(v.tete), JSON.stringify(v));
        await p2.evaluate(() => [...document.querySelectorAll('#view .acc-card[data-acc="m1"] button')].find((x) => /^Oui/.test(x.textContent.trim())).click()); await p2.waitForTimeout(1200);
        const ap = await p2.evaluate(() => ({n: document.querySelectorAll('#view .acc-card').length, toast: (document.getElementById('toasts') || {}).textContent || ''}));
        ok('0.179 avec le serveur : « Oui » poste l’accord (une fois), la carte part', posts.join() === 'approuvee' && ap.n === 0 && /Ordre parti à Iris/.test(ap.toast), JSON.stringify([posts, ap]));
        await ctx.close(); }
    });
    await seg(101, async () => {
      /* fluidité (30/11/2026, « optimise sans compromis ») : classe « une animation sans fin qui oblige à repeindre ». Une animation qui tourne en
         boucle ne doit animer que `transform` et `opacity` (le processeur graphique s'en charge) ; une ombre, un tracé, une couleur animés en
         boucle font redessiner l'écran à chaque image, en permanence. Trouvés ce jour-là : l'anneau du bouton central (toutes les vues), les
         points « prochain passage » (Suivi, Équipe : 18), les pastilles du Second cerveau (retiré avec son espace en 0.128.0). CLIQUET : ce qui reste est nommé, rien ne s'ajoute. */
      const CONNUS = {accueil: ['orbfil']};   /* le fil pointillé de l'orbite d'avant (un tracé SVG) : gardé tel quel */
      const q = await pageWith({grokOff: true, sujets: true, reponses: true, notesTT: true, commandes: 'delai', initiatives: true}, '#accueil'), vu = {};
      for (const v of ['accueil', 'demandes', 'suivi', 'espaces', 'travail', 'argent', 'papiers', 'equipe', 'achats', 'voyages', 'sorties', 'automatisations', 'reglages', 'agenda']) { await q.evaluate((v) => { location.hash = '#' + v; }, v); await calme(q); await q.waitForTimeout(400);
        vu[v] = await q.evaluate(() => { const OK = new Set(['transform', 'opacity', 'offset', 'easing', 'composite', 'computedOffset']), l = new Set();
          document.getAnimations().forEach((a) => { const tm = a.effect && a.effect.getTiming ? a.effect.getTiming() : null; if (!tm || tm.iterations !== Infinity || (a.playState !== 'running' && a.playState !== 'paused')) return; let p = [];   /* en pause aussi : hors de l'écran, une animation sans fin attend */ try { a.effect.getKeyframes().forEach((k) => Object.keys(k).forEach((x) => { if (!OK.has(x) && !p.includes(x)) p.push(x); })); } catch (e) { /* rien */ }
            if (p.length) l.add((a.animationName || 'script') + ' [' + p.join(',') + ']'); });
          return [...l]; }); }
      const trop = Object.keys(vu).filter((v) => vu[v].some((x) => !(CONNUS[v] || []).some((c) => x.startsWith(c + ' ')))).map((v) => v + ' : ' + vu[v].join(', '));
      ok('fluidité : dans chaque vue, aucune animation sans fin n’anime autre chose que la position et l’opacité (hors celles nommées)', trop.length === 0, JSON.stringify(trop));
      /* l'anneau du bouton central et les pastilles gardent leur allure de repos (instant zéro) : mêmes ombres qu'avant, portées par leurs couches */
      const r = await q.evaluate(() => { const b = document.querySelector('.jv-btn'), cs = (e, ps) => getComputedStyle(e, ps || null); if (!b) return null;
        return {anneau: cs(b, '::after').boxShadow, halos: [...b.querySelectorAll('.jv-ring')].map((x) => [x.className, cs(x).boxShadow !== 'none', cs(x).animationName]), anim: cs(b, '::after').animationName}; });
      ok('fluidité : l’anneau du bouton central : l’anneau fin est fixe, ses deux halos se fondent (opacité), plus aucune ombre animée', !!r && /rgba\(56, 189, 248, 0\.5\) 0px 0px 0px 1px/.test(r.anneau) && r.anim === 'none' && r.halos.length === 2 && r.halos.every((h) => h[1] && /^jvholo[AB]$/.test(h[2])), JSON.stringify(r));
      /* son choix du 30/11/2026 (« fige-le pendant les transitions ») : le globe de la barre ne se redessine pas pendant qu'une page en remplace
         une autre (0,4 seconde), puis reprend ; les dessins sont datés dans la page, par rapport à l'instant du changement */
      await q.evaluate(() => { location.hash = '#espaces'; }); await calme(q); await q.waitForTimeout(900);
      const gl = await q.evaluate(() => new Promise((fin) => { const cv = document.querySelector('.jv-btn .orb-stage > canvas'), g = cv && cv.getContext('2d'); if (!g) return fin(null); const T = [], o = g.clearRect; g.clearRect = function () { T.push(performance.now()); return o.apply(g, arguments); };
        setTimeout(() => { const t0 = performance.now(); document.querySelector('.esp-tile[data-go="achats"]').click(); setTimeout(() => { g.clearRect = o; fin({avant: T.filter((t) => t < t0).length, pendant: T.filter((t) => t > t0 + 5 && t < t0 + 380).length, apres: T.filter((t) => t >= t0 + 420).length, vue: location.hash}); }, 3000); }, 1800); }));   /* fenêtres longues : sous charge le navigateur du banc ne sert que quelques images par seconde */
      ok('fluidité : le globe de la barre tourne au repos, ne se redessine pas pendant un changement de page (0,4 s), puis reprend', !!gl && gl.avant >= 2 && gl.pendant === 0 && gl.apres >= 2 && gl.vue === '#achats', JSON.stringify(gl));
      /* hors de l'écran, une animation sans fin attend ; revenue à l'écran, elle reprend calée sur l'horloge de la page */
      await q.evaluate(() => { location.hash = '#suivi'; }); await calme(q); await q.waitForTimeout(1700);   /* le relevé des animations se fait 1,3 s après l'arrivée */
      const lirePts = () => q.evaluate(() => { const H = innerHeight, l = [...document.querySelectorAll('#view .pd-pts i.nx')].filter((e) => e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(), dans = r.top >= 90 && r.bottom <= H - 130 /* franchement à l'écran : ni sous l'en-tête, ni sous la barre */, loin = r.top > H + 400 || r.bottom < -400; return {dans, loin, etats: e.getAnimations().concat(document.getAnimations().filter((a) => a.effect && a.effect.target === e && a.effect.pseudoElement)).map((a) => a.playState), cale: e.getAnimations().every((a) => a.playState !== 'running' || a.startTime === 0)}; });
        return {n: l.length, dans: l.filter((x) => x.dans).length, loin: l.filter((x) => x.loin).length, dansQuiTournent: l.filter((x) => x.dans && x.etats.length && x.etats.every((s) => s === 'running')).length, loinEnPause: l.filter((x) => x.loin && x.etats.length && x.etats.every((s) => s === 'paused')).length, cales: l.filter((x) => x.dans).every((x) => x.cale)}; });
      let h1 = await lirePts(); for (let k = 0; k < 15 && !(h1.dansQuiTournent === h1.dans && h1.loinEnPause === h1.loin); k++) { await q.waitForTimeout(200); h1 = await lirePts(); }
      await q.evaluate(() => { const l = [...document.querySelectorAll('#view .pd-pts i.nx')].filter((e) => e.getClientRects().length); l[l.length - 1].scrollIntoView({block: 'center', behavior: 'instant'}); }); await q.waitForTimeout(300);
      let h2 = await lirePts(); for (let k = 0; k < 15 && !(h2.dansQuiTournent === h2.dans && h2.loinEnPause === h2.loin); k++) { await q.waitForTimeout(200); h2 = await lirePts(); }   /* le verdict de l'observateur arrive une image ou deux après le défilement */
      ok('fluidité : sur une longue page (Suivi), les points qui battent hors de l’écran sont en pause, ceux de l’écran tournent ; après un défilement, ceux qui arrivent reprennent (calés sur l’horloge de la page) et ceux qui sortent s’arrêtent',
        h1.n >= 8 && h1.dans >= 1 && h1.loin >= 3 && h1.dansQuiTournent === h1.dans && h1.loinEnPause === h1.loin && h2.dans >= 1 && h2.dansQuiTournent === h2.dans && h2.loinEnPause === h2.loin && h2.loin >= 3 && h2.cales, JSON.stringify([h1, h2]));
      await q.context().close();
    });
    await seg(136, async () => {
      /* 0.136.0 (sa demande du 2/12/2026 ; QCM : une tuile « Jeux » à part dans Espaces) : la tuile, la vue, la carte d'un jeu, sa fiche ; mesurées */
      const q = await page('#espaces'); await calme(q);
      await jusqua(q, () => !!document.querySelector('#view .esp-tile[data-go="jeux"]'));
      const t = await q.evaluate(() => { const g = [...document.querySelectorAll('#view .esp-grid > .esp-tile')].map((x) => x.dataset.go), b = document.querySelector('#view .esp-tile[data-go="jeux"]');
        return b ? {ordre: g, n: b.querySelector('.esp-n').textContent, v: b.querySelector('.esp-v').textContent, s: b.querySelector('.esp-s').textContent, pic: b.classList.contains('pic') && !!b.querySelector('img[src]')} : null; });
      ok('0.136 Espaces : une tuile « Jeux » à part, juste après Achats ; elle dit le nombre de jeux suivis, le meilleur prix du moment, et prend une jaquette en fond',
        !!t && t.ordre.indexOf('jeux') === t.ordre.indexOf('achats') + 1 && t.n === 'Jeux' && t.v === '3 suivis' && /Neon Harbor · 11,90\s€/.test(t.s) && t.pic, JSON.stringify(t));
      await q.evaluate(() => document.querySelector('#view .esp-tile[data-go="jeux"]').click()); await calme(q);
      await jusqua(q, () => document.querySelectorAll('#view .jx-card').length >= 3 && [...document.querySelectorAll('#view .jx-jq img')].every((i) => i.complete && i.naturalWidth > 0));
      await q.addStyleTag({content: '#view *,#view *::before,#view *::after{animation:none!important;transition:none!important}'}); await q.waitForTimeout(250);
      const v = await q.evaluate(() => { const W = document.documentElement.clientWidth, vue = document.getElementById('view');
        const carte = (id) => { const c = vue.querySelector('.jx-card[data-jeu="' + id + '"]'); if (!c) return null; const jq = c.querySelector('.jx-jq'), im = jq.querySelector('img'), kr = c.getBoundingClientRect(), jr = jq.getBoundingClientRect(), ir = im ? im.getBoundingClientRect() : null;
          const pfs = [...c.querySelectorAll('.jx-pf')].map((x) => x.getBoundingClientRect());
          return {nom: c.querySelector('h3').textContent, pf: [...c.querySelectorAll('.jx-pf')].map((x) => x.textContent), grp: [...c.querySelectorAll('.jx-grp')].map((g) => g.dataset.pf),
            pfAlignes: pfs.every((r) => Math.abs(r.height - pfs[0].height) <= 1 && Math.abs(r.left - pfs[0].left) <= 1), coupes: [...c.querySelectorAll('.jx-prix li > span')].filter((x) => x.scrollWidth > x.clientWidth + 1).map((x) => x.textContent), lignes: [...c.querySelectorAll('.jx-prix li')].map((li) => (li.classList.contains('best') ? '*' : '') + li.dataset.src + ':' + li.querySelector('span').textContent + '=' + li.querySelector('b').textContent),
            etiquette: [...c.querySelectorAll('.jx-prix li.best')].map((li) => { const e = li.querySelector('.jx-best'), r = e && e.getBoundingClientRect(), l = li.getBoundingClientRect(); return !!e && r.width > 30 && r.left >= l.left && r.right <= l.right && e.textContent === 'Meilleur'; }),
            maj: (c.querySelector('.jx-maj') || {}).textContent || '', lien: (c.querySelector('.jx-acts a') || {}).href || '', cible: (c.querySelector('.jx-acts a') || {}).target || '', rel: (c.querySelector('.jx-acts a') || {}).rel || '',
            jq: {w: Math.round(jr.width), h: Math.round(jr.height), rayon: parseFloat(getComputedStyle(jq).borderTopLeftRadius), vide: jq.classList.contains('vide'), ini: (jq.querySelector('.jx-ini') || {}).textContent || '', pleine: !ir || (Math.abs(ir.width - jr.width) < 1.5 && Math.abs(ir.height - jr.height) < 1.5), fit: im ? getComputedStyle(im).objectFit : '',
              blanc: [getComputedStyle(jq).backgroundColor, im ? getComputedStyle(im).backgroundColor : ''].some((x) => /rgba?\(2[45]\d, 2[45]\d, 2[45]\d(, 1)?\)/.test(x)), bord: getComputedStyle(jq).borderTopWidth},
            fond: c.style.getPropertyValue('--jq').slice(0, 24), marges: [Math.round(kr.left), Math.round(W - kr.right)], boutons: [...c.querySelectorAll('.btn')].map((b) => Math.round(b.getBoundingClientRect().height))}; };
        const dehors = [...vue.querySelectorAll('*')].filter((e) => { const k = e.getBoundingClientRect(); return k.width && k.height && k.right > W + 1 && !e.closest('.seg,.ux-seg'); }).map((e) => e.className).slice(0, 5);
        return {titre: document.getElementById('view-title').textContent, hash: location.hash, seg: [...vue.querySelectorAll('.jx-seg button')].map((x) => x.textContent + ':' + x.getAttribute('aria-pressed')), tete: (vue.querySelector('.jx-tete p') || {}).textContent || '',
          ordre: [...vue.querySelectorAll('.jx-card')].map((x) => x.dataset.jeu), a: carte('jx1'), n: carte('jx2'), k: carte('jx3'), dehors}; });
      if (process.env.JEUX_CAPTURE) await q.screenshot({path: process.env.JEUX_CAPTURE + '-vue.png'});
      ok('0.137 Jeux, carte (ses captures du 2/12) : une partie par plateforme, la pastille en tête de ses prix, les pastilles de même taille et alignées (la classe « pc » prenait le style d’un autre écran) ; aucun libellé de prix coupé',
        [v.a, v.n, v.k].every((c) => c && c.pfAlignes && !c.coupes.length) && v.k.grp.join() === 'ps5,pc' && v.a.grp.join() === 'ps5', JSON.stringify([v.a && [v.a.grp, v.a.coupes], v.k && [v.k.grp, v.k.pfAlignes, v.k.coupes]]));
      ok('0.136 Jeux : la vue « Jeux » (titre, adresse #jeux) ; « Suivis 3 » et « Achetés 1 » ; la veille dite en tête (chaque soir vers 18 h, PlayStation Store, Steam et ailleurs, sa dernière heure)',
        v.titre === 'Jeux' && v.hash === '#jeux' && v.seg.join() === 'Suivis3:true,Achetés1:false' && /chaque soir vers 18[ \u00a0]h/.test(v.tete) && /PlayStation Store, Steam et ailleurs/.test(v.tete) && /Dernière : (aujourd’hui|hier) à 18 h 02, 3 jeux relus/.test(v.tete) && v.ordre.join() === 'jx1,jx2,jx3', JSON.stringify([v.titre, v.hash, v.seg, v.tete, v.ordre]));
      ok('0.136 Jeux, carte PS5 : la plateforme ; DEUX PRIX, le PlayStation Store (69,99 €) et ailleurs (E.Leclerc, en boîte, 49,99 €), le meilleur mis en avant ; « Au meilleur prix » ouvre le lien tel que rendu (nouvel onglet, sans référent) ; l’heure de la dernière veille',
        !!v.a && v.a.pf.join() === 'PS5' && v.a.lignes.length === 2 && /^psn:PlayStation Store=69,99\s€$/.test(v.a.lignes[0]) && /^\*ailleurs:Ailleurs · E\.Leclerc · boîte=49,99\s€$/.test(v.a.lignes[1]) && v.a.lien === 'https://www.exemple-enseigne.fr/astral-drift-ps5' && v.a.cible === '_blank' && /noopener/.test(v.a.rel) && /noreferrer/.test(v.a.rel)
          && /^Relu (aujourd’hui|hier) à 18 h 02$/.test(v.a.maj) && v.a.etiquette.join() === 'true' && v.n.etiquette.join() === 'true' && v.k.etiquette.join() === 'true', JSON.stringify(v.a));
      ok('0.136 Jeux, carte PC : Steam (avec sa remise) et ailleurs, un site de clés (Eneba, 11,90 €), désigné meilleur', !!v.n && v.n.pf.join() === 'PC' && /^steam:Steam −20 %=19,99\s€$/.test(v.n.lignes[0]) && /^\*ailleurs:Ailleurs · Eneba · clé=11,90\s€$/.test(v.n.lignes[1]), JSON.stringify(v.n && v.n.lignes));
      ok('0.136 Jeux, PS5 et PC : quatre lignes (deux par plateforme) ; introuvable au PlayStation Store, la ligne reste et le dit (« introuvable ») ; le meilleur des deux plateformes (Kinguin, PC) désigné',
        !!v.k && v.k.pf.join() === 'PS5,PC' && v.k.lignes.length === 4 && /^psn:PlayStation Store=introuvable$/.test(v.k.lignes[0]) && /^ailleurs:Ailleurs · Carrefour · boîte=39,90\s€$/.test(v.k.lignes[1]) && /^steam:Steam −25 %=44,99\s€$/.test(v.k.lignes[2]) && /^\*ailleurs:Ailleurs · Kinguin · clé=33,50/.test(v.k.lignes[3]), JSON.stringify(v.k && v.k.lignes));
      ok('0.136 Jeux, jaquettes : pleine page (l’image remplit son cadre, recadrée sans bande), coins arrondis, sans cadre ni fond blanc ; verticale 2:3 et carrée 1:1 gardent leur forme ; la carte prend la jaquette floutée en fond',
        !!v.a && !!v.n && v.a.jq.pleine && v.n.jq.pleine && v.a.jq.fit === 'cover' && v.a.jq.rayon >= 10 && !v.a.jq.blanc && !v.n.jq.blanc && v.a.jq.bord === '0px' && Math.abs(v.a.jq.h / v.a.jq.w - 1.5) < 0.05 && Math.abs(v.n.jq.h / v.n.jq.w - 1) < 0.05 && /^url\("data:image\/svg/.test(v.a.fond), JSON.stringify([v.a && v.a.jq, v.n && v.n.jq, v.a && v.a.fond]));
      ok('0.136 Jeux, sans jaquette : un fond du thème avec ses initiales (rien d’inventé, rien de blanc)', !!v.k && v.k.jq.vide && v.k.jq.ini === 'KO' && !v.k.jq.blanc, JSON.stringify(v.k && v.k.jq));
      ok('0.136 Jeux, mesuré (iPhone) : rien ne dépasse à droite, chaque carte a la même marge des deux côtés, ses boutons font 42 px au moins', !v.dehors.length && [v.a, v.n, v.k].every((c) => c && Math.abs(c.marges[0] - c.marges[1]) <= 2 && c.marges[0] >= 8 && c.boutons.every((x) => x >= 42)), JSON.stringify([v.dehors, v.a && v.a.marges, v.a && v.a.boutons]));
      /* la fiche d'un jeu : toucher la carte */
      const lireFiche = () => q.evaluate(() => { const s = document.getElementById('sheet'), W = document.documentElement.clientWidth; if (!s || s.hidden) return null;
        return {titre: s.querySelector('.sheet-title').textContent, kicker: s.querySelector('.sheet-kicker').textContent, secs: [...s.querySelectorAll('.jx-sec[data-pf]')].map((x) => x.dataset.pf),
          offres: [...s.querySelectorAll('.jx-offres li')].map((li) => (li.classList.contains('best') ? '*' : '') + li.querySelector('span').textContent + '=' + li.querySelector('b').textContent),
          liens: [...s.querySelectorAll('.jx-offres a')].map((a) => [a.getAttribute('href'), a.target, a.rel]), barres: s.querySelectorAll('.jx-hist i').length,
          courbes: [...s.querySelectorAll('.jx-courbe')].map((x) => x.dataset.serie + ':' + x.querySelectorAll('svg circle').length + ':' + (x.querySelector('.jx-c-der') || {}).textContent), note: (s.querySelector('.jx-note') || {}).textContent || '',
          gestes: [...s.querySelectorAll('.jx-fiche .row-actions .btn')].map((b) => b.textContent), petits: [...s.querySelectorAll('.jx-fiche .btn')].filter((b) => b.getBoundingClientRect().height < 40).length,
          dehors: [...s.querySelectorAll('*')].filter((e) => { const k = e.getBoundingClientRect(); return k.width && k.height && k.right > W + 1; }).length, intro: [...s.querySelectorAll('.jx-offres li.non small')].map((x) => x.textContent)}; });
      await q.evaluate(() => document.querySelector('#view .jx-card[data-jeu="jx2"] h3').click()); await q.waitForTimeout(700);
      const f = await lireFiche();
      if (process.env.JEUX_CAPTURE) await q.screenshot({path: process.env.JEUX_CAPTURE + '-fiche.png', fullPage: true});
      ok('0.136 fiche d’un jeu (toucher la carte) : toutes ses offres, l’officielle d’abord puis de la moins chère à la plus chère, le meilleur marqué ; chaque « Ouvrir chez … » mène au lien tel que rendu, nouvel onglet ; l’historique ; la prudence sur les sites de clés',
        !!f && f.titre === 'Neon Harbor' && /^Jeu · PC$/.test(f.kicker) && f.offres.map((x) => x.replace(/\s/g, ' ')).join('|') === 'Steamofficiel=19,99 €|*Enebaclé=11,90 €|Sites de clésclé=12,20 €|Instant Gamingclé=12,49 €|GOGboutique officielle=17,99 €'   /* 0.170.0 : l’offre de GG.deals */
          && f.liens.length === 5 && f.liens[1][0] === 'https://www.exemple-cles.com/neon-harbor' && f.liens.every((l) => l[1] === '_blank' && /noopener/.test(l[2])) && /site de clés/.test(f.note), JSON.stringify(f));
      ok('0.137 fiche : un historique PAR SOURCE (sa demande du 2/12) : pour un jeu PC, Steam puis « ailleurs PC », chacun sa courbe (un point par jour) et son dernier prix', !!f && f.courbes.map((x) => x.replace(/\s/g, ' ')).join('|') === 'steam:2:19,99 €|pc:2:11,90 €', JSON.stringify(f && f.courbes));
      ok('0.137 fiche : un seul geste d’achat (« Je l’ai acheté », dont la feuille propose « Juste « acheté » ») ; « Relire les prix », « Retirer du suivi » ; mesurée : rien ne dépasse, aucun bouton sous 40 px', !!f && f.gestes.join('|') === 'Je l’ai acheté|Relire les prix|Retirer du suivi' && f.dehors === 0 && f.petits === 0, JSON.stringify(f && [f.gestes, f.dehors, f.petits]));
      await q.evaluate(() => { document.querySelector('#sheet .sheet-close').click(); }); await q.waitForTimeout(400);
      await q.evaluate(() => document.querySelector('#view .jx-card[data-jeu="jx3"] h3').click()); await q.waitForTimeout(700);
      const f3 = await lireFiche();
      ok('0.136 fiche, PS5 et PC : une partie par plateforme ; le PlayStation Store introuvable reste dit (« Introuvable à la dernière veille ») ; rien ne dépasse', !!f3 && f3.secs.join() === 'ps5,pc' && f3.intro.some((x) => /Introuvable à la dernière veille/.test(x)) && f3.dehors === 0, JSON.stringify(f3));
      ok('0.137 fiche, PS5 et PC : les historiques des sources relevées (ailleurs PS5, Steam, ailleurs PC ; pas le PlayStation Store, jamais trouvé)', !!f3 && f3.courbes.map((x) => x.split(':')[0]).join() === 'ps5,steam,pc', JSON.stringify(f3 && f3.courbes));
      await q.context().close();
    });
    await seg(137, async () => {
      /* 0.136.0 : ses gestes dans Jeux : ranger un jeu de ses achats suivis (son oui), « Je l'ai acheté » (tout facultatif), « Acheté », « Retirer du suivi », « Ajouter un jeu » */
      const q = await pageWith({jeux: 'deplacer'}, '#espaces'); await calme(q);
      await jusqua(q, () => !!document.querySelector('#view .esp-tile[data-go="jeux"]'));
      const t = await q.evaluate(() => { const b = document.querySelector('#view .esp-tile[data-go="jeux"]'); return {amb: b.classList.contains('amb'), v: b.querySelector('.esp-v').textContent, sig: (b.querySelector('.esp-sig') || {}).textContent || ''}; });
      ok('0.136 Espaces : des jeux repérés dans ses achats suivis rendent la tuile ambre (« 2 à ranger »)', t.amb && t.v === '2 à ranger', JSON.stringify(t));
      await q.evaluate(() => { location.hash = '#jeux'; }); await calme(q); await jusqua(q, () => document.querySelectorAll('#view .jx-prop').length === 2);
      const lire = () => q.evaluate(() => ({props: [...document.querySelectorAll('#view .jx-prop')].map((c) => c.dataset.produit + ':' + [...c.querySelectorAll('.jx-chips button')].filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.dataset.pf).join('')),
        cartes: [...document.querySelectorAll('#view .jx-card')].map((c) => c.querySelector('h3').textContent), toast: [...document.querySelectorAll('#toasts .toast')].map((x) => x.textContent).join(' | ').slice(-300), seg: [...document.querySelectorAll('#view .jx-seg button')].map((x) => x.textContent)}));
      const a0 = await lire();
      const marge = await q.evaluate(() => { const c = document.querySelector('#view .jx-prop'), k = c.getBoundingClientRect(), t = c.querySelector('p').getBoundingClientRect(), W = document.documentElement.clientWidth;
        return {g: Math.round(t.left - k.left), d: Math.round(k.right - t.right), titre: [...document.querySelectorAll('#view .panel-h h2')].map((x) => [x.textContent, Math.round(x.getBoundingClientRect().height)]), dehors: [...document.querySelectorAll('#view .jx-prop *')].filter((e) => e.getBoundingClientRect().right > W + 1).length}; });
      ok('0.137 Jeux, carte « à ranger » (sa capture du 2/12 : le texte collé au bord) : une marge intérieure de 12 px au moins des deux côtés, rien ne dépasse', marge.g >= 12 && marge.d >= 12 && !marge.dehors, JSON.stringify(marge));
      ok('0.136 Jeux : les jeux repérés dans ses achats suivis attendent son oui, la plateforme devinée déjà choisie (PS5), aucune quand elle est inconnue', a0.props.join() === 'Starfall Odyssey - PS5:ps5,Lumen Quest jeu vidéo:', JSON.stringify(a0.props));
      await q.evaluate(() => [...document.querySelectorAll('#view .jx-prop[data-produit="Lumen Quest jeu vidéo"] .btn')].find((b) => /Oui/.test(b.textContent)).click()); await q.waitForTimeout(400);
      const a1 = await lire();
      ok('0.136 Jeux : « Oui, dans Jeux » sans plateforme connue demande de la choisir ; rien n’est rangé', a1.props.length === 2 && /Sa plateforme/.test(a1.toast), JSON.stringify(a1));
      await q.evaluate(() => [...document.querySelectorAll('#view .jx-prop[data-produit="Starfall Odyssey - PS5"] .btn')].find((b) => /Oui/.test(b.textContent)).click()); await q.waitForTimeout(500);
      await q.evaluate(() => [...document.querySelectorAll('#view .jx-prop[data-produit="Lumen Quest jeu vidéo"] .btn')].find((b) => /pas un jeu/.test(b.textContent)).click()); await q.waitForTimeout(500);
      const a2 = await lire();
      ok('0.136 Jeux : son oui range le jeu (« Starfall Odyssey » suivi, quatre jeux) ; son non le retire des propositions ; plus rien à ranger', !a2.props.length && a2.cartes[0] === 'Starfall Odyssey' && a2.cartes.length === 4 && a2.seg[0] === 'Suivis4', JSON.stringify(a2));
      /* « Je l'ai acheté » : la plateforme (un seul choix : déjà prise), ses offres du jour proposées, tout facultatif */
      await q.evaluate(() => [...document.querySelectorAll('#view .jx-card[data-jeu="jx1"] .btn')].find((b) => /acheté/.test(b.textContent)).click()); await q.waitForTimeout(600);
      const fa = await q.evaluate(() => { const s = document.getElementById('sheet'), W = document.documentElement.clientWidth; return {titre: s.querySelector('.sheet-title').textContent, pf: [...s.querySelectorAll('.jx-form [aria-label="Plateforme"] button')].map((b) => b.dataset.pf + ':' + b.getAttribute('aria-pressed')),
        bouts: [...s.querySelectorAll('.jx-bouts button')].map((b) => b.textContent.replace(/\s/g, ' ')), champs: [...s.querySelectorAll('.jx-form .inp')].map((x) => [x.id, x.value, Math.round(x.getBoundingClientRect().height)]),
        dehors: [...s.querySelectorAll('*')].filter((e) => { const k = e.getBoundingClientRect(); return k.width && k.height && k.right > W + 1; }).length, gestes: [...s.querySelectorAll('.jx-form .row-actions .btn')].map((b) => b.textContent)}; });
      ok('0.136 « Je l’ai acheté » : la plateforme déjà choisie (PS5, seule possible), ses offres du jour proposées (la moins chère d’abord), boutique et prix vides (facultatifs) ; « Enregistrer » ou « Juste « acheté » » ; rien ne dépasse, champs de 44 px',
        fa.titre === 'Astral Drift' && fa.pf.join() === 'ps5:true' && fa.bouts[0] === 'E.Leclerc · 49,99 €' && fa.bouts.length === 5 /* 0.167 : + le code PSN */ && fa.champs.every((c) => c[1] === '' && c[2] >= 44) && fa.gestes.join('|') === 'Enregistrer|Juste « acheté »' && fa.dehors === 0, JSON.stringify(fa));
      await q.evaluate(() => document.querySelector('#sheet .jx-bouts button').click()); await q.waitForTimeout(150);
      const rempli = await q.evaluate(() => [document.getElementById('jx-bout').value, document.getElementById('jx-prix').value]);
      await q.evaluate(() => document.querySelector('#sheet .jx-form button[type="submit"]').click()); await q.waitForTimeout(600);
      await q.evaluate(() => [...document.querySelectorAll('#view .jx-card[data-jeu="jx2"] .btn')].find((b) => /acheté/.test(b.textContent)).click()); await q.waitForTimeout(600);
      await q.evaluate(() => document.querySelector('#sheet [data-geste="juste"]').click()); await q.waitForTimeout(600);
      await q.evaluate(() => document.querySelector('#view .jx-seg button[data-f="achetes"]').click()); await q.waitForTimeout(500);
      const ach = await q.evaluate(() => [...document.querySelectorAll('#view .jx-card')].map((c) => c.querySelector('h3').textContent + '=' + c.querySelector('.jx-maj').textContent.replace(/\s/g, ' ')));
      ok('0.136 « Je l’ai acheté » : toucher une offre remplit boutique et prix ; enregistré, le jeu passe dans « Achetés » avec plateforme, boutique et prix ; « Juste « acheté » » sans rien d’autre',
        rempli.join() === 'E.Leclerc,49,99' && ach.some((x) => /^Astral Drift=Acheté le \d+\/\d+ · PS5 · E\.Leclerc · 49,99 €$/.test(x)) && ach.some((x) => /^Neon Harbor=Acheté le \d+\/\d+$/.test(x)), JSON.stringify([rempli, ach]));
      /* « Retirer du suivi » : depuis la fiche, en deux touchers */
      await q.evaluate(() => document.querySelector('#view .jx-seg button[data-f="suivis"]').click()); await q.waitForTimeout(400);
      await q.evaluate(() => document.querySelector('#view .jx-card[data-jeu="jx3"] h3').click()); await q.waitForTimeout(600);
      await q.evaluate(() => document.querySelector('#sheet [data-geste="retirer"]').click()); await q.waitForTimeout(150);
      const r1 = await q.evaluate(() => ({lab: document.querySelector('#sheet [data-geste="retirer"]').textContent, ouverte: !document.getElementById('sheet').hidden}));
      await q.evaluate(() => document.querySelector('#sheet [data-geste="retirer"]').click()); await q.waitForTimeout(600);
      const r2 = await lire();
      ok('0.136 « Retirer du suivi » : un premier toucher demande « Sûr ? », le second retire le jeu', /^Sûr \? Retirer/.test(r1.lab) && r1.ouverte && !r2.cartes.some((x) => /Kingdom/.test(x)), JSON.stringify([r1, r2.cartes]));
      /* « Ajouter un jeu » : son nom et sa plateforme ; la carte d'un jeu pas encore relu garde ses cases */
      await q.evaluate(() => [...document.querySelectorAll('#view .jx-tete .btn')].find((b) => /Ajouter/.test(b.textContent)).click()); await q.waitForTimeout(600);
      const err = async () => q.evaluate(() => { const e = document.querySelector('#sheet .jx-err'); return e && !e.hidden ? e.textContent : ''; });
      await q.evaluate(() => document.querySelector('#sheet .jx-form button[type="submit"]').click()); await q.waitForTimeout(200); const e1 = await err();
      await q.fill('#sheet .jx-form input.inp', 'Orbit Runner'); await q.evaluate(() => document.querySelector('#sheet .jx-form button[type="submit"]').click()); await q.waitForTimeout(200); const e2 = await err();
      await q.evaluate(() => document.querySelector('#sheet .jx-chips button[data-pf="les2"]').click()); await q.evaluate(() => document.querySelector('#sheet .jx-form button[type="submit"]').click()); await q.waitForTimeout(800);
      const o = await q.evaluate(() => { const c = [...document.querySelectorAll('#view .jx-card')].find((x) => x.querySelector('h3').textContent === 'Orbit Runner'); return c ? {pf: [...c.querySelectorAll('.jx-pf')].map((x) => x.textContent), lignes: [...c.querySelectorAll('.jx-prix li')].map((li) => li.querySelector('span').textContent + '=' + li.querySelector('b').textContent), ini: (c.querySelector('.jx-ini') || {}).textContent, maj: c.querySelector('.jx-maj').textContent} : null; });
      ok('0.136 « Ajouter un jeu » : sans nom, puis sans plateforme, la feuille le dit ; ajouté (PS5 et PC), le jeu a déjà ses quatre lignes de prix (« pas encore relu », « rien trouvé pour l’instant ») et ses initiales en attendant sa jaquette',
        e1 === 'Donne le nom du jeu.' && e2 === 'Choisis PS5, PC ou les deux.' && !!o && o.pf.join() === 'PS5,PC' && o.lignes.length === 4 && /^PlayStation Store=recherche…$/.test(o.lignes[0]) && /^Ailleurs=recherche…$/.test(o.lignes[1]) && o.ini === 'OR' && /en cours de recherche/.test(o.maj), JSON.stringify([e1, e2, o]));
      await q.context().close();
    });
    await seg(178, async () => {
      /* 0.178.0 (7/12/2026 : l'écran proposait des optimisations d'outils qu'il n'a pas ; « Je veux l'essayer » n'ouvrait qu'une discussion
         préparée ; écran cassé, lent ou vide) : une carte à la fois, sur ses outils seulement ; chaque point se tranche ; ce qu'il veut est
         suivi ; une lecture en échec est dite et ne boucle pas ; la mise en page est mesurée, textes au plus long compris */
      const q = await page('#espaces'); await calme(q);
      await jusqua(q, () => !!document.querySelector('#view .esp-tile[data-go="veille-ia"]'));
      const t = await q.evaluate(() => { const g = [...document.querySelectorAll('#view .esp-grid > .esp-tile')].map((x) => x.dataset.go), b = document.querySelector('#view .esp-tile[data-go="veille-ia"]'), s = b && b.querySelector('.esp-s'), cs = s && getComputedStyle(s);
        return b ? {ordre: g, n: b.querySelector('.esp-n').textContent, v: b.querySelector('.esp-v').textContent, s: s.textContent, clamp: cs.webkitLineClamp || cs.lineClamp || '', ov: cs.overflow} : null; });
      ok('0.178 Espaces : la tuile « Veille IA », en fin de grille, dit ce qui reste à trancher et le point à regarder d’abord (sous-titre borné à 3 lignes)',
        !!t && t.ordre.indexOf('veille-ia') === t.ordre.length - 1 && t.n === 'Veille IA' && t.v === '6 à trancher' && /^D’abord : Nod 0\.99/.test(t.s) && t.clamp === '3' && t.ov === 'hidden', JSON.stringify(t));
      /* l'écran n'arrive qu'une fois : la relecture de la veille, juste après l'ouverture, redessinait la vue à l'identique et la remettait en
         place, ce qui rejouait son animation d'entrée (l'écran glissait une seconde fois, 0,6 s après la première) */
      const gl = await q.evaluate(async () => { document.querySelector('#view .esp-tile[data-go="veille-ia"]').click(); const t0 = performance.now(), out = [];
        while (performance.now() - t0 < 1500) { await new Promise((z) => setTimeout(z, 40)); const v = document.querySelector('#view .view-in'); if (v && performance.now() - t0 > 520) out.push(Math.round(v.getBoundingClientRect().left)); } return out; });
      ok('0.178 Veille IA : l’écran n’arrive qu’une fois (plus de second glissement quand la veille est relue juste après l’ouverture)', gl.length > 10 && Math.max(...gl) <= 17 && Math.min(...gl) >= 15, JSON.stringify(gl));
      await calme(q);
      await jusqua(q, () => !!document.querySelector('#view .vj-carte'));
      await q.addStyleTag({content: '#view .ux-rv{opacity:1!important;transform:none!important}'});
      /* la vue, mesurée : rien ne dépasse de l'écran, la barre des deux boutons reste au-dessus des onglets, quel que soit le défilement */
      const LIRE = () => { const W = document.documentElement.clientWidth, V = document.getElementById('view'), c = V.querySelector('.vj-carte'), bar = V.querySelector('.vj-pile-bar'), br = bar && bar.getBoundingClientRect(), nav = document.getElementById('tabs').getBoundingClientRect();
        const dehors = [...V.querySelectorAll('*')].filter((e) => { const k = e.getBoundingClientRect(); return k.width && k.height && (k.right > W + 1 || k.left < -1); }).map((e) => e.className || e.tagName).slice(0, 5);
        const a = c && c.querySelector('.vj-src'), ch = c && c.querySelector('.vi-chez p'), qu = c && c.querySelector('.vi-quoi');
        return {titre: document.getElementById('view-title').textContent, hash: location.hash, tete: (V.querySelector('.vj-tete-t') || {}).textContent || '', relance: (V.querySelector('.vj-relance') || {}).textContent || '', relanceOff: !!(V.querySelector('.vj-relance') || {}).disabled, pouls: !!V.querySelector('.vj-tete .vi-pouls'),
          dates: [...V.querySelectorAll('.vi-dates button')].map((x) => x.textContent + ':' + x.getAttribute('aria-pressed')), n: (V.querySelector('.vj-pile-n') || {}).textContent || '', pos: (V.querySelector('.vj-pile-pos') || {}).textContent || '',
          cartes: V.querySelectorAll('.vj-carte').length, id: c ? c.dataset.id || '' : '', outil: c ? (c.querySelector('.vj-outil') || {}).textContent || '' : '', neuf: !!c && c.classList.contains('neuf'), une: c ? (c.querySelector('.vj-une') || {}).textContent || '' : '', ct: c ? c.querySelector('.vi-titre').textContent : '',
          chez: ch ? ch.textContent : '', chezPx: ch ? parseFloat(getComputedStyle(ch).fontSize) : 0, quoiPx: qu ? parseFloat(getComputedStyle(qu).fontSize) : 0, gain: c ? (c.querySelector('.vj-gain p') || {}).textContent || '' : '', scen: c ? [...c.querySelectorAll('.vi-scen p')].map((x) => x.textContent) : [],
          tags: c ? [...c.querySelectorAll('.vi-tag')].map((x) => x.classList[1]) : [], lien: a ? a.href : '', cible: a ? a.target : '', rel: a ? a.rel : '', html: c ? c.querySelectorAll('img,i,script').length : -1,
          btns: bar ? [...bar.querySelectorAll('.btn')].map((b) => b.textContent.trim() + ':' + Math.round(b.getBoundingClientRect().height)) : [], barVue: !!br && br.top >= 60 && br.bottom <= nav.top + 1 && br.left >= 8 && br.right <= W - 8, plusTard: !!V.querySelector('.vj-plus-tard'),
          rien: (V.querySelector('.vj-rien') || {}).textContent || '', suivi: (V.querySelector('.vj-suivi') || {}).textContent || '', plies: [...V.querySelectorAll('.vj-plie summary')].map((x) => x.textContent), hors: [...V.querySelectorAll('.vj-hors li')].map((x) => x.textContent),
          nc: [...V.querySelectorAll('.vi-nc li')].map((x) => x.textContent), anciens: V.querySelectorAll('.vi-card,.vi-som,.vi-filtres,.vi-acts,.vi-intro').length, panne: (V.querySelector('.vj-panne') || {}).textContent || '', dehors}; };
      const lire = (p) => p.evaluate(LIRE), toastDe = (p) => p.evaluate(() => [...document.querySelectorAll('.toast')].map((x) => x.textContent).join(' | '));
      const appui = async (p, sel) => { await p.evaluate((s) => document.querySelector(s).click(), sel); await p.waitForTimeout(350); await calme(p); };
      const v = await lire(q);
      ok('0.178 Veille IA : la vue (titre, adresse #veille-ia) dit quand la veille est passée et ce qu’elle rend (nouveautés pour ses outils, nouvel outil), avec « Relancer » ; deux passages ; plus rien de l’ancien écran (sommaire, filtres, « Je veux l’essayer »)',
        v.titre === 'Veille IA' && v.hash === '#veille-ia' && /^Dernière veille (aujourd’hui|hier) à \d{1,2} h \d\d5 nouveautés pour tes outils · 1 nouvel outil$/.test(v.tete) && v.relance === 'Relancer' && !v.relanceOff && v.dates.join() === 'Dernière:true,le ' + v.dates[1].split(':')[0].slice(3) + ':false' && v.anciens === 0, JSON.stringify(v));
      ok('0.178 Veille IA : une carte à la fois (6 à trancher, « 1 sur 6 »), d’abord le point à regarder d’abord, avec son outil, l’exemple « Chez toi » plus gros que le reste, ce qu’il y a à mettre en place, le coût, le risque et la source (lien http(s), nouvel onglet)',
        v.cartes === 1 && v.n === '6' && v.pos === '1 sur 6' && v.id === 'v2' && v.outil === 'Nod' && v.une === 'À regarder d’abord' && /^Nod 0\.99/.test(v.ct) && /JARVIS réveillerait Nod/.test(v.chez) && v.chezPx > v.quoiPx && v.scen.length === 1 && /webhook/.test(v.scen[0])
          && v.tags.join() === 'cout,risque' && /^https:\/\/exemple\.ai\//.test(v.lien) && v.cible === '_blank' && /noopener/.test(v.rel), JSON.stringify(v));
      const sc1 = await q.evaluate(async () => { const s = document.getElementById('scroller'); s.scrollTo(0, 260); await new Promise((z) => setTimeout(z, 300)); return s.scrollTop; }), v1 = await lire(q);
      ok('0.178 Veille IA : rien ne dépasse de l’écran ; « Pas pour moi » et « Je le veux » (50 px) restent sous le pouce, au-dessus des onglets, en haut de page comme après défilement ; « Plus tard » passe à la suivante',
        !v.dehors.length && v.btns.join() === 'Pas pour moi:50,Je le veux:50' && v.barVue && sc1 > 100 && v1.barVue && !v1.dehors.length && v.plusTard, JSON.stringify([v.dehors, v.btns, v.barVue, sc1, v1.barVue, v1.dehors]));
      ok('0.178 Veille IA : ce que JARVIS a laissé de côté (des outils qu’il n’a pas) n’est jamais en carte : replié en bas, titres seulement ; le non contrôlé est dit',
        v.plies.join('|') === 'Laissé de côté par JARVIS (2) : des outils que tu n’as pas' && v.hors.length === 2 && /^Agent Exemple 3/.test(v.hors[0]) && v.nc.length === 1, JSON.stringify([v.plies, v.hors, v.nc]));
      /* « Je le veux » : aucune discussion ouverte, rien d'envoyé à Claude ; le point est retenu et suivi, la carte suivante arrive */
      const moi0 = await q.evaluate(() => document.querySelectorAll('#chat .msg.me').length);
      await appui(q, '#view .vj-pile-bar .btn.main');
      const w = await lire(q), tw = await toastDe(q), ch = await q.evaluate(() => ({v: (document.getElementById('chat-in') || {}).value || '', moi: document.querySelectorAll('#chat .msg.me').length, dec: JSON.parse(JSON.stringify(window.__VEILLE_IA.decisions))}));
      ok('0.178 « Je le veux » : le point est retenu (décision gardée), dit (« Retenu », Claude Code le met en place à son passage du matin) et suivi en haut ; aucune discussion ne s’ouvre, rien n’est écrit ni envoyé à Claude ; la carte suivante arrive (5 à trancher)',
        ch.dec.v2 && ch.dec.v2.choix === 'voulu' && /Retenu/.test(tw) && /passage du matin/.test(tw) && w.hash === '#veille-ia' && ch.v === '' && ch.moi === moi0 && w.n === '5' && w.pos === '1 sur 5' && w.id === 'v1' && /^Retenu 1 à mettre en place par Claude Code/.test(w.suivi), JSON.stringify([ch, tw, w.n, w.pos, w.id, w.suivi]));
      await appui(q, '#view .vj-pile-bar .btn:not(.main)');
      const x = await lire(q), tx = await toastDe(q);
      ok('0.178 « Pas pour moi » : le point est écarté (Nod ne le reproposera pas), il reste repris en bas (« Écarté dans cette veille (1) ») ; 4 à trancher',
        (await q.evaluate(() => window.__VEILLE_IA.decisions.v1.choix)) === 'ecarte' && /Écarté/.test(tx) && /reproposera pas/.test(tx) && x.n === '4' && x.id === 'v3' && x.plies[0] === 'Écarté dans cette veille (1)', JSON.stringify([tx, x.n, x.id, x.plies]));
      await appui(q, '#view .vj-plus-tard');
      const y = await lire(q);
      ok('0.178 « Plus tard » : la carte suivante s’affiche sans rien trancher (« 2 sur 4 »)', y.n === '4' && y.pos === '2 sur 4' && y.id === 'v4' && Object.keys(await q.evaluate(() => window.__VEILLE_IA.decisions)).length === 2, JSON.stringify([y.n, y.pos, y.id]));
      await appui(q, '#view .vj-plus-tard'); await appui(q, '#view .vj-plus-tard');
      const nv = await lire(q);
      ok('0.178 Veille IA : un nouvel outil est à part (carte ambre, « Nouvel outil »), avec ce qu’il rapporterait et à la place de quoi',
        nv.id === 'v6' && nv.neuf && nv.outil === 'Nouvel outil' && /Téléphoner et réserver à ta place/.test(nv.gain) && nv.scen.length === 2 && /compléterait OpenBot/.test(nv.scen[0]) && !nv.dehors.length && nv.barVue, JSON.stringify(nv));
      /* « Retenu » : la feuille de ce qu'il a voulu ; toucher une ligne ouvre la fiche (les gestes d'abord) ; « C'est fait » */
      await appui(q, '#view .vj-suivi'); await q.waitForTimeout(300);
      const f1 = await q.evaluate(() => { const s = document.getElementById('sheet'); return {ouverte: !s.hidden, titre: (s.querySelector('h2,.sheet-title') || {}).textContent || '', lignes: [...s.querySelectorAll('.vj-row')].map((r) => r.dataset.id + ':' + r.dataset.etat)}; });
      await q.evaluate(() => document.querySelector('#sheet .vj-row').click()); await q.waitForTimeout(500);
      const f2 = await q.evaluate(() => { const s = document.getElementById('sheet'), f = s.querySelector('.vj-fiche'), k = f ? [...f.children] : [];
        return {ouverte: !s.hidden, id: f ? f.dataset.id : '', gestesDabord: k.length >= 2 && k[0].classList.contains('vj-gest') && k[1].classList.contains('vj-det'), etat: (s.querySelector('.vj-etat') || {}).textContent || '', btns: [...s.querySelectorAll('.vj-btns .btn')].map((b) => b.textContent.trim())}; });
      await q.evaluate(() => [...document.querySelectorAll('#sheet .vj-btns .btn')].find((b) => /C’est fait/.test(b.textContent)).click()); await q.waitForTimeout(500); await calme(q);
      const f3 = await q.evaluate(() => ({fermee: document.getElementById('sheet').hidden, choix: window.__VEILLE_IA.decisions.v2.choix, suivi: (document.querySelector('#view .vj-suivi') || {}).textContent || ''}));
      ok('0.178 « Retenu » : la feuille liste ce qu’il a voulu ; toucher une ligne ouvre sa fiche, les gestes d’abord (« Annuler », « C’est fait ») puis le détail ; « C’est fait » le clôt et le dit en haut',
        f1.ouverte && f1.lignes.join() === 'v2:voulu' && f2.ouverte && f2.id === 'v2' && f2.gestesDabord && /^Retenu le \d{1,2}\/\d{1,2} · Claude Code le met en place/.test(f2.etat) && f2.btns.join() === 'Annuler,C’est fait' && f3.fermee && f3.choix === 'fait' && /^Retenu 1 fait›?$/.test(f3.suivi), JSON.stringify([f1, f2, f3]));
      /* le contenu vient du web : du texte, jamais du HTML ; un lien autre que http(s) n'est pas proposé */
      const s = await q.evaluate(async () => { const d = window.__VEILLE_IA, at = Date.now(); d.passages.unshift({at, par: 'Nod Web', aEssayer: 0, nonControle: [], horsSujet: [], points: [{id: 'vx', titre: '<img src=x onerror="window.__piege=1">Piège Nod', outil: 'nod', outilNom: 'Nod', genre: 'maj', quoi: '<b>gras</b>', chezToi: 'Chez toi <i>x</i>', scenario: '', cout: '', risque: '', categorie: 'autre', lien: 'javascript:window.__piege=2', sortie: '', source: ''}]}); d.dernier = d.passages[0];
        location.hash = '#espaces'; await new Promise((z) => setTimeout(z, 300)); await window.__VI140.load(true); location.hash = '#veille-ia'; await new Promise((z) => setTimeout(z, 900));
        const c = document.querySelector('#view .vj-carte'); return {titre: c && c.querySelector('.vi-titre').textContent, html: c ? c.querySelectorAll('img,i,.vi-quoi b').length : -1, lien: c ? !!c.querySelector('.vj-src') : null, piege: window.__piege || 0}; });
      ok('0.178 Veille IA : le contenu du web s’affiche en texte (aucune balise interprétée) ; un lien « javascript: » n’est pas proposé', /^<img src=x/.test(s.titre) && s.html === 0 && s.lien === false && !s.piege, JSON.stringify(s));
      await q.context().close();
      /* tout tranché d'avance, rien de neuf, avant le premier passage */
      const tr = await pageWith({veilleIA: 'tranche'}, '#veille-ia'); await calme(tr); await jusqua(tr, () => !!document.querySelector('#view .vj-carte'));
      const vt = await lire(tr);
      ok('0.178 Veille IA : ce qui est déjà tranché ne revient pas dans la pile (4 à trancher) ; « Retenu » compte ce qui attend et ce qui est fait ; l’écarté se reprend en bas',
        vt.n === '4' && /^Retenu 1 à mettre en place par Claude Code · 1 fait›?$/.test(vt.suivi) && vt.plies[0] === 'Écarté dans cette veille (1)' && !vt.dehors.length, JSON.stringify([vt.n, vt.suivi, vt.plies, vt.dehors]));
      await tr.context().close();
      const ri = await pageWith({veilleIA: 'rien'}, '#veille-ia'); await calme(ri); await jusqua(ri, () => !!document.querySelector('#view .vj-rien'));
      const vr = await lire(ri);
      await ri.evaluate(() => { location.hash = '#espaces'; }); await calme(ri); await jusqua(ri, () => !!document.querySelector('#view .esp-tile[data-go="veille-ia"]'));
      const tri = await ri.evaluate(() => document.querySelector('#view .esp-tile[data-go="veille-ia"] .esp-v').textContent);
      ok('0.178 Veille IA : un passage sans rien de neuf pour ses outils le dit (pas de carte, pas de remplissage), la tuile aussi ; ce qui a été laissé de côté reste lisible',
        /rien de neuf pour tes outils$/.test(vr.tete) && /^Rien de neuf pour tes outils/.test(vr.rien) && vr.cartes === 0 && vr.plies.join() === 'Laissé de côté par JARVIS (1) : des outils que tu n’as pas' && tri === 'Rien de neuf', JSON.stringify([vr.tete, vr.rien, vr.cartes, vr.plies, tri]));
      await ri.context().close();
      const z = await pageWith({veilleIA: 'vide'}, '#veille-ia'); await calme(z); await jusqua(z, () => !!document.querySelector('#view .vj-rien'));
      const vz = await lire(z);
      await z.evaluate(() => { location.hash = '#espaces'; }); await calme(z); await jusqua(z, () => !!document.querySelector('#view .esp-tile[data-go="veille-ia"]'));
      const tz = await z.evaluate(() => { const b = document.querySelector('#view .esp-tile[data-go="veille-ia"]'); return b ? b.querySelector('.esp-v').textContent + '|' + b.querySelector('.esp-s').textContent : ''; });
      ok('0.178 Veille IA, avant le premier passage : la vue le dit (prochain passage de Nod), la tuile dit « Bientôt »', /^Pas encore de Veille IA/.test(vz.rien) && !vz.cartes && tz === 'Bientôt|Tous les 3 jours', JSON.stringify([vz.rien, tz]));
      await z.context().close();
      /* la lecture en échec : dite, avec « Réessayer » ; elle ne repart pas seule en boucle (avant : la page se figeait) */
      const pn = await pageWith({veilleIA: 'panne'}, '#espaces'); await calme(pn); await pn.waitForTimeout(3000);
      const rp = await Promise.race([pn.evaluate(async () => { const n0 = window.__VI_LECTURES || 0; location.hash = '#veille-ia'; await new Promise((z) => setTimeout(z, 2000));
        const V = document.getElementById('view'), b = V.querySelector('.vj-panne .btn'); const n1 = window.__VI_LECTURES || 0; if (b) b.click(); await new Promise((z) => setTimeout(z, 600));
        return {lectures: n1 - n0, apres: (window.__VI_LECTURES || 0) - n1, panne: (V.querySelector('.vj-panne') || {}).textContent || '', bouton: b ? b.textContent.trim() : ''}; }), new Promise((z) => setTimeout(() => z({figee: true}), 9000))]);
      ok('0.178 Veille IA : si le serveur ne rend pas la veille, l’écran le dit (« ne s’affiche pas », rien n’est perdu) avec « Réessayer » ; la lecture ne se relance pas en boucle (2 au plus en 2 s ; avant, la page se figeait) ; « Réessayer » relit une fois',
        !rp.figee && rp.lectures <= 2 && rp.apres === 1 && /^La Veille IA ne s’affiche pas/.test(rp.panne) && rp.bouton === 'Réessayer', JSON.stringify(rp));
      await pn.context().close();
      /* des textes au plus long de ce que le serveur garde, avec des mots insécables : rien ne dépasse, sur 430 px comme sur 375 px */
      for (const larg of [0, 375]) {
        const lg = await pageWith({veilleIA: 'long'}, '#veille-ia'); if (larg) await lg.setViewportSize({width: larg, height: 760}); await calme(lg); await jusqua(lg, () => !!document.querySelector('#view .vj-carte'));
        const a = await lire(lg); await lg.evaluate(async () => { document.getElementById('scroller').scrollTo(0, 900); await new Promise((z) => setTimeout(z, 300)); }); const b2 = await lire(lg);
        await appui(lg, '#view .vj-plus-tard'); await appui(lg, '#view .vj-plus-tard'); await appui(lg, '#view .vj-plus-tard'); await appui(lg, '#view .vj-plus-tard'); await appui(lg, '#view .vj-plus-tard');
        const c = await lire(lg);
        ok('0.178 Veille IA, textes au plus long et mots insécables (' + (larg || 430) + ' px) : rien ne dépasse de l’écran (carte du haut, carte défilée, nouvel outil au nom interminable) et la barre des boutons reste visible',
          a.id === 'v2' && !a.dehors.length && a.barVue && !b2.dehors.length && b2.barVue && c.id === 'v6' && !c.dehors.length && c.barVue, JSON.stringify([a.id, a.dehors, a.barVue, b2.dehors, b2.barVue, c.id, c.dehors, c.barVue]));
        await lg.context().close();
      }
      /* 0.181.0 : une sortie majeure (un agent grand public devenu disponible en France) a son étiquette et son compte dans l'en-tête, mesurée sur 430 et 375 px */
      for (const larg of [0, 375]) {
        const sm = await pageWith({veilleIA: 'majeure'}, '#veille-ia'); if (larg) await sm.setViewportSize({width: larg, height: 760}); await calme(sm); await jusqua(sm, () => !!document.querySelector('#view .vj-carte'));
        const t0 = await lire(sm); for (let k = 0; k < 5; k++) await appui(sm, '#view .vj-plus-tard');
        const c = await lire(sm);
        await sm.evaluate(() => document.querySelector('#view .vj-pile-bar .btn.main').click()); await sm.waitForTimeout(400); await calme(sm);
        await appui(sm, '#view .vj-suivi'); await sm.waitForTimeout(300);
        await sm.evaluate(() => { const r = [...document.querySelectorAll('#sheet .vj-row')].find((x) => x.dataset.id === 'v6'); if (r) r.click(); }); await sm.waitForTimeout(500);
        const kicker = await sm.evaluate(() => { const s = document.getElementById('sheet'); return s.hidden ? '' : s.textContent; });
        ok('0.181 Veille IA (' + (larg || 430) + ' px) : une sortie majeure est dite telle quelle (« Sortie majeure » sur la carte ambre et dans sa fiche, « 1 sortie majeure » dans l’en-tête, pas « nouvel outil »), avec ce qu’elle ferait de plus ; rien ne dépasse, la barre des boutons reste visible',
          /5 nouveautés pour tes outils · 1 sortie majeure$/.test(t0.tete) && !/nouvel outil/.test(t0.tete) && !t0.dehors.length && c.id === 'v6' && c.neuf && c.outil === 'Sortie majeure' && /enseignes partenaires/.test(c.gain) && /Concurrent d’OpenBot/.test(c.scen[0] || '') && !c.dehors.length && c.barVue && /Sortie majeure/.test(kicker) && !/Nouvel outil/.test(kicker),
          JSON.stringify([t0.tete, t0.dehors, c.id, c.neuf, c.outil, c.gain, c.scen, c.dehors, c.barVue, kicker.slice(0, 160)]));
        await sm.context().close();
      }
    });
    await seg(213, async () => {
      /* 0.213.0 (21/12/2026 ; défaut constaté : huit cartes « Claude Code », de la 2.1.335 à la 2.1.348, et deux « Nod », chacune à trancher,
         puis une ligne chacune dans « Retenu ») : une carte par outil et par ligne de versions, la plus récente en tête, les autres dedans ;
         une version dépassée par ce qu'il a déjà retenu ne revient pas ; un geste vaut pour tout le groupe ; mesuré sur 430 et 375 px */
      const L = (q) => q.evaluate(() => { const W = document.documentElement.clientWidth, V = document.getElementById('view'), c = V.querySelector('.vj-carte'), inc = c && c.querySelector('.vj-inclus'), bar = V.querySelector('.vj-pile-bar'), br = bar && bar.getBoundingClientRect(), nav = document.getElementById('tabs').getBoundingClientRect();
        return {tete: (V.querySelector('.vj-tete-t') || {}).textContent || '', n: (V.querySelector('.vj-pile-n') || {}).textContent || '', id: c ? c.dataset.id || '' : '', une: !!(c && c.querySelector('.vj-une')), ct: c ? c.querySelector('.vi-titre').textContent : '',
          inc: inc ? {ouvert: inc.open, resume: inc.querySelector('summary').textContent, items: [...inc.querySelectorAll('li > b')].map((x) => x.textContent), chez: inc.querySelectorAll('li > p').length} : null,
          plies: [...V.querySelectorAll('.vj-plie summary')].map((x) => x.textContent), remp: [...V.querySelectorAll('.vj-plie[data-plie="remplaces"] li')].map((x) => x.textContent), suivi: (V.querySelector('.vj-suivi') || {}).textContent || '',
          dehors: [...V.querySelectorAll('*')].filter((e) => { const k = e.getBoundingClientRect(); return k.width && k.height && (k.right > W + 1 || k.left < -1); }).map((e) => e.className || e.tagName).slice(0, 5), barVue: !!br && br.top >= 60 && br.bottom <= nav.top + 1 && br.left >= 8 && br.right <= W - 8}; });
      const appui = async (q, sel) => { await q.evaluate((s) => document.querySelector(s).click(), sel); await q.waitForTimeout(350); await calme(q); };
      for (const larg of [0, 375]) {
        const q = await pageWith({veilleIA: 'versions'}, '#veille-ia'); if (larg) await q.setViewportSize({width: larg, height: 760}); await calme(q); await jusqua(q, () => !!document.querySelector('#view .vj-carte'));
        await q.addStyleTag({content: '#view .ux-rv{opacity:1!important;transform:none!important}'});
        const a = await L(q), ids = [a.id];
        for (let k = 0; k < 4; k++) { await appui(q, '#view .vj-plus-tard'); ids.push((await L(q)).id); }
        await appui(q, '#view .vj-plus-tard');
        await q.evaluate(() => { const s = document.querySelector('#view .vj-carte .vj-inclus summary'); if (s) s.click(); }); await q.waitForTimeout(200);
        const b = await L(q);
        ok('0.213 Veille IA (' + (larg || 430) + ' px) : trois versions de Claude Code et une plus ancienne de la veille d’avant font UNE carte, la plus récente (2.1.999) en tête et d’abord (la 2.1.998 était « à regarder d’abord »), les autres repliées dedans avec leurs numéros ; 5 à trancher, pas 8 ; l’en-tête compte une nouveauté par outil',
          a.n === '5' && a.id === 'v1' && a.une && /^Claude Code 2\.1\.999/.test(a.ct) && a.inc && !a.inc.ouvert && a.inc.resume === 'Comprend aussi 3 versions d’avant2.1.998 · 2.1.997 · 2.1.990'
            && /^Claude Code 2\.1\.998/.test(a.inc.items[0]) && /^Claude Code v2\.1\.997/.test(a.inc.items[1]) && /^Claude Code 2\.1\.990/.test(a.inc.items[2]) && /5 nouveautés pour tes outils · 1 nouvel outil$/.test(a.tete), JSON.stringify(a));
        ok('0.213 Veille IA (' + (larg || 430) + ' px) : OpenBot 0.99 n’est plus proposé (OpenBot 0.100 est déjà retenu) : il est dit en bas, replié (« Remplacé par une version plus récente ») ; Nod 0.99, plus récent que la 0.98 retenue, reste à trancher',
          ids.join() === 'v1,v2,v4,v5,v6' && a.plies.includes('Remplacé par une version plus récente (1)') && a.remp.length === 1 && /^OpenBot 0\.99.*déjà retenu : OpenBot 0\.100/.test(a.remp[0]), JSON.stringify([ids, a.plies, a.remp]));
        ok('0.213 Veille IA (' + (larg || 430) + ' px) : « Comprend aussi » ouvert, chaque version d’avant dit ce qu’elle change chez lui ; rien ne dépasse de l’écran, la barre des boutons reste sous le pouce',
          b.id === 'v1' && b.inc && b.inc.ouvert && b.inc.chez >= 3 && !a.dehors.length && !b.dehors.length && a.barVue && b.barVue, JSON.stringify([b.inc, a.dehors, b.dehors, a.barVue, b.barVue]));
        if (!larg) {
          /* la veille d'avant : sa 2.1.990 est dans la carte de la dernière veille, dit en bas ; la tuile d'Espaces compte de même */
          await q.evaluate(() => document.querySelectorAll('#view .vi-dates button')[1].click()); await q.waitForTimeout(400); await calme(q);
          const av = await L(q);
          ok('0.213 Veille IA, la veille d’avant : sa Claude Code 2.1.990 n’y est plus à trancher (elle est dans la carte de la 2.1.999), c’est dit en bas ; il ne reste que son autre point',
            av.n === '1' && av.id === 'v0' && av.remp.length === 1 && /^Claude Code 2\.1\.990.*à trancher dans la veille (aujourd’hui|hier) : Claude Code 2\.1\.999/.test(av.remp[0]), JSON.stringify(av));
          await q.evaluate(() => document.querySelectorAll('#view .vi-dates button')[0].click()); await q.waitForTimeout(400); await calme(q);
          /* « Je le veux » sur le groupe : chacune de ses versions est retenue ; « Retenu » compte une ligne par outil */
          await appui(q, '#view .vj-pile-bar .btn.main');
          const c1 = await L(q), d1 = await q.evaluate(() => JSON.parse(JSON.stringify(window.__VEILLE_IA.decisions)));
          ok('0.213 « Je le veux » sur la carte groupée retient ses quatre versions (2.1.999, 2.1.998, v2.1.997 et 2.1.990 de la veille d’avant) ; « Retenu » compte une ligne par outil (Claude Code, Nod, OpenBot : 3, pas 6) ; 4 à trancher',
            ['v1', 'v7', 'v8', 'v9'].every((k) => d1[k] && d1[k].choix === 'voulu') && c1.n === '4' && c1.id === 'v2' && /^Retenu 3 à mettre en place par Claude Code/.test(c1.suivi), JSON.stringify([Object.keys(d1), c1.n, c1.id, c1.suivi]));
          await appui(q, '#view .vj-pile-bar .btn.main');
          const c2 = await L(q);
          await appui(q, '#view .vj-suivi'); await q.waitForTimeout(300);
          const f1 = await q.evaluate(() => [...document.querySelectorAll('#sheet .vj-row')].map((r) => r.dataset.id + ':' + ((r.querySelector('.vj-row-n') || {}).textContent || '')));
          await q.evaluate(() => [...document.querySelectorAll('#sheet .vj-row')].find((r) => r.dataset.id === 'v1').click()); await q.waitForTimeout(500);
          const f2 = await q.evaluate(() => { const s = document.getElementById('sheet'); return {inc: (s.querySelector('.vj-inclus summary') || {}).textContent || '', btns: [...s.querySelectorAll('.vj-btns .btn')].map((b) => b.textContent.trim())}; });
          await q.evaluate(() => [...document.querySelectorAll('#sheet .vj-btns .btn')].find((b) => /C’est fait/.test(b.textContent)).click()); await q.waitForTimeout(500); await calme(q);
          const d3 = await q.evaluate(() => JSON.parse(JSON.stringify(window.__VEILLE_IA.decisions))), c3 = await L(q);
          ok('0.213 « Retenu » : une ligne par outil (Claude Code « + 3 versions d’avant », Nod 0.99 qui reprend la 0.98 retenue avant « + 1 version d’avant », OpenBot) ; la fiche du groupe les montre ; « C’est fait » clôt les quatre versions de Claude Code',
            /^Retenu 3 à mettre en place par Claude Code/.test(c2.suivi) && f1.length === 3 && f1.includes('v1:+ 3 versions d’avant') && f1.includes('v2:+ 1 version d’avant') && f1.includes('v11:')
              && /^Comprend aussi 3 versions d’avant/.test(f2.inc) && f2.btns.join() === 'Annuler,C’est fait' && ['v1', 'v7', 'v8', 'v9'].every((k) => d3[k].choix === 'fait') && d3.v2.choix === 'voulu' && /^Retenu 2 à mettre en place par Claude Code · 1 fait/.test(c3.suivi),
            JSON.stringify([c2.suivi, f1, f2, Object.entries(d3).map(([k, x]) => k + ':' + x.choix), c3.suivi]));
          await q.context().close();
          const t = await pageWith({veilleIA: 'versions'}, '#espaces'); await calme(t); await jusqua(t, () => !!document.querySelector('#view .esp-tile[data-go="veille-ia"] .esp-v') && document.querySelector('#view .esp-tile[data-go="veille-ia"] .esp-v').textContent !== 'Veille IA');
          const tt = await t.evaluate(() => { const b = document.querySelector('#view .esp-tile[data-go="veille-ia"]'); return b.querySelector('.esp-v').textContent + '|' + b.querySelector('.esp-s').textContent; });
          ok('0.213 Espaces : la tuile compte une carte par ligne de versions (5 à trancher) et nomme la plus récente d’abord', /^5 à trancher\|D’abord : Claude Code 2\.1\.999/.test(tt), tt);
          await t.context().close();
        } else await q.context().close();
      }
      /* 0.215.0 (sa réponse du 21/12/2026) : une version déjà installée ne se propose plus ; ce qu'elle couvre et qu'il avait retenu est dit
         fait d'office */
      const n = await pageWith({veilleIA: 'installee'}, '#veille-ia'); await calme(n); await jusqua(n, () => !!document.querySelector('#view .vj-carte'));
      await n.addStyleTag({content: '#view .ux-rv{opacity:1!important;transform:none!important}'});
      const i0 = await L(n), ids = [i0.id];
      for (let k = 0; k < 3; k++) { await appui(n, '#view .vj-plus-tard'); ids.push((await L(n)).id); }
      ok('0.215 Veille IA : Nod 0.99, déjà installée, ne se propose plus (4 à trancher) ; c’est dit en bas (« déjà installée ») ; l’en-tête ne la compte pas',
        i0.n === '4' && ids.join() === 'v1,v4,v5,v6' && i0.remp.length === 2 && i0.remp.some((x) => /^Nod 0\.99.*déjà installée : Nod 0\.99/.test(x)) && /4 nouveautés pour tes outils · 1 nouvel outil$/.test(i0.tete) && !i0.dehors.length, JSON.stringify([i0.n, ids, i0.remp, i0.tete, i0.dehors]));
      await appui(n, '#view .vj-suivi'); await n.waitForTimeout(300);
      await n.evaluate(() => { const r = [...document.querySelectorAll('#sheet .vj-row')].find((x) => x.dataset.id === 'v10'); if (r) r.click(); }); await n.waitForTimeout(500);
      const fo = await n.evaluate(() => (document.querySelector('#sheet .vj-etat') || {}).textContent || '');
      ok('0.215 « Retenu » : Nod 0.98, couverte par la version installée, est rangée dans « Déjà fait » et dit pourquoi (« Fait d’office · version 0.99 installée ») ; reste OpenBot à mettre en place',
        /^Retenu 1 à mettre en place par Claude Code · 1 fait/.test(i0.suivi) && fo === 'Fait d’office · version 0.99 installée', JSON.stringify([i0.suivi, fo]));
      await n.context().close();
    });
    await seg(141, async () => {
      /* 0.141.0 (2/12/2026) : relancer la veille à volonté depuis l'écran ; « Nod cherche… » ; le passage rendu est gardé et marqué.
         0.178.0 : le bouton est dans l'en-tête (« Relancer ») */
      const q = await page('#veille-ia'); await calme(q); await jusqua(q, () => !!document.querySelector('#view .vj-carte'));
      await q.addStyleTag({content: '#view .ux-rv{opacity:1!important;transform:none!important}'});
      const lire = (p) => p.evaluate(() => { const W = document.documentElement.clientWidth, V = document.getElementById('view'), l = V.querySelector('.vj-tete'), b = l && l.querySelector('.vj-relance'), r = b && b.getBoundingClientRect();
        return {on: !!l && l.classList.contains('on'), txt: l ? l.querySelector('.vj-tete-t').textContent : '', btn: b ? b.textContent : '', off: !!b && b.disabled, h: r ? Math.round(r.height) : 0, dedans: !!r && r.left >= 8 && r.right <= W - 8, pouls: !!(l && l.querySelector('.vi-pouls')),
          dates: V.querySelectorAll('.vi-dates button').length, n: (V.querySelector('.vj-pile-n') || {}).textContent || '', cartes: V.querySelectorAll('.vj-carte').length}; });
      const a = await lire(q);
      ok('0.141 Veille IA : « Relancer » dans l’en-tête (44 px, dans l’écran)', !a.on && a.btn === 'Relancer' && !a.off && a.h >= 44 && a.dedans, JSON.stringify(a));
      await q.evaluate(() => document.querySelectorAll('#view .vi-dates button')[1].click()); await calme(q);
      ok('0.141 Veille IA : un passage d’avant lancé à la main le dit (« lancée par toi »)', /· lancée par toi$/.test((await lire(q)).txt));
      await q.evaluate(() => { window.__VI_DELAI = 1500; document.querySelectorAll('#view .vi-dates button')[0].click(); }); await calme(q);
      await q.evaluate(() => document.querySelector('#view .vj-relance').click()); await q.waitForTimeout(500);
      const b = await lire(q);
      ok('0.141 « Relancer » : la veille passe « en cours » (« Nod cherche… », l’heure du geste, le bouton « En cours… » désactivé) ; le dernier résultat reste affiché en attendant',
        b.on && /^Nod cherche…lancée à \d{1,2} h \d\d/.test(b.txt) && b.pouls && b.btn === 'En cours…' && b.off && b.cartes === 1, JSON.stringify(b));
      await jusqua(q, () => { const l = document.querySelector('#view .vj-tete'); return !!l && !l.classList.contains('on'); }, null, 6000); await calme(q);
      const c = await lire(q);
      ok('0.141 : le résultat arrive et devient le dernier passage, marqué « lancée par toi » ; l’ancien reste dans les dates ; on peut relancer',
        !c.on && c.btn === 'Relancer' && !c.off && /^Dernière veille aujourd’hui à \d{1,2} h \d\d.*· lancée par toi$/.test(c.txt) && c.dates === 3, JSON.stringify(c));
      await q.context().close();
      const e = await pageWith({veilleIA: 'enCours'}, '#espaces'); await calme(e); await jusqua(e, () => !!document.querySelector('#view .esp-tile[data-go="veille-ia"]'));
      const te = await e.evaluate(() => document.querySelector('#view .esp-tile[data-go="veille-ia"] .esp-s').textContent);
      await e.evaluate(() => { location.hash = '#veille-ia'; }); await calme(e); await jusqua(e, () => !!document.querySelector('#view .vj-tete'));
      const ve = await lire(e);
      ok('0.141 : une veille déjà en cours (lancée avant d’ouvrir l’app) : la tuile d’Espaces dit « Nod cherche… », la vue aussi, bouton désactivé', te === 'Nod cherche…' && ve.on && ve.off && ve.pouls, JSON.stringify([te, ve]));
      await e.context().close();
      const n = await pageWith({veilleIA: 'nonRelie'}, '#veille-ia'); await calme(n); await jusqua(n, () => !!document.querySelector('#view .vj-carte'));
      ok('0.141 : sans lancement relié sur le serveur, pas de bouton (la veille automatique s’affiche comme avant)', await n.evaluate(() => !document.querySelector('#view .vj-relance') && document.querySelectorAll('#view .vj-carte').length === 1));
      await n.context().close();
    });
    await seg(152, async () => {
      /* 0.152.0 : « Pages surveillées » (changedetection.io du serveur) : une tuile dans Espaces, la vue (formulaire, cartes : ce qui a changé,
         une erreur de lecture, Ouvrir, Retirer), l'ajout, le retrait ; « pas installé » et « aucune » dits clairement ; rien ne dépasse */
      const q = await page('#espaces'); await calme(q); await jusqua(q, () => !!document.querySelector('#view .esp-tile[data-go="pages"] .esp-v'), null, 6000);
      const t = await q.evaluate(() => { const x = document.querySelector('#view .esp-tile[data-go="pages"]'); return x ? [x.querySelector('.esp-v').textContent, x.querySelector('.esp-s').textContent] : null; });
      const ordre = await q.evaluate(() => [...document.querySelectorAll('#view .esp-grid > .esp-tile')].map((x) => x.dataset.go));
      ok('0.152 Espaces : une tuile « Pages » dit combien de pages sont surveillées et la dernière qui a changé ; placée avant Trafic et Veille IA (qui reste la dernière)',
        !!t && t[0] === '3 surveillées' && /Changée : Inscriptions périscolaires/.test(t[1]) && ordre.indexOf('pages') === ordre.indexOf('trafic') - 1 && ordre.indexOf('veille-ia') === ordre.length - 1, JSON.stringify([t, ordre]));
      await q.evaluate(() => document.querySelector('#view .esp-tile[data-go="pages"]').click()); await calme(q); await jusqua(q, () => document.querySelectorAll('#view .pg-card').length >= 3, null, 6000);
      await q.addStyleTag({content: '#view .ux-rv{opacity:1!important;transform:none!important}'});
      const v = await q.evaluate(() => { const W = document.documentElement.clientWidth, cs = [...document.querySelectorAll('#view .pg-card')];
        return {hash: location.hash, form: !!document.querySelector('#view .pg-form input[type="url"]'), n: cs.length, prem: cs[0] ? cs[0].querySelector('.pg-id b').textContent : '',
          ajouts: cs[0] ? cs[0].querySelectorAll('.pg-chg li').length : 0, retire: cs[0] ? /1 ligne retirée/.test(cs[0].textContent) : false,
          err: cs.some((c) => /La dernière lecture a échoué : Got HTTP 403/.test(c.textContent)), sansTitre: cs.some((c) => c.querySelector('.pg-id b').textContent === 'boutique.exemple.org'),
          ouvrir: cs.every((c) => { const a = c.querySelector('a.btn'); return a && a.target === '_blank' && /noopener/.test(a.rel); }), dedans: cs.every((c) => { const k = c.getBoundingClientRect(); return k.left >= 8 && k.right <= W - 8; }),
          deborde: document.documentElement.scrollWidth > W}; });
      ok('0.152 Pages : la vue montre le formulaire et les 3 pages ; la dernière changée en tête avec ses lignes ajoutées et « 1 ligne retirée » ; une erreur de lecture dite ; sans nom, l’hôte ; « Ouvrir » dans un nouvel onglet ; rien ne dépasse',
        v.hash === '#pages' && v.form && v.n === 3 && v.prem === 'Inscriptions périscolaires' && v.ajouts === 2 && v.retire && v.err && v.sansTitre && v.ouvrir && v.dedans && !v.deborde, JSON.stringify(v));
      await q.evaluate(() => { const f = document.querySelector('#view .pg-form'); f.querySelector('[name="url"]').value = 'ftp://exemple.fr/x'; f.requestSubmit(); }); await q.waitForTimeout(400);
      const e1 = await q.evaluate(() => (document.querySelector('#view .pg-msg') || {}).textContent || '');
      await q.evaluate(() => { const f = document.querySelector('#view .pg-form'); f.querySelector('[name="url"]').value = 'https://club.exemple.fr/planning'; f.querySelector('[name="titre"]').value = 'Planning du club'; f.requestSubmit(); }); await q.waitForTimeout(600);
      const e2 = await q.evaluate(() => ({n: document.querySelectorAll('#view .pg-card').length, nouveau: [...document.querySelectorAll('#view .pg-card .pg-id b')].some((b) => b.textContent === 'Planning du club'),
        premiere: [...document.querySelectorAll('#view .pg-card')].some((c) => /Première lecture en cours/.test(c.textContent))}));
      ok('0.152 Pages : une adresse qui n’est pas une page web est refusée avec la raison ; une adresse valide s’ajoute (« Première lecture en cours… »)', /Adresse invalide/.test(e1) && e2.n === 4 && e2.nouveau && e2.premiere, JSON.stringify([e1, e2]));
      q.once('dialog', (d) => d.accept());
      await q.evaluate(() => { const c = [...document.querySelectorAll('#view .pg-card')].find((x) => x.querySelector('.pg-id b').textContent === 'Planning du club'); [...c.querySelectorAll('button')].find((b) => /Retirer/.test(b.textContent)).click(); }); await q.waitForTimeout(600);
      ok('0.152 Pages : « Retirer » (après confirmation) enlève la page', await q.evaluate(() => document.querySelectorAll('#view .pg-card').length === 3));
      await q.context().close();
      const o = await pageWith({pages: 'off'}, '#pages'); await calme(o); await jusqua(o, () => !!document.querySelector('#view .pg-off'), null, 6000);
      ok('0.152 Pages : pas installé sur le serveur, la vue le dit (et ne montre pas de formulaire)', await o.evaluate(() => !!document.querySelector('#view .pg-off') && !document.querySelector('#view .pg-form')));
      await o.context().close();
      const z = await pageWith({pages: 'vide'}, '#pages'); await calme(z); await jusqua(z, () => !!document.querySelector('#view .pg-form'), null, 6000);
      ok('0.152 Pages : aucune page, la vue le dit sous le formulaire', await z.evaluate(() => /Aucune page surveillée/.test(document.querySelector('#view').textContent) && !document.querySelector('#view .pg-card')));
      await z.context().close();
    });
    await seg(151, async () => {
      /* 0.151.0 : la photo de l'article, prise dans le mail de commande par le serveur, remplit la vignette de la commande ; sans photo, l'icône */
      const q = await pageWith({grokOff: true, commandes: 'photo'}, '#commandes'); await calme(q);
      await q.waitForFunction(() => { const i = document.querySelector('.cmd-card[data-cmd="c1"] .cmd-pic img'); return i && i.complete && i.naturalWidth > 0; }, null, {timeout: 5000}).catch(() => {});
      const r = await q.evaluate(() => { const pic = (id) => { const c = document.querySelector('.cmd-card[data-cmd="' + id + '"] .cmd-pic'); if (!c) return null; const im = c.querySelector('img'), k = c.getBoundingClientRect(), ki = im && im.getBoundingClientRect();
        return {img: !!im, nat: im ? im.naturalWidth : 0, w: Math.round(k.width), h: Math.round(k.height), iw: ki ? Math.round(ki.width) : 0, ih: ki ? Math.round(ki.height) : 0, icone: !!c.querySelector('svg')}; }; return {c1: pic('c1'), c2: pic('c2')}; });
      ok('0.151 Commandes : la photo de l’article remplit la vignette (58 × 58 dans sa bordure, sans dépasser) ; une commande sans photo garde l’icône du panier',
        !!r.c1 && r.c1.img && r.c1.nat > 0 && r.c1.w === 60 && r.c1.h === 60 && r.c1.iw === 58 && r.c1.ih === 58 && !!r.c2 && !r.c2.img && r.c2.icone, JSON.stringify(r));
      await q.context().close();
    });
    await seg(147, async () => {
      /* 0.147.0 (sa capture du 3/12/2026, « Suivre un jeu ») : iOS proposait « Préremplir le contact » et son nom dans le champ du jeu (le champ
         s'appelait jx-nom, l'exemple disait « le nom du jeu » : iOS y voit un nom de personne, autocomplete=off n'y fait rien) ; « 18 » et « h. »
         sur deux lignes (espace ordinaire). Rien dans le champ ne doit évoquer une personne ; « 18 h » ne se coupe plus. */
      const q = await page('#jeux'); await calme(q); await jusqua(q, () => !!document.querySelector('#view .jx-tete .btn'));
      await q.evaluate(() => [...document.querySelectorAll('#view .jx-tete .btn')].find((b) => /Ajouter/.test(b.textContent)).click()); await q.waitForTimeout(600);
      const a = await q.evaluate(() => { const i = document.querySelector('#sheet .jx-form input.inp'), l = i && i.closest('label');
        const textes = [...document.querySelectorAll('#sheet, #view')].map((x) => x.textContent).join(' | ');
        return {i: !!i, id: i ? i.id : '', name: i ? i.name || '' : '', ph: i ? i.placeholder : '', ac: i ? i.getAttribute('autocomplete') : '', lab: l ? l.firstChild.textContent : '', lie: !!(l && i && (l.htmlFor === i.id || l.contains(i))),
          coupe: (textes.match(/\d \s*h\b(?![\s\u00a0]*\d)/g) || []).length}; });   /* l'heure seule (« vers 18[ \u00a0]h ») ; « 18 h 02 » vient du format commun des heures */
      ok('0.147 « Suivre un jeu » : rien dans le champ n’évoque une personne (ni nom, name, prénom, titre, contact dans son id, son name ou son exemple), autocomplete coupé, l’étiquette reste liée',
        a.i && !/nom|name|titre|title|contact|personne/i.test([a.id, a.name, a.ph].join(' ')) && a.ac === 'off' && a.lab === 'Le jeu' && a.lie, JSON.stringify(a));
      ok('0.147 Jeux : « 18 h » ne se coupe plus entre le nombre et « h » (espace insécable, dans la vue et la feuille)', a.coupe === 0, JSON.stringify(a));
      await q.context().close();
    });
    await seg(146, async () => {
      /* 0.146.0 / 0.154.0 (3/12/2026) : quand Nod n'a rendu que du texte, JARVIS le range lui-même en points, sans IA.
         0.178.0 : ces points sont triés comme les autres (ses outils seulement, le reste laissé de côté) et se tranchent aussi (la décision
         part avec le point, retrouvée ensuite par son titre) ; le texte d'origine reste lisible, replié ; jamais de HTML */
      const LIRE = () => { const W = document.documentElement.clientWidth, V = document.getElementById('view'), c = V.querySelector('.vj-carte'), tx = V.querySelector('.vi-secours .vi-texte');
        return {tete: (V.querySelector('.vj-tete-t') || {}).textContent || '', n: (V.querySelector('.vj-pile-n') || {}).textContent || '', ct: c ? c.querySelector('.vi-titre').textContent : '', outil: c ? (c.querySelector('.vj-outil') || {}).textContent || '' : '', une: c ? !!c.querySelector('.vj-une') : false,
          chez: c ? (c.querySelector('.vi-chez p') || {}).textContent || '' : '', html: c ? c.querySelectorAll('img,i,.vi-titre b').length : -1, btns: [...V.querySelectorAll('.vj-pile-bar .btn')].length, plies: [...V.querySelectorAll('.vj-plie summary,details.vi-secours summary')].map((x) => x.textContent),
          hors: [...V.querySelectorAll('.vj-hors li')].map((x) => x.textContent), nc: [...V.querySelectorAll('.vi-nc li')].map((x) => x.textContent), texte: tx ? tx.textContent.slice(0, 40) : '', suivi: (V.querySelector('.vj-suivi') || {}).textContent || '', dates: V.querySelectorAll('.vi-dates button').length,
          dehors: [...V.querySelectorAll('*')].filter((e) => { const k = e.getBoundingClientRect(); return k.width && k.height && k.right > W + 1; }).map((e) => e.className).slice(0, 5)}; };
      const v = await pageWith({veilleIA: 'secoursSeul'}, '#veille-ia'); await calme(v); await jusqua(v, () => !!document.querySelector('#view .vj-carte'), null, 6000);
      const a = await v.evaluate(LIRE);
      ok('0.154 Veille IA rendue en texte : JARVIS la range lui-même en points (« rangée par JARVIS »), le point « à essayer en premier » d’abord ; 0.178 : seuls ses outils sont gardés (2 sur 3), l’autre est laissé de côté ; du texte, jamais du HTML',
        /2 nouveautés pour tes outils · rangée par JARVIS$/.test(a.tete) && a.n === '2' && /^OpenBot 0\.99 : un outil qui écrit <b>pas une balise<\/b>$/.test(a.ct) && a.outil === 'OpenBot' && a.une && a.html === 0 && a.hors.length === 1 && /^Modèle Exemple 8/.test(a.hors[0]) && !a.dehors.length, JSON.stringify(a));
      ok('0.154 Veille IA rendue en texte : le non contrôlé est repris ; le texte d’origine de Nod reste lisible, replié en bas', a.nc.length === 2 && a.plies.includes('Le texte d’origine de Nod') && /^Veille IA du 3\/12\/2026/.test(a.texte), JSON.stringify([a.nc, a.plies, a.texte]));
      await v.evaluate(() => document.querySelector('#view .vj-pile-bar .btn.main').click()); await v.waitForTimeout(500); await calme(v);
      const b = await v.evaluate(LIRE), dec = await v.evaluate(() => Object.values(window.__VEILLE_IA.decisions).map((d) => d.choix + ':' + d.titre.slice(0, 12)));
      ok('0.178 Veille IA rendue en texte : un point rangé par JARVIS se tranche aussi (« Je le veux » : la décision part avec le point, il sort de la pile et entre dans « Retenu »)',
        a.btns === 2 && dec.join() === 'voulu:OpenBot 0.99' && b.n === '1' && /^Claude Code 2\.1\.999/.test(b.ct) && /^Retenu 1 à mettre en place/.test(b.suivi), JSON.stringify([dec, b.n, b.ct, b.suivi]));
      await v.context().close();
      const q = await pageWith({veilleIA: 'secours'}, '#veille-ia'); await calme(q); await jusqua(q, () => !!document.querySelector('#view .vj-carte'), null, 6000);
      const c = await q.evaluate(LIRE);
      ok('0.146 Veille IA : un compte rendu en texte plus récent que les cartes passe devant elles (rangé par JARVIS) ; les veilles d’avant restent dans les dates', /rangée par JARVIS$/.test(c.tete) && c.n === '2' && c.dates === 3 && !c.dehors.length, JSON.stringify(c));
      await q.context().close();
      const e = await pageWith({veilleIA: 'secoursSeul'}, '#espaces'); await calme(e); await jusqua(e, () => !!document.querySelector('#view .esp-tile[data-go="veille-ia"] .esp-v'), null, 6000);
      const ti = await e.evaluate(() => { const x = document.querySelector('#view .esp-tile[data-go="veille-ia"]'); return [x.querySelector('.esp-v').textContent, x.querySelector('.esp-s').textContent]; });
      ok('0.154 Espaces : la tuile Veille IA compte la veille rangée depuis le texte (2 à trancher, le point à regarder d’abord)', ti[0] === '2 à trancher' && /^D’abord : OpenBot 0\.99/.test(ti[1]) && !/[—–-]\s*$/.test(ti[1]), JSON.stringify(ti));
      await e.context().close();
      const n = await pageWith({veilleIA: 'secoursSeul', grokOff: true}, '#veille-ia'); await calme(n); await jusqua(n, () => !!document.querySelector('#view .vj-carte'), null, 6000);
      await n.evaluate(() => { location.hash = '#nod'; }); await calme(n); await jusqua(n, () => !!document.querySelector('#view [data-nd="digest-ia"] .hr9-dit'), null, 6000);
      const dit = await n.evaluate(() => (document.querySelector('#view [data-nd="digest-ia"] .hr9-dit') || {}).textContent || '');
      ok('0.154 Nod : quand la veille n’est arrivée qu’en texte, la routine Veille IA le dit (et combien de points JARVIS en a gardés) au lieu de reprendre « 5 points rendus »', /^Rendue en texte .*rangée en 2 points dans Veille IA/.test(dit), dit);
      await n.context().close();
    });
    await seg(145, async () => {
      /* 0.145.0 (sa demande du 3/12/2026 : « on a connecté nod pour prendre certaines routines de hermes et où nod est plus efficace. Modifie
         l'espace hermes pour refléter ce qui lui reste et fais un espace nod similaire à ce que hermes avait avec toutes les routines et les
         tâches faites par nod ») */
      const q = await pageWith({grokOff: true}, '#espaces'); await calme(q);
      await jusqua(q, () => !!document.querySelector('#view .esp-tile[data-go="nod"]'));
      const t = await q.evaluate(() => { const g = [...document.querySelectorAll('#view .esp-grid > .esp-tile')].map((x) => x.dataset.go), b = document.querySelector('#view .esp-tile[data-go="nod"]');
        return b ? {ordre: g, n: b.querySelector('.esp-n').textContent, v: b.querySelector('.esp-v').textContent, s: b.querySelector('.esp-s').textContent} : null; });
      ok('0.145 Espaces : une tuile « Nod » juste après celle d’Équipe (OpenBot depuis la 0.158.0 ; Sorties reste à l’index 5, Veille IA reste dernière) ; nombre de routines et prochaine',
        !!t && t.ordre.indexOf('nod') === t.ordre.indexOf('equipe') + 1 && t.ordre.indexOf('sorties') === 5 && t.ordre.indexOf('veille-ia') === t.ordre.length - 1 && t.n === 'Nod' && t.v === '4 routines' && /^prochaine : /.test(t.s), JSON.stringify(t));
      await q.evaluate(() => document.querySelector('#view .esp-tile[data-go="nod"]').click()); await calme(q);
      await jusqua(q, () => document.querySelectorAll('#nd-routines li[data-nd]').length === 4);
      await q.addStyleTag({content: '#view *,#view *::before,#view *::after{animation:none!important;transition:none!important}#view .ux-rv{opacity:1!important;transform:none!important}'}); await q.waitForTimeout(200);
      const vue = await q.evaluate(() => {
        const W = document.documentElement.clientWidth, v = document.getElementById('view');
        const dl = {}; v.querySelectorAll('.nd-hero .hmh-l div').forEach((d) => { dl[d.querySelector('dt').textContent] = d.querySelector('dd').textContent; });
        const vert = (x) => { const m = /rgba?\((\d+), (\d+), (\d+)/.exec(x) || []; return +m[2] > +m[1] + 40 && +m[2] > +m[3] + 40; };
        let verts = 0; const w = document.createTreeWalker(v, NodeFilter.SHOW_TEXT); for (let n = w.nextNode(); n; n = w.nextNode()) if (n.parentElement && n.parentElement.offsetParent && n.nodeValue.trim().length > 1 && vert(getComputedStyle(n.parentElement).color)) verts++;
        const dehors = [...v.querySelectorAll('*')].filter((e) => { const k = e.getBoundingClientRect(); return k.width && k.height && k.right > W + 1 && !e.closest('.seg,.ux-seg'); }).map((e) => e.className).slice(0, 5);
        return {titre: document.getElementById('view-title').textContent, hash: location.hash,
          seg: [...v.querySelectorAll('.nd-seg button')].map((x) => x.textContent),
          dl, liens: [...v.querySelectorAll('.nd-liens button')].map((x) => x.textContent),
          liensH: [...v.querySelectorAll('.nd-liens button')].map((x) => Math.round(x.getBoundingClientRect().height)),
          cartes: [...v.querySelectorAll('#nd-routines li[data-nd]')].map((x) => ({nom: x.dataset.nd, esp: (x.querySelector('.nd-esp') || {}).textContent || '', quoi: (x.querySelector('.hr9-quoi') || {}).textContent || '', anneau: !!x.querySelector('.hr9-orb circle.p'), dit: (x.querySelector('.hr9-dit') || {}).textContent || '', g: Math.round(x.getBoundingClientRect().left), d: Math.round(W - x.getBoundingClientRect().right)})),
          dehors, verts};
      });
      ok('0.145 Nod : la vue (#nod, 3 onglets Nod / Tâches 2 / Activité), sa carte héro, ses 4 accès espaces et ses 4 routines web avec anneau, espace lié et dernière phrase',
        vue.titre === 'Nod et ses routines' && vue.hash === '#nod' && vue.seg.join('|') === 'Nod|Tâches2|Activité' && vue.dl['Serveur Nod'] === 'en marche' && /^4 actives sur 4/.test(vue.dl['Routines'] || '')
        && vue.liens.join('|') === 'Veille IA ›|Jeux ›|Sorties ›|Achats ›' && vue.cartes.map((x) => x.nom).join() === 'digest-ia,jeux-ailleurs,prix-suivis,sorties-du-week-end'
        && vue.cartes.every((x) => x.anneau && x.quoi.length > 20 && x.esp && x.dit.length > 10), JSON.stringify([vue.titre, vue.seg, vue.dl, vue.liens, vue.cartes.map((x) => [x.nom, x.esp])]));
      ok('0.145 Nod, mesuré (iPhone) : zéro débordement à droite, marges symétriques, boutons ≥ 42 px, zéro texte vert',
        !vue.dehors.length && vue.verts === 0 && vue.liensH.every((h) => h >= 42) && vue.cartes.every((x) => x.g >= 8 && Math.abs(x.g - x.d) <= 2), JSON.stringify([vue.dehors, vue.verts, vue.liensH, vue.cartes.map((x) => [x.g, x.d])]));
      /* feuille d'une routine Nod : dernier résultat, lancer maintenant (2 appuis), pause/reprise, accès direct espace */
      await q.click('#nd-routines li[data-nd="digest-ia"]'); await jusqua(q, () => !!document.querySelector('#nd-sheet [data-nd="lancer"]')); await q.waitForTimeout(300);
      const lireF = () => q.evaluate(() => { const s = document.getElementById('sheet'), g = (c) => (s.querySelector('[data-nd="' + c + '"]') || {}).textContent || '';
        return {ouverte: !s.hidden && !!s.querySelector('#nd-sheet'), titre: (s.querySelector('.sheet-title') || {}).textContent || '', kicker: (s.querySelector('.sheet-kicker') || {}).textContent || '',
          etat: g('etat'), codeEtat: (s.querySelector('[data-nd="etat"]') || {dataset: {}}).dataset.etat || '', msg: g('msg'), pourquoi: g('pourquoi'), stats: g('stats'),
          res: (s.querySelector('[data-nd-sec="resultat"]') || {}).innerText || '', ouvrir: g('ouvrir-espace'),
          boutons: [...s.querySelectorAll('#nd-sheet button[data-nd]')].map((x) => x.dataset.nd + (x.disabled ? ' (inactif)' : '')),
          passages: s.querySelectorAll('#nd-sheet .ra-hist .ra-p').length}; });
      const f0 = await lireF();
      ok('0.145 feuille routine Nod : anneau, « Dernier résultat », bouton « Ouvrir Veille IA › », gestes (Lancer maintenant, Mettre en pause), historique (4 passages, 100 % réussis)',
        f0.ouverte && f0.titre === 'Veille IA' && f0.kicker === 'Routine Nod' && f0.codeEtat === 'active' && /Agent Exemple 2\.0/.test(f0.res) && f0.ouvrir === 'Ouvrir Veille IA ›' && f0.boutons.includes('lancer') && f0.boutons.includes('pause') && f0.passages === 4 && /4 passages · 100 % réussis/.test(f0.stats), JSON.stringify(f0));
      await q.evaluate(() => { window.__ND_DELAI = 1200; window.__ND_POLL = 600; });
      await q.click('#nd-sheet [data-nd="lancer"]'); await q.waitForTimeout(200); const fc = await lireF();
      await q.click('#nd-sheet [data-nd="lancer-oui"]'); await jusqua(q, () => document.querySelectorAll('#nd-sheet .ra-hist .ra-p').length === 5, null, 7000); await q.waitForTimeout(250); const f1 = await lireF();
      ok('0.145 « Lancer maintenant » (Nod) : confirmation 2 appuis, puis exécution et mise à jour de l’historique (5 passages)',
        fc.boutons.includes('lancer-oui') && fc.boutons.includes('lancer-non') && f1.passages === 5 && /5 passages/.test(f1.stats) && /Lancement demandé/.test(f1.msg), JSON.stringify([fc.boutons, f1.passages, f1.stats, f1.msg]));
      await q.click('#nd-sheet [data-nd="pause"]'); await q.waitForTimeout(200);
      await q.click('#nd-sheet [data-nd="pause-oui"]'); await jusqua(q, () => (document.querySelector('#nd-sheet [data-nd="etat"]') || {dataset: {}}).dataset.etat === 'en pause', null, 5000); const fp = await lireF();
      await q.click('#nd-sheet [data-nd="reprendre"]'); await jusqua(q, () => (document.querySelector('#nd-sheet [data-nd="etat"]') || {dataset: {}}).dataset.etat === 'active', null, 5000); const fr2 = await lireF();
      ok('0.145 pause / reprendre (Nod) : pause confirmée désactive le lancement et affiche « Reprendre » ; reprendre réactive',
        fp.codeEtat === 'en pause' && fp.boutons.includes('lancer (inactif)') && fp.boutons.includes('reprendre') && /en pause/.test(fp.pourquoi) && fr2.codeEtat === 'active' && fr2.boutons.includes('pause'), JSON.stringify([fp.codeEtat, fp.boutons, fr2.codeEtat, fr2.boutons]));
      await q.click('#nd-sheet [data-nd="ouvrir-espace"]'); await calme(q);
      ok('0.145 feuille routine Nod : « Ouvrir Veille IA › » ferme la feuille et ouvre #veille-ia', await q.evaluate(() => document.getElementById('sheet').hidden && location.hash === '#veille-ia'));
      /* onglets Tâches et Activité + lien Hermes → Nod */
      await q.evaluate(() => { location.hash = '#nod'; }); await calme(q);
      await q.click('#view .nd-seg [data-f="taches"]'); await calme(q);
      const nt = await q.evaluate(() => { const lis = [...document.querySelectorAll('#nd-taches li.nd-tache')]; if (lis[0]) lis[0].querySelector('summary').click(); if (lis[2]) lis[2].querySelector('summary').click();
        return {n: lis.length, titres: lis.map((x) => x.querySelector('.pd-t').textContent), open: !!(lis[0] && lis[0].querySelector('details').open), etapes: lis[0] ? lis[0].querySelectorAll('.nd-etapes li').length : 0, apercu3: lis[2] ? (lis[2].querySelector('.nd-taper') || {}).textContent || '' : '', attVide: lis[2] ? /En attente :/.test(lis[2].querySelector('.nd-tbody').textContent) : true}; });
      await q.click('#view .nd-seg [data-f="activite"]'); await calme(q);
      const na = await q.evaluate(() => ({actes: document.querySelectorAll('#nd-actes li.nd-acte').length, journal: document.querySelectorAll('#nd-journal li.nd-acte').length}));
      ok('0.145 Nod › Tâches & Activité : 3 tâches dépliables (avec étapes, attente en tableau gérée sans ligne vide) et activité « Nod Web » (gestes MCP + Journal Pilotage)',
        nt.n === 3 && nt.open && nt.etapes === 3 && /Casque Exemple Pro/.test(nt.titres[0]) && /5 points publiés/.test(nt.apercu3) && !nt.attVide && na.actes >= 4 && na.journal >= 2, JSON.stringify([nt, na]));
      await q.evaluate(() => { location.hash = '#equipe'; }); await calme(q); await jusqua(q, () => !!document.querySelector('#hr-routines .hr9-mig button'));
      await q.click('#hr-routines .hr9-mig button'); await calme(q);
      ok('0.145 Hermes → Nod : le rappel des routines reprises par Nod mène directement à #nod', await q.evaluate(() => location.hash === '#nod'));
      /* sécurité XSS : tout contenu venu de Nod est rendu en texte pur (routines et tâches) */
      const xss = await q.evaluate(async () => {
        window.__ND_ADMIN_ORIG = window.__NOD_ADMIN;
        window.__NOD_ADMIN = Object.assign({}, window.__ND_ADMIN_ORIG, {
          lire: () => Promise.resolve(Object.assign({}, window.__NOD, {
            routines: [Object.assign({}, window.__NOD.routines[0], {dit: '<img src=x onerror="window.__ndPiege=1">Texte piégé'})],
            taches: [{id: 'x1', titre: '<svg onload="window.__ndPiege=2">Tâche piégée', statut: 'running', ouvert: true, maintenant: '<b>gras</b>', etapes: ['<i>e1</i>']}]
          }))});
        await window.__ND145.load(true); await new Promise((z) => setTimeout(z, 300));
        const d1 = (document.querySelector('#nd-routines .hr9-dit') || {}).textContent || '', imgs1 = document.querySelectorAll('#view img, #view .hr9-dit *').length;
        const bt = document.querySelector('#view .nd-seg [data-f="taches"]'); if (bt) bt.click(); await new Promise((z) => setTimeout(z, 300));
        const t1 = (document.querySelector('#nd-taches .pd-t') || {}).textContent || '', bad2 = document.querySelectorAll('#nd-taches svg, #nd-taches b:not(.pd-t):not(.nd-tbody b), #nd-taches i').length;
        return {d1, imgs1, t1, bad2, piege: window.__ndPiege || 0};
      });
      ok('0.145 sécurité XSS : le texte venu de Nod (routines et tâches) s’affiche en texte pur (aucune balise interprétée)', /^<img src=x/.test(xss.d1) && xss.imgs1 === 0 && /^<svg onload=/.test(xss.t1) && xss.bad2 === 0 && !xss.piege, JSON.stringify(xss));
      await q.context().close();
      /* états dégradés : non relié, injoignable, erreur */
      const nr = await pageWith({grokOff: true, nodNonRelie: true}, '#espaces'); await calme(nr); await jusqua(nr, () => !!document.querySelector('#view .esp-tile[data-go="nod"]'));
      const tnr = await nr.evaluate(() => document.querySelector('#view .esp-tile[data-go="nod"] .esp-v').textContent);
      await nr.evaluate(() => { location.hash = '#nod'; }); await calme(nr); await jusqua(nr, () => !!document.querySelector('#view .nd-indispo'));
      await nr.click('#nd-routines li[data-nd="digest-ia"]'); await jusqua(nr, () => !!document.querySelector('#nd-sheet [data-nd="lancer"]'));
      const vnr = await nr.evaluate(() => ({indispo: document.querySelector('#view .nd-indispo').textContent, cartes: document.querySelectorAll('#nd-routines li[data-nd]').length, pasPosee: [...document.querySelectorAll('#nd-routines .ra-pst')].filter((x) => /Pas posée/.test(x.textContent)).length, statut: [...document.querySelectorAll('#nd-sheet .ra-faits div')].find((d) => d.querySelector('dt').textContent === 'Statut')?.querySelector('dd')?.textContent || '', lancerOff: document.querySelector('#nd-sheet [data-nd="lancer"]').disabled, pause: !!document.querySelector('#nd-sheet [data-nd="pause"]')}));
      ok('0.145 Nod non relié : tuile « À relier », bandeau clair, routines connues gardées sans fausse pastille « Pas posée », statut inconnu, lancement inactif et pas de bouton pause',
        tnr === 'À relier' && /Nod non relié/.test(vnr.indispo) && vnr.cartes === 4 && vnr.pasPosee === 0 && /inconnu/.test(vnr.statut) && vnr.lancerOff && !vnr.pause, JSON.stringify([tnr, vnr]));
      await nr.context().close();
      const ni = await pageWith({grokOff: true, nodIndispo: true}, '#espaces'); await calme(ni); await jusqua(ni, () => !!document.querySelector('#view .esp-tile[data-go="nod"]'));
      const tni = await ni.evaluate(() => document.querySelector('#view .esp-tile[data-go="nod"] .esp-v').textContent);
      await ni.evaluate(() => { location.hash = '#nod'; }); await calme(ni); await jusqua(ni, () => !!document.querySelector('#view .nd-indispo'));
      ok('0.145 Nod injoignable : tuile « Indisponible », bandeau clair, accès espaces conservés',
        tni === 'Indisponible' && await ni.evaluate(() => /injoignable/i.test(document.querySelector('#view .nd-indispo').textContent) && document.querySelectorAll('.nd-liens button').length === 4));
      await ni.context().close();
      const ne = await pageWith({grokOff: true, nodErreur: true}, '#espaces'); await calme(ne); await jusqua(ne, () => !!document.querySelector('#view .esp-tile[data-go="nod"]'));
      const tne = await ne.evaluate(() => { const b = document.querySelector('#view .esp-tile[data-go="nod"]'); return {amb: b.classList.contains('amb'), s: b.querySelector('.esp-s').textContent}; });
      await ne.evaluate(() => { location.hash = '#nod'; }); await calme(ne); await jusqua(ne, () => !!document.querySelector('#nd-routines li[data-nd="prix-suivis"]')); await ne.click('#nd-routines li[data-nd="prix-suivis"]'); await jusqua(ne, () => !!document.querySelector('#nd-sheet [data-nd-sec="erreur"]'));
      ok('0.145 Nod en erreur : tuile ambre « en erreur : Prix suivis », feuille affiche « Dernière erreur » nettoyée',
        tne.amb && tne.s === 'en erreur : Prix suivis' && await ne.evaluate(() => /TimeoutError/.test(document.querySelector('#nd-sheet [data-nd-sec="erreur"]').textContent)), JSON.stringify(tne));
      await ne.context().close();
    });
    await seg(155, async () => {
      /* 0.155.0 (QCM du 3/12/2026 : ce qui manque dans Nod : « compte rendu complet, frise des passages, régler les routines, ses outils et
         limites » ; incohérences : « réussi mais rien reçu, heures qui ne collent ») */
      const q = await pageWith({grokOff: true}, '#nod'); await calme(q);
      await jusqua(q, () => document.querySelectorAll('#nd-routines li[data-nd]').length === 4 && !!document.querySelector('#nd-outils'));
      const ol = await q.evaluate(() => { const s = document.getElementById('nd-outils'), W = document.documentElement.clientWidth; if (!s) return {};
        return {outils: [...s.querySelectorAll('[data-outil]')].map((x) => x.dataset.outil), quoi: [...s.querySelectorAll('[data-outil] small')].map((x) => x.textContent),
          limites: [...s.querySelectorAll('.nd-lim li')].map((x) => x.textContent), titre: (s.querySelector('h2') || {}).textContent || '',
          dehors: [...s.querySelectorAll('*')].filter((e) => { const k = e.getBoundingClientRect(); return k.width && k.right > W + 1; }).length}; });
      ok('0.155 Nod › « Ses outils et ses limites » : chaque outil (nom et à quoi il sert) et ce qu’il n’a pas le droit de faire, sans débordement',
        ol.titre === 'Ses outils et ses limites' && !!ol.outils && ol.outils.includes('web_rechercher') && ol.outils.length >= 6 && ol.quoi.every((x) => x.length > 5) && ol.limites.length >= 6 && ol.limites.some((x) => /ach[eè]te/i.test(x)) && !ol.dehors, JSON.stringify(ol));
      /* la frise : 14 jours, chaque passage de chaque routine ; un appui ouvre la fiche de la routine */
      await q.click('#view .nd-seg [data-f="activite"]'); await calme(q); await jusqua(q, () => document.querySelectorAll('#nd-frise [data-nd-pas]').length > 0);
      const fr = await q.evaluate(() => { const s = document.getElementById('nd-frise'), W = document.documentElement.clientWidth; if (!s) return {pas: [], h: [], entetes: []};
        return {jours: s.querySelectorAll('.nd-fr-j').length, points: s.querySelectorAll('.nd-fr-j i').length, pas: [...s.querySelectorAll('[data-nd-pas]')].map((x) => x.dataset.ndPas),
          entetes: [...s.querySelectorAll('.nd-fr-jour')].map((x) => x.textContent), avantActes: !!(document.getElementById('nd-actes') && (s.compareDocumentPosition(document.getElementById('nd-actes')) & 4)),
          dehors: [...s.querySelectorAll('*')].filter((e) => { const k = e.getBoundingClientRect(); return k.width && k.right > W + 1; }).length,
          h: [...s.querySelectorAll('[data-nd-pas]')].map((x) => Math.round(x.getBoundingClientRect().height))}; });
      ok('0.155 Nod › Activité : la frise des 14 jours (une colonne par jour, un point par passage), puis les passages par jour, en tête de l’onglet ; cibles ≥ 44 px, sans débordement',
        fr.jours === 14 && fr.points === fr.pas.length && fr.pas.length >= 8 && new Set(fr.pas).size === 4 && fr.entetes.length >= 3 && /^Aujourd’hui|^Hier/.test(fr.entetes[0]) && fr.avantActes && !fr.dehors && fr.h.every((x) => x >= 44), JSON.stringify(fr));
      const premier = fr.pas[0];
      if (premier) { await q.click('#nd-frise [data-nd-pas]'); await jusqua(q, () => !!document.querySelector('#nd-sheet [data-nd="lancer"]')); }
      ok('0.155 Nod › Activité : un appui sur un passage de la frise ouvre la fiche de sa routine', !!premier && await q.evaluate((n) => !document.getElementById('sheet').hidden && document.getElementById('nd-sheet').dataset.ndNom === n, premier), premier);
      if (premier) { await q.click('#sheet .sheet-close'); await q.waitForTimeout(300); }
      /* l'horaire : réglé depuis la fiche */
      await q.evaluate(() => { location.hash = '#nod'; }); await calme(q);
      await q.click('#view .nd-seg [data-f="nod"]'); await calme(q);
      await q.click('#nd-routines li[data-nd="digest-ia"]'); await jusqua(q, () => !!document.querySelector('#nd-sheet [data-nd-sec="horaire"]'));
      const h0 = await q.evaluate(() => { const s = document.querySelector('#nd-sheet [data-nd-sec="horaire"]'); if (!s) return {choix: []};
        return {freq: s.querySelector('[data-nd="freq"]').value, heure: s.querySelector('[data-nd="heure"]').value, jourVu: !s.querySelector('[data-nd="jour"]').closest('label').hidden,
          choix: [...s.querySelectorAll('[data-nd="freq"] option')].map((o) => o.textContent), dit: (s.querySelector('[data-nd="hor-dit"]') || {}).textContent || ''}; });
      ok('0.155 fiche Nod › Horaire : prérempli avec l’horaire actuel (tous les 3 jours à 09:10), quatre choix fermés, le jour masqué hors « un jour par semaine »',
        h0.freq === '3jours' && h0.heure === '09:10' && !h0.jourVu && h0.choix.join('|') === 'Chaque jour|Un jour par semaine|Tous les 3 jours|Du lundi au vendredi' && /tous les 3 jours à 9 h 10/i.test(h0.dit), JSON.stringify(h0));
      let jv = false;
      if (h0.freq) { await q.selectOption('#nd-sheet [data-nd="freq"]', 'semaine');
        jv = await q.evaluate(() => !document.querySelector('#nd-sheet [data-nd="jour"]').closest('label').hidden);
        await q.selectOption('#nd-sheet [data-nd="jour"]', '6'); await q.fill('#nd-sheet [data-nd="heure"]', '10:30');
        await q.click('#nd-sheet [data-nd="regler"]'); await jusqua(q, () => /Horaire changé/.test((document.querySelector('#nd-sheet [data-nd="msg"]') || {}).textContent || ''), null, 5000);
        await q.waitForTimeout(300); }
      const h1 = await q.evaluate(() => { const fa = {}; if (!document.querySelector('#nd-sheet [data-nd="msg"]')) return {}; document.querySelectorAll('#nd-sheet .ra-faits div').forEach((d) => { fa[d.querySelector('dt').textContent] = d.querySelector('dd').textContent; });
        return {msg: document.querySelector('#nd-sheet [data-nd="msg"]').textContent, quand: fa['Quand'], ligne: (document.querySelector('#nd-routines li[data-nd="digest-ia"] .hr-m') || {}).textContent || ''}; });
      ok('0.155 fiche Nod › Horaire : « un jour par semaine » montre le jour ; enregistré, la fiche et la liste disent « le samedi à 10 h 30 »',
        jv && /Horaire changé : le samedi à 10 h 30/.test(h1.msg || '') && h1.quand === 'Le samedi à 10 h 30' && h1.ligne === 'Le samedi à 10 h 30', JSON.stringify(h1));
      /* le compte rendu de l'historique : en entier et lisible (lignes, puces), pas une seule ligne coupée */
      const hd = await q.evaluate(async () => { const b = document.querySelector('#nd-sheet .ra-hist .ra-pb'); if (!b) return null; b.click(); await new Promise((z) => setTimeout(z, 200));
        const d = document.querySelector('#nd-sheet .ra-hist .ra-pd'); return d ? {blocs: d.querySelectorAll('p,li,h4').length, txt: d.textContent} : null; });
      ok('0.155 fiche Nod › Historique : le compte rendu d’un passage s’ouvre en entier, rangé en lignes et en puces', !!hd && hd.blocs >= 3 && /Agent Exemple 2\.0/.test(hd.txt), JSON.stringify(hd));
      await q.context().close();
      /* « réussi mais rien reçu » : Nod dit réussi, JARVIS n'a rien reçu : la liste et la fiche le disent, la fiche montre le texte complet de Nod */
      const v = await pageWith({grokOff: true, nodVide: true}, '#nod'); await calme(v);
      await jusqua(v, () => !!document.querySelector('#nd-routines li[data-nd="prix-suivis"]'));
      const lv = await v.evaluate(() => { const li = document.querySelector('#nd-routines li[data-nd="prix-suivis"]');
        return {pst: (li.querySelector('.ra-pst') || {}).textContent || '', res: (li.querySelector('.hr-res') || {}).textContent || '', dit: (li.querySelector('.hr9-dit') || {}).textContent || '',
          stats: [...document.querySelectorAll('#nd-routines .hr9-st')].map((x) => x.textContent)}; });
      ok('0.155 « réussi mais rien reçu » : la ligne dit « sans compte rendu » (pastille, résultat, phrase) au lieu de « réussi », et le compte du haut aussi',
        lv.pst === 'Sans compte rendu' && lv.res === 'sans compte rendu' && /sans envoyer de compte rendu/.test(lv.dit) && lv.stats.includes('1 sans compte rendu') && !lv.stats.includes('4 réussies'), JSON.stringify(lv));
      await v.click('#nd-routines li[data-nd="prix-suivis"]'); await jusqua(v, () => !!document.querySelector('#nd-sheet [data-nd-sec="resultat"]'));
      const fv = await v.evaluate(async () => { const s = document.getElementById('nd-sheet'), plus = s.querySelector('[data-nd="tout-lire"]'); if (plus) plus.click(); await new Promise((z) => setTimeout(z, 200));
        const s2 = document.getElementById('nd-sheet');
        return {etat: s2.querySelector('[data-nd="etat"]').dataset.etat, etatTxt: s2.querySelector('[data-nd="etat"]').textContent, deNod: (s2.querySelector('[data-nd="de-nod"]') || {}).textContent || '',
          titre: (s2.querySelector('[data-nd-sec="resultat"] h3 span') || {}).textContent || '', fin: /FIN DU COMPTE RENDU/.test((s2.querySelector('[data-nd-sec="resultat"]') || {}).textContent || ''), tout: !!plus}; });
      ok('0.155 fiche « sans compte rendu » : l’état le dit, et le texte complet du dernier passage chez Nod s’affiche (dit comme tel), lisible jusqu’au bout avec « Tout lire »',
        fv.etat === 'sans compte rendu' && /sans compte rendu/i.test(fv.etatTxt) && /dernier passage chez Nod/.test(fv.deNod) && fv.titre === 'Compte rendu complet' && fv.fin && fv.tout, JSON.stringify(fv));
      await v.context().close();
    });
    await seg(150, async () => {
      /* 0.150.0 : alerte trafic PRIM (Tram T13 et RER A, sans IA) — tuile Espaces, vue #trafic, vérification manuelle,
         perturbation majeure + sonde XSS + info mineure + historique, télétravail, clé PRIM absente, mesures 390 px & zéro vert */
      const q = await pageWith({grokOff: true}, '#espaces');
      try {
        await calme(q);
        await jusqua(q, () => {
          const b = document.querySelector('#view .esp-tile[data-go="trafic"]');
          return !!b && b.querySelector('.esp-v') && b.querySelector('.esp-v').textContent === 'Fluide';
        }, null, 6000);
        const t = await q.evaluate(() => {
          const g = [...document.querySelectorAll('#view .esp-grid > .esp-tile')].map((x) => x.dataset.go);
          const b = document.querySelector('#view .esp-tile[data-go="trafic"]');
          return b ? {ordre: g, n: b.querySelector('.esp-n').textContent, v: b.querySelector('.esp-v').textContent, s: b.querySelector('.esp-s').textContent, sig: !!b.querySelector('.esp-sig')} : null;
        });
        ok('0.150 Espaces : tuile « Trafic » insérée juste avant Veille IA (travail=0, sorties=5, nod=equipe+1, veille-ia=dernier), état Fluide',
          !!t && t.ordre.indexOf('travail') === 0 && t.ordre.indexOf('sorties') === 5 && t.ordre.indexOf('nod') === t.ordre.indexOf('equipe') + 1
          && t.ordre.indexOf('trafic') === t.ordre.indexOf('veille-ia') - 1 && t.ordre.indexOf('veille-ia') === t.ordre.length - 1
          && t.n === 'Trafic' && t.v === 'Fluide' && /T13/.test(t.s) && /RER A/.test(t.s), JSON.stringify(t));

        await q.evaluate(() => document.querySelector('#view .esp-tile[data-go="trafic"]').click());
        await calme(q);
        await jusqua(q, () => document.querySelectorAll('#tr-lignes .tr-line').length === 2 && !!document.querySelector('[data-tr="verifier"]'), null, 6000);
        const avant = await q.evaluate(() => ({
          titre: document.getElementById('view-title').textContent,
          hash: location.hash,
          presence: (document.querySelector('[data-tr="presence"]') || {}).textContent || '',
          horaires: (document.querySelector('[data-tr="horaires"]') || {}).textContent || '',
          dernier: (document.querySelector('[data-tr="dernier"]') || {}).textContent || '',
          lignes: [...document.querySelectorAll('#tr-lignes .tr-line')].map((x) => ({code: x.dataset.trLigne, nom: (x.querySelector('.tr-nom') || {}).textContent || '', etat: (x.querySelector('[data-tr-etat]') || {}).textContent || ''}))
        }));
        ok('0.150 vue #trafic (défaut) : titre Trafic, présence sur site, horaires PRIM sans IA, cartes Tram T13 et RER A fluides',
          avant.titre === 'Trafic' && avant.hash === '#trafic' && /Sur site aujourd’hui/.test(avant.presence) && /sans IA, API PRIM/.test(avant.horaires)
          && /automatique/.test(avant.dernier) && avant.lignes.length === 2
          && avant.lignes[0].code === 'T13' && avant.lignes[0].nom === 'Tram T13' && avant.lignes[0].etat === 'Fluide'
          && avant.lignes[1].code === 'RERA' && avant.lignes[1].nom === 'RER A' && avant.lignes[1].etat === 'Fluide', JSON.stringify(avant));

        await q.click('[data-tr="verifier"]');
        await jusqua(q, (prev) => {
          const el = document.querySelector('[data-tr="dernier"]');
          return !!el && el.textContent !== prev && /manuel/.test(el.textContent);
        }, avant.dernier, 6000);
        const apres = await q.evaluate(() => (document.querySelector('[data-tr="dernier"]') || {}).textContent || '');
        ok('0.150 « Vérifier maintenant » : met à jour l’heure du dernier contrôle en mode manuel',
          apres !== avant.dernier && /manuel/.test(apres), JSON.stringify([avant.dernier, apres]));

        await q.evaluate(() => { location.hash = '#voir-trafic-alerte'; });
        await calme(q);
        await jusqua(q, () => location.hash === '#trafic' && document.querySelectorAll('#tr-lignes .tr-line').length === 2, null, 6000);
        ok('0.150 lien profond #voir-trafic-... : ouvre proprement #trafic', await q.evaluate(() => location.hash === '#trafic' && document.querySelectorAll('#tr-lignes .tr-line').length === 2));
        await q.setViewportSize({width: 390, height: 844});
        const tp = q.locator('#view #tp');
        /* 0.210.0 : les cartes sont compactes par défaut ; ces contrôles portent sur la carte dépliée (illustration, position, arrêts). */
        const deplier = async () => { for (let i = 0; i < 8; i++) {
          const fait = await q.evaluate(() => { const b = document.querySelector('#view #tp .tp-deplier[aria-expanded=false]'); if (b) b.click(); return !!b; });
          if (!fait) break; await q.waitForTimeout(150); } };
        await deplier();
        await tp.locator('.tp-route summary').first().click();
        await tp.locator('#tp-refresh').click();
        ok('Trafic : les arrêts du véhicule restent dépliés après actualisation et les données de démonstration sont explicites',
          await tp.locator('details[open] li').count() === 3 && /Données de démonstration/.test(await tp.innerText())
          && !/false|null|undefined/.test(await tp.innerText()));
        ok('Trafic : position estimée entre deux arrêts sur le passage concerné',
          await tp.locator('.tp-hero .tp-rail').count() === 2 && await tp.locator('.tp-others .tp-rail').count() === 2
          && await tp.locator('.tp-others [data-eta]').count() === 2 && /Camp des Loges/.test(await tp.locator('.tp-ends').first().innerText()));
        const carte = tp.locator('.tp-board').first();
        await carte.locator('.tp-hero .tp-detail').click();
        const zoom = tp.locator('.tp-zoom[open]');
        const part = await zoom.locator('.tp-navette').getAttribute('style');
        await jusqua(q, v => document.querySelector('.tp-navette')?.getAttribute('style') !== v, part, 4000);
        ok('Trafic : le détail animé situe le véhicule entre ses arrêts et signale l’absence de GPS',
          await zoom.locator('.tp-navette').getAttribute('style') !== part && /Aucun relevé GPS/.test(await zoom.innerText())
          && /Ta station/.test(await zoom.innerText()) && !/undefined|false|null/.test(await zoom.innerText()));
        const gestes = await q.context().newCDPSession(q);
        const glisser = async (x, y, dy) => {
          const toucher = (type, delta) => gestes.send('Input.dispatchTouchEvent',
            {type, touchPoints: type === 'touchEnd' ? [] : [{x, y: y + delta}]});
          await toucher('touchStart', 0);
          for (let i = 1; i <= 8; i++) { await toucher('touchMove', dy * i / 8); await q.waitForTimeout(20); }
          await toucher('touchEnd');
        };
        const cadre = await zoom.boundingBox();
        await glisser(170, cadre.y + 22, 32);
        await q.waitForTimeout(300);
        ok('Trafic : un petit geste ne ferme pas la fiche', await zoom.isVisible());
        await glisser(170, cadre.y + 22, 155);
        await zoom.waitFor({state: 'detached', timeout: 2500});
        await gestes.detach();
        ok('Trafic : un glissement vers le bas ferme la fiche et conserve les arrêts', await carte.locator('.tp-route[open]').count() === 1);
        const avantMaj = await q.evaluate(() => {
          const sc = document.querySelector('#scroller');
          sc.scrollTop = document.querySelector('.tp-route[open] li').getBoundingClientRect().top + sc.scrollTop - 140;
          document.querySelector('#tp-refresh').click();
          return sc.scrollTop;
        });
        await q.waitForTimeout(450);
        ok('Trafic : pas de saut en lisant les arrêts pendant une actualisation',
          avantMaj > 100 && Math.abs(avantMaj - await q.locator('#scroller').evaluate(sc => sc.scrollTop)) < 3);
        const heure = await carte.locator('.tp-count').textContent();
        await jusqua(q, v => document.querySelector('.tp-count')?.textContent !== v, heure, 3500);
        ok('Trafic : le décompte avance sans refermer les arrêts',
          heure !== await carte.locator('.tp-count').textContent() && await carte.locator('details[open]').count() === 1);
        const premierDepart = await carte.locator('.tp-hero').getAttribute('data-cle');
        const cible = await carte.locator('.tp-others .tp-next').first().getAttribute('data-heure');
        await carte.locator('.tp-others .tp-switch').first().click();
        await tp.locator('#tp-refresh').click();
        ok('Trafic : toucher un départ le met en avant et conserve la sélection après actualisation',
          await carte.locator('.tp-hero').getAttribute('data-heure') === cible && /Départ choisi/.test(await carte.innerText()));
        await carte.locator('.tp-partis summary').click();
        await carte.locator('.tp-partis .tp-switch').first().click();
        await tp.locator('#tp-refresh').click();
        const bord = carte.locator('.tp-hero[data-parti]');
        ok('Trafic : le véhicule déjà parti reste sélectionné et les deux compteurs visent son arrivée',
          await bord.count() === 1 && await bord.getAttribute('data-heure') === await bord.locator('[data-eta]').getAttribute('data-eta')
          && /En trajet/.test(await bord.innerText()) && /Camp des Loges/.test(await bord.locator('.tp-info').innerText()));
        const quitter = bord.getByRole('button', {name: 'Quitter le suivi'});
        await quitter.scrollIntoViewIfNeeded();
        await quitter.click();
        await jusqua(q, cle => document.querySelector('.tp-hero')?.dataset.cle === cle, premierDepart, 3500);
        const retour = carte.locator('.tp-hero');
        ok('Trafic : quitter le suivi revient au prochain départ',
          await bord.count() === 0 && await retour.getAttribute('data-cle') === premierDepart
          && await retour.isVisible() && /Prochain départ/.test(await retour.textContent())
          && await retour.locator('.tp-pin').getAttribute('aria-pressed') === 'false');
        await tp.locator('.tp-add').click();
        await tp.locator('.tp-edit').getByText('Bus', {exact: true}).click();
        await tp.locator('input').fill('482');
        await tp.locator('.tp-choice').click();
        await tp.getByLabel('Arrêt de départ').selectOption('0');
        await tp.locator('.tp-primary').click();
        await tp.locator('.tp-tabs').getByText('Bus 482').click();
        await tp.locator('.tp-row').first().waitFor();
        ok('Trafic : ajout et filtre du bus, décompte et destination à 390 px',
          await tp.locator('.tp-board').count() === 1 && /Place Beltrame/.test(await tp.innerText())
          && /3 min/.test(await tp.locator('.tp-count').getAttribute('aria-label')) && await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        const cleBus = await carte.locator('.tp-hero').getAttribute('data-cle');
        await deplier();
        await carte.locator('.tp-pin').click();
        await q.evaluate(fausseDate, 195000);
        await jusqua(q, () => !!document.querySelector('.tp-hero[data-parti]'), null, 4000);
        ok('Trafic : à l’heure du départ le suivi passe automatiquement au tronçon suivant',
          await bord.count() === 1 && await bord.getAttribute('data-cle') === cleBus
          && /Place Soupault/.test(await bord.locator('.tp-ends span').last().innerText())
          && /Estimation sur horaires|Position estimée/.test(await bord.innerText()));
        await q.reload();
        await tp.locator('.tp-board').nth(2).waitFor();
        await tp.locator('.tp-board').last().getByText('Modifier').click();
        await tp.getByLabel('Arrêt de départ').selectOption('1');
        await tp.locator('.tp-primary').click();
        const stationModifiee = tp.locator('.tp-station').last();
        await stationModifiee.scrollIntoViewIfNeeded();
        ok('Trafic : arrêt conservé après rechargement puis modifié',
          /Place Beltrame/.test(await stationModifiee.innerText())
          && await q.evaluate(() => JSON.parse(localStorage.getItem('jarvis.trafic.arrets.demo')).at(-1).nom === 'Place Beltrame'));
        await tp.locator('.tp-board').last().getByText('Modifier').click();
        await tp.locator('.tp-edit .tp-remove').click();
        ok('Trafic : retrait du bus sans modifier les alertes', await tp.locator('.tp-board').count() === 2 && await q.locator('#tr-lignes .tr-line').count() === 2);
        await tp.locator('.tp-add').click();
        await tp.locator('.tp-edit').getByText('Tram', {exact: true}).click();
        await tp.locator('.tp-choice').click();
        await tp.getByLabel('Arrêt de départ').selectOption({label: 'Mareil-Marly'});
        await tp.getByLabel('Arrêt de descente').selectOption({label: 'L’Étang – Les Sablons'});
        ok('Trafic : les deux arrêts suffisent pour aller à L’Étang – Les Sablons',
          !await tp.getByLabel('Direction', {exact: true}).isVisible() && !await tp.locator('.tp-sens').isVisible()
          && await tp.locator('.tp-primary').isEnabled());
        await tp.locator('.tp-primary').click();
        await deplier();
        ok('Trafic : la ligne seule permet aussi de définir les deux arrêts',
          /Mareil-Marly.*L’Étang/.test(await tp.locator('.tp-board').last().locator('.tp-reperes').textContent()));
        await tp.locator('.tp-board').last().getByText('Modifier').click();
        await tp.locator('.tp-edit .tp-remove').click();
        await tp.locator('.tp-itin-add').click();
        await tp.getByText('Maison → Travail', {exact: true}).click();
        await tp.locator('.tp-new-leg').click();
        await tp.locator('.tp-edit').getByText('Tram', {exact: true}).click();
        await tp.locator('.tp-choice').click();
        await tp.getByLabel('Arrêt de départ').selectOption({label: 'Mareil-Marly'});
        await tp.getByLabel('Arrêt de descente').selectOption({label: 'Camp des Loges'});
        ok('Trafic : les deux arrêts suffisent pour aller à Camp des Loges',
          !await tp.getByLabel('Direction', {exact: true}).isVisible() && !await tp.locator('.tp-sens').isVisible()
          && await tp.locator('.tp-primary').isEnabled());
        await tp.locator('.tp-primary').click();
        await tp.getByLabel('Réutiliser une ligne suivie').selectOption({index: 2});
        await tp.getByLabel('Monter l’étape 2').click();
        await tp.locator('.tp-primary').click();
        await q.reload();
        await tp.locator('.tp-leg').nth(1).waitFor();
        await deplier();
        ok('Trafic : itinéraire nommé, ordre des étapes et descente conservés après rechargement',
          await tp.getByLabel('Itinéraire', {exact: true}).inputValue() === 'Maison → Travail'
          && /RER A/.test(await carte.locator('.tp-station').innerText())
          && /Camp des Loges/.test(await tp.locator('.tp-leg').last().innerText()));
        const tram = tp.locator('.tp-board').nth(1);
        ok('Trafic : étape hors favoris, tram déjà en route vers Mareil et terminus au-delà de la descente',
          /Mareil-Marly/.test(await tram.locator('.tp-station').textContent())
          && /Noisy-le-Roi/.test(await tram.locator('.tp-hero .tp-ends').textContent())
          && /Saint-Germain-en-Laye/.test(await tram.locator('.tp-purpose').textContent())
          && /Dans 2 arrêts/.test(await tram.locator('.tp-reperes').textContent())
          && /Camp des Loges/.test(await tram.locator('.tp-reperes').textContent()));
        await tram.locator('.tp-hero .tp-detail').click();
        ok('Trafic : le détail s’arrête à la descente choisie', /Camp des Loges.*Ta descente/.test(await zoom.locator('li').last().textContent()));
        await zoom.getByText('Fermer').click();
        await tp.getByLabel('Modifier cet itinéraire').click();
        await tp.getByText('Supprimer cet itinéraire').click();
        await tp.getByText('Confirmer la suppression').click();
        ok('Trafic : une étape créée hors favoris ne modifie pas les lignes suivies', await tp.locator('.tp-board').count() === 2);
        for (const direction of ['Boissy-Saint-Léger', 'Marne-la-Vallée – Chessy']) {
          await tp.locator('.tp-add').click();
          await tp.locator('.tp-choice').getByText('RER A', {exact: true}).click();
          await tp.getByLabel('Arrêt de départ').selectOption('0');
          await tp.locator('.tp-sens').getByText('→ ' + direction, {exact: true}).click();
          ok('Trafic : direction visible et sélectionnée dès l’ajout vers ' + direction,
            await tp.getByLabel('Direction', {exact: true}).inputValue() === direction);
          await tp.locator('.tp-primary').click();
        }
        await q.reload();
        await tp.locator('.tp-filter').filter({hasText: 'Chessy'}).click();
        await tp.locator('.tp-row').first().waitFor();
        ok('Trafic : deux directions du RER A au même départ sont distinctes et persistantes',
          await tp.locator('.tp-filter').count() === 4 && await tp.locator('.tp-board').count() === 1
          && /Saint-Germain-en-Laye.*Chessy/.test(await tp.locator('.tp-board').textContent())
          && (await tp.locator('.tp-row b').allTextContents()).every(x => x.includes('Chessy'))
          && await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        await tp.locator('.tp-filter').filter({hasText: 'Boissy'}).click();
        await tp.locator('.tp-board').getByText('Modifier').click();
        await tp.getByLabel('Direction', {exact: true}).selectOption('Marne-la-Vallée – Chessy');
        ok('Trafic : un suivi identique est refusé', await tp.locator('.tp-primary').isDisabled());
      } finally { await q.context().close(); }

      const m = await pageWith({grokOff: true, trafic: 'majeure'}, '#espaces');
      try {
        await calme(m);
        await jusqua(m, () => !!document.querySelector('#view .esp-tile[data-go="trafic"] .esp-sig.lui'), null, 6000);
        const tm = await m.evaluate(() => {
          const b = document.querySelector('#view .esp-tile[data-go="trafic"]');
          const sig = b && b.querySelector('.esp-sig.lui');
          return b ? {amb: b.classList.contains('amb'), sig: sig ? sig.textContent : '', v: b.querySelector('.esp-v').textContent, s: b.querySelector('.esp-s').textContent} : null;
        });
        ok('0.150 scénario majeure (Espaces) : tuile ambre avec pastille .esp-sig.lui et compteur de perturbations majeures',
          !!tm && tm.amb && tm.sig === '2' && /2 alertes/.test(tm.v) && /2 perturbations majeures/.test(tm.s), JSON.stringify(tm));

        await m.evaluate(() => document.querySelector('#view .esp-tile[data-go="trafic"]').click());
        await calme(m);
        await jusqua(m, () => document.querySelectorAll('#tr-lignes [data-tr-inc="majeure"]').length === 2 && !!document.querySelector('#tr-historique'), null, 6000);
        await m.addStyleTag({content: '#view *,#view *::before,#view *::after{animation:none!important;transition:none!important}#view .ux-rv{opacity:1!important;transform:none!important}'});
        const vm = await m.evaluate(() => {
          const W = document.documentElement.clientWidth, v = document.getElementById('view');
          const vert = (x) => { const mm = /rgba?\((\d+), (\d+), (\d+)/.exec(x) || []; return +mm[2] > +mm[1] + 40 && +mm[2] > +mm[3] + 40; };
          let verts = 0; const w = document.createTreeWalker(v, NodeFilter.SHOW_TEXT);
          for (let n = w.nextNode(); n; n = w.nextNode()) if (n.parentElement && n.parentElement.offsetParent && n.nodeValue.trim().length > 1 && vert(getComputedStyle(n.parentElement).color)) verts++;
          const btns = [...v.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => b.offsetHeight);
          const majMsgs = [...v.querySelectorAll('[data-tr-inc="majeure"] .tr-imsg')].map((x) => x.textContent);
          const notifs = [...v.querySelectorAll('.tr-pill-notif')].map((x) => x.textContent);
          const mineurs = [...v.querySelectorAll('[data-tr-inc="mineure"] .tr-pill-info')].map((x) => x.textContent);
          const hist = v.querySelectorAll('#tr-historique .tr-hitem').length;
          const imgs = v.querySelectorAll('img').length;
          return {overflow: document.documentElement.scrollWidth > window.innerWidth, W, scrollW: document.documentElement.scrollWidth, innerW: window.innerWidth, btns, verts, majMsgs, notifs, mineurs, hist, imgs};
        });
        ok('0.150 scénario majeure (#trafic) : perturbations T13/RER A, « Alerte envoyée », sonde XSS rendue en texte pur (zéro <img>), info mineure non notifiée, historique visible',
          vm.majMsgs.length === 2 && vm.majMsgs.some((x) => x.includes('<img src=x onerror=alert(1)>')) && vm.imgs === 0
          && vm.notifs.length === 2 && vm.notifs.every((x) => x === 'Alerte envoyée')
          && vm.mineurs.length === 1 && vm.mineurs[0] === 'Info · non notifiée' && vm.hist === 2, JSON.stringify(vm));
        ok('0.150 charte & layout à 390 px : zéro débordement horizontal, boutons ≥ 42 px, zéro texte vert',
          !vm.overflow && vm.btns.length >= 1 && vm.btns.every((hh) => hh >= 42) && vm.verts === 0, JSON.stringify({overflow: vm.overflow, scrollW: vm.scrollW, innerW: vm.innerW, btns: vm.btns, verts: vm.verts}));
      } finally { await m.context().close(); }

      const tt = await pageWith({grokOff: true, trafic: 'teletravail'}, '#espaces');
      try {
        await calme(tt);
        await jusqua(tt, () => {
          const b = document.querySelector('#view .esp-tile[data-go="trafic"] .esp-v');
          return !!b && b.textContent === 'En veille';
        }, null, 6000);
        const ts = await tt.evaluate(() => document.querySelector('#view .esp-tile[data-go="trafic"] .esp-s').textContent);
        await tt.evaluate(() => { location.hash = '#trafic'; });
        await calme(tt);
        await jusqua(tt, () => !!document.querySelector('[data-tr="veille"]'), null, 6000);
        const vt = await tt.evaluate(() => ({
          presence: (document.querySelector('[data-tr="presence"]') || {}).textContent || '',
          veille: (document.querySelector('[data-tr="veille"]') || {}).textContent || '',
          btn: !!document.querySelector('[data-tr="verifier"]')
        }));
        ok('0.150 scénario télétravail : tuile « En veille · télétravail », message clair de veille et bouton manuel disponible',
          /télétravail/i.test(ts) && /Télétravail aujourd’hui/.test(vt.presence) && /en veille/i.test(vt.veille) && vt.btn, JSON.stringify([ts, vt]));
      } finally { await tt.context().close(); }

      const sc = await pageWith({grokOff: true, trafic: 'sansCle'}, '#espaces');
      try {
        await calme(sc);
        await jusqua(sc, () => {
          const b = document.querySelector('#view .esp-tile[data-go="trafic"] .esp-s');
          return !!b && /Clé PRIM/.test(b.textContent);
        }, null, 6000);
        const tsc = await sc.evaluate(() => {
          const b = document.querySelector('#view .esp-tile[data-go="trafic"]');
          return b ? {amb: b.classList.contains('amb'), v: b.querySelector('.esp-v').textContent, s: b.querySelector('.esp-s').textContent} : null;
        });
        await sc.evaluate(() => { location.hash = '#trafic'; });
        await calme(sc);
        await jusqua(sc, () => !!document.querySelector('[data-tr="sans-cle"]'), null, 6000);
        const vs = await sc.evaluate(() => ({
          cfg: (document.querySelector('[data-tr="sans-cle"]') || {}).textContent || '',
          err: !!document.querySelector('[data-tr="erreur"]'),
          btn: !!document.querySelector('[data-tr="verifier"]'),
          overflow: document.documentElement.scrollWidth > window.innerWidth
        }));
        ok('0.150 scénario sansCle : tuile calme (non ambre), carte expliquant JARVIS_PRIM_CLE_FICHIER (mode 600), aucune bannière erreur, pas de bouton Vérifier, zéro débordement',
          !!tsc && !tsc.amb && tsc.v === 'À configurer' && /JARVIS_PRIM_CLE_FICHIER/.test(vs.cfg) && /600/.test(vs.cfg) && !vs.err && !vs.btn && !vs.overflow, JSON.stringify([tsc, vs]));
      } finally { await sc.context().close(); }
    });
    await seg(158, async () => {
      /* 0.158.0 (sa décision du 3/12/2026) : OpenBot (son app iPhone) reprend la veille du matin, le réveil et le bilan de la semaine ; le
         serveur les rend dans `openbot` (GET /api/hermes/routines) ; JARVIS tient leur horaire (mêmes gestes que pour Hermes, segment 72) ;
         la feuille dit « Routine d'OpenBot » et qui la fait ; une ligne du Canal écrite depuis l'app est pour OpenBot ; le profil MCP
         « courrier » s'affiche « Assistant (OpenBot) » */
      { const q = await pageWith({grokOff: true}, '#equipe'); await calme(q); await jusqua(q, () => document.querySelectorAll('#hr-routines li[data-hr]').length > 0);
        const P = await q.evaluate(() => { const pn = document.getElementById('hr-routines'), D = window.__HERMES_ROUTINES || {}, hero = document.querySelector('#view .hm-hermes');
          return {ob: (D.openbot || []).map((r) => r.nom + ':' + r.reprisePar).join(), hm: (D.routines || []).length, titre: pn ? pn.querySelector('.panel-h h2').textContent : '', cartes: pn ? [...pn.querySelectorAll('li[data-hr]')].map((x) => x.dataset.hr).join() : '',
            hermes: !!document.getElementById('hr-hermes'), tout: document.querySelectorAll('#view .ra-tout').length, carte: hero ? hero.querySelector('.hmh-t b').textContent : '', boutons: hero ? [...hero.querySelectorAll('.row-actions button')].map((b) => b.textContent).join() : '',
            titreVue: (document.querySelector('.view-title') || {}).textContent}; });
        ok('0.158 : Équipe : le panneau « Routines d’OpenBot » montre ses trois routines (venues de `openbot`, `routines` vide) ; pas de panneau d’Hermes ; la carte dit OpenBot et porte « Tout mettre en pause » (qui les compte)',
          P.ob === 'veille-du-matin:openbot,bilan-hebdo:openbot,reveil:openbot' && P.hm === 0 && P.titre === 'Routines d’OpenBot' && P.cartes === 'veille-du-matin,bilan-hebdo,reveil' && !P.hermes && P.tout === 1 && P.carte === 'OpenBot' && P.boutons === 'Écrire à OpenBot,Travail : CRA et notes de frais' && P.titreVue === 'OpenBot et ses routines', JSON.stringify(P));
        /* la feuille d'une routine d'OpenBot : « Routine d'OpenBot », qui la fait, et les gestes (JARVIS tient son horaire) */
        await q.click('#hr-routines li[data-hr="veille-du-matin"]'); await jusqua(q, () => !!document.querySelector('#sheet #ra')); await q.waitForTimeout(400);
        const F = await q.evaluate(() => { const s = document.getElementById('sheet'), faits = {}; s.querySelectorAll('.ra-faits div').forEach((d) => { faits[d.querySelector('dt').textContent] = d.querySelector('dd').textContent; });
          return {ouverte: !s.hidden && !!s.querySelector('#ra'), kicker: (s.querySelector('.sheet-kicker') || {}).textContent, boutons: [...s.querySelectorAll('.ra-acts button[data-ra]')].map((x) => x.dataset.ra).join(), horaire: !!s.querySelector('.ra-hor'),
            qui: (s.querySelector('[data-ra="openbot"]') || {}).textContent || '', prochain: faits['Prochain'] || '', resultat: !!s.querySelector('[data-ra-sec="resultat"]'), historique: !!s.querySelector('[data-ra-sec="historique"]'), indispo: !!s.querySelector('.hr-indispo')}; });
        ok('0.158 : la feuille d’une routine d’OpenBot : « Routine d’OpenBot », « Lancée par JARVIS, faite par OpenBot ; le compte rendu arrive aussi dans l’app OpenBot. », les gestes (Lancer maintenant, Mettre en pause, Changer l’horaire), son dernier résultat et son historique',
          F.ouverte && F.kicker === 'Routine d’OpenBot' && F.qui === 'Lancée par JARVIS, faite par OpenBot ; le compte rendu arrive aussi dans l’app OpenBot.' && /^lancer,pause/.test(F.boutons) && F.horaire && /à 07:40$/.test(F.prochain) && F.resultat && F.historique && !F.indispo, JSON.stringify(F));
        /* « Écrire à OpenBot » (la carte d'Équipe) : une ligne du Canal Pour = OpenBot, sans sonnette */
        await q.evaluate(() => { const b = document.querySelector('#sheet .sheet-close'); if (b && !document.getElementById('sheet').hidden) b.click(); }); await q.waitForTimeout(400);
        const avant = await q.evaluate(() => { const b = [...document.querySelectorAll('#view .hm-hermes .row-actions button')].find((x) => /^Écrire à OpenBot$/.test(x.textContent)); if (b) b.click(); return {bouton: !!b, canal: window.__G.Canal.length, sends: (window.__calls || []).filter((c) => c.tool === 'send_message').length}; });
        await q.waitForTimeout(600);
        const fe = await q.evaluate(() => { const s = document.getElementById('sheet'), hd = s.querySelector('.sheet-head .chr'), a = [...s.querySelectorAll('.sheet-actions .btn')].find((x) => /^Écrire/.test(x.textContent)); if (a) a.click(); return {titre: (s.querySelector('.sheet-title') || {}).textContent, avatar: hd ? hd.className : ''}; });
        await q.waitForTimeout(500);
        await q.evaluate(() => { const t = document.querySelector('#sheet .sheet-pick textarea'); if (t) { t.value = 'Relance le syndic demain.'; t.closest('form').requestSubmit(); } });
        await jusqua(q, (n) => window.__G.Canal.length > n, avant.canal, 9000); await q.waitForTimeout(300);
        const ap = await q.evaluate(() => ({l: window.__G.Canal[window.__G.Canal.length - 1] || [], canal: window.__G.Canal.length, sends: (window.__calls || []).filter((c) => c.tool === 'send_message').length}));
        ok('0.158 : « Écrire à OpenBot » écrit une ligne du Canal pour OpenBot (Pour = OpenBot), son avatar dans la feuille, sans sonnette',
          avant.bouton && fe.titre === 'Écrire à OpenBot' && /chr-openbot/.test(fe.avatar) && ap.canal === avant.canal + 1 && ap.l[1] === 'Rabie' && ap.l[2] === 'OpenBot' && /Relance le syndic demain\./.test(ap.l[4]) && ap.sends === avant.sends, JSON.stringify([avant, fe, ap]));
        /* le profil MCP « courrier » (le jeton d'OpenBot) : « Assistant (OpenBot) » ; l'exécutant : « Hermes du portail » (un faux serveur : la maquette n'en a pas) */
        const M = await q.evaluate(async () => { if (typeof window.__MCP_CARTE !== 'function') return null;
          const st = {adresse: 'https://exemple.invalid/mcp', profils: ['lecture', 'executant', 'veilleur', 'courrier'], fixes: [{id: 'j1', nom: 'OpenBot', profil: 'courrier'}, {id: 'j2', nom: 'Portail', profil: 'executant'}], demandes: [], relies: [], journal: [], actes: []};
          const c = await window.__MCP_CARTE({mcp: {etat: async () => st}}), sel = c.querySelector('.mcp-form select');
          const r = {jetons: [...c.querySelectorAll('.mcp-jeton small')].map((x) => x.textContent), options: sel ? [...sel.options].map((o) => o.textContent) : [], ph: (c.querySelector('.mcp-form input') || {}).placeholder, sum: (c.querySelector('.mcp-fixe summary') || {}).textContent};
          if (sel) { sel.value = 'courrier'; sel.dispatchEvent(new Event('change')); } r.dit = (c.querySelector('.mcp-profil-dit') || {}).textContent; return r; });
        ok('0.158 : Réglages › Assistants reliés : le profil « courrier » se lit « Assistant (OpenBot) : mails, relances, recherches web, veille du matin, réveil, bilan … », l’exécutant « Exécutant (Hermes du portail) : CRA, notes de frais … » ; exemple « ex. OpenBot »',
          !!M && /^ · Assistant \(OpenBot\) : mails, relances, recherches web, veille du matin, réveil, bilan ; lit et répond au Canal ; lit Pilotage ; envoie un mail seulement après ton accord explicite/.test(M.jetons[0]) && /^ · Exécutant \(Hermes du portail\) : CRA, notes de frais, jamais d’envoi de mail/.test(M.jetons[1])
          && M.options.join() === 'Lecture et propositions,Exécutant (Hermes du portail),Veilleur,Assistant (OpenBot)' && M.ph === 'ex. OpenBot' && /\(OpenBot, Nod, Hermes du portail\)$/.test(M.sum) && /^Assistant \(OpenBot\) : /.test(M.dit), JSON.stringify(M));
        /* 0.161.0 : le profil « recherche » (les bots spécialisés d'OpenBot), proposé quand le serveur le connaît */
        const MR = await q.evaluate(async () => { if (typeof window.__MCP_CARTE !== 'function') return null;
          const st = {adresse: 'https://exemple.invalid/mcp', profils: ['lecture', 'executant', 'veilleur', 'courrier', 'recherche'], fixes: [{id: 'j3', nom: 'Voyage', profil: 'recherche'}], demandes: [], relies: [], journal: [], actes: []};
          const c = await window.__MCP_CARTE({mcp: {etat: async () => st}}), sel = c.querySelector('.mcp-form select');
          const r = {jetons: [...c.querySelectorAll('.mcp-jeton small')].map((x) => x.textContent), options: sel ? [...sel.options].map((o) => o.textContent) : []};
          if (sel) { sel.value = 'recherche'; sel.dispatchEvent(new Event('change')); } r.dit = (c.querySelector('.mcp-profil-dit') || {}).textContent; return r; });
        ok('0.161 : Réglages › Assistants reliés : le profil « recherche » se choisit (« Bot de recherche (OpenBot) ») et se lit : ce qu’il lit, ce qu’il propose, ni mail, ni mémoire, ni Canal ; un jeton par bot',
          !!MR && /^ · Bot de recherche \(OpenBot\) : voyage, sorties, achats, web ; .*ni mail, ni mémoire, ni Canal/.test(MR.jetons[0]) && MR.options.join() === 'Lecture et propositions,Exécutant (Hermes du portail),Veilleur,Assistant (OpenBot),Bot de recherche (OpenBot)'
          && /^Bot de recherche \(OpenBot\) : .*Un jeton par bot, à ce bot seulement/.test(MR.dit), JSON.stringify(MR));
        await q.context().close(); }
      /* l'accueil : « Tes veilles » prend la veille du matin et le réveil d'OpenBot (`openbot`), Hermes n'en ayant plus */
      { const q = await pageWith({grokOff: true, veilles: true}, '#accueil'); await q.waitForSelector('#hud-veille', {timeout: 9000}).catch(() => {}); await calme(q);
        const A = await q.evaluate(() => { const c = document.getElementById('hud-veille'), D = window.__HERMES_ROUTINES || {};
          return {hm: (D.routines || []).length, ob: (D.openbot || []).filter((r) => r.une).map((r) => r.nom).join(), titre: c ? c.querySelector('h2').textContent : '', aria: c ? c.getAttribute('aria-label') : '', lignes: c ? [...c.querySelectorAll('.hud-vr')].map((x) => x.dataset.vl).join() : ''}; });
        ok('0.158 accueil : « Tes veilles » montre la veille du matin et le réveil venus d’OpenBot (`openbot` ; `routines` vide)', A.hm === 0 && /veille-du-matin/.test(A.ob) && A.titre === 'Tes veilles' && A.aria === 'Tes veilles' && A.lignes === 'veille-du-matin,reveil', JSON.stringify(A));
        await q.evaluate(() => { const x = document.querySelector('#hud-veille .hud-vr[data-vl="reveil"]'); if (x) x.click(); }); await jusqua(q, () => !!document.querySelector('#sheet #ra'), null, 6000); await q.waitForTimeout(300);
        const k = await q.evaluate(() => ({k: (document.querySelector('#sheet .sheet-kicker') || {}).textContent || '', qui: !!document.querySelector('#sheet [data-ra="openbot"]'), gestes: document.querySelectorAll('#sheet [data-ra="gestes"] button[data-ra="lancer"]').length}));
        ok('0.158 accueil : une veille d’OpenBot touchée ouvre sa feuille (« Routine d’OpenBot », qui la fait, ses gestes)', k.k === 'Routine d’OpenBot' && k.qui && k.gestes === 1, JSON.stringify(k));
        await q.context().close(); }
      /* si Hermes avait encore des routines (forme d'avant) : un panneau « Routines d’Hermes » à part, leur feuille dit « Routine d’Hermes », sans la ligne d'OpenBot */
      { const q = await pageWith({grokOff: true, hermesRoutines: true}, '#equipe'); await calme(q); await jusqua(q, () => document.querySelectorAll('#hr-hermes li[data-hr]').length > 0);
        const H = await q.evaluate(() => ({ob: (document.querySelector('#hr-routines .empty') || {}).textContent || '', titre: (document.querySelector('#hr-hermes .panel-h h2') || {}).textContent, cartes: [...document.querySelectorAll('#hr-hermes li[data-hr]')].map((x) => x.dataset.hr).join(), dit: (document.querySelector('#hr-hermes .hr-hm-dit') || {}).textContent || ''}));
        await q.click('#hr-hermes li[data-hr="veille-du-matin"]'); await jusqua(q, () => !!document.querySelector('#sheet #ra')); await q.waitForTimeout(300);
        const K = await q.evaluate(() => ({k: (document.querySelector('#sheet .sheet-kicker') || {}).textContent || '', qui: !!document.querySelector('#sheet [data-ra="openbot"]')}));
        ok('0.158 : des routines encore chez Hermes : panneau « Routines d’Hermes » à part (passerelle, garde), « Aucune routine chez OpenBot » ; leur feuille dit « Routine d’Hermes », sans la ligne d’OpenBot',
          H.ob === 'Aucune routine chez OpenBot pour le moment.' && H.titre === 'Routines d’Hermes' && H.cartes === 'veille-du-matin,bilan-hebdo,reveil' && /^Celles qu’Hermes fait encore sur ton serveur : passerelle en marche, garde du forfait coupé/.test(H.dit) && K.k === 'Routine d’Hermes' && !K.qui, JSON.stringify([H, K]));
        await q.context().close(); }
    });
    /* ---------- 30/11/2026 : NON-RÉGRESSION PAR CLASSE DE DÉFAUT (sa demande : « gère les tests de non-régression pour ne plus tomber dans ces
       problèmes », sans allonger les bancs). Les défauts du jour avaient la même forme : un contrôle par écran, aucun qui balaie toutes les vues.
       Chaque segment ci-dessous ouvre UNE page, parcourt toutes les vues (attente sur l'état, `calme`) et applique une règle partout. Les
       plafonds sont des CLIQUETS : ce qui existe aujourd'hui est compté et nommé, le compte ne peut que baisser ; une vue nettoyée passe à zéro
       et y reste. Une vue nouvelle s'ajoute à VUES (et au segment 86). ---------- */
    const VUES = ['accueil', 'demandes', 'suivi', 'espaces', 'travail', 'argent', 'papiers', 'equipe', 'nod' /* 0.145.0 */, 'hermes' /* 0.191.0 */, 'agents' /* 0.165.0 */, 'achats', 'jeux' /* 0.136.0 */, 'trafic' /* 0.150.0 */, 'veille-ia' /* 0.140.0 */, 'pages' /* 0.152.0 */, 'sujets' /* 0.185.0 */, 'voyages', 'sorties', 'automatisations', 'reglages'];
    await seg(166, async () => {
      /* 0.166.0 (sa demande du 6/12/2026) : les ordres de l'Assistant d'OpenBot, faits tout de suite : la page OpenBot les montre
         (« Ordres de l'Assistant ») avec « Annuler » pour ceux qui s'annulent, et les rappels à venir ; la notification (#voir-ordres) y mène */
      { const q = await page('#equipe'); await calme(q); const e0 = errs.length;
        await jusqua(q, () => !!document.getElementById('ordres-ob'));
        const A = await q.evaluate(() => { const pn = document.getElementById('ordres-ob'), W = innerWidth; if (!pn) return null;
          const li = [...pn.querySelectorAll('[data-ordre]')].map((x) => ({id: x.dataset.ordre, txt: x.innerText.replace(/\s+/g, ' '), b: [...x.querySelectorAll('button')].map((y) => y.textContent.trim())}));
          return {li, rap: [...pn.querySelectorAll('[data-rappel]')].map((x) => x.innerText.replace(/\s+/g, ' ')), deb: [pn, ...pn.querySelectorAll('*')].filter((x) => x.getBoundingClientRect().right > W + 1).length}; });
        ok('0.166 : page OpenBot : « Ordres de l’Assistant » : chaque ordre dit ce qui est fait et quand ; « Annuler » seulement pour ceux qui s’annulent ; un ordre annulé le dit ; les rappels à venir ; aucun dépassement',
          !!A && A.li.length === 3 && /pause/.test(A.li[0].txt) && A.li[0].b.includes('Annuler') && /lancée/.test(A.li[1].txt) && !A.li[1].b.includes('Annuler') && /annulé/i.test(A.li[2].txt) && !A.li[2].b.length
            && A.rap.length === 1 && /crèche/.test(A.rap[0]) && A.deb === 0 && errs.length === e0, JSON.stringify(A));
        await q.evaluate(() => { document.querySelector('#ordres-ob [data-ordre] button').click(); });
        await jusqua(q, () => /annulé/i.test((document.querySelector('#ordres-ob [data-ordre]') || {}).innerText || ''));
        const B = await q.evaluate(() => { const x = document.querySelector('#ordres-ob [data-ordre]'); return {txt: x.innerText.replace(/\s+/g, ' '), b: [...x.querySelectorAll('button')].length}; });
        ok('0.166 : « Annuler » : l’ordre passe à « annulé », le bouton disparaît', /annulé/i.test(B.txt) && B.b === 0, JSON.stringify(B));
        await q.evaluate(() => { location.hash = '#demandes'; }); await calme(q); await q.evaluate(() => { location.hash = '#voir-ordres'; }); await q.waitForTimeout(900);
        const H = await q.evaluate(() => { const pn = document.getElementById('ordres-ob'), r = pn ? pn.getBoundingClientRect() : null; return {hash: location.hash, haut: r ? Math.round(r.top) : null, h: innerHeight}; });
        ok('0.166 : la notification d’un ordre (#voir-ordres) ouvre la page OpenBot sur ses ordres', H.hash === '#equipe' && H.haut !== null && H.haut >= 0 && H.haut < H.h * 0.7, JSON.stringify(H));
        await q.context().close(); }
    });
    await seg(168, async () => {
      /* 0.168.0 : les cartes PSN (50 à 150 €), toujours cherchées : panneau sous « Suivis », la plus avantageuse d'abord, sa part de la valeur,
         marquée sous 80 % ; « Ouvrir » en nouvel onglet ; le rappel France ; absent sous « Achetés » */
      { const q = await page('#jeux'); await calme(q); const e0 = errs.length;
        await jusqua(q, () => !!document.getElementById('jx-cartes'));
        const C = await q.evaluate(() => { const pn = document.getElementById('jx-cartes'), W = innerWidth; if (!pn) return null;
          return {titre: pn.querySelector('h2,h3,.panel-h,header') ? pn.querySelector('h2,h3,.panel-h,header').innerText.replace(/\s+/g, ' ') : '', l: [...pn.querySelectorAll('[data-carte]')].map((x) => ({v: x.dataset.carte, sous: x.classList.contains('sous'), t: x.innerText.replace(/\s+/g, ' '), a: [...x.querySelectorAll('a')].map((a) => [a.target, a.rel])})),
            txt: pn.innerText, apres: pn.previousElementSibling && pn.previousElementSibling.classList.contains('jx-seg'), deb: [pn, ...pn.querySelectorAll('*')].filter((x) => x.getBoundingClientRect().right > W + 1).length}; });
        ok('0.168 Jeux : « Cartes PSN · 50 à 150 € » sous le filtre Suivis : la carte de 100 € à 78,90 € (79 %, marquée sous 80 %) d’abord, puis 50 € (90 %, vu sur Ledenicheur) ; « Ouvrir » en nouvel onglet ; le rappel « compte français » ; aucun dépassement',
          !!C && C.apres && /Cartes PSN · 50 à 150/.test(C.txt) && C.l.length === 2 && C.l[0].v === '100' && C.l[0].sous && /78,90/.test(C.l[0].t) && /79 %/.test(C.l[0].t) && C.l[1].v === '50' && !C.l[1].sous && /90 %/.test(C.l[1].t) && /vu sur Ledenicheur/.test(C.l[1].t)
            && C.l.every((x) => x.a.length === 1 && x.a[0][0] === '_blank' && /noopener/.test(x.a[0][1])) && /compte français/.test(C.txt) && C.deb === 0 && errs.length === e0, JSON.stringify(C));
        await q.evaluate(() => { document.querySelector('#view .jx-seg [data-f="achetes"]').click(); }); await q.waitForTimeout(300);
        const A = await q.evaluate(() => !!document.getElementById('jx-cartes'));
        ok('0.168 Jeux : sous « Achetés », pas de panneau des cartes', A === false);
        await q.context().close(); }
    });
    await seg(167, async () => {
      /* 0.167.0 : un prix vu sur un comparateur le dit (« prix vu sur Ledenicheur, à vérifier chez Micromania ») ; une clé PS5 s'appelle « code PSN » */
      { const q = await page('#jeux'); await calme(q); const e0 = errs.length;
        await jusqua(q, () => !!document.querySelector('#view .jx-card[data-jeu="jx1"] h3'));
        await q.evaluate(() => document.querySelector('#view .jx-card[data-jeu="jx1"] h3').click()); await q.waitForTimeout(700);
        const F = await q.evaluate(() => { const s = document.getElementById('sheet'); if (!s || s.hidden) return null;
          return [...s.querySelectorAll('.jx-offres li')].map((li) => li.innerText.replace(/\s+/g, ' ')); });
        const mic = (F || []).find((x) => /Micromania/.test(x)) || '', en = (F || []).find((x) => /Eneba/.test(x)) || '';
        ok('0.167 fiche d’un jeu PS5 : l’offre lue sur un comparateur le dit (« prix vu sur Ledenicheur, à vérifier chez Micromania ») ; la clé PS5 d’Eneba s’appelle « code PSN »',
          /prix vu sur Ledenicheur, à vérifier chez Micromania/.test(mic) && /code PSN/.test(en) && !/\bclé\b/.test(en) && errs.length === e0, JSON.stringify(F));
        await q.context().close(); }
    });
    await seg(171, async () => {
      /* 0.171.0 (sa demande du 6/12/2026 : réglages MCP pénibles, le va-et-vient) : « Relier un agent d'OpenBot » : choisir l'agent, préparer ;
         un écran donne, dans l'ordre, les réglages, le connecteur (nom, adresse, en-tête, jeton montré une fois) et la consigne à copier ;
         chaque jeton : son profil se change sur place, « Ce qu'il peut faire » en mots simples. Faux serveur (la maquette n'a pas de MCP). */
      { const q = await page('#reglages'); await calme(q); const e0 = errs.length;
        const R = await q.evaluate(async () => { if (typeof window.__MCP_CARTE !== 'function') return null;
          const pause = () => new Promise((z) => setTimeout(z, 200));
          const st = {adresse: 'https://exemple.invalid/mcp', profils: ['lecture', 'executant', 'veilleur', 'courrier', 'recherche'], fixes: [{id: 'j1', nom: 'OpenBot', profil: 'courrier', vu: Date.now() - 3600e3}, {id: 'j3', nom: 'Voyage perso', profil: 'recherche'}],
            droits: {courrier: ['Ce qui compte maintenant', 'Écrire un brouillon'], recherche: ['Ses préférences pour une recherche'], lecture: ['Ce qui compte maintenant'], executant: [], veilleur: []}, demandes: [], relies: [], journal: [], actes: []};
          const AG = [{id: 'assistant', nom: 'Assistant', profil: 'courrier', jeton: 'OpenBot', reglages: 'Réglages de l’Assistant', consigne: 'Tu es l’assistant.'},
            {id: 'voyage', nom: 'Voyage', profil: 'recherche', jeton: 'OpenBot Voyage', reglages: 'Infos › Règles › Autorisations › Espace de travail uniquement', consigne: 'Tu es le bot Voyage.'},
            {id: 'atelier', nom: 'Atelier', profil: '', jeton: '', reglages: 'Aucun connecteur (ni JARVIS, ni autre).', consigne: 'Tu es l’Atelier.'}];
          const appels = [], JS = {mcp: {etat: async () => st, agents: async () => AG,
            relier: async (agent, remplace) => { appels.push('relier:' + agent + ':' + (remplace || '')); const a = AG.find((x) => x.id === agent); return a.profil ? {ok: true, agent: a, nomJeton: remplace ? 'Voyage perso' : a.jeton, jeton: 'jvf_exemple123', ...st} : {ok: true, agent: a, ...st}; },
            profil: async (id, pr) => { appels.push('profil:' + id + ':' + pr); st.fixes.find((f) => f.id === id).profil = pr; return {ok: true, ...st}; }}};
          const c = await window.__MCP_CARTE(JS); document.querySelector('#view').append(c);
          const rel = c.querySelector('.mcp-relier'); if (!rel) return {rel: false}; rel.open = true;
          const r = {sum: rel.querySelector('summary').textContent, opts: [...rel.querySelectorAll('.mcp-rel-agent option')].map((o) => o.textContent)};
          const sa = rel.querySelector('.mcp-rel-agent'); sa.value = 'voyage'; sa.dispatchEvent(new Event('change'));
          const sj = rel.querySelector('.mcp-rel-jeton'); r.jopts = [...sj.options].map((o) => o.textContent); r.jdef = sj.value; sj.value = 'j3'; sj.dispatchEvent(new Event('change'));
          rel.querySelector('.mcp-rel-go').click(); await pause();
          r.etapes = [...rel.querySelectorAll('.mcp-rel-res .mcp-rel-etape')].map((x) => x.innerText.replace(/\s+/g, ' '));
          r.valeur = (rel.querySelector('.mcp-rel-res .mcp-rel-valeur') || {}).textContent; r.consigne = (rel.querySelector('.mcp-rel-res textarea') || {}).value;
          r.copies = rel.querySelectorAll('.mcp-rel-res button').length;
          sa.value = 'atelier'; sa.dispatchEvent(new Event('change')); r.jcache = rel.querySelector('.mcp-rel-jeton-l').hidden; r.vide = !rel.querySelector('.mcp-rel-res .mcp-rel-etape');
          rel.querySelector('.mcp-rel-go').click(); await pause();
          r.etapes2 = [...rel.querySelectorAll('.mcp-rel-res .mcp-rel-etape')].map((x) => x.innerText.replace(/\s+/g, ' '));
          const ps = c.querySelector('.mcp-jeton-plus[data-jeton="j3"] .mcp-prof'); r.prof = !!ps; if (ps) { r.pval = ps.value; ps.value = 'lecture'; ps.dispatchEvent(new Event('change')); await pause(); }
          const dj = c.querySelector('.mcp-jeton-plus[data-jeton="j1"] .mcp-droits'); if (dj) dj.open = true; r.droits = ((dj || {}).textContent || '');
          const W = innerWidth; r.deb = [...c.querySelectorAll('*')].filter((x) => x.getBoundingClientRect().right > W + 1).length;
          r.appels = appels; c.remove(); return r; });
        ok('0.171 Réglages › Assistants reliés : « Relier un agent d’OpenBot » liste les agents du kit ; pour Voyage, le jeton se crée « OpenBot Voyage » ou remplace un jeton du même profil',
          !!R && /Relier un agent d’OpenBot/.test(R.sum) && R.opts.join() === 'Assistant,Voyage,Atelier' && R.jopts.join('|') === 'Nouveau jeton « OpenBot Voyage »|Remplacer « Voyage perso »' && R.jdef === '', JSON.stringify(R));
        ok('0.171 « Préparer » : trois étapes dans l’ordre (créer l’agent et ses réglages ; le connecteur JARVIS : adresse, en-tête Authorization, « Bearer » et le jeton montré une fois ; la consigne à copier), chacune avec son bouton « Copier »',
          !!R && R.appels.includes('relier:voyage:j3') && R.etapes.length === 3 && /crée l’agent « Voyage »/.test(R.etapes[0]) && /Espace de travail uniquement/.test(R.etapes[0]) && /JARVIS/.test(R.etapes[1]) && /exemple\.invalid\/mcp/.test(R.etapes[1])
          && /Authorization/.test(R.etapes[1]) && R.valeur === 'Bearer jvf_exemple123' && /montrée? une seule fois/.test(R.etapes[1]) && R.consigne === 'Tu es le bot Voyage.' && R.copies >= 4, JSON.stringify(R && [R.etapes, R.valeur, R.copies]));
        ok('0.171 un agent sans connecteur (Atelier) : pas de jeton à choisir, deux étapes, « Aucun connecteur » dit ; changer d’agent efface l’écran d’avant (le jeton n’y reste pas)',
          !!R && R.jcache === true && R.vide === true && R.etapes2.length === 2 && /Aucun connecteur/.test(R.etapes2[0]) && !R.etapes2.join(' ').includes('jvf_'), JSON.stringify(R && R.etapes2));
        ok('0.171 chaque jeton : son profil se change sur place (le même jeton) ; « Ce qu’il peut faire » liste ses outils en mots simples ; rien ne dépasse',
          !!R && R.prof && R.pval === 'recherche' && R.appels.includes('profil:j3:lecture') && /Ce qu’il peut faire/.test(R.droits) && /Écrire un brouillon/.test(R.droits) && R.deb === 0, JSON.stringify(R && [R.pval, R.appels, R.droits, R.deb]));
        ok('0.171 aucune erreur de page', errs.length === e0, errs.slice(e0).join(' | '));
        await q.context().close(); }
      /* Équipe : la carte d'OpenBot dit où en sont les consignes (écrites par JARVIS, rien à coller) */
      { const q = await page('#agents'); await calme(q); await jusqua(q, () => !!document.querySelector('#view [data-agent="openbot"] .ag-cons'), null, 6000);
        const C = await q.evaluate(() => { const x = document.querySelector('#view [data-agent="openbot"] .ag-cons'), W = innerWidth; return x ? {t: x.textContent, deb: x.getBoundingClientRect().right > W + 1} : null; });
        ok('0.171 Équipe : la carte d’OpenBot dit « Consignes : 7 agents à jour, écrites par JARVIS (rien à coller) » et la dernière réécriture (Voyage, Sorties)',
          !!C && /^Consignes : 7 agents à jour, écrites par JARVIS \(rien à coller\) · dernière réécriture le .+ : Voyage, Sorties\.$/.test(C.t) && !C.deb, JSON.stringify(C));
        await q.context().close(); }
    });
    await seg(170, async () => {
      /* 0.170.0 : les prix PC de GG.deals (sa clé) : « Sites de clés » et « Boutiques PC », dits relevés par GG.deals, la page du jeu à ouvrir */
      { const q = await page('#jeux'); await calme(q); const e0 = errs.length;
        await jusqua(q, () => !!document.querySelector('#view .jx-card[data-jeu="jx2"] h3'));
        await q.evaluate(() => document.querySelector('#view .jx-card[data-jeu="jx2"] h3').click()); await q.waitForTimeout(700);
        const F = await q.evaluate(() => { const s = document.getElementById('sheet'); if (!s || s.hidden) return null;
          return [...s.querySelectorAll('.jx-offres li')].map((li) => ({t: li.innerText.replace(/\s+/g, ' '), a: (li.querySelector('a') || {}).href || ''})); });
        const gg = (F || []).find((x) => /Sites de clés/.test(x.t));
        ok('0.170 fiche d’un jeu PC : « Sites de clés », « meilleur prix relevé par GG.deals », sans « à vérifier chez Sites de clés » ; le lien ouvre la page du jeu sur gg.deals',
          !!gg && /meilleur prix relevé par GG\.deals/.test(gg.t) && !/à vérifier chez Sites/.test(gg.t) && /^https:\/\/gg\.deals\//.test(gg.a) && errs.length === e0, JSON.stringify(F));
        await q.context().close(); }
    });
    await seg(172, async () => {
      /* 0.172.0 : un papier envoyé dans le chat d'OpenBot, déposé par son lien à usage unique, attend son oui comme les autres ; la carte dit d'où il vient */
      { const q = await pageWith({depotOpenbot: true}, '#papiers'); await calme(q); const e0 = errs.length;
        await q.evaluate(() => document.querySelector('#view .dm-seg [data-f="depot"]').click()); await q.waitForTimeout(900);
        const c = await q.evaluate(() => { const x = [...document.querySelectorAll('.dep-item')].find((y) => /Scan reçu dans le chat/.test(y.textContent)); return x ? {meta: x.querySelector('.dep-recu-t small').textContent, oui: x.querySelector('.dep-oui').textContent} : null; });
        ok('0.172 Papiers › Déposer : le papier déposé par OpenBot dit « envoyé à OpenBot » et attend « Oui, ranger ici »', !!c && /envoyé à OpenBot/.test(c.meta) && c.oui === 'Oui, ranger ici' && errs.length === e0, JSON.stringify(c));
        await q.context().close(); }
    });
    await seg(169, async () => {
      /* 0.169.0 (sa demande du 6/12/2026 : l'OCR, et relire les papiers déjà dans « À trier ») : Papiers › Déposer, « Relire « À trier » » :
         les PDF et photos de ce dossier sont lus et proposés ; son oui les DÉPLACE dans Drive ; « Retirer » les laisse là, sans retour. */
      { const q = await page('#papiers'); await calme(q); const e0 = errs.length;
        await q.evaluate(() => document.querySelector('#view .dm-seg [data-f="depot"]').click()); await q.waitForTimeout(900);
        const b0 = await q.evaluate(() => { const b = document.querySelector('.dep-jarvis .dep-relire'); return b ? {t: b.textContent, aide: (document.querySelector('.dep-relire-aide') || {}).textContent || ''} : null; });
        ok('0.169 Papiers › Déposer : un bouton « Relire « À trier » », expliqué (ses papiers déjà dans Drive, déplacés après son oui)', !!b0 && /Relire « À trier »/.test(b0.t) && /déjà dans ton Drive/.test(b0.aide) && /déplac/.test(b0.aide), JSON.stringify(b0));
        await q.evaluate(() => document.querySelectorAll('#toasts .toast').forEach((t) => t.remove()));
        await q.evaluate(() => document.querySelector('.dep-jarvis .dep-relire').click()); await q.waitForTimeout(1200);
        const r1 = await q.evaluate(() => { const c = [...document.querySelectorAll('.dep-item')].find((x) => /IMG_3001/.test(x.textContent));
          return {toasts: [...document.querySelectorAll('#toasts .toast')].map((x) => x.textContent).join(' || '), carte: c ? {meta: c.querySelector('.dep-recu-t small').textContent, oui: c.querySelector('.dep-oui').textContent, dossier: c.querySelector('.dep-dossier').selectedOptions[0].textContent} : null}; });
        ok('0.169 relire : le papier de « À trier » arrive dans la liste, dit « dans « À trier » de ton Drive », avec « Oui, déplacer ici » et le dossier proposé ; un message dit combien',
          !!r1.carte && /dans « À trier » de ton Drive/.test(r1.carte.meta) && r1.carte.oui === 'Oui, déplacer ici' && r1.carte.dossier === 'Voiture' && /1 papier de « À trier »/.test(r1.toasts), JSON.stringify(r1));
        await q.evaluate(() => document.querySelectorAll('#toasts .toast').forEach((t) => t.remove()));
        await q.evaluate(() => document.querySelector('.dep-jarvis .dep-relire').click()); await q.waitForTimeout(1200);
        const r2 = await q.evaluate(() => [...document.querySelectorAll('#toasts .toast')].map((x) => x.textContent).join(' || '));
        ok('0.169 relire de nouveau : « Rien de neuf dans « À trier » »', /Rien de neuf dans « À trier »/.test(r2), r2);
        await q.evaluate(() => document.querySelectorAll('#toasts .toast').forEach((t) => t.remove()));
        await q.evaluate(() => [...document.querySelectorAll('.dep-item')].find((x) => /IMG_3001/.test(x.textContent)).querySelector('.dep-oui').click()); await q.waitForTimeout(1500);
        const r3 = await q.evaluate(() => ({reste: [...document.querySelectorAll('.dep-item')].some((x) => /IMG_3001/.test(x.textContent)), toasts: [...document.querySelectorAll('#toasts .toast')].map((x) => x.textContent).join(' || ')}));
        ok('0.169 son oui : « Déplacé dans ton Drive », il sort de la liste', !r3.reste && /Déplacé dans ton Drive/.test(r3.toasts) && /Voiture/.test(r3.toasts), JSON.stringify(r3));
        ok('0.169 aucune erreur de page', errs.length === e0, errs.slice(e0).join(' | '));
        await q.context().close(); }
    });
    await seg(165, async () => {
      /* 0.165.0 (sa demande du 6/12/2026, captures) : 1) la page « Équipe » revient, à part, avec tous ses agents (OpenBot, Nod, Hermes) : rôle,
         version installée et dernière sortie, nouveautés, « Ouvrir son espace » et « Demander la mise à jour » (Claude Code la fait) ; les
         versions ne sont plus dans la page OpenBot ; la notification #voir-versions ouvre Équipe ; le texte des cartes ne touche pas leur bord.
         2) une routine de Nod mise en pause faute de quoi faire le dit (« Rien à surveiller »). 3) Trafic : « Alertes d’aujourd’hui ». */
      { const q = await page('#espaces'); await calme(q); const e0 = errs.length;
        const T = await q.evaluate(() => { const t = document.querySelector('#view .esp-tile[data-go="agents"]'); return t ? {n: (t.querySelector('.esp-n') || {}).textContent || '', avant: !!(t.nextElementSibling && t.nextElementSibling.matches('[data-go="equipe"]'))} : null; });
        ok('0.165 : Espaces : une tuile « Équipe » (juste avant OpenBot)', !!T && T.n === 'Équipe' && T.avant, JSON.stringify(T));
        await q.evaluate(() => { location.hash = '#agents'; }); await calme(q); await jusqua(q, () => !!document.querySelector('#view [data-agent="openbot"]'));
        const A = await q.evaluate(() => { const W = innerWidth, c = (id) => document.querySelector('#view [data-agent="' + id + '"]');
          const lit = (id) => { const x = c(id); if (!x) return null; const r = x.getBoundingClientRect(), b = x.querySelector('b'), rb = b ? b.getBoundingClientRect() : r;
            return {etat: (x.querySelector('.mchip') || {}).textContent || '', txt: x.innerText.replace(/\s+/g, ' '), boutons: [...x.querySelectorAll('button')].map((y) => y.textContent.trim()), marge: Math.round(rb.left - r.left)}; };
          const deb = [...document.querySelectorAll('#view *')].filter((x) => x.getBoundingClientRect().right > W + 1).length;
          return {titre: (document.querySelector('#hdr-title, .hdr-title, header h1') || {}).textContent || document.title, ob: lit('openbot'), nod: lit('nod'), he: lit('hermes'), deb}; });
        ok('0.165 : Équipe : une carte par agent (OpenBot, Nod, Hermes), son rôle, sa version ; OpenBot « Nouvelle version » avec « Demander la mise à jour » et « Ouvrir son espace » ; Nod « À jour » sans demande ; texte à 12 px au moins du bord ; aucun dépassement',
          !!A.ob && !!A.nod && !!A.he && A.ob.etat === 'Nouvelle version' && /mails/.test(A.ob.txt) && /0\.85\.0/.test(A.ob.txt) && /0\.86\.0/.test(A.ob.txt) && A.ob.boutons.includes('Demander la mise à jour') && A.ob.boutons.includes('Ouvrir son espace')
            && A.nod.etat === 'À jour' && !A.nod.boutons.includes('Demander la mise à jour') && /routines du web/.test(A.nod.txt) && /portail/.test(A.he.txt) && A.ob.marge >= 12 && A.nod.marge >= 12 && A.deb === 0 && errs.length === e0, JSON.stringify(A));
        await q.evaluate(() => { [...document.querySelectorAll('#view [data-agent="openbot"] button')].find((y) => y.textContent.trim() === 'Demander la mise à jour').click(); });
        await jusqua(q, () => /Demandée/.test((document.querySelector('#view [data-agent="openbot"]') || {}).innerText || ''));
        const D = await q.evaluate(() => { const x = document.querySelector('#view [data-agent="openbot"]'); return {txt: x.innerText.replace(/\s+/g, ' '), boutons: [...x.querySelectorAll('button')].map((y) => y.textContent.trim())}; });
        ok('0.165 : « Demander la mise à jour » : la carte dit « Demandée » et ce qui suit (Claude Code relit puis installe), « Annuler la demande » remplace le bouton',
          /Demandée/.test(D.txt) && /Claude Code/.test(D.txt) && D.boutons.includes('Annuler la demande') && !D.boutons.includes('Demander la mise à jour'), JSON.stringify(D));
        /* 0.177.0 (7/12/2026 ; défaut constaté : une demande restée sans suite ni explication) : la carte dit où en est la demande */
        { const Dv = await q.evaluate(() => { const p = document.querySelector('#view [data-agent="openbot"] .ag-suite'); return p ? {etat: p.dataset.suite, txt: p.textContent} : null; });
          const qs = await pageWith({grokOff: true, versionsSuite: true}, '#agents'); await calme(qs); await jusqua(qs, () => !!document.querySelector('#view [data-agent="hermes"] .ag-suite'));
          const Su = await qs.evaluate(() => { const W = document.documentElement.clientWidth, lire = (id) => { const p = document.querySelector('#view [data-agent="' + id + '"] .ag-suite'); if (!p) return null; const k = p.getBoundingClientRect();
            return {etat: p.dataset.suite, txt: p.textContent, dehors: k.right > W + 1 || k.left < -1, coupe: p.scrollWidth > p.clientWidth + 1}; }; return {ob: lire('openbot'), nod: lire('nod'), he: lire('hermes')}; });
          ok('0.177 Équipe : une demande dit où elle en est : « Pas encore prise » juste après la demande (et quand il sera prévenu) ; « Prête : attend ton oui au serveur » ; « Pas installée » avec la raison ; rien ne dépasse ni n’est coupé',
            !!Dv && Dv.etat === '' && /Pas encore prise/.test(Dv.txt) && /18 heures/.test(Dv.txt) && !!Su.ob && Su.ob.etat === 'prete' && /Prête : attend ton oui au serveur/.test(Su.ob.txt) && /76 sur 76/.test(Su.ob.txt) && !!Su.he && Su.he.etat === 'refusee' && /Pas installée/.test(Su.he.txt) && /CRA de vendredi/.test(Su.he.txt)
              && !!Su.nod && Su.nod.etat === '' && [Su.ob, Su.nod, Su.he].every((x) => !x.dehors && !x.coupe), JSON.stringify([Dv, Su]));
          await qs.context().close(); }
        await q.evaluate(() => { location.hash = '#equipe'; }); await calme(q); await q.waitForTimeout(400);
        const E = await q.evaluate(() => ({ver: !!document.getElementById('ver-agents'), lien: !!document.querySelector('#view [data-go-agents]')}));
        await q.evaluate(() => { location.hash = '#demandes'; }); await calme(q); await q.evaluate(() => { location.hash = '#voir-versions'; }); await q.waitForTimeout(900);
        const H = await q.evaluate(() => location.hash);
        ok('0.165 : la page OpenBot n’a plus les versions (un lien « Équipe › » à la place) ; #voir-versions ouvre Équipe', !E.ver && E.lien && H === '#agents', JSON.stringify([E, H]));
        await q.context().close(); }
      { const v = await pageWith({nodAVide: true}, '#nod'); await calme(v); await jusqua(v, () => !!document.querySelector('#view [data-nd="prix-suivis"]'));
        const N = await v.evaluate(() => { const li = document.querySelector('#view [data-nd="prix-suivis"]'); return li ? {pst: (li.querySelector('[data-nd-pst]') || {}).textContent || '', att: (li.querySelector('[data-nd-attente]') || {}).textContent || '', p: (li.querySelector('.hr-p') || {}).textContent || ''} : null; });
        ok('0.165 : Nod : Prix suivis sans rien à surveiller : « Rien à surveiller », la raison, et le prochain passage « dès qu’il y aura de quoi surveiller »',
          !!N && N.pst === 'Rien à surveiller' && /rien à surveiller/i.test(N.att) && /dès qu’il y aura/.test(N.p), JSON.stringify(N));
        await v.context().close(); }
      { const t = await pageWith({trafic: 'majeure'}, '#trafic'); await calme(t); await jusqua(t, () => !!document.querySelector('#tr-historique h2')); const tt = await t.evaluate(() => (document.querySelector('#tr-historique h2') || {}).textContent || '');
        ok('0.165 : Trafic : les alertes envoyées sont celles d’aujourd’hui', tt === 'Alertes d’aujourd’hui', tt); await t.context().close(); }
    });
    await seg(164, async () => {
      /* 0.164.0 : Équipe › OpenBot, en bas : « Versions des agents » (OpenBot, Nod, Hermes) : la version installée, la dernière sortie et ses
         nouveautés, l'état (nouvelle version, à jour, non vérifié et pourquoi) ; « Voir les notes » ouvre la page GitHub ; la notification
         (#voir-versions) ouvre Équipe sur ce panneau ; aucun dépassement */
      { const q = await page('#agents'); await calme(q); const e0 = errs.length;
        await jusqua(q, () => !!document.getElementById('ver-agents'));
        const A = await q.evaluate(() => { const pn = document.getElementById('ver-agents'), W = innerWidth, c = (id) => pn && pn.querySelector('[data-ver="' + id + '"]');
          const lit = (id) => { const x = c(id); return x ? {etat: x.querySelector('.mchip').textContent, v: x.querySelector('.ver-v').textContent, notes: [...x.querySelectorAll('.ver-notes li')].map((l) => l.textContent), txt: x.innerText.replace(/\s+/g, ' '), voir: [...x.querySelectorAll('button')].map((b) => b.textContent).join()} : null; };
          const deb = pn ? [pn, ...pn.querySelectorAll('*')].filter((x) => x.getBoundingClientRect().right > W + 1 || x.scrollWidth > x.clientWidth + 1).length : -1;
          return {pn: !!pn, titre: pn ? pn.querySelector('h2').textContent : '', quand: pn ? pn.querySelector('.ver-quand').textContent : '', ob: lit('openbot'), nod: lit('nod'), he: lit('hermes'), deb,
            seg: (document.querySelector('#view .ux-seg [aria-pressed="true"]') || {dataset: {}}).dataset.f}; });
        ok('0.164 (Équipe depuis la 0.165) : « Versions des agents » ; OpenBot « Nouvelle version » (installée 0.85.0, sortie 0.86.0) et ses trois nouveautés, « Voir les notes » ; Nod « À jour » ; Hermes « Non vérifié » et pourquoi ; aucun dépassement',
          A.pn && A.titre === 'Versions des agents' && /^vérifié il y a 2 h$/.test(A.quand) && A.ob.etat === 'Nouvelle version' && /^Installée : 0\.85\.0 · dernière sortie : 0\.86\.0 \(6 déc\.\)$/.test(A.ob.v)
          && A.ob.notes.length === 3 && A.ob.notes[0] === 'Dictée plus rapide sur iPhone' && /Voir les notes/.test(A.ob.voir) && A.nod.etat === 'À jour' && !/Voir les notes|Demander/.test(A.nod.voir)
          && A.he.etat === 'Non vérifié' && /403 \(limite d’appels\)/.test(A.he.txt) && A.deb === 0 && errs.length === e0, JSON.stringify(A));
        await q.evaluate(() => { window.__ouv = []; window.open = (u) => { window.__ouv.push(String(u)); return null; }; document.querySelector('[data-ver="openbot"] [data-ag="notes"]').click(); });
        const ouv = await q.evaluate(() => window.__ouv.slice());
        await q.evaluate(() => { location.hash = '#demandes'; }); await calme(q); await q.evaluate(() => { location.hash = '#voir-versions'; }); await q.waitForTimeout(900);
        const B = await q.evaluate(() => { const pn = document.getElementById('ver-agents'), r = pn ? pn.getBoundingClientRect() : null; return {pn: !!pn, haut: r ? Math.round(r.top) : null, h: innerHeight, hash: location.hash}; });
        ok('0.164 : « Voir les notes » ouvre la page GitHub de la version ; l’adresse de la notification (#voir-versions) ouvre Équipe sur le panneau des versions',
          ouv.length === 1 && ouv[0] === 'https://github.com/nightly-labs/openbot/releases/tag/v0.86.0' && B.pn && B.haut !== null && B.haut >= 0 && B.haut < B.h * 0.6 && B.hash === '#agents', JSON.stringify([ouv, B]));
        await q.context().close(); }
    });
    await seg(163, async () => {
      /* 0.163.0 : le bot Achats d'OpenBot propose un produit à suivre (ligne de Prix au Statut « Proposée ») ; Achats le montre à part,
         « Proposés par tes bots », sans le compter dans ses achats ; « Suivre » écrit « Suivi » (Nod le relève alors) et le range dans ses achats,
         avec sa famille s'il en a une ; « Écarter » écrit « Plus suivi » ; aucun dépassement dans la vue */
      { const q = await pageWith({prixProposes: true}, '#achats'); await calme(q); const e0 = errs.length;
        const lire = () => q.evaluate(() => { const pn = [...document.querySelectorAll('#view .panel')].find((x) => /^Proposés par tes bots/.test((x.querySelector('h2') || {}).textContent || ''));
          const cards = pn ? [...pn.querySelectorAll('.ach-prop')] : [], tous = [...document.querySelectorAll('#view .panel')].filter((x) => x !== pn).map((x) => x.innerText).join(' ');
          const W = innerWidth, deb = [...document.querySelectorAll('#view .ach-prop, #view .ach-prop *')].filter((x) => x.getBoundingClientRect().right > W + 1 || x.scrollWidth > x.clientWidth + 1).length;
          const G = window.__G.Prix, st = (n) => (G.find((r) => r[0] === n) || [])[10];
          return {pn: !!pn, n: cards.length, noms: cards.map((c) => c.querySelector('b').textContent).join('|'), t0: cards[0] ? cards[0].innerText.replace(/\s+/g, ' ') : '', btn: cards[0] ? [...cards[0].querySelectorAll('button')].map((b) => b.textContent).join() : '',
            k2DansTous: /Bouilloire Delta K2/.test(tous), deb, k2: st('Bouilloire Delta K2'), v9: st('Aspirateur Beta V9 Proposé')}; });
        const A = await lire();
        ok('0.163 : Achats : « Proposés par tes bots » montre les 2 produits proposés (prix public, seuils, vu à, vendeurs, qui propose), « Suivre » et « Écarter » ; ils ne sont pas dans ses achats ; aucun dépassement',
          A.pn && A.n === 2 && A.noms === 'Bouilloire Delta K2|Aspirateur Beta V9 Proposé' && /Prix public 89\s€ · Achat à 69\s€ · Bon prix à 79\s€ · Vu à 85\s€ · Darty, Fnac/.test(A.t0) && /Proposé par Achats · Remplace la vieille bouilloire/.test(A.t0)
          && A.btn === 'Suivre,Écarter' && !A.k2DansTous && A.deb === 0 && A.k2 === 'Proposée', JSON.stringify(A));
        await q.click('.ach-prop[data-pp="10"] [data-pp-go="suivre"]'); await jusqua(q, () => (window.__G.Prix.find((r) => r[0] === 'Bouilloire Delta K2') || [])[10] === 'Suivi');
        await q.keyboard.press('Escape'); await q.waitForTimeout(500); await q.evaluate(() => { location.hash = '#achats'; }); await calme(q);
        const B = await lire();
        await q.click('.ach-prop[data-pp="11"] [data-pp-go="ecarter"]'); await jusqua(q, () => (window.__G.Prix.find((r) => r[0] === 'Aspirateur Beta V9 Proposé') || [])[10] === 'Plus suivi');
        await q.keyboard.press('Escape'); await q.waitForTimeout(500); await q.evaluate(() => { location.hash = '#achats'; }); await calme(q);
        const C = await lire(), sends = await q.evaluate(() => (window.__calls || []).filter((c) => c.tool === 'send_message' || (c.tool === 'append_values' && /Canal/.test(c.input.range || ''))).map((c) => c.tool + ' ' + JSON.stringify(c.input).slice(0, 200)));
        const upd = await q.evaluate(() => (window.__calls || []).filter((c) => c.tool === 'update_values' && /Prix/.test(c.input.range || '')).map((c) => c.input.range + '=' + JSON.stringify(c.input.values)).join());
        ok('0.163 : « Suivre » écrit « Suivi » dans Prix et range le produit dans ses achats ; « Écarter » écrit « Plus suivi » (l’autre ligne intacte) ; le panneau disparaît ; aucune ligne du Canal ni sonnette',
          B.k2 === 'Suivi' && B.n === 1 && B.k2DansTous && B.v9 === 'Proposée' && C.v9 === 'Plus suivi' && C.k2 === 'Suivi' && !C.pn && C.k2DansTous && sends.length === 0 && upd === `'Prix'!K10=[["Suivi"]],'Prix'!K11=[["Plus suivi"]]` && errs.length === e0, JSON.stringify([B, C, sends, upd, errs.slice(e0)]));
        await q.context().close(); }
    });
    await seg(90, async () => {
      /* classe « un bot de Grok encore nommé après son arrêt » (sa capture : « il me propose d'en parler avec Kairos ») : textes, champs, libellés */
      const PLAFOND = {};   /* 2/12/2026 (sa capture d'Espaces : « Kairos surveille les prix », « rangés par Iris ») : zéro partout, plus aucun nom de bot à l'écran */
      const q = await pageWith({grokOff: true, sujets: true, reponses: true, notesTT: true}, '#accueil'), vu = {};
      for (const v of VUES) { await q.evaluate((v) => { location.hash = '#' + v; }, v); await calme(q);
        vu[v] = await q.evaluate(() => { const BOTS = /\b(Kairos|Iris|Argus|Chronos|Ath[ée]na|Ulysse|Plutus|Hydra|Medusa|Grok)\b/, vue = document.getElementById('view'), l = [];
          const w = document.createTreeWalker(vue, NodeFilter.SHOW_TEXT); for (let n = w.nextNode(); n; n = w.nextNode()) { const e = n.parentElement; if (e && e.offsetParent && BOTS.test(n.nodeValue)) l.push(n.nodeValue.trim().slice(0, 60)); }
          vue.querySelectorAll('[placeholder],[aria-label]').forEach((x) => { const t = (x.getAttribute('placeholder') || '') + ' ' + (x.getAttribute('aria-label') || ''); if (x.offsetParent && BOTS.test(t)) l.push('@' + t.trim().slice(0, 60)); });
          return l; }); }
      const trop = VUES.filter((v) => vu[v].length > (PLAFOND[v] || 0)).map((v) => v + ' : ' + vu[v].length + ' (plafond ' + (PLAFOND[v] || 0) + ') ' + JSON.stringify([...new Set(vu[v])].slice(0, 80)));
      ok('non-régression, Grok Bot arrêté : aucune vue ne nomme plus de bots qu’au 30/11/2026 (cliquet ; Achats, Argent, Papiers, Routines, Réglages : zéro)', !trop.length, trop.join(' | '));
      const baisse = VUES.filter((v) => vu[v].length < (PLAFOND[v] || 0)).map((v) => v + ' ' + vu[v].length + '/' + PLAFOND[v]);
      if (baisse.length) console.log('  (cliquet des bots à resserrer dans le segment 90 : ' + baisse.join(', ') + ')');
      await q.context().close();
    });
    await seg(91, async () => {
      /* classe « un texte hors charte » (ses remarques du 28/11 et du 30/11 : le vert casse l'immersion) : aucun texte vert en dehors de ceux
         connus (plus aucun depuis le 1/12/2026 : CONNUS reste vide, à ne remplir que pour un cas assumé) ; une pastille d'un seul signe n'est pas un texte */
      const CONNUS = {};
      const q = await pageWith({grokOff: true, sujets: true, reponses: true, notesTT: true}, '#accueil'), neufs = [];
      for (const v of VUES) { await q.evaluate((v) => { location.hash = '#' + v; }, v); await calme(q);
        const g = await q.evaluate(() => { const vert = (x) => { const m = /rgba?\((\d+), (\d+), (\d+)/.exec(x) || []; return +m[2] > +m[1] + 40 && +m[2] > +m[3] + 40; }, vue = document.getElementById('view'), l = [];
          const w = document.createTreeWalker(vue, NodeFilter.SHOW_TEXT); for (let n = w.nextNode(); n; n = w.nextNode()) { const e = n.parentElement, t = n.nodeValue.trim(); if (e && e.offsetParent && t.length > 1 && vert(getComputedStyle(e).color)) l.push([String(e.className && e.className.baseVal !== undefined ? e.className.baseVal : e.className).split(' ')[0] || e.tagName, t.slice(0, 40)]); }
          return l; });
        for (const [c, t] of g) if (!(CONNUS[v] || []).includes(c)) neufs.push(v + ' .' + c + ' « ' + t + ' »'); }
      ok('non-régression, charte : aucun texte vert dans aucune vue', !neufs.length, [...new Set(neufs)].slice(0, 6).join(' | '));
      await q.context().close();
    });
    await seg(192, async () => {
      /* 0.192.0 (ses demandes du 8/12/2026) : pastille Sujets chiffrée, Trafic du jour uniquement, nouvel espace « Hermes » après Nod, Jeux « prévu à 18 h 20 » */
      {
        const q = await pageWith({registre: true, grokOff: true}, '#espaces');
        await calme(q);
        await jusqua(q, () => !!document.querySelector('#view .esp-tile[data-go="hermes"] .esp-v') && !!document.querySelector('#view .esp-tile[data-go="sujets"] .esp-sig.lui'));
        const R = await q.evaluate(() => {
          const g = document.querySelector('#view .esp-grid');
          const ordre = [...g.querySelectorAll(':scope > .esp-tile')].map((x) => x.dataset.go);
          const sj = g.querySelector('[data-go="sujets"] .esp-sig.lui');
          const hm = g.querySelector('[data-go="hermes"]');
          return {
            ordre,
            sjTxt: sj ? sj.textContent : '',
            hm: hm ? {n: hm.querySelector('.esp-n').textContent, v: hm.querySelector('.esp-v').textContent, s: hm.querySelector('.esp-s').textContent, sig: !!hm.querySelector('.esp-sig')} : null
          };
        });
        ok('0.192 Espaces : pastille Sujets chiffrée (« 5 ») et tuile « Hermes » posée juste après Nod (avec Sujets en 0, Sorties en 6, Veille IA dernière)',
          R.sjTxt === '5' && R.ordre[0] === 'sujets' && R.ordre.indexOf('hermes') === R.ordre.indexOf('nod') + 1 && R.ordre.indexOf('sorties') === 6 && R.ordre.indexOf('veille-ia') === R.ordre.length - 1
          && R.hm && R.hm.n === 'Hermes' && R.hm.v === '5 routines' && !R.hm.sig, JSON.stringify(R));

        await q.evaluate(() => document.querySelector('#view .esp-tile[data-go="hermes"]').click());
        await calme(q);
        await jusqua(q, () => document.querySelectorAll('#hm-routines [data-hm-r]').length === 5);
        await q.addStyleTag({content: '#view *,#view *::before,#view *::after{animation:none!important;transition:none!important}#view .ux-rv{opacity:1!important;transform:none!important}'});
        const V = await q.evaluate(() => {
          const W = document.documentElement.clientWidth, v = document.getElementById('view');
          const vert = (x) => { const m = /rgba?\((\d+), (\d+), (\d+)/.exec(x) || []; return +m[2] > +m[1] + 40 && +m[2] > +m[3] + 40; };
          let verts = 0; const w = document.createTreeWalker(v, NodeFilter.SHOW_TEXT);
          for (let n = w.nextNode(); n; n = w.nextNode()) if (n.parentElement && n.parentElement.offsetParent && n.nodeValue.trim().length > 1 && vert(getComputedStyle(n.parentElement).color)) verts++;
          const btns = [...v.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => Math.round(b.getBoundingClientRect().height));
          const dehors = [...v.querySelectorAll('*')].filter((e) => { const k = e.getBoundingClientRect(); return k.width && k.height && k.right > W + 1; }).length;
          return {titre: document.getElementById('view-title').textContent, hash: location.hash, nR: document.querySelectorAll('#hm-routines [data-hm-r]').length,
            coffre: (document.querySelector('[data-hm="coffre"]') || {}).textContent || '', principal: (document.querySelector('[data-hm="principal"]') || {}).textContent || '',
            verts, minBtn: Math.min(...btns), dehors};
        });
        ok('0.192 Hermes : vue #hermes ouverte, 5 routines affichées, coffre et Hermes principal visibles, zéro texte vert, boutons >= 42 px, zéro dépassement à 390 px',
          V.titre === 'Hermes' && V.hash === '#hermes' && V.nR === 5 && /Ouvert/.test(V.coffre) && /Arrêté/.test(V.principal) && V.verts === 0 && V.minBtn >= 42 && V.dehors === 0, JSON.stringify(V));

        await q.evaluate(() => document.querySelector('.hm-seg button[data-f="outils"]').click());
        await jusqua(q, () => document.querySelectorAll('#hm-outils [data-hm-outil]').length === 6);
        const O = await q.evaluate(() => ({outils: document.querySelectorAll('#hm-outils [data-hm-outil]').length, lim: document.querySelectorAll('#hm-outils .nd-lim li').length}));
        ok('0.192 Hermes : onglet « Outils & limites » montre les 6 outils et les 4 limites du portail', O.outils === 6 && O.lim === 4, JSON.stringify(O));

        await q.evaluate(() => document.querySelector('.hm-seg button[data-f="routines"]').click());
        await jusqua(q, () => !!document.querySelector('[data-hm-r="cra-semaine"]'));
        await q.evaluate(() => document.querySelector('[data-hm-r="cra-semaine"]').click());
        await jusqua(q, () => !!document.querySelector('[data-hm-sheet="cra-semaine"]'));
        const shBtn = await q.evaluate(() => !!document.querySelector('[data-hm="ouvrir-travail"]'));
        await q.evaluate(() => document.querySelector('[data-hm="ouvrir-travail"]').click());
        await calme(q);
        ok('0.192 Hermes : toucher une routine ouvre sa feuille avec le lien « Ouvrir dans Travail › » qui navigue vers #travail',
          shBtn && await q.evaluate(() => location.hash === '#travail'), String(shBtn));
        await q.context().close();
      }
      {
        const hmB = await pageWith({grokOff: true, hermesPortail: 'bloque'}, '#espaces');
        await calme(hmB);
        await jusqua(hmB, () => !!document.querySelector('#view .esp-tile[data-go="hermes"] .esp-sig.lui'));
        const TB = await hmB.evaluate(() => {
          const g = document.querySelector('#view .esp-grid');
          const ordre = g ? [...g.querySelectorAll(':scope > .esp-tile')].map((x) => x.dataset.go) : [];
          const hm = document.querySelector('#view .esp-tile[data-go="hermes"]');
          return {ordre, v: hm.querySelector('.esp-v').textContent, sig: (hm.querySelector('.esp-sig.lui') || {}).textContent || '', imgs: document.querySelectorAll('#view img[onerror], #view img[src="x"]').length};
        });
        await hmB.evaluate(() => document.querySelector('#view .esp-tile[data-go="hermes"]').click());
        await calme(hmB);
        await jusqua(hmB, () => !!document.querySelector('[data-hm-r="cra-semaine"]'));
        const xssV = await hmB.evaluate(() => ({imgs: document.querySelectorAll('#view img').length, txt: document.querySelector('[data-hm-r="cra-semaine"]').textContent}));
        await hmB.evaluate(() => document.querySelector('[data-hm-r="cra-semaine"]').click());
        await jusqua(hmB, () => !!document.querySelector('[data-hm="relancer"]'));
        const b1 = await hmB.evaluate(() => { const x = document.querySelector('[data-hm="relancer"]'); return x ? x.textContent : ''; });
        await hmB.evaluate(() => document.querySelector('[data-hm="relancer"]').click());
        const b2 = await hmB.evaluate(() => { const x = document.querySelector('[data-hm="relancer"]'); return x ? x.textContent : ''; });
        await hmB.evaluate(() => document.querySelector('[data-hm="relancer"]').click());
        await jusqua(hmB, () => !document.querySelector('[data-hm="relancer"]') && /Relance demandée/.test((document.querySelector('[data-hm-sheet="cra-semaine"]') || {}).textContent || ''));
        ok('0.192 Hermes bloqué : ordre par défaut (Sorties en 5, Hermes après Nod, Veille IA dernière), pastille ambre « 1 », aucune injection HTML sur le résumé, relance CRA à double appui sur la feuille',
          TB.ordre.indexOf('sorties') === 5 && TB.ordre.indexOf('hermes') === TB.ordre.indexOf('nod') + 1 && TB.ordre.indexOf('veille-ia') === TB.ordre.length - 1
          && TB.v === 'Action requise' && TB.sig === '1' && TB.imgs === 0 && xssV.imgs === 0 && /<img/.test(xssV.txt) && b1 === 'Relancer Hermes' && /Confirmer/.test(b2), JSON.stringify([TB, b1, b2]));
        await hmB.context().close();
      }
      {
        const trP = await pageWith({grokOff: true, trafic: 'anciens'}, '#trafic');
        await calme(trP);
        await jusqua(trP, () => document.querySelectorAll('#tr-lignes .tr-line').length === 2);
        const TR = await trP.evaluate(() => {
          const rera = document.querySelector('[data-tr-ligne="RERA"]');
          return {
            nInc: rera ? rera.querySelectorAll('.tr-inc').length : -1,
            txt: rera ? rera.textContent : '',
            histN: document.querySelectorAll('#tr-historique .tr-hitem').length,
            histTxt: (document.querySelector('#tr-historique') || {}).textContent || ''
          };
        });
        ok('0.192 Trafic (jour actuel seulement) : RER A affiche uniquement l’incident d’aujourd’hui et masque la panne d’ascenseur d’octobre et les alertes d’il y a 4 jours',
          TR.nInc === 1 && /Perturbation du jour sur RER A/.test(TR.txt) && !/Ascenseur hors service/.test(TR.txt) && !/il y a 4 jours/.test(TR.txt)
          && TR.histN === 1 && /Perturbation du jour/.test(TR.histTxt) && !/Alerte d’il y a 4 jours/.test(TR.histTxt), JSON.stringify(TR));
        await trP.context().close();
      }
      {
        const jxP = await pageWith({grokOff: true, jeux: 'prevu'}, '#jeux');
        await calme(jxP);
        await jusqua(jxP, () => !!document.querySelector('#view .jx-card'));
        const txtJ = await jxP.evaluate(() => (document.querySelector('#view .jx-card') || {}).textContent || '');
        ok('0.192 Jeux : un état « prevu » affiche « prévu à 18 h 20 » au lieu de « recherche… »',
          /prévu à 18[ \u00a0]h[ \u00a0]20/.test(txtJ), txtJ.slice(0, 300));
        await jxP.context().close();
      }
    });
    await seg(207, async () => {
      /* 0.207.0 (relecture du Trafic de Codex) : l'état des alertes en haut, avant les passages ; les incidents de sa gare et de toute
         la ligne d'abord, ceux d'autres gares repliés ; les animations seulement pour l'illustration visible, jamais les traînées. */
      const d0 = new Date(), horloge = +new Date(d0.getFullYear(), d0.getMonth(), d0.getDate(), 8, 15);
      const q = await pageWith({trafic: 'majeure'}, '#trafic', {horloge});
      try {
        await calme(q);
        await jusqua(q, () => document.querySelectorAll('#view #tp .tp-board .tp-hero').length === 2
          && document.querySelectorAll('#view #tp .tp-board .tp-incident').length === 2, null, 10000);
        const o = await q.evaluate(() => {
          const r = (s) => { const e = document.querySelector(s); return e ? e.getBoundingClientRect() : null; };
          const hero = r('#view .tr-bandeau'), tp = r('#view #tp');
          return {hero: hero && hero.top, heroH: hero && hero.height, tp: tp && tp.top, ecran: innerHeight};
        });
        ok('0.207 Trafic : l’état des alertes est en haut, avant les passages, sur une seule rangée',
          o.hero != null && o.tp != null && o.hero < o.tp && o.hero < o.ecran && o.heroH <= 56, JSON.stringify(o));
        await q.evaluate(() => document.querySelector('#view .tr-bandeau').click());
        await q.waitForTimeout(900);
        const vu = await q.evaluate(() => { const r = document.querySelector('#view .tr-hero').getBoundingClientRect(); return {haut: Math.round(r.top), ecran: innerHeight}; });
        ok('0.208.1 Trafic : toucher le bandeau descend au détail des alertes', vu.haut >= 0 && vu.haut < vu.ecran / 2, JSON.stringify(vu));
        await q.evaluate(() => { document.getElementById('scroller').scrollTop = 0; });
        await q.waitForTimeout(300);
        /* 0.208.1 : sur le plus petit iPhone courant (390 × 664), le premier compte à rebours reste visible sans défiler,
           au-dessus de la barre d'onglets (l'en-tête des alertes l'avait poussé dessous en 0.207.0). */
        await q.setViewportSize({width: 390, height: 664});
        await q.waitForTimeout(400);
        const v = await q.evaluate(() => {
          const c = document.querySelector('#view .tp-hero .tp-count'), barre = document.getElementById('tabs');
          return {bas: c && Math.round(c.getBoundingClientRect().bottom), limite: Math.round(barre ? barre.getBoundingClientRect().top : innerHeight)};
        });
        ok('0.208.1 Trafic : sur un écran de 664 px, le premier compte à rebours se lit sans défiler', v.bas != null && v.bas <= v.limite, JSON.stringify(v));
        await q.setViewportSize({width: 430, height: 932});
        await q.waitForTimeout(300);
        const inc = await q.evaluate(() => [...document.querySelectorAll('#view #tp .tp-board')].map((c) => {
          const d = c.querySelector('.tp-incident');
          return {code: c.querySelector('.tp-badge').textContent, resume: d ? d.querySelector('summary').textContent : '', tout: d ? d.textContent : ''};
        }));
        const t13 = inc.find((x) => /T13/.test(x.code)) || {}, rer = inc.find((x) => /RER/.test(x.code)) || {};
        ok('0.207 Trafic : l’incident de sa gare passe en tête avec « À ta gare » ; celui d’une autre gare reste replié sous « Ailleurs sur la ligne »',
          /^⚠\s+À ta gare · Trafic interrompu/.test(t13.resume) && /^⚠\s+Trafic très perturbé/.test(rer.resume) && !/Boissy/.test(rer.resume)
          && /Ailleurs sur la ligne/.test(rer.tout) && /Ascenseur hors service · Boissy-Saint-Léger/.test(rer.tout), JSON.stringify(inc));
        /* 0.210.0 : l'illustration n'existe que sur une carte dépliée ; la page compacte est courte, l'écran de 664 px
           permet encore de la faire sortir de l'écran en défilant */
        await q.setViewportSize({width: 390, height: 664});
        await q.evaluate(() => document.querySelector('#view #tp .tp-deplier').click());
        await q.waitForTimeout(400);
        const anims = () => q.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.animationName
          && a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('#tp')).map((a) => a.animationName));
        const enHaut = await anims();
        await q.evaluate(() => { const sc = document.getElementById('scroller'); sc.scrollTop = sc.scrollHeight; });
        await q.waitForTimeout(700);
        const enBas = await anims();
        await q.evaluate(() => { document.getElementById('scroller').scrollTop = 0; });
        await q.waitForTimeout(400);
        await q.evaluate(() => document.querySelector('#view .tp-illustration').click());
        await q.waitForTimeout(700);
        const detail = await anims();
        const decor = (l) => l.filter((n) => /^tp-(city|streak|lights)$/.test(n));
        ok('0.207 Trafic : jamais d’animation des traînées ; décor animé seulement pour l’illustration visible, arrêté hors écran et sous le détail',
          !enHaut.includes('tp-streak') && decor(enHaut).length > 0 && decor(enHaut).length <= 4 && !decor(enBas).length && !decor(detail).length,
          JSON.stringify({enHaut, enBas, detail}));
      } finally { await q.context().close(); }
      /* 0.208.1 : PRIM ne renvoie une prévision qu'à son changement (relevé réel du 18/12/2026) ; un relevé de 15 minutes
         avec une heure attendue reste « temps réel » sur la carte. */
      const r = await pageWith({}, '#trafic');
      try {
        await calme(r);
        await jusqua(r, () => !!document.querySelector('#view #tp .tp-hero .tp-feed'), null, 10000);
        await r.evaluate(() => {
          const api = window.__TRAFIC_ADMIN, suivi = api.suivi;
          api.suivi = async (service, params) => {
            const rep = await suivi(service, params);
            if (service === 'passages') for (const p of [...(rep.passages || []), ...(rep.enCours || [])]) if (p.direct) p.date = Date.now() - 15 * 60000;
            return rep;
          };
          document.querySelector('#view #tp-refresh').click();
        });
        await r.waitForTimeout(1500);
        const actifs = await r.evaluate(() => [...document.querySelectorAll('#view #tp .tp-hero .tp-feed')].map((x) => x.classList.contains('active')));
        ok('0.208.1 Trafic : une heure attendue relevée il y a 15 minutes reste marquée temps réel', actifs.length > 0 && actifs.every(Boolean), JSON.stringify(actifs));
      } finally { await r.context().close(); }
    });
    await seg(210, async () => {
      /* 0.210.0 : carte compacte par défaut (l'illustration au toucher, retenue par carte), « Pars dans X min » avec le temps de marche,
         trajets suivis envoyés au serveur (lignes et arrêts seulement), alertes sur les lignes de ses trajets. */
      const d0 = new Date(), horloge = +new Date(d0.getFullYear(), d0.getMonth(), d0.getDate(), 8, 15);
      const q = await pageWith({}, '#trafic', {horloge});
      const cartes = () => jusqua(q, () => document.querySelectorAll('#view #tp .tp-board .tp-hero').length === 2, null, 10000);
      try {
        await calme(q); await cartes();
        const m = await q.evaluate(() => [...document.querySelectorAll('#view #tp .tp-board')].map((c) => ({carte: Math.round(c.getBoundingClientRect().height),
          hero: Math.round(c.querySelector('.tp-hero').getBoundingClientRect().height), scene: !!c.querySelector('.tp-hero .tp-scene'),
          compte: !!c.querySelector('.tp-hero .tp-count'), bouton: !!c.querySelector('.tp-hero .tp-deplier')})));
        const brut = await q.evaluate(() => [...document.querySelectorAll('#view #tp .tp-cmp-info, #view #tp .tp-timer')]
          .flatMap((x) => [...x.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent)));
        ok('0.210 Trafic : aucun texte parasite dans la carte (pas de « 0 » sans temps de marche)', brut.length === 0, JSON.stringify(brut));
        ok('0.210 Trafic : carte compacte par défaut, sans illustration, moitié de la hauteur d’avant (928 px), décompte gardé',
          m.length === 2 && m.every((x) => !x.scene && x.compte && x.bouton && x.carte <= 464 && x.hero <= 200), JSON.stringify(m));
        await q.evaluate(() => document.querySelector('#view #tp .tp-board .tp-deplier').click());
        await q.waitForTimeout(400);
        const d = await q.evaluate(() => { const c = document.querySelectorAll('#view #tp .tp-board');
          return {scene: !!c[0].querySelector('.tp-hero .tp-scene'), reperes: !!c[0].querySelector('.tp-hero .tp-reperes'), autre: !!c[1].querySelector('.tp-hero .tp-scene')}; });
        ok('0.210 Trafic : toucher « Illustration et position » déplie cette carte seulement', d.scene && d.reperes && !d.autre, JSON.stringify(d));
        await q.reload(); await calme(q); await cartes();
        const garde = await q.evaluate(() => [...document.querySelectorAll('#view #tp .tp-board')].map((c) => !!c.querySelector('.tp-hero .tp-scene')));
        ok('0.210 Trafic : la carte dépliée le reste après rechargement, l’autre reste compacte', JSON.stringify(garde) === '[true,false]', JSON.stringify(garde));
        const envoye = await q.evaluate(() => window.__TRAFIC_SUIVIS || null);
        const champs = ['id', 'mode', 'code', 'nom', 'quai', 'arrivee', 'descente', 'direction', 'marche'];
        ok('0.210 Trafic : les trajets suivis sont envoyés au serveur, lignes et arrêts seulement',
          Array.isArray(envoye) && envoye.length === 2 && envoye[0].id === 'C02344' && envoye[1].quai === 'SP:43198'
          && envoye.every((x) => Object.keys(x).every((k) => champs.includes(k))), JSON.stringify(envoye));
        const tp = q.locator('#view #tp');
        await tp.locator('.tp-board').nth(1).getByText('Modifier').click();
        await tp.getByLabel('Arrêt de descente').selectOption({label: 'Boissy-Saint-Léger'});
        await tp.getByLabel('À pied jusqu’à l’arrêt').selectOption('10');
        await tp.locator('.tp-primary').click();
        await cartes();
        await q.waitForTimeout(500);
        const pars = await q.evaluate(() => {
          const c = document.querySelectorAll('#view #tp .tp-board')[1], hero = c.querySelector('.tp-hero');
          const autres = [...c.querySelectorAll('.tp-others .tp-next')];
          return {pars: (hero.querySelector('.tp-pars') || {}).textContent || '', avance: (+hero.dataset.heure - Date.now()) / 60000,
            lignes: autres.filter((x) => x.dataset.parti !== 'true').map((x) => ({min: (+x.dataset.heure - Date.now()) / 60000, juste: /Trop juste à pied/.test(x.textContent)})),
            stock: JSON.parse(localStorage.getItem('jarvis.trafic.arrets.demo'))[1].marche, envoye: window.__TRAFIC_SUIVIS[1].marche,
            arrivee: window.__TRAFIC_SUIVIS[1].arrivee};
        });
        ok('0.210 Trafic : avec 10 min de marche, la carte vise le premier départ qu’il peut prendre et dit quand partir ; un départ trop proche est signalé',
          /^Pars (dans \d+ min|maintenant)/.test(pars.pars) && pars.avance >= 9 && pars.lignes.some((x) => x.juste)
          && pars.lignes.every((x) => x.juste === (x.min < 9)) && pars.stock === 10 && pars.envoye === 10 && pars.arrivee === 'Q:999', JSON.stringify(pars));
        await q.evaluate(() => {
          const l = JSON.parse(localStorage.getItem('jarvis.trafic.arrets.demo'));
          l.push({id: 'C00001', mode: 'Bus', code: '482', couleur: '0055c8', nom: 'Gare de Villeneuve', quai: 'Q:151', direction: 'Place Beltrame'});
          localStorage.setItem('jarvis.trafic.arrets.demo', JSON.stringify(l));
        });
        await q.reload(); await calme(q);
        await jusqua(q, () => /Bus 482/.test((document.querySelector('#view .tr-bandeau') || {}).textContent || ''), null, 6000);
        const alertes = await q.evaluate(() => ({bandeau: document.querySelector('#view .tr-bandeau .tr-bt').textContent,
          titre: document.querySelector('#view .tr-hero .tr-ht b').textContent, sous: document.querySelector('#view .tr-hero .tr-ht small').textContent,
          lignes: document.querySelectorAll('#tr-lignes .tr-line').length}));
        ok('0.210 Trafic : les alertes suivent les lignes de ses trajets (plus limitées au T13 et au RER A)',
          alertes.bandeau === 'Alertes T13 · RER A · Bus 482' && /Bus 482/.test(alertes.titre) && !/deux lignes/.test(alertes.sous)
          && /retard/.test(alertes.sous) && alertes.lignes === 3, JSON.stringify(alertes));
      } finally { await q.context().close(); }
    });
    /* 0.212.0 (défaut constaté le 21/12/2026 : un lundi, la semaine de CRA déjà soumise restait en tête de « Pour moi » ; et l'ordre de la
       page était celui de l'arrivée de ses blocs) : une page « Pour moi » ouverte avec une semaine
       de CRA dans l'état voulu (`SEM`, posé avant le chargement) et, au besoin, les panneaux des autres blocs (scénario). */
    const SEM212 = (o) => { const p2 = (n) => String(n).padStart(2, '0'), j = (d, n) => ({date: '2026-12-' + p2(d), jour: n, M: 'T', A: 'T', q: 1, lieu: 'T', bloque: ''});
      const at = (ms) => (ms == null ? null : Date.now() - ms);
      const s = {lundi: '2026-12-14', libelle: 'du lundi 14 au vendredi 18 décembre', etat: o.etat, demande: !!o.demande, confirmable: o.confirmable !== false, empreinte: 'e', erreur: '', bloque: false,
        valide: o.valideIlYa == null ? null : {at: at(o.valideIlYa)}, retour: o.retour ? Object.assign({}, o.retour, {at: at(o.retour.ilYa)}) : null,
        jours: [j(14, 'lundi 14'), j(15, 'mardi 15'), j(16, 'mercredi 16'), j(17, 'jeudi 17'), j(18, 'vendredi 18')]};
      window.__JOURS = {mois: '2026-12', libelle: 'décembre 2026', etat: 'valide', demande: false, semaine: s, bilan: null}; };
    const page212 = async (scen, sem, url) => { const ctx = await b.newContext({...devices['iPhone 15 Pro Max']}); await ctx.addInitScript(PAUSE_INIT);
      await ctx.addInitScript((sc) => { const d = Object.getOwnPropertyDescriptor(window, '__SCEN'); Object.defineProperty(window, '__SCEN', {configurable: true, get: d.get, set: (x) => d.set.call(window, Object.assign({}, sc, x || {}))}); }, scen);
      if (sem) await ctx.addInitScript(SEM212, sem);
      const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(url + ' : ' + e.message)); await p.goto(base + url); await prete(p); return p; };
    await seg(211, async () => {
      /* la semaine n'est dans « Pour moi » que si elle l'attend (son oui, Hermes en échec, Hermes muet depuis des heures) ; sa notification
         (#voir-cra-…) l'ouvre toujours */
      const H = 36e5, cas = [
        ['soumise par Hermes il y a deux jours (lundi matin)', {etat: 'soumise', valideIlYa: 72 * H, retour: {resultat: 'soumise', premiere: false, ilYa: 48 * H, texte: 'Résultat : soumise'}}, false],
        ['déjà soumise', {etat: 'deja', valideIlYa: 30 * H, retour: {resultat: 'deja', premiere: false, ilYa: 29 * H, texte: 'Déjà soumise sur le portail.'}}, false],
        ['confirmée il y a dix minutes (Hermes s’en occupe)', {etat: 'valide', valideIlYa: H / 6}, false],
        ['pas encore confirmable (avant le vendredi)', {etat: 'a_valider', demande: false, confirmable: false}, false],
        ['à confirmer : son oui attendu', {etat: 'a_valider', demande: true}, true],
        ['Hermes n’a pas pu soumettre (à faire à la main)', {etat: 'a_la_main', valideIlYa: 2 * H, retour: {resultat: 'echec', premiere: false, ilYa: H, texte: 'La feuille de temps ne s’est pas ouverte : rien n’a été saisi.'}}, true],
        ['confirmée il y a cinq heures, sans compte rendu d’Hermes', {etat: 'valide', valideIlYa: 5 * H}, true]];
      for (const [nom, sem, attendu] of cas) {
        const q = await page212({grokOff: true}, sem, '#demandes');
        try {
          if (attendu) await jusqua(q, () => !!document.querySelector('#view #pm-cra'), null, 6000); else await calme(q);
          const v = await q.evaluate(() => { const c = document.querySelector('#view #pm-cra'); return {la: !!c, txt: c ? c.textContent : ''}; });
          ok('0.212 Pour moi, CRA de la semaine ' + nom + ' : ' + (attendu ? 'dans « Pour moi »' : 'pas dans « Pour moi » (rien à faire : il reste dans Travail)'), v.la === attendu, JSON.stringify({la: v.la, txt: v.txt.slice(0, 160)}));
          if (/cinq heures/.test(nom)) ok('0.212 CRA confirmé sans compte rendu depuis des heures : la carte le dit en ambre (plus « dans les minutes qui viennent »)',
            /Hermes n’a pas encore rendu compte/.test(v.txt) && !/dans les minutes qui viennent/.test(v.txt) && await q.evaluate(() => !!document.querySelector('#pm-cra .jrs-alerte')), v.txt.slice(0, 220));
          if (/à faire à la main/.test(nom)) {   /* saisie par lui : la carte quitte « Pour moi » (sur l'appareil) */
            await q.evaluate(() => document.querySelector('#pm-cra .cra-fait-main').click()); await jusqua(q, () => !document.querySelector('#view #pm-cra'), null, 4000);
            ok('0.212 CRA à faire à la main : « Je l’ai saisie moi-même » la retire de « Pour moi »', await q.evaluate(() => !document.querySelector('#view #pm-cra') && localStorage.getItem('jv-cra-main') === '2026-12-14|' + window.__JOURS.semaine.retour.at));
          }
          if (!attendu && /deux jours/.test(nom)) {   /* la notification l'ouvre toujours */
            await q.evaluate(() => { location.hash = '#voir-cra-2026-12-14'; });
            await jusqua(q, () => !!document.querySelector('#view #pm-cra'), null, 6000);
            ok('0.212 la notification du CRA (#voir-cra-…) ouvre toujours la semaine, même soumise', await q.evaluate(() => !!document.querySelector('#view #pm-cra .cra-frise')));
          }
        } finally { await q.context().close(); }
      }
    });
    await seg(212, async () => {
      /* une seule règle d'ordre : la barre des filtres en haut ; ce qui a une échéance (CRA à confirmer, note de frais) ; puis ce qui attend son
         oui ; puis ce qu'il a à faire ; enfin ce qui est pour info (les réponses à ses mails) ; les filtres valent pour tous les blocs */
      const q = await page212({grokOff: true, accords: true, initiatives: true, commandes: true, notes: true}, {etat: 'a_valider', demande: true}, '#demandes');
      try {
        await jusqua(q, () => !!document.querySelector('#view #pm-cra') && document.querySelectorAll('#view .acc-card').length === 2 && document.querySelectorAll('#view .ini-card').length === 3 && !!document.querySelector('#view .cmd-prop') && !!document.querySelector('#view .ndf-card'), null, 10000);
        await calme(q);
        const lire = () => q.evaluate(() => { const v = document.querySelector('#view .view-in') || document.getElementById('view');
          const cle = (c) => (c.matches('.ux-seg') ? 'filtres' : c.id ? c.id : ((c.querySelector('h2') || {}).textContent || c.className).trim());
          const vis = [...v.children].filter((c) => !c.hidden && c.offsetParent !== null && c.getBoundingClientRect().height > 0);
          const ini = (t) => { const p = [...v.querySelectorAll(':scope > .panel')].find((x) => ((x.querySelector('h2') || {}).textContent || '') === t); return p ? [...p.querySelectorAll('.ini-card')].map((x) => x.dataset.genre) : null; };
          const nb = (f) => +((v.querySelector('.ux-seg [data-f="' + f + '"] b') || {}).textContent || 0);
          const items = vis.reduce((s, c) => s + (c.matches('.ux-seg, .vj-suivi, .empty, .pm-travail') ? 0 : c.id === 'pm-dec' || c.id === 'pm-todo' || c.id === 'pm-proj' ? c.querySelectorAll('.pm-list > *').length : c.id === 'pm-cra' ? c.querySelectorAll('.cra-card').length : c.id === 'pm-taches' ? c.querySelectorAll('.card.item, .rec-it').length : c.id === 'pm-mail' ? c.querySelectorAll('li.tri').length : c.id === 'pm-wait' ? c.querySelectorAll('.cote-it').length : c.id === 'pm-rep' ? c.querySelectorAll('.pm-list > .pm-rep').length : c.querySelectorAll(':scope > article').length), 0);
          return {ordre: vis.map(cle), remarque: ini('JARVIS a remarqué'), reponses: ini('Réponses à tes mails'), dec: nb('decider'), faire: nb('faire'), infos: nb('infos'), items}; });
        const a = await lire();
        const rang = (k) => a.ordre.indexOf(k), av = (x, y) => rang(x) >= 0 && rang(y) >= 0 && rang(x) < rang(y);
        ok('0.212 Pour moi : la barre des filtres en haut, avant tous les blocs', a.ordre[0] === 'filtres', JSON.stringify(a.ordre));
        ok('0.212 Pour moi : d’abord ce qui a une échéance (le CRA à confirmer, puis la note de frais), puis ce qui attend son oui (Claude, achats, ce que JARVIS a remarqué, les cartes à décider), puis ce qu’il a à faire, enfin les réponses à ses mails',
          av('filtres', 'pm-cra') && av('pm-cra', 'Notes de frais à valider') && av('Notes de frais à valider', 'Attend ton oui') && av('Attend ton oui', 'Achats à confirmer') && av('Achats à confirmer', 'JARVIS a remarqué')
          && av('JARVIS a remarqué', 'pm-dec') && av('pm-dec', 'pm-todo') && av('pm-todo', 'pm-ini-rep') && rang('pm-ini-rep') === a.ordre.length - 1, JSON.stringify(a.ordre));
        ok('0.212 Pour moi : « JARVIS a remarqué » ne garde que ce qui attend son oui (la date, le document) ; « X t’a répondu » part en bas, dans « Réponses à tes mails »',
          JSON.stringify((a.remarque || []).sort()) === '["date","document"]' && JSON.stringify(a.reponses) === '["reponse"]', JSON.stringify({remarque: a.remarque, reponses: a.reponses}));
        const filtre = async (f) => { await q.evaluate((f) => document.querySelector('#view .ux-seg [data-f="' + f + '"]').click(), f); await calme(q); return lire(); };
        const d = await filtre('decider');
        ok('0.212 Pour moi › Décider : tout ce qui attend son oui, échéances comprises (CRA, note de frais, Claude, achats, JARVIS a remarqué, cartes à décider), rien d’autre ; le chiffre compte ce qui est montré',
          ['pm-cra', 'Notes de frais à valider', 'Attend ton oui', 'Achats à confirmer', 'JARVIS a remarqué', 'pm-dec'].every((k) => d.ordre.includes(k)) && !d.ordre.includes('pm-todo') && !d.ordre.includes('pm-ini-rep') && d.dec === d.items && d.dec > 0, JSON.stringify(d));
        const f = await filtre('faire');
        ok('0.212 Pour moi › À faire : ni les oui à donner ni les réponses ; le chiffre compte ce qui est montré', f.ordre.includes('pm-todo') && !['Attend ton oui', 'Achats à confirmer', 'JARVIS a remarqué', 'Notes de frais à valider', 'pm-cra', 'pm-ini-rep'].some((k) => f.ordre.includes(k)) && f.faire === f.items, JSON.stringify(f));
        const i = await filtre('infos');
        ok('0.212 Pour moi › Infos : les réponses à ses mails y sont, et comptées', i.ordre.includes('pm-ini-rep') && !i.ordre.includes('Attend ton oui') && i.infos === i.items && i.infos >= 1, JSON.stringify(i));
        await filtre('tout');
        const W = await q.evaluate(() => { const W = document.documentElement.clientWidth; return [...document.querySelectorAll('#view *')].filter((e) => { const k = e.getBoundingClientRect(); return k.width && k.right > W + 1 && !e.closest('.pile-g') && (!e.checkVisibility || e.checkVisibility()); }).map((e) => e.className).slice(0, 5); });   /* le contenu d'un « Plus » replié n'est pas visible */
        ok('0.212 Pour moi rangé : rien ne dépasse de l’écran', !W.length, JSON.stringify(W));
        if (process.env.PM_CAPTURE) await q.screenshot({path: process.env.PM_CAPTURE + '-tout.png'});
      } finally { await q.context().close(); }
    });
    await seg(214, async () => {
      /* 0.214.0 (21/12/2026, ses retours sur l'iPhone : des sujets liés jamais regroupés, « range-le » ou « c'est fait » qui le laissaient sur le
         sujet, des options qui manquaient, une fiche trop fade, « on dirait que je trie du courrier ») : les sujets réunis ou rangés en groupe,
         « même affaire ? », le retour à la liste après un geste qui règle le sujet, « J'attends une réponse », « C'est à moi », « Rappelle-moi
         le… », « Tout accepter », une couleur selon l'urgence et une icône selon le thème, la fiche « Parcours » */
      const mesure = () => { const W = document.documentElement.clientWidth, v = document.getElementById('view'), vis = (x) => x.getBoundingClientRect().width > 0 && (!x.checkVisibility || x.checkVisibility());
        return {dehors: [...v.querySelectorAll('*')].filter((x) => { const r = x.getBoundingClientRect(); return vis(x) && (r.right > W + 1 || r.left < -1); }).map((x) => String(x.className || x.tagName)).slice(0, 6),
          petits: [...v.querySelectorAll('button, a.btn, summary, input')].filter((x) => vis(x) && x.getBoundingClientRect().height < 43.5).map((x) => String(x.className || x.tagName) + ' ' + Math.round(x.getBoundingClientRect().height) + ' ' + x.textContent.trim().slice(0, 30)).slice(0, 6),
          coupes: [...v.querySelectorAll('.btn')].filter((x) => vis(x) && x.scrollWidth > x.clientWidth + 1).map((x) => x.textContent.trim()).slice(0, 6),
          nuls: (v.innerText.match(/\bnull\b|\bundefined\b|\bNaN\b/g) || []).length}; };
      const propre = (m) => !m.dehors.length && !m.petits.length && !m.coupes.length && !m.nuls;
      const enListe = () => !document.querySelector('.sj-fiche') && !!document.querySelector('.sj-tete');
      const clic = (q, sel, re) => q.evaluate(([sel, re]) => { const b = [...document.querySelectorAll(sel)].find((x) => !re || new RegExp(re).test(x.textContent)); if (b) b.click(); return !!b; }, [sel, re]);
      const etatDe = (q, id) => q.evaluate((id) => { const s = ((window.__SJ185 && window.__SJ185.etat()) || {sujets: []}).sujets.find((x) => x.id === id); return s ? {etat: s.etat, rappel: s.rappel || '', groupe: s.groupe || ''} : null; }, id);
      /* la liste : une couleur selon l'urgence, une icône selon le thème ; « Tout accepter comme je le propose » */
      { const q = await pageWith({registre: true}, '#sujets'); await calme(q); const e0 = errs.length;
        await q.addStyleTag({content: '*,*::before,*::after{animation:none!important;transition:none!important}'});
        const L = await q.evaluate(() => Object.fromEntries([...document.querySelectorAll('.sj-row')].map((x) => [x.dataset.sujet, x.dataset.u + '/' + x.dataset.theme + (x.querySelector('.sj-ic svg') ? '' : '/sans-icone')])));
        const M1 = await q.evaluate(mesure);
        ok('0.214 Sujets : chaque sujet de la liste a la couleur de son urgence (rouge : bloqué ou en retard, ambre : à toi, violet : on attend quelqu’un, cyan : JARVIS s’en occupe) et l’icône de son thème ; rien ne dépasse, aucun bouton sous 44 px',
          L['s-a1b2c3d4'] === 'ambre/famille' && L['s-b2c3d4e5'] === 'rouge/assurance' && L['s-c3d4e5f6'] === 'cyan/maison' && L['s-d4e5f6a7'] === 'violet/maison' && L['s-b8c9d0e1'] === 'calme/impots' && propre(M1), JSON.stringify([L, M1]));
        const B = await q.evaluate(() => (document.querySelector('.sj-lot-b') || {}).textContent || '');
        await clic(q, '.sj-lot-b'); await q.waitForTimeout(300);
        const C = await q.evaluate(() => (document.getElementById('sj-lot') || {}).innerText || ''), M2 = await q.evaluate(mesure);
        await clic(q, '#sj-lot .btn.main'); await q.waitForTimeout(600);
        const E = await q.evaluate(() => ({pile: !!document.querySelector('.sj-statuer'), lot: !!document.querySelector('.sj-lot-b, #sj-lot'), toast: (document.getElementById('toasts') || {}).textContent || ''}));
        const S = [await etatDe(q, 's-e5f6a7b8'), await etatDe(q, 's-f6a7b8c9'), await etatDe(q, 's-a7b8c9d0')].map((x) => x && x.etat).join();
        ok('0.214 Sujets : « Tout accepter comme je le propose (3) » dit d’abord ce qui sera fait, puis statue chaque sujet comme JARVIS le propose, en un geste ; la pile disparaît',
          /Tout accepter comme je le propose \(3\)/.test(B) && /1 à toi/.test(C) && /1 traité/.test(C) && /1 en attente d’une réponse/.test(C) && propre(M2) && !E.pile && !E.lot && /3 sujets/.test(E.toast) && S === 'attend_lui,dormant,attend_tiers' && errs.length === e0, JSON.stringify([B, C, M2, E, S, errs.slice(e0)]));
        await q.context().close(); }
      /* la fiche « Parcours », et le retour à la liste */
      { const q = await pageWith({registre: true}, '#voir-sujet-s-a1b2c3d4'); await calme(q); const e0 = errs.length;
        await q.addStyleTag({content: '*,*::before,*::after{animation:none!important;transition:none!important}'});
        await jusqua(q, () => !!document.querySelector('.sj-hero'));
        const F = await q.evaluate(() => { const hr = document.querySelector('.sj-hero'); return hr ? {u: hr.dataset.u, th: hr.dataset.theme, ic: !!hr.querySelector('.sj-ic svg'), etapes: [...hr.querySelectorAll('.sj-parcours li')].map((x) => x.querySelector('b').textContent + (x.classList.contains('cur') ? '*' : '') + (x.classList.contains('fait') ? '+' : '')).join('|'),
          faits: [...hr.querySelectorAll('.sj-fait')].map((x) => x.textContent).join('|'), attend: document.querySelectorAll('.sj-attend .sj-prop').length, choix: [...document.querySelectorAll('.sj-choix .btn')].map((x) => x.textContent.trim()).join(','),
          frise: document.querySelectorAll('.sj-frise li').length, frIc: document.querySelectorAll('.sj-frise li .sj-frise-ic svg').length} : null; });
        const M = await q.evaluate(mesure);
        ok('0.214 Sujets : la fiche « Parcours » : en-tête à la couleur de l’urgence avec l’icône du thème, l’avancement de l’affaire (Ouvert, Revu, À toi, Réglé), ses dates et ce qu’elle coûte en pastilles, « Ce qui t’attend » avec tous les choix (J’attends une réponse, Bloqué, Traité, Écarté, Rappelle-moi le…), l’histoire en frise avec une icône par source ; rien ne dépasse',
          !!F && F.u === 'ambre' && F.th === 'famille' && F.ic && F.etapes === 'Ouvert+|Revu+|À toi*|Réglé' && /€/.test(F.faits) && /Mensuel|mensuel/.test(F.faits) && F.attend === 2 && F.choix === 'En cours,J’attends une réponse,Bloqué,Traité,Écarté,Rappelle-moi le…' && F.frise === 5 && F.frIc === 5 && propre(M) && errs.length === e0, JSON.stringify([F, M]));
        await clic(q, '.sj-prop[data-genre="geste"] .sj-rep .btn.main'); await q.waitForTimeout(500);
        const R1 = await q.evaluate(() => ({fiche: !!document.querySelector('.sj-fiche'), props: document.querySelectorAll('.sj-prop').length}));
        await clic(q, '.sj-prop[data-genre="brouillon"] .sj-rep .btn.main'); await q.waitForTimeout(600);
        const R2 = await q.evaluate(enListe), T2 = await q.evaluate(() => (document.getElementById('toasts') || {}).textContent || '');
        ok('0.214 Sujets : « C’est fait » quand une autre proposition attend encore : il reste sur le sujet ; sur la dernière : retour à la liste de tous les sujets, et il est dit ce que JARVIS en fait',
          R1.fiche && R1.props === 1 && R2 && /Noté/.test(T2), JSON.stringify([R1, R2, T2]));
        await clic(q, '.sj-row[data-sujet="s-b2c3d4e5"]'); await q.waitForTimeout(600); await clic(q, '.sj-opt'); await q.waitForTimeout(600);
        const R3 = await q.evaluate(enListe);
        await clic(q, '.sj-row[data-sujet="s-b2c3d4e5"]'); await q.waitForTimeout(600);
        const H3 = await q.evaluate(() => (document.querySelector('.sj-frise li .sj-hist-t') || {}).textContent || '');
        await clic(q, '.sj-retour'); await q.waitForTimeout(400);
        await clic(q, '.sj-row[data-sujet="s-c3d4e5f6"]'); await q.waitForTimeout(600);
        const C3 = await q.evaluate(() => [...document.querySelectorAll('.sj-choix .btn')].map((x) => x.textContent.trim()).join(','));
        await clic(q, '.sj-choix .btn', '^Traité$'); await q.waitForTimeout(600);
        const R4 = await q.evaluate(enListe), E4 = await etatDe(q, 's-c3d4e5f6'), P4 = await q.evaluate(() => (document.querySelector('.vj-plie[data-grp="traite"] summary') || {}).textContent || '');
        ok('0.214 Sujets : répondre à sa question, ou dire « Traité », ramène aussi à la liste ; sa réponse est en tête de l’histoire ; un sujet en cours propose « C’est à moi »',
          R3 && /^Sa réponse à « Qu’est-ce qui bloque/.test(H3) && /C’est à moi/.test(C3) && R4 && E4 && E4.etat === 'traite' && /Traités \(2\)/.test(P4) && errs.length === e0, JSON.stringify([R3, H3, C3, R4, E4, P4, errs.slice(e0)]));
        await q.context().close(); }
      /* « Rappelle-moi le… » */
      { const q = await pageWith({registre: true}, '#voir-sujet-s-a1b2c3d4'); await calme(q); const e0 = errs.length;
        await jusqua(q, () => !!document.querySelector('.sj-hero'));
        await clic(q, '.sj-choix .btn', 'Rappelle-moi'); await q.waitForTimeout(300);
        const P = await q.evaluate(() => [...document.querySelectorAll('.sj-rappel .btn')].map((x) => x.textContent.trim()).join(',')), M = await q.evaluate(mesure), dt = await q.evaluate(() => !!document.querySelector('.sj-rappel input[type="date"]'));
        await clic(q, '.sj-rappel .btn', 'Dans une semaine'); await q.waitForTimeout(600);
        const R = await q.evaluate(enListe), E = await etatDe(q, 's-a1b2c3d4'), T = await q.evaluate(() => ({tete: (document.querySelector('.sj-tete') || {}).innerText || '', plie: (document.querySelector('.vj-plie[data-grp="plus-tard"] summary') || {}).textContent || '',
          puce: (document.querySelector('.vj-plie[data-grp="plus-tard"] .sj-row[data-sujet="s-a1b2c3d4"] .sj-puce.rappel') || {}).textContent || ''}));
        const attendu = (() => { const d = new Date(); d.setDate(d.getDate() + 7); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })();
        ok('0.214 Sujets : « Rappelle-moi le… » propose demain, une semaine, un mois ou un jour au choix ; choisi, retour à la liste : le sujet passe dans « Plus tard » avec son jour, et ne compte plus dans ce qui est prêt pour lui',
          P === 'Demain,Dans une semaine,Dans un mois,Ce jour-là,Annuler' && dt && propre(M) && R && E && E.rappel === attendu && /1 avec quelque chose de prêt pour toi/.test(T.tete) && /Plus tard \(1\)/.test(T.plie) && /^le /.test(T.puce) && errs.length === e0, JSON.stringify([P, dt, M, R, E, attendu, T, errs.slice(e0)]));
        await q.context().close(); }
      /* les sujets qui vont ensemble : groupe, « même affaire ? », réunion faite seule (et « Séparer »), « Réunir ou ranger avec… » */
      { const q = await pageWith({registre: 'ensemble'}, '#sujets'); await calme(q); const e0 = errs.length;
        await q.addStyleTag({content: '*,*::before,*::after{animation:none!important;transition:none!important}'});
        await jusqua(q, () => !!document.querySelector('.sj-tete'));
        const G = await q.evaluate(() => ({fam: [...document.querySelectorAll('.sj-famille')].map((f) => f.dataset.groupe + ':' + [...f.querySelectorAll('.sj-row')].map((x) => x.dataset.sujet).join('+')).join(),
          reu: (document.querySelector('.sj-reunion') || {}).innerText || '', reuB: [...document.querySelectorAll('.sj-reunion .btn')].map((x) => x.textContent.trim()).join(','),
          dou: (document.querySelector('.sj-doute') || {}).innerText || '', douS: document.querySelectorAll('.sj-doute .sj-doute-s').length, douB: [...document.querySelectorAll('.sj-doute .btn')].map((x) => x.textContent.trim()).join(',')}));
        const M1 = await q.evaluate(mesure);
        ok('0.214 Sujets : des affaires liées sont rangées ensemble sous le nom de leur groupe ; une réunion faite seule est dite (avec « Séparer ») ; dans le doute, « Même affaire ? » montre les sujets, avec « Oui, réunir » et « Non, à part » ; rien ne dépasse',
          G.fam === 'Maison:s-b2c3d4e5+s-d4e5f6a7' && /J’ai réuni « Casque audio : colis » dans « Retour du casque audio »/.test(G.reu) && G.reuB === 'Séparer,OK' && /Même affaire \?/.test(G.dou) && /régie des eaux/.test(G.dou) && G.douS === 2 && G.douB === 'Non, à part,Oui, réunir' && propre(M1), JSON.stringify([G, M1]));
        await clic(q, '.sj-row[data-sujet="s-b2c3d4e5"]'); await q.waitForTimeout(600);
        const F1 = await q.evaluate(() => [...document.querySelectorAll('.sj-lies .sj-pont[data-genre="groupe"]')].map((x) => x.innerText.replace(/\s+/g, ' ')).join('|'));
        await clic(q, '.sj-retour'); await q.waitForTimeout(400);
        await clic(q, '.sj-row[data-sujet="s-2d2d2d2d"]'); await q.waitForTimeout(600);
        const F2 = await q.evaluate(() => ({r: [...document.querySelectorAll('.sj-lies .sj-reuni')].map((x) => x.innerText.replace(/\s+/g, ' ')).join('|'), b: [...document.querySelectorAll('.sj-lies .sj-reuni .btn')].map((x) => x.textContent.trim()).join()}));
        await clic(q, '.sj-retour'); await q.waitForTimeout(400);
        ok('0.214 Sujets : la fiche d’un sujet rangé dans un groupe montre les autres sujets du groupe dans « Lié à ce sujet » ; celle d’un sujet réuni montre ce qui y a été réuni, avec « Séparer »',
          /Devis de toiture/.test(F1) && /Maison/.test(F1) && /Casque audio : colis/.test(F2.r) && /Réuni par JARVIS/.test(F2.r) && F2.b === 'Séparer', JSON.stringify([F1, F2]));
        await clic(q, '.sj-doute .btn.main'); await q.waitForTimeout(600);
        const D1 = await q.evaluate(() => ({dou: !!document.querySelector('.sj-doute'), ids: ((window.__SJ185.etat() || {}).sujets || []).map((x) => x.id)}));
        await clic(q, '.sj-reunion .btn', '^Séparer$'); await q.waitForTimeout(600);
        const D2 = await q.evaluate(() => ({reu: !!document.querySelector('.sj-reunion'), ids: ((window.__SJ185.etat() || {}).sujets || []).map((x) => x.id)}));
        ok('0.214 Sujets : « Oui, réunir » fait un seul sujet des deux et la question disparaît ; « Séparer » rend le sujet réuni et la ligne disparaît',
          !D1.dou && D1.ids.includes('s-3e3e3e3e') && !D1.ids.includes('s-4f4f4f4f') && !D2.reu && D2.ids.includes('s-1c1c1c1c') && D2.ids.includes('s-2d2d2d2d'), JSON.stringify([D1, D2]));
        await clic(q, '.sj-row[data-sujet="s-c3d4e5f6"]'); await q.waitForTimeout(600);
        await clic(q, '.sj-avec-b, .sj-outils .btn', 'Réunir ou ranger avec'); await q.waitForTimeout(300);
        const A0 = await q.evaluate(() => ({nom: (document.querySelector('#sj-avec .sj-avec-nom') || {}).value || '', n: document.querySelectorAll('#sj-avec .sj-avec-i').length}));
        await q.fill('#sj-avec input[type="search"]', 'eau'); await q.waitForTimeout(200);
        const A1 = await q.evaluate(() => [...document.querySelectorAll('#sj-avec .sj-avec-i')].map((x) => x.dataset.sujet).join()), M2 = await q.evaluate(mesure);
        await clic(q, '#sj-avec .sj-avec-i[data-sujet="s-3e3e3e3e"] .btn', '^Liés$'); await q.waitForTimeout(600);
        const A2 = [await etatDe(q, 's-c3d4e5f6'), await etatDe(q, 's-3e3e3e3e')].map((x) => x && x.groupe).join();
        await clic(q, '.sj-retour'); await q.waitForTimeout(400);
        const A3 = await q.evaluate(() => [...document.querySelectorAll('.sj-famille')].map((f) => f.dataset.groupe + ':' + f.querySelectorAll('.sj-row').length).join());
        ok('0.214 Sujets : « Réunir ou ranger avec… » cherche parmi ses sujets ; « Liés » range les deux dans le groupe proposé (celui du thème : « Maison »), qui les montre ensemble ; rien ne dépasse ; aucune erreur',
          A0.nom === 'Maison' && A0.n >= 5 && A1 === 's-3e3e3e3e' && propre(M2) && A2 === 'Maison,Maison' && A3 === 'Maison:4' && errs.length === e0, JSON.stringify([A0, A1, M2, A2, A3, errs.slice(e0)]));
        await q.context().close(); }
    });
  } catch (e) { ok('exception', false, e.stack); }
  /* BANC_LISTE=2 : en plus des durées, l'empreinte de chaque segment et celle de tout le reste du fichier (« commun ») : le lanceur ne
     relance que les segments dont le texte a changé quand la page et le commun n'ont pas bougé */
  if (LISTE) { let reste = fs.readFileSync(__filename, 'utf8'); for (const c of corps) reste = reste.split(c).join('');
    console.log(JSON.stringify(process.env.BANC_LISTE === '2' ? {durees: vus, sig, commun: require('crypto').createHash('sha1').update(reste).digest('hex').slice(0, 16)} : vus)); await b.close(); srv.close(); process.exit(0); }
  ok('aucune erreur de page', !errs.length, errs.join(' | '));
  console.log(out.join('\n')); if (rates.size) console.log('SEGMENTS EN ÉCHEC : ' + [...rates].join(','));   /* pour `essais/bancs.mjs` : il les relance seuls */
  console.log(fails ? fails + ' échec(s)' : 'Tout passe (' + out.length + ' vérifications). Captures : ' + SH);
  await b.close(); srv.close(); process.exit(fails ? 1 : 0);
});
