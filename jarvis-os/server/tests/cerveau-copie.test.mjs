/* Banc de la copie chiffrée du coffre, le second cerveau (0.114.0) : node jarvis-os/server/tests/cerveau-copie.test.mjs
   Notes inventées, faux Google, aucun réseau. */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import {spawn} from 'node:child_process'; import {fileURLToPath} from 'node:url';
import {startFakeGoogle} from './fake-google.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)), SRV = path.join(HERE, '..', 'server.mjs');
const FG = await startFakeGoogle();
process.env.JARVIS_GOOGLE_FAKE = FG.url;   /* avant d'importer google.mjs : ses adresses vers le faux Google */
const {createGoogle} = await import('../google.mjs');
const P = await import('../pilotage-local.mjs');
const {createCerveau} = await import('../cerveau.mjs');
const K = await import('../cerveau-copie.mjs').catch(() => ({}));   /* absent avant la 0.114.0 : chaque vérification échoue alors, une à une */
const results = []; let fails = 0;
const ok = (name, cond, info) => { results.push((cond ? 'OK   ' : 'ÉCHEC') + ' ' + name + (info && !cond ? ' :: ' + info : '')); if (!cond) fails++; };
const essai = async (name, f) => { try { await f(); } catch (e) { ok(name, false, (e && e.stack) || String(e)); } };
const refus = async (f) => { try { await f(); return ''; } catch (e) { return String(e.message || e); } };
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'cerveau-copie-')), V = path.join(DIR, 'cerveau'), CLE = path.join(DIR, 'pilotage-cle.json');
const KDF = {N: 1 << 14, r: 8, p: 1}, phrase = 'une phrase inventée pour le banc';   /* rapide au banc ; la vraie commande prend 2^17 */
const J0 = Date.parse('2026-11-29T02:05:00Z'); let T = J0;
const C = createCerveau({dir: V, now: () => T});
const SG = {google: {clientId: FG.client.id, clientSecret: FG.client.secret, refresh: 'RT1', account: 'proprietaire@example.org'}}, G = createGoogle({S: SG, save: () => {}});
const copies = (m = 'cerveau') => FG.sav.filter((f) => f.appProperties && f.appProperties.jarvis === m && !f.trashed);
const magasin = P.construireMagasin({onglets: {Canal: [['Date', 'De'], ['20/11/2026', 'Iris']]}, formules: {}});
const PL = {mode: () => 'local', instantane: () => magasin};

await essai('coffre vide', async () => {
  const S0 = {}, c0 = await K.createCopieCerveau({cerveau: C, drive: G.drive, cleFichier: CLE, parent: 'rda', S: S0, save: () => {}, now: () => T}).envoyer();
  ok('coffre vide : rien ne part dans Drive, ni dossier ni copie ; la santé ne signale rien', !c0.ok && c0.saute === true && FG.sav.length === 0 && (await K.createCopieCerveau({cerveau: C, drive: G.drive, cleFichier: CLE, parent: 'rda', S: S0, save: () => {}, now: () => T}).sante()) === null, JSON.stringify(c0));
});
await C.ecrire({chemin: 'Accueil.md', contenu: '# Accueil\n\nLe plan du coffre inventé.\n', pourquoi: 'Création du plan du coffre'});
T += 60000; await C.ecrire({chemin: 'Toi/Goûts.md', contenu: '# Goûts\n\nDu vivant, du futuriste.\n', pourquoi: 'Ses goûts de design'});
T += 60000; await C.ecrire({chemin: 'Toi/Goûts.md', contenu: '# Goûts\n\nDu vivant, du futuriste, de l’inattendu.\n', pourquoi: 'Goûts : l’inattendu en plus'});
T += 60000; await C.deplacer({de: 'Accueil.md', vers: 'Corbeille/Accueil.md', pourquoi: 'Essai : rangée'});
T += 60000; await C.ecrire({chemin: 'Accueil.md', contenu: '# Accueil\n\nLe plan refait.\n', pourquoi: 'Plan refait'});
const hist0 = await C.historique(), histG0 = await C.historique('Toi/Goûts.md');

