/* Banc de jarvis-os/trafic/cle.sh (3/12/2026, sa demande : « fais-moi un script pour poser la clé ») : la clé PRIM tapée par lui, vérifiée par PRIM,
   enregistrée 600 et relue par le vrai lecteur de JARVIS (trafic.mjs). Faux PRIM en HTTP sur 127.0.0.1 ; chemins du banc par variables.
   Entrées du banc pour essais/bancs.mjs : from '../../trafic/' (cle.sh). Le script ne tourne qu'en root : ailleurs, le banc est dit sauté. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import {execFile} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {lireCleFichier} from '../trafic.mjs';

let n = 0, ko = 0;
const ok = (t, c, d) => { n++; if (c) console.log('OK    ' + t); else { ko++; console.log('ÉCHEC ' + t + (d !== undefined ? ' :: ' + d : '')); } };
const J_ = (x) => JSON.stringify(x);
const KIT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'trafic', 'cle.sh');
if (!(process.getuid && process.getuid() === 0)) { console.log('SAUTÉ (cle.sh ne tourne qu’en root)'); process.exit(0); }

const BONNE = 'cleBonneDuBanc_1234567890abcdef', D = fs.mkdtempSync(path.join(os.tmpdir(), 'prim-cle-')), HOME = path.join(D, 'jarvis'), DD = path.join(D, 'dropin');
fs.mkdirSync(HOME, {mode: 0o700});
const vus = [];
const srv = http.createServer((q, r) => { vus.push({url: q.url, cle: q.headers.apikey || ''});
  if (!/^\/marketplace\/v2\/navitia\/line_reports\/lines\/line%3AIDFM%3AC02344\/line_reports\?count=1$/.test(q.url)) { r.writeHead(404); return r.end('{}'); }
  r.writeHead(q.headers.apikey === BONNE ? 200 : 401); r.end('{}'); });
await new Promise((z) => srv.listen(0, '127.0.0.1', z));
const SC = path.join(D, 'systemctl'); fs.writeFileSync(SC, '#!/bin/bash\necho "$@" >> ' + path.join(D, 'sctl.log') + '\n', {mode: 0o755});
const env = {...process.env, PRIM_CLE: path.join(HOME, 'prim.cle'), PRIM_DROPIN_DIR: DD, PRIM_PROPRIO: 'root:root', PRIM_URL: 'http://127.0.0.1:' + srv.address().port, PRIM_SYSTEMCTL: SC};
const lance = (arg, entree) => new Promise((z) => { const c = execFile('bash', [KIT, arg], {env, timeout: 30000}, (e, o, er) => z({code: e ? e.code || 1 : 0, out: o + er})); c.stdin.end(entree || ''); });

const F = env.PRIM_CLE, DROP = path.join(DD, 'trafic.conf');
const a = await lance('poser', '  ' + BONNE + '  \n');
const st = fs.existsSync(F) ? fs.lstatSync(F) : null, lu = lireCleFichier(F), drop = fs.existsSync(DROP) ? fs.readFileSync(DROP, 'utf8') : '';
ok('bonne clé : vérifiée auprès de PRIM (en-tête apiKey, ligne T13), enregistrée 600 (espaces retirés), relue telle quelle par trafic.mjs, sans jamais être affichée',
  a.code === 0 && st && st.isFile() && (st.mode & 0o777) === 0o600 && lu.ok && lu.cle === BONNE && vus.length === 1 && vus[0].cle === BONNE && !a.out.includes(BONNE) && /Redémarre JARVIS/.test(a.out), J_([a, lu.etat, vus]));
ok('bonne clé : le drop-in trafic.conf (644) donne le chemin du fichier, jamais la clé ; systemctl daemon-reload',
  drop.includes('Environment=JARVIS_PRIM_CLE_FICHIER=' + F) && !drop.includes(BONNE) && (fs.statSync(DROP).mode & 0o777) === 0o644 && /daemon-reload/.test(fs.readFileSync(path.join(D, 'sctl.log'), 'utf8')), drop);
const b = await lance('poser', 'cleRefuseeParPrim_0987654321\n');
ok('clé refusée par PRIM (401) : rien enregistré, l’ancienne clé reste', b.code !== 0 && /refuse cette clé/.test(b.out) && lireCleFichier(F).cle === BONNE && !b.out.includes('cleRefusee'), J_(b));
const nv = vus.length, c = await lance('poser', 'abc;touch /tmp/pirate-prim\n'), d = await lance('poser', '\n');
ok('clé piégée ou vide : refusée sans appeler PRIM ni rien exécuter', c.code !== 0 && d.code !== 0 && vus.length === nv && !fs.existsSync('/tmp/pirate-prim') && lireCleFichier(F).cle === BONNE, J_([c, d]));
const e = await lance('etat');
ok('etat : dit que la clé est posée (droits, taille) sans l’afficher', e.code === 0 && /Clé posée \(600 root:root/.test(e.out) && /Drop-in/.test(e.out) && !e.out.includes(BONNE), e.out);
fs.rmSync(F); fs.symlinkSync('/etc/hostname', F);
const f = await lance('poser', BONNE + '\n');
ok('fichier de clé remplacé par un lien : refusé, le lien n’est pas suivi', f.code !== 0 && /lien/.test(f.out) && fs.lstatSync(F).isSymbolicLink() && !fs.readFileSync('/etc/hostname', 'utf8').includes(BONNE), J_(f));
fs.rmSync(F);
const g = await lance('retirer');
ok('retirer : clé et drop-in enlevés', g.code === 0 && !fs.existsSync(F) && !fs.existsSync(DROP), J_(g));
srv.close(); fs.rmSync(D, {recursive: true, force: true});
console.log(ko ? ko + ' échec(s) sur ' + n : 'Tout passe (' + n + ' vérifications).');
process.exit(ko ? 1 : 0);
