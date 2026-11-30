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
  /* 0.116.0 : deux défauts trouvés le 29/11/2026 en écrivant le lot de 43 notes. (1) Des écritures lancées ensemble se disputaient git : les
     notes étaient écrites, mais une seule ligne d'historique notée, les autres « pourquoi » perdus. Une file dans le module. */
  { const V3 = path.join(DIR, 'ensemble'), C3 = createCerveau({dir: V3, now: () => T}), noms = ['A', 'B', 'C', 'D', 'E', 'F'];
    const rs = await Promise.all(noms.map((n) => C3.ecrire({chemin: 'Lot/' + n + '.md', contenu: '# ' + n + '\n', pourquoi: 'Note ' + n + ' du lot'})));
    const r2 = await Promise.all([C3.deplacer({de: 'Lot/A.md', vers: 'Corbeille/A.md', pourquoi: 'Ranger A'}), C3.ecrire({chemin: 'Lot/B.md', contenu: '# B\n\nSuite.\n', pourquoi: 'Suite de B'}), C3.instantane()]);
    const brut = execFileSync('git', ['-C', V3, 'log', '--format=@%s', '--name-only'], {encoding: 'utf8'}), parNote = {};
    for (const bloc of brut.split('@').filter(Boolean)) { const l = bloc.split('\n').filter(Boolean); parNote[l[0]] = l.slice(1).sort().join(); }
    const propre = execFileSync('git', ['-C', V3, 'status', '--porcelain'], {encoding: 'utf8'}).trim();
    ok('écritures en même temps (0.116.0) : six notes lancées ensemble, puis un rangement et une modification ensemble : chacune a sa ligne d’historique, avec son « pourquoi » et sa seule note ; rien ne reste hors de l’historique',
      rs.every((r) => r.ok && r.historique === true) && r2[0].historique === true && r2[1].historique === true && Object.keys(parNote).length === 8 && noms.every((n) => parNote['Note ' + n + ' du lot'] === 'Lot/' + n + '.md') && parNote['Suite de B'] === 'Lot/B.md' && /Corbeille\/A\.md/.test(parNote['Ranger A'] || '') && propre === '' && !!r2[2] && r2[2].notes.length === 6,
      JSON.stringify([rs.map((r) => r.historique), r2.slice(0, 2).map((r) => r.historique), parNote, propre])); }
  /* (2) Une notification par écriture : il en a reçu 43 d'un coup. Groupées par rafale (cerveau-annonce.mjs) : la première part tout de suite
     (aucune écriture ne passe sans qu'il le voie), les suivantes en un seul récapitulatif quand la rafale se calme, ou au plafond d'attente. */
  { const {createAnnonce} = await import('../cerveau-annonce.mjs');
    let TA = Date.parse('2026-11-30T12:00:00Z'); const env = [], SA = {}, min = []; let gardes = 0;
    const fab = () => createAnnonce({S: SA, save: () => { gardes++; }, now: () => TA, calme: 30000, plafond: 180000, envoyer: async (m) => { env.push({...m, a: TA}); },
      poser: (f, ms) => { const m = {f, a: TA + ms, on: true}; min.push(m); return m; }, lever: (m) => { if (m) m.on = false; }});
    const avance = async (ms) => { const fin = TA + ms; for (;;) { const m = min.filter((x) => x.on && x.a <= fin).sort((a, b) => a.a - b.a)[0]; if (!m) break; TA = Math.max(TA, m.a); m.on = false; await m.f(); } TA = fin; };
    let AN = fab();
    await AN.dire({sorte: 'créée', quoi: '« Toi/Goûts.md »', nom: 'Goûts', pourquoi: 'Ses goûts de design'}); await avance(600000);
    ok('notifications (0.116.0) : une écriture seule prévient tout de suite, comme avant (« Cerveau : note créée », la note et son « pourquoi ») ; rien d’autre ensuite',
      env.length === 1 && env[0].title === 'Cerveau : note créée' && env[0].body === '« Toi/Goûts.md » — Ses goûts de design' && min.every((m) => !m.on), JSON.stringify(env));
    env.length = 0; const t0 = TA;
    for (let i = 0; i < 43; i++) { await AN.dire({sorte: i < 37 ? 'créée' : i < 42 ? 'modifiée' : 'déplacée', quoi: '« Lot/Note ' + i + '.md »', nom: 'Note ' + i, pourquoi: 'Lot 1'}); await avance(7000); }
    await avance(600000);
    const der = env[env.length - 1] || {};
    ok('notifications (0.116.0) : 43 écritures en cinq minutes ne font plus 43 notifications : la première tout de suite, un point au plafond d’attente (3 min), puis un seul récapitulatif 30 s après la dernière (« 43 changements » : 37 créées, 5 modifiées, 1 déplacée, quelques noms, « et N autres »)',
      env.length === 3 && env[0].a === t0 && env[0].title === 'Cerveau : note créée' && env[1].a === t0 + 180000 && /^Cerveau : 26 changements$/.test(env[1].title) && der.title === 'Cerveau : 43 changements' && der.a === t0 + 42 * 7000 + 30000 && /^37 notes créées, 5 modifiées, 1 déplacée : Note 0, Note 1, /.test(der.body) && / et \d+ autres$/.test(der.body) && der.body.length <= 230,
      JSON.stringify(env));
    env.length = 0; await AN.dire({sorte: 'modifiée', quoi: '« A.md »', nom: 'A', pourquoi: 'Une retouche'}); await avance(5000); await AN.dire({sorte: 'modifiée', quoi: '« B.md »', nom: 'B', pourquoi: 'Une autre'});
    const avantArret = env.length, enAttente = SA.cerveauRafale && SA.cerveauRafale.faits.length; min.forEach((m) => { m.on = false; });   /* le serveur redémarre avant le récapitulatif */
    AN = fab(); AN.reprendre(); await avance(60000);
    ok('notifications (0.116.0) : ce qui attendait son récapitulatif survit à un redémarrage du serveur (gardé dans l’état, dit à la reprise) ; après le calme, une écriture seule repart comme une première',
      avantArret === 1 && enAttente === 2 && gardes > 0 && env.length === 2 && env[1].title === 'Cerveau : 2 changements' && /^2 notes modifiées : A, B$/.test(env[1].body) && (await AN.dire({sorte: 'déplacée', quoi: '« A.md » → « Corbeille/A.md »', nom: 'A', pourquoi: 'Rangée'}), env.length === 3 && env[2].title === 'Cerveau : note déplacée' && env[2].body === '« A.md » → « Corbeille/A.md » — Rangée'),
      JSON.stringify(env)); }
  const src = fs.readFileSync(new URL('../cerveau.mjs', import.meta.url), 'utf8');
  ok('le module n’efface jamais (ni unlink, ni rm) et ne lance que git, dans le dossier du coffre', !/unlinkSync|rmSync|\brm\b -/.test(src) && (src.match(/execFile\(/g) || []).length === 1 && /execFile\('git'/.test(src));
  /* ---------- 0.121.0 (sa remarque du 30/11/2026 : « c'est pour être utilisé et exploité efficacement selon le besoin, pas juste pour alimenter
     une base que personne n'utilise ») : les notes qui recoupent une question, pour le Claude de JARVIS (lecture seule) ---------- */
  { const V3 = path.join(DIR, 'coffre3'), C3 = createCerveau({dir: V3, now: () => T, sain: () => true, parJour: 60});
    const pose = (chemin, contenu) => C3.ecrire({chemin, contenu, pourquoi: 'Note du banc : ' + chemin});
    await pose('Accueil.md', '# Accueil\n\nLe plan du coffre : goûts, décisions, voyages, système.\n');
    await pose('Toi/Goûts/Vivant et futuriste.md', '# Vivant et futuriste\n\nTu veux une interface vivante, futuriste, jamais terne. Liée à : [[Toi/Goûts]]\n');
    await pose('Toi/Goûts/Jamais de recoloriage.md', '# Jamais de recoloriage\n\nChanger seulement les couleurs d’un écran, c’est ce que tu détestes le plus.\n');
    await pose('Foyer/Voyager à trois.md', '# Voyager à trois\n\nVols directs, pas d’escale de nuit, un logement avec deux chambres.\n');
    await pose('Décisions/Pas de refonte complète.md', '# Pas de refonte complète\n\nTu gardes l’interface actuelle : on améliore écran par écran.\n');
    await pose('Corbeille/Vieille note.md', '# Vieille note sur les voyages\n\nUn ancien goût de voyage, retiré.\n');
    await pose('Système/Longue.md', '# Note très longue sur les routines\n\n' + 'Les routines tournent chaque matin. '.repeat(120));
    const P = typeof C3.pertinentes === 'function' ? C3.pertinentes : async () => [];
    const a = await P('Propose-moi un voyage pour cet été'), b = await P('Refais l’écran d’accueil avec de nouvelles couleurs'), c = await P('Quelle heure est-il ?'), d = await P('que font les routines le matin ?'), e = await P('goûts voyage refonte interface couleurs routines décisions');
    ok('0.121 notes utiles : une question sur un voyage trouve « Voyager à trois » (le mot du titre, au pluriel ou non) ; jamais une note de la Corbeille, ni le plan', a.length >= 1 && a[0].chemin === 'Foyer/Voyager à trois.md' && a[0].titre === 'Voyager à trois' && /Vols directs/.test(a[0].texte) && !a.some((x) => /^Corbeille\//.test(x.chemin) || x.chemin === 'Accueil.md'), JSON.stringify(a.map((x) => x.chemin)));
    ok('0.121 notes utiles : une question sur un écran et ses couleurs trouve ses goûts (recoloriage) ; une question sans rapport ne trouve rien', b.some((x) => x.chemin === 'Toi/Goûts/Jamais de recoloriage.md') && c.length === 0, JSON.stringify([b.map((x) => x.chemin), c.length]));
    ok('0.121 notes utiles : trois notes au plus, la plus proche d’abord ; le texte d’une longue note est coupé (900 signes)', e.length === 3 && d.length >= 1 && d[0].chemin === 'Système/Longue.md' && d[0].texte.length <= 901, JSON.stringify([e.map((x) => x.chemin), d.map((x) => [x.chemin, x.texte.length])]));
    /* trouvé en essayant sur les titres de son vrai coffre (30/11/2026) : un sigle de trois lettres était ignoré, un mot banal ramenait une note sans rapport */
    await pose('Toi/Travail/Toujours en QCM.md', '# Toujours en QCM\n\nToute question se pose avec l’outil de choix.\n');
    await pose('Foyer/Tunisie pour l’Aïd 2027.md', '# Tunisie pour l’Aïd 2027\n\nLe projet de l’été prochain.\n');
    await pose('Système/Rien ne part sans ton oui.md', '# Rien ne part sans ton oui\n\nAucun envoi sans accord.\n');
    const f = await P('Rappelle-moi ma règle sur les QCM'), g = await P('On part où pour l’Aïd en 2027 ?');
    ok('0.121 notes utiles : un sigle de trois lettres compte (« QCM » trouve « Toujours en QCM »)', f.some((x) => x.chemin === 'Toi/Travail/Toujours en QCM.md'), JSON.stringify(f.map((x) => x.chemin)));
    ok('0.121 notes utiles : une note qui ne recoupe qu’un mot banal (« part ») est écartée quand une autre répond nettement mieux', g.length === 1 && g[0].chemin === 'Foyer/Tunisie pour l’Aïd 2027.md', JSON.stringify(g.map((x) => x.chemin)));
    const avant = fs.readdirSync(V3, {recursive: true}).length; await P('voyage'); ok('0.121 notes utiles : chercher ne lit que, rien n’est écrit dans le coffre', fs.readdirSync(V3, {recursive: true}).length === avant); }
} catch (e) { ok('exception', false, (e && e.stack) || String(e)); }
fs.rmSync(DIR, {recursive: true, force: true});
console.log(results.join('\n'));
console.log((fails ? 'ÉCHECS : ' + fails : 'Tout est bon') + ' (' + results.length + ' vérifications)');
process.exit(fails ? 1 : 0);
