/* Banc de la copie chiffrée de la mémoire (0.128.0) : node jarvis-os/server/tests/memoire-copie.test.mjs
   Souvenirs inventés, faux Google, faux service de mémoire, aucun réseau extérieur. */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import {startFakeGoogle} from './fake-google.mjs'; import {fauxHindsight} from './fake-hindsight.mjs';
const FG = await startFakeGoogle(); process.env.JARVIS_GOOGLE_FAKE = FG.url;
const {createGoogle} = await import('../google.mjs'); const P = await import('../pilotage-local.mjs'); const {createHindsight} = await import('../hindsight.mjs');
const K = await import('../memoire-copie.mjs').catch(() => ({}));
const out = []; let fails = 0; const ok = (nom, cond, info) => { out.push((cond ? 'OK    ' : 'ÉCHEC ') + nom + (info && !cond ? ' :: ' + info : '')); if (!cond) fails++; };
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'memoire-copie-')), CLE = path.join(DIR, 'pilotage-cle.json'), CLEM = path.join(DIR, 'cle');
const FH = await fauxHindsight('k'.repeat(64)); fs.writeFileSync(CLEM, 'k'.repeat(64));
const KDF = {N: 1 << 14, r: 8, p: 1}, phrase = 'une phrase inventée pour le banc'; let T = Date.parse('2026-12-01T02:05:00Z');
const SG = {google: {clientId: FG.client.id, clientSecret: FG.client.secret, refresh: 'RT1', account: 'proprietaire@example.org'}}, G = createGoogle({S: SG, save: () => {}});
const H = createHindsight({url: FH.url, cleFile: CLEM, banque: 'proprio', delaiMs: 800, santeMs: 0}), copies = () => FG.sav.filter((f) => f.appProperties && f.appProperties.jarvis === 'memoire' && !f.trashed);
try {
  const S = {}, C = K.createCopieMemoire({memoire: H, drive: G.drive, cleFichier: CLE, parent: 'rda', S, save: () => {}, now: () => T});
  const vide = await C.envoyer();
  ok('mémoire vide : rien ne part dans Drive ; la santé ne dit rien', !vide.ok && vide.saute === true && copies().length === 0 && (await C.sante()) === null, JSON.stringify(vide));
  for (let i = 0; i < 230; i++) await H.retenir({texte: 'Souvenir inventé numéro ' + i + ' : il préfère les vols directs.', document: i < 3 ? 'coffre:Toi/Note ' + i + '.md' : 'auto:' + i, tags: [i < 3 ? 'coffre' : 'discussion'], attendre: true});
  const sansCle = await C.envoyer();
  ok('sans phrase de passe posée : rien ne part, la santé le dit', !sansCle.ok && copies().length === 0 && /phrase de passe/.test(((await C.sante()) || {}).detail || ''), JSON.stringify([sansCle, await C.sante()]));
  P.ecrireFichierSur(CLE, JSON.stringify(P.creerCle(phrase, KDF)));
  const c1 = await C.envoyer(), f1 = copies();
  ok('la copie de la nuit : un fichier « memoire-AAAA-MM-JJ.jarvis » marqué « memoire », avec TOUS les souvenirs (230 : plus d’une page)', c1.ok && c1.nom === 'memoire-2026-12-01.jarvis' && c1.souvenirs === 230 && f1.length === 1 && f1[0].name === c1.nom, JSON.stringify([c1, f1.map((f) => f.name)]));
  const octets = f1[0].octets, clair = P.dechiffrer(octets, {phrase, valider: K.validerCopieMemoire}).store;
  ok('le fichier est chiffré (aucun souvenir lisible dedans) et se déchiffre avec sa phrase : texte, date, document d’origine, étiquettes', !octets.toString('latin1').includes('vols directs') && clair.sorte === 'memoire' && clair.souvenirs.length === 230 && clair.souvenirs.some((x) => x.document === 'coffre:Toi/Note 1.md' && x.tags.join() === 'coffre' && /vols directs/.test(x.texte)), JSON.stringify(Object.keys(clair)));
  let refuse = ''; try { P.dechiffrer(octets, {phrase: 'une autre phrase', valider: K.validerCopieMemoire}); } catch (e) { refuse = String(e.message || e); }
  ok('une autre phrase ne l’ouvre pas', !!refuse, refuse);
  const c2 = await C.envoyer();
  ok('le même jour : pas de second fichier ; la santé dit « à jour » et le nombre de souvenirs', c2.ok && copies().length === 1 && /à jour \(230 souvenirs/.test(((await C.sante()) || {}).detail || ''), JSON.stringify(await C.sante()));
  for (let j = 1; j <= 32; j++) { T += 86400000; await C.envoyer(); }
  ok('30 copies gardées, les plus anciennes mises à la corbeille', copies().length === 30, String(copies().length));
  T += 60 * 3600000; ok('plus de copie depuis deux jours : la santé le signale', ((await C.sante()) || {}).ok === false);
  FH.F.panne = true; const p1 = await C.envoyer(); FH.F.panne = false;
  ok('service de mémoire en panne : la copie est sautée, sans exception', !p1.ok && p1.saute === true, JSON.stringify(p1));
} catch (e) { ok('exception', false, (e && e.stack) || String(e)); }
FH.close(); FG.close(); fs.rmSync(DIR, {recursive: true, force: true});
fs.writeSync(1, out.join('\n') + '\n' + (fails ? fails + ' échec(s)' : 'Tout passe (' + out.length + ' vérifications).') + '\n');
process.exit(fails ? 1 : 0);
