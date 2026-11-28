/* Banc de l'écran de connexion (0.102.0, agencement de la 0.105.0) : node essais/jarvis-os-maquette/banc/ecran-verrou.cjs
   Sa demande du 28/11/2026 : « la pop-up de passkey s'affiche en bas, donc tout ce que tu écris en bas ne sert à rien ; le temps de se
   connecter, on ne voit rien ; il faut que les infos soient bien affichées, bien claires ».
   Son retour du 28/11 sur la 0.102.0, capture à l'appui : « trop en hauteur ; à la seconde où le passkey disparaît ça rend bizarre ; même avec
   le popup c'est trop vers le haut ; et c'est flouté en haut » : pendant Face ID le bloc se pose juste au-dessus de la feuille (bas des étapes
   à 56 %), le reste du temps il est au milieu de l'écran, il glisse de l'un à l'autre, et plus rien n'est écrit sous la barre d'état.
   0.106.0 (sa demande du 28/11 : « la mise à jour […] ça devrait être dans le premier écran avant d'arriver sur la page d'accueil ; tu peux
   rajouter une étape ») : une étape « Version » après la preuve ; une version plus récente se propose sur cet écran, avant l'app.
   Un faux serveur (verrou, données lentes, panne), une fausse passkey (acceptée, refusée, jamais rendue), trois tailles d'iPhone.
   Aucun vrai serveur, aucune vraie passkey. */
