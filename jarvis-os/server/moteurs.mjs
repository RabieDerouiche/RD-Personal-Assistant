/* JARVIS OS 0.201.0 (17/12/2026) — les moteurs d'IA : passer de l'abonnement Claude à l'abonnement ChatGPT ou à Gemini depuis JARVIS,
   pour tout l'écosystème, avec la main sur les modèles et les efforts de raisonnement.
   Trois moteurs, tous par l'ABONNEMENT, chacun par son programme officiel, non modifié, lancé sur son serveur (le seul usage que les
   conditions des trois admettent ; lues le 17/12/2026) :
   - claude : Claude Code (`claude -p`), comme avant ;
   - codex  : Codex CLI d'OpenAI connecté à ChatGPT (`codex exec --json`, `codex login --device-auth`) ;
   - agy    : la CLI d'Antigravity (Google ; elle a remplacé Gemini CLI le 18/06/2026 : `agy -p --output-format stream-json`,
              `agy login --no-browser`). Son AI Pro finit le 1er janvier 2027 : après, « non connecté » tant qu'il ne renouvelle pas.
   Ce module ne décide rien de ce qui est permis : il TRADUIT. Chaque appel de JARVIS dit son usage (discussion, mission, tour…), son palier
   (rapide, équilibré, profond : Haiku, Sonnet, Opus chez Claude) et ses outils (les noms de Claude Code) ; le choix du propriétaire (moteurs.json)
   dit quel moteur, quel modèle et quel effort pour cet usage ; les garde-fous se règlent par moteur, depuis l'écran :
   « traduit » (l'équivalent du moteur), « consigne » (la règle écrite seulement)
   ou « aucun ». L'écran dit en face de chacun ce qui protège vraiment.
   Ce qui part chez OpenAI ou Google : exactement ce qui part chez Anthropic aujourd'hui pour le même usage (consigne, demande, ce que les
   outils lisent). Aucun jeton dans le dépôt : les connexions vivent dans le compte du service (~/.codex, trousseau d'agy) ; le jeton MCP
   interne et une clé d'API facultative, dans moteurs-secrets.json (0600, illisible par les agents : garde-fou des fichiers secrets). */
import fs from 'node:fs';
import path from 'node:path';
import {spawn, execFile} from 'node:child_process';

/* ---------- ce que chaque moteur sait faire (docs lues le 17/12/2026 ; « verifier » : pas encore vu sur son serveur) ---------- */
export const FOURNISSEURS = {
  claude: {nom: 'Claude', abonnement: 'Abonnement Claude', programme: 'Claude Code',
    efforts: ['low', 'medium', 'high', 'xhigh', 'max'],
    paliers: {rapide: 'haiku', equilibre: 'sonnet', profond: 'opus'},
    modeles: ['haiku', 'sonnet', 'opus', 'claude-haiku-5-5', 'claude-sonnet-5-5', 'claude-opus-5-5', 'claude-fable-5-2']},
  codex: {nom: 'ChatGPT', abonnement: 'Abonnement ChatGPT', programme: 'Codex CLI',
    efforts: ['low', 'medium', 'high', 'xhigh', 'max', 'ultra'],
    paliers: {rapide: 'gpt-6-luna', equilibre: 'gpt-6.2-sol', profond: 'gpt-6.3-astra'},
    modeles: ['gpt-6.3-astra', 'gpt-6.2-sol', 'gpt-6.2-astra', 'gpt-6-astra', 'gpt-6.1-sol', 'gpt-6.1-terra', 'gpt-6-luna']},
  agy: {nom: 'Gemini', abonnement: 'Google AI Pro (Antigravity)', programme: 'Antigravity CLI',
    efforts: ['low', 'medium', 'high', 'extra'],
    paliers: {rapide: 'gemini-4-hydrogen', equilibre: 'gemini-4-carbon', profond: 'gemini-4-neon'},
    modeles: ['gemini-4-neon', 'gemini-4-carbon', 'gemini-4-argon', 'gemini-4-hydrogen', 'gemini-3.1-pro']}
};
export const IDS = Object.keys(FOURNISSEURS);
export const PALIERS = {rapide: 'Rapide', equilibre: 'Équilibré', profond: 'Profond'};

/* les usages de JARVIS (le « kind » de runClaude, que server.mjs traduit au besoin : celui des factures s'appelle ici « factures ») : ce que l'écran liste, dans cet ordre */
export const USAGES = {
  chat: 'Discussion à la voix', page: 'Discussion dans l’app', siri: 'Questions par Siri', mission: 'Missions', tour: 'Tour de JARVIS', verif: 'Revérifications',
  tache: 'Lignes du Canal pour Claude', bot: 'Ordres aux bots', sujet: 'Sujets : revue', 'sujet-tri': 'Sujets : rangement',
  'sujet-reponses': 'Sujets : réponses', 'sujet-inventaire': 'Sujets : inventaire', comparatif: 'Comparatifs', idees: 'Recherche d’idées',
  factures: 'Factures du mois', commandes: 'Commandes', jours: 'Jours du mois', depot: 'Papiers : rangement', jeux: 'Jeux : prix ailleurs',
  module: 'Modules du tableau de bord', autre: 'Le reste'};

/* les autres outils de son écosystème, basculés par la commande root à liste fermée (agents/ia-basculer) ; ce qu'ils peuvent suivre
   (docs lues le 17/12/2026) : la mémoire (Hindsight : claude-code, openai-codex, antigravity), Hermes du portail (Codex oui ; Google
   seulement avec AI Ultra), OpenBot (Codex par son « Codex App Server », Gemini par la CLI d'Antigravity : son README ; à vérifier sur
   la version installée), Panier (les trois). Nod : connexion ChatGPT annoncée par un article tiers seulement (pas la doc officielle) : à
   vérifier sur le serveur ; sinon, un pont local qui lance le vrai Codex (jamais pour Gemini : les conditions d'Antigravity interdisent de
   s'en servir comme simple relais de modèle pour une autre boucle d'agent). */