let snap = null;
await essai('instantané', async () => {
  snap = await C.instantane();
  ok('instantané du coffre : toutes les notes (Corbeille comprise) avec leur texte, et tout l’historique git dans un paquet ; rien ne reste dans le coffre après',
    snap && snap.genre === 'jarvis-cerveau' && snap.v === 1 && snap.notes.map((n) => n.chemin).join() === 'Accueil.md,Corbeille/Accueil.md,Toi/Goûts.md' && /inattendu/.test(snap.notes[2].texte) && typeof snap.bundle === 'string' && snap.bundle.length > 100
    && !fs.readdirSync(path.join(V, '.git')).some((f) => /bundle/.test(f)) && (await C.index()).notes.length === 3 && (await C.historique()).length === hist0.length, JSON.stringify(snap && {n: snap.notes.map((x) => x.chemin), b: (snap.bundle || '').length}));
});

/* ---------- la copie dans Drive ---------- */
const S1 = {};
await essai('copie Drive', async () => {
  const mk = (o = {}) => K.createCopieCerveau({cerveau: C, drive: G.drive, cleFichier: CLE, parent: 'rda', S: S1, save: () => {}, now: () => T, ...o});
  let c = await mk().envoyer(), s = await mk().sante();
  ok('sans phrase posée : rien ne part, la santé dit quoi faire dans Termius', !c.ok && c.code === 'sans_cle' && FG.sav.length === 0 && s && !s.ok && s.nom === 'Copie chiffrée du coffre' && /pilotage cle/.test(s.detail), JSON.stringify([c, s]));
  P.ecrireFichierSur(CLE, JSON.stringify(P.creerCle(phrase, KDF)));
  FG.refusDriveFile = true; c = await mk().envoyer(); s = await mk().sante();
  ok('drive.file pas accordée (Google refuse) : « à relier », rien de créé', !c.ok && c.code === 'portee' && FG.sav.length === 0 && s && !s.ok && /à relier/.test(s.detail), JSON.stringify([c, s]));
  FG.refusDriveFile = false;
  /* Pilotage a déjà sa copie du jour dans le même dossier : les deux ne se voient pas */
  const cp = await P.createCopieDrive({pl: PL, drive: G.drive, cleFichier: CLE, parent: 'rda', S: {}, save: () => {}, now: () => T}).envoyer();
  c = await mk().envoyer(); s = await mk().sante();
  const dos = FG.sav.filter((f) => f.mimeType === 'application/vnd.google-apps.folder'), cop = copies().find((f) => f.name === 'cerveau-2026-11-29.jarvis'), txt = cop ? cop.octets.toString('utf8') : '';
  ok('copie du coffre : dans le dossier « Sauvegardes JARVIS » de Pilotage (un seul dossier), nommée cerveau-AAAA-MM-JJ.jarvis, marquée « cerveau » ; rien de lisible dedans (ni texte, ni nom de note) ; la santé dit « à jour »',
    cp.ok && c.ok && c.nom === 'cerveau-2026-11-29.jarvis' && c.notes === 3 && dos.length === 1 && cop && cop.parents[0] === dos[0].id && cop.appProperties.jarvis === 'cerveau' && !/futuriste|Goûts|Accueil|Corbeille/.test(txt) && s && s.ok && /à jour/.test(s.detail), JSON.stringify([cp, c, s, FG.sav.map((f) => f.name)]));
  const d1 = P.dechiffrer(cop.octets, {phrase, valider: K.validerCopieCerveau}), d2 = P.dechiffrer(cop.octets, {cle: P.lireCle(CLE).cle, valider: K.validerCopieCerveau});
  ok('copie du coffre : relue avec la phrase, et avec la clé du serveur (mêmes notes, même paquet d’historique)', JSON.stringify(d1.store.notes.map((n) => [n.chemin, n.texte])) === JSON.stringify(snap.notes.map((n) => [n.chemin, n.texte])) && d1.store.bundle.length > 100 && d2.store.notes.length === 3 && d1.at === T);
  const pil = FG.sav.find((f) => /^pilotage-/.test(f.name));
  const x1 = await refus(() => P.dechiffrer(cop.octets, {phrase: 'une autre phrase inventée', valider: K.validerCopieCerveau})), x2 = await refus(() => P.dechiffrer(cop.octets, {phrase})), x3 = await refus(() => P.dechiffrer(pil.octets, {phrase, valider: K.validerCopieCerveau}));
  ok('refusés : phrase fausse ; une copie du coffre donnée à la restauration de Pilotage ; une copie de Pilotage donnée à la restauration du coffre', /Phrase de passe fausse/.test(x1) && /pas un magasin/.test(x2) && /pas une copie du coffre/.test(x3), [x1, x2, x3].join(' | '));
  const n1 = FG.sav.length; c = await mk().envoyer();
  ok('une seule copie par jour (relancée, rien de neuf)', c.ok && FG.sav.length === n1 && copies().length === 1);
  T += 60000; await C.ecrire({chemin: 'Foyer/Proches.md', contenu: '# Proches\n\nUne personne inventée.\n', pourquoi: 'Note de plus, après la copie de la nuit'});
  c = await mk().envoyer({remplacer: true});
  const cop2 = copies().find((f) => f.name === 'cerveau-2026-11-29.jarvis');
  ok('« copie » à la main le même jour : la copie du jour est remplacée (l’ancienne à la corbeille), la note écrite depuis y est', c.ok && c.notes === 4 && copies().length === 1 && cop2 && cop2.id !== cop.id && FG.sav.find((f) => f.id === cop.id).trashed === true
    && P.dechiffrer(cop2.octets, {phrase, valider: K.validerCopieCerveau}).store.notes.some((n) => n.chemin === 'Foyer/Proches.md'), JSON.stringify([c, copies().map((f) => f.name)]));
  /* 30 gardées ; les copies de Pilotage du même dossier ne sont ni comptées ni jetées, et l'inverse */
  for (let d = 1; d <= 31; d++) for (const m of ['cerveau', 'pilotage']) FG.sav.push({id: m + d + 'x', name: m + '-2026-10-' + String(d).padStart(2, '0') + '.jarvis', parents: [dos[0].id], appProperties: {jarvis: m}, createdTime: '', octets: Buffer.from('x')});
  const jetesAvant = FG.sav.filter((f) => f.trashed).length;
  c = await mk({now: () => T + 864e5}).envoyer();
  const gc = copies().map((f) => f.name).sort(), gp = copies('pilotage').map((f) => f.name).sort();
  ok('30 copies du coffre gardées, les plus anciennes à la corbeille (jamais effacées d’un coup) ; les copies de Pilotage du même dossier ne sont pas touchées', c.ok && c.copies === 30 && gc.length === 30 && gc[29] === 'cerveau-2026-11-30.jarvis' && gc[0] === 'cerveau-2026-10-04.jarvis' && gp.length === 32
    && FG.sav.filter((f) => f.trashed).length === jetesAvant + 3 && !FG.calls.some((x) => x.method === 'DELETE'), JSON.stringify([c, gc.slice(0, 2), gp.length]));
  const cp2 = await P.createCopieDrive({pl: PL, drive: G.drive, cleFichier: CLE, parent: 'rda', S: {}, save: () => {}, now: () => T + 864e5}).envoyer();
  ok('et l’inverse : la copie de Pilotage garde ses 30 sans compter ni jeter celles du coffre', cp2.ok && cp2.copies === 30 && copies('pilotage').length === 30 && copies().length === 30, JSON.stringify(cp2));
  const vieux = {sauvegarde: {cerveau: {at: T - 51 * 3600000, nom: 'x', error: ''}}}, sv = await K.createCopieCerveau({cerveau: C, drive: G.drive, cleFichier: CLE, parent: 'rda', S: vieux, save: () => {}, now: () => T}).sante();
  ok('santé : pas de copie depuis plus de deux jours → signalé', sv && !sv.ok && /deux jours/.test(sv.detail), JSON.stringify(sv));
});

