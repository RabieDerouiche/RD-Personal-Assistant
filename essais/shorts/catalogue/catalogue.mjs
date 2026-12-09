#!/usr/bin/env node
/* Le catalogue des vidéos (Shorts et vidéos longues), 9/12/2026.
   Source de vérité : une fiche JSON par vidéo ou par idée (fiches/<id>.json) et les leçons (lecons.json).
   Tout le reste en est tiré : le carnet (../carnet.md) est généré, jamais écrit à la main.

   node catalogue.mjs valider            contrôle les fiches, les leçons et que le carnet est à jour (code 1 sinon)
   node catalogue.mjs carnet             régénère ../carnet.md
   node catalogue.mjs cherche <mots>     les fiches les plus proches (doublon ? déjà écarté ?)
   node catalogue.mjs liste [filtres]    une ligne par fiche ; filtres : statut=base outil=Nod public=S format=video serie=4
   node catalogue.mjs nouvelle <id> <sujet…>   crée une fiche « idee » après avoir montré les plus proches
   node catalogue.mjs statut <id> <statut> <raison…>   change le statut et l'inscrit dans l'historique

   Sans dépendance ; Node 18 ou plus. */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const FICHES = path.join(ICI, 'fiches');
const LECONS = path.join(ICI, 'lecons.json');
const CARNET = path.join(ICI, '..', 'carnet.md');
const SHORTS = path.join(ICI, '..');

export const STATUTS = {
  idee: 'idée, pas encore écrite',
  brouillon: 'script ou film commencé, pas fini',
  base: 'gardé : à retoucher puis à sortir',
  'a-remonter': 'bon sujet, trop simple : à réécrire d\'un niveau au-dessus',
  pret: 'retouché, rendu et revu : attend un lot',
  publie: 'sorti (voir publications)',
  ecarte: 'ne se repropose pas, sauf fait nouveau dit',
  essai: 'fait pour tester le format, pas pour sortir',
};
const FORMATS = ['short', 'video'];
const PUBLICS = ['D', 'C', 'S'];
const ORIGINES = ['vecu', 'web', 'a-verifier'];
const RAISON_EXIGEE = ['ecarte', 'a-remonter', 'brouillon', 'essai'];
const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const CHAMPS = ['id', 'format', 'titre', 'sujet', 'probleme', 'geste', 'outils', 'public', 'origine', 'serie', 'statut', 'raison',
  'fichiers', 'ebauche', 'voir_aussi', 'historique', 'lot', 'publications', 'mesures'];

const lireJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const ecrireJson = (f, o) => fs.writeFileSync(f, JSON.stringify(o, null, 2) + '\n');
export const fiches = () => fs.readdirSync(FICHES).filter((n) => n.endsWith('.json')).sort().map((n) => ({fichier: n, ...lireJson(path.join(FICHES, n))}));
export const lecons = () => lireJson(LECONS);
const aujourdhui = () => new Date(Date.now() + 3600e3).toISOString().slice(0, 10);

