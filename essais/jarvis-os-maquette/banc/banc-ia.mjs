/* Banc de Réglages › IA (0.201.0) : vrai serveur JARVIS, faux Claude, faux Codex, faux Antigravity, l'app dans Chromium (iPhone).
   Le moteur principal, la bascule qui vaut dès la question suivante (discussion de l'app sur ChatGPT, retour sur Claude), la connexion de
   ChatGPT (lien et code) et de Gemini (code collé), « Tester », un usage réglé, un garde-fou, l'écosystème, et les débordements de la carte.
   Lancer : NODE_PATH=/opt/node-tools/node_modules node essais/jarvis-os-maquette/banc/banc-ia.mjs  (captures dans $TMPDIR/jarvis-ia-banc/) */
import {spawn, execFileSync} from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import {createRequire} from 'node:module'; import {fileURLToPath} from 'node:url';
const require = createRequire(process.env.NODE_PATH ? path.join(process.env.NODE_PATH, 'x') : import.meta.url); const {chromium, devices} = require('playwright');
const HERE = path.dirname(fileURLToPath(import.meta.url)), SRV = path.join(HERE, '..', '..', '..', 'jarvis-os', 'server'), SH = path.join(os.tmpdir(), 'jarvis-ia-banc') + path.sep; fs.mkdirSync(SH, {recursive: true});
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'jarvis-ia-')), PORT = 20000 + Math.floor(Math.random() * 900), BASE = 'http://127.0.0.1:' + PORT, BIN = path.join(DATA, 'bin'), TRACE = path.join(DATA, 'trace.jsonl');
fs.mkdirSync(BIN);
for (const f of ['codex', 'agy']) { const b = path.join(BIN, f); fs.writeFileSync(b, '#!/bin/sh\nFAUX_MOTEUR=' + f + ' FAUX_MOTEUR_ATTENTE=4000 FAUX_MOTEUR_TRACE=' + JSON.stringify(TRACE) + ' exec ' + JSON.stringify(process.execPath) + ' ' + JSON.stringify(path.join(SRV, 'tests', 'fake-moteur.mjs')) + ' "$@"\n'); fs.chmodSync(b, 0o755); }
const traces = () => { try { return fs.readFileSync(TRACE, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
const env = {...process.env, PORT: String(PORT), JARVIS_DATA: DATA, CLAUDE_BIN: path.join(SRV, 'tests', 'fake-claude.mjs'), JARVIS_CODEX_BIN: path.join(BIN, 'codex'), JARVIS_AGY_BIN: path.join(BIN, 'agy'), JARVIS_IA_ECOSYSTEME: path.join(DATA, 'eco.json'), JARVIS_MEMOIRE_URL: 'http://127.0.0.1:9'};
const code = execFileSync(process.execPath, [SRV + '/server.mjs', 'pair'], {env}).toString().match(/: ([A-Z0-9]{4}-[A-Z0-9]{4})/)[1];
const srv = spawn(process.execPath, [SRV + '/server.mjs'], {env, stdio: ['ignore', 'pipe', 'pipe']}); await new Promise((r) => srv.stdout.once('data', r));
let srvErr = ''; srv.stderr.on('data', (d) => { srvErr = (srvErr + d).slice(-3000); });
const out = [], errs = []; const ok = (n, c, i) => out.push((c ? 'OK    ' : 'ÉCHEC ') + n + (i ? ' :: ' + i : ''));
const b = await chromium.launch(); const ctx = await b.newContext({...devices['iPhone 15 Pro']});
const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(e.message));
const carte = () => p.evaluate(() => (document.getElementById('ia-card') || {}).textContent || '');
const api = (u, body) => p.evaluate(async ([u, body]) => { const t = (JSON.parse(localStorage.getItem('jarvis.settings') || '{}') || {}).serverToken || ''; const r = await fetch(u, {method: body ? 'POST' : 'GET', headers: {'content-type': 'application/json', authorization: 'Bearer ' + t}, body: body ? JSON.stringify(body) : undefined}); return {s: r.status, j: await r.json().catch(() => null)}; }, [u, body]);
try {
  await p.goto(BASE + '/?serveur#reglages'); await p.waitForTimeout(2500);
  await p.fill('#porte-code', code); await p.tap('#porte-relier'); await p.waitForTimeout(4500);
  ok('iPhone relié', await p.evaluate(() => window.JarvisServeur.linked()));
  await p.evaluate(() => { location.hash = '#voir-reglages-ia'; }); await p.waitForTimeout(3500);
  ok('onglet « IA » et sa carte', await p.evaluate(() => !!document.querySelector('.set-tabs [data-o="ia"][aria-selected="true"]') && !!document.getElementById('ia-card') && !document.getElementById('ia-card').hidden));
  ok('les trois moteurs, Claude principal, états lus', /Claude/.test(await carte()) && /ChatGPT/.test(await carte()) && /Gemini/.test(await carte()) && await p.evaluate(() => document.querySelector('[role=radio][data-moteur="claude"]').getAttribute('aria-checked') === 'true') && /Connecté \(par ChatGPT\)/.test(await carte()), (await carte()).slice(0, 300));
  await p.screenshot({path: SH + 'ia-1-principal.png', fullPage: false});
  /* la discussion de l'app, sur Claude d'abord */
  const q = (t) => api('/api/sample', {input: [{role: 'user', content: t}], tier: 'quick'});
  const r0 = await q('Bonjour'); ok('discussion de l’app : Claude répond (avant la bascule)', r0.s === 200 && !/ChatGPT/.test(r0.j.text), JSON.stringify(r0).slice(0, 160));
  await p.tap('[role=radio][data-moteur="codex"]'); await p.waitForTimeout(1200);
  ok('bascule sur ChatGPT : enregistrée et dite', await p.evaluate(() => document.querySelector('[role=radio][data-moteur="codex"]').getAttribute('aria-checked') === 'true') && /Moteur principal : ChatGPT : enregistré/.test(await carte()));
  const r1 = await q('Bonjour'); ok('la question suivante part chez ChatGPT, modèle du palier rapide', r1.s === 200 && /Réponse de ChatGPT \(gpt-6-luna\)/.test(r1.j.text), JSON.stringify(r1).slice(0, 200));
  const t1 = traces().filter((x) => x.args && x.args[0] === 'exec').pop();
  ok('ChatGPT : consigne de la page en tête, lecture seule, sans outil MCP', t1 && t1.texte.startsWith('[Consignes de JARVIS') && t1.args[t1.args.indexOf('-s') + 1] === 'read-only' && !t1.args.some((x) => /enabled_tools/.test(x)));
  const eco = JSON.parse(fs.readFileSync(path.join(DATA, 'eco.json'), 'utf8'));
  ok('écosystème : le fichier commun suit ChatGPT (Hermes, mémoire, Panier), sans secret', eco.outils.hermes.fournisseur === 'codex' && eco.outils.panier.fournisseur === 'codex' && !/jvf_|sk-/.test(JSON.stringify(eco)));
  /* un usage réglé : la discussion de l'app sur Gemini, palier profond, effort extra */
  await p.evaluate(() => { const d = document.querySelector('.ia-usages'); d.open = true; d.dispatchEvent(new Event('toggle')); }); await p.waitForTimeout(300);
  await p.selectOption('.ia-usage[data-usage="page"] select[aria-label^="Moteur"]', 'agy'); await p.waitForTimeout(900);
  await p.selectOption('.ia-usage[data-usage="page"] select[aria-label^="Palier"]', 'profond'); await p.waitForTimeout(900);
  await p.selectOption('.ia-usage[data-usage="page"] select[aria-label^="Effort"]', 'extra'); await p.waitForTimeout(900);
  const r2 = await q('Et maintenant ?'); ok('usage réglé : la discussion de l’app chez Gemini, modèle profond, effort extra', r2.s === 200 && /Réponse de Gemini \(gemini-4-neon, extra\)/.test(r2.j.text), JSON.stringify(r2).slice(0, 200));
  ok('les autres usages restent sur le moteur principal', (await api('/api/moteurs?statuts=0')).j.choix.usages.mission === undefined);
  await p.evaluate(() => document.querySelector('.ia-usage[data-usage="page"]').scrollIntoView({block: 'center'})); await p.screenshot({path: SH + 'ia-2-usages.png', fullPage: false});
  /* un garde-fou réglé depuis l'écran */
  await p.evaluate(() => { const d = document.querySelector('.ia-gardes'); d.open = true; d.dispatchEvent(new Event('toggle')); }); await p.waitForTimeout(300);
  ok('garde-fou sans équivalent : « Traduit » grisé', await p.evaluate(() => document.querySelector('.ia-garde[data-garde="codex-budget"] option[value="traduit"]').disabled));
  await p.selectOption('.ia-garde[data-garde="codex-outils"] select', 'consigne'); await p.waitForTimeout(900);
  ok('garde-fou réglé : enregistré', (await api('/api/moteurs?statuts=0')).j.choix.gardes.codex.outils === 'consigne');
  /* 0.202.0 : le relais, choisi sous le moteur principal (le principal lui-même grisé) */
  ok('relais : proposé, le moteur principal grisé', await p.evaluate(() => { const s = document.getElementById('ia-relais'); return !!s && s.querySelector('option[value="codex"]').disabled && !s.querySelector('option[value="claude"]').disabled; }));
  await p.selectOption('#ia-relais', 'claude'); await p.waitForTimeout(900);
  ok('relais : enregistré', (await api('/api/moteurs?statuts=0')).j.choix.relais === 'claude');
  /* connexion de ChatGPT : le lien et le code */
  await p.evaluate(() => { const d = document.querySelector('.ia-moteur[data-moteur="codex"]'); d.open = true; d.dispatchEvent(new Event('toggle')); });
  await p.tap('.ia-moteur[data-moteur="codex"] [data-geste="connecter"]'); await p.waitForTimeout(2500);
  ok('connexion ChatGPT : le lien et le code à saisir', await p.evaluate(() => { const z = document.querySelector('.ia-moteur[data-moteur="codex"] .ia-connexion'); return !!z && /auth\.openai\.example/.test(z.textContent) && /ABCD-12345/.test(z.textContent); }));
  await p.screenshot({path: SH + 'ia-3-connexion-chatgpt.png', fullPage: false});
  await p.waitForTimeout(6500);
  ok('connexion ChatGPT : finie, connectée pour tout le serveur', /Connecté pour tout le serveur/.test(await p.evaluate(() => (document.querySelector('.ia-moteur[data-moteur="codex"]') || {}).textContent || '')));
  /* connexion de Gemini : le code collé */
  await p.evaluate(() => { const d = document.querySelector('.ia-moteur[data-moteur="agy"]'); d.open = true; d.dispatchEvent(new Event('toggle')); });
  await p.tap('.ia-moteur[data-moteur="agy"] [data-geste="connecter"]'); await p.waitForTimeout(2500);
  ok('connexion Gemini : le lien, puis un champ pour le code', await p.evaluate(() => !!document.querySelector('.ia-moteur[data-moteur="agy"] .ia-connexion input')));
  await p.fill('.ia-moteur[data-moteur="agy"] .ia-connexion input', 'BON-CODE'); await p.tap('.ia-moteur[data-moteur="agy"] .ia-connexion button'); await p.waitForTimeout(4500);
  ok('connexion Gemini : code transmis au programme, jamais gardé', traces().some((x) => x.codeColle === 'BON-CODE') && !fs.readFileSync(path.join(DATA, 'moteurs.json'), 'utf8').includes('BON-CODE') && !fs.readFileSync(path.join(DATA, 'state.json'), 'utf8').includes('BON-CODE'));
  /* « Tester » */
  await p.tap('.ia-moteur[data-moteur="agy"] [data-geste="tester"]'); await p.waitForTimeout(2500);
  ok('« Tester » Gemini : il répond', /Répond \(« Réponse de Gemini/.test(await p.evaluate(() => document.querySelector('.ia-moteur[data-moteur="agy"]').textContent)));
  /* ce que la commande root a fait, relu par JARVIS et montré en face de chaque outil */
  fs.writeFileSync(path.join(DATA, 'etat.json'), JSON.stringify({at: 1, outils: {openbot: {fournisseur: 'codex', ok: false, connecte: '?', compte: '', message: 'À choisir dans l’app OpenBot.'}, memoire: {fournisseur: 'codex', ok: true, connecte: '0', compte: 'memoire', message: 'Passée sur openai-codex.'}}}));
  fs.writeFileSync(path.join(DATA, 'partage.json'), JSON.stringify({at: 1, claude: {ok: true, message: 'Jeton partagé.'}, codex: {ok: true, comptes: ['jarvis', 'memoire'], message: 'Partagée : jarvis, memoire.'}}));
  await p.evaluate(() => { const d = document.querySelector('.ia-eco'); d.open = true; d.dispatchEvent(new Event('toggle')); }); await p.waitForTimeout(300);
  await p.selectOption('.ia-eco-l[data-outil="openbot"] select', 'codex'); await p.waitForTimeout(1200);
  ok('état de la commande root : montré en face de l’outil (fait ; la connexion de JARVIS partagée, 0.201.1)', await p.evaluate(() => { const m = document.querySelector('.ia-eco-l[data-outil="memoire"] .ia-eco-fait'), o = document.querySelector('.ia-eco-l[data-outil="openbot"] .ia-eco-fait'); return !!m && /Connexion partagée par ton assistant/.test(m.textContent) && !!o && /app OpenBot/.test(o.textContent); }));
  /* l'écosystème : Nod ne peut pas Gemini, Hermes non plus */
  await p.evaluate(() => { const d = document.querySelector('.ia-eco'); d.open = true; d.dispatchEvent(new Event('toggle')); }); await p.waitForTimeout(300);
  ok('écosystème : Gemini grisé pour Hermes et Nod', await p.evaluate(() => ['hermes', 'nod'].every((k) => document.querySelector('.ia-eco-l[data-outil="' + k + '"] option[value="agy"]').disabled)));
  await p.selectOption('.ia-eco-l[data-outil="memoire"] select', 'garde'); await p.waitForTimeout(900);
  ok('écosystème : la mémoire ne bouge plus', JSON.parse(fs.readFileSync(path.join(DATA, 'eco.json'), 'utf8')).outils.memoire.garde === true);
  /* débordements : rien ne dépasse la largeur de l'écran, cartes ouvertes */
  await p.evaluate(() => document.querySelectorAll('#ia-card details').forEach((d) => { d.open = true; }));
  const deb = await p.evaluate(() => { const W = document.documentElement.clientWidth; return [...document.querySelectorAll('#ia-card *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > W + 1 || r.left < -1); }).map((e) => e.tagName + '.' + e.className).slice(0, 5); });
  ok('rien ne déborde (carte entière ouverte, iPhone 15 Pro)', !deb.length, deb.join(' '));
  await p.evaluate(() => document.querySelector('.ia-garde[data-garde="codex-relecture"]').scrollIntoView({block: 'center'})); await p.screenshot({path: SH + 'ia-4-gardes.png'});
  await p.evaluate(() => document.querySelector('.ia-eco-l[data-outil="nod"]').scrollIntoView({block: 'center'})); await p.screenshot({path: SH + 'ia-5-ecosysteme.png'});
  /* retour sur Claude : la question suivante repart chez lui */
  await api('/api/moteurs', {choix: {actif: 'claude', usages: {}}});
  const r3 = await q('Et là ?'); ok('retour sur Claude : la question suivante repart chez lui', r3.s === 200 && !/ChatGPT|Gemini/.test(r3.j.text), JSON.stringify(r3).slice(0, 160));
  ok('aucune erreur de la page', !errs.length, errs.join(' | ').slice(0, 300));
} catch (e) { ok('déroulé', false, String(e && e.stack || e).slice(0, 400)); }
await b.close(); srv.kill();
const f = out.filter((l) => l.startsWith('ÉCHEC')).length;
console.log(out.join('\n') + '\n' + (f ? f + ' ÉCHEC(S)' : 'TOUT VERT') + ' — ' + out.length + ' contrôles · captures : ' + SH + (f && srvErr ? '\n--- serveur ---\n' + srvErr : ''));
fs.rmSync(DATA, {recursive: true, force: true});
process.exit(f ? 1 : 0);
