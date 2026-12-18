// Contrôle en lecture seule du Trafic sur les vraies données PRIM (0.207.0).
// Sous l'utilisateur du service, avec le chemin du fichier de clé du service :
//   sudo -u jarvis env JARVIS_PRIM_CLE_FICHIER=<chemin> node /opt/rd/jarvis-os/trafic/essai-reel.mjs
// N'affiche que des comptes, des types et des noms de gares : jamais la clé, jamais le texte d'un message.
// Rien n'est écrit hors d'un dossier temporaire effacé à la fin ; aucune notification n'est envoyée.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createTrafic} from '../server/trafic.mjs';

const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'trafic-essai-'));
const tr = createTrafic({file: path.join(dossier, 'trafic.json'), push: async () => [], log: () => {}});
const lire = (p, q) => tr.traiter('GET', p, new URLSearchParams(q));
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const essais = [
  {ligne: 'C01742', nom: 'RER A', quai: 'SP:43198', descente: 'rueil'},
  {ligne: 'C02344', nom: 'T13', quai: 'Q:480904', descente: 'mareil'}
];
try {
  for (const e of essais) {
    const inc = await lire('/api/trafic/incidents', {ligne: e.ligne});
    console.log(e.nom, 'incidents', inc.status, JSON.stringify((inc.body.incidents || []).map(i =>
      ({majeure: i.majeure, debut: i.debut, gares: i.arrets}))));
    const arrets = await lire('/api/trafic/arrets', {ligne: e.ligne});
    const gare = (arrets.body.arrets || []).find(a => norm(a.nom).includes(e.descente));
    for (const descente of [null, gare?.quais[0]]) {
      const q = {ligne: e.ligne, quai: e.quai, ...(descente && {descente})};
      const r = await lire('/api/trafic/passages', q);
      const b = r.body, tous = [...(b.passages || []), ...(b.enCours || [])];
      const types = {};
      for (const p of tous) {
        const pos = p.position, t = !pos ? 'aucune' : pos.gps ? 'gps' : pos.confirme ? 'a-quai' : pos.de ? 'entre-arrets'
          : pos.historique ? 'dernier-passage' : pos.prochain ? 'prochain-arret' : 'autre';
        types[t] = (types[t] || 0) + 1;
      }
      console.log(e.nom, descente ? 'vers ' + gare.nom : 'tous', r.status, JSON.stringify({
        erreur: b.erreur || null, passages: (b.passages || []).length, enCours: (b.enCours || []).length,
        direct: tous.filter(p => p.direct).length, positions: types, ligneRefusee: !!b.ligneRefusee,
        partiel: !!b.partiel, incomplets: b.incomplets || 0, interrompus: b.interrompus || 0}));
    }
  }
} finally {
  fs.rmSync(dossier, {recursive: true, force: true});
}