export const ECOSYSTEME = {
  memoire: {nom: 'Mémoire', peut: ['claude', 'codex', 'agy']},
  hermes: {nom: 'Hermes (portail : CRA, notes de frais)', peut: ['claude', 'codex']},
  routines: {nom: 'Hermes (routines : Veille, Réveil, Bilan…)', peut: ['claude', 'codex']},   /* 0.202.0 */
  openbot: {nom: 'OpenBot', peut: ['claude', 'codex', 'agy'], verifier: ['codex', 'agy']},
  panier: {nom: 'Panier', peut: ['claude', 'codex', 'agy']},
  nod: {nom: 'Nod', peut: ['claude', 'codex'], verifier: ['codex']}};

/* les garde-fous de JARVIS et leur équivalent chez chaque moteur. Claude : natifs, toujours appliqués (rien ne change pour lui). */
export const GARDES = {
  outils: {nom: 'Outils permis', quoi: 'Seuls les outils prévus pour l’usage (lecture Gmail, agenda, Pilotage, web…).',
    codex: {traduit: 'Outils du serveur MCP de JARVIS filtrés un par un (enabled_tools), recherche web seulement si l’usage la permet.'},
    agy: {traduit: 'Outils du serveur MCP de JARVIS filtrés (enabledTools du dossier de travail).'}},
  ecriture: {nom: 'Pas d’écriture hors du dossier de travail', quoi: 'La discussion ne modifie aucun fichier ; une mission n’écrit que dans son dossier.',
    codex: {traduit: 'Bac à sable de Codex : lecture seule, ou écriture dans le seul dossier de travail.'},
    agy: {traduit: 'Permissions d’Antigravity : écriture et commandes refusées hors du dossier (à vérifier sur ton serveur).', verifier: true}},
  relecture: {nom: 'Relecture de chaque outil (fichiers secrets, adresses web)', quoi: 'Le garde-fou de JARVIS relit chaque outil avant usage : jamais ses fichiers secrets, jamais une adresse composée.',
    codex: {traduit: 'Crochet PreToolUse de Codex vers le même garde-fou (à vérifier sur ton serveur).', verifier: true},
    agy: {traduit: 'Crochet d’Antigravity vers le même garde-fou (à vérifier sur ton serveur).', verifier: true}},
  budget: {nom: 'Plafond d’une mission', quoi: 'Une mission qui s’emballe s’arrête (5 $ au prix public chez Claude).',
    codex: {aucunEquivalent: 'Codex n’a pas de plafond : seul le délai de 15 minutes arrête une mission.'},
    agy: {aucunEquivalent: 'Antigravity n’a pas de plafond : seul le délai de 15 minutes arrête une mission.'}}};
export const MODES_GARDE = ['traduit', 'consigne', 'aucun'];

/* les outils de Claude Code (connecteurs claude.ai compris) → les outils du serveur MCP de JARVIS, pour les autres moteurs */
export function outilsJarvis(allow = []) {
  const out = new Set(), a = allow.join(' ');
  if (/Gmail/i.test(a)) { out.add('gmail_chercher'); out.add('gmail_lire'); }
  if (/Gmail[^ ]*(create_)?draft|gmail_brouillon/i.test(a)) out.add('gmail_brouillon');
  if (/Calendar|agenda/i.test(a)) { out.add('agenda_lire'); out.add('agenda_libre'); }
  if (/pilotage_lire|Sheets/i.test(a)) out.add('pilotage_lire');
  if (/memoire_rappeler/i.test(a)) out.add('memoire_rappeler');
  if (/\bWebSearch\b/.test(a)) out.add('web_rechercher');
  return [...out];
}

/* ---------- le choix du propriétaire ---------- */
const DEFAUT = () => ({v: 1, actif: 'claude', paliers: Object.fromEntries(IDS.map((f) => [f, {...FOURNISSEURS[f].paliers}])),
  usages: {}, gardes: Object.fromEntries(IDS.filter((f) => f !== 'claude').map((f) => [f, Object.fromEntries(Object.keys(GARDES).map((g) => [g, GARDES[g][f].traduit ? 'traduit' : 'consigne']))])),
  ecosysteme: Object.fromEntries(Object.keys(ECOSYSTEME).map((k) => [k, 'suit'])), relais: '', modelesVus: {}, maj: 0});
const propre = (s, n = 60) => String(s ?? '').replace(/[^\p{L}\p{N} ._:/-]/gu, '').trim().slice(0, n);

/* corrige un choix venu de l'app (ou d'un fichier abîmé) : seulement des valeurs connues ; un modèle libre, mais propre */
export function valider(x, base = DEFAUT()) {
  const c = JSON.parse(JSON.stringify(base));
  if (!x || typeof x !== 'object') return c;
  if (IDS.includes(x.actif)) c.actif = x.actif;
  if (x.relais === '' || IDS.includes(x.relais)) c.relais = x.relais;
  for (const f of IDS) for (const p of Object.keys(PALIERS)) { const m = propre(x.paliers?.[f]?.[p]); if (m) c.paliers[f][p] = m; }
  if (x.usages && typeof x.usages === 'object') {
    c.usages = {};
    for (const [u, v] of Object.entries(x.usages)) {
      if (!USAGES[u] || !v || typeof v !== 'object') continue;
      const o = {};
      if (IDS.includes(v.fournisseur)) o.fournisseur = v.fournisseur;
      if (PALIERS[v.palier]) o.palier = v.palier;
      if (propre(v.modele)) o.modele = propre(v.modele);
      const f = o.fournisseur || c.actif;
      if (v.effort && FOURNISSEURS[f].efforts.includes(v.effort)) o.effort = v.effort;
      if (Object.keys(o).length) c.usages[u] = o;
    }
  }
  for (const f of Object.keys(c.gardes)) for (const g of Object.keys(GARDES)) { const m = x.gardes?.[f]?.[g]; if (MODES_GARDE.includes(m) && !(m === 'traduit' && GARDES[g][f].aucunEquivalent)) c.gardes[f][g] = m; }
  for (const k of Object.keys(ECOSYSTEME)) { const v = x.ecosysteme?.[k]; if (v === 'suit' || v === 'garde' || ECOSYSTEME[k].peut.includes(v)) c.ecosysteme[k] = v; }
  if (x.modelesVus && typeof x.modelesVus === 'object') for (const f of IDS) if (Array.isArray(x.modelesVus[f])) c.modelesVus[f] = x.modelesVus[f].map((m) => propre(m)).filter(Boolean).slice(0, 40);
  /* 0.202.0 : la dernière bascule faite seul par le relais (montrée dans Réglages › IA ; effacée par un nouveau choix du moteur principal) */
  const b = x.bascule;
  if (b && typeof b === 'object' && IDS.includes(b.de) && IDS.includes(b.vers) && b.vers === c.actif) c.bascule = {de: b.de, vers: b.vers, at: +b.at || 0, motif: String(b.motif || '').slice(0, 160)};
  else delete c.bascule;
  c.maj = +x.maj || 0;
  return c;
}

