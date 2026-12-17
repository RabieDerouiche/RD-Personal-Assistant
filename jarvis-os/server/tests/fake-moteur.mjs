#!/usr/bin/env node
/* Faux Codex CLI et faux Antigravity CLI pour le banc (0.201.0), selon leurs docs lues le 17/12/2026 :
   - codex : `exec [resume <id>] --json … -` (JSONL : thread.started, item.started/completed, turn.completed/failed), `login status`,
     `login --device-auth` (un lien et un code, puis attend), `login --with-api-key` (la clé sur l'entrée), `exec --help` ;
   - agy : `-p --output-format stream-json` (init, step_update, result), `models`, `login --no-browser` (un lien, puis le code collé), `--help`.
   Le programme imité se choisit par FAUX_MOTEUR=codex|agy. Ce qu'il a reçu (arguments, entrée, variables, réglages d'espace) est écrit
   dans FAUX_MOTEUR_TRACE pour que le banc le relise. FAUX_MOTEUR_PANNE=limite|deconnecte|modele : l'erreur dite par le programme. */
import fs from 'node:fs';
import path from 'node:path';
const quoi = process.env.FAUX_MOTEUR || 'codex', args = process.argv.slice(2), panne = process.env.FAUX_MOTEUR_PANNE || '';
const out = (o) => process.stdout.write(JSON.stringify(o) + '\n');
const trace = (o) => { if (process.env.FAUX_MOTEUR_TRACE) fs.appendFileSync(process.env.FAUX_MOTEUR_TRACE, JSON.stringify(o) + '\n'); };
const lire = () => new Promise((r) => { let t = ''; process.stdin.on('data', (d) => { t += d; }); process.stdin.on('end', () => r(t)); });

if (quoi === 'codex') {
  if (args[0] === 'exec' && args.includes('--help')) { console.log('Usage: codex exec [OPTIONS] [PROMPT]\n  --json  Print events to stdout as JSONL\n  resume  Resume a previous session'); process.exit(0); }
  if (args[0] === 'login' && args[1] === 'status') { if (process.env.FAUX_MOTEUR_DECONNECTE) { console.log('Not logged in'); process.exit(1); } console.log('Logged in using ChatGPT'); process.exit(0); }
  if (args[0] === 'logout') process.exit(0);
  if (args[0] === 'login' && args[1] === '--with-api-key') { const k = (await lire()).trim(); trace({cle: k.length}); process.exit(k.startsWith('sk-') ? 0 : 1); }
  if (args[0] === 'login' && args[1] === '--device-auth') {
    console.log('Welcome to Codex\nFollow these steps to sign in with ChatGPT using device code authorization:\n1. Open this link in your browser\n   https://auth.openai.example/codex/device\n2. Enter this one-time code\n   ABCD-12345');
    setTimeout(() => process.exit(0), +(process.env.FAUX_MOTEUR_ATTENTE || 300)); await new Promise(() => {});
  }
  if (args[0] === 'exec') {
    const texte = await lire(), r = args[1] === 'resume' ? args[2] : null, opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
    trace({args, texte, jeton: process.env.JARVIS_MCP_JETON || '', cle: !!process.env.ANTHROPIC_API_KEY});
    out({type: 'thread.started', thread_id: r || 'th-' + Math.random().toString(36).slice(2, 8)});
    out({type: 'turn.started'});
    if (panne === 'limite') { out({type: 'turn.failed', error: {message: "You've hit your usage limit. Try again later."}}); process.exit(1); }
    if (panne === 'deconnecte') { out({type: 'error', message: '401 Unauthorized: please run codex login'}); process.exit(1); }
    if (panne === 'modele') { out({type: 'error', message: 'unknown model: ' + opt('-m')}); process.exit(1); }
    out({type: 'item.started', item: {id: 'i1', type: 'mcp_tool_call', server: 'jarvis', tool: 'agenda_lire', arguments: {}}});
    out({type: 'item.completed', item: {id: 'i1', type: 'mcp_tool_call', server: 'jarvis', tool: 'agenda_lire', status: 'completed'}});
    out({type: 'item.completed', item: {id: 'i2', type: 'reasoning', text: 'je réfléchis'}});
    out({type: 'item.completed', item: {id: 'i3', type: 'agent_message', text: 'Réponse de ChatGPT (' + opt('-m') + ')' + (/Demande précédente/.test(texte) ? ' suite' : '')}});
    out({type: 'turn.completed', usage: {input_tokens: 120, cached_input_tokens: 20, output_tokens: 30, reasoning_output_tokens: 10}});
    process.exit(0);
  }
  process.exit(2);
}

/* agy */
if (args[0] === '--help') { console.log('Usage: agy [options]\n  -p, --print  Run once and exit\n  --output-format <text|json|stream-json>\n  --model <slug>\n  --effort <level>\n  --conversation <id>'); process.exit(0); }
if (args[0] === 'models') { if (process.env.FAUX_MOTEUR_DECONNECTE) { console.error('Not signed in. Run agy login.'); process.exit(1); } console.log('Available models:\n  gemini-4-neon      Gemini 4 Neon\n  gemini-4-carbon    Gemini 4 Carbon\n  gemini-3.1-pro     Gemini 3.1 Pro'); process.exit(0); }
if (args[0] === 'login') {
  console.log('Open this URL to sign in:\nhttps://accounts.google.example/o/oauth2/auth?client=agy\nPaste the authorization code:');
  let t = ''; process.stdin.on('data', (d) => { t += d; if (t.includes('\n')) { trace({codeColle: t.trim()}); process.exit(t.trim() === 'BON-CODE' ? 0 : 1); } });
  await new Promise(() => {});
}
if (args[0] === '-p') {
  const texte = await lire(), opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
  const espace = {}; for (const n of ['mcp_config.json', 'hooks.json', 'settings.json']) try { espace[n] = JSON.parse(fs.readFileSync(path.join(process.cwd(), '.agents', n), 'utf8')); } catch { /* absent */ }
  trace({args, texte, espace, cle: process.env.GEMINI_API_KEY || ''});
  const id = opt('--conversation') || 'conv-' + Math.random().toString(36).slice(2, 8);
  out({type: 'init', conversation_id: id, model: opt('--model')});
  if (panne === 'limite') { out({type: 'result', conversation_id: id, status: 'error', error: {message: 'Five Hour Limit reached'}}); process.exit(1); }
  out({type: 'step_update', step: {type: 'tool_call', server: 'jarvis', tool: 'gmail_chercher', status: 'running'}});
  out({type: 'step_update', step: {type: 'message', delta: 'Réponse '}});
  out({type: 'step_update', step: {type: 'message', delta: 'de Gemini'}});
  out({type: 'result', conversation_id: id, status: 'success', response: 'Réponse de Gemini (' + opt('--model') + ', ' + (opt('--effort') || 'défaut') + ')', usage: {inputTokens: 80, outputTokens: 12}});
  process.exit(0);
}
process.exit(2);