/* ---------- restaurer ---------- */
await essai('restaurer', async () => {
  const copie = await C.instantane(), V2 = path.join(DIR, 'cerveau2'), C2 = createCerveau({dir: V2, now: () => T + 5 * 864e5});
  const tmp0 = fs.readdirSync(os.tmpdir()).filter((f) => /^jarvis-coffre-/.test(f)).length, r = await K.restaurerCoffre(C2, copie), ix = await C2.index(), h2 = await C2.historique(), hg = await C2.historique('Toi/Goûts.md'), hRef = await C.historique();
  ok('restaurer dans un coffre vide : les mêmes notes (Corbeille comprise), le même texte, tout l’historique (quand et pourquoi, note par note)',
    r.ok && r.notes === 4 && r.historique === true && ix.notes.map((n) => n.chemin).join() === 'Accueil.md,Corbeille/Accueil.md,Foyer/Proches.md,Toi/Goûts.md' && /inattendu/.test((await C2.lire('Toi/Goûts.md')).texte)
    && JSON.stringify(h2) === JSON.stringify(hRef) && hg.length === histG0.length && hg[0].pourquoi === 'Goûts : l’inattendu en plus', JSON.stringify([r, ix.notes.map((n) => n.chemin), h2.length, hRef.length]));
  const droits = (f) => (fs.statSync(f).mode & 0o777).toString(8);
  ok('restaurer : dossiers en 700, notes en 600, aucun paquet laissé (ni dans le coffre, ni dans le dossier temporaire)', droits(V2) === '700' && droits(path.join(V2, 'Toi')) === '700' && droits(path.join(V2, 'Toi', 'Goûts.md')) === '600' && !fs.readdirSync(path.join(V2, '.git')).some((f) => /bundle/.test(f)) && fs.readdirSync(os.tmpdir()).filter((f) => /^jarvis-coffre-/.test(f)).length === tmp0);
  T += 60000; const e = await C2.ecrire({chemin: 'Toi/Goûts.md', contenu: '# Goûts\n\nAprès la restauration.\n', pourquoi: 'Écrit après la restauration'});
  ok('après la restauration le coffre sert comme avant (une écriture, notée à la suite de l’historique)', e.ok && e.historique && (await C2.historique()).length === hRef.length + 1);
  const x1 = await refus(() => K.restaurerCoffre(C2, copie));
  ok('restaurer par-dessus un coffre qui a des notes : refusé, rien n’est changé', /n’est pas vide/.test(x1) && /Après la restauration/.test((await C2.lire('Toi/Goûts.md')).texte), x1);
  const V3 = path.join(DIR, 'cerveau3'), C3 = createCerveau({dir: V3, now: () => T}), r3 = await K.restaurerCoffre(C3, {...copie, bundle: ''}), h3 = await C3.historique();
  ok('copie sans paquet d’historique : les notes sont restaurées, l’historique repart d’une ligne qui le dit', r3.ok && r3.notes === 4 && r3.historique === false && (await C3.index()).notes.length === 4 && h3.length === 1 && /Restauré/.test(h3[0].pourquoi), JSON.stringify([r3, h3]));
  const V4 = path.join(DIR, 'cerveau4'), C4 = createCerveau({dir: V4, now: () => T});
  const mauvais = [await refus(() => K.restaurerCoffre(C4, {...copie, notes: [{chemin: '../dehors.md', texte: 'x'}]})), await refus(() => K.restaurerCoffre(C4, {...copie, notes: [{chemin: '.git/config.md', texte: 'x'}]})), await refus(() => K.restaurerCoffre(C4, {genre: 'autre', v: 1, notes: []})), await refus(() => C4.restaurer({...copie, notes: [{chemin: 'A.md', texte: 'x'.repeat(100000)}]}))];
  ok('copie mal formée (chemin qui sort du coffre, dossier caché, autre genre, note démesurée) : refusée avant d’écrire quoi que ce soit', mauvais.every(Boolean) && !fs.existsSync(V4) && !fs.existsSync(path.join(DIR, 'dehors.md')), mauvais.join(' | '));
});