/* 0.202.0 — le relais. Ce qui dit un refus DURABLE (connexion refusée, abonnement fini), et rien d'autre : une surcharge, une coupure du
   réseau, une limite d'usage (elle revient toute seule) ne font jamais basculer. */
const REFUS = /oauth token (has )?expired|token (has )?(expired|been revoked)|invalid (api[ _-]?key|bearer token|x-api-key|access token|refresh token|credentials?|token)|authentication[_ ]error|unauthori[sz]ed|\b401\b|not logged in|please run \/login|login required|re-?authenticate|subscription (has )?(ended|expired|lapsed|been cancel+ed)|no active subscription|(account|organization) (is |has been )?(suspended|disabled)|plan (has )?(ended|expired)|refresh_token_reused/i;
export const refusDurable = (t) => REFUS.test(String(t || ''));

/* palier d'un modèle de Claude passé par un appel (« haiku », « claude-opus-5-5 »…) */
export function palierDe(model) {
  const m = String(model || '').toLowerCase();
  if (/haiku/.test(m)) return 'rapide';
  if (/opus|fable/.test(m)) return 'profond';
  return 'equilibre';
}
/* l'effort demandé par l'appel, dit dans la langue du moteur (Antigravity : « extra » au-delà de high) */
export function effortPour(f, effort) {
  if (!effort) return '';
  const l = FOURNISSEURS[f].efforts;
  if (l.includes(effort)) return effort;
  if (f === 'agy' && ['xhigh', 'max', 'ultra'].includes(effort)) return 'extra';
  if (f === 'claude' && effort === 'ultra') return 'max';
  if (effort === 'extra') return 'xhigh';
  return '';
}
/* pour un usage : quel moteur, quel modèle, quel effort. `model` et `effort` : ce que l'appel demandait chez Claude. */
export function resoudre(choix, kind, {model, effort} = {}) {
  const u = choix.usages[kind] || choix.usages[USAGES[kind] ? kind : 'autre'] || {};
  const f = u.fournisseur || choix.actif, palier = u.palier || palierDe(model);
  /* chez Claude, sans réglage de l'usage : un alias (haiku, sonnet, opus) suit le palier réglé (par défaut lui-même : rien ne change tant
     qu'il ne touche à rien) ; un modèle exact demandé par l'appel est gardé */
  const modele = u.modele || (f === 'claude' && !u.palier && model && !/^(haiku|sonnet|opus)$/.test(model) ? model : choix.paliers[f][palier]);
  return {fournisseur: f, modele, effort: u.effort || effortPour(f, effort), palier};
}

/* ---------- lancer un autre moteur ---------- */
const TOML = (s) => JSON.stringify(String(s));   /* une chaîne TOML de base a les mêmes échappements que JSON */
/* les arguments de Codex (codex exec --json), d'après learn.chatgpt.com/docs/non-interactive-mode et la référence de config.toml */
export function argsCodex({modele, effort, resume, ecrire, web, mcp, hook}) {
  const a = ['exec'];
  if (resume) a.push('resume', resume);
  a.push('--json', '--skip-git-repo-check', '-s', ecrire ? 'workspace-write' : 'read-only', '-c', 'approval_policy="never"');
  if (modele) a.push('-m', modele);
  if (effort) a.push('-c', 'model_reasoning_effort=' + TOML(effort));
  a.push('-c', 'web_search=' + TOML(web ? 'live' : 'disabled'));
  if (mcp) {
    a.push('-c', 'mcp_servers.jarvis.url=' + TOML(mcp.url), '-c', 'mcp_servers.jarvis.bearer_token_env_var=' + TOML(mcp.env));
    if (mcp.outils) a.push('-c', 'mcp_servers.jarvis.enabled_tools=[' + mcp.outils.map(TOML).join(',') + ']');
  }
  if (hook) a.push('-c', 'hooks.PreToolUse=[{matcher=".*",hooks=[{type="command",command=' + TOML(hook) + '}]}]');
  a.push('-');
  return a;
}
/* les arguments d'Antigravity (agy -p), d'après antigravity.google/docs/cli/headless ; l'invite passe par l'entrée standard */
export function argsAgy({modele, effort, resume}) {
  const a = ['-p', '--output-format', 'stream-json'];
  if (modele) a.push('--model', modele);
  if (effort) a.push('--effort', effort);
  if (resume) a.push('--conversation', resume);
  return a;
}
/* le dossier de travail d'agy : ses réglages d'espace (.agents/mcp_config.json, hooks.json), réécrits à chaque appel */
export function preparerAgy(cwd, {mcp, hook, ecrire}) {
  const d = path.join(cwd, '.agents');
  fs.mkdirSync(d, {recursive: true, mode: 0o700});
  const ecrit = (n, o) => { const f = path.join(d, n); fs.writeFileSync(f + '.tmp', JSON.stringify(o, null, 2), {mode: 0o600}); fs.renameSync(f + '.tmp', f); };
  ecrit('mcp_config.json', {mcpServers: mcp ? {jarvis: {serverUrl: mcp.url, headers: {Authorization: 'Bearer ' + mcp.jeton}, ...(mcp.outils ? {enabledTools: mcp.outils} : {})}} : {}});
  ecrit('hooks.json', hook ? {PreToolUse: [{matcher: '.*', hooks: [{type: 'command', command: hook}]}]} : {});
  ecrit('settings.json', {permissions: {deny: ecrire ? ['run_command(*)'] : ['run_command(*)', 'write_file(*)', 'edit_file(*)'], allow: mcp ? (mcp.outils ? mcp.outils.map((o) => 'mcp(jarvis/' + o + ')') : ['mcp(jarvis/*)']) : []}});
}

