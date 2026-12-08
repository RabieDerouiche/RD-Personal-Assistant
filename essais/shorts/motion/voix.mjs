#!/usr/bin/env node
// Script JSON → une bande son (public/<id>.wav) et le minutage des scènes et des mots (src/minutage/<id>.json).
//   PIPER=<piper> VOIX=<dossier des voix piper> node voix.mjs scripts/<nom>.json [modèle.onnx]
// Sans modèle donné, le champ « voix » du script (tom, siwis, upmc) est cherché dans $VOIX/fr/fr_FR/<voix>/medium/.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const [fichier, modeleDonne] = process.argv.slice(2);
if (!fichier) { console.error('Usage : voix.mjs <script.json> [modèle piper .onnx]'); process.exit(2); }
const data = JSON.parse(fs.readFileSync(fichier, 'utf8'));
const modele = modeleDonne || (process.env.VOIX && data.voix ? path.join(process.env.VOIX, 'fr', 'fr_FR', data.voix, 'medium', `fr_FR-${data.voix}-medium.onnx`) : null);
if (!modele || !fs.existsSync(modele)) { console.error('Modèle de voix introuvable : ' + modele); process.exit(2); }
// Rythme posé : de vraies respirations entre les phrases et entre les scènes ; fin courte, pour que la boucle s'enchaîne.
const HZ = 44100, IPS = 30, P = data.pauses || {};
const DEBUT = P.debut ?? 0.2, PAUSE = P.phrase ?? 0.3, PAUSE_SCENE = P.scene ?? 0.6, FIN = P.fin ?? 0.35, LARGEUR = data.sousMax || 16;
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
    if (!g || g.mots.length >= 3 || long + 1 + m.length > LARGEUR || coupe) { g = { t0: mot.t0, t1: mot.t1, mots: [] }; groupes.push(g); }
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
// DEST=<dossier> : la voix et le minutage vont dans ce dossier (moteur HyperFrames, `essais/shorts/hyper/`), au lieu de `public/` et `src/minutage/`.
const DEST = process.env.DEST;
fs.mkdirSync(DEST || path.join(ICI, 'src', 'minutage'), { recursive: true });
fs.writeFileSync(DEST ? path.join(DEST, 'voix.wav') : path.join(ICI, 'public', data.id + '.wav'), Buffer.concat([e, pcm]));
fs.writeFileSync(DEST ? path.join(DEST, 'minutage.json') : path.join(ICI, 'src', 'minutage', data.id + '.json'), JSON.stringify({ id: data.id, style: data.style, titre: data.titre, ips: IPS, duree, images: Math.ceil(duree * IPS), scenes, groupes }, null, 1));
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`${data.id} : ${duree.toFixed(1)} s, ${scenes.map((s) => `${s.nom} ${s.t0.toFixed(1)}→${s.t1.toFixed(1)}`).join(' | ')}`);
