/* Banc de consignes-ob.mjs (0.171.0) : node jarvis-os/server/tests/consignes-ob.test.mjs — aucun réseau. */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const results = []; let fails = 0;
const ok = (name, cond, info) => { results.push((cond ? 'OK   ' : 'ÉCHEC') + ' ' + name + (info && !cond ? ' :: ' + info : '')); if (!cond) fails++; };
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'consignes-')), F = path.join(DIR, 'etat.json');
try {
  const {createConsignesOB} = await import('../consignes-ob.mjs');
  const S = {}, pushs = []; let t = Date.parse('2026-12-07T10:00:00Z');
  const C = createConsignesOB({S, save: () => {}, now: () => t, push: async (m) => { pushs.push(m); return []; }, fichier: F});
  await C.tick();
  ok('sans état (minuterie pas encore installée) : « absent », aucune notification', C.etat().absent === true && pushs.length === 0);
  const ag = (etats) => Object.entries(etats).map(([nom, etat]) => ({id: nom.toLowerCase(), nom, etat, quand: 1765101600}));
  fs.writeFileSync(F, JSON.stringify({v: 1, maj: 1765101600, agents: ag({Assistant: 'a-jour', Voyage: 'ecrit', Sorties: 'ecrit'}), ecrits: [{quand: 1765101600, noms: ['Voyage', 'Sorties']}]}));
  await C.tick(); await C.tick();
  ok('une réécriture : UNE notification (« Réécrites : Voyage, Sorties. Rien à coller. »), pas deux ; Équipe lit les agents et leur état',
    pushs.length === 1 && pushs[0].body === 'Réécrites : Voyage, Sorties. Rien à coller.' && C.etat().agents.length === 3 && C.etat().agents[1].etat === 'ecrit', JSON.stringify([pushs, C.etat()]));
  fs.writeFileSync(F, JSON.stringify({v: 1, maj: 1765105200, agents: ag({Assistant: 'a-jour', Achats: 'refuse', Atelier: 'introuvable'}), ecrits: [{quand: 1765101600, noms: ['Voyage', 'Sorties']}]}));
  await C.tick(); await C.tick(); t += 864e5; await C.tick();
  ok('un agent refusé ou introuvable : une alerte par jour au plus, qui le nomme', pushs.length === 3 && /Achats \(refusé\), Atelier \(espace de travail introuvable\)/.test(pushs[1].body), JSON.stringify(pushs.slice(1)));
  fs.writeFileSync(F, '{abîmé');
  ok('état illisible : « absent », rien ne plante', C.etat().absent === true);
  fs.writeFileSync(F, JSON.stringify({agents: [{id: 'x', nom: '<script>Voyage' + 'x'.repeat(80), etat: 'pirate'}], ecrits: []}));
  ok('les noms sont coupés et nettoyés ; un état inconnu se lit « refuse »', C.etat().agents[0].nom.length <= 30 && !/</.test(C.etat().agents[0].nom) && C.etat().agents[0].etat === 'refuse');
} catch (e) { ok('exception', false, (e && e.stack) || String(e)); }
fs.rmSync(DIR, {recursive: true, force: true});
console.log(results.join('\n'));
console.log((fails ? 'ÉCHECS : ' + fails : 'Tout est bon') + ' (' + results.length + ' vérifications)');
process.exit(fails ? 1 : 0);
