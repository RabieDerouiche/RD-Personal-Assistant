/* Banc de la porte vers la mémoire (hindsight.mjs, 0.125.0) : node jarvis-os/server/tests/hindsight.test.mjs — un faux service Hindsight
   sur 127.0.0.1 (mêmes routes, mêmes champs, même clé exigée que le vrai, relevés sur un vrai service d'essai le 30/11/2026), données
   inventées, aucun réseau extérieur. Le module seul ; les routes et les outils du connecteur sont dans server.test.mjs. */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import {fauxHindsight} from './fake-hindsight.mjs';
const out = []; let fails = 0;
const ok = (nom, cond, info) => { out.push((cond ? 'OK    ' : 'ÉCHEC ') + nom + (info && !cond ? ' :: ' + info : '')); if (!cond) fails++; };
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'hindsight-'));
const CLE = 'a'.repeat(64); const FH = await fauxHindsight(CLE), F = FH.F, srv = {close: FH.close};
const URLF = FH.url, cleFile = path.join(DIR, 'cle'); fs.writeFileSync(cleFile, CLE + '\n', {mode: 0o640});
let M = null; try { M = await import('../hindsight.mjs'); } catch (e) { ok('le module hindsight.mjs se charge', false, String(e && e.message)); }
if (M) try {
  const {createHindsight} = M;
  const interdit = (t) => /iban|mot de passe|\bFR\d{2}\s?\d{4}/i.test(t);
  const H = createHindsight({url: URLF, cleFile, banque: 'essai', seuil: 0.1, interdit, delaiMs: 600});
  ok('prête quand le fichier de la clé se lit ; pas prête sinon (service pas installé), et alors rien n’est appelé', H.pret() === true && createHindsight({url: URLF, cleFile: path.join(DIR, 'absent'), banque: 'essai'}).pret() === false && (await createHindsight({url: URLF, cleFile: path.join(DIR, 'absent'), banque: 'essai'}).rappeler('refonte')).length === 0 && F.appels.length === 0, JSON.stringify(F.appels.length));
  /* ---------- retenir ---------- */
  const r1 = await H.retenir({texte: 'Il garde l’interface actuelle : pas de refonte complète.', document: 'coffre:Décisions/Pas de refonte complète.md', tags: ['coffre'], contexte: 'note du coffre', attendre: true});
  const r2 = await H.retenir({texte: 'Il veut des vols directs, sans escale, pour voyager à trois.', tags: ['discussion'], quand: '2026-11-30T21:00:00+01:00'});
  const a1 = F.appels.filter((x) => x.p.endsWith('/memories') && x.m === 'POST').map((x) => JSON.parse(x.corps));
  ok('retenir : le texte part avec la clé, dans la banque, avec son document, ses étiquettes, son contexte et un horodatage ISO ; « attendre » = écriture immédiate, sinon en tâche de fond ; un document par défaut est daté',
    r1.ok === true && r2.ok === true && a1.length === 2 && a1[0].async === false && a1[0].items[0].document_id === 'coffre:Décisions/Pas de refonte complète.md' && a1[0].items[0].tags.join() === 'coffre' && a1[0].items[0].context === 'note du coffre' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d/.test(String(a1[0].items[0].timestamp || '')) && a1[1].async === true && /^auto:\d{4}-\d\d-\d\dT/.test(a1[1].items[0].document_id) && a1[1].items[0].timestamp === '2026-11-30T21:00:00+01:00' && F.appels.every((x) => x.p === '/health' || x.cle === 'Bearer ' + CLE) && F.appels.some((x) => /^\/v1\/default\/banks\/essai\//.test(x.p)), JSON.stringify(a1));
  const n0 = F.appels.length, r3 = await H.retenir({texte: 'Mon IBAN est FR76 0000 0000 0000'}), r4 = await H.retenir({texte: '   '}), r5 = await H.retenir({texte: 'x'.repeat(9000)});
  ok('retenir : un texte bancaire ou un mot de passe est refusé AVANT tout appel (et le refus est dit) ; un texte vide aussi ; un texte démesuré est coupé à 4 000 signes', r3.ok === false && /bancaire|mot de passe/i.test(r3.error) && r4.ok === false && F.appels.length === n0 + 1 && r5.ok === true && JSON.parse(F.appels[F.appels.length - 1].corps).items[0].content.length === 4000, JSON.stringify([r3, r4, F.appels.length - n0]));
  /* ---------- rappeler ---------- */
  const q1 = await H.rappeler('Pourquoi tu ne refais pas l’interface, une refonte complète ?'), q2 = await H.rappeler('Quelle heure est-il ?'), q3 = await H.rappeler('vols directs', {tags: ['coffre']});
  ok('rappeler : ce qui passe le seuil du reclassement (0,1) revient, le plus pertinent d’abord, avec son texte, son score, son document, ses étiquettes ; une question hors sujet ne ramène RIEN ; le filtre par étiquette est transmis',
    q1.length === 1 && q1[0].document === 'coffre:Décisions/Pas de refonte complète.md' && q1[0].score === 0.5 && /refonte/.test(q1[0].texte) && q1[0].tags.join() === 'coffre' && q2.length === 0 && q3.length === 0 && JSON.parse(F.appels.filter((x) => x.p.endsWith('/recall')).pop().corps).tags.join() === 'coffre', JSON.stringify([q1, q2, q3]));
  for (let k = 0; k < 6; k++) await H.retenir({texte: 'Souvenir numéro ' + k + ' sur les vacances et les voyages en famille.', tags: ['discussion'], attendre: true});
  const q4 = await H.rappeler('vacances voyages famille'), q5 = await H.rappeler('vacances voyages famille', {n: 5});
  ok('rappeler : trois souvenirs au plus par défaut (réglable), chacun coupé à 700 signes', q4.length === 3 && q5.length === 5 && q4.every((x) => x.texte.length <= 701), JSON.stringify([q4.length, q5.length]));
  F.sansReclassement = true; const q6 = await H.rappeler('refonte complète interface'); F.sansReclassement = false;
  ok('rappeler : si le service ne reclasse pas (pas de score fiable), rien n’est rendu plutôt que du bruit', q6.length === 0, JSON.stringify(q6));
  /* ---------- lister, oublier ---------- */
  const l1 = await H.liste({limite: 50}); const cible = l1.find((x) => /vols directs/.test(x.texte));
  const o1 = await H.oublier(cible.id), l2 = await H.liste({limite: 50}), q7 = await H.rappeler('vols directs sans escale'), o2 = await H.oublier('inconnu');
  ok('lister : chaque souvenir avec son identifiant, son texte, sa date, son document, ses étiquettes ; oublier : le souvenir ne revient plus ni dans la liste ni dans un rappel ; un identifiant inconnu est dit', l1.length === 9 && !!cible && !!cible.quand && cible.tags.join() === 'discussion' && o1.ok === true && l2.length === 8 && q7.length === 0 && o2.ok === false, JSON.stringify([l1.length, o1, l2.length, q7.length, o2]));
  const d1 = await H.oublierDocument('coffre:Décisions/Pas de refonte complète.md'), l3 = await H.liste({limite: 50});
  ok('oublier un document (une note du coffre retirée) : tous ses souvenirs partent ; son nom, avec deux-points, barre et accents, arrive intact', d1.ok === true && d1.n === 1 && l3.length === 7 && F.appels.some((x) => x.m === 'DELETE' && x.p.endsWith('/documents/coffre:Décisions/Pas de refonte complète.md')), JSON.stringify([d1, l3.length]));
  /* ---------- pannes : jamais d'exception, jamais d'attente longue ---------- */
  F.lent = 1500; const t0 = Date.now(), q8 = await H.rappeler('vacances voyages'), dt = Date.now() - t0; F.lent = 0;
  ok('service lent : le rappel rend la main au délai (0,6 s ici) avec une liste vide, sans exception', q8.length === 0 && dt < 1400, String(dt));
  F.panne = true; const q9 = await H.rappeler('vacances'), r9 = await H.retenir({texte: 'Une phrase à retenir pendant la panne.'}), l9 = await H.liste({}), s9 = await H.sante(true); F.panne = false;
  ok('service en panne : rappel vide, « retenir » dit l’échec, liste vide, santé fausse ; aucune exception', q9.length === 0 && r9.ok === false && l9.length === 0 && s9 === false, JSON.stringify([q9.length, r9, l9.length, s9]));
  const morte = createHindsight({url: 'http://127.0.0.1:9', cleFile, banque: 'essai', delaiMs: 400}); const qm = await morte.rappeler('vacances'), sm = await morte.sante(true);
  ok('service éteint (connexion refusée) : rappel vide, santé fausse, sans exception', qm.length === 0 && sm === false);
  ok('santé : vraie quand le service répond, et gardée 20 secondes (un seul appel pour deux lectures)', await (async () => { const n = F.appels.filter((x) => x.p === '/health').length; const a = await H.sante(true), b2 = await H.sante(); return a === true && b2 === true && F.appels.filter((x) => x.p === '/health').length === n + 1; })());
  fs.writeFileSync(cleFile, 'b'.repeat(64)); const q10 = await H.rappeler('vacances voyages'); fs.writeFileSync(cleFile, CLE);
  const q11 = await H.rappeler('vacances voyages');
  ok('la clé est relue quand son fichier change (réinstallation du service) : mauvaise clé = rappel vide, bonne clé = rappel rendu', q10.length === 0 && q11.length === 3, JSON.stringify([q10.length, q11.length]));
  /* 0.128.0 (le défaut du 1/12/2026 : sur son serveur un rappel prenait 8 s, JARVIS abandonnait à 4 s, et personne ne le voyait) : la lenteur se compte et se dit */
  { const HL = createHindsight({url: URLF, cleFile, banque: 'essai', delaiMs: 300}); F.lent = 700; for (let k = 0; k < 3; k++) await HL.rappeler('vacances voyages'); const el = HL.etat(), sl = HL.diagnostic(); F.lent = 0; await HL.rappeler('vacances voyages'); const er = HL.etat(), sr = HL.diagnostic();
    ok('lenteur : trois rappels de suite abandonnés au délai sont comptés, et le diagnostic le dit (« ne sert à rien » tant que ça dure) ; un rappel qui répond remet le compte à zéro et donne sa durée', el.abandons === 3 && sl.ok === false && /abandonn/.test(sl.detail) && er.abandons === 0 && typeof er.dernierMs === 'number' && er.dernierMs < 300 && sr.ok === true && /répond en/.test(sr.detail), JSON.stringify([el, sl, er, sr])); }
  { const HP = createHindsight({url: URLF, cleFile, banque: 'essai', delaiMs: 300}); F.lent = 700; const court = await HP.rappeler('vacances voyages'), long = await HP.rappeler('vacances voyages', {delai: 2500}); F.lent = 0;
    ok('délai par usage : là où l’attente ne gêne pas (une session de Claude, une mission), le rappel peut attendre plus longtemps que dans la discussion', court.length === 0 && long.length === 3, JSON.stringify([court.length, long.length])); }
  /* 0.129.0 (vu le 1/12/2026 sur sa vraie mémoire : pour une question sur les chantiers, trois souvenirs sans rapport passaient le seuil de 0,1
     derrière deux très bons) : ce qui est deux fois moins pertinent que le meilleur est écarté ; seul, un souvenir faible mais au-dessus du seuil reste */
  { const HB = createHindsight({url: URLF, cleFile, banque: 'bruit', delaiMs: 600});
    await HB.retenir({texte: 'Quand un chantier est fini et testé, il veut la fusion tout de suite.', tags: ['claude'], attendre: true}); await HB.retenir({texte: 'Son assurance habitation couvre le chantier de la cuisine.', tags: ['retenu'], attendre: true});
    const b1 = await HB.rappeler('Comment livrer un chantier fini ?'), b2 = await HB.rappeler('Parle-moi de son assurance');
    ok('bruit : derrière un souvenir très pertinent (0,5), un souvenir deux fois moins pertinent (0,2) n’est pas rendu ; quand il est seul à recouper la question, il l’est', b1.length === 1 && /fusion tout de suite/.test(b1[0].texte) && b2.length === 1 && /assurance/.test(b2[0].texte) && b2[0].score === 0.2, JSON.stringify([b1.map((x) => [x.score, x.texte.slice(0, 30)]), b2.map((x) => [x.score, x.texte.slice(0, 30)])])); }
  /* 0.131.0 : modèle mental (Profil) : lecture directe sans appel IA, null si absent ou en panne */
  { const mm0 = typeof H.modeleMental === 'function' ? await H.modeleMental('profil') : 'absent';
    F.modeles.profil = {name: 'Profil', content: 'Goûts : pas de refonte complète, comptes rendus courts.', last_refreshed_at: '2026-12-02T09:00:00+00:00'};
    const mm1 = typeof H.modeleMental === 'function' ? await H.modeleMental('profil') : 'absent';
    F.panne = true; const mm2 = typeof H.modeleMental === 'function' ? await H.modeleMental('profil') : 'absent'; F.panne = false;
    delete F.modeles.profil;
    ok('modèle mental : absent -> null ; présent -> id, nom, contenu, date ; en panne -> null sans exception',
      mm0 === null && !!mm1 && mm1.id === 'profil' && mm1.nom === 'Profil' && /comptes rendus courts/.test(mm1.contenu) && mm1.maj === '2026-12-02T09:00:00+00:00' && mm2 === null, JSON.stringify([mm0, mm1, mm2])); }
  const e = H.etat();
  ok('état : prête, compteurs de rappels, de souvenirs retenus et refusés, dernière erreur ; jamais la clé', e.pret === true && e.rappels > 5 && e.retenus >= 8 && e.refuses >= 1 && typeof e.erreur === 'string' && !JSON.stringify(e).includes(CLE), JSON.stringify(e));
  const src = fs.readFileSync(new URL('../hindsight.mjs', import.meta.url), 'utf8');
  ok('le module ne parle qu’à l’adresse qu’on lui donne (locale), n’exécute rien et n’importe ni le Radar ni la mémoire bancaire', !/child_process|spawn\(|exec\(|radar\.mjs|https:\/\//.test(src));
} catch (e) { ok('exception', false, (e && e.stack) || String(e)); }
srv.close(); fs.rmSync(DIR, {recursive: true, force: true});
fs.writeSync(1, out.join('\n') + '\n' + (fails ? fails + ' échec(s)' : 'Tout passe (' + out.length + ' vérifications).') + '\n');
process.exit(fails ? 1 : 0);