/* ---------- contrôle ---------- */
export function controler(fs_ = fiches(), ls = lecons()) {
  const err = [];
  const e = (id, m) => err.push(`${id} : ${m}`);
  const ids = new Set();
  for (const f of fs_) {
    const id = f.id;
    if (!ID.test(id || '')) e(f.fichier, 'id absent ou hors format (minuscules, chiffres, tirets)');
    if (f.fichier !== id + '.json') e(f.fichier, `le fichier doit s'appeler ${id}.json`);
    if (ids.has(id)) e(id, 'id en double'); ids.add(id);
    for (const k of Object.keys(f)) if (k !== 'fichier' && !CHAMPS.includes(k)) e(id, `champ inconnu « ${k} »`);
    for (const k of ['format', 'titre', 'sujet', 'statut', 'origine']) if (!f[k]) e(id, `champ « ${k} » vide`);
    if (f.format && !FORMATS.includes(f.format)) e(id, `format « ${f.format} » (attendu : ${FORMATS.join(', ')})`);
    if (f.statut && !STATUTS[f.statut]) e(id, `statut « ${f.statut} » (attendu : ${Object.keys(STATUTS).join(', ')})`);
    if (f.origine && !ORIGINES.includes(f.origine)) e(id, `origine « ${f.origine} »`);
    if (!Array.isArray(f.outils)) e(id, 'outils : une liste');
    if (!Array.isArray(f.public) || !f.public.length || f.public.some((p) => !PUBLICS.includes(p))) e(id, 'public : liste de D, C, S');
    if (RAISON_EXIGEE.includes(f.statut) && !f.raison) e(id, `le statut « ${f.statut} » demande une raison`);
    if (f.statut !== 'idee' && !f.probleme) e(id, 'probleme vide (seule une idée peut s\'en passer)');
    if (f.statut === 'publie' && !(f.publications || []).length) e(id, 'publié sans publication');
    if (['pret', 'publie'].includes(f.statut) && !f.fichiers?.script) e(id, `« ${f.statut} » sans script`);
    for (const [k, rel] of Object.entries(f.fichiers || {})) if (!fs.existsSync(path.join(SHORTS, rel))) e(id, `fichiers.${k} introuvable : ${rel}`);
    const h = f.historique || [];
    if (!h.length) e(id, 'historique vide');
    for (const x of h) { if (!DATE.test(x.date || '')) e(id, 'historique : date AAAA-MM-JJ'); if (!STATUTS[x.statut]) e(id, `historique : statut « ${x.statut} »`); }
    if (h.length && h[h.length - 1].statut !== f.statut) e(id, 'le dernier statut de l\'historique doit être le statut courant');
    for (const p of f.publications || []) if (!p.plateforme || !DATE.test(p.date || '')) e(id, 'publication : plateforme et date');
  }
  for (const f of fs_) for (const v of f.voir_aussi || []) if (!ids.has(v)) e(f.id, `voir_aussi : « ${v} » inconnu`);
  const lids = new Set();
  for (const l of ls) {
    if (!ID.test(l.id || '')) err.push(`leçon ${l.id} : id hors format`);
    if (lids.has(l.id)) err.push(`leçon ${l.id} : id en double`); lids.add(l.id);
    if (!l.texte || !l.pourquoi || !DATE.test(l.date || '')) err.push(`leçon ${l.id} : texte, pourquoi et date requis`);
    for (const v of l.vue_sur || []) if (!ids.has(v) && !/^serie-\d+$/.test(v)) err.push(`leçon ${l.id} : vue_sur « ${v} » inconnu`);
  }
  return err;
}

/* ---------- proximité (doublons) ---------- */
const VIDES = new Set('le la les un une des de du d l a au aux et ou en dans sur pour par pas ne que qui quoi ce ces son sa ses ton ta tes mon ma mes il elle on tu te se s est sont avec sans plus moins tout tous toute qu n y lui leur leurs comme mais donc'.split(' '));
const mots = (t) => new Set(String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^a-z0-9.]+/)
  .map((m) => m.replace(/s$/, '')).filter((m) => m.length > 1 && !VIDES.has(m)));
const texteDe = (f) => [f.titre, f.sujet, f.probleme, f.geste, (f.outils || []).join(' ')].join(' ');
export function proches(texte, fs_ = fiches(), n = 5) {
  const a = mots(texte);
  return fs_.map((f) => { const b = mots(texteDe(f)); let c = 0; for (const m of a) if (b.has(m)) c++;
    return {f, score: c / Math.max(1, Math.min(a.size, b.size))}; })
    .filter((x) => x.score > 0).sort((x, y) => y.score - x.score).slice(0, n);
}