/* ---------- la commande du serveur : node server.mjs cerveau … ---------- */
await essai('commande', async () => {
  const D = fs.mkdtempSync(path.join(os.tmpdir(), 'cerveau-cli-'));
  fs.writeFileSync(path.join(D, 'state.json'), JSON.stringify({google: {clientId: FG.client.id, clientSecret: FG.client.secret, refresh: 'RT1', account: 'proprietaire@example.org'}}), {mode: 0o600});
  const etat0 = fs.readFileSync(path.join(D, 'state.json'), 'utf8');
  const env = {...process.env, JARVIS_DATA: D, JARVIS_GOOGLE_FAKE: FG.url, JARVIS_PILOTAGE_ID: 'PIL', JARVIS_RD_RACINE: 'rda', PORT: String(19500 + Math.floor(Math.random() * 400))};
  const cli = (...a) => new Promise((z) => { const ch = spawn(process.execPath, [SRV, 'cerveau', ...a], {env, stdio: ['ignore', 'pipe', 'pipe']}); let out = ''; ch.stdout.on('data', (d) => { out += d; }); ch.stderr.on('data', (d) => { out += d; });
    const t = setTimeout(() => ch.kill('SIGKILL'), 30000); ch.on('close', (code) => { clearTimeout(t); z({code, out}); }); });
  let x = await cli('etat');
  ok('etat, coffre vide : le dit, phrase à poser', x.code === 0 && /Coffre : vide/.test(x.out) && /Phrase des copies chiffrées : à poser/.test(x.out), x.out);
  x = await cli('copie');
  ok('copie, coffre vide : rien à copier (code 1), rien dans Drive', x.code === 1 && /vide/.test(x.out), x.out);
  const CD = createCerveau({dir: path.join(D, 'cerveau'), now: () => J0});
  await CD.ecrire({chemin: 'Accueil.md', contenu: '# Accueil\n\nUn secret de banc que la commande ne doit pas afficher.\n', pourquoi: 'Création du plan du coffre'});
  P.ecrireFichierSur(path.join(D, 'pilotage-cle.json'), JSON.stringify(P.creerCle(phrase, KDF)));
  FG.sav = []; x = await cli('copie');
  const cc = FG.sav.find((f) => /^cerveau-\d{4}-\d{2}-\d{2}\.jarvis$/.test(f.name));
  ok('copie : la copie chiffrée du jour envoyée tout de suite dans Drive (marquée « cerveau »), relisible avec la phrase', x.code === 0 && /Copie chiffrée du coffre dans Drive : cerveau-/.test(x.out) && /1 note/.test(x.out) && cc && cc.appProperties.jarvis === 'cerveau' && P.dechiffrer(cc.octets, {phrase, valider: K.validerCopieCerveau}).store.notes[0].chemin === 'Accueil.md', x.out);
  x = await cli('etat');
  ok('etat : nombre de notes, dernier changement daté, phrase posée, Google ; jamais le texte d’une note ni son nom', x.code === 0 && /Coffre : 1 note/.test(x.out) && /Dernier changement : /.test(x.out) && /Phrase des copies chiffrées : posée/.test(x.out) && /Google : relié/.test(x.out) && !/secret de banc|Accueil/.test(x.out), x.out);
  const x1 = await cli('restaurer', '--drive'), x2 = await cli('restaurer');
  ok('restaurer : refusé hors d’un vrai terminal (la phrase ne passe jamais par un tube ni par une autre session) ; sans rien : le mode d’emploi', x1.code === 2 && /Termius/.test(x1.out) && x2.code === 2 && /Usage/.test(x2.out), x1.out + x2.out);
  x = await cli('inconnu');
  ok('commande inconnue : mode d’emploi (code 2) ; state.json jamais réécrit', x.code === 2 && /Usage/.test(x.out) && fs.readFileSync(path.join(D, 'state.json'), 'utf8') === etat0, x.out);
  fs.rmSync(D, {recursive: true, force: true});
});

FG.close(); fs.rmSync(DIR, {recursive: true, force: true});
console.log(results.join('\n'));
console.log((fails ? 'ÉCHECS : ' + fails : 'Tout est bon') + ' (' + results.length + ' vérifications)');
process.exit(fails ? 1 : 0);
