/* JARVIS OS — l'OCR du serveur (0.148.0, 3/12/2026) : lit le texte d'une photo ou d'un PDF scanné déposé dans Papiers, pour que depot.mjs
   le range comme un PDF. RapidOCR (modèles ONNX, gratuit, hors ligne), installé par install/ocr.sh dans ~/ocr/venv, sans droits root.
   Les garde-fous, tous ici :
   - un fichier à la fois (file d'attente), dans un processus enfant arrêté après chaque lecture : rien ne reste chargé en mémoire ;
   - il tourne sous le plafond de mémoire du service jarvis (MemoryMax) avec l'écoute : il n'est lancé que s'il reste au moins 900 Mo
     libres sous ce plafond (et sur la machine) ; mesuré : 660 Mo au pic pour une photo d'iPhone réduite à 2000 pixels ; sinon, refus ;
   - l'enfant ne reçoit PAS l'environnement de JARVIS (ses jetons) : seulement PATH, HOME, la langue et 2 fils de calcul ;
   - 90 secondes au plus, puis arrêté (SIGKILL) ; 200 Ko de sortie au plus ; une sortie qui n'est pas du JSON est un refus ;
   - seuls un chemin absolu et une extension connue (jpg, png, heic, pdf) sont passés au script ; il n'ouvre aucune adresse. */
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';

const MO = 1048576;
const EXTS = new Set(['jpg', 'png', 'heic', 'pdf']);

/* la mémoire libre sous le plafond du service (cgroup v2), bornée par la mémoire libre de la machine ; sans plafond : celle de la machine */
export function memoireLibre({lire = (f) => fs.readFileSync(f, 'utf8'), systeme = () => os.freemem()} = {}) {
  const machine = systeme();
  try {
    const l = lire('/proc/self/cgroup').split('\n').find((x) => x.startsWith('0::')); if (!l) return machine;
    const base = '/sys/fs/cgroup' + l.slice(3).trim().replace(/\/+$/, ''), max = lire(base + '/memory.max').trim();
    if (max === 'max') return machine;
    const reste = Number(max) - Number(lire(base + '/memory.current').trim());
    return Number.isFinite(reste) ? Math.min(Math.max(reste, 0), machine) : machine;
  } catch { return machine; }
}

export function createOcr({py, helper, libre = () => memoireLibre(), besoin = 900 * MO, delai = 90000, log = () => {}}) {
  const pret = () => { try { return fs.statSync(py).isFile() && fs.statSync(helper).isFile(); } catch { return false; } };
  let file = Promise.resolve();
  const refus = (raison) => ({ok: false, raison});
  function une({chemin, ext}) {
    if (!pret()) return refus('OCR pas installé');
    if (!EXTS.has(ext) || typeof chemin !== 'string' || !chemin.startsWith('/')) return refus('fichier non permis');
    const l = libre(); if (l < besoin) { log('[jarvis] OCR retenu : ' + Math.round(l / MO) + ' Mo libres'); return refus('pas assez de mémoire libre sur le serveur'); }
    return new Promise((fin) => {
      const env = {PATH: '/usr/local/bin:/usr/bin:/bin', HOME: os.homedir(), LANG: 'C.UTF-8', OMP_NUM_THREADS: '2', OPENBLAS_NUM_THREADS: '2'};
      let sortie = '', fini = false;
      const p = spawn(py, ['-I', helper, chemin, ext], {env, stdio: ['ignore', 'pipe', 'ignore']});
      const finir = (r) => { if (fini) return; fini = true; clearTimeout(t); fin(r); };
      const t = setTimeout(() => { try { p.kill('SIGKILL'); } catch { /* déjà fini */ } finir(refus('la lecture a pris trop de temps')); }, delai);
      p.stdout.setEncoding('utf8');
      p.stdout.on('data', (c) => { sortie += c; if (sortie.length > 200000) { try { p.kill('SIGKILL'); } catch { /* fini */ } finir(refus('sortie trop longue')); } });
      p.on('error', () => finir(refus('OCR impossible à lancer')));
      p.on('close', () => {
        let j = null; try { j = JSON.parse(sortie.trim().split('\n').pop()); } catch { j = null; }
        if (!j || typeof j !== 'object') return finir(refus('réponse illisible de l’OCR'));
        if (j.ok !== true) return finir(refus(String(j.raison || 'échec de l’OCR').slice(0, 80)));
        finir({ok: true, texte: String(j.texte || '').slice(0, 20000)});
      });
    });
  }
  const lire = (a) => { const r = file.then(() => une(a || {})); file = r.catch(() => {}); return r; };
  return {pret, lire};
}