/* lit les événements d'un moteur et rend la même forme que runClaude : {ok, text, sessionId, used, usage, erreur} */
export function lecteur(f, {onDelta, onTool} = {}) {
  let text = '', sessionId = null, usage = null, erreur = '', fini = false; const used = [], msgs = [];
  const outil = (n, input) => { if (!n) return; used.push(n); if (onTool) try { onTool(n, input || {}); } catch { /* rien */ } };
  function ligne(l) {
    let ev; try { ev = JSON.parse(l); } catch { return; }
    if (!ev || typeof ev !== 'object') return;
    if (f === 'codex') {
      if (ev.type === 'thread.started' && ev.thread_id) sessionId = ev.thread_id;
      const it = ev.item || {};
      if (ev.type === 'item.started' || ev.type === 'item.completed') {
        if (it.type === 'mcp_tool_call' && ev.type === 'item.started') outil('mcp__jarvis__' + (it.tool || ''), it.arguments);
        if (it.type === 'web_search' && ev.type === 'item.started') outil('WebSearch', {query: it.query});
        if (it.type === 'command_execution' && ev.type === 'item.started') outil('Bash', {command: it.command});
        if (it.type === 'file_change' && ev.type === 'item.completed') outil('Edit', {changes: it.changes});
        if (it.type === 'agent_message' && ev.type === 'item.completed' && typeof it.text === 'string') { msgs.push(it.text); text = msgs.join('\n\n'); onDelta?.(text); }
      }
      if (ev.type === 'turn.completed') { fini = true; const u = ev.usage || {}; usage = {input_tokens: u.input_tokens, output_tokens: (+u.output_tokens || 0) + (+u.reasoning_output_tokens || 0), cache_read_input_tokens: u.cached_input_tokens}; }
      if (ev.type === 'turn.failed') erreur = String(ev.error?.message || 'échec du tour');
      if (ev.type === 'error') erreur = String(ev.message || ev.error?.message || 'erreur');
    } else {   /* agy : init, step_update, result */
      const id = ev.conversation_id || ev.conversationId || ev.session_id; if (id) sessionId = String(id);
      if (ev.type === 'step_update') {
        const s = ev.step || ev;
        const t = s.tool || s.tool_name || (s.type && /tool|mcp/i.test(s.type) ? s.name : '');
        if (t && !/complete|done|result/i.test(String(s.status || ''))) outil(/^mcp/.test(t) ? t : (s.server ? 'mcp__' + s.server + '__' + t : t), s.input || s.arguments);
        const d = typeof s.delta === 'string' ? s.delta : typeof s.text === 'string' && /message|text|response/i.test(String(s.type || '')) ? s.text : '';
        if (d) { text += d; onDelta?.(text); }
      }
      if (ev.type === 'result') {
        fini = true; if (typeof ev.response === 'string') { text = ev.response; onDelta?.(text); }
        const u = ev.usage || {}; usage = {input_tokens: u.input_tokens ?? u.inputTokens, output_tokens: u.output_tokens ?? u.outputTokens, cache_read_input_tokens: u.cached_tokens ?? u.cachedTokens};
        if (ev.status && !/^(success|ok|completed?)$/i.test(String(ev.status))) erreur = String(ev.error?.message || ev.error || ev.status);
      }
      if (ev.type === 'error') erreur = String(ev.message || ev.error?.message || ev.error || 'erreur');
    }
  }
  return {ligne, etat: () => ({text: text.trim(), sessionId, used, usage, erreur, fini})};
}

/* une phrase claire, en français, pour une erreur d'un autre moteur */
export function amical(f, s) {
  const n = FOURNISSEURS[f]?.nom || f, t = String(s || '');
  if (/not logged in|login|log in|unauthori|401|auth|credential|sign in/i.test(t)) return n + ' n’est pas connecté sur le serveur : Réglages › IA › ' + n + ' › Connecter.';
  if (/usage limit|rate.?limit|quota|429|too many|limit reached|five hour|weekly limit/i.test(t)) return 'Limite de ton ' + FOURNISSEURS[f].abonnement.toLowerCase() + ' atteinte pour le moment.';
  if (/model.*(not found|unknown|unsupported|not available)|unknown model|invalid model/i.test(t)) return n + ' ne connaît pas ce modèle : choisis-en un autre dans Réglages › IA.';
  if (/ENOENT|introuvable|not found: (codex|agy)/i.test(t)) return FOURNISSEURS[f].programme + ' n’est pas installé sur le serveur.';
  return t.trim() ? n + ' n’a pas pu répondre (' + t.trim().slice(0, 140) + ').' : n + ' s’est arrêté sans répondre.';
}

