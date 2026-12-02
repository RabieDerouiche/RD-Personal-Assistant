/* Banc de l'installeur de l'écoute (0.142.0, remarque de la session du serveur du 3/12/2026 : passer à la variante « fine » ne doit pas couper
   l'écoute qui marche si l'installation échoue en route). Faux `uv` et faux Python (rien n'est téléchargé) : on joue un échec de la
   construction, un échec de l'essai, une réussite, et l'on regarde ce que l'écoute garde (marque `ok`, `variante.json`). */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import {execFileSync} from 'node:child_process'; import {fileURLToPath} from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), SCRIPT = path.join(HERE, '..', 'install', 'ecoute.sh');
let n = 0, ko = 0; const ok = (t, c, d) => { n++; if (c) console.log('OK    ' + t); else { ko++; console.log('ÉCHEC ' + t + (d !== undefined ? ' :: ' + d : '')); } };
const FAUX_PY = `#!/bin/bash
if [ "\${1:-}" = "-" ]; then src=$(cat)
  case "$src" in
    *istupakov*) [ "\${FAUX_FINE:-ok}" = ko ] && { echo "téléchargement coupé" >&2; exit 1; }; mkdir -p "$2"; touch "$2/encoder-model.int8.onnx"; echo "Parakeet (encodeur requantifié) prêt"; exit 0 ;;
    *sherpa-onnx-nemo*) mkdir -p "$2"; touch "$2/encoder.int8.onnx"; echo "Parakeet (int8) prêt"; exit 0 ;;
    *wave.open*) : > "$2"; exit 0 ;;
  esac; exit 0
fi
case "\${1:-}" in
  *parakeet_helper.py) cat > /dev/null; [ "\${FAUX_TEST:-ok}" = ko ] && echo '{"ok": false}' || echo '{"ok": true, "engine": "'"$2"'"}' ;;
  *) cat > /dev/null 2>&1; echo '{"ok": true}' ;;
esac
`;
function lancer(env) {
  const H = fs.mkdtempSync(path.join(os.tmpdir(), 'ecoute-')), D = path.join(H, 'whisper'), P = path.join(D, 'parakeet'), B = path.join(H, '.local', 'bin');
  fs.mkdirSync(B, {recursive: true}); fs.writeFileSync(path.join(H, 'faux-python'), FAUX_PY, {mode: 0o755});
  fs.writeFileSync(path.join(B, 'uv'), `#!/bin/bash\nif [ "$1" = venv ]; then mkdir -p "\${@: -1}/bin"; cp "${path.join(H, 'faux-python')}" "\${@: -1}/bin/python"; fi\nexit 0\n`, {mode: 0o755});
  /* l'écoute qui marche avant : Parakeet int8 (sherpa), essayé et marqué */
  fs.mkdirSync(path.join(P, 'int8'), {recursive: true}); fs.writeFileSync(path.join(P, 'variante.json'), '{"engine": "sherpa", "variante": "int8"}\n'); fs.writeFileSync(path.join(P, 'ok'), '');
  let out = '', code = 0;
  try { out = execFileSync('bash', [SCRIPT], {env: {PATH: '/usr/bin:/bin', HOME: H, JARVIS_WHISPER_DIR: D, JARVIS_PARAKEET_VARIANTE: 'fine', JARVIS_FIN_DE_PHRASE: 'non', ...env}, stdio: ['ignore', 'pipe', 'pipe']}).toString(); }
  catch (e) { code = e.status; out = String(e.stdout || '') + String(e.stderr || ''); }
  const r = {code, out, ok: fs.existsSync(path.join(P, 'ok')), variante: fs.readFileSync(path.join(P, 'variante.json'), 'utf8').trim(), whisper: fs.existsSync(path.join(D, 'ok'))};
  fs.rmSync(H, {recursive: true, force: true}); return r;
}
const a = lancer({FAUX_FINE: 'ko'});
ok('la construction de « fine » échoue (téléchargement coupé) : l’écoute d’avant reste (Parakeet int8 marqué, variante.json inchangé), et le script le dit',
  a.ok && /"variante": "int8"/.test(a.variante) && a.whisper && /l’écoute d’avant reste/.test(a.out), JSON.stringify(a));
const b = lancer({FAUX_TEST: 'ko'});
ok('« fine » construite mais son essai échoue : l’écoute d’avant reste, rien n’est basculé', b.ok && /"variante": "int8"/.test(b.variante) && /l’écoute d’avant reste/.test(b.out), JSON.stringify(b));
const c = lancer({});
ok('« fine » construite et essayée : variante.json passe à fine (onnxasr), la marque est posée, le script le dit', c.ok && c.code === 0 && /"engine": "onnxasr", "variante": "fine"/.test(c.variante) && /Parakeet installé \(variante fine/.test(c.out), JSON.stringify(c));
/* 0.143.0 (mesure du 2/12/2026 : « fine » demande 7,5 Go pour se construire et 1,41 Go en marche contre 1,03 Go pour l'int8 ;
   son retour : l'écoute, il ne s'en sert presque pas) : sans variante imposée, c'est l'int8, quelle que soit la mémoire du serveur. */
const d = lancer({JARVIS_PARAKEET_VARIANTE: ''});
ok('sans variante imposée, même sur un serveur à 7 Go et plus : l’int8 (sherpa), jamais « fine »', d.ok && /"engine": "sherpa", "variante": "int8"/.test(d.variante) && /Parakeet installé \(variante int8/.test(d.out) && !/variante fine/.test(d.out), JSON.stringify(d));
console.log(ko ? ko + ' échec(s) sur ' + n : 'Tout passe (' + n + ' vérifications).');
process.exit(ko ? 1 : 0);
