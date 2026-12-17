#!/usr/bin/env node
/* Banc des skills (4/12/2026 ; sa demande : « une skill par outil ou agent IA qu'on a utilisé, et veiller à les maintenir »).
   Ce qu'il tient, pour que les skills ne vieillissent pas en silence :
   1. chaque dossier d'agent de jarvis-os/ (tout dossier qui n'est pas dans NON_AGENTS) est nommé par au moins une skill d'agent :
      un kit d'agent neuf ne passe pas sans sa skill ;
   2. chaque skill d'agent (AGENTS) existe, a son nom, sa description (1 024 caractères au plus) et sa section « ## Tenir cette skill » ;
   3. chaque chemin du dépôt cité entre accents graves dans une skill existe ; un chemin pas encore dans main se déclare dans
      `<!-- pas-encore-dans-main: chemin chemin -->`, et cette ligne devient une erreur dès que le chemin arrive (à retirer alors) ;
   4. chaque skill du dossier est citée dans le tableau des compétences de CLAUDE.md.
   Lancer : node essais/skills/skills.test.mjs (ou node essais/bancs.mjs skills). Code 0 si tout est vert. */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const RACINE = process.env.SKILLS_RACINE || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SKILLS = path.join(RACINE, '.claude', 'skills');
/* les skills d'agent ou d'outil IA ; une de plus = une ligne ici, sa skill, et sa ligne dans CLAUDE.md */
const AGENTS = ['hermes', 'openbot', 'mausbot', 'orca', 'nod', 't3code', 'antigravity', 'serveur-jarvis', 'moteurs-ia', 'codex-serveur'];
/* les dossiers de jarvis-os/ qui ne sont pas un agent (l'app, son serveur, ses services sans IA) */
const NON_AGENTS = ['app', 'server', 'web', 'coffre', 'memoire', 'searxng', 'changedetection', 'laposte', 'trafic', 'ggdeals'];

let ok = 0, ko = 0;
const verif = (nom, vrai, detail = '') => { if (vrai) { ok++; console.log('  ✓ ' + nom); } else { ko++; console.log('  ✗ ' + nom + (detail ? ' : ' + detail : '')); } };
const lire = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return null; } };
const existe = (rel) => fs.existsSync(path.join(RACINE, rel.replace(/\/$/, '')));

const dossiers = fs.existsSync(SKILLS) ? fs.readdirSync(SKILLS).filter((n) => fs.existsSync(path.join(SKILLS, n, 'SKILL.md'))).sort() : [];
const textes = Object.fromEntries(dossiers.map((n) => [n, lire(path.join(SKILLS, n, 'SKILL.md'))]));

console.log('Skills d\'agent');
for (const n of AGENTS) {
  const t = textes[n];
  verif(n + ' : la skill existe', t != null, '.claude/skills/' + n + '/SKILL.md absent');
  if (t == null) continue;
  const tete = (t.match(/^---\n([\s\S]*?)\n---\n/) || [])[1] || '';
  const desc = ((tete.match(/^description:\s*(.*)$/m) || [])[1] || '').trim();
  verif(n + ' : son nom', new RegExp('^name:\\s*' + n + '\\s*$', 'm').test(tete));
  verif(n + ' : sa description (1 024 caractères au plus)', desc.length > 40 && desc.length <= 1024, desc.length + ' caractères');
  verif(n + ' : section « Tenir cette skill »', /^## Tenir cette skill/m.test(t));
}

console.log('Chaque dossier d\'agent de jarvis-os/ a sa skill');
const agentsTexte = AGENTS.map((n) => textes[n] || '').join('\n');
for (const d of fs.readdirSync(path.join(RACINE, 'jarvis-os'), {withFileTypes: true}).filter((e) => e.isDirectory()).map((e) => e.name).sort()) {
  if (NON_AGENTS.includes(d)) continue;
  verif('jarvis-os/' + d + ' : nommé par une skill d\'agent', agentsTexte.includes('jarvis-os/' + d), 'aucune skill d\'AGENTS ne cite `jarvis-os/' + d + '/` (agent neuf : sa skill ; pas un agent : NON_AGENTS)');
}

console.log('Les chemins cités existent');
for (const n of dossiers) {
  const t = textes[n];
  const attente = [...t.matchAll(/<!--\s*pas-encore-dans-main:([^>]*)-->/g)].flatMap((m) => m[1].trim().split(/\s+/)).filter(Boolean);
  const cites = [...new Set([...t.matchAll(/`((?:docs|jarvis-os|essais|\.claude)\/[^`\s<>*{}|]+)`/g)].map((m) => m[1].replace(/[.,;:]+$/, '')))];
  const manquants = cites.filter((c) => !existe(c) && !attente.includes(c));
  verif(n + ' : ' + cites.length + ' chemins cités', manquants.length === 0, 'absents : ' + manquants.join(', '));
  const arrives = attente.filter(existe);
  verif(n + ' : rien de déclaré « pas encore dans main » qui y est déjà', arrives.length === 0, 'arrivés dans le dépôt, à retirer de la ligne pas-encore-dans-main : ' + arrives.join(', '));
}

console.log('CLAUDE.md cite chaque skill');
const claude = lire(path.join(RACINE, 'CLAUDE.md')) || '';
for (const n of dossiers) verif(n + ' : dans le tableau des compétences', new RegExp('\\|\\s*`' + n.replace(/[-]/g, '\\-') + '`\\s*\\|').test(claude));

console.log(`\n${ok} vérifications bonnes, ${ko} en échec`);
process.exit(ko ? 1 : 0);
