/* Fluidité des passages entre vues (30/11/2026, sa remarque : « des ralentissements en allant vers et depuis Espaces ») : processeur ralenti (FREIN=6 par défaut, comme un téléphone), images par seconde et trous entre deux images pendant chaque changement de vue. Hors du lanceur (une mesure dépend de la charge de la machine) : NODE_PATH=/opt/node-tools/node_modules node essais/jarvis-os-maquette/banc/fluide.cjs ; à lancer seul, avant et après une modification. */
const {chromium, devices} = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), FREIN = +(process.env.FREIN || 6);
(async () => { const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html')); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, {'content-type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.html') ? 'text/html' : 'application/octet-stream'}); r.end(d); } }); }).listen(0);
  const b = await chromium.launch(), ctx = await b.newContext({...devices['iPhone 15 Pro Max']}); await ctx.addInitScript((sc) => { let v = Object.assign({sansPile: true}, sc); Object.defineProperty(window, '__SCEN', {configurable: true, get: () => v, set: (x) => { v = Object.assign({}, x || {}, sc); }}); }, {grokOff: true});
  const p = await ctx.newPage(); await p.goto('http://127.0.0.1:' + srv.address().port + '/#accueil'); await p.waitForTimeout(3500);
  const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', {rate: FREIN});
  const trajet = ['espaces', 'cerveau', 'espaces', 'cerveau', 'espaces', 'travail', 'espaces', 'achats', 'espaces'];
  const res = await p.evaluate(async (trajet) => { const z = (ms) => new Promise((r) => setTimeout(r, ms)), out = [];
    for (const v of trajet) { await z(900); const ts = []; let go = true; const f = (t) => { ts.push(t); if (go) requestAnimationFrame(f); }; requestAnimationFrame(f);
      const t0 = performance.now(); location.hash = '#' + v; await z(1200); go = false; const gaps = ts.slice(1).map((t, i) => t - ts[i]);
      out.push([v, Math.round(ts.length / 1.2), Math.round(Math.max(...gaps)), gaps.filter((g) => g > 50).length, Math.round(gaps.filter((g) => g > 34).reduce((s, g) => s + g, 0))]); }
    return out; }, trajet);
  const m = (i) => Math.round(res.reduce((s, x) => s + x[i], 0) / res.length);
  console.log(res.map((x) => x[0].padEnd(9) + ' ' + String(x[1]).padStart(3) + ' img/s · trou max ' + String(x[2]).padStart(4) + ' ms · ' + x[3] + ' trous > 50 ms · ' + x[4] + ' ms perdus').join('\n'));
  console.log('MOYENNE   ' + m(1) + ' img/s · trou max moyen ' + m(2) + ' ms · ms perdus ' + m(4));
  await b.close(); srv.close(); })();
