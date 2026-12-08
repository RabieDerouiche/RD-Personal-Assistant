#!/usr/bin/env node
// Fabrique un Short (1080 × 1920, 30 images par seconde) à partir d'un script JSON :
//   voix (une phrase = un fichier son) → minutage → images (page gabarit.html dans Chromium) → vidéo (ffmpeg).
// Rien n'est publié : le fichier .mp4 reste sur le disque.
//
//   node essais/shorts/fabriquer.mjs <script.json> --sortie <dossier> [--voix piper:<modèle.onnx> | dossier:<dossier de .wav>]
//                                    [--images-seules] [--verifier]
//
// --voix dossier:<d> : les sons sont déjà faits (un autre moteur, une voix clonée), nommés <scène>-<phrase>.wav (à partir de 1).
// --verifier : minutage et contrôle de mise en page seulement, sans vidéo.
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const IPS = 30, HZ = 44100;
const PAUSE_PHRASE = 0.2, PAUSE_SCENE = 0.34, DEBUT = 0.3, FIN = 0.9;

const args = process.argv.slice(2);
const opt = (nom, defaut = null) => { const i = args.indexOf('--' + nom); return i >= 0 ? args[i + 1] : defaut; };
const drapeau = (nom) => args.includes('--' + nom);
const fichierScript = args.find((a) => a.endsWith('.json'));
if (!fichierScript) { console.error('Usage : fabriquer.mjs <script.json> --sortie <dossier> [--voix piper:<modèle.onnx>|dossier:<d>]'); process.exit(2); }
const sortie = path.resolve(opt('sortie', './sortie'));
const voix = opt('voix', process.env.SHORTS_VOIX || '');
fs.mkdirSync(sortie, { recursive: true });
const cache = path.join(sortie, 'sons'); fs.mkdirSync(cache, { recursive: true });

const data = JSON.parse(fs.readFileSync(fichierScript, 'utf8'));
const nom = data.id || path.basename(fichierScript, '.json');

// --- 1. La voix : un son par phrase, ramené en 16 bits mono 44,1 kHz -------------------------------------------
function sonBrut(texte, iScene, iPhrase) {
  let wav;
  if (voix.startsWith('dossier:')) {
    wav = path.join(voix.slice(8), `${iScene + 1}-${iPhrase + 1}.wav`);
    if (!fs.existsSync(wav)) throw new Error('son absent : ' + wav);
  } else if (voix.startsWith('piper:')) {
    const modele = voix.slice(6);
    const cle = createHash('sha1').update(modele + '\n' + texte).digest('hex').slice(0, 16);
    wav = path.join(cache, cle + '.wav');
    if (!fs.existsSync(wav)) {
      const r = spawnSync(process.env.PIPER || 'piper', ['-m', modele, '-f', wav, '--sentence-silence', '0.12'], { input: texte + '\n', encoding: 'utf8' });
      if (r.status !== 0 || !fs.existsSync(wav)) throw new Error('piper a échoué : ' + (r.stderr || r.error));
    }
  } else throw new Error('Indique la voix : --voix piper:<modèle.onnx> ou --voix dossier:<dossier>');
  // Silences du début et de la fin retirés, pour que le minutage suive la parole.
  const filtre = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.06,areverse';
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', wav, '-af', filtre, '-ar', String(HZ), '-ac', '1', '-f', 's16le', '-'], { maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error('ffmpeg (son) : ' + r.stderr);
  return r.stdout;
}

// --- 2. Le minutage : chaque phrase, chaque scène, chaque groupe de mots des sous-titres ---------------------------
const morceaux = []; // { t0, pcm }
let t = DEBUT;
data.sous = [];
data.scenes.forEach((s, i) => {
  s.t0 = Math.max(0, t - 0.12);
  (s.phrases || []).forEach((p, j) => {
    const pcm = sonBrut(p.dit || p.sous, i, j), duree = pcm.length / 2 / HZ;
    p.t0 = t; p.t1 = t + duree;
    morceaux.push({ t0: t, pcm });
    // Sous-titres : groupes de 3 mots au plus (ou 20 signes), durée au prorata des signes.
    const liste = String(p.sous || p.dit).split(/\s+/).filter(Boolean), total = liste.join('').length;
    let curseur = p.t0, groupe = null;
    liste.forEach((m, k) => {
      const d = duree * (m.length / total), mot = { m, t0: curseur, t1: curseur + d };
      curseur += d;
      const long = groupe ? groupe.mots.map((x) => x.m).join(' ').length : 0;
      const coupe = groupe && /[.!?:;,…]$/.test(groupe.mots[groupe.mots.length - 1].m);
      if (!groupe || groupe.mots.length >= 3 || long + 1 + m.length > 20 || coupe) { groupe = { t0: mot.t0, t1: mot.t1, mots: [] }; data.sous.push(groupe); }
      groupe.mots.push(mot); groupe.t1 = mot.t1;
      if (k === liste.length - 1) groupe.t1 = p.t1 + 0.1;
    });
    t = p.t1 + PAUSE_PHRASE;
  });
  t += PAUSE_SCENE - PAUSE_PHRASE;
  s.t1 = t - 0.12;
});
const duree = t - PAUSE_SCENE + FIN;
data.scenes[data.scenes.length - 1].t1 = duree;
data.duree = duree;
console.log(`${nom} : ${data.scenes.length} scènes, ${duree.toFixed(1)} s, ${data.sous.length} groupes de sous-titres`);

