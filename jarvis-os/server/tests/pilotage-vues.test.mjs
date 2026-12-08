/* Banc de la lecture économe de Pilotage (0.186.0) : node jarvis-os/server/tests/pilotage-vues.test.mjs — données inventées */
import {vue, estClos, jourDe, mesurer, VIE, ARCHIVES} from '../pilotage-vues.mjs';
const results = []; let fails = 0;
const ok = (name, cond, info) => { results.push((cond ? 'OK   ' : 'ÉCHEC') + ' ' + name + (info ? ' :: ' + info : '')); if (!cond) fails++; };
const AUJ = '2026-12-08';

ok('statut clos : Fait, Clos, Annulé, Traité, Refusé, « Transféré : X », sans casse ni accent ; « À faire », « En cours », « Attend ton oui », « Décidé », vide : ouverts',
  ['Fait', 'fait', 'Clos', 'Annulé', 'Traité', 'Refusé', 'Transféré : Autre bot', 'TERMINÉ', 'Abandonné'].every(estClos) && !['À faire', 'En cours', 'Attend ton oui', 'Décidé', 'À venir', '', null, 'Faits divers'].some(estClos));
ok('dates : « 08/12/2026 », « 08/12/2026 09:15 », « 2026-12-08 » donnent le même jour ; un texte sans date : null',
  jourDe('08/12/2026') === jourDe('2026-12-08') && jourDe('08/12/2026 09:15') === jourDe(AUJ) && jourDe('09/12/2026') === jourDe(AUJ) + 1 && jourDe('bientôt') === null && jourDe('') === null);

/* Canal : 6 lignes, 2 encore ouvertes */
const CANAL = [['Date', 'De', 'Pour', 'Type', 'Message', 'Statut', 'Réponse', 'Objet'],
  ['01/11/2026', 'Bot A', 'Bot B', 'Demande', 'Ancienne demande réglée', 'Fait', 'Réglé', ''],
  ['02/11/2026', 'Bot A', 'Bot B', 'Demande', 'Autre demande réglée, mot rare zeppelin', 'Fait', 'Vu', ''],
  ['', '', '', '', '', '', '', ''],
  ['05/12/2026', 'Bot A', 'OpenBot', 'Demande', 'Demande encore à faire', 'À faire', '', ''],
  ['06/12/2026', 'Bot A', 'OpenBot', 'Question', 'Question posée', 'Attend ton oui', '', ''],
  ['07/12/2026', 'Bot A', 'Bot B', 'Demande', 'Faite hier', 'Fait', 'Oui', '']];
const c1 = vue(CANAL, {onglet: 'Canal', auj: AUJ});
ok('Canal par défaut : seules les lignes encore ouvertes, avec leur numéro de ligne du classeur (inchangé) ; le compte des closes masquées et la façon de les relire sont dits',
  /^Onglet Canal : 5 lignes, 2 ici \(3 closes masquées : « tout: true » pour l’historique, « cherche » pour retrouver une ligne\)\. Colonnes : Date \| De \| Pour/.test(c1.texte) && /\nL5 \| Date: 05\/12\/2026/.test(c1.texte) && /\nL6 \| /.test(c1.texte) && !/L2 \|/.test(c1.texte) && !/L7 \|/.test(c1.texte) && c1.clos === 3 && c1.vues === 2 && c1.total === 5, c1.texte);
