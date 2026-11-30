/* Où part le temps pendant un changement de vue (30/11/2026) : profil du processeur, temps propre par fonction. NODE_PATH=/opt/node-tools/node_modules node essais/jarvis-os-maquette/banc/profil.cjs */
const {chromium, devices} = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
(async () => { const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html')); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, {'content-type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.html') ? 'text/html' : 'application/octet-stream'}); r.end(d); } }); }).listen(0);
  const b = await chromium.launch(), ctx = await b.newContext({...devices['iPhone 15 Pro Max']}); await ctx.addInitScript((sc) => { let v = Object.assign({sansPile: true}, sc); Object.defineProperty(window, '__SCEN', {configurable: true, get: () => v, set: (x) => { v = Object.assign({}, x || {}, sc); }}); }, {grokOff: true});
  const p = await ctx.newPage(); await p.goto('http://127.0.0.1:' + srv.address().port + '/#accueil'); await p.waitForTimeout(3500);
  const cdp = await ctx.newCDPSession(p); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', {interval: 200});
  for (const [de, vers] of [['espaces', 'cerveau'], ['cerveau', 'espaces'], ['espaces', 'achats'], ['accueil', 'espaces']]) {
    await p.evaluate((v) => { location.hash = '#' + v; }, de); await p.waitForTimeout(1500);
    await cdp.send('Profiler.start'); await p.evaluate((v) => { location.hash = '#' + v; }, vers); await p.waitForTimeout(700); const {profile} = await cdp.send('Profiler.stop');
    const dt = profile.timeDeltas, self = new Map(); profile.samples.forEach((id, i) => self.set(id, (self.get(id) || 0) + (dt[i] || 0)));
    const par = new Map(); let total = 0; for (const n of profile.nodes) { const t = (self.get(n.id) || 0) / 1000; const f = n.callFrame; if (/^\((idle|program|garbage collector)\)$/.test(f.functionName)) { if (f.functionName !== '(idle)') par.set(f.functionName, (par.get(f.functionName) || 0) + t); continue; } const k = (f.functionName || '(anonyme)') + ' @' + (f.url.split('/').pop() || 'natif') + ':' + (f.lineNumber + 1); par.set(k, (par.get(k) || 0) + t); total += t; }
    console.log('== ' + de + ' → ' + vers + ' : ' + Math.round(total) + ' ms de script en 700 ms'); console.log([...par].sort((a, b) => b[1] - a[1]).slice(0, 9).map(([k, t]) => '   ' + t.toFixed(1).padStart(6) + ' ms  ' + k).join('\n')); }
  await b.close(); srv.close(); })();