const http = require('http'), fs = require('fs'), path = require('path');
const {chromium} = require('playwright');
const ROOT = path.join(__dirname, '..');
const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json'};
const res = []; let ko = 0;
const ok = (nom, cond, detail) => { if (!cond) ko++; res.push((cond ? 'OK    ' : 'ÉCHEC ') + nom + (cond || detail === undefined ? '' : ' :: ' + String(detail).slice(0, 600))); };
const E = {actif: true, ouvert: false, lentMs: 0, donneesMs: 0, panne: false, appels: [], maj: {dispo: false}, majMs: 0, commit: 'aaa', majs: 0, vol: 0, rendues: 0};
const srv = http.createServer((q, r) => {
  const p = q.url.split('?')[0];
  const json = (st, o, ms = 0) => setTimeout(() => { r.writeHead(st, {'content-type': 'application/json'}); r.end(JSON.stringify(o)); }, ms + E.lentMs);
  if (p.startsWith('/api/')) {
    E.appels.push(p);
    if (E.panne) { q.socket.destroy(); return; }
    if (!/^Bearer jeton-du-banc$/.test(q.headers.authorization || '')) return json(401, {error: 'Appareil non relié.'});
    if (p === '/api/verrou/retour' || p === '/api/verrou') return json(200, {actif: E.actif, ouvert: E.ouvert, delai: 60});
    if (p === '/api/verrou/defi') return json(200, {challenge: 'AAAA', rpId: 'localhost', allowCredentials: [{id: 'AQID'}], timeout: 60000});
    if (p === '/api/verrou/ouvrir') { E.ouvert = true; return json(200, {actif: true, ouvert: true}); }
    if (p === '/api/verrou/cache') { E.caches = (E.caches || 0) + 1; return json(200, {}); }   /* « l'app a quitté l'écran » : avec le délai « Tout de suite », le serveur reverrouille */
    if (p.startsWith('/api/verrou/')) return json(200, {});
    if (p === '/api/health') return json(200, {ok: true, paired: true, version: '0.105.0', commit: E.commit});
    if (E.actif && !E.ouvert) return json(423, {verrou: true, error: 'Verrouillé.'});
    if (p === '/api/maj') return json(200, {...E.maj, actuelle: '0.105.0', commit: E.commit}, E.majMs);   /* derrière le verrou, comme le vrai serveur */
    if (p === '/api/update') { E.majs++; setTimeout(() => { E.commit = 'bbb'; E.maj = {dispo: false}; }, 900); return json(200, {ok: true, changed: true}); }
    E.vol++; setTimeout(() => { E.vol--; E.rendues++; }, E.donneesMs + E.lentMs); return json(200, {}, E.donneesMs);   /* une donnée : en vol jusqu'à sa réponse */
  }
  let f = path.join(ROOT, decodeURIComponent(p)); if (f.endsWith('/')) f += 'index.html';
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, {'content-type': TYPES[path.extname(f)] || 'application/octet-stream'}); r.end(d); });
});
srv.listen(0, async () => {
  const base = 'http://localhost:' + srv.address().port, b = await chromium.launch();
  /* une page neuve : `relie` (jeton dans le téléphone), `drapeau` (le verrou est connu actif), la passkey : 'oui' | 'refus' | 'jamais' */
  const neuf = async ({passkey = 'jamais', relie = true, drapeau = true, w = 430, h = 932} = {}) => {
    const ctx = await b.newContext({viewport: {width: w, height: h}, deviceScaleFactor: 1, isMobile: true, hasTouch: true});
    await ctx.addInitScript(({passkey, relie, drapeau}) => {
      try { if (!sessionStorage.getItem('banc.pose')) { sessionStorage.setItem('banc.pose', '1'); if (relie) localStorage.setItem('jarvis.settings', JSON.stringify({serverToken: 'jeton-du-banc'})); if (drapeau) localStorage.setItem('jarvis.verrou', '1'); } } catch (e) { /* rien */ }
      const buf = (n) => new Uint8Array(n).buffer; window.__passkey = 0;
      navigator.credentials.get = () => new Promise((oui, non) => { window.__passkey++; setTimeout(() => { if (passkey === 'refus') non(Object.assign(new Error('non'), {name: 'NotAllowedError'})); else if (passkey === 'oui') oui({rawId: buf(8), response: {clientDataJSON: buf(8), authenticatorData: buf(8), signature: buf(8)}}); }, passkey === 'jamais' ? 1e9 : 1200); });
      /* l'instant où l'écran paraît, et si la page avait fini de se charger */
      const o = new MutationObserver(() => { const e = document.getElementById('verrou-ecran'); if (e && !window.__vu) { const l = e.querySelector('.vx-etapes'); window.__vu = {etat: e.dataset.etat, page: document.readyState, bas: l ? Math.round(l.getBoundingClientRect().bottom / innerHeight * 1000) / 10 : null}; } });
      o.observe(document, {childList: true, subtree: true});
    }, {passkey, relie, drapeau});
    const p = await ctx.newPage(); p.on('pageerror', () => {}); return {ctx, p};
  };
  const etat = (p, e, ms = 12000) => p.waitForFunction((x) => { const el = document.getElementById('verrou-ecran'); return !!el && el.dataset.etat === x; }, e, {timeout: ms}).then(() => true, () => false);
  const lu = (p, id = 'verrou-ecran') => p.evaluate((id) => { const e = document.getElementById(id); if (!e) return null; const H = innerHeight, bas = (s) => { const x = e.querySelector(s); if (!x) return null; const r = x.getBoundingClientRect(); return r.width && getComputedStyle(x).opacity !== '0' ? Math.round(r.bottom / H * 1000) / 10 : null; };
    return {etat: e.dataset.etat, titre: e.querySelector('.vx-etat').textContent, etapes: [...e.querySelectorAll('.vx-etape')].map((li) => (li.dataset.e || '-') + ' ' + li.querySelector('b').textContent + ' ' + li.querySelector('span').textContent).join(' | '),
      basEtapes: bas('.vx-etapes'), basBouton: bas('button'), basForm: bas('form'), bouton: (e.querySelector('button') || {}).textContent, msg: (e.querySelector('[role=status]') || {}).textContent, globe: !!e.querySelector('.vx-orbe canvas'), passkey: window.__passkey, vu: window.__vu || null,
      texte: e.textContent, haut: Math.round(e.querySelector('.vx-orbe').getBoundingClientRect().top), marque: Math.round(e.querySelector('.vx-marque').getBoundingClientRect().top / H * 1000) / 10,
      milieu: (() => { const a = e.querySelector('.vx-orbe').getBoundingClientRect().top, l = e.querySelector('.vx-etapes') || e.querySelector('form'), b = (e.querySelector('button') && getComputedStyle(e.querySelector('button')).opacity !== '0' ? e.querySelector('button') : l).getBoundingClientRect().bottom; return Math.round((a + b) / 2 / H * 1000) / 10; })(),
      ecrits: [...e.querySelectorAll('.vx-marque,.vx-salut,.vx-date,.vx-etat,.vx-etape,button,input')].filter((n) => getComputedStyle(n).opacity !== '0' && n.getBoundingClientRect().width > 0).map((n) => Math.round(n.getBoundingClientRect().top)).sort((a, b) => a - b)[0]}; }, id);
  try {
    /* 1. lancement, verrou actif, serveur lent : l'écran d'abord, « connexion à ton serveur », avant la fin du chargement de la page */
    Object.assign(E, {actif: true, ouvert: false, lentMs: 2500, donneesMs: 0, panne: false, appels: []});
    let {ctx, p} = await neuf(); await p.goto(base + '/?serveur', {waitUntil: 'commit'}); await etat(p, 'lien', 6000); let x = await lu(p);
    ok('lancement, verrou actif : l’écran est posé tout de suite (avant la fin du chargement de la page), sur « Connexion à ton serveur… », Serveur en cours', x && x.vu && x.vu.etat === 'lien' && x.vu.page === 'loading' && x.titre === 'Connexion à ton serveur…' && /^cours Serveur connexion…/.test(x.etapes) && x.globe && x.passkey === 0, JSON.stringify(x && {vu: x.vu, titre: x.titre, etapes: x.etapes}));
    ok('rien de personnel sur l’écran (il se voit avant toute preuve) : la marque, le salut de l’heure, la date, les trois étapes', x && /^J\.A\.R\.V\.I\.S(Bonjour|Bon après-midi|Bonsoir)\.[a-zéû]+ \d{1,2} [a-zéû]+ · \d{2}:\d{2}Connexion à ton serveur…Serveurconnexion…IdentitéVersionDonnéesDéverrouillerPlus tard$/.test(x.texte), x && x.texte);
    /* 2. le serveur dit « verrouillé » : Face ID part seul, une fois ; tout tient dans la moitié haute */
    E.lentMs = 0; const sc = await etat(p, 'scan'); await p.waitForFunction(() => window.__passkey >= 1, null, {timeout: 9000}).catch(() => {}); await p.waitForTimeout(500); x = await lu(p);   /* la demande part 350 ms après l'écran ; machine chargée : on l'attend */
    ok('verrouillé : « Vérification de ton identité… », Serveur joint, Identité en cours (Face ID…), la passkey est demandée seule, une fois, le bouton est caché', sc && x.titre === 'Vérification de ton identité…' && x.etapes === 'fait Serveur joint | cours Identité Face ID… | - Version  | - Données ' && x.passkey === 1 && x.basBouton === null, JSON.stringify(x));
    await ctx.close();
    for (const [w, h, nom] of [[430, 932, 'iPhone Pro Max'], [390, 844, 'iPhone'], [375, 667, 'petit iPhone'], [820, 1180, 'iPad']]) {
      ({ctx, p} = await neuf({w, h})); await p.goto(base + '/?serveur'); await etat(p, 'scan'); await p.waitForTimeout(1100); x = await lu(p);   /* le bloc finit de glisser */
      ok('pendant Face ID, le bloc est posé juste au-dessus de la feuille de la passkey (' + nom + ', ' + w + '×' + h + ') : le bas des étapes vers 56 % de la hauteur (ni collé en haut, ni sous la feuille), le globe dégagé de la barre d’état, rien d’écrit dans les 80 premiers points', x && x.basEtapes !== null && x.basEtapes >= 50 && x.basEtapes <= 58.5 && x.haut >= 34 && x.ecrits >= 80, JSON.stringify(x && [x.basEtapes, x.haut, x.ecrits]));
      await ctx.close();
    }
    /* 3. Face ID refusé : « verrouillé », le bouton juste sous les étapes, un toucher redemande */
    ({ctx, p} = await neuf({passkey: 'refus'})); await p.goto(base + '/?serveur'); const at = await etat(p, 'attente'); await p.waitForTimeout(400); x = await lu(p);
    ok('Face ID annulé : « JARVIS est verrouillé », Identité « à confirmer », le bouton « Déverrouiller » juste sous les étapes, sans message d’erreur', at && x.titre === 'JARVIS est verrouillé' && /attend Identité à confirmer/.test(x.etapes) && x.bouton === 'Déverrouiller' && x.basBouton !== null && x.basBouton <= 82 && x.basBouton > x.basEtapes && x.basBouton - x.basEtapes < 9 && !x.msg, JSON.stringify(x));
    await p.waitForTimeout(700); x = await lu(p);
    ok('la feuille de Face ID partie, le bloc revient au milieu de l’écran (globe, salut, étapes, bouton : leur milieu entre 40 et 52 % de la hauteur), la marque est en pied d’écran', x.milieu >= 40 && x.milieu <= 52 && x.marque >= 90, JSON.stringify([x.milieu, x.marque, x.haut, x.basBouton]));
    const n0 = x.passkey; await p.click('#verrou-ouvrir'); await etat(p, 'scan', 3000); await p.waitForTimeout(800); const y1 = await lu(p), n1 = y1.passkey; await etat(p, 'attente'); x = await lu(p);
    ok('un toucher sur « Déverrouiller » : le bloc remonte au-dessus de la feuille le temps de Face ID', y1.basEtapes >= 50 && y1.basEtapes <= 58.5, String(y1.basEtapes));
    ok('un toucher sur « Déverrouiller » redemande Face ID ; refusé à la main : le message le dit', n1 === n0 + 1 && x.etat === 'attente' && x.msg === 'Face ID annulé ou refusé.', JSON.stringify([n0, n1, x.msg]));
    await ctx.close();
    /* 4. preuve acceptée : la page se recharge, le MÊME écran revient tout de suite sur « Lecture de tes données… », et ne part qu'à la première donnée */
    Object.assign(E, {ouvert: false, donneesMs: 2200, appels: [], caches: 0});
    ({ctx, p} = await neuf({passkey: 'oui'})); await p.goto(base + '/?serveur'); await etat(p, 'scan');
    const ch = await p.waitForFunction(() => { const e = document.getElementById('verrou-ecran'); return !!e && e.dataset.etat === 'charge' && sessionStorage.getItem('jarvis.accueil') === null; }, null, {timeout: 15000}).then(() => true, () => false); x = await lu(p);
    ok('preuve acceptée : après le rechargement, l’écran est là avant l’app (posé pendant le chargement), sur « Lecture de tes données… », Serveur joint, Identité vérifiée, Version vérifiée (ou en cours), Données en cours ; Face ID n’est pas redemandé', ch && x.vu && x.vu.etat === 'charge' && x.vu.page === 'loading' && x.titre === 'Lecture de tes données…' && /^fait Serveur joint \| fait Identité vérifiée \| (cours Version vérification…|fait Version 0\.105\.0) \| cours Données (lecture…|\d+ lues?)$/.test(x.etapes) && x.passkey === 0 && x.basBouton === null, JSON.stringify(x));
    await p.waitForTimeout(900); x = await lu(p);
    ok('à travers le rechargement, le bloc repart d’où il était pendant Face ID (bas des étapes vers 56 %) puis glisse au milieu de l’écran : pas de saut', x && x.vu && x.vu.bas >= 50 && x.vu.bas <= 58.5 && x.milieu >= 40 && x.milieu <= 52 && x.basEtapes > x.vu.bas + 6, JSON.stringify(x && [x.vu, x.milieu, x.basEtapes]));
    ok('le rechargement qui suit la preuve ne dit pas au serveur que l’app a quitté l’écran (avec le délai « Tout de suite », il reverrouillerait : Face ID en boucle)', !E.caches, String(E.caches || 0));
    const encore = !!(await lu(p));
    const parti = await p.waitForFunction(() => !document.getElementById('verrou-ecran'), null, {timeout: 9000}).then(() => true, () => false);
    ok('il reste tant qu’aucune donnée n’est lue, puis s’efface sur l’app (« Bienvenue. », fondu) ; l’app est dessous, entière', encore && parti && await p.evaluate(() => !!document.getElementById('tabs') && !document.getElementById('porte-ecran')), JSON.stringify([encore, parti]));
    await p.reload(); await p.waitForTimeout(1500);
    ok('un simple rechargement, session ouverte dans l’app : aucun écran d’accueil ne revient', !(await lu(p)) && !(await p.evaluate(() => window.__vu)));
    await ctx.close();
    /* 5. lancement, la session est encore ouverte côté serveur (revenu avant le délai) : connexion, lecture, app ; jamais Face ID */
    Object.assign(E, {ouvert: true, donneesMs: 900, lentMs: 300, appels: []});
    ({ctx, p} = await neuf()); await p.goto(base + '/?serveur', {waitUntil: 'commit'}); await etat(p, 'lien', 5000); const c5 = await etat(p, 'charge', 6000); x = await lu(p);
    const parti5 = await p.waitForFunction(() => !document.getElementById('verrou-ecran'), null, {timeout: 9000}).then(() => true, () => false);
    ok('lancement, session encore ouverte : « connexion », puis « Lecture de tes données… » (Identité : session ouverte), puis l’app ; Face ID n’est jamais demandé', c5 && x && /fait Identité session ouverte \| (cours Version vérification…|fait Version 0\.105\.0) \| cours Données (lecture…|\d+ lues?)/.test(x.etapes) && parti5 && await p.evaluate(() => window.__passkey) === 0, JSON.stringify(x && x.etapes));
    await ctx.close();
    /* 6. le serveur ne répond pas : trois essais, puis c'est dit, avec « Réessayer » */
    Object.assign(E, {ouvert: false, lentMs: 0, panne: true, appels: []});
    ({ctx, p} = await neuf()); await p.goto(base + '/?serveur'); const inj = await etat(p, 'injoignable', 15000); await p.waitForTimeout(600); x = await lu(p);   /* le bouton arrive en fondu */
    const essais = E.appels.filter((a) => a === '/api/verrou/retour').length;
    ok('serveur injoignable : trois essais (le navigateur en refait parfois un de lui-même), puis « Le serveur ne répond pas », Serveur en échec, un bouton « Réessayer » juste sous les étapes, le bloc au milieu ; Face ID n’est pas demandé', inj && essais >= 3 && essais <= 6 && x.titre === 'Le serveur ne répond pas' && /^rate Serveur ne répond pas/.test(x.etapes) && x.bouton === 'Réessayer' && x.basBouton !== null && x.basBouton <= 82 && x.milieu >= 40 && x.milieu <= 52 && x.passkey === 0, JSON.stringify([essais, x]));
    E.panne = false; await p.click('#verrou-ouvrir'); const rep = await etat(p, 'scan', 9000);
    ok('« Réessayer » recharge la page : le serveur revenu, l’écran reprend (Face ID)', rep);
    await ctx.close();
    /* 7. verrou éteint : aucun écran ; verrou allumé depuis un autre appareil (pas encore connu ici) : l'écran vient à la première réponse */
    Object.assign(E, {actif: false, ouvert: false, appels: []});
    ({ctx, p} = await neuf({drapeau: false})); await p.goto(base + '/?serveur'); await p.waitForTimeout(1800);
    ok('verrou éteint : aucun écran d’accueil, l’app s’ouvre directement', !(await lu(p)) && await p.evaluate(() => !window.__vu && !!document.getElementById('tabs')));
    await ctx.close();
    Object.assign(E, {actif: true, ouvert: false});
    ({ctx, p} = await neuf({drapeau: false})); await p.goto(base + '/?serveur'); const tard = await etat(p, 'scan', 9000);
    ok('verrou actif mais pas encore connu de ce téléphone : l’écran vient dès la première réponse du serveur', tard);
    await ctx.close();
    /* 8. appareil pas relié : la porte, le même visage, au milieu ; le clavier ouvert (l'écran visible rétrécit), tout le formulaire reste visible */
    ({ctx, p} = await neuf({relie: false, drapeau: false, w: 390, h: 844})); await p.goto(base + '/?serveur'); await p.waitForSelector('#porte-ecran', {timeout: 8000}); await p.waitForTimeout(900); x = await lu(p, 'porte-ecran');
    ok('appareil pas relié : la porte a le même visage (marque, globe, salut), le bloc au milieu de l’écran', x && x.globe && x.titre === 'Cet appareil n’est pas relié à JARVIS' && x.bouton === 'Relier cet appareil' && x.basForm !== null && x.basForm <= 90 && x.haut >= 34 && !(await p.evaluate(() => document.getElementById('verrou-ecran'))), JSON.stringify(x && [x.titre, x.basForm, x.haut, x.globe]));
    await p.setViewportSize({width: 390, height: 508}); await p.waitForTimeout(900); x = await lu(p, 'porte-ecran');   /* 844 moins un clavier de 336 points */
    ok('clavier ouvert : le globe rapetisse, le champ du code et le bouton « Relier » restent au-dessus du clavier', x && x.basBouton !== null && x.basBouton <= 100 && x.haut >= 34, JSON.stringify(x && [x.basBouton, x.basForm, x.haut]));
    await ctx.close();
    /* 9. 0.106.0 : une version plus récente. Rien n'est demandé avant la preuve ; après, l'écran reste et la propose ; « Plus tard » ouvre l'app */
    const dlg = (p) => p.evaluate(() => { const m = document.getElementById('maj'); return !!m && !m.hidden; });
    Object.assign(E, {actif: true, ouvert: false, donneesMs: 300, lentMs: 0, panne: false, appels: [], maj: {dispo: true, version: '0.106.0', nouveautes: 3}, majMs: 0, commit: 'aaa', majs: 0});
    ({ctx, p} = await neuf({passkey: 'oui', w: 390, h: 844})); await p.goto(base + '/?serveur'); await etat(p, 'scan'); x = await lu(p);
    const avantPreuve = E.appels.indexOf('/api/maj') < 0 || E.appels.indexOf('/api/maj') > E.appels.indexOf('/api/verrou/ouvrir');
    const mj = await etat(p, 'maj', 15000); await p.waitForTimeout(1500); x = await lu(p);
    ok('version plus récente : après Face ID, l’écran reste (les données sont pourtant lues) sur « Nouvelle version disponible », Version « 0.106.0 disponible », boutons « Mettre à jour » et « Plus tard » ; rien n’est installé sans son toucher',
      mj && x && x.etat === 'maj' && x.titre === 'Nouvelle version disponible' && /attend Version 0\.106\.0 disponible/.test(x.etapes) && x.bouton === 'Mettre à jour' && await p.evaluate(() => getComputedStyle(document.getElementById('verrou-tard')).display !== 'none') && E.majs === 0 && x.basBouton <= 88, JSON.stringify(x && [x.etat, x.titre, x.etapes, x.bouton, x.basBouton, E.majs]));
    ok('la question sur la version ne part jamais avant la preuve (verrouillé, le serveur ne répond à rien), et la feuille de l’app ne la pose pas en double sous l’écran', avantPreuve && !(await dlg(p)), JSON.stringify([avantPreuve, E.appels.filter((a) => /maj|ouvrir/.test(a))]));
    for (const [w, h, nom] of [[375, 667, 'petit iPhone'], [390, 844, 'iPhone']]) { await p.setViewportSize({width: w, height: h}); await p.waitForTimeout(800); const y = await lu(p), bt = await p.evaluate(() => Math.round(document.getElementById('verrou-tard').getBoundingClientRect().bottom / innerHeight * 1000) / 10);
      ok('la proposition tient à l’écran (' + nom + ') : le globe dégagé de la barre d’état, « Plus tard » au-dessus du pied', y.haut >= 34 && bt <= 97, JSON.stringify([y.haut, bt])); }
    await p.click('#verrou-tard'); const parti9 = await p.waitForFunction(() => !document.getElementById('verrou-ecran'), null, {timeout: 6000}).then(() => true, () => false); await p.waitForTimeout(2600);
    ok('« Plus tard » : l’écran s’efface sur l’app, rien n’est installé, et l’app ne repose pas la question à ce lancement', parti9 && E.majs === 0 && !(await dlg(p)) && await p.evaluate(() => !!document.getElementById('tabs')), JSON.stringify([parti9, E.majs]));
    await ctx.close();
    /* 10. « Mettre à jour » : installation, redémarrage, rechargement ; le même écran reprend et s'efface ; Face ID n'est pas redemandé */
    Object.assign(E, {ouvert: false, appels: [], maj: {dispo: true, version: '0.106.0', nouveautes: 3}, commit: 'aaa', majs: 0});
    ({ctx, p} = await neuf({passkey: 'oui'})); await p.goto(base + '/?serveur'); await etat(p, 'maj', 15000); await p.waitForTimeout(700); await p.click('#verrou-ouvrir');
    const mc = await etat(p, 'majcours', 3000); await p.waitForTimeout(450); x = await lu(p);   /* le bouton part en fondu */
    ok('« Mettre à jour » : « Mise à jour en cours… », Version en cours (installation… puis redémarrage…), plus aucun bouton', mc && x.titre === 'Mise à jour en cours…' && /cours Version (installation|redémarrage)…/.test(x.etapes) && x.basBouton === null && await p.evaluate(() => getComputedStyle(document.getElementById('verrou-tard')).display === 'none'), JSON.stringify(x && [x.titre, x.etapes, x.basBouton]));
    const rech = await p.waitForFunction(() => { const e = document.getElementById('verrou-ecran'); return !!e && e.dataset.etat === 'charge' && window.__passkey === 0; }, null, {timeout: 20000}).then(() => true, () => false); x = await lu(p);
    const parti10 = await p.waitForFunction(() => !document.getElementById('verrou-ecran'), null, {timeout: 9000}).then(() => true, () => false); await p.waitForTimeout(2200);
    ok('le nouveau serveur répond : la page se recharge, le même écran reprend à « Lecture de tes données… » (posé au milieu, sans saut), puis l’app ; une seule installation, Face ID pas redemandé, plus de question', rech && x && x.vu && x.vu.etat === 'charge' && x.vu.bas > 60 && parti10 && E.majs === 1 && !(await dlg(p)) && await p.evaluate(() => window.__passkey) === 0, JSON.stringify([rech, x && x.vu, parti10, E.majs]));
    await ctx.close();
    /* 11. le dépôt tarde à répondre : l'écran n'attend pas la version plus de 2 secondes ; la question se pose alors dans l'app, comme avant */
    Object.assign(E, {ouvert: true, donneesMs: 200, appels: [], maj: {dispo: true, version: '0.106.0', nouveautes: 3}, majMs: 4500, commit: 'aaa', majs: 0});
    ({ctx, p} = await neuf()); const t11 = Date.now(); await p.goto(base + '/?serveur', {waitUntil: 'commit'}); await etat(p, 'charge', 8000); const tc = Date.now();
    const parti11 = await p.waitForFunction(() => !document.getElementById('verrou-ecran'), null, {timeout: 9000}).then(() => true, () => false), dur = Date.now() - tc;
    const tardive = await p.waitForFunction(() => { const m = document.getElementById('maj'); return !!m && !m.hidden; }, null, {timeout: 12000}).then(() => true, () => false);
    ok('la réponse sur la version tarde (4,5 s) : l’écran ne l’attend pas (il s’efface dès les données lues, en 4,4 s au plus), et la question est posée ensuite dans l’app', parti11 && dur < 4400 && tardive, JSON.stringify([parti11, dur, tardive, Date.now() - t11]));
    await ctx.close();
    /* 12. 0.107.0 : préchargé. L'écran ne part plus à la première donnée : il attend que les demandes du lancement soient toutes revenues */
    Object.assign(E, {actif: true, ouvert: true, donneesMs: 120, lentMs: 0, appels: [], maj: {dispo: false}, majMs: 0, vol: 0, rendues: 0});   /* une trentaine de demandes en vagues : 1,5 s environ, sous le plafond de 3 s */
    ({ctx, p} = await neuf()); await p.goto(base + '/?serveur', {waitUntil: 'commit'}); await etat(p, 'charge', 8000);
    const compte = await p.waitForFunction(() => { const e = document.getElementById('verrou-ecran'), s = e && e.querySelectorAll('.vx-etape span')[3]; return !!s && /^\d+ lues?$/.test(s.textContent) && s.textContent; }, null, {timeout: 6000}).then((h) => h.jsonValue(), () => '');
    const r1 = E.rendues; await p.waitForFunction(() => { const e = document.getElementById('verrou-ecran'); return !e || e.dataset.etat === 'pret'; }, null, {timeout: 9000}).catch(() => {}); const auDepart = {vol: E.vol, rendues: E.rendues};
    await p.waitForFunction(() => !document.getElementById('verrou-ecran'), null, {timeout: 4000}).catch(() => {}); await p.waitForTimeout(1200); const apres = E.rendues;
    ok('préchargé : l’étape Données compte ce qui est lu, l’écran reste après la première donnée, et quand il s’efface plus aucune demande du lancement n’est en vol (l’app est remplie dessous)', !!compte && auDepart.vol === 0 && auDepart.rendues > r1 && auDepart.rendues >= 5 && apres - auDepart.rendues <= 1, JSON.stringify([compte, r1, auDepart, apres]));
    await ctx.close();
    /* serveur lent (chaque donnée met 1,6 s, et elles s'enchaînent) : l'écran ne retient pas l'app plus de 3 secondes après la première donnée */
    Object.assign(E, {ouvert: true, donneesMs: 1600, appels: [], vol: 0, rendues: 0});
    ({ctx, p} = await neuf()); await p.goto(base + '/?serveur', {waitUntil: 'commit'}); await etat(p, 'charge', 8000);
    await p.waitForFunction(() => { const e = document.getElementById('verrou-ecran'), s = e && e.querySelectorAll('.vx-etape span')[3]; return !e || (!!s && /lue/.test(s.textContent)); }, null, {timeout: 9000}).catch(() => {}); const tl = Date.now();
    const parti12 = await p.waitForFunction(() => !document.getElementById('verrou-ecran'), null, {timeout: 9000}).then(() => true, () => false), d12 = Date.now() - tl;
    ok('serveur lent : l’écran ne retient pas l’app plus de 3 secondes après la première donnée lue (fondu compris : 4,2 s)', parti12 && d12 < 4200 && E.vol >= 0, JSON.stringify([parti12, d12, E.vol]));
    await ctx.close();
    /* 13. 0.111.0 (son choix du 28/11 : le sarcasme aussi dans les petits textes) : le mot de la fin (« Bienvenue. ») a ses variantes, une par
       jour ; coupé par le réglage `jarvis.humourEcrit` = 0. Les autres états (verrouillé, panne, version) ne changent pas. */
    Object.assign(E, {actif: true, ouvert: true, donneesMs: 120, lentMs: 0, appels: [], maj: {dispo: false}, majMs: 0, vol: 0, rendues: 0});
    const LISTE = ['Bienvenue.', 'Te revoilà. Essaie de ne rien casser.', 'Identité confirmée. Hélas, c’est bien toi.', 'Tout est prêt. J’ai fait le plus dur.'];
    const fin = async (coupe) => { const o = await neuf(); if (coupe) await o.ctx.addInitScript(() => { try { localStorage.setItem('jarvis.humourEcrit', '0'); } catch (e) { /* rien */ } });
      await o.p.goto(base + '/?serveur', {waitUntil: 'commit'}); await etat(o.p, 'charge', 8000);
      const vu = await o.p.waitForFunction(() => { const e = document.getElementById('verrou-ecran'); return e && e.dataset.etat === 'pret' ? e.querySelector('.vx-etat').textContent : !e ? '(parti)' : false; }, null, {timeout: 9000, polling: 50}).then((h) => h.jsonValue(), () => '');
      const dit = await o.p.evaluate(() => (window.JarvisServeur && window.JarvisServeur.bienvenue) || ''); await o.ctx.close(); return {vu, dit}; };
    const f1 = await fin(false), f2 = await fin(true);
    ok('0.111 : le mot de la fin de l’écran d’ouverture est une des variantes écrites d’avance (une par jour), et c’est bien lui qui s’affiche ; réglage coupé : « Bienvenue. » tout court', LISTE.includes(f1.dit) && (f1.vu === f1.dit || f1.vu === '(parti)') && f2.dit === 'Bienvenue.' && (f2.vu === 'Bienvenue.' || f2.vu === '(parti)'), JSON.stringify([f1, f2]));
  } catch (e) { ok('exception', false, (e && e.stack) || e); }
  await b.close(); srv.close();
  console.log(res.join('\n')); console.log(ko ? 'ÉCHECS : ' + ko + ' (' + res.length + ' vérifications)' : 'Tout passe (' + res.length + ' vérifications).');
  process.exit(ko ? 1 : 0);
});
