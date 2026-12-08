#!/usr/bin/env node
// Script JSON → une bande son (public/voix.wav) et le minutage des scènes et des mots (src/minutage.json).
//   PIPER=<piper> node voix.mjs scripts/<nom>.json <modèle.onnx>
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const [fichier, modele] = process.argv.slice(2);
if (!fichier || !modele) { console.error('Usage : voix.mjs <script.json> <modèle piper .onnx>'); process.exit(2); }
const data = JSON.parse(fs.readFileSync(fichier, 'utf8'));
const HZ = 44100, IPS = 30, DEBUT = 0.25, PAUSE = 0.16, PAUSE_SCENE = 0.3, FIN = 1.2;
const tmp = fs.mkdtempSync(path.join(ICI, 'out-son-'));

function dire(texte, i) {
  const wav = path.join(tmp, i + '.wav');
  const r = spawnSync(process.env.PIPER || 'piper', ['-m', modele, '-f', wav, '--length-scale', String(data.debit || 1), '--sentence-silence', '0.1'], { input: texte + '\n', encoding: 'utf8' });
  if (r.status !== 0 || !fs.existsSync(wav)) throw new Error('piper : ' + (r.stderr || r.error));
  const filtre = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.06,areverse';
  const p = spawnSync('ffmpeg', ['-v', 'error', '-i', wav, '-af', filtre, '-ar', String(HZ), '-ac', '1', '-f', 's16le', '-'], { maxBuffer: 1 << 28 });
  if (p.status !== 0) throw new Error('ffmpeg : ' + p.stderr);
  return p.stdout;
}

let t = DEBUT; const morceaux = [], scenes = [], groupes = [];
data.phrases.forEach((p, i) => {
  const neuve = !scenes.length || scenes[scenes.length - 1].nom !== p.scene;
  if (neuve) { if (scenes.length) t += PAUSE_SCENE - PAUSE; scenes.push({ nom: p.scene, t0: Math.max(0, t - 0.2), phrases: [] }); }
  const pcm = dire(p.dit, i), duree = pcm.length / 2 / HZ;
  morceaux.push({ t0: t, pcm });
  const mots = p.sous.split(/\s+/).filter(Boolean), total = mots.join('').length;
  let c = t, g = null;
  mots.forEach((m) => {
    if (/^[:;!?]$/.test(m) && g) { g.mots[g.mots.length - 1].m += ' ' + m; return; }
    const d = duree * (m.length / total), mot = { m, t0: c, t1: c + d }; c += d;
    const long = g ? g.mots.map((x) => x.m).join(' ').length : 0, coupe = g && /[.!?:;,…]$/.test(g.mots[g.mots.length - 1].m);
    if (!g || g.mots.length >= 3 || long + 1 + m.length > 16 || coupe) { g = { t0: mot.t0, t1: mot.t1, mots: [] }; groupes.push(g); }
    g.mots.push(mot); g.t1 = mot.t1;
  });
  g.t1 = t + duree + 0.08;
  scenes[scenes.length - 1].phrases.push({ t0: t, t1: t + duree });
  t += duree + PAUSE;
});
const duree = t - PAUSE + FIN;
scenes.forEach((s, i) => { s.t1 = i < scenes.length - 1 ? scenes[i + 1].t0 : duree; });

const pcm = Buffer.alloc(Math.ceil(duree * HZ) * 2);
for (const m of morceaux) m.pcm.copy(pcm, Math.round(m.t0 * HZ) * 2);
const e = Buffer.alloc(44);
e.write('RIFF', 0); e.writeUInt32LE(36 + pcm.length, 4); e.write('WAVEfmt ', 8); e.writeUInt32LE(16, 16); e.writeUInt16LE(1, 20); e.writeUInt16LE(1, 22);
e.writeUInt32LE(HZ, 24); e.writeUInt32LE(HZ * 2, 28); e.writeUInt16LE(2, 32); e.writeUInt16LE(16, 34); e.write('data', 36); e.writeUInt32LE(pcm.length, 40);
fs.writeFileSync(path.join(ICI, 'public', 'voix.wav'), Buffer.concat([e, pcm]));
fs.writeFileSync(path.join(ICI, 'src', 'minutage.json'), JSON.stringify({ id: data.id, ips: IPS, duree, images: Math.ceil(duree * IPS), scenes, groupes }, null, 1));
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`${data.id} : ${duree.toFixed(1)} s, ${scenes.map((s) => `${s.nom} ${s.t0.toFixed(1)}→${s.t1.toFixed(1)}`).join(' | ')}`);
