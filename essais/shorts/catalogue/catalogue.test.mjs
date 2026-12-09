#!/usr/bin/env node
/* Banc du catalogue des vidéos (9/12/2026) : les vraies fiches sont valides, le carnet est à jour, et le contrôle attrape
   bien les fautes (chaque faute ci-dessous doit le faire passer au rouge). Lancer : node essais/bancs.mjs shorts-catalogue. */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {controler, carnet, fiches, lecons, proches} from './catalogue.mjs';

let ok = 0, ko = 0;
const verif = (nom, vrai, detail = '') => { if (vrai) { ok++; console.log('  ✓ ' + nom); } else { ko++; console.log('  ✗ ' + nom + (detail ? ' : ' + detail : '')); } };
const ICI = path.dirname(fileURLToPath(import.meta.url));

const F = fiches(), L = lecons();
const err = controler(F, L);
verif('les fiches et les leçons sont valides', !err.length, err.slice(0, 5).join(' ; '));
verif('le carnet est à jour', fs.readFileSync(path.join(ICI, '..', 'carnet.md'), 'utf8') === carnet(F, L), 'node catalogue/catalogue.mjs carnet');

const modele = F.find((f) => f.id === 'cle');
const faute = (nom, change, attendu) => {
  const f = structuredClone(modele); change(f);
  const e = controler([f, ...F.filter((x) => x.id !== 'cle' && x.id !== f.id)], L);
  verif('refuse : ' + nom, e.some((x) => attendu.test(x)), e.join(' ; ') || 'aucune erreur');
};
faute('un écarté sans raison', (f) => { f.statut = 'ecarte'; f.raison = ''; f.historique.push({date: '2026-12-09', statut: 'ecarte'}); }, /demande une raison/);
faute('un statut inconnu', (f) => { f.statut = 'garde'; }, /statut « garde »/);
faute('un champ inconnu', (f) => { f.note = 'x'; }, /champ inconnu/);
faute('un fichier cité absent', (f) => { f.fichiers.script = 'hyper/scripts/absent.json'; }, /introuvable/);
faute('un historique qui ne finit pas sur le statut', (f) => { f.statut = 'pret'; }, /dernier statut/);
faute('un public hors D, C, S', (f) => { f.public = ['tous']; }, /public/);
faute('un nom de fichier différent de l\'id', (f) => { f.id = 'cle-bis'; }, /cle-bis\.json/);
faute('un voir_aussi inconnu', (f) => { f.voir_aussi = ['nulle-part']; }, /voir_aussi/);
faute('publié sans publication', (f) => { f.statut = 'publie'; f.historique.push({date: '2026-12-09', statut: 'publie'}); }, /sans publication/);
{ const e = controler([...F, {...F.find((f) => f.id === 'telegram')}], L); verif('refuse : un id en double', e.some((x) => /en double/.test(x))); }
{ const e = controler(F, [...L, {id: 'x', texte: 't', pourquoi: 'p', date: '2026-12-09', vue_sur: ['absent']}]); verif('refuse : une leçon vue sur un film inconnu', e.some((x) => /vue_sur/.test(x))); }

const p = proches('deux sessions en parallèle avec des worktrees', F);
verif('cherche : un sujet écarté remonte en tête', p[0] && p[0].f.id === 'paralleles' && p[0].f.statut === 'ecarte', p.map((x) => x.f.id).join(', '));

console.log(`\n${ok} vérifications bonnes, ${ko} en échec`);
process.exit(ko ? 1 : 0);
