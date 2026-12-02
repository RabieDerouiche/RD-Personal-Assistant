/* 0.133.0 (sa demande du 2/12/2026 : « on s'est déjà débarrassé de toutes les traces de Grok Bot ») : ce que JARVIS dit ou écrit lui-même
   (la discussion, Siri, le tour de JARVIS, les notifications du télétravail) ne nomme plus aucun bot de Grok Bot. Lecture du code seulement. */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const ICI = path.dirname(fileURLToPath(import.meta.url)), lire = (f) => fs.readFileSync(path.join(ICI, '..', f), 'utf8');
const BOTS = /\b(Iris|Chronos|Kairos|Ulysse|Ath[ée]na|Argus|Plutus|Hydra|Medusa)\b/;
let ko = 0, n = 0; const ok = (nom, v, d = '') => { n++; if (v) console.log('OK    ' + nom); else { ko++; console.log('ÉCHEC ' + nom + (d ? ' :: ' + d : '')); } };
const srv = lire('server.mjs');
for (const nom of ['SYSTEM', 'RAC_SYSTEM', 'TOUR_SYSTEM']) {
  const m = new RegExp('const ' + nom + ' = `([\\s\\S]*?)`;').exec(srv);
  const t = m ? m[1].replace(/\$\{[^}]*\}/g, '') : '';
  ok('consigne ' + nom + ' : trouvée et sans nom de bot de Grok', !!m && !BOTS.test(t), m ? (BOTS.exec(t) || [''])[0] : 'introuvable');
}
const j = lire('jours.mjs'), pushs = [...j.matchAll(/push\(\{title:[^\n]*/g)].map((x) => x[0]).filter((x) => /teletravail|télétravail/.test(x));
ok('notifications du télétravail : trouvées et sans nom de bot', pushs.length >= 2 && pushs.every((x) => !BOTS.test(x)), pushs.filter((x) => BOTS.test(x)).join(' | ').slice(0, 200));
console.log(ko ? ko + ' en échec sur ' + n : 'Tout passe (' + n + ' vérifications).');
process.exit(ko ? 1 : 0);
