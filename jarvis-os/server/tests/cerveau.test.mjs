/* Le second cerveau (0.113.0) : un coffre de notes Markdown sur le serveur, tenu par Claude (sa demande du 28/11/2026 ; son choix du 29/11 :
   « Mon serveur » ; pas de GitHub ; la validation se fait dans la conversation, avant l'écriture). Ici : le module seul, dans un dossier
   temporaire, avec un vrai git local pour l'historique. Lancer : node jarvis-os/server/tests/cerveau.test.mjs */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createCerveau} from '../cerveau.mjs';

const results = []; let fails = 0;
const ok = (n, c, i) => { if (!c) fails++; results.push((c ? 'OK    ' : 'ÉCHEC ') + n + (!c && i !== undefined ? ' :: ' + String(i).slice(0, 500) : '')); };
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'jarvis-cerveau-')), V = path.join(DIR, 'cerveau');
let T = Date.parse('2026-11-29T09:00:00Z');
const C = createCerveau({dir: V, now: () => T, sain: (t) => !/solde|mensualité|mot de passe/i.test(t)});
const refus = async (f) => { try { await f(); return ''; } catch (e) { return String(e.message || e); } };
try {
  const vide = await C.index();
  ok('coffre vide : l’index le dit, rien n’est créé tant que rien n’est écrit', vide.notes.length === 0 && !fs.existsSync(V), JSON.stringify(vide));
  const e1 = await C.ecrire({chemin: 'Accueil.md', contenu: '# Accueil\n\nLe plan du coffre.\n\n- [[Toi/Goûts]]\n', pourquoi: 'Création du plan du coffre'});
  T += 60000; const e2 = await C.ecrire({chemin: 'Toi/Goûts.md', contenu: '# Goûts\n\nPas de recoloriage. Du vivant, du futuriste.\n', pourquoi: 'Ses goûts de design'});
  T += 60000; const e3 = await C.ecrire({chemin: 'Toi/Goûts.md', contenu: '# Goûts\n\nPas de recoloriage. Du vivant, du futuriste.\nPlusieurs propositions, chacune avec son image.\n', pourquoi: 'Ajout : plusieurs propositions'});
  const ix = await C.index(), lu = await C.lire('Toi/Goûts.md');
  ok('écrire : une note créée puis modifiée (créée, puis +1 ligne) ; l’index donne le chemin, le titre lu dans la note, la date ; lire rend le texte entier',
    e1.cree === true && e2.cree === true && e3.cree === false && e3.lignes.plus === 1 && e3.lignes.moins === 0 && ix.notes.map((x) => x.chemin).join() === 'Accueil.md,Toi/Goûts.md' && ix.notes[1].titre === 'Goûts' && /chacune avec son image/.test(lu.texte) && lu.maj === T, JSON.stringify([e1, e3, ix]));
  ok('index : chaque note dit vers quelles notes elle mène (ses liens [[…]], le chemin complété de « .md », sans doublon, l’alias retiré)', JSON.stringify(ix.notes[0].liens) === '["Toi/Goûts.md"]' && JSON.stringify(ix.notes[1].liens) === '[]' && JSON.stringify(C.liensDe('Voir [[Toi/Goûts]], [[Toi/Goûts|mes goûts]], [[Décisions/Une décision.md]] et [[ ]].')) === '["Toi/Goûts.md","Décisions/Une décision.md"]', JSON.stringify(ix.notes.map((x) => x.liens)));
  const h = await C.historique('Toi/Goûts.md'), log = execFileSync('git', ['-C', V, 'log', '--format=%s'], {encoding: 'utf8'}).trim().split('\n');
  ok('historique : chaque écriture est un commit local, avec son « pourquoi » ; la note en a deux, du plus récent au plus ancien', e3.historique === true && h.length === 2 && h[0].pourquoi === 'Ajout : plusieurs propositions' && h[1].pourquoi === 'Ses goûts de design' && log.length === 3 && log[0] === 'Ajout : plusieurs propositions', JSON.stringify([h, log]));
  const st = fs.statSync(path.join(V, 'Toi', 'Goûts.md')), sd = fs.statSync(V);
  ok('droits : le dossier du coffre et ses notes ne sont lisibles que par le service (700, 600)', (st.mode & 0o777) === 0o600 && (sd.mode & 0o777) === 0o700, [(st.mode & 0o777).toString(8), (sd.mode & 0o777).toString(8)].join());
  const ch = await C.chercher('futuriste'), ch2 = await C.chercher('GOUTS'), ch3 = await C.chercher('introuvable'), ch4 = await C.chercher('a');
  ok('chercher : sans tenir compte de la casse ni des accents, dans le texte et dans les noms ; l’extrait de la ligne ; rien : rien ; un mot trop court est refusé', ch.resultats.length === 1 && ch.resultats[0].chemin === 'Toi/Goûts.md' && /futuriste/.test(ch.resultats[0].extrait) && ch2.resultats.some((x) => x.chemin === 'Toi/Goûts.md') && ch3.resultats.length === 0 && ch4.erreur, JSON.stringify([ch, ch2, ch4]));
  const mauvais = ['../dehors.md', '/etc/passwd', 'Toi/../../x.md', '.cache.md', 'Toi/.git/config', '.git/config', 'a/b/c/d/e.md', 'note.txt', 'Note', 'Toi//x.md', 'x\\y.md', 'a\u0000b.md', ' ' + 'x'.repeat(200) + '.md', 'CON/../x.md'];
  const r1 = []; for (const m of mauvais) r1.push(!!(await refus(() => C.ecrire({chemin: m, contenu: '# x\n', pourquoi: 'essai'}))) && !!(await refus(() => C.lire(m))));
  ok('chemins : rien hors du coffre, rien de caché, pas de « .. », pas de .git, .md seulement, trois dossiers de profondeur au plus (14 formes refusées, à l’écriture comme à la lecture) ; rien n’a été écrit ailleurs', r1.every(Boolean) && !fs.existsSync(path.join(DIR, 'dehors.md')) && fs.readdirSync(DIR).join() === 'cerveau', JSON.stringify(mauvais.filter((m, i) => !r1[i])));
  fs.symlinkSync(os.tmpdir(), path.join(V, 'Lien')); fs.symlinkSync(path.join(DIR, 'cible.md'), path.join(V, 'Piege.md'));
  const s1 = await refus(() => C.ecrire({chemin: 'Lien/evade.md', contenu: '# x\n', pourquoi: 'essai'})), s2 = await refus(() => C.ecrire({chemin: 'Piege.md', contenu: '# x\n', pourquoi: 'essai'})), s3 = await refus(() => C.lire('Piege.md'));
  ok('liens : un dossier ou une note remplacés par un lien ne sont ni lus ni écrits, et ne paraissent pas dans l’index', !!s1 && !!s2 && !!s3 && !fs.existsSync(path.join(os.tmpdir(), 'evade.md')) && !fs.existsSync(path.join(DIR, 'cible.md')) && !(await C.index()).notes.some((x) => /Lien|Piege/.test(x.chemin)), [s1, s2, s3].join(' | '));
  fs.rmSync(path.join(V, 'Lien')); fs.rmSync(path.join(V, 'Piege.md'));
  const b1 = await refus(() => C.ecrire({chemin: 'Toi/Banque.md', contenu: '# Banque\n\nSolde du compte : 12 euros.\n', pourquoi: 'essai'})), b2 = await refus(() => C.ecrire({chemin: 'Toi/Vide.md', contenu: '  ', pourquoi: 'essai'})), b3 = await refus(() => C.ecrire({chemin: 'Toi/Gros.md', contenu: '# x\n' + 'x'.repeat(30000), pourquoi: 'essai'})), b4 = await refus(() => C.ecrire({chemin: 'Toi/Sans.md', contenu: '# x\n', pourquoi: ''}));
  ok('contenu : rien de bancaire ni de mot de passe (refusé, rien d’écrit), pas de note vide, 20 000 caractères au plus, un « pourquoi » obligatoire', /bancaire/.test(b1) && !!b2 && !!b3 && /pourquoi/.test(b4) && !fs.existsSync(path.join(V, 'Toi', 'Banque.md')) && (await C.index()).notes.length === 2, [b1, b2, b3, b4].join(' | '));
  T += 60000; const d1 = await C.deplacer({de: 'Toi/Goûts.md', vers: 'Toi/Design.md', pourquoi: 'Nom plus juste'}), d2 = await refus(() => C.deplacer({de: 'Toi/Design.md', vers: 'Accueil.md', pourquoi: 'essai'})), d3 = await refus(() => C.deplacer({de: 'Absente.md', vers: 'X.md', pourquoi: 'essai'}));
  T += 60000; const d4 = await C.deplacer({de: 'Toi/Design.md', vers: 'Corbeille/Design.md', pourquoi: 'Retirée à sa demande'}), ix2 = await C.index();
  ok('déplacer : renommer une note garde son historique ; jamais par-dessus une note existante ; « retirer » = la ranger dans Corbeille (rien n’est jamais effacé)', d1.ok && !!d2 && !!d3 && d4.ok && ix2.notes.map((x) => x.chemin).join() === 'Accueil.md,Corbeille/Design.md' && /chacune avec son image/.test((await C.lire('Corbeille/Design.md')).texte) && (await C.historique()).length === 5, JSON.stringify([d1, d2, d3, ix2.notes.map((x) => x.chemin)]));
  const C2 = createCerveau({dir: V, now: () => T, sain: () => true, parJour: 2}); await C2.ecrire({chemin: 'A.md', contenu: '# A\n', pourquoi: 'Première note'}); await C2.ecrire({chemin: 'B.md', contenu: '# B\n', pourquoi: 'Deuxième note'});
  const p3 = await refus(() => C2.ecrire({chemin: 'C.md', contenu: '# C\n', pourquoi: 'Troisième note'}));
  ok('plafond : pas plus d’écritures par jour que prévu (ici 2) : la suivante est refusée et le dit', /aujourd’hui/.test(p3) && !fs.existsSync(path.join(V, 'C.md')), p3);
  const src = fs.readFileSync(new URL('../cerveau.mjs', import.meta.url), 'utf8');
  ok('le module n’efface jamais (ni unlink, ni rm) et ne lance que git, dans le dossier du coffre', !/unlinkSync|rmSync|\brm\b -/.test(src) && (src.match(/execFile\(/g) || []).length === 1 && /execFile\('git'/.test(src));
} catch (e) { ok('exception', false, (e && e.stack) || String(e)); }
fs.rmSync(DIR, {recursive: true, force: true});
console.log(results.join('\n'));
console.log((fails ? 'ÉCHECS : ' + fails : 'Tout est bon') + ' (' + results.length + ' vérifications)');
process.exit(fails ? 1 : 0);