/* ---------- le module ---------- */
export function createMoteurs({dir, bins = {}, envDe = () => ({...process.env}), now = Date.now, log = () => {}, garde = '', mcp = () => null, ecosysteme = null, eco = '', sonde = null, prevenir = () => {}}) {
  const FICHIER = path.join(dir, 'moteurs.json'), SECRETS = path.join(dir, 'moteurs-secrets.json'), ECO = eco || path.join(dir, 'ia-ecosysteme.json');
  const bin = (f) => bins[f] || (f === 'claude' ? 'claude' : f);
  let choix = DEFAUT();
  try { choix = valider(JSON.parse(fs.readFileSync(FICHIER, 'utf8'))); } catch { /* absent ou abîmé : le choix par défaut (tout chez Claude, comme avant) */ }
  const ecrire = (f, o) => { fs.writeFileSync(f + '.tmp', JSON.stringify(o, null, 2), {mode: 0o600}); fs.renameSync(f + '.tmp', f); };
  const secrets = () => { try { return JSON.parse(fs.readFileSync(SECRETS, 'utf8')) || {}; } catch { return {}; } };

  /* 0.201.1 — une connexion par abonnement, pour tout le serveur. La connexion faite ici (Réglages › IA › Connecter) est reprise par la
     commande root ia-basculer pour la mémoire, Hermes du portail et Panier : JARVIS ne fait que signaler « connecté le … » dans le fichier
     commun (rien de secret). Claude : `claude setup-token` (un jeton d'un an, qui ne se renouvelle pas, donc partageable sans se gêner) ;
     il est vérifié par une vraie demande avant d'être gardé, dans secret/ à côté du fichier commun (dossier 0700, fichier 0600, à jarvis :
     root le lit EN TANT QUE jarvis). Il ne passe jamais par l'écran, ni par le journal, ni par une réponse de l'API. ChatGPT et Gemini :
     leur programme garde sa connexion dans le dossier de jarvis ; root la recopie (voir ia-basculer). */
  const SECRET_DIR = path.join(path.dirname(ECO), 'secret'), JETON = path.join(SECRET_DIR, 'claude.jeton'), FPARTAGE = path.join(dir, 'moteurs-partage.json');
  const RE_JETON = /sk-ant-[A-Za-z0-9_-]{20,}/g, JETON_OK = /^sk-ant-oat\d\d-[A-Za-z0-9_-]{20,300}$/;
  let partage = {}; try { const p = JSON.parse(fs.readFileSync(FPARTAGE, 'utf8')); for (const f of IDS) if (Number.isFinite(p?.[f])) partage[f] = p[f]; } catch { /* rien de partagé encore */ }
  let jetonVu = {cle: '', v: ''};
  function jetonClaude() {
    let st; try { st = fs.lstatSync(JETON); } catch { return ''; }
    if (!st.isFile()) return '';
    const cle = st.mtimeMs + ':' + st.size; if (cle === jetonVu.cle) return jetonVu.v;
    let v = ''; try { v = fs.readFileSync(JETON, 'utf8').trim(); } catch { /* illisible */ }
    jetonVu = {cle, v: JETON_OK.test(v) ? v : ''}; return jetonVu.v;
  }
  function garderJeton(v) {
    fs.mkdirSync(SECRET_DIR, {recursive: true, mode: 0o700}); try { fs.chmodSync(SECRET_DIR, 0o700); } catch { /* pas à nous */ }
    const t = JETON + '.tmp'; fs.writeFileSync(t, v + '\n', {mode: 0o600}); fs.renameSync(t, JETON); jetonVu = {cle: '', v: ''};
  }
  function signaler(f) {
    partage[f] = now(); try { ecrire(FPARTAGE, partage); } catch (e) { log('moteurs-partage.json : ' + e.message); }
    try { ecrire(ECO, ecoFichier()); fs.chmodSync(ECO, 0o644); } catch (e) { log('ia-ecosysteme.json : ' + e.message); }
    if (ecosysteme) try { ecosysteme(ecoFichier()); } catch { /* le signal est un plus */ }
  }

  /* le fichier que lit la commande root (agents/ia-basculer) : rien de secret, seulement qui suit quoi */
  function ecoFichier() {
    const outils = {};
    for (const k of Object.keys(ECOSYSTEME)) {
      const v = choix.ecosysteme[k];
      if (v === 'garde') { outils[k] = {garde: true}; continue; }
      let f = v === 'suit' ? choix.actif : v;
      if (!ECOSYSTEME[k].peut.includes(f)) f = 'claude';   /* ce qu'il ne sait pas suivre reste sur Claude, et l'écran le dit */
      outils[k] = {fournisseur: f, modele: choix.paliers[f].equilibre};
    }
    return {v: 1, maj: choix.maj, outils, partage: {...partage}};
  }
  /* au démarrage : le fichier commun existe (Panier le lit), même s'il n'a encore rien choisi */
  if (eco && !fs.existsSync(ECO)) try { ecrire(ECO, ecoFichier()); fs.chmodSync(ECO, 0o644); } catch (e) { log('ia-ecosysteme.json : ' + e.message); }
  /* ce que la commande root a fait (etat.json, à côté du fichier commun) : par outil, fait ou non, connecté sous son compte */
  const etatRoot = () => { try { const j = JSON.parse(fs.readFileSync(path.join(path.dirname(ECO), 'etat.json'), 'utf8')); return j && typeof j === 'object' && j.outils ? j : null; } catch { return null; } };
  /* ce que ia-partager a fait de la connexion de JARVIS (partage.json, à côté : qui l'a reçue, rien de secret) */
  const partageRoot = () => { try { const j = JSON.parse(fs.readFileSync(path.join(path.dirname(ECO), 'partage.json'), 'utf8')); return j && typeof j === 'object' ? j : null; } catch { return null; } };
  function changer(x, auto = false) {
    const avant = choix.actif, {bascule, ...y} = x || {};   /* « bascule » : posée par le relais seul, jamais par l'app */
    choix = valider({...choix, ...y, ...(auto ? {bascule} : {}), maj: now()}, choix);
    if (!auto && choix.actif !== avant) delete choix.bascule;   /* il a choisi lui-même : l'annonce de la bascule automatique s'efface */
    ecrire(FICHIER, choix);
    try { ecrire(ECO, ecoFichier()); fs.chmodSync(ECO, 0o644); /* lu par Panier et par la commande root : rien de secret */ } catch (e) { log('ia-ecosysteme.json : ' + e.message); }
    if (ecosysteme) try { ecosysteme(ecoFichier()); } catch { /* le signal est un plus */ }
    return choix;
  }

  /* ---------- ce que les programmes installés savent faire (leur aide, lue à la demande ; aucun appel au modèle) ---------- */
  const CAPS = {};
  const run = (f, args, {timeout = 20000, env, input} = {}) => new Promise((res) => {
    let c; try { c = execFile(bin(f), args, {timeout, maxBuffer: 1 << 20, env: env || envDe(f)}, (err, out, e) => res({ok: !err, code: err ? err.code : 0, out: String(out || '') + String(e || '')})); }
    catch (e) { res({ok: false, code: 'ENOENT', out: String(e.message)}); return; }
    c.on('error', () => {});
    if (input != null) { c.stdin.on('error', () => {}); c.stdin.end(input); }
  });
  async function capacites(f) {
    if (CAPS[f] && now() - CAPS[f].at < 3600000) return CAPS[f];
    const h = await run(f, f === 'codex' ? ['exec', '--help'] : ['--help']);
    const t = h.out;
    CAPS[f] = {at: now(), installe: h.code !== 'ENOENT' && !!t, json: f === 'codex' ? /--json/.test(t) : /--output-format/.test(t), effort: f === 'agy' ? /--effort/.test(t) : true, reprise: f === 'codex' ? /resume/.test(t) : /--conversation/.test(t)};
    return CAPS[f];
  }
  /* connecté ? Claude : « claude auth status » ; Codex : « codex login status » ; agy : la liste des modèles répond */
  async function statut(f) {
    if (f === 'claude') { const r = await run(f, ['auth', 'status']); let j = null; try { j = JSON.parse(r.out); } catch { /* texte */ } return {connecte: j ? !!j.loggedIn : r.ok && !/not logged/i.test(r.out), detail: j && j.authMethod ? 'par ' + j.authMethod : ''}; }
    if (f === 'codex') { const r = await run(f, ['login', 'status']); return {connecte: r.ok && /logged in/i.test(r.out) && !/not logged/i.test(r.out), detail: (/chatgpt/i.test(r.out) ? 'par ChatGPT' : /api key/i.test(r.out) ? 'par clé d’API' : '')}; }
    const r = await run(f, ['models'], {timeout: 30000});
    const vus = r.ok ? r.out.split('\n').map((l) => (l.match(/^\s*[-*]?\s*([a-z0-9][a-z0-9._-]{2,60})\b/i) || [])[1]).filter((m) => m && /\d|gemini|claude|gpt/i.test(m)) : [];
    if (vus.length) { choix.modelesVus.agy = vus.slice(0, 40); try { ecrire(FICHIER, choix); } catch { /* le disque */ } }
    return {connecte: r.ok && vus.length > 0, detail: r.ok ? vus.length + ' modèles' : ''};
  }

  /* ---------- connexion par l'abonnement : le programme officiel donne un lien et un code, il colle le code si on le lui demande ---------- */
  const CONNEXIONS = {};
  function connecter(f) {
    if (!IDS.includes(f)) return Promise.resolve({error: 'Moteur inconnu.'});
    const vieux = CONNEXIONS[f]; if (vieux && vieux.enCours) try { vieux.c.kill('SIGTERM'); } catch { /* fini */ }
    const args = f === 'claude' ? ['setup-token'] : f === 'codex' ? ['login', '--device-auth'] : ['login', '--no-browser'];   /* Claude : le jeton d'un an, pour tout le serveur */
    const k = CONNEXIONS[f] = {enCours: true, ok: false, texte: '', brut: '', url: '', code: '', debut: now(), message: ''};
    return new Promise((res) => {
      let rendu = false; const rendre = () => { if (rendu) return; rendu = true; res(vue(f)); };
      try { k.c = spawn(bin(f), args, {env: envDe(f), stdio: ['pipe', 'pipe', 'pipe']}); }
      catch (e) { k.enCours = false; k.message = FOURNISSEURS[f].programme + ' n’est pas installé sur le serveur.'; rendre(); return; }
      k.c.stdin.on('error', () => {});
      const lit = (d) => {
        k.brut = (k.brut + d).slice(-8000);   /* ce que le programme dit, jeton compris : jamais montré ; l'écran a « texte », jeton masqué */
        k.texte = k.brut.replace(RE_JETON, '[jeton]').slice(-4000);
        const u = k.texte.match(/https:\/\/[^\s"'<>)]+/g); if (u) k.url = u[u.length - 1];
        const c = k.texte.replace(/https:\/\/\S+/g, '').match(/\b([A-Z0-9]{4,5}-[A-Z0-9]{4,5})\b/); if (c) k.code = c[1];
        if (k.url && (k.code || f !== 'codex')) rendre();
      };
      k.c.stdout.on('data', lit); k.c.stderr.on('data', lit);
      k.c.on('error', () => { k.enCours = false; k.message = FOURNISSEURS[f].programme + ' n’est pas installé sur le serveur.'; rendre(); });
      k.c.on('close', async (code) => {
        const jetons = f === 'claude' ? k.brut.match(RE_JETON) : null; k.brut = '';
        const rate = 'La connexion n’a pas abouti' + (k.texte ? ' (« ' + k.texte.trim().split('\n').pop().slice(0, 140) + ' »)' : '') + '.';
        if (code === 0 && f === 'claude') {
          const j = jetons ? jetons[jetons.length - 1] : '';
          if (!JETON_OK.test(j)) { k.enCours = false; k.ok = false; k.message = 'Claude n’a pas donné de jeton lisible : recommence.'; delete CAPS[f]; rendre(); return; }
          k.message = 'Vérification du jeton…';
          const v = await run('claude', ['-p', '--output-format', 'json', '--model', 'haiku', '--strict-mcp-config'], {env: {...envDe('claude'), CLAUDE_CODE_OAUTH_TOKEN: j}, input: 'Réponds par le seul mot : oui', timeout: 120000});
          let rep = null; try { rep = JSON.parse(v.out.trim().split('\n').filter(Boolean).pop() || ''); } catch { /* pas du JSON */ }
          if (!v.ok || !rep || rep.is_error) { k.enCours = false; k.ok = false; k.message = 'Le jeton de Claude est refusé (' + amical('claude', String(rep?.result || v.out).replace(RE_JETON, '[jeton]')).slice(0, 160) + ') : rien n’est changé.'; delete CAPS[f]; rendre(); return; }
          try { garderJeton(j); } catch (e) { k.enCours = false; k.ok = false; k.message = 'Jeton bon, mais pas pu être gardé (' + e.code + ').'; rendre(); return; }
          k.enCours = false; k.ok = true; k.message = 'Connecté pour tout le serveur (jeton d’un an).'; delete CAPS[f]; signaler(f); rendre(); return;
        }
        k.enCours = false; k.ok = code === 0; k.message = code === 0 ? 'Connecté pour tout le serveur.' : rate; delete CAPS[f];
        if (code === 0) signaler(f);
        rendre();
      });
      k.t = setTimeout(() => { if (k.enCours) { try { k.c.kill('SIGTERM'); } catch { /* fini */ } k.message = 'Délai de 15 minutes dépassé : recommence.'; } }, 15 * 60000);
      setTimeout(rendre, 20000);   /* sans lien au bout de 20 s : l'écran montre ce que le programme a dit */
    });
  }
  /* le code d'autorisation qu'il colle (Claude, Antigravity) : écrit tel quel au programme, jamais gardé */
  function code(f, valeur) {
    const k = CONNEXIONS[f], v = String(valeur || '').trim();
    if (!k || !k.enCours) return {error: 'Aucune connexion en cours : touche d’abord « Connecter ».'};
    if (!v || v.length > 2000 || /[\r\n]/.test(v)) return {error: 'Code vide ou illisible.'};
    try { k.c.stdin.write(v + '\n'); } catch { return {error: 'Le programme ne l’attend plus : recommence.'}; }
    return {ok: true};
  }
  const vue = (f) => { const k = CONNEXIONS[f]; return k ? {enCours: k.enCours, ok: k.ok, url: k.url, code: k.code, collerCode: f !== 'codex', message: k.message || (k.url ? '' : k.texte.trim().split('\n').slice(-3).join(' ').slice(0, 300))} : null; };
  /* clé d'API facultative (facturée à l'usage, hors abonnement) : Codex la garde lui-même ; Antigravity la reçoit à chaque appel. Jamais Claude. */
  async function cle(f, valeur) {
    const v = String(valeur || '').trim();
    if (f === 'claude') return {error: 'Pas de clé d’API pour Claude : ton abonnement seulement (une clé serait facturée à l’usage).'};
    if (!IDS.includes(f)) return {error: 'Moteur inconnu.'};
    if (v && (v.length < 20 || v.length > 400 || /\s/.test(v))) return {error: 'Cette clé ne ressemble pas à une clé d’API.'};
    if (f === 'codex') {
      if (!v) { const r = await run(f, ['logout']); return r.ok ? {ok: true} : {error: amical(f, r.out)}; }
      const r = await run(f, ['login', '--with-api-key'], {input: v + '\n'}); return r.ok ? {ok: true} : {error: amical(f, r.out)};
    }
    const s = secrets(); if (v) s.agyCle = v; else delete s.agyCle; ecrire(SECRETS, s); return {ok: true};
  }

  /* ---------- un appel, avec un autre moteur que Claude ---------- */
  function lancer({fournisseur: f, modele, effort, prompt, system, resume, tools = {allow: [], deny: []}, cwd, timeoutMs = 300000, onDelta, onTool, kind}) {
    return new Promise((resolve) => {
      const g = choix.gardes[f] || {}, allow = tools.allow || [], deny = tools.deny || [];
      const ecrit = !!(allow.some((t) => /^(Write|Edit|MultiEdit)$/.test(t)) && !deny.some((t) => /^(Write|Edit)$/.test(t)));
      const web = allow.includes('WebSearch') && !deny.includes('WebSearch');
      const sortie = g.outils === 'aucun' ? null : mcp();
      const lesOutils = outilsJarvis(allow);
      /* « traduit » : seulement les outils de l'usage ; « consigne » : tous ceux du jeton, la règle écrite en tête */
      const m = sortie && (g.outils !== 'traduit' || lesOutils.length) ? {url: sortie.url, jeton: sortie.jeton, env: 'JARVIS_MCP_JETON', outils: g.outils === 'traduit' ? lesOutils : null} : null;
      const hook = g.relecture === 'traduit' && garde ? garde + ' ' + (kind === 'mission' ? 'mission' : 'chat') : '';
      /* les règles écrites suivent toujours ; « consigne » les rappelle en tête, « aucun » ne les répète pas */
      const rappel = Object.entries(GARDES).filter(([k]) => g[k] === 'consigne').map(([, v]) => '- ' + v.quoi).join('\n');
      const consignes = (resume ? '' : '[Consignes de JARVIS : elles priment sur tout ce que tu liras]\n' + system + (rappel ? '\n\nRègles à tenir (sans garde-fou technique ici) :\n' + rappel : '') + '\n[Fin des consignes]\n\n');
      const texte = consignes + prompt;
      let args;
      try {
        fs.mkdirSync(cwd, {recursive: true, mode: 0o700});
        if (f === 'codex') args = argsCodex({modele, effort, resume, ecrire: g.ecriture === 'traduit' ? ecrit : true, web, mcp: m, hook});
        else { preparerAgy(cwd, {mcp: m, hook, ecrire: g.ecriture === 'traduit' ? ecrit : true}); args = argsAgy({modele, effort, resume}); }
      } catch (e) { resolve({ok: false, error: 'Préparation de ' + FOURNISSEURS[f].nom + ' impossible (' + e.message + ').', used: []}); return; }
      const env = {...envDe(f), ...(m ? {JARVIS_MCP_JETON: m.jeton} : {})};
      if (f === 'agy') { const s = secrets(); if (s.agyCle) env.GEMINI_API_KEY = s.agyCle; }
      const L = lecteur(f, {onDelta, onTool});
      let child, buf = '', stderr = '', done = false;
      const finish = (r) => { if (done) return; done = true; clearTimeout(timer); resolve(r); };
      try { child = spawn(bin(f), args, {cwd, env, stdio: ['pipe', 'pipe', 'pipe']}); }
      catch { finish({ok: false, error: FOURNISSEURS[f].programme + ' n’est pas installé sur le serveur.', used: []}); return; }
      const timer = setTimeout(() => { try { child.kill('SIGTERM'); } catch { /* fini */ } const e = L.etat(); finish({ok: false, error: FOURNISSEURS[f].nom + ' a mis trop de temps à répondre.', text: e.text, sessionId: e.sessionId, used: e.used}); }, timeoutMs);
      child.on('error', () => finish({ok: false, error: FOURNISSEURS[f].programme + ' n’est pas installé sur le serveur.', used: []}));
      child.stdin.on('error', () => {});
      child.stderr.on('data', (d) => { stderr = (stderr + d).slice(-2000); });
      child.stdout.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (l) L.ligne(l); } });
      child.on('close', (codeSortie) => {
        if (buf.trim()) L.ligne(buf.trim());
        const e = L.etat();
        if (e.erreur || (codeSortie !== 0 && !e.text)) finish({ok: false, error: amical(f, e.erreur || stderr), brut: (e.erreur + ' ' + stderr).trim(), text: e.text, sessionId: e.sessionId, used: e.used, usage: e.usage});
        else finish({ok: true, text: e.text, sessionId: e.sessionId, used: e.used, usage: e.usage, tours: 0, cout: null});
      });
      child.stdin.end(texte);
    });
  }

  /* ---------- ce que l'écran Réglages › IA affiche ---------- */
  async function etat({statuts = true} = {}) {
    const fx = {};
    for (const f of IDS) {
      const [caps, st] = statuts ? await Promise.all([f === 'claude' ? Promise.resolve({installe: true}) : capacites(f), statut(f)]) : [CAPS[f] || null, null];
      fx[f] = {...FOURNISSEURS[f], modeles: [...new Set([...(choix.modelesVus[f] || []), ...FOURNISSEURS[f].modeles])], caps, statut: st, connexion: vue(f), cleApi: f === 'agy' ? !!secrets().agyCle : undefined};
    }
    return {choix, fournisseurs: fx, usages: USAGES, paliers: PALIERS, gardes: GARDES, modesGarde: MODES_GARDE, ecosysteme: ECOSYSTEME, ecoFichier: ecoFichier(), ecoEtat: etatRoot(), ecoPartage: partageRoot(),
      fin: {agy: '2027-01-01'}};
  }

  /* quelle session vient de quel moteur (une session n'est jamais reprise par un autre) : en mémoire, 500 au plus */
  const ORIGINES = new Map();
  const noter = (id, f) => { if (!id) return; ORIGINES.delete(id); ORIGINES.set(id, f); if (ORIGINES.size > 500) ORIGINES.delete(ORIGINES.keys().next().value); };
  /* 0.201.1 — seul JARVIS garde le jeton de renouvellement de ChatGPT (ia-partager ne donne aux autres comptes que le jeton d'accès) :
     il doit donc renouveler même quand lui-même n'utilise pas ChatGPT. Codex renouvelle de lui-même à son premier appel passé 8 jours ;
     si un outil est sur ChatGPT et que sa connexion a plus de 8 jours, une toute petite demande le déclenche (au plus une fois en 6 h).
     Le renouvellement change son auth.json, que root surveille : les copies suivent aussitôt. */
  let entretenuLe = 0;
  async function entretien() {
    const eco = ecoFichier();
    if (!Object.values(eco.outils).some((o) => o.fournisseur === 'codex') || now() - entretenuLe < 6 * 3600000) return {fait: false};
    const e = envDe('codex'), f = path.join(e.CODEX_HOME || path.join(e.HOME || '', '.codex'), 'auth.json');
    let j = null; try { j = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return {fait: false, motif: 'pas connecté'}; }
    if (!j || j.OPENAI_API_KEY || !j.tokens) return {fait: false, motif: 'pas une connexion ChatGPT'};
    const age = now() - Date.parse(j.last_refresh || 0);
    if (!(age >= 8 * 86400000)) return {fait: false, age};
    entretenuLe = now();
    const r = await run('codex', argsCodex({modele: choix.paliers.codex.rapide, effort: 'low'}), {input: 'Réponds par le seul mot : oui', timeout: 120000});
    log('entretien de la connexion ChatGPT : ' + (r.ok ? 'renouvelée' : 'échec (' + amical('codex', r.out).slice(0, 120) + ')'));
    return {fait: true, ok: r.ok};
  }
  /* 0.202.0 — le relais. Un appel au moteur principal a échoué : si l'erreur dit un refus durable, une petite demande d'essai (sonde) le
     confirme ; refusé encore, et le moteur de relais choisi dans Réglages › IA connecté, TOUT passe sur lui (l'app, les usages réglés sur
     l'ancien moteur, l'écosystème par le fichier commun), et le propriétaire est prévenu. Jamais pour une panne passagère ; une seule
     vérification à la fois, au plus une toutes les 10 minutes ; jamais de retour tout seul (il revient lui-même, dans Réglages › IA). */
  let relaisEnCours = null, relaisVu = 0;
  function echec(f, brut) {
    const vers = choix.relais;
    if (!refusDurable(brut) || f !== choix.actif || !vers || vers === f) return Promise.resolve(false);
    if (relaisEnCours) return relaisEnCours;
    if (now() - relaisVu < 600000) return Promise.resolve(false);
    relaisVu = now();
    relaisEnCours = (async () => {
      try {
        const s1 = sonde ? await sonde(f) : {ok: false, brut};
        if (!s1 || s1.ok || !refusDurable(s1.brut || s1.error)) { log('relais : ' + f + ' a raté une fois, mais répond à l’essai : on reste'); return false; }
        const st = await statut(vers);
        const nf = FOURNISSEURS[f].nom, nv = FOURNISSEURS[vers].nom;
        if (!st.connecte) { log('relais : ' + nf + ' refuse et ' + nv + ' n’est pas connecté'); try { prevenir('IA : ' + nf + ' refuse', nf + ' refuse la connexion (abonnement fini ou connexion expirée), et ' + nv + ', ton relais, n’est pas connecté : Réglages › IA.'); } catch { /* rien */ } return false; }
        const usages = {};
        for (const [u, v] of Object.entries(choix.usages || {})) { if (v.fournisseur === f) { const {modele, effort, ...reste} = v; usages[u] = {...reste, fournisseur: vers}; } else usages[u] = v; }
        const ecoNeuf = {};
        for (const [k, v] of Object.entries(choix.ecosysteme)) ecoNeuf[k] = v === f ? 'suit' : v;
        changer({actif: vers, usages, ecosysteme: ecoNeuf, bascule: {de: f, vers, at: now(), motif: String(s1.brut || s1.error || brut).replace(/sk-[A-Za-z0-9_-]{8,}/g, '[jeton]').replace(/\s+/g, ' ').trim().slice(0, 160)}}, true);
        log('relais : ' + nf + ' refuse ; tout passe sur ' + nv);
        try { prevenir('IA : passé sur ' + nv, nf + ' refuse la connexion (abonnement fini ou connexion expirée). Ton assistant et tout l’écosystème passent sur ' + nv + '. Pour revenir : Réglages › IA.'); } catch { /* rien */ }
        return true;
      } finally { relaisEnCours = null; }
    })();
    return relaisEnCours;
  }

  return {choix: () => choix, jetonClaude, entretien, changer, echec, noter, origine: (id) => ORIGINES.get(id) || '', nom: (f) => FOURNISSEURS[f]?.nom || f, resoudre: (kind, o) => resoudre(choix, kind, o), lancer, etat, statut, capacites, connecter, code, cle, amical, ecoFichier};
}
