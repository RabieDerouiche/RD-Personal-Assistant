/* Banc des moteurs d'IA (0.201.0) : node jarvis-os/server/tests/moteurs.test.mjs
   Le choix (global, par usage, paliers, efforts, garde-fous, écosystème), la traduction des appels pour Codex et Antigravity, la lecture
   de leurs événements, les erreurs dites en français, la connexion par lien et code, la clé d'API facultative. Faux programmes seulement. */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createMoteurs, refusDurable, valider, resoudre, argsCodex, argsAgy, outilsJarvis, effortPour, palierDe, lecteur, amical, IDS, USAGES} from '../moteurs.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const results = []; let fails = 0;
const ok = (name, cond, info) => { results.push((cond ? 'OK   ' : 'ÉCHEC') + ' ' + name + (info ? ' :: ' + info : '')); if (!cond) fails++; };

const D = fs.mkdtempSync(path.join(os.tmpdir(), 'moteurs-')), BIN = path.join(D, 'bin'), TRACE = path.join(D, 'trace.jsonl');
fs.mkdirSync(BIN);
for (const f of ['codex', 'agy']) { const b = path.join(BIN, f); fs.writeFileSync(b, '#!/bin/sh\nFAUX_MOTEUR=' + f + ' exec ' + JSON.stringify(process.execPath) + ' ' + JSON.stringify(path.join(HERE, 'fake-moteur.mjs')) + ' "$@"\n'); fs.chmodSync(b, 0o755); }
const traces = () => { try { return fs.readFileSync(TRACE, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
const ENV = {};
const envDe = () => ({PATH: process.env.PATH, HOME: D, FAUX_MOTEUR_TRACE: TRACE, ...ENV});

/* ---------- le choix ---------- */
const c0 = valider(null);
ok('par défaut : tout chez Claude, rien ne change', c0.actif === 'claude' && Object.keys(c0.usages).length === 0);
ok('par défaut chez Claude, l’appel garde son modèle et son effort exacts', JSON.stringify(resoudre(c0, 'mission', {model: 'sonnet', effort: 'high'})) === JSON.stringify({fournisseur: 'claude', modele: 'sonnet', effort: 'high', palier: 'equilibre'}));
const c1 = valider({actif: 'codex', usages: {chat: {fournisseur: 'agy', effort: 'extra'}, tour: {palier: 'profond', effort: 'ultra'}, bidon: {fournisseur: 'codex'}, mission: {fournisseur: 'pirate'}}});
ok('valider : un usage ou un moteur inconnus sont écartés', !c1.usages.bidon && !c1.usages.mission);
ok('global ChatGPT : le palier de l’appel donne le modèle de ChatGPT', resoudre(c1, 'siri', {model: 'haiku', effort: 'low'}).modele === 'gpt-6-luna' && resoudre(c1, 'idees', {model: 'opus'}).modele === 'gpt-6.3-astra');
ok('exception par usage : la discussion sur Gemini, effort « extra »', (({fournisseur, effort}) => fournisseur === 'agy' && effort === 'extra')(resoudre(c1, 'chat', {model: 'sonnet', effort: 'low'})));
ok('un palier et un effort imposés pour un usage', (({modele, effort}) => modele === 'gpt-6.3-astra' && effort === 'ultra')(resoudre(c1, 'tour', {model: 'haiku', effort: 'low'})));
ok('effort : traduit pour Antigravity (max → extra), inconnu écarté', effortPour('agy', 'max') === 'extra' && effortPour('claude', 'ultra') === 'max' && effortPour('codex', 'bizarre') === '' && effortPour('agy', 'xhigh') === 'extra');
ok('palier d’un modèle de Claude', palierDe('claude-haiku-5-5') === 'rapide' && palierDe('opus') === 'profond' && palierDe('claude-fable-5-2') === 'profond' && palierDe('sonnet') === 'equilibre');
const c2 = valider({usages: {chat: {fournisseur: 'agy', effort: 'ultra'}}});
ok('valider : un effort que le moteur de l’usage ne connaît pas est refusé', !c2.usages.chat.effort);
const c3 = valider({gardes: {codex: {budget: 'traduit', outils: 'aucun'}, agy: {relecture: 'consigne'}}, ecosysteme: {hermes: 'agy', memoire: 'garde', nod: 'agy'}});
ok('garde-fous : « traduit » refusé sans équivalent, les autres modes gardés', c3.gardes.codex.budget === 'consigne' && c3.gardes.codex.outils === 'aucun' && c3.gardes.agy.relecture === 'consigne');
ok('écosystème : ni Hermes ni Nod ne peuvent Gemini', c3.ecosysteme.hermes === 'suit' && c3.ecosysteme.nod === 'suit' && c3.ecosysteme.memoire === 'garde');
ok('valider : un modèle libre est nettoyé', valider({paliers: {codex: {rapide: 'gpt-7"; rm -rf /'}}}).paliers.codex.rapide === 'gpt-7 rm -rf /');
ok('tous les usages ont un nom', Object.keys(USAGES).length >= 18 && IDS.join() === 'claude,codex,agy');

/* ---------- traduction ---------- */
const allow = ['WebSearch', 'WebFetch', 'Read', 'mcp__claude_ai_Gmail__search_threads', 'mcp__claude_ai_Gmail__create_draft', 'mcp__claude_ai_Google_Calendar__list_events', 'mcp__claude_ai_JARVIS__jarvis_pilotage_lire'];
ok('outils de Claude → outils du MCP de JARVIS', outilsJarvis(allow).sort().join() === 'agenda_libre,agenda_lire,gmail_brouillon,gmail_chercher,gmail_lire,pilotage_lire,web_rechercher');
ok('sans connecteur, aucun outil', outilsJarvis(['Read', 'Glob']).length === 0);
const a1 = argsCodex({modele: 'gpt-6.2-sol', effort: 'high', ecrire: false, web: true, mcp: {url: 'http://127.0.0.1:8787/mcp', env: 'JARVIS_MCP_JETON', outils: ['gmail_lire']}, hook: '/usr/bin/node "/g.mjs" chat'});
ok('codex : exec --json, lecture seule, jamais d’approbation, modèle, effort', a1[0] === 'exec' && a1.includes('--json') && a1[a1.indexOf('-s') + 1] === 'read-only' && a1.includes('approval_policy="never"') && a1[a1.indexOf('-m') + 1] === 'gpt-6.2-sol' && a1.includes('model_reasoning_effort="high"') && a1[a1.length - 1] === '-');
ok('codex : MCP de JARVIS par variable (le jeton n’est jamais dans les arguments), outils filtrés, crochet', a1.includes('mcp_servers.jarvis.bearer_token_env_var="JARVIS_MCP_JETON"') && a1.includes('mcp_servers.jarvis.enabled_tools=["gmail_lire"]') && a1.some((x) => x.startsWith('hooks.PreToolUse=')) && a1.includes('web_search="live"'));
const a2 = argsCodex({resume: 'th-1', ecrire: true});
ok('codex : reprise et écriture dans le dossier', a2.slice(0, 3).join(' ') === 'exec resume th-1' && a2[a2.indexOf('-s') + 1] === 'workspace-write' && a2.includes('web_search="disabled"'));
ok('agy : -p stream-json, modèle, effort, conversation', argsAgy({modele: 'gemini-4-neon', effort: 'high', resume: 'c1'}).join(' ') === '-p --output-format stream-json --model gemini-4-neon --effort high --conversation c1');

/* ---------- lecture des événements ---------- */
const deltas = [], vus = [];
const L = lecteur('codex', {onDelta: (t) => deltas.push(t), onTool: (n) => vus.push(n)});
['{"type":"thread.started","thread_id":"th-9"}', '{"type":"item.started","item":{"type":"mcp_tool_call","tool":"gmail_lire"}}', '{"type":"item.started","item":{"type":"web_search","query":"x"}}',
  '{"type":"item.completed","item":{"type":"agent_message","text":"Bonjour"}}', 'pas du json', '{"type":"turn.completed","usage":{"input_tokens":10,"cached_input_tokens":4,"output_tokens":3,"reasoning_output_tokens":2}}'].forEach(L.ligne);
const e1 = L.etat();
ok('codex : texte, session, outils, jetons (raisonnement compté en sortie)', e1.text === 'Bonjour' && e1.sessionId === 'th-9' && vus.join() === 'mcp__jarvis__gmail_lire,WebSearch' && e1.usage.output_tokens === 5 && e1.usage.cache_read_input_tokens === 4 && deltas.length === 1);
const L2 = lecteur('agy', {});
['{"type":"init","conversation_id":"cv-1"}', '{"type":"step_update","step":{"type":"message","delta":"Sa"}}', '{"type":"step_update","step":{"type":"message","delta":"lut"}}', '{"type":"result","status":"success","response":"Salut !","usage":{"inputTokens":5,"outputTokens":2}}'].forEach(L2.ligne);
ok('agy : le texte au fil de l’eau, puis la réponse finale', L2.etat().text === 'Salut !' && L2.etat().sessionId === 'cv-1' && L2.etat().usage.output_tokens === 2);
ok('erreurs en français', /pas connecté.*Réglages › IA › ChatGPT/.test(amical('codex', '401 Unauthorized')) && /Limite de ton google ai pro/i.test(amical('agy', 'Five Hour Limit reached')) && /ne connaît pas ce modèle/.test(amical('codex', 'unknown model: x')));

/* ---------- le module, avec les faux programmes ---------- */
let signal = null;
const M = createMoteurs({dir: D, bins: {codex: path.join(BIN, 'codex'), agy: path.join(BIN, 'agy'), claude: path.join(HERE, 'fake-claude.mjs')}, envDe, garde: '/usr/bin/node "/garde.mjs"',
  mcp: () => ({url: 'http://127.0.0.1:9/mcp', jeton: 'jvf_secret'}), ecosysteme: (x) => { signal = x; }});
ok('premier lancement : Claude partout', M.resoudre('chat', {model: 'sonnet'}).fournisseur === 'claude');
M.changer({actif: 'codex', ecosysteme: {hermes: 'suit', memoire: 'suit', nod: 'suit', panier: 'garde'}});
const eco = JSON.parse(fs.readFileSync(path.join(D, 'ia-ecosysteme.json'), 'utf8'));
ok('le choix est gardé (0600) et le fichier de l’écosystème est écrit, sans secret', (fs.statSync(path.join(D, 'moteurs.json')).mode & 0o777) === 0o600 && eco.outils.hermes.fournisseur === 'codex' && eco.outils.nod.fournisseur === 'codex' && eco.outils.panier.garde === true && !JSON.stringify(eco).includes('jvf_'));
ok('la commande root est prévenue', signal && signal.outils.memoire.fournisseur === 'codex');
const M2 = createMoteurs({dir: D, bins: {}, envDe});
ok('relu au redémarrage', M2.choix().actif === 'codex');

const r1 = await M.lancer({fournisseur: 'codex', modele: 'gpt-6.2-sol', effort: 'high', prompt: '[Question]\nQuoi de neuf ?', system: 'Tu es JARVIS.', tools: {allow, deny: ['Bash', 'Write', 'Edit']}, cwd: path.join(D, 'work'), timeoutMs: 20000, kind: 'chat'});
const t1 = traces().pop();
ok('codex : réponse, session, outil vu', r1.ok && r1.text === 'Réponse de ChatGPT (gpt-6.2-sol)' && /^th-/.test(r1.sessionId) && r1.used.includes('mcp__jarvis__agenda_lire'), JSON.stringify(r1).slice(0, 200));
ok('codex : la consigne en tête de la demande, le jeton MCP par variable seulement', t1.texte.startsWith('[Consignes de JARVIS') && t1.texte.includes('Tu es JARVIS.') && t1.jeton === 'jvf_secret' && !t1.args.join(' ').includes('jvf_secret'));
ok('codex : lecture seule pour la discussion, outils filtrés, crochet du garde-fou', t1.args[t1.args.indexOf('-s') + 1] === 'read-only' && t1.args.some((x) => /enabled_tools=\[.*"gmail_lire"/.test(x)) && t1.args.some((x) => x.includes('/garde.mjs') && x.includes(' chat')));
const r1b = await M.lancer({fournisseur: 'codex', modele: 'gpt-6.2-sol', prompt: 'Demande précédente : suite', system: 'Tu es JARVIS.', resume: r1.sessionId, tools: {allow: [], deny: []}, cwd: path.join(D, 'work'), timeoutMs: 20000});
const t1b = traces().pop();
ok('codex : la reprise ne répète pas la consigne', r1b.ok && t1b.args[1] === 'resume' && t1b.args[2] === r1.sessionId && !t1b.texte.includes('[Consignes'));
M.changer({gardes: {codex: {outils: 'consigne', relecture: 'aucun', ecriture: 'consigne'}}});
await M.lancer({fournisseur: 'codex', modele: 'gpt-6-luna', prompt: 'x', system: 'S', tools: {allow, deny: []}, cwd: path.join(D, 'work'), timeoutMs: 20000});
const t2 = traces().pop();
ok('garde-fous réglés : sans filtre d’outils ni crochet, la règle écrite rappelée', !t2.args.some((x) => /enabled_tools|hooks\./.test(x)) && t2.texte.includes('Règles à tenir (sans garde-fou technique ici)') && t2.texte.includes('Seuls les outils prévus') && t2.args[t2.args.indexOf('-s') + 1] === 'workspace-write');
ENV.FAUX_MOTEUR_PANNE = 'limite';
const r3 = await M.lancer({fournisseur: 'codex', modele: 'gpt-6-luna', prompt: 'x', system: 'S', cwd: path.join(D, 'work'), timeoutMs: 20000});
ok('codex : la limite de l’abonnement, en français, le brut gardé pour l’heure de reprise', !r3.ok && /Limite de ton abonnement chatgpt/i.test(r3.error) && /usage limit/.test(r3.brut));
ENV.FAUX_MOTEUR_PANNE = '';

const r4 = await M.lancer({fournisseur: 'agy', modele: 'gemini-4-neon', effort: 'extra', prompt: 'Bonjour', system: 'Tu es JARVIS.', tools: {allow, deny: ['Write']}, cwd: path.join(D, 'work-agy'), timeoutMs: 20000, onDelta: () => {}});
const t4 = traces().pop();
ok('agy : réponse finale, conversation', r4.ok && r4.text === 'Réponse de Gemini (gemini-4-neon, extra)' && /^conv-/.test(r4.sessionId), JSON.stringify(r4).slice(0, 200));
ok('agy : réglages d’espace écrits (MCP de JARVIS filtré, écriture et commandes refusées)', t4.espace['mcp_config.json'].mcpServers.jarvis.enabledTools.includes('gmail_chercher') && t4.espace['settings.json'].permissions.deny.includes('write_file(*)') && t4.espace['settings.json'].permissions.deny.includes('run_command(*)'));
ok('agy : le fichier qui porte le jeton est 0600', (fs.statSync(path.join(D, 'work-agy', '.agents', 'mcp_config.json')).mode & 0o777) === 0o600);

/* ---------- connexion, statut, clé ---------- */
const s1 = await M.statut('codex'), s2 = await M.statut('agy');
ok('statuts : ChatGPT connecté, Gemini : modèles lus et retenus pour l’écran', s1.connecte && s1.detail === 'par ChatGPT' && s2.connecte && M.choix().modelesVus.agy.includes('gemini-3.1-pro'));
ENV.FAUX_MOTEUR_DECONNECTE = '1';
ok('statuts : déconnecté', !(await M.statut('codex')).connecte && !(await M.statut('agy')).connecte);
delete ENV.FAUX_MOTEUR_DECONNECTE;
const k1 = await M.connecter('codex');
ok('connexion ChatGPT : le lien et le code à usage unique', k1.url === 'https://auth.openai.example/codex/device' && k1.code === 'ABCD-12345' && k1.collerCode === false, JSON.stringify(k1));
await new Promise((r) => setTimeout(r, 900));
const e2 = await M.etat({statuts: false});
ok('connexion ChatGPT : finie, « Connecté pour tout le serveur. »', e2.fournisseurs.codex.connexion.ok && e2.fournisseurs.codex.connexion.message === 'Connecté pour tout le serveur.');
const k2 = await M.connecter('agy');
ok('connexion Gemini : le lien, puis le code à coller', /accounts\.google\.example/.test(k2.url) && k2.collerCode);
ok('code collé : écrit au programme', M.code('agy', 'BON-CODE').ok && M.code('agy', 'a\nb').error);
await new Promise((r) => setTimeout(r, 400));
ok('connexion Gemini : acceptée, le code n’est gardé nulle part', (await M.etat({statuts: false})).fournisseurs.agy.connexion.ok && !fs.readFileSync(path.join(D, 'moteurs.json'), 'utf8').includes('BON-CODE'));
ok('pas de code sans connexion en cours', !!M.code('codex', 'x').error);
/* 0.201.1 : Claude se connecte par un jeton d'un an, vérifié, gardé hors de vue, signalé pour le partage */
const attendsConnexion = async (f) => { for (let i = 0; i < 100; i++) { const c = (await M.etat({statuts: false})).fournisseurs[f].connexion; if (c && !c.enCours) return c; await new Promise((r) => setTimeout(r, 100)); } return null; };
const tokkJ3 = await M.connecter('claude');
ok('connexion Claude : `claude setup-token`, le lien puis le code à coller', /claude\.example\/oauth/.test(tokkJ3.url) && tokkJ3.collerCode === true, JSON.stringify(tokkJ3));
M.code('claude', 'BON-CODE'); const tokcJ3 = await attendsConnexion('claude'), tokeJ3 = await M.etat({statuts: false}), FJ = path.join(D, 'secret', 'claude.jeton');
ok('jeton vérifié par une vraie demande, puis gardé : dossier 0700, fichier 0600 ; « connecté pour tout le serveur »', tokcJ3 && tokcJ3.ok && /tout le serveur/.test(tokcJ3.message) && (fs.statSync(path.join(D, 'secret')).mode & 0o777) === 0o700 && (fs.statSync(FJ).mode & 0o777) === 0o600 && M.jetonClaude().startsWith('sk-ant-oat01-'), JSON.stringify(tokcJ3));
ok('le jeton ne sort jamais : ni l’écran, ni l’état, ni le fichier commun, ni moteurs.json', !JSON.stringify(tokeJ3).includes('sk-ant-oat') && !fs.readFileSync(path.join(D, 'ia-ecosysteme.json'), 'utf8').includes('sk-ant') && !fs.readFileSync(path.join(D, 'moteurs.json'), 'utf8').includes('sk-ant'));
ok('le fichier commun signale la connexion (une date, rien de secret) : root la reprend', JSON.parse(fs.readFileSync(path.join(D, 'ia-ecosysteme.json'), 'utf8')).partage.claude > 0 && signal && signal.partage.claude > 0);
const avantJ = fs.readFileSync(FJ, 'utf8'); ENV.FAKE_JETON = 'sk-ant-oat01-REFUSE' + 'x'.repeat(30);
await M.connecter('claude'); M.code('claude', 'BON-CODE'); const tokcJ4 = await attendsConnexion('claude'); delete ENV.FAKE_JETON;
ok('jeton refusé par Claude : rien n’est changé, le message ne le montre pas', tokcJ4 && !tokcJ4.ok && /refusé/.test(tokcJ4.message) && !/REFUSE/.test(tokcJ4.message) && fs.readFileSync(FJ, 'utf8') === avantJ, JSON.stringify(tokcJ4));
const ap = JSON.parse(fs.readFileSync(path.join(D, 'ia-ecosysteme.json'), 'utf8')).partage;
ok('ChatGPT connecté plus haut : signalé aussi', ap.codex > 0);
fs.mkdirSync(path.join(D, '.codex'), {recursive: true});
fs.writeFileSync(path.join(D, '.codex', 'auth.json'), JSON.stringify({OPENAI_API_KEY: null, tokens: {access_token: 'a', refresh_token: 'r', id_token: 'i'}, last_refresh: new Date(Date.now() - 9 * 86400000).toISOString()}));
const tr0 = fs.existsSync(TRACE) ? fs.readFileSync(TRACE, 'utf8').split('\n').length : 0, en1 = await M.entretien(), en2 = await M.entretien();
ok('entretien : un outil est sur ChatGPT et la connexion de JARVIS a 9 jours : une petite demande la fait renouveler, une fois en 6 h', en1.fait === true && en2.fait === false && fs.readFileSync(TRACE, 'utf8').split('\n').length > tr0, JSON.stringify([en1, en2]));
ok('clé d’API : jamais pour Claude', !!(await M.cle('claude', 'sk-' + 'x'.repeat(30))).error);
ok('clé d’API ChatGPT : donnée au programme, jamais gardée par JARVIS', (await M.cle('codex', 'sk-' + 'x'.repeat(30))).ok && !fs.existsSync(path.join(D, 'moteurs-secrets.json')));
ok('clé d’API Gemini : gardée 0600, passée à l’appel', (await M.cle('agy', 'AIza' + 'y'.repeat(30))).ok && (fs.statSync(path.join(D, 'moteurs-secrets.json')).mode & 0o777) === 0o600);
await M.lancer({fournisseur: 'agy', modele: 'gemini-4-neon', prompt: 'x', system: 'S', cwd: path.join(D, 'work-agy'), timeoutMs: 20000});
ok('clé d’API Gemini : dans l’environnement de l’appel seulement', traces().pop().cle.startsWith('AIza'));
ok('clé d’API : une clé absurde est refusée', !!(await M.cle('agy', 'court')).error);
const E = await M.etat();
ok('écran : trois moteurs, leurs modèles (vus d’abord), efforts, garde-fous, écosystème', E.fournisseurs.agy.modeles[0] === 'gemini-4-neon' && E.fournisseurs.codex.efforts.includes('ultra') && E.gardes.budget.codex.aucunEquivalent && E.ecosysteme.nod.peut.length === 2 && !E.ecosysteme.nod.peut.includes('agy') && E.fournisseurs.codex.caps.json && E.fournisseurs.agy.caps.effort && E.fin.agy === '2027-01-01');

/* ---------- 0.202.0 : le relais ---------- */
{
  const DR = fs.mkdtempSync(path.join(os.tmpdir(), 'moteurs-relais-')); let horloge = 1e12; const notifs = [], sondes = []; let sondeDit = {ok: false, brut: 'API Error: 401 {"type":"error","error":{"type":"authentication_error","message":"OAuth token has expired."}}'};
  const MR = createMoteurs({dir: DR, bins: {codex: path.join(BIN, 'codex'), agy: path.join(BIN, 'agy'), claude: path.join(HERE, 'fake-claude.mjs')}, envDe, now: () => horloge,
    sonde: async (f) => { sondes.push(f); return sondeDit; }, prevenir: (titre, texte) => notifs.push(titre + ' — ' + texte)});
  ok('relais : refus durable reconnu (jeton expiré, 401, abonnement fini), jamais une surcharge, une coupure ni une limite', refusDurable('OAuth token has expired') && refusDurable('Failed to authenticate. API Error: 401') && refusDurable('Your subscription has ended') && refusDurable('Invalid API key · Please run /login')
    && !refusDurable('API Error: 529 overloaded_error') && !refusDurable('Claude AI usage limit reached|1797000000') && !refusDurable('ECONNRESET') && !refusDurable('Request timed out'));
  ok('relais : sans relais choisi, rien ne bouge', (await MR.echec('claude', 'OAuth token has expired')) === false && MR.choix().actif === 'claude' && !sondes.length);
  MR.changer({relais: 'codex', usages: {chat: {fournisseur: 'claude', modele: 'claude-opus-5-5', palier: 'profond'}, page: {fournisseur: 'agy'}}, ecosysteme: {memoire: 'claude', hermes: 'suit', routines: 'suit', openbot: 'suit', panier: 'garde', nod: 'suit'}});
  ok('relais : une panne passagère ne fait ni essai ni bascule', (await MR.echec('claude', 'API Error: 529 Overloaded')) === false && !sondes.length && MR.choix().actif === 'claude');
  sondeDit = {ok: true, texte: 'oui'};
  ok('relais : un refus, mais l’essai répond : on reste sur Claude', (await MR.echec('claude', 'OAuth token has expired')) === false && sondes.length === 1 && MR.choix().actif === 'claude' && !notifs.length);
  sondeDit = {ok: false, brut: 'Invalid bearer token sk-ant-oat01-Secret_Jeton_0123456789 · Please run /login'};
  ok('relais : au plus une vérification toutes les 10 minutes', (await MR.echec('claude', 'OAuth token has expired')) === false && sondes.length === 1);
  horloge += 11 * 60000;
  const [b1, b2] = await Promise.all([MR.echec('claude', 'OAuth token has expired'), MR.echec('claude', 'OAuth token has expired')]);
  const ch = MR.choix(), ecoR = JSON.parse(fs.readFileSync(path.join(DR, 'ia-ecosysteme.json'), 'utf8'));
  ok('relais : refus confirmé par l’essai, ChatGPT connecté : tout passe sur lui (une seule vérification pour deux échecs)', b1 === true && b2 === true && sondes.length === 2 && ch.actif === 'codex' && ch.bascule && ch.bascule.de === 'claude' && ch.bascule.vers === 'codex');
  ok('relais : les usages réglés sur Claude suivent (sans son modèle), les autres restent ; l’écosystème suit, « ne bouge pas » reste', ch.usages.chat.fournisseur === 'codex' && !ch.usages.chat.modele && ch.usages.chat.palier === 'profond' && ch.usages.page.fournisseur === 'agy'
    && ch.ecosysteme.memoire === 'suit' && ch.ecosysteme.panier === 'garde' && ecoR.outils.memoire.fournisseur === 'codex' && ecoR.outils.routines.fournisseur === 'codex' && ecoR.outils.panier.garde === true);
  ok('relais : il est prévenu, et rien de secret n’est gardé ni dit', notifs.length === 1 && /passé sur ChatGPT/i.test(notifs[0]) && !/Secret_Jeton/.test(JSON.stringify(ch) + notifs.join('') + fs.readFileSync(path.join(DR, 'moteurs.json'), 'utf8')) && /\[jeton\]/.test(ch.bascule.motif));
  ok('relais : relu au redémarrage avec l’annonce', createMoteurs({dir: DR, bins: {}, envDe}).choix().bascule.vers === 'codex');
  MR.changer({...MR.choix(), actif: 'claude'});
  ok('relais : il revient lui-même sur Claude : l’annonce s’efface (l’app ne peut pas en poser une)', MR.choix().actif === 'claude' && !MR.choix().bascule && (MR.changer({bascule: {de: 'codex', vers: 'claude', at: 1}}), !MR.choix().bascule));
  horloge += 11 * 60000; ENV.FAUX_MOTEUR_DECONNECTE = '1';
  ok('relais : le relais n’est pas connecté : pas de bascule, mais il est prévenu', (await MR.echec('claude', 'OAuth token has expired')) === false && MR.choix().actif === 'claude' && notifs.length === 2 && /pas connecté/.test(notifs[1]));
  delete ENV.FAUX_MOTEUR_DECONNECTE;
  ok('relais : un échec d’un moteur qui n’est pas le principal ne fait rien', (horloge += 11 * 60000, await MR.echec('agy', 'OAuth token has expired')) === false && MR.choix().actif === 'claude');
  fs.rmSync(DR, {recursive: true, force: true});
}

fs.rmSync(D, {recursive: true, force: true});
console.log(results.join('\n'));
console.log((fails ? fails + ' ÉCHEC(S)' : 'TOUT VERT') + ' — ' + results.length + ' contrôles');
process.exit(fails ? 1 : 0);