/* ---------- le carnet ---------- */
const cel = (t) => String(t ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
export function carnet(fs_ = fiches(), ls = lecons()) {
  const compte = {}; for (const f of fs_) compte[f.statut] = (compte[f.statut] || 0) + 1;
  const ordre = Object.keys(STATUTS);
  const L = [];
  L.push('# Carnet des vidéos (généré)', '',
    '<!-- Généré par `node catalogue/catalogue.mjs carnet` depuis `catalogue/fiches/` et `catalogue/lecons.json` : ne pas modifier à la main. -->', '',
    'Une fiche par vidéo ou par idée dans `catalogue/fiches/` ; la méthode : `catalogue/LISEZ-MOI.md`.', '',
    '| Statut | Sens | Fiches |', '|---|---|---|',
    ...ordre.map((s) => `| ${s} | ${STATUTS[s]} | ${compte[s] || 0} |`), '');
  const par = (s) => fs_.filter((f) => f.statut === s);
  const ligne = (f) => `| \`${f.id}\` | ${cel(f.sujet)} · ${cel((f.outils || []).join(', ') || '—')} · ${f.public.join('/')}${f.serie ? ' · série ' + f.serie : ''} | ${cel(f.raison || '')} |`;
  for (const s of ['base', 'pret', 'publie', 'a-remonter', 'brouillon', 'essai', 'idee', 'ecarte']) {
    const l = par(s); if (!l.length) continue;
    L.push(`## ${s} : ${STATUTS[s]} (${l.length})`, '', '| Fiche | Sujet · outils · public | Raison |', '|---|---|---|', ...l.map(ligne), '');
  }
  L.push(`## Ce qui marche, ce qui ne marche pas (${ls.length})`, '', '| Leçon | Pourquoi | Vue sur |', '|---|---|---|',
    ...ls.map((l) => `| ${cel(l.texte)} | ${cel(l.pourquoi)} | ${cel((l.vue_sur || []).join(', '))} (${l.date}) |`), '');
  return L.join('\n');
}

/* ---------- commandes ---------- */
function principal([cmd, ...args]) {
  if (cmd === 'valider') {
    const err = controler();
    const aJour = fs.existsSync(CARNET) && fs.readFileSync(CARNET, 'utf8') === carnet();
    if (!aJour) err.push('carnet.md n\'est pas à jour : node catalogue/catalogue.mjs carnet');
    const n = fiches().length;
    if (err.length) { console.log(err.map((x) => '  ✗ ' + x).join('\n') + `\n${err.length} erreur(s) sur ${n} fiches`); process.exit(1); }
    console.log(`  ✓ ${n} fiches et ${lecons().length} leçons valides, carnet à jour`); return;
  }
  if (cmd === 'carnet') { fs.writeFileSync(CARNET, carnet()); console.log('carnet.md régénéré'); return; }
  if (cmd === 'cherche') {
    for (const {f, score} of proches(args.join(' '))) console.log(`${(score * 100).toFixed(0).padStart(3)} %  ${f.statut.padEnd(10)} ${f.id}  ${f.sujet}${f.raison ? '  [' + f.raison + ']' : ''}`);
    return;
  }
  if (cmd === 'liste') {
    const filtres = Object.fromEntries(args.map((a) => a.split('=')));
    const garde = (f) => Object.entries(filtres).every(([k, v]) => k === 'outil' ? (f.outils || []).some((o) => o.toLowerCase() === v.toLowerCase())
      : k === 'public' ? f.public.includes(v) : String(f[k]) === v);
    for (const f of fiches().filter(garde)) console.log(`${f.statut.padEnd(10)} ${f.id.padEnd(34)} ${f.sujet}`);
    return;
  }
  if (cmd === 'nouvelle') {
    const [id, ...sujet] = args;
    if (!ID.test(id || '') || !sujet.length) { console.log('usage : nouvelle <id> <sujet…>'); process.exit(2); }
    const fichier = path.join(FICHES, id + '.json');
    if (fs.existsSync(fichier)) { console.log(`${id} existe déjà`); process.exit(1); }
    const p = proches(sujet.join(' '));
    if (p.length) { console.log('Les plus proches (à lire avant de garder la fiche) :'); for (const {f, score} of p) console.log(`  ${(score * 100).toFixed(0)} %  ${f.statut}  ${f.id}  ${f.raison || ''}`); }
    ecrireJson(fichier, {id, format: 'short', titre: sujet.join(' '), sujet: sujet.join(' '), probleme: '', geste: '', outils: [], public: ['C'],
      origine: 'a-verifier', serie: null, statut: 'idee', raison: '', fichiers: {}, ebauche: [], voir_aussi: [],
      historique: [{date: aujourdhui(), statut: 'idee', note: 'créée'}], lot: null, publications: [], mesures: {}});
    fs.writeFileSync(CARNET, carnet());
    console.log(`fiches/${id}.json créée ; carnet régénéré`); return;
  }
  if (cmd === 'statut') {
    const [id, statut, ...raison] = args;
    const fichier = path.join(FICHES, (id || '') + '.json');
    if (!fs.existsSync(fichier) || !STATUTS[statut]) { console.log('usage : statut <id> <' + Object.keys(STATUTS).join('|') + '> <raison…>'); process.exit(2); }
    const f = lireJson(fichier);
    f.statut = statut; if (raison.length) f.raison = raison.join(' ');
    f.historique = [...(f.historique || []), {date: aujourdhui(), statut, note: raison.join(' ')}];
    ecrireJson(fichier, f); fs.writeFileSync(CARNET, carnet());
    console.log(`${id} : ${statut} ; carnet régénéré`); return;
  }
  console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('*/')[0]);
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) principal(process.argv.slice(2));
