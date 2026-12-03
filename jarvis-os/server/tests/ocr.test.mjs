/* Banc du lanceur de l'OCR (0.148.0) : node jarvis-os/server/tests/ocr.test.mjs — un faux « python » (un script shell qui lance node),
   aucun modèle, aucun réseau. Le vrai script (ocr/ocr_helper.py) est essayé sur le serveur à l'installation (install/ocr.sh). */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const {createOcr, memoireLibre} = await import('../ocr.mjs');
const results = []; let fails = 0;
const ok = (name, cond, info) => { results.push((cond ? 'OK   ' : 'ÉCHEC') + ' ' + name + (info && !cond ? ' :: ' + info : '')); if (!cond) fails++; };
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'ocr-'));
const PY = path.join(DIR, 'python'), AIDE = path.join(DIR, 'aide.mjs'), JOURNAL = path.join(DIR, 'journal.txt');
fs.writeFileSync(PY, '#!/bin/sh\nshift\nexec "' + process.execPath + '" "$@"\n', {mode: 0o755});   /* « python -I aide f ext » → « node aide f ext » */
fs.writeFileSync(AIDE, `import fs from 'node:fs';
const [f, ext] = process.argv.slice(2), mode = fs.readFileSync(f, 'utf8').trim();
fs.appendFileSync(${JSON.stringify(JOURNAL)}, 'debut ' + Date.now() + '\\n');
if (mode === 'lent') await new Promise((r) => setTimeout(r, 5000));
if (mode === 'moyen') await new Promise((r) => setTimeout(r, 200));
fs.appendFileSync(${JSON.stringify(JOURNAL)}, 'fin ' + Date.now() + '\\n');
if (mode === 'bavard') process.stdout.write('pas du JSON\\n');
else if (mode === 'env') process.stdout.write(JSON.stringify({ok: true, texte: Object.keys(process.env).sort().join(',')}) + '\\n');
else process.stdout.write(JSON.stringify({ok: true, texte: 'QUITTANCE DE LOYER (' + ext + ')'}) + '\\n');
`);
const fichier = (nom, mode) => { const f = path.join(DIR, nom); fs.writeFileSync(f, mode); return f; };
try {
  const absent = createOcr({py: path.join(DIR, 'rien'), helper: AIDE});
  const r0 = await absent.lire({chemin: fichier('a.jpg', 'normal'), ext: 'jpg'});
  ok('pas installé : pret() est faux, la lecture rend un refus sans rien lancer', absent.pret() === false && r0.ok === false && /pas installé/.test(r0.raison), JSON.stringify(r0));

  const juste = createOcr({py: PY, helper: AIDE, libre: () => 500 * 1048576});
  const r1 = await juste.lire({chemin: fichier('b.jpg', 'normal'), ext: 'jpg'});
  ok('moins de 900 Mo libres sous le plafond de JARVIS : rien n’est lancé (l’écoute chargée ne fait pas tomber JARVIS)', r1.ok === false && /mémoire/.test(r1.raison) && !fs.existsSync(JOURNAL), JSON.stringify(r1));

  process.env.JARVIS_ESSAI_SECRET = 'ne-doit-pas-passer';
  const O = createOcr({py: PY, helper: AIDE, libre: () => 4e9, delai: 1500});
  const r2 = await O.lire({chemin: fichier('c.jpg', 'normal'), ext: 'jpg'});
  ok('assez de mémoire : le texte lu est rendu', O.pret() === true && r2.ok === true && r2.texte === 'QUITTANCE DE LOYER (jpg)', JSON.stringify(r2));
  const r3 = await O.lire({chemin: fichier('d.jpg', 'env'), ext: 'jpg'});
  ok('l’enfant ne reçoit pas l’environnement de JARVIS (ses secrets) : seulement PATH, HOME, la langue et le nombre de fils', r3.ok && !/JARVIS/.test(r3.texte) && /OMP_NUM_THREADS/.test(r3.texte) && /PATH/.test(r3.texte), r3.texte);
  const r4 = await O.lire({chemin: fichier('e.jpg', 'bavard'), ext: 'jpg'});
  ok('une sortie qui n’est pas du JSON : refus propre', r4.ok === false && /illisible/.test(r4.raison), JSON.stringify(r4));
  const t0 = Date.now(), r5 = await O.lire({chemin: fichier('f.jpg', 'lent'), ext: 'jpg'});
  ok('trop long : l’enfant est arrêté au bout du délai, refus propre', r5.ok === false && /trop de temps/.test(r5.raison) && Date.now() - t0 < 4000, JSON.stringify(r5) + ' ' + (Date.now() - t0));
  const r6 = await O.lire({chemin: fichier('g.exe', 'normal'), ext: 'exe'}), r7 = await O.lire({chemin: '-x', ext: 'jpg'});
  ok('une extension inconnue ou un chemin qui ressemble à une option : rien n’est lancé', r6.ok === false && r7.ok === false, JSON.stringify([r6, r7]));
  fs.writeFileSync(JOURNAL, '');
  const deux = await Promise.all([O.lire({chemin: fichier('h.jpg', 'moyen'), ext: 'jpg'}), O.lire({chemin: fichier('i.png', 'moyen'), ext: 'png'})]);
  const j = fs.readFileSync(JOURNAL, 'utf8').trim().split('\n').map((l) => l.split(' ')[0]);
  ok('une lecture à la fois : deux demandes ensemble se suivent, sans se chevaucher', deux.every((x) => x.ok) && j.join() === 'debut,fin,debut,fin', j.join());

  /* la mémoire libre sous le plafond, lue dans le cgroup v2 du service */
  const faux = (m) => (f) => { if (!(f in m)) throw Object.assign(new Error('absent'), {code: 'ENOENT'}); return m[f]; };
  const cg = {'/proc/self/cgroup': '0::/system.slice/jarvis.service\n', '/sys/fs/cgroup/system.slice/jarvis.service/memory.max': '1610612736\n', '/sys/fs/cgroup/system.slice/jarvis.service/memory.current': '1073741824\n'};
  const l1 = memoireLibre({lire: faux(cg), systeme: () => 8e9}), l2 = memoireLibre({lire: faux({...cg, '/sys/fs/cgroup/system.slice/jarvis.service/memory.max': 'max\n'}), systeme: () => 3e9});
  const l3 = memoireLibre({lire: faux(cg), systeme: () => 1e8}), l4 = memoireLibre({lire: faux({}), systeme: () => 2e9});
  ok('mémoire libre : le reste sous le plafond du service (1,5 Go − 1 Go), ou la mémoire libre de la machine si elle est plus basse ou sans plafond', l1 === 536870912 && l2 === 3e9 && l3 === 1e8 && l4 === 2e9, JSON.stringify([l1, l2, l3, l4]));
} catch (e) { ok('exception', false, (e && e.stack) || String(e)); }
fs.rmSync(DIR, {recursive: true, force: true});
console.log(results.join('\n'));
console.log((fails ? 'ÉCHECS : ' + fails : 'Tout est bon') + ' (' + results.length + ' vérifications)');
process.exit(fails ? 1 : 0);
