#!/usr/bin/env node
// Contrôle à bas coût : rend un Short en petit, puis range une image toutes les N secondes sur une seule planche.
//   node planche.mjs <id> [pas en secondes, 1.5 par défaut] [début] [fin]   → out/<id>-planche.jpg
// Une planche se relit en une fois : c'est le contrôle visuel avant tout rendu en pleine taille.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ICI = path.dirname(fileURLToPath(import.meta.url));
const [id, pas = '1.5', debut, fin] = process.argv.slice(2);
if (!id) { console.error('Usage : planche.mjs <id> [pas] [début] [fin]'); process.exit(2); }
const m = JSON.parse(fs.readFileSync(path.join(ICI, 'src', 'minutage', id + '.json'), 'utf8'));
const NAV = process.env.NAVIGATEUR || '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
fs.mkdirSync(path.join(ICI, 'out'), { recursive: true });
const petit = path.join(ICI, 'out', id + '-petit.mp4'), planche = path.join(ICI, 'out', id + '-planche.jpg');
const a = debut ? Math.round(+debut * m.ips) : 0, b = fin ? Math.min(m.images - 1, Math.round(+fin * m.ips)) : m.images - 1;
// Avec VIDEO=<fichier.mp4>, la planche est tirée d'une vidéo déjà rendue : aucun rendu de plus.
const r = process.env.VIDEO ? { status: 0 } : spawnSync('npx', ['remotion', 'render', 'src/index.jsx', id, petit, '--browser-executable=' + NAV, '--scale=0.3', '--codec=h264', '--crf=28', '--concurrency=4', '--muted', '--log=error', `--frames=${a}-${b}`], { cwd: ICI, stdio: 'inherit' });
if (r.status !== 0) process.exit(r.status || 1);
const n = Math.ceil((b - a + 1) / m.ips / +pas) + 1, col = Math.min(7, n), lig = Math.ceil(n / col);
const f = spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', process.env.VIDEO || petit, '-vf', `fps=1/${pas}:start_time=0:round=down,scale=324:-2,tile=${col}x${lig}:padding=6:color=white`, '-frames:v', '1', '-q:v', '4', planche], { stdio: 'inherit' });
if (f.status !== 0) process.exit(f.status || 1);
console.log(`${planche} : ${n} images, une toutes les ${pas} s, de ${(a / m.ips).toFixed(1)} à ${(b / m.ips).toFixed(1)} s (${col} par ligne)`);