const c2 = vue(CANAL, {onglet: 'Canal', auj: AUJ, tout: true, dernieres: 2});
ok('Canal « tout » : l’historique, les dernières lignes, comme avant la 0.186.0 (même phrase)', /^Onglet Canal : 5 lignes, les 2 dernières ici\. Colonnes : /.test(c2.texte) && /\nL6 \| /.test(c2.texte) && /\nL7 \| .*Statut: Fait/.test(c2.texte) && !/L5 \|/.test(c2.texte), c2.texte);
const c3 = vue(CANAL, {onglet: 'Canal', auj: AUJ, cherche: 'ZEPPELIN réglée'});
ok('« cherche » : retrouve une ligne close par ses mots (tous, sans casse ni accent), sans rendre le reste', /^Onglet Canal : 5 lignes, 1 ici \(qui contiennent « zeppelin reglee »\)\. Colonnes/.test(c3.texte) && /\nL3 \| /.test(c3.texte) && c3.vues === 1, c3.texte);
const c4 = vue(CANAL, {onglet: 'Canal', auj: AUJ, tout: true, jours: 3});
ok('« jours » : seulement les lignes des N derniers jours (aujourd’hui compris)', c4.vues === 2 && /\nL6 \| /.test(c4.texte) && /\nL7 \| /.test(c4.texte) && /1 ici|2 ici/.test(c4.texte) && /3 plus anciennes que 3 jours/.test(c4.texte), c4.texte);
const c5 = vue(CANAL, {onglet: 'Canal', auj: AUJ, jours: 1});
ok('« jours » ne masque jamais une ligne encore ouverte (une demande « À faire » de la semaine dernière reste à faire)', c5.vues === 2 && /\nL5 \| /.test(c5.texte) && /\nL6 \| /.test(c5.texte) && c5.vieux === 0, c5.texte);
const cv = vue([CANAL[0], CANAL[1], CANAL[2]], {onglet: 'Canal', auj: AUJ});
ok('Canal où tout est clos : aucune ligne rendue, c’est dit, les colonnes restent', /^Onglet Canal : 2 lignes, aucune ici \(2 closes masquées/.test(cv.texte) && !/\nL/.test(cv.texte), cv.texte);

/* Échéances : triées par date, bornées à 60 jours, les closes masquées, un retard gardé */
const ECH = [['Date', 'Sujet', 'Domaine', 'Rappels', 'Statut', 'Bot', 'Remarque', 'Nature'],
  ['15/06/2028', 'Très loin', 'Logement', '', 'À venir', 'Bot A', '', ''],
  ['20/12/2026', 'Dans douze jours', 'Famille', '', 'À venir', 'Bot A', '', ''],
  ['01/11/2026', 'Passée et faite', 'Travail', '', 'Fait', 'Bot A', '', ''],
  ['01/12/2026', 'En retard, pas faite', 'Papiers', '', 'À venir', 'Bot A', '', ''],
  ['10/12/2026', 'Après-demain', 'Famille', '', 'Décidé', 'Bot A', '', ''],
  ['30/11/2026', 'Annulée', 'Finances', '', 'Annulé', 'Bot A', '', ''],
  ['à confirmer', 'Sans date lisible', 'Famille', '', 'À venir', 'Bot A', '', '']];
const e1 = vue(ECH, {onglet: 'Échéances', auj: AUJ});
const ordre = [...e1.texte.matchAll(/\nL(\d+) \|/g)].map((m) => +m[1]);
ok('Échéances par défaut : ni Fait ni Annulé, rien au-delà de 60 jours, triées par date (le retard d’abord, la date illisible à la fin) ; ce qui est masqué est compté',
  JSON.stringify(ordre) === JSON.stringify([5, 6, 3, 8]) && /2 closes masquées/.test(e1.texte) && /1 au-delà de 60 jours : « jours: 400 »/.test(e1.texte) && e1.loin === 1, e1.texte);
const e2 = vue(ECH, {onglet: 'Échéances', auj: AUJ, jours: 7});
ok('Échéances « jours: 7 » : la semaine qui vient et les retards seulement', JSON.stringify([...e2.texte.matchAll(/\nL(\d+) \|/g)].map((m) => +m[1])) === JSON.stringify([5, 6, 8]) && /2 au-delà de 7 jours/.test(e2.texte), e2.texte);
const e3 = vue(ECH, {onglet: 'Échéances', auj: AUJ, tout: true});
ok('Échéances « tout » : toutes les lignes, dans l’ordre du classeur', JSON.stringify([...e3.texte.matchAll(/\nL(\d+) \|/g)].map((m) => +m[1])) === JSON.stringify([2, 3, 4, 5, 6, 7, 8]) && /^Onglet Échéances : 7 lignes\. Colonnes/.test(e3.texte), e3.texte);
const beaucoup = [ECH[0], ...Array.from({length: 50}, (_, k) => [String(9 + (k % 20)).padStart(2, '0') + '/12/2026', 'Sujet ' + k, '', '', 'À venir', 'Bot A', '', ''])];
const e4 = vue(beaucoup, {onglet: 'Échéances', auj: AUJ, dernieres: 10});
ok('Échéances longues : les plus proches d’abord, pas les dernières lignes du classeur (le défaut d’avant : une échéance proche écrite tôt n’était plus lue)', e4.vues === 10 && /\nL2 \| Date: 09\/12\/2026/.test(e4.texte) && /40 autres plus tard/.test(e4.texte), e4.texte.slice(0, 300));

/* Dossiers : clos masqués ; un onglet sans cycle de vie : inchangé */
const DOS = [['Dossier', 'Statut', 'Prochaine étape', 'En attente de'], ['Dossier ouvert', 'En cours', 'Appeler', 'Moi'], ['Dossier fini', 'Clos', '', ''], ['Dossier passé', 'Transféré : Bot B', '', '']];
const d1 = vue(DOS, {onglet: 'Dossiers', auj: AUJ});
ok('Dossiers par défaut : les dossiers ouverts seulement', d1.vues === 1 && /\nL2 \| Dossier: Dossier ouvert/.test(d1.texte) && /2 closes masquées/.test(d1.texte), d1.texte);
const SRC = [['Nom', 'Type', 'Statut'], ['Source A', 'Site', 'Fait'], ['Source B', 'Site', '']];
const s1 = vue(SRC, {onglet: 'Sources', auj: AUJ});
ok('un onglet sans cycle de vie (Sources) : rendu comme avant, même avec une colonne Statut', /^Onglet Sources : 2 lignes\. Colonnes : Nom \| Type \| Statut\nL2 \| Nom: Source A \| Type: Site \| Statut: Fait\nL3 \| Nom: Source B \| Type: Site$/.test(s1.texte), s1.texte);
ok('en-têtes plus bas (l0), cases coupées, onglet vide', /\nL4 \| A: x/.test(vue([['A'], ['x']], {onglet: 'Prix', l0: 3, auj: AUJ}).texte) && vue([['A'], ['y'.repeat(900)]], {onglet: 'Faits', auj: AUJ, celluleMax: 600}).texte.length < 700 && vue([[]], {onglet: 'Faits', auj: AUJ}).texte === 'Onglet Faits : vide.');

/* Journal par jours ; onglets archivés */
const JOU = [['Date et heure', 'Bot', 'Type', 'Sujet', 'Détail'], ['01/12/2026 07:40', 'OpenBot', 'PASSAGE', 'Veille du matin', 'x'], ['07/12/2026 07:40', 'OpenBot', 'PASSAGE', 'Veille du matin', 'y'], ['08/12/2026 07:41', 'OpenBot', 'ALERTE', 'Réveil', 'z']];
const j1 = vue(JOU, {onglet: 'Journal', auj: AUJ, jours: 2});
ok('Journal « jours: 2 » : hier et aujourd’hui', j1.vues === 2 && !/L2 \|/.test(j1.texte) && /1 plus ancienne que 2 jours/.test(j1.texte), j1.texte);
const a1 = vue([['Routine', 'Bot'], ['Ancienne routine', 'Bot A'], ['Autre', 'Bot B']], {onglet: 'Routines', auj: AUJ}), a2 = vue([['Routine', 'Bot'], ['Ancienne routine', 'Bot A']], {onglet: 'Routines', auj: AUJ, tout: true});
ok('onglet archivé (Routines, Textes des routines) : une phrase, aucune ligne ; « tout: true » le relit', Object.keys(ARCHIVES).join() === 'Routines,Textes des routines' && /^Onglet Routines : archivé \(/.test(a1.texte) && /2 lignes gardées/.test(a1.texte) && /tout: true/.test(a1.texte) && !/\nL/.test(a1.texte) && /\nL2 \| Routine: Ancienne routine/.test(a2.texte), a1.texte);
ok('le cycle de vie ne couvre que Canal, Dossiers, Échéances et Journal', Object.keys(VIE).join() === 'Canal,Dossiers,Échéances,Journal');

/* le budget de taille : on enlève les lignes les plus anciennes (ou les plus lointaines), jamais les plus récentes */
const LONG = [JOU[0], ...Array.from({length: 30}, (_, k) => [String(1 + k % 8).padStart(2, '0') + '/12/2026 08:00', 'OpenBot', 'PASSAGE', 'Sujet ' + k, 'détail '.repeat(40)])];
const b1 = vue(LONG, {onglet: 'Journal', auj: AUJ, tout: true, max: 2000});
ok('« max » : le texte tient dans le budget, les lignes les plus récentes sont gardées, ce qui manque est compté (avant : le texte était coupé par la fin, donc les plus récentes perdues)',
  b1.texte.length <= 2000 && /\nL31 \| /.test(b1.texte) && !/\nL2 \| /.test(b1.texte) && b1.vues < 30 && b1.vues >= 1 && new RegExp((30 - b1.vues) + ' autres plus anciennes').test(b1.texte), b1.texte.slice(0, 200) + ' … ' + b1.texte.length);
const b2 = vue(beaucoup, {onglet: 'Échéances', auj: AUJ, max: 900});
ok('« max » sur les Échéances : les plus proches gardées', b2.texte.length <= 900 && /\nL2 \| Date: 09\/12\/2026/.test(b2.texte) && b2.vues >= 1 && /autres plus tard/.test(b2.texte), b2.texte.slice(0, 200));

/* la mesure : des nombres, jamais une case */
const m = mesurer((nom) => ({Canal: CANAL, 'Échéances': ECH, Dossiers: DOS, Journal: JOU, Routines: [['Routine'], ['Ancienne']]})[nom] || [], {auj: AUJ});
ok('mesurer : pour chaque lecture d’une routine, les caractères avant et après, et rien d’autre que des nombres et des noms d’onglets',
  Array.isArray(m.lectures) && m.lectures.length >= 6 && m.lectures.every((x) => typeof x.routine === 'string' && typeof x.onglet === 'string' && Number.isInteger(x.avant) && Number.isInteger(x.apres) && Number.isInteger(x.lignes) && Number.isInteger(x.rendues))
  && m.lectures.find((x) => x.routine === 'reveil' && x.onglet === 'Canal').apres < m.lectures.find((x) => x.routine === 'reveil' && x.onglet === 'Canal').avant && !/zeppelin|Dossier ouvert|Ancienne/.test(JSON.stringify(m)) && Number.isInteger(m.total.avant) && m.total.apres < m.total.avant, JSON.stringify(m).slice(0, 400));

/* la commande « mesurer » sur un magasin écrit comme le serveur l'écrit : un tableau de nombres, aucune case */
{ const fs = await import('node:fs'), os = await import('node:os'), path = await import('node:path'), {execFileSync} = await import('node:child_process'), {construireMagasin, ecrireMagasin} = await import('../pilotage-local.mjs');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pilvues-')), f = path.join(dir, 'pilotage.json');
  ecrireMagasin(f, construireMagasin({onglets: {Canal: CANAL, 'Échéances': ECH, Dossiers: DOS, Journal: JOU, Routines: [['Routine'], ['Ancienne']], 'Tâches': [['Tâche'], ['Une tâche']]}, ordre: ['Canal', 'Échéances', 'Dossiers', 'Journal', 'Routines', 'Tâches']}));
  let sortie = ''; try { sortie = execFileSync('node', [new URL('../pilotage-vues.mjs', import.meta.url).pathname, 'mesurer', f, AUJ], {encoding: 'utf8'}); } catch (e) { sortie = 'ERREUR ' + (e.stderr || e.message); }
  ok('commande mesurer : une ligne par lecture (routine | onglet | lignes | rendues | avant | après), les totaux par passage et par semaine, aucune case du magasin',
    /^routine \| onglet \| lignes \| rendues \| caractères avant \| après\n/.test(sortie) && /\nreveil \| Canal \| 5 \| 2 \| \d+ \| \d+\n/.test(sortie) && /\nbilan-hebdo \| Routines \| 1 \| 0 \| \d+ \| 0\n/.test(sortie) && /par semaine \(Veille 7, Réveil 28, Bilan 1\) : \d+ → \d+ caractères/.test(sortie) && !/zeppelin|Dossier ouvert|Ancienne|Une tâche/.test(sortie), sortie);
  fs.rmSync(dir, {recursive: true, force: true}); }

console.log(results.join('\n')); console.log('\n' + (results.length - fails) + ' / ' + results.length + ' contrôles passent');
process.exit(fails ? 1 : 0);