// --- 3. La bande son -------------------------------------------------------------------------------------------
const pcm = Buffer.alloc(Math.ceil(duree * HZ) * 2);
for (const m of morceaux) m.pcm.copy(pcm, Math.round(m.t0 * HZ) * 2);
const entete = Buffer.alloc(44);
entete.write('RIFF', 0); entete.writeUInt32LE(36 + pcm.length, 4); entete.write('WAVEfmt ', 8); entete.writeUInt32LE(16, 16);
entete.writeUInt16LE(1, 20); entete.writeUInt16LE(1, 22); entete.writeUInt32LE(HZ, 24); entete.writeUInt32LE(HZ * 2, 28);
entete.writeUInt16LE(2, 32); entete.writeUInt16LE(16, 34); entete.write('data', 36); entete.writeUInt32LE(pcm.length, 40);
const fichierSon = path.join(sortie, nom + '.wav');
fs.writeFileSync(fichierSon, Buffer.concat([entete, pcm]));
fs.writeFileSync(path.join(sortie, nom + '.minutage.json'), JSON.stringify(data, null, 1));

// --- 4. Les images -----------------------------------------------------------------------------------------------
const require = createRequire(import.meta.url);
let playwright;
try { playwright = require('playwright'); } catch { playwright = createRequire(process.execPath)('playwright'); }
const navigateur = await playwright.chromium.launch();
const page = await (await navigateur.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 })).newPage();
await page.goto('file://' + path.join(ICI, 'gabarit.html'));
await page.evaluate((d) => window.preparer(d), data);

// Contrôle de mise en page : rien ne sort de sa zone.
const soucis = await page.evaluate(() => window.depassements());
if (soucis.length) { console.error('Mise en page : ' + soucis.length + ' dépassement(s)\n - ' + soucis.join('\n - ')); await navigateur.close(); process.exit(1); }
console.log('Mise en page : aucun dépassement (scènes et sous-titres mesurés)');
if (drapeau('verifier')) { await navigateur.close(); process.exit(0); }

// Une image fixe par scène, pour relire sans lancer la vidéo.
for (const [i, s] of data.scenes.entries()) {
  await page.evaluate((x) => window.dessiner(x), Math.min(s.t1 - 0.4, s.t0 + (s.t1 - s.t0) * 0.85));
  await page.screenshot({ path: path.join(sortie, `${nom}-scene${i + 1}.jpg`), type: 'jpeg', quality: 85 });
}
if (drapeau('images-seules')) { await navigateur.close(); process.exit(0); }

const fichierVideo = path.join(sortie, nom + '.mp4');
const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(IPS), '-c:v', 'mjpeg', '-i', '-', '-i', fichierSon,
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', '-r', String(IPS),
  '-af', 'loudnorm=I=-15:TP=-1.5:LRA=11', '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-movflags', '+faststart', '-shortest', fichierVideo],
  { stdio: ['pipe', 'inherit', 'inherit'] });
const finFf = new Promise((ok, non) => ff.on('close', (c) => (c === 0 ? ok() : non(new Error('ffmpeg a rendu ' + c)))));
const total = Math.ceil(duree * IPS), debut = Date.now();
for (let n = 0; n < total; n++) {
  await page.evaluate((x) => window.dessiner(x), n / IPS);
  const image = await page.screenshot({ type: 'jpeg', quality: 92 });
  if (!ff.stdin.write(image)) await new Promise((r) => ff.stdin.once('drain', r));
  if (n % 150 === 0) process.stdout.write(`  image ${n}/${total}\r`);
}
ff.stdin.end();
await finFf;
await navigateur.close();
console.log(`Vidéo : ${fichierVideo} (${total} images en ${((Date.now() - debut) / 1000).toFixed(0)} s)`);
